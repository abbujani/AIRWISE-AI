import { z } from 'zod';
import { cleanText, cleanedText, optionalCleanedText } from './text.js';

const latitude = z.number().finite().min(-90).max(90);
const longitude = z.number().finite().min(-180).max(180);

/** Empty query parameters must not coerce to the valid coordinate (0, 0). */
const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const latitudeQuery = z.preprocess(blankToUndefined, z.coerce.number().pipe(latitude));
const longitudeQuery = z.preprocess(blankToUndefined, z.coerce.number().pipe(longitude));

const locationSchema = z.object({
  id: z.string().transform((value) => cleanText(value)).pipe(z.string().max(120)).default('selected'),
  name: cleanedText(120),
  region: optionalCleanedText(120),
  country: optionalCleanedText(120),
  latitude,
  longitude,
  timezone: optionalCleanedText(80),
});

const pollutantSchema = z.object({
  pm2_5: z.number().finite().min(0).max(5000).nullable(),
  pm10: z.number().finite().min(0).max(5000).nullable(),
  ozone: z.number().finite().min(0).max(5000).nullable(),
  nitrogen_dioxide: z.number().finite().min(0).max(5000).nullable(),
  carbon_monoxide: z.number().finite().min(0).max(50000).nullable(),
});

const categorySchema = z.object({
  level: z.enum(['good', 'moderate', 'sensitive', 'unhealthy', 'very-unhealthy', 'hazardous', 'unknown']),
  label: z.string().max(80),
  range: z.string().max(40),
  explanation: z.string().max(500),
  guidance: z.string().max(600),
});

const alertPreferencesSchema = z.object({
  poorAqi: z.boolean(),
  risingPm25: z.boolean(),
  forecastSpike: z.boolean(),
  activityChanges: z.boolean(),
  staleData: z.boolean(),
  aqiThreshold: z.number().int().min(50).max(400),
});

const profileSchema = z.object({
  householdName: cleanedText(80),
  members: z
    .array(
      z.object({
        id: z.string().max(80),
        label: cleanedText(60),
        outdoorPreference: z.enum(['low', 'medium', 'high']),
      }),
    )
    .max(12),
  preferredCommute: z.enum(['walk', 'transit', 'cycle', 'car']),
  outdoorTime: z.enum(['short', 'medium', 'long']),
  activityTime: z.enum(['morning', 'afternoon', 'evening', 'flexible']),
  budget: z.enum(['free', 'low', 'medium']),
  alerts: alertPreferencesSchema,
});

export const aqiQuerySchema = z.object({
  lat: latitudeQuery,
  lon: longitudeQuery,
  name: cleanedText(120).default('Selected location'),
  region: optionalCleanedText(120),
  country: optionalCleanedText(120),
  refresh: z.enum(['true', 'false']).optional(),
});

export const placeQuerySchema = z.object({
  q: cleanedText(80).refine((value) => value.length >= 2, { message: 'Query must be at least 2 characters' }),
});

export const reverseQuerySchema = z.object({
  lat: latitudeQuery,
  lon: longitudeQuery,
});

export const assistantBodySchema = z.object({
  context: z.object({
    question: cleanedText(600),
    location: locationSchema,
    aqi: z.number().finite().min(0).max(1000).nullable(),
    category: categorySchema,
    pollutants: pollutantSchema,
    hourly: z
      .array(
        z.object({
          time: z.string().max(40),
          aqi: z.number().finite().min(0).max(1000).nullable(),
        }),
      )
      .max(96),
    localTime: z.string().max(60),
    profile: profileSchema.omit({ alerts: true }),
    history: z
      .array(z.object({ role: z.enum(['user', 'assistant']), text: cleanedText(600) }))
      .max(8),
  }),
});

const daySummarySchema = z.object({
  date: z.string().max(20),
  maxAqi: z.number().finite().min(0).max(1000).nullable(),
  meanAqi: z.number().finite().min(0).max(1000).nullable(),
  maxPm25: z.number().finite().min(0).max(5000).nullable(),
  meanPm25: z.number().finite().min(0).max(5000).nullable(),
});

export const planBodySchema = z.object({
  profile: profileSchema,
  data: z.object({
    location: locationSchema,
    aqi: z.number().finite().min(0).max(1000).nullable(),
    category: categorySchema,
    pollutants: pollutantSchema,
    hourly: z
      .array(
        z.object({
          time: z.string().max(40),
          aqi: z.number().finite().min(0).max(1000).nullable(),
          pollutants: pollutantSchema,
        }),
      )
      .max(96),
    daily: z.array(daySummarySchema).max(200),
    observedAt: z.string().max(40).nullable(),
    fetchedAt: z.string().max(40),
    stale: z.boolean(),
    notes: z.array(z.string().max(300)).max(10),
  }),
});
