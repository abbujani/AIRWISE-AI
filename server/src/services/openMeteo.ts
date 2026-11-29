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
import { fetchJson, parseProviderPayload } from '../http.js';
import { cleanText } from '../text.js';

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

const providerText = (max = 120) =>
  z
    .string()
    .transform((value) => cleanText(value, max))
    .pipe(z.string().min(1).max(max));

const optionalProviderText = (max = 120) =>
  z
    .string()
    .transform((value) => cleanText(value, max))
    .pipe(z.string().max(max))
    .optional();

const geoSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().optional(),
        name: providerText(),
        admin1: optionalProviderText(),
        country: optionalProviderText(),
        latitude: z.number(),
        longitude: z.number(),
        population: z.number().optional(),
      }),
    )
    .optional(),
  error: z.boolean().optional(),
  reason: z.string().optional(),
});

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

function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Aggregates provider hourly samples once, in O(hours), for daily summaries. */
export function buildDailySummaries(hourly: HourSample[]): DaySummary[] {
  const grouped = new Map<string, { aqi: number[]; pm25: number[] }>();
  for (const sample of hourly) {
    const date = sample.time.slice(0, 10);
    const bucket = grouped.get(date) ?? { aqi: [], pm25: [] };
    if (sample.aqi !== null) bucket.aqi.push(sample.aqi);
    if (sample.pollutants.pm2_5 !== null) bucket.pm25.push(sample.pollutants.pm2_5);
    grouped.set(date, bucket);
  }
  return [...grouped.entries()]
    .map(([date, bucket]) => ({
      date,
      maxAqi: bucket.aqi.length ? Math.max(...bucket.aqi) : null,
      meanAqi: average(bucket.aqi),
      maxPm25: bucket.pm25.length ? Math.max(...bucket.pm25) : null,
      meanPm25: average(bucket.pm25),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Provider timestamps are local wall-clock strings; parse them in one clock. */
function providerTimestamp(value: string): number {
  const withZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;
  const parsed = Date.parse(withZone);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

const minuteKey = (value: string) => value.slice(0, 16);

export interface OpenMeteoClient {
  fetchAirQuality(location: LocationInfo): Promise<AirQualityData>;
  searchCities(query: string): Promise<CityResult[]>;
}

export function createOpenMeteoClient(
  config: {
    airBase: string;
    geoBase: string;
    timeoutMs: number;
    fetchImpl?: typeof fetch;
    now?: () => Date;
  },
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

      const parsed = parseProviderPayload(airSchema, await fetchJson(url, config.timeoutMs, config.fetchImpl));
      if (parsed.error) throw new Error(parsed.reason ?? 'Air-quality provider error');

      const current = parsed.current ?? {};
      const hourlyRaw = parsed.hourly ?? {};
      const times = stringArray(hourlyRaw.time);
      const aqiSeries = numberArray(hourlyRaw.us_aqi);

      const seriesByKey: Record<PollutantKey, Array<number | null>> = {
        pm2_5: numberArray(hourlyRaw.pm2_5),
        pm10: numberArray(hourlyRaw.pm10),
        ozone: numberArray(hourlyRaw.ozone),
        nitrogen_dioxide: numberArray(hourlyRaw.nitrogen_dioxide),
        carbon_monoxide: numberArray(hourlyRaw.carbon_monoxide),
      };

      const hourly: HourSample[] = times.map((time, index) => ({
        time,
        aqi: aqiSeries[index] ?? null,
        pollutants: {
          pm2_5: seriesByKey.pm2_5[index] ?? null,
          pm10: seriesByKey.pm10[index] ?? null,
          ozone: seriesByKey.ozone[index] ?? null,
          nitrogen_dioxide: seriesByKey.nitrogen_dioxide[index] ?? null,
          carbon_monoxide: seriesByKey.carbon_monoxide[index] ?? null,
        },
      }));

      const pollutants: PollutantValues = {
        pm2_5: numberOrNull(current.pm2_5),
        pm10: numberOrNull(current.pm10),
        ozone: numberOrNull(current.ozone),
        nitrogen_dioxide: numberOrNull(current.nitrogen_dioxide),
        carbon_monoxide: numberOrNull(current.carbon_monoxide),
      };

      // Prefer the current sample; if absent, use the newest hourly sample at or
      // before the provider's current time (or the injected clock) — never a
      // future forecast hour.
      const currentTime = typeof current.time === 'string' ? current.time : null;
      const referenceTime = currentTime ?? (config.now?.() ?? new Date()).toISOString();
      const fallbackSample = hourly
        .filter((sample) => sample.aqi !== null && minuteKey(sample.time) <= minuteKey(referenceTime))
        .at(-1);
      const aqi = numberOrNull(current.us_aqi) ?? fallbackSample?.aqi ?? null;
      const observedAt = currentTime ?? fallbackSample?.time ?? null;

      const daily = buildDailySummaries(hourly);
      const notes: string[] = [];
      if (aqi === null) notes.push('The provider did not return a current US AQI value for this location.');
      const referenceMs = providerTimestamp(referenceTime);
      const observedMs = observedAt ? providerTimestamp(observedAt) : Number.NaN;
      const ageMs =
        Number.isFinite(referenceMs) && Number.isFinite(observedMs)
          ? Math.max(0, referenceMs - observedMs)
          : Number.POSITIVE_INFINITY;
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
        fetchedAt: (config.now?.() ?? new Date()).toISOString(),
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
      const parsed = parseProviderPayload(geoSchema, await fetchJson(url, config.timeoutMs, config.fetchImpl));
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
