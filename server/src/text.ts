import { z } from 'zod';

/** Replaces control characters with spaces and collapses whitespace without truncating by default. */
export function cleanText(value: string, max?: number): string {
  const printable = Array.from(value)
    .map((character) => {
      const code = character.codePointAt(0) ?? 0;
      return code <= 0x1f || code === 0x7f ? ' ' : character;
    })
    .join('');
  const normalized = printable.replace(/\s+/g, ' ').trim();
  return max === undefined ? normalized : normalized.slice(0, max);
}

/** Reusable zod schema for sanitised, non-empty request text. */
export const cleanedText = (max: number) =>
  z
    .string()
    .transform((value) => cleanText(value))
    .pipe(z.string().min(1).max(max));

/** Reusable zod schema for sanitised, optional request text. */
export const optionalCleanedText = (max: number) =>
  z
    .string()
    .transform((value) => cleanText(value))
    .pipe(z.string().max(max))
    .optional();
