import { z } from 'zod';
import { categoryForAqi } from '../../../shared/aqi.js';
import type {
  AirQualityData,
  CityResult,
  DaySummary,
  HourSample,
  LocationInfo,
  PollutantKey,
  PollutantValues,
} from '../../../shared/types.js';

const CURRENT_VARIABLES = [
  'us_aqi',
  'pm2_5',
  'pm10',
  'ozone',
  'nitrogen_dioxide',
  'carbon_monoxide',
] as const;

const airSchema = z.object({
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  timezone: z.string().optional(),
  current: z.record(z.string(), z.unknown()).optional(),
  hourly: z.record(z.string(), z.unknown()).optional(),
  error: z.boolean().optional(),
  reason: z.string().optional(),
});

const geoSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().optional(),
        name: z.string(),
        admin1: z.string().optional(),
        country: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
        population: z.number().optional(),
      }),
    )
    .optional(),
  error: z.boolean().optional(),
  reason: z.string().optional(),
});

const POLLUTANT_FIELDS: Record<PollutantKey, string> = {
  pm2_5: 'pm2_5',
  pm10: 'pm10',
  ozone: 'ozone',
  nitrogen_dioxide: 'nitrogen_dioxide',
  carbon_monoxide: 'carbon_monoxide',
};

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function numberArray(value: unknown): Array<number | null> {
  return Array.isArray(value) ? value.map(numberOrNull) : [];
}

function emptyPollutants(): PollutantValues {
  return { pm2_5: null, pm10: null, ozone: null, nitrogen_dioxide: null, carbon_monoxide: null };
}

async function getJson(url: URL, timeoutMs: number): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Provider responded with ${response.status}`);
  return response.json();
}

export interface OpenMeteoClient {
  fetchAirQuality(location: LocationInfo): Promise<AirQualityData>;
  searchCities(query: string): Promise<CityResult[]>;
}

export function createOpenMeteoClient(
  config: { airBase: string; geoBase: string; timeoutMs: number },
): OpenMeteoClient {
  return {
    async fetchAirQuality(location) {
      const url = new URL('/v1/air-quality', config.airBase);
      url.searchParams.set('latitude', location.latitude.toFixed(4));
      url.searchParams.set('longitude', location.longitude.toFixed(4));
      url.searchParams.set('current', CURRENT_VARIABLES.join(','));
      url.searchParams.set('hourly', CURRENT_VARIABLES.join(','));
      url.searchParams.set('past_days', '2');
      url.searchParams.set('forecast_days', '3');
      url.searchParams.set('timezone', 'auto');

      const parsed = airSchema.parse(await getJson(url, config.timeoutMs));
      if (parsed.error) throw new Error(parsed.reason ?? 'Air-quality provider error');

      const current = parsed.current ?? {};
      const hourlyRaw = parsed.hourly ?? {};
      const times = stringArray(hourlyRaw.time);
      const aqiSeries = numberArray(hourlyRaw.us_aqi);
      const seriesByKey = Object.fromEntries(
        (Object.keys(POLLUTANT_FIELDS) as PollutantKey[]).map((key) => [
          key,
          numberArray(hourlyRaw[POLLUTANT_FIELDS[key] ?? key]),
        ]),
      ) as Record<PollutantKey, Array<number | null>>;

      const hourly: HourSample[] = times.map((time, index) => ({
        time,
        aqi: aqiSeries[index] ?? null,
        pollutants: Object.fromEntries(
          (Object.keys(POLLUTANT_FIELDS) as PollutantKey[]).map((key) => [key, seriesByKey[key]?.[index] ?? null]),
        ) as PollutantValues,
      }));

      const pollutants = Object.fromEntries(
        (Object.keys(POLLUTANT_FIELDS) as PollutantKey[]).map((key) => [key, numberOrNull(current[key])]),
      ) as PollutantValues;
      const aqi = numberOrNull(current.us_aqi) ?? hourly.find((sample) => sample.aqi !== null)?.aqi ?? null;
      const observedAt = typeof current.time === 'string' ? current.time : (hourly.at(-1)?.time ?? null);

      const dailyMap = new Map<string, DaySummary>();
      for (const sample of hourly) {
        const date = sample.time.slice(0, 10);
        const existing = dailyMap.get(date) ?? {
          date,
          maxAqi: null,
          meanAqi: null,
          maxPm25: null,
          meanPm25: null,
        };
        const aqiValues: number[] = [];
        const pmValues: number[] = [];
        if (sample.aqi !== null) aqiValues.push(sample.aqi);
        if (sample.pollutants.pm2_5 !== null) pmValues.push(sample.pollutants.pm2_5);
        dailyMap.set(date, {
          date,
          maxAqi: Math.max(existing.maxAqi ?? -Infinity, ...aqiValues) === -Infinity ? null : Math.max(existing.maxAqi ?? -Infinity, ...aqiValues),
          meanAqi: null,
          maxPm25: Math.max(existing.maxPm25 ?? -Infinity, ...pmValues) === -Infinity ? null : Math.max(existing.maxPm25 ?? -Infinity, ...pmValues),
          meanPm25: null,
        });
      }
      const daily = [...dailyMap.values()].map((day) => {
        const rows = hourly.filter((sample) => sample.time.startsWith(day.date));
        const aqis = rows.map((row) => row.aqi).filter((value): value is number => value !== null);
        const pms = rows
          .map((row) => row.pollutants.pm2_5)
          .filter((value): value is number => value !== null);
        return {
          ...day,
          meanAqi: aqis.length ? aqis.reduce((a, b) => a + b, 0) / aqis.length : null,
          meanPm25: pms.length ? pms.reduce((a, b) => a + b, 0) / pms.length : null,
        };
      });

      const notes: string[] = [];
      if (aqi === null) notes.push('The provider did not return a current US AQI value for this location.');
      const ageMs = observedAt ? Date.now() - new Date(observedAt).getTime() : Number.POSITIVE_INFINITY;
      const stale = !Number.isFinite(ageMs) || ageMs > 6 * 60 * 60 * 1000;
      if (stale) notes.push('The newest available observation may be more than six hours old.');

      return {
        location: { ...location, timezone: parsed.timezone ?? location.timezone },
        standard: 'US EPA AQI (as provided by Open-Meteo)',
        aqi,
        category: categoryForAqi(aqi),
        pollutants,
        hourly,
        daily,
        observedAt,
        fetchedAt: new Date().toISOString(),
        source: 'Open-Meteo Air Quality API (CAMS ensemble)',
        sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
        live: true,
        stale,
        notes,
      };
    },

    async searchCities(query) {
      const url = new URL('/v1/search', config.geoBase);
      url.searchParams.set('name', query);
      url.searchParams.set('count', '8');
      url.searchParams.set('language', 'en');
      url.searchParams.set('format', 'json');
      const parsed = geoSchema.parse(await getJson(url, config.timeoutMs));
      if (parsed.error) throw new Error(parsed.reason ?? 'Geocoding provider error');
      return (parsed.results ?? []).map((result) => ({
        id: String(result.id ?? `${result.latitude},${result.longitude}`),
        name: result.name,
        region: result.admin1,
        country: result.country,
        latitude: result.latitude,
        longitude: result.longitude,
        population: result.population,
      }));
    },
  };
}

export function unavailableAirQuality(location: LocationInfo, reason: string): AirQualityData {
  return {
    location,
    standard: 'US EPA AQI (as provided by Open-Meteo)',
    aqi: null,
    category: categoryForAqi(null),
    pollutants: emptyPollutants(),
    hourly: [],
    daily: [],
    observedAt: null,
    fetchedAt: new Date().toISOString(),
    source: 'Open-Meteo Air Quality API (CAMS ensemble)',
    sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
    live: false,
    stale: true,
    notes: [`Live data unavailable: ${reason}. No example readings are substituted.`],
  };
}
