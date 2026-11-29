import { describe, expect, it } from 'vitest';
import { allowedOrigins, loadConfig } from '../../server/src/config.js';

describe('environment validation', () => {
  it('applies safe defaults and parses origins', () => {
    const config = loadConfig({ NODE_ENV: 'test', ALLOWED_ORIGINS: 'http://localhost:5173, https://app.example/' });
    expect(config.PORT).toBe(3001);
    expect(config.RATE_LIMIT_ENABLED).toBe(true);
    expect(config.GEMINI_API_KEY).toBe('');
    expect(allowedOrigins(config)).toEqual(['http://localhost:5173', 'https://app.example']);
  });

  it('starts production with rate limiting enabled when the flag is unset', () => {
    const config = loadConfig({ NODE_ENV: 'production', ALLOWED_ORIGINS: 'https://app.example' });
    expect(config.RATE_LIMIT_ENABLED).toBe(true);
  });

  it('allows Vercel deployment origins automatically', () => {
    const config = loadConfig({
      NODE_ENV: 'production',
      RATE_LIMIT_ENABLED: 'true',
      VERCEL_PROJECT_PRODUCTION_URL: 'airwise-ai-five.vercel.app',
      VERCEL_BRANCH_URL: 'airwise-ai-five-git-main-abbujani1.vercel.app',
      VERCEL_URL: 'airwise-ai-five-abc123.vercel.app',
    });
    expect(allowedOrigins(config)).toEqual([
      'http://localhost:5173',
      'https://airwise-ai-five.vercel.app',
      'https://airwise-ai-five-git-main-abbujani1.vercel.app',
      'https://airwise-ai-five-abc123.vercel.app',
    ]);
  });

  it('rejects invalid ports', () => {
    expect(() => loadConfig({ PORT: '99999' })).toThrow(/Invalid environment configuration/);
  });

  it('rejects wildcard CORS and disabled rate limits in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', ALLOWED_ORIGINS: '*' })).toThrow(/Wildcard CORS/);
    expect(() => loadConfig({ NODE_ENV: 'production', RATE_LIMIT_ENABLED: 'false' })).toThrow(/Rate limiting/);
  });
});
