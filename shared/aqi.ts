import type { AqiCategory, AqiLevel, PollutantKey, PollutantValues } from './types.js';

export const POLLUTANTS: ReadonlyArray<{
  key: PollutantKey;
  label: string;
  unit: string;
  description: string;
}> = [
  { key: 'pm2_5', label: 'PM2.5', unit: 'µg/m³', description: 'Fine particles that can travel deep into the lungs.' },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³', description: 'Coarser particles such as dust and pollen fragments.' },
  { key: 'ozone', label: 'O₃', unit: 'µg/m³', description: 'Ground-level ozone, often higher on sunny afternoons.' },
  { key: 'nitrogen_dioxide', label: 'NO₂', unit: 'µg/m³', description: 'Traffic-related gas, often higher near busy roads.' },
  { key: 'carbon_monoxide', label: 'CO', unit: 'µg/m³', description: 'Gas from incomplete combustion, including vehicle exhaust.' },
];

const CATEGORIES: Record<AqiLevel, Omit<AqiCategory, 'level' | 'range'>> = {
  good: {
    label: 'Good',
    explanation: 'The US AQI index is in its lowest band (0–50).',
    guidance: 'Outdoor plans can go ahead as normal. Sensitive family members can still choose quieter, lower-traffic routes.',
  },
  moderate: {
    label: 'Moderate',
    explanation: 'The US AQI index is in the 51–100 band.',
    guidance: 'Outdoor time is generally reasonable. If symptoms occur, shorten strenuous activity and favour cleaner routes.',
  },
  sensitive: {
    label: 'Unhealthy for sensitive groups',
    explanation: 'The US AQI index is in the 101–150 band.',
    guidance: 'Keep strenuous outdoor activity short, move exercise indoors and choose a lower-traffic route. Children and older adults may prefer indoor play.',
  },
  unhealthy: {
    label: 'Unhealthy',
    explanation: 'The US AQI index is in the 151–200 band.',
    guidance: 'Move planned exercise indoors, keep outdoor trips brief and use recirculated air while driving.',
  },
  'very-unhealthy': {
    label: 'Very unhealthy',
    explanation: 'The US AQI index is in the 201–300 band.',
    guidance: 'Avoid outdoor exercise, keep windows closed and run a correctly sized particle filter if you have one.',
  },
  hazardous: {
    label: 'Hazardous',
    explanation: 'The US AQI index is above 300.',
    guidance: 'Stay indoors with filtered air, avoid unnecessary travel and follow local public-health advisories.',
  },
  unknown: {
    label: 'Data unavailable',
    explanation: 'No valid index value was returned by the provider.',
    guidance: 'Check a local official air-quality source before planning outdoor activity. Guidance is limited because measurements are missing.',
  },
};

const RANGES: Record<AqiLevel, string> = {
  good: '0–50',
  moderate: '51–100',
  sensitive: '101–150',
  unhealthy: '151–200',
  'very-unhealthy': '201–300',
  hazardous: '301+',
  unknown: '—',
};

/** Deterministic interpretation of the US EPA AQI scale. No medical claims. */
export function categoryForAqi(aqi: number | null | undefined): AqiCategory {
  if (aqi === null || aqi === undefined || !Number.isFinite(aqi) || aqi < 0) {
    return { level: 'unknown', range: RANGES.unknown, ...CATEGORIES.unknown };
  }
  const rounded = Math.round(aqi);
  let level: AqiLevel = 'hazardous';
  if (rounded <= 50) level = 'good';
  else if (rounded <= 100) level = 'moderate';
  else if (rounded <= 150) level = 'sensitive';
  else if (rounded <= 200) level = 'unhealthy';
  else if (rounded <= 300) level = 'very-unhealthy';
  return { level, range: RANGES[level], ...CATEGORIES[level] };
}

export const LEVEL_STYLE: Record<AqiLevel, { dot: string; chip: string; bar: string }> = {
  good: { dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200', bar: '#10b981' },
  moderate: { dot: 'bg-amber-400', chip: 'bg-amber-50 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200', bar: '#f59e0b' },
  sensitive: { dot: 'bg-orange-500', chip: 'bg-orange-50 text-orange-900 dark:bg-orange-500/15 dark:text-orange-200', bar: '#f97316' },
  unhealthy: { dot: 'bg-red-500', chip: 'bg-red-50 text-red-900 dark:bg-red-500/15 dark:text-red-200', bar: '#ef4444' },
  'very-unhealthy': { dot: 'bg-fuchsia-600', chip: 'bg-fuchsia-50 text-fuchsia-900 dark:bg-fuchsia-500/15 dark:text-fuchsia-200', bar: '#c026d3' },
  hazardous: { dot: 'bg-rose-800', chip: 'bg-rose-100 text-rose-950 dark:bg-rose-700/30 dark:text-rose-100', bar: '#881337' },
  unknown: { dot: 'bg-slate-400', chip: 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200', bar: '#94a3b8' },
};

const BAND_LABELS: Record<Exclude<AqiLevel, 'unknown'>, string> = {
  good: 'Good',
  moderate: 'Moderate',
  sensitive: 'Sensitive groups',
  unhealthy: 'Unhealthy',
  'very-unhealthy': 'Very unhealthy',
  hazardous: 'Hazardous',
};

/** Single source for the six EPA bands used by cards, charts and dashboards. */
export const AQI_BANDS = (Object.keys(BAND_LABELS) as Array<Exclude<AqiLevel, 'unknown'>>).map((level) => ({
  level,
  label: BAND_LABELS[level],
  range: RANGES[level],
  color: LEVEL_STYLE[level].bar,
}));

/** Formats a timestamp stored as an ISO string in the user's locale. */
export function formatTimestamp(value: string | null): string {
  if (!value) return 'Not reported';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not reported';
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatHour(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(11, 16) || value;
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(date);
}

export function formatDay(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
}

export function roundValue(value: number | null, digits = 1): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

/** Returns non-null pollutant values only, for charts and AI context. */
export function availablePollutants(values: PollutantValues): Array<{ key: PollutantKey; value: number }> {
  return POLLUTANTS.flatMap(({ key }) =>
    values[key] !== null && Number.isFinite(values[key]) ? [{ key, value: values[key] as number }] : [],
  );
}
