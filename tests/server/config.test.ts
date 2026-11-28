import { describe, expect, it } from 'vitest';
import { allowedOrigins, loadConfig } from '../../server/src/config.js';

describe('environment validation', () => {
  it('applies safe defaults and parses origins', () => {
    const config = loadConfig({ NODE_ENV: 'test', ALLOWED_ORIGINS: 'http://localhost:5173, https://app.example/' });
    expect(config.PORT).toBe(3001);
    expect(config.GEMINI_API_KEY).toBe('');
    expect(allowedOrigins(config)).toEqual(['http://localhost:5173', 'https://app.example']);
  });

  it('rejects invalid ports', () => {
    expect(() => loadConfig({ PORT: '99999' })).toThrow(/Invalid environment configuration/);
  });

  it('rejects wildcard CORS and disabled rate limits in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', ALLOWED_ORIGINS: '*' })).toThrow(/Wildcard CORS/);
    expect(() => loadConfig({ NODE_ENV: 'production', RATE_LIMIT_ENABLED: 'false' })).toThrow(/Rate limiting/);
  });
});
