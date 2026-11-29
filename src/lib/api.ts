import type { z } from 'zod';
import {
  airQualitySchema,
  assistantAdviceSchema,
  cityResultSchema,
  dailyPlanSchema,
  healthSchema,
  placesSchema,
} from '../../shared/apiSchemas';
import type { AirQualityData, AssistantContext, FamilyProfile } from '../../shared/types';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';
const REQUEST_TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly details?: Array<{ field: string; message: string }>) {
    super(message);
    this.name = 'ApiError';
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readError(payload: unknown, status: number): ApiError {
  const envelope = asRecord(payload);
  const message = typeof envelope?.error === 'string' && envelope.error ? envelope.error : `Request failed (${status})`;
  const details = Array.isArray(envelope?.details)
    ? envelope.details.filter(
        (item): item is { field: string; message: string } =>
          typeof item === 'object' &&
          item !== null &&
          'field' in item &&
          typeof item.field === 'string' &&
          'message' in item &&
          typeof item.message === 'string',
      )
    : undefined;
  return new ApiError(message, status, details);
}

async function request<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  let response: Response;
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      signal: init?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new ApiError('The server took too long to respond. Please retry.', 408);
    }
    throw new ApiError('Cannot reach the AirWise API. Check that the backend is running.', 0);
  }

  const text = await response.text().catch(() => '');
  let payload: unknown = {};
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = {};
    }
  }

  if (!response.ok) throw readError(payload, response.status);
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError('The server returned unexpected data. Please retry.', response.status);
  }
  return parsed.data;
}

export const api = {
  health: () => request('/health', healthSchema),
  places: (query: string) =>
    request(`/places?q=${encodeURIComponent(query)}`, placesSchema).then((data) => data.results),
  reverseGeocode: (latitude: number, longitude: number) =>
    request(`/reverse-geocode?lat=${latitude}&lon=${longitude}`, cityResultSchema),
  airQuality: (params: { lat: number; lon: number; name: string; region?: string; country?: string }, refresh = false) => {
    const search = new URLSearchParams({
      lat: String(params.lat),
      lon: String(params.lon),
      name: params.name,
      ...(params.region ? { region: params.region } : {}),
      ...(params.country ? { country: params.country } : {}),
      ...(refresh ? { refresh: 'true' } : {}),
    });
    return request(`/aqi?${search.toString()}`, airQualitySchema);
  },
  assistant: (context: AssistantContext) =>
    request('/assistant', assistantAdviceSchema, { method: 'POST', body: JSON.stringify({ context }) }),
  plan: (data: AirQualityData, profile: FamilyProfile) =>
    request('/plan', dailyPlanSchema, { method: 'POST', body: JSON.stringify({ data, profile }) }),
};
