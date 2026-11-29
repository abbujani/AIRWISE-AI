import type {
  AirQualityData,
  AssistantContext,
  AssistantAdvice,
  CityResult,
  DailyPlan,
  FamilyProfile,
} from '../../shared/types';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly details?: Array<{ field: string; message: string }>) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ErrorEnvelope {
  error?: unknown;
  details?: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readError(payload: unknown, status: number): ApiError {
  const envelope = asRecord(payload) as ErrorEnvelope | null;
  const message = typeof envelope?.error === 'string' && envelope.error ? envelope.error : `Request failed (${status})`;
  const details = Array.isArray(envelope?.details)
    ? envelope.details.filter(
        (item): item is { field: string; message: string } =>
          typeof item === 'object' && item !== null && 'field' in item && 'message' in item,
      )
    : undefined;
  return new ApiError(message, status, details);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      signal: AbortSignal.timeout(20_000),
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
  return payload as T;
}

export const api = {
  health: () => request<{ status: string; aiConfigured: boolean; airProvider: string }>('/health'),
  places: (query: string) =>
    request<{ results?: unknown }>(`/places?q=${encodeURIComponent(query)}`).then((data) =>
      Array.isArray(data.results) ? (data.results as CityResult[]) : [],
    ),
  reverseGeocode: (latitude: number, longitude: number) =>
    request<CityResult>(`/reverse-geocode?lat=${latitude}&lon=${longitude}`),
  airQuality: (params: { lat: number; lon: number; name: string; region?: string; country?: string }, refresh = false) => {
    const search = new URLSearchParams({
      lat: String(params.lat),
      lon: String(params.lon),
      name: params.name,
      ...(params.region ? { region: params.region } : {}),
      ...(params.country ? { country: params.country } : {}),
      ...(refresh ? { refresh: 'true' } : {}),
    });
    return request<AirQualityData>(`/aqi?${search.toString()}`);
  },
  assistant: (context: AssistantContext) =>
    request<AssistantAdvice>('/assistant', { method: 'POST', body: JSON.stringify({ context }) }),
  plan: (data: AirQualityData, profile: FamilyProfile) =>
    request<DailyPlan>('/plan', { method: 'POST', body: JSON.stringify({ data, profile }) }),
};
