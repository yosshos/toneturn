// SPEC-PROGRESS-MODEL §6.28 (zoom-out decision 6, owner M10: "the AI gets no ratings"): the AI receives area levels,
// item statuses, error tags and minutes only — never an internal rating or its change, the Ear Index, an "n/m mastered"
// count on stars, or a tier string. This is the one gate every AI request passes on the device (cloud/ai.ts askAi); the
// edge function strips the same keys again on the server. Pure.

/** Keys that never reach the AI (matched case-insensitively, at any depth). */
export const AI_FORBIDDEN_KEYS = ['rating', 'ratings', 'elo', 'earindex', 'ear_index', 'mastered', 'tier', 'rank', 'ratingdelta'] as const;

/** Text that names a retired measure (a row's wording such as "Ear Index up 40 in four weeks"). */
const FORBIDDEN_TEXT = /\b(ear index|elo|ratings?|mastered\s*\d+|\d+\s*\/\s*\d+\s*mastered|T[0-8])\b/i;

const forbiddenKey = (k: string) => (AI_FORBIDDEN_KEYS as readonly string[]).includes(k.toLowerCase());

/**
 * The context without any forbidden key, and without a string (or an array item / object whose `finding` / `text`) that
 * names a retired measure. Objects and arrays are copied; the input is never changed.
 */
export function sanitizeAiContext<T>(x: T): T {
  return clean(x) as T;
}

function clean(x: unknown): unknown {
  if (Array.isArray(x)) return x.filter((v) => !namesRetired(v)).map(clean);
  if (x && typeof x === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
      if (forbiddenKey(k) || v === undefined) continue;
      if (typeof v === 'string' && FORBIDDEN_TEXT.test(v)) continue;
      out[k] = clean(v);
    }
    return out;
  }
  return x;
}

/** An array item that is a retired-measure string, or a row whose finding / text names one. */
function namesRetired(v: unknown): boolean {
  if (typeof v === 'string') return FORBIDDEN_TEXT.test(v);
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return [o.finding, o.text].some((t) => typeof t === 'string' && FORBIDDEN_TEXT.test(t));
  }
  return false;
}

/** Does a context still carry anything the AI must not get? (Guards and tests.) */
export function aiContextViolations(x: unknown, path = ''): string[] {
  const out: string[] = [];
  if (Array.isArray(x)) x.forEach((v, i) => out.push(...aiContextViolations(v, `${path}[${i}]`)));
  else if (x && typeof x === 'object')
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
      if (forbiddenKey(k)) out.push(`${path}.${k}`);
      out.push(...aiContextViolations(v, `${path}.${k}`));
    }
  else if (typeof x === 'string' && FORBIDDEN_TEXT.test(x)) out.push(`${path} = "${x.slice(0, 40)}"`);
  return out;
}
