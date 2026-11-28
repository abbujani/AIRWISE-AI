import { describe, expect, it, vi } from 'vitest';
import { createOpenMeteoClient, unavailableAirQuality } from '../../server/src/services/openMeteo.js';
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

describe('Open-Meteo client', () => {
  it('transforms provider data without changing standards', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify(airPayload), { status: 200 })) as unknown as typeof fetch;
    const client = createOpenMeteoClient({ airBase: 'https://air.example', geoBase: 'https://geo.example', timeoutMs: 1000 });
    const original = globalThis.fetch;
    globalThis.fetch = fetchImpl;
    try {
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
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 })) as unknown as typeof fetch;
    const client = createOpenMeteoClient({ airBase: 'https://air.example', geoBase: 'https://geo.example', timeoutMs: 1000 });
    const original = globalThis.fetch;
    globalThis.fetch = fetchImpl;
    try {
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
});
