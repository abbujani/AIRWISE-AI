import { z } from 'zod';
import type { CityResult } from '../../../shared/types.js';
import { fetchJson, parseProviderPayload } from '../http.js';
import { cleanText } from '../text.js';

const optionalText = z
  .string()
  .transform((value) => cleanText(value, 120))
  .pipe(z.string().max(120))
  .optional();

const reverseSchema = z.object({
  city: optionalText,
  locality: optionalText,
  principalSubdivision: optionalText,
  countryName: optionalText,
});

export interface ReverseGeocodeClient {
  lookup(location: { latitude: number; longitude: number }): Promise<CityResult>;
}

/** Resolves device coordinates to a labelled city/state without storing the device location. */
export function createReverseGeocodeClient(config: {
  baseUrl: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}): ReverseGeocodeClient {
  return {
    async lookup({ latitude, longitude }) {
      const url = new URL(config.baseUrl);
      url.searchParams.set('latitude', latitude.toFixed(5));
      url.searchParams.set('longitude', longitude.toFixed(5));
      url.searchParams.set('localityLanguage', 'en');

      const parsed = parseProviderPayload(
        reverseSchema,
        await fetchJson(url, config.timeoutMs, config.fetchImpl),
      );

      return {
        id: `${latitude.toFixed(4)},${longitude.toFixed(4)}`,
        name: parsed.city || parsed.locality || 'Current location',
        region: parsed.principalSubdivision,
        country: parsed.countryName,
        latitude,
        longitude,
      };
    },
  };
}
