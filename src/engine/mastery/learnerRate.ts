// The shared learner-rate estimator (docs/RESEARCH-LEARNING-RATE.md §3; owner 2026-11-27 and 2026-12-08: adapt to the
// learner's learning RATE, not only the level, app-wide — a rate shown on earlier pieces, or on this one, speeds the
// pacing of the next). Pieces use it first; drills and ear adopt it behind the same API (an `area` per skill area).
//
// The signal: cold-to-cold gain against the expected curve. For one element (a piece's unit, a drill item) two cold
// values on different days (≥ 8 h apart, so a new day), u in log units of the target, and the active minutes spent on it
// between them: observed Δ = u₂ − u₁, expected Δ = d(1 − e^(−G·minutes/d)) with d = 0 − u₁ (the exponential law: the
// population's gain G a minute at first, the distance to the target as the asymptote — a raw slope would make anyone near
// the target look slow). G is the simulation's typical learner (balanced-piece-practice.md §4: the gain per active minute
// of a unit stayed near 0.016–0.019 log units at every distance). One event z = ln((obs + c)/(exp + c)).
//
// The estimate: Bayesian shrinkage to the prior (a weak global factor, τ ≈ 0.25 between learners: ±30 %), one value per
// (element, day), weights halving every 6 weeks. It acts only on enough evidence (≥ 6 cold pairs on ≥ 3 days across ≥ 2
// elements); then the pace m = exp(clamp(ẑ, −0.4, +0.25)) ∈ 0.67–1.28. Slow down at once; speed up by at most +0.05 a week.
//
// The rate changes PACING, never standards: what counts as clean, passed, a level or a unit mastered is untouched. It
// drives structural knobs (paceKnobs): visit length, how soon new material opens, the climb (within ~0.7 of a step), and
// how often a zoom-out is the whole learned part — upward only (below 1 the defaults stay; see paceKnobs). Students only ever see self-comparison (rateLine).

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
/** The population's gain a minute on an element at first (log units) — the expected curve's slope. */
export const RATE_GAIN = 0.016;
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
export function coldGainEvent(item: string, prev: { u: number; day: string }, now: { u: number; day: string }, minutes: number, gain = RATE_GAIN): RateEvent | null {
  const a = dayNum(prev.day);
  const b = dayNum(now.day);
  if (!(b > a) || minutes <= 0.5 || prev.u >= -0.01) return null;
  const d = -prev.u;
  const expected = d * (1 - Math.exp((-gain * minutes) / d));
  const observed = now.u - prev.u;
  const z = Math.max(-Z_MAX, Math.min(Z_MAX, Math.log(Math.max(1e-3, observed + C) / (expected + C))));
  return { item, day: now.day.slice(0, 10), z };
}

export function addRateEvent(rec: RateRecord, ev: RateEvent | null): RateRecord {
  // (the same event twice — a plan saved again before its events were taken out — is one event)
  if (!ev || rec.events.some((e) => e.item === ev.item && e.day === ev.day && e.z === ev.z)) return rec;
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

/** The structural knobs a pace drives (every one bounded; m ≤ 1 gives the defaults exactly). */
export interface PaceKnobs {
  /** Takes per visit (5 at m ≤ 1; 4, then 3 as the pace rises). */
  visitTakes: number;
  /** New units a session (2 at m ≤ 1; 3 from m 1.05). */
  newMax: number;
  /** Shift of the in-context level at which the next unit opens (log units; lower = sooner). */
  openShift: number;
  /** Success the climb aims at (0.70 at m ≤ 1, down to 0.62): a bigger climb, within ~0.7 of a tempo step. */
  pClimb: number;
  /** Every n-th zoom-out plays the whole learned part (3 at m ≤ 1; 2 from m 1.05). */
  prefixEvery: number;
}
export function paceKnobs(m: number, base: { visitTakes: number; newMax: number; pClimb: number; prefixEvery: number } = { visitTakes: 5, newMax: 2, pClimb: 0.7, prefixEvery: 3 }): PaceKnobs {
  const x = Math.max(PACE_MIN, Math.min(PACE_MAX, m || 1));
  // Below 1 the defaults stay: in the simulation every slower knob (longer visits, fewer new units, a later opening, a
  // safer climb) only cost mastery time, and the frustration guards (the slump rule, the ladder) already ease a struggling
  // learner. So a falling rate takes the speed-up away at once — "slow down at once" — and never goes under today's pace.
  if (x <= 1 + 1e-9) return { ...base, openShift: 0 };
  const lm = Math.log(x);
  const quick = x >= 1.05;
  return {
    visitTakes: Math.max(3, Math.min(base.visitTakes, Math.round(base.visitTakes / x ** 2))),
    newMax: quick ? base.newMax + 1 : base.newMax,
    openShift: -0.5 * lm,
    // the climb's aim (a lower p = a bigger step over the estimate): 0.70 → 0.62 at most, within ~0.7 of a tempo step
    pClimb: Math.max(0.62, base.pClimb - 0.5 * lm),
    prefixEvery: quick ? Math.max(2, base.prefixEvery - 1) : base.prefixEvery,
  };
}

/** The student's one self-comparison line (never a label or a percentile); null before enough evidence. */
export function rateLine(est: RateEstimate, he: boolean): string | null {
  if (!est.ready || Math.abs(est.z) < 0.1) return null;
  if (est.z > 0) return he ? 'הקטעים מתייצבים אצלך מהר יותר מבהתחלה — הקצב יעלה מעט.' : 'Passages settle faster for you than at the start — the pace moves up a little.';
  return he ? 'נותנים לכל קטע עוד קצת זמן להתייצב.' : 'Each passage gets a little more time to settle.';
}

// ---------------------------------------------------------------- the synced book (one record per area)
// Owner rule never-lose-progress: the rate records live in the learner's synced settings (Settings.learnerRates — the
// cloud copy of the settings, like the other per-learner derived state there), not on one device. Two devices' books
// join (mergeRateBooks): the events are the union, the applied pace the later move. The old device store
// (localStorage 'tt.learnerRate.v1') is read once into the book (takeDeviceRates) and then removed.

export type RateBook = Record<string, RateRecord>;

const evKey = (e: RateEvent) => `${e.item}|${e.day}|${e.z}`;
/** One area's two copies joined: every event of both (once, by day), the applied pace of the copy moved last (a tie:
 *  the slower — slowing down is the safe side). */
export function mergeRateRecords(a: RateRecord | undefined, b: RateRecord | undefined): RateRecord | undefined {
  if (!a || !b) return a ?? b;
  const seen = new Set<string>();
  const events = [...a.events, ...b.events]
    .filter((e) => (seen.has(evKey(e)) ? false : (seen.add(evKey(e)), true)))
    .sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : 0))
    .slice(-RATE_EVENTS_MAX);
  const later = a.appliedDay === b.appliedDay ? ((a.applied || 1) <= (b.applied || 1) ? a : b) : a.appliedDay > b.appliedDay ? a : b;
  return { area: a.area, events, applied: later.applied, appliedDay: later.appliedDay };
}
/** Two books joined area by area (undefined when both are absent). */
export function mergeRateBooks(a: RateBook | undefined, b: RateBook | undefined): RateBook | undefined {
  if (!a || !b) return a ?? b;
  const out: RateBook = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = mergeRateRecords(a[k], b[k])!;
  return out;
}
export const rateOf = (book: RateBook | undefined, area: string): RateRecord => book?.[area] ?? emptyRate(area);
/** The learner's global factor: the mean estimate over every area that has evidence (a weak prior for each). */
export function globalRateOf(book: RateBook | undefined, today: string): number {
  const xs = Object.values(book ?? {}).map((r) => rateEstimate(r, today)).filter((e) => e.n > 0);
  return xs.length ? xs.reduce((a, e) => a + e.z, 0) / xs.length : 0;
}
/** The book with an area's new events (the same book when there are none). */
export function bookWithEvents(book: RateBook | undefined, area: string, evs: readonly RateEvent[]): RateBook | undefined {
  if (!evs.length) return book;
  let r = rateOf(book, area);
  for (const e of evs) r = addRateEvent(r, e);
  return { ...(book ?? {}), [area]: r };
}
/** Today's pace for an area (moved toward its estimate under the asymmetric rule), 1 before enough evidence, and the
 *  book to keep (the same object when nothing moved). */
export function paceOf(book: RateBook | undefined, area: string, today: string): { pace: number; book: RateBook | undefined } {
  const before = rateOf(book, area);
  const r = stepPace(before, today, globalRateOf(book, today));
  return { pace: r.applied || 1, book: r === before ? book : { ...(book ?? {}), [area]: r } };
}

/** The old device store (before 2026-12-08): its records, null when there is none (or it was migrated already). */
export const DEVICE_RATES_KEY = 'tt.learnerRate.v1';
const lsOf = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};
export function deviceRates(): RateBook | null {
  try {
    const raw = lsOf()?.getItem(DEVICE_RATES_KEY);
    const book = raw ? (JSON.parse(raw) as RateBook) : null;
    return book && typeof book === 'object' && Object.keys(book).length ? book : null;
  } catch {
    return null;
  }
}
/** After the device records joined the synced book: the old store goes (the migration runs once). */
export function clearDeviceRates(): void {
  try {
    lsOf()?.removeItem(DEVICE_RATES_KEY);
  } catch {
    /* blocked storage: nothing to clear */
  }
}
/** The one-time migration: the synced book with the device's old records joined in (null: nothing to migrate). */
export function migrateDeviceRates(book: RateBook | undefined, dev: RateBook | null = deviceRates()): RateBook | null {
  return dev ? (mergeRateBooks(book, dev) ?? null) : null;
}

