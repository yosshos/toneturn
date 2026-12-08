// The shared learner-rate estimator (docs/RESEARCH-LEARNING-RATE.md §3; owner 2026-11-27 and 2026-12-08: adapt to the
// learner's learning RATE, not only the level, app-wide — a rate shown on earlier pieces, or on this one, speeds the
// pacing of the next). Pieces use it first; drills and ear adopt it behind the same API (an `area` per skill area).
//
// The signal: cold-to-cold gain against the expected curve. For one element (a piece's unit, a drill item) two cold
// values on different days (≥ 8 h apart, so a new day), u in log units of the target, and the active minutes spent on it
// between them: observed Δ = u₂ − u₁, expected Δ = (0 − u₁)(1 − e^(−β·minutes)) (the exponential law, distance to the
// target as the asymptote — a raw slope would make anyone near the target look slow). One event z = ln((obs + c)/(exp + c)).
//
// The estimate: Bayesian shrinkage to the prior (a weak global factor, τ ≈ 0.25 between learners: ±30 %), one value per
// (element, day), weights halving every 6 weeks. It acts only on enough evidence (≥ 6 cold pairs on ≥ 3 days across ≥ 2
// elements); then the pace m = exp(clamp(ẑ, −0.4, +0.25)) ∈ 0.67–1.28. Slow down at once; speed up by at most +0.05 a week.
//
// The rate changes PACING, never standards: what counts as clean, passed, a level or a unit mastered is untouched. It
// drives structural knobs (paceKnobs): visit length, how soon new material opens, the climb within 0.85–1.15 of a step,
// and how often a zoom-out is the whole learned part. Students only ever see self-comparison (rateLine).

export interface RateEvent {
  /** The element (e.g. `piece:<id>:U3`). */
  item: string;
  /** Local day of the second cold value ('YYYY-MM-DD'). */
  day: string;
  /** ln((observed + c) / (expected + c)). */
  z: number;
}

export interface RateRecord {
  area: string;
  /** Newest last, at most RATE_EVENTS_MAX. */
  events: RateEvent[];
  /** The applied pace multiplier and the day it was last moved. */
  applied: number;
  appliedDay: string;
}

/** Evidence before the pace moves: cold pairs, distinct days, distinct elements. */
export const RATE_MIN_PAIRS = 6;
export const RATE_MIN_DAYS = 3;
export const RATE_MIN_ITEMS = 2;
/** Pace bounds and the weekly speed-up cap. */
export const PACE_MIN = 0.67;
export const PACE_MAX = 1.28;
export const PACE_UP_WEEK = 0.05;
/** Between-learner spread (log) and event noise: k = σ²/τ² ≈ 8 events to half-trust the learner. */
export const RATE_TAU = 0.25;
export const RATE_SIGMA = 0.7;
/** Population learning constant (per active minute on an element) of the expected curve. */
export const RATE_BETA = 0.02;
/** Offset of the log ratio (log units: half a tempo step) and its clamp. */
const C = 0.02;
const Z_MAX = 1.5;
const RATE_EVENTS_MAX = 200;
const HALF_LIFE_DAYS = 42;

const dayNum = (d: string): number => {
  const t = Date.parse(`${d.slice(0, 10)}T12:00:00Z`);
  return Number.isFinite(t) ? Math.round(t / 86_400_000) : NaN;
};

export function emptyRate(area: string): RateRecord {
  return { area, events: [], applied: 1, appliedDay: '' };
}

/**
 * One cold pair's event (null when it says nothing: the same day, no minutes between, or already at the target). `prev`
 * and `now`: the element's cold value (log units) and the day; `minutes`: active minutes on the element between them.
 */
export function coldGainEvent(item: string, prev: { u: number; day: string }, now: { u: number; day: string }, minutes: number, beta = RATE_BETA): RateEvent | null {
  const a = dayNum(prev.day);
  const b = dayNum(now.day);
  if (!(b > a) || minutes <= 0.5 || prev.u >= -0.01) return null;
  const expected = -prev.u * (1 - Math.exp(-beta * minutes));
  const observed = now.u - prev.u;
  const z = Math.max(-Z_MAX, Math.min(Z_MAX, Math.log(Math.max(1e-3, observed + C) / (expected + C))));
  return { item, day: now.day.slice(0, 10), z };
}

export function addRateEvent(rec: RateRecord, ev: RateEvent | null): RateRecord {
  if (!ev) return rec;
  return { ...rec, events: [...rec.events, ev].slice(-RATE_EVENTS_MAX) };
}

export interface RateEstimate {
  /** Posterior mean of the log rate (0 = as expected; + faster). */
  z: number;
  sd: number;
  /** Values (one per element and day), distinct days, distinct elements. */
  n: number;
  days: number;
  items: number;
  /** Enough evidence to act on. */
  ready: boolean;
}

/**
 * The shrunk estimate on `today`. `globalZ`: the learner's estimate pooled over every area — a weak prior (×0.3; rates are
 * largely task-specific, research §2.1).
 */
export function rateEstimate(rec: RateRecord, today: string, globalZ = 0): RateEstimate {
  const t = dayNum(today);
  // one value per (element, day)
  const per = new Map<string, { z: number; n: number; day: string; item: string }>();
  for (const e of rec.events) {
    const k = `${e.item}|${e.day}`;
    const x = per.get(k) ?? { z: 0, n: 0, day: e.day, item: e.item };
    x.z += e.z;
    x.n++;
    per.set(k, x);
  }
  let sw = 0;
  let swz = 0;
  const days = new Set<string>();
  const items = new Set<string>();
  for (const x of per.values()) {
    const age = Number.isFinite(t) ? Math.max(0, t - dayNum(x.day)) : 0;
    const w = 0.5 ** (age / HALF_LIFE_DAYS);
    sw += w;
    swz += w * (x.z / x.n);
    days.add(x.day);
    items.add(x.item);
  }
  const prior = 0.3 * globalZ;
  const prec = sw / RATE_SIGMA ** 2 + 1 / RATE_TAU ** 2;
  const z = (swz / RATE_SIGMA ** 2 + prior / RATE_TAU ** 2) / prec;
  const sd = Math.sqrt(1 / prec);
  const ready = per.size >= RATE_MIN_PAIRS && days.size >= RATE_MIN_DAYS && items.size >= RATE_MIN_ITEMS;
  return { z, sd, n: per.size, days: days.size, items: items.size, ready };
}

/** The pace the estimate asks for (1 before enough evidence). */
export function paceTarget(est: RateEstimate): number {
  if (!est.ready) return 1;
  return Math.exp(Math.max(Math.log(PACE_MIN), Math.min(Math.log(PACE_MAX), est.z)));
}

/** Move the applied pace toward the target: down at once, up by at most PACE_UP_WEEK a week since it last moved. */
export function stepPace(rec: RateRecord, today: string, globalZ = 0): RateRecord {
  const target = paceTarget(rateEstimate(rec, today, globalZ));
  const cur = rec.applied || 1;
  if (!rec.appliedDay) return target === cur ? rec : { ...rec, applied: target < cur ? target : cur, appliedDay: today };
  if (target <= cur) return target === cur ? rec : { ...rec, applied: target, appliedDay: today };
  const weeks = Math.max(0, (dayNum(today) - dayNum(rec.appliedDay)) / 7);
  if (!(weeks > 0)) return rec;
  const next = Math.min(target, cur + PACE_UP_WEEK * weeks);
  return next === cur ? rec : { ...rec, applied: next, appliedDay: today };
}

/** The structural knobs a pace drives (every one bounded; m = 1 gives today's defaults exactly). */
export interface PaceKnobs {
  /** Takes per visit (5 at m = 1; 4 fast, up to 7 slow). */
  visitTakes: number;
  /** New units a session (2 at m = 1; 3 fast, 1 slow). */
  newMax: number;
  /** Shift of the in-context level at which the next unit opens (log units; lower = sooner). */
  openShift: number;
  /** Success the climb aims at (0.70 at m = 1): the climb's size within 0.85–1.15 of its step. */
  pClimb: number;
  /** Every n-th zoom-out plays the whole learned part (3 at m = 1; 2 fast). */
  prefixEvery: number;
}
export function paceKnobs(m: number, base: { visitTakes: number; newMax: number; pClimb: number; prefixEvery: number } = { visitTakes: 5, newMax: 2, pClimb: 0.7, prefixEvery: 3 }): PaceKnobs {
  const x = Math.max(PACE_MIN, Math.min(PACE_MAX, m || 1));
  if (Math.abs(x - 1) < 1e-9) return { ...base, openShift: 0 };
  const lm = Math.log(x);
  return {
    visitTakes: Math.max(3, Math.min(7, Math.round(base.visitTakes / x))),
    newMax: x >= 1.15 ? base.newMax + 1 : x <= 0.85 ? Math.max(1, base.newMax - 1) : base.newMax,
    openShift: -0.3 * lm,
    // the step multiplier m^0.5 ∈ 0.82–1.13, applied to the climb's aim (a lower p = a bigger step over the estimate)
    pClimb: Math.max(0.62, Math.min(0.78, base.pClimb - 0.25 * lm)),
    prefixEvery: x >= 1.15 ? Math.max(2, base.prefixEvery - 1) : base.prefixEvery,
  };
}

/** The student's one self-comparison line (never a label or a percentile); null before enough evidence. */
export function rateLine(est: RateEstimate, he: boolean): string | null {
  if (!est.ready || Math.abs(est.z) < 0.1) return null;
  if (est.z > 0) return he ? 'הקטעים מתייצבים אצלך מהר יותר מבהתחלה — הקצב יעלה מעט.' : 'Passages settle faster for you than at the start — the pace moves up a little.';
  return he ? 'נותנים לכל קטע עוד קצת זמן להתייצב.' : 'Each passage gets a little more time to settle.';
}

// ---------------------------------------------------------------- the device store (one record per area)

const KEY = 'tt.learnerRate.v1';
const ls = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};
export function loadRates(): Record<string, RateRecord> {
  try {
    const raw = ls()?.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, RateRecord>) : {};
  } catch {
    return {};
  }
}
export function loadRate(area: string): RateRecord {
  return loadRates()[area] ?? emptyRate(area);
}
export function saveRate(rec: RateRecord): void {
  try {
    const all = loadRates();
    all[rec.area] = rec;
    ls()?.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage full or blocked: pacing stays at today's */
  }
}
/** The learner's global factor: the mean estimate over every area that has evidence (a weak prior for each). */
export function globalRate(today: string): number {
  const xs = Object.values(loadRates()).map((r) => rateEstimate(r, today)).filter((e) => e.n > 0);
  return xs.length ? xs.reduce((a, e) => a + e.z, 0) / xs.length : 0;
}
