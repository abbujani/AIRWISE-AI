import { z } from 'zod';
import { deterministicAdvice } from '../../../shared/planning.js';
import type { AssistantAdvice, AssistantContext } from '../../../shared/types.js';

const responseSchema = {
  type: 'object',
  properties: {
    answer: { type: 'string' },
    bullets: { type: 'array', items: { type: 'string' } },
    bestWindow: { type: 'string' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
  },
  required: ['answer', 'bullets', 'bestWindow', 'confidence'],
  propertyOrdering: ['answer', 'bullets', 'bestWindow', 'confidence'],
} as const;

const geminiPayloadSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(z.object({ text: z.string().optional() })),
        }),
      }),
    )
    .min(1),
});

const adviceSchema = z.object({
  answer: z.string().min(1).max(600),
  bullets: z.array(z.string().min(1).max(240)).max(5),
  bestWindow: z.string().max(120),
  confidence: z.enum(['high', 'medium', 'low']),
});

function clean(value: string, max = 600): string {
  const printable = Array.from(value)
    .filter((character) => {
      const code = character.codePointAt(0) ?? 0;
      return code > 0x1f && code !== 0x7f;
    })
    .join('');
  return printable.replace(/\s+/g, ' ').trim().slice(0, max);
}

function buildPrompt(context: AssistantContext): string {
  const pollutants = Object.entries(context.pollutants)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => `${key}: ${value} µg/m³`)
    .join(', ');
  const forecast = context.hourly
    .slice(0, 12)
    .map((hour) => `${hour.time}: AQI ${hour.aqi ?? 'unavailable'}`)
    .join('\n');
  const members = context.profile.members
    .map((member) => `${member.label} (${member.outdoorPreference} outdoor preference)`)
    .join(', ');

  return `You are AirWise AI, a practical urban air-quality assistant for families.
Answer the parent's question using ONLY the data below. Never invent measurements. Never claim an activity is medically safe. Say when data is incomplete. Give concrete, low-cost, family-friendly actions. Avoid medical diagnoses, medication advice, ozone generators and unsafe air-cleaning practices. Mention that values are ambient city-level readings, not personal exposure. Be concise: answer in at most 65 words and at most 4 short bullets.

Location: ${context.location.name}${context.location.country ? `, ${context.location.country}` : ''}
Local time: ${context.localTime}
US EPA AQI: ${context.aqi ?? 'unavailable'} (${context.category.label})
Available concentrations: ${pollutants || 'none'}
Next hourly US AQI:
${forecast || 'unavailable'}
Household: ${context.profile.householdName}; members: ${members || 'not specified'}; outdoor time preference: ${context.profile.outdoorTime}; preferred activity time: ${context.profile.activityTime}; commute: ${context.profile.preferredCommute}; budget: ${context.profile.budget}.
Recent conversation: ${context.history.map((turn) => `${turn.role}: ${turn.text}`).join(' | ') || 'none'}

Question: ${context.question}

Return JSON with keys: answer (string), bullets (array of strings), bestWindow (short time window or "unavailable"), confidence (high/medium/low). Use "low" confidence if AQI or hourly data is missing.`;
}

export interface GeminiService {
  isConfigured: boolean;
  advise(context: AssistantContext): Promise<AssistantAdvice>;
}

/** Gemini integration with structured JSON, timeout and deterministic fallback. */
export function createGeminiService(config: {
  apiKey: string;
  model: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}): GeminiService {
  return {
    isConfigured: config.apiKey.length > 0,
    async advise(context) {
      if (!config.apiKey) {
        return {
          ...deterministicAdvice(context),
          notice: 'Gemini is not configured. Showing deterministic rule-based guidance.',
        };
      }

      try {
        const doFetch = config.fetchImpl ?? fetch;
        const response = await doFetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': config.apiKey,
            },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: buildPrompt(context) }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                responseSchema,
                temperature: 0.35,
                maxOutputTokens: 650,
              },
            }),
            signal: AbortSignal.timeout(config.timeoutMs),
          },
        );
        if (!response.ok) {
          return {
            ...deterministicAdvice(context),
            notice: `Gemini request failed (${response.status}). Showing deterministic guidance.`,
          };
        }
        const payload = geminiPayloadSchema.parse(await response.json());
        const text = payload.candidates[0]?.content.parts.find((part) => typeof part.text === 'string')?.text;
        if (!text) throw new Error('Empty Gemini response');
        const json = JSON.parse(text) as unknown;
        const parsed = adviceSchema.parse(json);
        return {
          answer: clean(parsed.answer),
          bullets: parsed.bullets.map((bullet) => clean(bullet, 240)),
          bestWindow: clean(parsed.bestWindow, 120),
          confidence: parsed.confidence,
          dataUsed: [
            `US AQI ${context.aqi ?? 'unavailable'}`,
            context.location.name,
            ...Object.entries(context.pollutants)
              .filter(([, value]) => value !== null)
              .map(([key]) => key),
          ],
          fallback: false,
        };
      } catch {
        return {
          ...deterministicAdvice(context),
          notice: 'Gemini is temporarily unavailable. Showing deterministic guidance.',
        };
      }
    },
  };
}
