import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../server/src/app.js';
import { loadConfig } from '../../server/src/config.js';
import { createOpenMeteoClient } from '../../server/src/services/openMeteo.js';
import type { OpenMeteoClient } from '../../server/src/services/openMeteo.js';
import type { ReverseGeocodeClient } from '../../server/src/services/reverseGeocode.js';
import { findBestWindow } from '../../shared/planning.js';
import { assistantContext, profile, sampleAirQuality } from '../fixtures';

const config = loadConfig({
  NODE_ENV: 'test',
  ALLOWED_ORIGINS: 'http://localhost:5173',
  RATE_LIMIT_ENABLED: 'false',
});

const fakeAir: OpenMeteoClient = {
  async fetchAirQuality() {
    return sampleAirQuality;
  },
  async searchCities() {
    return [
      {
        id: '1',
        name: 'Delhi',
        region: 'Delhi',
        country: 'India',
        latitude: 28.6139,
        longitude: 77.209,
      },
    ];
  },
};

const fakeReverse: ReverseGeocodeClient = {
  async lookup() {
    return {
      id: '28.6139,77.2090',
      name: 'New Delhi',
      region: 'Delhi',
      country: 'India',
      latitude: 28.6139,
      longitude: 77.209,
    };
  },
};

function appWith(overrides: Partial<OpenMeteoClient> = {}) {
  return createApp(config, { airClient: { ...fakeAir, ...overrides } });
}

describe('API endpoints', () => {
  it('reports health and AI configuration without exposing secrets', async () => {
    const response = await request(appWith()).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', aiConfigured: false });
    expect(JSON.stringify(response.body)).not.toContain('key');
  });

  it('returns provider air quality with deterministic category', async () => {
    const response = await request(appWith()).get('/api/aqi?lat=28.6139&lon=77.209&name=Delhi');
    expect(response.status).toBe(200);
    expect(response.body.aqi).toBe(168);
    expect(response.body.category.level).toBe('unhealthy');
    expect(response.body.live).toBe(true);
  });

  it('rejects invalid coordinates and short city queries', async () => {
    const badCoords = await request(appWith()).get('/api/aqi?lat=120&lon=77.209&name=Delhi');
    expect(badCoords.status).toBe(400);
    expect(badCoords.body.details[0].field).toBe('lat');
    const emptyCoords = await request(appWith()).get('/api/aqi?lat=&lon=&name=Delhi');
    expect(emptyCoords.status).toBe(400);
    const badQuery = await request(appWith()).get('/api/places?q=a');
    expect(badQuery.status).toBe(400);
  });

  it('rejects disallowed browser origins with 403', async () => {
    const response = await request(appWith()).get('/api/health').set('Origin', 'https://untrusted.example');
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Origin not allowed');
  });

  it('reports malformed JSON as a client error', async () => {
    const response = await request(appWith())
      .post('/api/assistant')
      .set('Content-Type', 'application/json')
      .send('{"context":');
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid request');
  });

  it('geocodes city searches', async () => {
    const response = await request(appWith()).get('/api/places?q=del');
    expect(response.status).toBe(200);
    expect(response.body.results[0].name).toBe('Delhi');
  });

  it('reverse geocodes current device coordinates with state and country', async () => {
    const app = createApp(config, { airClient: fakeAir, reverseClient: fakeReverse });
    const response = await request(app).get('/api/reverse-geocode?lat=28.6139&lon=77.209');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ name: 'New Delhi', region: 'Delhi', country: 'India' });
    const invalid = await request(app).get('/api/reverse-geocode?lat=120&lon=77.209');
    expect(invalid.status).toBe(400);
  });

  it('serves deterministic assistant guidance when Gemini is absent', async () => {
    const response = await request(appWith())
      .post('/api/assistant')
      .send({
        context: {
          ...assistantContext,
          category: { level: 'good', label: 'Wrong', range: '0–50', explanation: 'x', guidance: 'y' },
        },
      });
    expect(response.status).toBe(200);
    expect(response.body.fallback).toBe(true);
    expect(response.body.notice).toMatch(/not configured/i);
    expect(response.body.dataUsed.join(' ')).toContain('Unhealthy');
  });

  it('validates assistant input', async () => {
    const response = await request(appWith()).post('/api/assistant').send({ context: { question: '' } });
    expect(response.status).toBe(400);
  });

  it('builds a five-block daily plan', async () => {
    const response = await request(appWith()).post('/api/plan').send({ data: sampleAirQuality, profile });
    expect(response.status).toBe(200);
    expect(response.body.blocks).toHaveLength(5);
    expect(response.body.blocks[2].mode).toBe('commute');
  });

  it('labels provider failures as unavailable without fabricated values', async () => {
    const failing = createApp(config, {
      airClient: {
        ...fakeAir,
        async fetchAirQuality() {
          throw new Error('provider down');
        },
      },
    });
    const response = await request(failing).get('/api/aqi?lat=28.6139&lon=77.209&name=Delhi');
    expect(response.status).toBe(200);
    expect(response.body.live).toBe(false);
    expect(response.body.aqi).toBeNull();
    expect(response.body.notes[0]).toMatch(/No example readings are substituted/);
  });

  it('keeps cached values labelled live and caps stale-failure notes', async () => {
    let calls = 0;
    const flaky = createApp(config, {
      airClient: {
        ...fakeAir,
        async fetchAirQuality() {
          calls += 1;
          if (calls === 1) return sampleAirQuality;
          throw new Error('provider down');
        },
      },
    });
    let last: request.Response | undefined;
    for (let index = 0; index < 12; index += 1) {
      last = await request(flaky).get('/api/aqi?lat=28.6139&lon=77.209&name=Delhi&refresh=true');
    }
    expect(last?.status).toBe(200);
    expect(last?.body.live).toBe(true);
    expect(last?.body.stale).toBe(true);
    expect(last?.body.notes).toHaveLength(10);
  });

  it('reports upstream schema drift as an internal error, not a client error', async () => {
    const brokenClient = createOpenMeteoClient({
      airBase: 'https://air.example',
      geoBase: 'https://geo.example',
      timeoutMs: 1000,
      fetchImpl: (async () =>
        new Response(JSON.stringify({ results: 'not-an-array' }), { status: 200 })) as unknown as typeof fetch,
    });
    const response = await request(createApp(config, { airClient: brokenClient }))
      .get('/api/places?q=del');
    expect(response.status).toBe(500);
    expect(response.body.error).toBe('Request could not be completed');
  });

  it('logs internal failures without copying request text into server logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const brokenClient = createOpenMeteoClient({
      airBase: 'https://air.example',
      geoBase: 'https://geo.example',
      timeoutMs: 1000,
      fetchImpl: (async () =>
        new Response(JSON.stringify({ results: 'not-an-array' }), { status: 200 })) as unknown as typeof fetch,
    });
    const response = await request(createApp(config, { airClient: brokenClient }))
      .get('/api/places?q=secret-query-value');
    expect(response.status).toBe(500);
    const logged = log.mock.calls.flat().join(' ');
    expect(logged).toContain('/api/places');
    expect(logged).not.toContain('secret-query-value');
  });

  it('serves deterministic guidance through the documented fallback endpoint', async () => {
    const response = await request(appWith()).post('/api/guidance').send({ context: assistantContext });
    expect(response.status).toBe(200);
    expect(response.body.fallback).toBe(true);
  });

  it('threads the injected server clock through plan and deterministic guidance routes', async () => {
    const now = new Date('2026-11-28T00:00:00.000Z');
    const app = createApp(config, { airClient: fakeAir, now: () => now });
    const plan = await request(app).post('/api/plan').send({ data: sampleAirQuality, profile });
    expect(plan.body.generatedAt).toBe(now.toISOString());
    const guidance = await request(app).post('/api/guidance').send({ context: assistantContext });
    expect(guidance.body.fallback).toBe(true);
    expect(guidance.body.bestWindow).toBe(
      findBestWindow(assistantContext.hourly, assistantContext.profile, now).label,
    );
  });

  it('applies the assistant rate limit when enabled', async () => {
    const limitedConfig = loadConfig({
      NODE_ENV: 'test',
      RATE_LIMIT_ENABLED: 'true',
      GEMINI_API_KEY: '',
    });
    const app = createApp(limitedConfig, { airClient: fakeAir });
    const statuses: number[] = [];
    for (let index = 0; index < 21; index += 1) {
      const response = await request(app).post('/api/assistant').send({ context: assistantContext });
      statuses.push(response.status);
    }
    expect(statuses.slice(0, 20)).toEqual(Array(20).fill(200));
    expect(statuses[20]).toBe(429);
  });

  it('uses the real Open-Meteo request builder for geocoding base URLs', () => {
    expect(createOpenMeteoClient({ airBase: 'https://example.com', geoBase: 'https://example.org', timeoutMs: 1000 })).toBeTruthy();
  });
});
