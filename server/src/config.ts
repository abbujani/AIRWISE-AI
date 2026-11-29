import { z } from 'zod';

const booleanish = z.enum(['true', 'false']).default('true').transform((value) => value === 'true');
const host = z.string().trim().min(1).max(253).optional();

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
  VERCEL_URL: host,
  VERCEL_BRANCH_URL: host,
  VERCEL_PROJECT_PRODUCTION_URL: host,
  GEMINI_API_KEY: z.string().trim().max(200).default(''),
  GEMINI_MODEL: z.string().trim().min(1).max(80).default('gemini-3.5-flash-lite'),
  AIR_QUALITY_API_BASE: z.string().url().default('https://air-quality-api.open-meteo.com'),
  GEOCODING_API_BASE: z.string().url().default('https://geocoding-api.open-meteo.com'),
  REVERSE_GEOCODE_API_BASE: z
    .string()
    .url()
    .default('https://api.bigdatacloud.net/data/reverse-geocode-client'),
  API_CACHE_TTL_MS: z.coerce.number().int().min(0).max(3_600_000).default(600_000),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(12_000),
  PROVIDER_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(8_000),
  RATE_LIMIT_ENABLED: booleanish,
});

export type AppConfig = z.infer<typeof schema>;

/** Fails fast on invalid configuration. Secrets are never logged. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.') || 'root').join(', ');
    throw new Error(`Invalid environment configuration: ${fields}`);
  }
  const config = parsed.data;
  if (config.NODE_ENV === 'production' && config.ALLOWED_ORIGINS.includes('*')) {
    throw new Error('Wildcard CORS origins are not allowed in production');
  }
  if (config.NODE_ENV === 'production' && config.RATE_LIMIT_ENABLED === false) {
    throw new Error('Rate limiting cannot be disabled in production');
  }
  return config;
}

export function allowedOrigins(config: AppConfig): string[] {
  const configured = config.ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const vercelOrigins = [
    config.VERCEL_PROJECT_PRODUCTION_URL,
    config.VERCEL_BRANCH_URL,
    config.VERCEL_URL,
  ]
    .map((value) => (value ? `https://${value.replace(/\/$/, '')}` : ''))
    .filter(Boolean);
  return [...new Set([...configured, ...vercelOrigins])];
}
