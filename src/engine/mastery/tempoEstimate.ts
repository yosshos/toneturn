// The shared tempo-mastery estimator (balanced-piece-practice.md §2.2 + §6.6, owner 2026-12-08: one engine). One
// Glicko-style estimate per element — a bar of a piece today; an item × key of the spiral later (spiral-one-engine-two-axes,
// the one achievement memory) — of the clean tempo it holds IN CONTEXT, in log units u = ln(tempo / target) (the target is
// 0, one ~4 % tempo step ≈ 0.04):
//   - μ, v: the estimate and its variance; a take at u_eff with a graded success y updates it through the logistic
//     p = σ((μ − u_eff) / w) (playing well under the clean tempo nearly always succeeds, well over it nearly never);
//   - process noise per covered take (qTake): the skill moves while it is practised, so v never collapses (§6.6 item 4);
//   - between days an FSRS-like forgetting (R = (1 + 19/81·Δ/S)^−0.5): μ falls by D·(1 − R), v grows q a day; the day's
//     first (cold) take grows the stability S on a clean, halves it on a miss;
//   - the lower bound L = μ − z√v: an element not measured for a while looks weaker and gets checked (spacing for free);
//   - a passage is as good as its weakest element (min over elements, never the product — §6.6 item 5).
// Pure: plain serializable records, no browser or node APIs.

export interface TempoEst {
  /** In-context clean tempo, log units of the target. */
  mu: number;
  /** Its variance. */
  v: number;
  /** Stability (days): the gap at which 90 % of it is still there. */
  S: number;
  /** Day number last played (−1: never). */
  t: number;
  /** Retrievability at today's start (the cold take's stability update). */
  R: number;
  /** Today's cold take still to come. */
  cold: boolean;
}

export interface EstConfig {
  /** Logistic width (log units). */
  w: number;
  /** Lower-bound multiplier. */
  z: number;
  /** Forgetting depth and variance growth a day. */
  D: number;
  q: number;
  /** Process noise per covered take (variance). */
  qTake: number;
}

/** The tuned defaults (§6.5): w 0.08, z 1, D 0.08, q 0.002 a day, qTake 0.03². */
export const EST_DEFAULT: EstConfig = { w: 0.08, z: 1, D: 0.08, q: 0.002, qTake: 0.03 ** 2 };
/** A new element's variance (0.15²) and stability (1 day). */
export const EST_V0 = 0.15 ** 2;

export const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
export const logit = (p: number): number => Math.log(p / (1 - p));

export function newEst(mu: number, v = EST_V0): TempoEst {
  return { mu, v, S: 1, t: -1, R: 1, cold: false };
}

/**
 * A take's graded success on one element from its accuracy there (wrong ÷ written notes): 0 at 80 % right or less, 1 at
 * 95 % or more; timing out of tolerance halves it (§2.2).
 */
export function gradeOf(acc: number, timingOk = true): number {
  const y = Math.max(0, Math.min(1, (acc - 0.8) / 0.15));
  return timingOk ? y : y / 2;
}

/** The predicted success of a take at u_eff on this element. */
export const pOf = (e: Pick<TempoEst, 'mu'>, uEff: number, w: number): number => sigmoid((e.mu - uEff) / w);

/** One take's evidence on one element (mutates `e`): u_eff already holds the context factor (ln ρ for an isolated take). */
export function observeEst(e: TempoEst, uEff: number, y: number, day: number, c: EstConfig = EST_DEFAULT): void {
  const p = pOf(e, uEff, c.w);
  e.v += c.qTake;
  e.v = 1 / (1 / e.v + (p * (1 - p)) / (c.w * c.w));
  e.mu += (e.v * (y - p)) / c.w;
  if (e.cold) {
    e.cold = false;
    e.S = y >= 1 ? e.S * (1 + 1.5 * (1 - e.R) + 0.5) : Math.max(1, e.S / 2);
  }
  e.t = day;
}

/** A new day (mutates `e`): the FSRS-like forgetting since it was last played; today's first take is its cold take. */
export function decayEst(e: TempoEst, day: number, c: EstConfig = EST_DEFAULT): void {
  if (e.t < 0) return;
  const d = day - e.t;
  if (d <= 0) return;
  const R = (1 + ((19 / 81) * d) / e.S) ** -0.5;
  e.mu -= c.D * (1 - R);
  e.v += c.q * d;
  e.R = R;
  e.cold = true;
}

/** The lower confidence bound. */
export const lcb = (e: Pick<TempoEst, 'mu' | 'v'>, z = EST_DEFAULT.z): number => e.mu - z * Math.sqrt(e.v);

/** A passage's mastery: its weakest element's lower bound. */
export function passageL(es: readonly Pick<TempoEst, 'mu' | 'v'>[], z = EST_DEFAULT.z): number {
  let m = Infinity;
  for (const e of es) m = Math.min(m, lcb(e, z));
  return m;
}

/** A passage's predicted success at u_eff: its weakest element's (min over elements, §6.6 item 5). */
export function passageP(es: readonly Pick<TempoEst, 'mu'>[], uEff: number, w = EST_DEFAULT.w): number {
  let p = 1;
  for (const e of es) p = Math.min(p, pOf(e, uEff, w));
  return p;
}

/** The tempo (log units) at which an element at `mu` succeeds with probability p. */
export const uForP = (mu: number, p: number, w = EST_DEFAULT.w): number => mu - w * logit(p);

/** Days since 1970 of a local 'YYYY-MM-DD' day (NaN when it is not a calendar day). */
export function dayNumber(day: string): number {
  const t = Date.parse(`${day.slice(0, 10)}T12:00:00Z`);
  return Number.isFinite(t) ? Math.floor(t / 86_400_000) : NaN;
}
/** The local day of a day number (dayNumber's inverse). */
export const dayString = (n: number): string => new Date(n * 86_400_000).toISOString().slice(0, 10);
