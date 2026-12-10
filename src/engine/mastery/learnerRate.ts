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
// (element, day), weights halving every 6 weeks (and an event's own weight `w`: a weaker kind of evidence counts less). It
// acts once the evidence spans ≥ 3 days and ≥ 2 elements; then the pace m = exp(clamp(ẑ, −0.4, +0.25)) ∈ 0.67–1.28 — up as
// far as the shrunk estimate supports and down at once (owner 2026-12-08: the confidence comes from the shrinkage — a few
// events move ẑ little — not from a calendar cap; the +0.05-a-week cap is gone).
//
// The rate changes PACING, never standards: what counts as clean, passed, a level or a unit mastered is untouched. It
// drives structural knobs (paceKnobs): visit length, how soon new material opens, the climb (within ~0.7 of a step), and
// how often a zoom-out is the whole learned part — upward only (below 1 the defaults stay; see paceKnobs). Students only ever see self-comparison (rateLine).

import { mergeChalRecords, RATE_CHAL } from './chalBook';

export interface RateEvent {
  /** The element (e.g. `piece:<id>:U3`). */
  item: string;
  /** Local day of the second cold value ('YYYY-MM-DD'). */
  day: string;
  /** ln((observed + c) / (expected + c)). */
  z: number;
  /** The event's weight (absent = 1): a weaker kind of evidence (a day-based gain without the minutes, an in-session
   *  climb) counts less in the shrinkage. */
  w?: number;
}

export interface RateRecord {
  area: string;
  /** Newest last, at most RATE_EVENTS_MAX. */
  events: RateEvent[];
  /** The applied pace multiplier and the day it was last moved. */
  applied: number;
  appliedDay: string;
}

/** Evidence before the pace moves: distinct days and distinct elements (owner 2026-12-08: 3 days, 2 exercises). */
export const RATE_MIN_DAYS = 3;
export const RATE_MIN_ITEMS = 2;
/** Pace bounds. */
export const PACE_MIN = 0.67;
export const PACE_MAX = 1.28;
/** Between-learner spread (log) and event noise: k = σ²/τ² ≈ 8 events to half-trust the learner. */
export const RATE_TAU = 0.25;
export const RATE_SIGMA = 0.85;
/** A rise uses the posterior's lower side: ẑ − this many posterior sd (the shrinkage's own confidence, no calendar cap). */
export const RATE_UP_SD = 0.25;
/** The population's gain a minute on an element at first (log units) — the expected curve's slope. */
export const RATE_GAIN = 0.016;
/** Offset of the log ratio (log units: half a tempo step) and its clamp. */
const C = 0.02;
const Z_MAX = 1.5;
const RATE_EVENTS_MAX = 200;
const HALF_LIFE_DAYS = 42;
/** The weight of the learner's pooled estimate as an area's prior mean (rates are largely task-specific). */
const PRIOR_W = 0.3;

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
  // one value per (element, day): the weighted mean of its events, weighted by their mean weight
  const per = new Map<string, { z: number; w: number; n: number; day: string; item: string }>();
  for (const e of rec.events) {
    const k = `${e.item}|${e.day}`;
    const x = per.get(k) ?? { z: 0, w: 0, n: 0, day: e.day, item: e.item };
    const w = Math.max(0, Math.min(1, e.w ?? 1));
    x.z += w * e.z;
    x.w += w;
    x.n++;
    per.set(k, x);
  }
  let sw = 0;
  let swz = 0;
  const days = new Set<string>();
  const items = new Set<string>();
  for (const x of per.values()) {
    const age = Number.isFinite(t) ? Math.max(0, t - dayNum(x.day)) : 0;
    if (!(x.w > 0)) continue;
    const w = 0.5 ** (age / HALF_LIFE_DAYS) * (x.w / x.n);
    sw += w;
    swz += w * (x.z / x.w);
    days.add(x.day);
    // (an element's kinds of evidence — `acq:` / `climb:` / `day:` prefixes — are one element)
    items.add(x.item.replace(/^(acq|climb|day|ret):/, ''));
  }
  const prior = PRIOR_W * globalZ;
  const prec = sw / RATE_SIGMA ** 2 + 1 / RATE_TAU ** 2;
  const z = (swz / RATE_SIGMA ** 2 + prior / RATE_TAU ** 2) / prec;
  const sd = Math.sqrt(1 / prec);
  const ready = days.size >= RATE_MIN_DAYS && items.size >= RATE_MIN_ITEMS;
  return { z, sd, n: per.size, days: days.size, items: items.size, ready };
}

/** The pace the estimate asks for (1 before enough evidence). */
export function paceTarget(est: RateEstimate): number {
  if (!est.ready) return 1;
  // up only on the part of the posterior the evidence is sure of (ẑ − RATE_UP_SD·sd, never below 0): with few or mixed
  // events the posterior is wide and the rise small; down on ẑ itself (slowing down is the safe side)
  const z = est.z > 0 ? Math.max(0, est.z - RATE_UP_SD * est.sd) : est.z;
  return Math.exp(Math.max(Math.log(PACE_MIN), Math.min(Math.log(PACE_MAX), z)));
}

/** The applied pace follows the estimate (owner 2026-12-08): down at once, and up as far as the shrunk estimate supports
 *  — the shrinkage is the confidence (few or mixed events keep ẑ near the prior), no calendar cap. */
export function stepPace(rec: RateRecord, today: string, globalZ = 0): RateRecord {
  const target = paceTarget(rateEstimate(rec, today, globalZ));
  const cur = rec.applied || 1;
  if (target === cur) return rec;
  // before any evidence the pace never moved: nothing to record
  if (!rec.appliedDay && target === 1) return rec;
  return { ...rec, applied: target, appliedDay: today };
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

// ---------------------------------------------------------------- drills and ear (2026-12-08: the same estimator, the same
// pace, other knobs — research §3(c)). Every knob is upward only: below m 1.05 (no evidence, a slower rate, or the
// estimate's noise) each is today's constant exactly. Never a pass standard: PASS_TAKES / MEASURE_* / the cold rule, the
// clean verdict and the ear promotion round's SPRT are untouched — only how soon things are offered (the readiness that
// OFFERS a round is pacing; the round decides) and how big the climb is.

/** The drill coach's structural knobs at pace m (spiral.ts, select.ts, tempoRule.ts upNps, keyCoach.ts gate). The order
 *  they switch on follows the simulation (tests/learnerRateSim, 32 learners a kind, each knob alone at pace 1.25): fewer
 *  confirming takes helped every kind (so a pace a little too high costs nothing) and opens first, with the earlier next
 *  element; the bigger climb helped only fast learners and shorter visits only the fastest (both cost an average learner
 *  passes), so they wait for m 1.15 and 1.2. More challenges helped no one in the simulation: the challenge draw stays. */
export interface DrillKnobs {
  /** Clean pulsed takes that acquire a new slot (SPIRAL D1: 2; 1 from DRILL_KNOB_FROM - "fewer confirming takes"). */
  acquire: number;
  /** Takes in a rotation visit once acquired (3; 2 from m 1.2). */
  visitTakes: number;
  /** Brand-new elements a session may open (select.ts SELECT_NEW_MAX 1; 2 from DRILL_KNOB_FROM). */
  newMax: number;
  /** The partial pass that opens the next element / tier rung: the gap to the target at most this (0.5; up to 0.62 from
   *  DRILL_KNOB_FROM). */
  gateGap: number;
  /** The clean climb's multiplier on stepCap x q (1; sqrt(m) from DRILL_KNOB_FROM, at most 1.15 - research: k = m^0.5). */
  stepMul: number;
}
export const DRILL_DEFAULTS: DrillKnobs = { acquire: 2, visitTakes: 3, newMax: 1, gateGap: 0.5, stepMul: 1 };
/** Within 5 % of 1 a pace is the estimate's noise: the drill and ear knobs stay at today's constants. */
export const KNOB_FROM = 1.05;
/** The drill knobs wait for a clearly fast learner (2026-12-08 simulation, 64 learners a kind: each knob alone at pace
 *  1.05-1.15 cost a fast learner passes in the first 3 weeks; from about 1.2 they help the very fast). */
export const DRILL_KNOB_FROM = 1.18;
export function drillKnobs(m: number | undefined): DrillKnobs {
  const x = Math.max(PACE_MIN, Math.min(PACE_MAX, m || 1));
  if (x < KNOB_FROM - 1e-9) return { ...DRILL_DEFAULTS };
  return {
    acquire: x >= DRILL_KNOB_FROM ? 1 : 2,
    visitTakes: x >= 1.2 ? 2 : 3,
    newMax: x >= DRILL_KNOB_FROM ? 2 : 1,
    gateGap: x >= DRILL_KNOB_FROM ? Math.min(0.62, 0.5 + 0.5 * Math.log(x)) : 0.5,
    stepMul: x >= DRILL_KNOB_FROM ? Math.min(1.15, Math.sqrt(x)) : 1,
  };
}

/** The ear's knobs at pace m (earLevel.ts earReadiness): how soon a promotion round is OFFERED - less counted evidence and
 *  a slightly lower readiness probability. The round itself (its SPRT: alpha, beta, 10-30 items, the truncation) is the
 *  pass standard and never moves; READY_Q (q >= 0.7) stays. */
export interface EarKnobs {
  /** Sum of n_e at the tier (MIN_N 20; 20 / m^3, at least 14). */
  minN: number;
  /** Days with counted trials at the tier (MIN_DAYS 3; 2 from m 1.08). */
  minDays: number;
  /** Counted trials per exercise (MIN_N_E 6; 5 from m 1.08). */
  minNE: number;
  /** Taken off the readiness probability bar (0; 0.5 ln m, at most 0.1: 0.9 -> 0.82 at m 1.17). */
  readyDrop: number;
}
export const EAR_DEFAULTS: EarKnobs = { minN: 20, minDays: 3, minNE: 6, readyDrop: 0 };
export function earKnobs(m: number | undefined): EarKnobs {
  const x = Math.max(PACE_MIN, Math.min(PACE_MAX, m || 1));
  if (x < KNOB_FROM - 1e-9) return { ...EAR_DEFAULTS };
  return { minN: Math.max(14, Math.round(20 / x ** 3)), minDays: x >= 1.08 ? 2 : 3, minNE: x >= 1.08 ? 5 : 6, readyDrop: Math.min(0.1, 0.5 * Math.log(x)) };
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
/** Two books joined area by area (undefined when both are absent); a reset in either copy wins (sinceReset). */
export function mergeRateBooks(a: RateBook | undefined, b: RateBook | undefined): RateBook | undefined {
  if (!a || !b) return a ?? b;
  const out: RateBook = {};
  // (the challenge memory's record joins by its own rule: mastery/chalBook.ts)
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = (k === RATE_CHAL ? mergeChalRecords(a[k], b[k]) : mergeRateRecords(a[k], b[k]))!;
  return sinceReset(out);
}

// ---------------------------------------------------------------- "Reset my pace" (L-155, owner 2026-12-08)
// Settings → Learning offers no manual speed, only "Auto" and "Reset my pace". The reset is a record in the book itself
// (RATE_RESET, its appliedDay the reset day), so it syncs with the book: every event of that day or before is dropped and
// every applied pace moved then goes back to 1 — in this book, in a joined copy from another device (mergeRateBooks) and
// in events derived again from the items' logs (rateEvents bookWithDerived, bookWithEvents). The pace is measured again
// from the next day on.

/** The book's reset record (never an area: no events, so no estimate and no pace reads it). */
export const RATE_RESET = '~reset';
/** The day of the last "Reset my pace" ('' when never). */
export const rateResetDay = (book: RateBook | undefined): string => book?.[RATE_RESET]?.appliedDay ?? '';
/** May an event of this day enter the book (after the last reset)? */
export const afterReset = (book: RateBook | undefined, day: string): boolean => day > rateResetDay(book);
/** The book after "Reset my pace" today: empty but for the reset record (a later reset day already kept stays). */
export function resetRateBook(book: RateBook | undefined, today: string): RateBook {
  const day = rateResetDay(book) > today ? rateResetDay(book) : today;
  // (the challenge memory stays: β calibrates the challenges' size, not the pace)
  return { [RATE_RESET]: { area: RATE_RESET, events: [], applied: 1, appliedDay: day }, ...(book?.[RATE_CHAL] ? { [RATE_CHAL]: book[RATE_CHAL] } : {}) };
}
/** The book without anything from the reset day or before (the same object when nothing goes). */
export function sinceReset(book: RateBook | undefined): RateBook | undefined {
  const d = rateResetDay(book);
  if (!book || !d) return book;
  let out: RateBook | undefined;
  for (const [k, r] of Object.entries(book)) {
    if (k === RATE_RESET) continue;
    const events = r.events.filter((e) => e.day > d);
    const keepPace = !!r.appliedDay && r.appliedDay > d;
    if (events.length === r.events.length && (keepPace || !r.appliedDay)) continue;
    out ??= { ...book };
    out[k] = { ...r, events, applied: keepPace ? r.applied : 1, appliedDay: keepPace ? r.appliedDay : '' };
  }
  return out ?? book;
}
export const rateOf = (book: RateBook | undefined, area: string): RateRecord => book?.[area] ?? emptyRate(area);
/** The learner's global factor: the mean estimate over every area that has evidence (a weak prior for each). */
export function globalRateOf(book: RateBook | undefined, today: string): number {
  // (retention records — `<area>:ret` — are on another scale and drive no pace: left out of the prior)
  const xs = Object.entries(book ?? {}).filter(([k]) => !k.endsWith(':ret')).map(([, r]) => rateEstimate(r, today)).filter((e) => e.n > 0);
  return xs.length ? xs.reduce((a, e) => a + e.z, 0) / xs.length : 0;
}
/** The book with an area's new events (the same book when there are none). */
export function bookWithEvents(book: RateBook | undefined, area: string, evs: readonly RateEvent[]): RateBook | undefined {
  const fresh = evs.filter((e) => afterReset(book, e.day));
  if (!fresh.length) return book;
  let r = rateOf(book, area);
  for (const e of fresh) r = addRateEvent(r, e);
  return { ...(book ?? {}), [area]: r };
}
/**
 * The pace other areas earned (2026-12-08, "or the equivalent evidence from earlier pieces / areas, via a weak global
 * factor"): half the mean speed-up of the learner's other areas that act on their own evidence (applied above 1, ready),
 * 1 when there are none. Upward only and halved: rates are largely task-specific (research §2.1), and an area's own
 * evidence takes over as soon as it is enough (slowing down at once when it disagrees).
 */
export function inheritedPace(book: RateBook | undefined, area: string, today: string): number {
  const g = globalRateOf(book, today);
  const ups = Object.entries(book ?? {})
    .filter(([k, r]) => k !== area && !k.endsWith(':ret') && (r.applied || 1) > 1 && rateEstimate(r, today, g).ready)
    .map(([, r]) => r.applied);
  if (!ups.length) return 1;
  return Math.min(PACE_MAX, 1 + 0.5 * (ups.reduce((a, b) => a + b, 0) / ups.length - 1));
}

/** Today's pace for an area (moved toward its estimate under the asymmetric rule) and the book to keep (the same object
 *  when nothing moved). Before the area's own evidence is enough: the pace other areas earned (inheritedPace; 1 for a new
 *  learner); when it first is, the pace starts there (never above the area's own target) and moves by the asymmetric rule. */
export function paceOf(book: RateBook | undefined, area: string, today: string): { pace: number; book: RateBook | undefined } {
  const before = rateOf(book, area);
  const g = globalRateOf(book, today);
  const inh = inheritedPace(book, area, today);
  const est = rateEstimate(before, today, g);
  if (!est.ready && !before.appliedDay) {
    // the inherited pace is the prior of the area's shrinkage (2026-12-08): the area's own first events, too few to act on
    // by themselves, already pull it back when they disagree (an average learner here who was fast on pieces), never above it
    if (inh <= 1 || !before.events.length) return { pace: inh, book };
    const own = rateEstimate(before, today, Math.log(inh) / PRIOR_W);
    return { pace: Math.max(1, Math.min(inh, Math.exp(own.z))), book };
  }
  const seeded = est.ready && !before.appliedDay && inh > 1 ? { ...before, applied: Math.max(1, Math.min(inh, paceTarget(est))) } : before;
  const r = stepPace(seeded, today, g);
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

