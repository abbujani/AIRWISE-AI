import { z } from 'zod';
import type {
  AqiCategory,
  AirQualityData,
  AssistantAdvice,
  CityResult,
  DailyPlan,
  DaySummary,
  HourSample,
  LocationInfo,
  PlannerBlock,
  PollutantValues,
} from './types.js';

/**
 * Runtime contracts for browser API responses. These schemas live in `shared/`
 * so the client never has to trust a successful HTTP status as proof of shape.
 */

const locationInfoObject = z.object({
  id: z.string(),
  name: z.string().min(1),
  region: z.string().optional(),
  country: z.string().optional(),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  timezone: z.string().optional(),
});

export const locationInfoSchema: z.ZodType<LocationInfo> = locationInfoObject;

export const cityResultSchema: z.ZodType<CityResult> = locationInfoObject.extend({
  population: z.number().int().nonnegative().optional(),
});

export const placesSchema = z.object({
  results: z.array(cityResultSchema),
});

export const healthSchema = z.object({
  status: z.string(),
  aiConfigured: z.boolean(),
  airProvider: z.string(),
  timestamp: z.string().optional(),
});

const pollutantValuesSchema: z.ZodType<PollutantValues> = z.object({
  pm2_5: z.number().finite().nullable(),
  pm10: z.number().finite().nullable(),
  ozone: z.number().finite().nullable(),
  nitrogen_dioxide: z.number().finite().nullable(),
  carbon_monoxide: z.number().finite().nullable(),
});

const aqiCategorySchema: z.ZodType<AqiCategory> = z.object({
  level: z.enum(['good', 'moderate', 'sensitive', 'unhealthy', 'very-unhealthy', 'hazardous', 'unknown']),
  label: z.string(),
  range: z.string(),
  explanation: z.string(),
  guidance: z.string(),
});

const hourSampleSchema: z.ZodType<HourSample> = z.object({
  time: z.string(),
  aqi: z.number().finite().nullable(),
  pollutants: pollutantValuesSchema,
});

const daySummarySchema: z.ZodType<DaySummary> = z.object({
  date: z.string(),
  maxAqi: z.number().finite().nullable(),
  meanAqi: z.number().finite().nullable(),
  maxPm25: z.number().finite().nullable(),
  meanPm25: z.number().finite().nullable(),
});

export const airQualitySchema: z.ZodType<AirQualityData> = z.object({
  location: locationInfoSchema,
  standard: z.string(),
  aqi: z.number().finite().nullable(),
  category: aqiCategorySchema,
  pollutants: pollutantValuesSchema,
  hourly: z.array(hourSampleSchema),
  daily: z.array(daySummarySchema),
  observedAt: z.string().nullable(),
  fetchedAt: z.string(),
  source: z.string(),
  sourceUrl: z.string(),
  live: z.boolean(),
  stale: z.boolean(),
  notes: z.array(z.string()),
});

export const assistantAdviceSchema: z.ZodType<AssistantAdvice> = z.object({
  answer: z.string().min(1),
  bullets: z.array(z.string()),
  bestWindow: z.string(),
  confidence: z.enum(['high', 'medium', 'low']),
  dataUsed: z.array(z.string()),
  fallback: z.boolean(),
  notice: z.string().optional(),
});

const plannerBlockSchema: z.ZodType<PlannerBlock> = z.object({
  id: z.string(),
  title: z.string(),
  time: z.string(),
  recommendation: z.string(),
  alternative: z.string(),
  reason: z.string(),
  mode: z.enum(['outdoor', 'indoor', 'commute', 'home']),
});

export const dailyPlanSchema: z.ZodType<DailyPlan> = z.object({
  generatedAt: z.string(),
  location: z.string(),
  aqi: z.number().finite().nullable(),
  summary: z.string(),
  blocks: z.array(plannerBlockSchema),
});
