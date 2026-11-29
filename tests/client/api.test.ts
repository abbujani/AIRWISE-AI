import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../../src/lib/api';
import { location, sampleAirQuality } from '../fixtures';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('browser API client', () => {
  it('returns parsed health data for a valid response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ status: 'ok', aiConfigured: true, airProvider: 'Open-Meteo', timestamp: '2026-11-30T09:00:00.000Z' }),
      ),
    );
    await expect(api.health()).resolves.toMatchObject({ status: 'ok', aiConfigured: true });
  });

  it('rejects a successful response whose shape does not match the shared contract', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ status: 'ok', aiConfigured: 'yes' })),
    );
    await expect(api.health()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'The server returned unexpected data. Please retry.',
    });
  });

  it('preserves server validation details and status on an error response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            error: 'Invalid request',
            details: [
              { field: 'context.aqi', message: 'Expected number' },
              { field: 7, message: 'Discard malformed detail' },
            ],
          },
          422,
        ),
      ),
    );
    const error = await api.assistant({
      question: 'What should we do?',
      location,
      aqi: null,
      category: { level: 'unknown', label: 'Unavailable', range: '—', explanation: 'x', guidance: 'y' },
      pollutants: { pm2_5: null, pm10: null, ozone: null, nitrogen_dioxide: null, carbon_monoxide: null },
      hourly: [],
      localTime: '2026-11-30T09:00:00',
      profile: {
        householdName: 'Test family',
        members: [],
        preferredCommute: 'walk',
        outdoorTime: 'medium',
        activityTime: 'morning',
        budget: 'low',
      },
      history: [],
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, message: 'Invalid request' });
    expect((error as ApiError).details).toEqual([{ field: 'context.aqi', message: 'Expected number' }]);
  });

  it('maps a network failure to a retryable client error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('socket closed')));
    await expect(api.health()).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Cannot reach the AirWise API. Check that the backend is running.',
    });
  });

  it('encodes search text and preserves the refresh flag', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      return Promise.resolve(
        jsonResponse(url.includes('/api/places') ? { results: [location] } : sampleAirQuality),
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    await api.places('New Delhi & NCR');
    await api.airQuality({ lat: 28.6, lon: 77.2, name: 'Delhi' }, true);
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls[0]).toContain('/api/places?q=New%20Delhi%20%26%20NCR');
    expect(urls[1]).toContain('refresh=true');
  });
});
