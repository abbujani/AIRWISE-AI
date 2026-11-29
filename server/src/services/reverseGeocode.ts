import { z } from 'zod';
import type { CityResult } from '../../../shared/types.js';

const reverseSchema = z.object({
  city: z.string().max(120).optional(),
  locality: z.string().max(120).optional(),
  principalSubdivision: z.string().max(120).optional(),
  countryName: z.string().max(120).optional(),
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

      const doFetch = config.fetchImpl ?? fetch;
      const response = await doFetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(config.timeoutMs),
      });
      if (!response.ok) throw new Error(`Reverse geocoder responded with ${response.status}`);
      const parsed = reverseSchema.parse(await response.json());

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
