import { describe, expect, it, vi } from 'vitest';
import {
  buildDailySummaries,
  createOpenMeteoClient,
  unavailableAirQuality,
} from '../../server/src/services/openMeteo.js';
import type { HourSample } from '../../shared/types.js';
import { location } from '../fixtures';

const airPayload = {
  timezone: 'Asia/Kolkata',
  current: {
    time: '2026-11-28T09:00',
    us_aqi: 168,
    pm2_5: 88.4,
    pm10: 142.7,
    ozone: 54.2,
    nitrogen_dioxide: 31.1,
    carbon_monoxide: 610,
  },
  hourly: {
    time: ['2026-11-28T08:00', '2026-11-28T09:00', '2026-11-28T10:00'],
    us_aqi: [150, 168, 180],
    pm2_5: [70, 88, 95],
    pm10: [120, 140, 150],
    ozone: [40, 50, 60],
    nitrogen_dioxide: [20, 30, 35],
    carbon_monoxide: [500, 600, 650],
  },
};

const hourlyPayload = airPayload.hourly;

function jsonFetch(payload: unknown) {
  return (async () => new Response(JSON.stringify(payload), { status: 200 })) as unknown as typeof fetch;
}

function sample(time: string, aqi: number | null, pm25: number | null): HourSample {
  return {
    time,
    aqi,
    pollutants: {
      pm2_5: pm25,
      pm10: null,
      ozone: null,
      nitrogen_dioxide: null,
      carbon_monoxide: null,
    },
  };
}

describe('Open-Meteo client', () => {
  it('transforms provider data without changing standards', async () => {
    const fetchImpl = vi.fn(jsonFetch(airPayload));
    const original = globalThis.fetch;
    globalThis.fetch = fetchImpl;
    try {
      const client = createOpenMeteoClient({ airBase: 'https://air.example', geoBase: 'https://geo.example', timeoutMs: 1000 });
      const data = await client.fetchAirQuality(location);
      expect(data.aqi).toBe(168);
      expect(data.category.level).toBe('unhealthy');
      expect(data.standard).toContain('US EPA AQI');
      expect(data.hourly).toHaveLength(3);
      expect(data.daily).toHaveLength(1);
      expect(data.daily[0]?.meanAqi).toBeCloseTo(166);
      expect(data.pollutants.pm2_5).toBe(88.4);
      expect(data.live).toBe(true);
    } finally {
      globalThis.fetch = original;
    }
  });

  it('transforms geocoding results', async () => {
    const payload = { results: [{ id: 1, name: 'Delhi', admin1: 'Delhi', country: 'India', latitude: 28.6, longitude: 77.2 }] };
    const fetchImpl = vi.fn(jsonFetch(payload));
    const original = globalThis.fetch;
    globalThis.fetch = fetchImpl;
    try {
      const client = createOpenMeteoClient({ airBase: 'https://air.example', geoBase: 'https://geo.example', timeoutMs: 1000 });
      const results = await client.searchCities('delhi');
      expect(results[0]).toMatchObject({ name: 'Delhi', country: 'India' });
    } finally {
      globalThis.fetch = original;
    }
  });

  it('creates an explicitly unavailable snapshot', () => {
    const data = unavailableAirQuality(location, 'offline');
    expect(data.live).toBe(false);
    expect(data.aqi).toBeNull();
    expect(data.notes[0]).toContain('No example readings are substituted');
  });

  it('aggregates daily means and maxima in one pure pass', () => {
    const daily = buildDailySummaries([
      sample('2026-11-27T08:00', 40, 10),
      sample('2026-11-27T09:00', 60, 20),
      sample('2026-11-28T08:00', null, null),
      sample('2026-11-28T09:00', 180, 90),
    ]);
    expect(daily).toHaveLength(2);
    expect(daily[0]).toMatchObject({ date: '2026-11-27', maxAqi: 60, maxPm25: 20 });
    expect(daily[0]?.meanAqi).toBeCloseTo(50);
    expect(daily[0]?.meanPm25).toBeCloseTo(15);
    expect(daily[1]).toMatchObject({ date: '2026-11-28', maxAqi: 180, maxPm25: 90 });
    expect(daily[1]?.meanAqi).toBeCloseTo(180);
  });

  it('uses the newest observation at or before the provider time, never a future hour', async () => {
    const client = createOpenMeteoClient({
      airBase: 'https://air.example',
      geoBase: 'https://geo.example',
      timeoutMs: 1000,
      fetchImpl: jsonFetch({
        timezone: 'Asia/Kolkata',
        current: { time: '2026-11-28T09:30' },
        hourly: hourlyPayload,
      }),
      now: () => new Date('2026-11-28T09:30:00.000Z'),
    });
    const data = await client.fetchAirQuality(location);
    expect(data.aqi).toBe(168);
    expect(data.observedAt).toBe('2026-11-28T09:30');
    expect(data.hourly[2]?.aqi).toBe(180);
    expect(data.stale).toBe(false);
  });

  it('falls back to the injected clock when the provider omits current time', async () => {
    const client = createOpenMeteoClient({
      airBase: 'https://air.example',
      geoBase: 'https://geo.example',
      timeoutMs: 1000,
      fetchImpl: jsonFetch({ timezone: 'Asia/Kolkata', current: {}, hourly: hourlyPayload }),
      now: () => new Date('2026-11-28T09:30:00.000Z'),
    });
    const data = await client.fetchAirQuality(location);
    expect(data.aqi).toBe(168);
    expect(data.observedAt).toBe('2026-11-28T09:00');
    expect(data.notes).toHaveLength(0);
  });

  it('labels a missing AQI as unavailable rather than borrowing a forecast value', async () => {
    const client = createOpenMeteoClient({
      airBase: 'https://air.example',
      geoBase: 'https://geo.example',
      timeoutMs: 1000,
      fetchImpl: jsonFetch({
        timezone: 'Asia/Kolkata',
        current: {},
        hourly: { ...hourlyPayload, us_aqi: [null, null, null] },
      }),
      now: () => new Date('2026-11-28T09:30:00.000Z'),
    });
    const data = await client.fetchAirQuality(location);
    expect(data.aqi).toBeNull();
    expect(data.notes[0]).toContain('did not return a current US AQI');
    expect(data.stale).toBe(true);
  });

  it('cleans provider place names before returning them', async () => {
    const client = createOpenMeteoClient({
      airBase: 'https://air.example',
      geoBase: 'https://geo.example',
      timeoutMs: 1000,
      fetchImpl: jsonFetch({
        results: [{ id: 1, name: '  New\tDelhi  ', admin1: 'Delhi', country: 'India', latitude: 28.6, longitude: 77.2 }],
      }),
    });
    const results = await client.searchCities('delhi');
    expect(results[0]?.name).toBe('New Delhi');
  });
});
