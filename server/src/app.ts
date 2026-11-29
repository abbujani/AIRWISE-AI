import cors from 'cors';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z, ZodError, type ZodType } from 'zod';
import { categoryForAqi } from '../../shared/aqi.js';
import { buildDailyPlan, deterministicAdvice } from '../../shared/planning.js';
import type { AirQualityData, AssistantContext, CityResult } from '../../shared/types.js';
import { TtlCache } from './cache.js';
import { allowedOrigins, type AppConfig } from './config.js';
import { createGeminiService, type GeminiService } from './services/gemini.js';
import { createOpenMeteoClient, unavailableAirQuality, type OpenMeteoClient } from './services/openMeteo.js';
import { createReverseGeocodeClient, type ReverseGeocodeClient } from './services/reverseGeocode.js';
import {
  aqiQuerySchema,
  assistantBodySchema,
  placeQuerySchema,
  planBodySchema,
  reverseQuerySchema,
} from './validation.js';

export interface AppDependencies {
  airClient?: OpenMeteoClient;
  aiService?: GeminiService;
  reverseClient?: ReverseGeocodeClient;
  now?: () => Date;
}

function validate<T>(schema: ZodType<T>, value: unknown): T {
  return schema.parse(value);
}

type RawAssistantContext = z.infer<typeof assistantBodySchema>['context'];

/** Server-owned defaults live in one place so both assistant routes agree. */
function normalizeAssistantContext(raw: RawAssistantContext): AssistantContext {
  return {
    ...raw,
    location: {
      ...raw.location,
      id: raw.location.id ?? 'selected',
      name: raw.location.name ?? 'Selected location',
    },
    category: categoryForAqi(raw.aqi),
    history: raw.history.slice(-6),
  };
}

/** Internal status-bearing error used for explicit CORS rejection. */
class StatusError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = 'StatusError';
  }
}

/** Centralised safe error handler - internal messages never reach clients. */
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Invalid request',
      details: error.issues.slice(0, 6).map((issue) => ({
        field: issue.path.join('.') || 'request',
        message: issue.message,
      })),
    });
    return;
  }
  const errorStatus = typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined;
  const status = typeof errorStatus === 'number' && errorStatus >= 400 && errorStatus < 500 ? errorStatus : 500;
  if (status === 500) {
    // Log the route and error class only: provider messages and request bodies
    // can contain user-supplied text and must not be copied into logs.
    const route = req.originalUrl.split('?')[0] ?? req.path;
    const kind = error instanceof Error ? error.name : 'unknown';
    console.error(`[airwise-api] ${req.method} ${route} failed (${kind})`);
  }
  const message =
    status === 400
      ? 'Invalid request'
      : status === 403
        ? 'Origin not allowed'
        : status === 413
          ? 'Payload too large'
          : status === 429
            ? 'Too many requests'
            : 'Request could not be completed';
  res.status(status).json({ error: message });
};

export function createApp(config: AppConfig, deps: AppDependencies = {}) {
  const app = express();
  const now = deps.now ?? (() => new Date());
  const airClient = deps.airClient ?? createOpenMeteoClient({
    airBase: config.AIR_QUALITY_API_BASE,
    geoBase: config.GEOCODING_API_BASE,
    timeoutMs: config.PROVIDER_TIMEOUT_MS,
    now,
  });
  const aiService = deps.aiService ?? createGeminiService({
    apiKey: config.GEMINI_API_KEY,
    model: config.GEMINI_MODEL,
    timeoutMs: config.AI_TIMEOUT_MS,
  });
  const reverseClient = deps.reverseClient ?? createReverseGeocodeClient({
    baseUrl: config.REVERSE_GEOCODE_API_BASE,
    timeoutMs: config.PROVIDER_TIMEOUT_MS,
  });
  const cache = new TtlCache(config.API_CACHE_TTL_MS);
  const validOrigins = allowedOrigins(config);

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || validOrigins.includes(origin)) return callback(null, true);
        return callback(new StatusError(403, 'Origin not allowed'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '48kb' }));

  if (config.RATE_LIMIT_ENABLED !== false) {
    app.use(
      '/api',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 240,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { error: 'Too many requests. Please try again shortly.' },
      }),
    );
  }

  const aiLimiter: RequestHandler =
    config.RATE_LIMIT_ENABLED === false
      ? (_req, _res, next) => next()
      : rateLimit({
          windowMs: 15 * 60 * 1000,
          limit: 20,
          standardHeaders: 'draft-7',
          legacyHeaders: false,
          message: { error: 'Assistant rate limit reached. Please try again shortly.' },
        });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: aiService.isConfigured,
      airProvider: 'Open-Meteo (CAMS ensemble)',
      timestamp: now().toISOString(),
    });
  });

  app.get('/api/places', async (req, res, next) => {
    try {
      const { q } = validate(placeQuerySchema, req.query);
      const key = `places:${q.toLowerCase()}`;
      const cached = cache.get<Awaited<ReturnType<OpenMeteoClient['searchCities']>>>(key);
      if (cached) return res.json({ results: cached });
      const results = await cache.dedupe(key, () => airClient.searchCities(q));
      cache.set(key, results);
      return res.json({ results });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/reverse-geocode', async (req, res, next) => {
    try {
      const { lat, lon } = validate(reverseQuerySchema, req.query);
      const key = `reverse:${lat.toFixed(4)}:${lon.toFixed(4)}`;
      const cached = cache.get<CityResult>(key);
      if (cached) return res.json(cached);
      const result = await cache.dedupe(key, () =>
        reverseClient.lookup({ latitude: lat, longitude: lon }),
      );
      cache.set(key, result);
      return res.json(result);
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/aqi', async (req, res, next) => {
    try {
      const query = validate(aqiQuerySchema, req.query);
      const location = {
        id: `${query.lat.toFixed(3)},${query.lon.toFixed(3)}`,
        name: query.name ?? 'Selected location',
        region: query.region,
        country: query.country,
        latitude: query.lat,
        longitude: query.lon,
      };
      const key = `aqi:${location.latitude.toFixed(3)}:${location.longitude.toFixed(3)}:${query.name.toLowerCase()}`;
      const cached = cache.get<AirQualityData>(key);
      if (cached && query.refresh !== 'true') return res.json(cached);

      const load = async (): Promise<AirQualityData> => {
        try {
          const data = await airClient.fetchAirQuality(location);
          cache.set(key, data);
          return data;
        } catch (providerError) {
          const message = providerError instanceof Error ? providerError.message.slice(0, 120) : 'unknown error';
          const fallback = cached
            ? {
                ...cached,
                live: cached.live,
                stale: true,
                notes: [...cached.notes, `Refresh failed: ${message}. Showing cached values.`].slice(-10),
              }
            : unavailableAirQuality(location, message);
          cache.set(key, fallback);
          cache.markStale(key);
          return fallback;
        }
      };

      const data = query.refresh === 'true' ? await load() : await cache.dedupe(key, load);
      return res.json(data);
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/assistant', aiLimiter, async (req, res, next) => {
    try {
      const { context: raw } = validate(assistantBodySchema, req.body);
      const advice = await aiService.advise(normalizeAssistantContext(raw), now());
      return res.json(advice);
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/plan', (req, res, next) => {
    try {
      const { data: raw, profile } = validate(planBodySchema, req.body);
      const data: AirQualityData = {
        ...raw,
        location: { ...raw.location, id: raw.location.id ?? 'selected', name: raw.location.name ?? 'Selected location' },
        standard: 'US EPA AQI (as provided by Open-Meteo)',
        category: categoryForAqi(raw.aqi),
        source: 'Open-Meteo Air Quality API (CAMS ensemble)',
        sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
        live: !raw.stale,
      };
      return res.json(buildDailyPlan(data, profile, now()));
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/guidance', (req, res, next) => {
    try {
      const { context: raw } = validate(assistantBodySchema, req.body);
      return res.json(deterministicAdvice(normalizeAssistantContext(raw), now()));
    } catch (error) {
      return next(error);
    }
  });

  app.use(errorHandler);
  return app;
}
