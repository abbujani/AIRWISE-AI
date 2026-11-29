import { type ZodType } from 'zod';

/**
 * Shared provider HTTP boundary: JSON-only requests, a hard timeout and a
 * consistent failure message. Provider-specific schemas stay at the call sites.
 */
export async function fetchJson(
  url: URL,
  timeoutMs: number,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Provider responded with ${response.status}`);
  return response.json();
}

/**
 * Converts upstream schema drift into an internal error instead of letting a
 * provider ZodError be reported as a client-side "Invalid request".
 */
export function parseProviderPayload<T>(schema: ZodType<T>, value: unknown): T {
  try {
    return schema.parse(value);
  } catch {
    throw new Error('Unexpected provider response');
  }
}
