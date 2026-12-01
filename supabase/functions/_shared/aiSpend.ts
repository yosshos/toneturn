// The overall AI spend ceiling (platform floor, 2026-12-01): an estimate of what each Anthropic call cost, summed per
// UTC day across ALL players, checked before every new (uncached) call. The per-player daily caps stay as they are.
// Pure and dependency-free: the edge function (Deno) imports it, the unit tests (vitest) too.

/** USD per million tokens (Anthropic first-party prices, 2026-11). Unknown models count at the Opus price. */
export const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-opus-5-5': { input: 4, output: 20 },
};
const FALLBACK = PRICE_PER_MTOK['claude-opus-5-5'];

export interface UsageLike {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
}

/** One call's cost in micro-USD (1e-6 USD), rounded up. Cache writes count at 1.25x input, reads at 0.1x. */
export function costMicroUsd(model: string, u: UsageLike | null | undefined): number {
  const p = PRICE_PER_MTOK[model] ?? FALLBACK;
  const n = (x: number | null | undefined) => (Number.isFinite(x) && (x as number) > 0 ? (x as number) : 0);
  const inUsd = (n(u?.input_tokens) + 1.25 * n(u?.cache_creation_input_tokens) + 0.1 * n(u?.cache_read_input_tokens)) * p.input;
  const outUsd = n(u?.output_tokens) * p.output;
  // tokens x USD/MTok = micro-USD
  return Math.ceil(inUsd + outUsd);
}

/** The ceiling from the AI_DAILY_USD_CAP secret (USD per UTC day); default 5 USD; 0 or a bad value = the default. */
export const DEFAULT_DAILY_USD_CAP = 5;
export function dailyCapMicro(raw: string | null | undefined): number {
  const v = Number((raw ?? '').trim());
  const usd = Number.isFinite(v) && v > 0 ? v : DEFAULT_DAILY_USD_CAP;
  return Math.round(usd * 1_000_000);
}

/** Whether today's spend leaves room for one more call. */
export const overBudget = (spentMicro: number, capMicro: number): boolean => spentMicro >= capMicro;
