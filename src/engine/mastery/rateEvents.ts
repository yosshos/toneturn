// The learner-rate events of drills and ear (2026-12-08, owner: second-order adaptation app-wide — the engine adapts to
// the learner's learning RATE, not only the level). ONE estimator (learnerRate.ts): pieces record their events from the
// piece plan; drills and ear derive theirs from the stores they already keep, so nothing new is written by the screens
// beyond the synced rate book (Settings.learnerRates), and the events are the same on every device.
//
// Per area (drills: `drill:<course>:<section>` — snapshot.areaOf — per learner × instrument × skill area; ear:
// `ear:<area>`):
//   - cold gain (research §3(a) G, the primary signal): two cold values of one element on different days (≥ 8 h apart) and
//     the practice between them, against the expected exponential curve (coldGainEvent). Drills: the first cold take of
//     each day (ItemState.cold, log units of the item's target, a missed cold take at 0.95 × its tempo), the active minutes
//     between them (the cold entry's `ms` snapshot of activeMs). Ear: each practice day's accuracy on the exercise
//     (smoothed, guess-corrected, in log units of 1), the answers between as the effort.
//   - acquisition (A): takes from an item's first take to its 2nd clean working take (ItemState.acq, SPIRAL D1's
//     criterion), against ACQ_EXPECT — weighted half (a few events, noisy).
//   - retention (R): the cold take against the best of the item's previous practice day (≤ 10 days before) — kept in the
//     same store under `<area>:ret`; it drives no pace (research: R moves spacing and the cold check, a later step).
// The book keeps at most 200 events per area; an event older than RATE_KEEP_DAYS is never re-added (it would push newer
// ones out).

import type { ItemState } from '../drills/types';
import type { EarTrial } from '../earLevel';
import { localDayOf } from '../localDay';
import { addRateEvent, afterReset, coldGainEvent, paceOf, rateOf, type RateBook, type RateEvent } from './learnerRate';

/** The drills' population gain per active minute on an item (log units of its target): the simulation's average learner
 *  (tests/learnerRateSim) reads z = 0 with it. A seed, to be re-fit from the calibration accounts' cold logs. */
export const DRILL_GAIN = 0.016;
/** Expected takes to acquisition (2 clean working takes) of a typical learner. */
export const ACQ_EXPECT = 4;
/** The ear's population gain per practice answer on an exercise (log units of its accuracy over EAR_TOP): the simulation's
 *  average learner reads z = 0 with it (a seed, like DRILL_GAIN). */
export const EAR_GAIN = 0.015;
/** The ear's target accuracy (guess-corrected): a day at or above it says nothing more (the curve's asymptote). */
export const EAR_TOP = 0.85;
/** Events older than this are not added again (the book's window; the estimate halves their weight every 6 weeks). */
export const RATE_KEEP_DAYS = 84;
/** A typical cold take's loss against the previous day's best (log): retention z = (r − R0) / 0.1. */
const R0 = -0.03;

const H8 = 8 * 3_600_000;
/** Answers in a day for its accuracy to count fully in an ear event (fewer: the event's weight falls in proportion). */
export const EAR_FULL_N = 20;

/** Backfill (owner 2026-12-08: the practice learners already have counts at once): the weights of the two kinds of evidence
 *  read from the pass log alone — a day-to-day gain without the minutes snapshot, and an element's first-day climb. */
export const DAY_GAIN_W = 0.5;
export const CLIMB_W = 0.3;
/** The population's best clean tempo on an element's first day, as a share of its target (the simulation's average
 *  learner reads z = 0 with it; a seed, like DRILL_GAIN). The day's minutes are not used: a log of clean takes only
 *  (misses are not logged) gives no honest effort, so the evidence is how far the first day got, weighted low. */
export const CLIMB_SHARE = 0.8;
/** A gap between two logged takes longer than this is a break: it counts this much. */
const GAP_CAP_MIN = 3;

/** The pass log by local day: each day's first and best clean tempo and its active minutes (gaps between logged takes,
 *  capped, plus one take). The log, else the history's day points for items from before it. */
function logDays(st: ItemState): { day: string; first: number; best: number; minutes: number }[] {
  const log = (st.passLog?.length ? st.passLog : (st.history ?? []).filter((h) => !h.kind)).map((x) => ({ at: x.at, bpm: x.bpm })).filter((x) => x.bpm > 0);
  log.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const out: { day: string; first: number; best: number; minutes: number }[] = [];
  let prevAt = 0;
  for (const x of log) {
    const day = localDayOf(x.at);
    const t = Date.parse(x.at);
    let d = out[out.length - 1];
    if (!d || d.day !== day) {
      out.push((d = { day, first: x.bpm, best: x.bpm, minutes: 0.5 }));
    } else {
      d.minutes += Math.min(GAP_CAP_MIN, Math.max(0, (t - prevAt) / 60_000));
      if (x.bpm > d.best) d.best = x.bpm;
    }
    prevAt = t;
  }
  return out;
}

/**
 * The backfill events of one item from its pass log (no new data needed): `day:` — a day-to-day gain (each practice day's
 * first clean tempo in log units of the target, the day before's active minutes; weight DAY_GAIN_W) for the day pairs the
 * cold log with minutes does not already cover; `climb:` — how far the element's first day got (its best clean tempo as a
 * share of the target, against CLIMB_SHARE; weight CLIMB_W; past the target too: a learner who goes far beyond it on day one is
 * fast). `covered`: days that already have a cold-pair event.
 */
export function drillLogEvents(st: ItemState, covered: ReadonlySet<string> = new Set()): RateEvent[] {
  const target = st.targetBpm ?? 0;
  const days = logDays(st);
  const out: RateEvent[] = [];
  if (!days.length) return out;
  if (target > 0) {
    for (let i = 1; i < days.length; i++) {
      const a = days[i - 1];
      const b = days[i];
      if (covered.has(b.day)) continue;
      const u = (bpm: number) => Math.min(0, Math.log(bpm / target));
      const ev = coldGainEvent(`day:${st.itemId}`, { u: u(a.first), day: a.day }, { u: u(b.first), day: b.day }, a.minutes, DRILL_GAIN);
      if (ev) out.push({ ...ev, w: DAY_GAIN_W });
    }
  }
  // the first day's climb, only when the log starts with the item (its first take that day: no earlier play)
  const d0 = days[0];
  const firstPlay = [st.history?.[0]?.at, st.passLog?.[0]?.at].filter((x): x is string => !!x).sort()[0];
  if (target > 0 && firstPlay && localDayOf(firstPlay) === d0.day) {
    const z = Math.max(-1.5, Math.min(1.5, Math.log(d0.best / target / CLIMB_SHARE)));
    out.push({ item: `climb:${st.itemId}`, day: d0.day, z, w: CLIMB_W });
  }
  return out;
}

/** One drill item's events: gain pairs, its acquisition, and its retention events (separately). */
export function drillItemEvents(st: ItemState): { gain: RateEvent[]; ret: RateEvent[] } {
  const gain: RateEvent[] = [];
  const ret: RateEvent[] = [];
  const target = st.targetBpm ?? 0;
  if (target > 0 && st.cold?.length) {
    // the first cold take of each local day
    const firsts: { at: string; day: string; u: number; ms?: number; bpm: number }[] = [];
    for (const c of st.cold) {
      const day = localDayOf(c.at);
      if (firsts.length && firsts[firsts.length - 1].day === day) continue;
      const b = c.clean ? c.bpm : 0.95 * c.bpm;
      firsts.push({ at: c.at, day, u: Math.min(0, Math.log(Math.max(1, b) / target)), ms: c.ms, bpm: b });
    }
    for (let i = 1; i < firsts.length; i++) {
      const a = firsts[i - 1];
      const b = firsts[i];
      if (Date.parse(b.at) - Date.parse(a.at) < H8 || a.ms === undefined || b.ms === undefined) continue;
      const ev = coldGainEvent(st.itemId, { u: a.u, day: a.day }, { u: b.u, day: b.day }, (b.ms - a.ms) / 60_000, DRILL_GAIN);
      if (ev) gain.push(ev);
    }
    // retention: each day's first cold take against the best working tempo of the previous practice day
    const hist = (st.history ?? []).filter((h) => !h.kind);
    for (const f of firsts) {
      const prev = [...hist].reverse().find((h) => localDayOf(h.at) < f.day);
      if (!prev || prev.bpm <= 0) continue;
      const gapDays = (Date.parse(`${f.day}T12:00:00Z`) - Date.parse(`${localDayOf(prev.at)}T12:00:00Z`)) / 86_400_000;
      if (gapDays > 10) continue;
      const r = Math.log(f.bpm / prev.bpm);
      ret.push({ item: `ret:${st.itemId}`, day: f.day, z: Math.max(-1.5, Math.min(1.5, (r - R0) / 0.1)) });
    }
  }
  // the backfill from the pass log (the day pairs the cold log with minutes does not cover)
  gain.push(...drillLogEvents(st, new Set(gain.map((e) => e.day))));
  if (st.acq && st.acq.takes > 0 && st.acq.day) gain.push({ item: `acq:${st.itemId}`, day: st.acq.day, z: Math.max(-0.75, Math.min(0.5, 0.5 * Math.log(ACQ_EXPECT / st.acq.takes))) });
  return { gain, ret };
}

/** Every drill item's events by area (`areaOf`: the item's skill area — snapshot.areaOf — or null to leave it out). */
export function drillRateEvents(items: Iterable<ItemState | undefined>, areaOf: (st: ItemState) => string | null): Map<string, RateEvent[]> {
  const out = new Map<string, RateEvent[]>();
  const push = (k: string, evs: RateEvent[]) => evs.length && out.set(k, [...(out.get(k) ?? []), ...evs]);
  for (const st of items) {
    if (!st || !st.takes) continue;
    const a = areaOf(st);
    if (!a) continue;
    const { gain, ret } = drillItemEvents(st);
    push(`drill:${a}`, gain);
    push(`drill:${a}:ret`, ret);
  }
  return out;
}

/** The ear's events of one area's trials: per exercise, each practice day's value — its in-format unaided answers, the
 *  proportion correct smoothed (+1 / +2: a few binary answers in log units would read every learner slow) and corrected
 *  for guessing — and the answers between the first answers of two days as the effort. */
export function earRateEvents(trials: readonly EarTrial[], dayOf: (ts: number) => string = (ts) => localDayOf(ts), gain = EAR_GAIN): RateEvent[] {
  const byEx = new Map<string, EarTrial[]>();
  for (const x of trials) if (!x.roundAnswer) (byEx.get(x.ex) ?? byEx.set(x.ex, []).get(x.ex)!).push(x);
  const out: RateEvent[] = [];
  for (const [ex, xs0] of byEx) {
    const xs = [...xs0].sort((a, b) => a.ts - b.ts);
    const days: { day: string; ts: number; ok: number; n: number; g: number; idx: number }[] = [];
    xs.forEach((x, i) => {
      if (!x.inRound || x.aided || x.twoChoice) return;
      const day = dayOf(x.ts);
      let w = days[days.length - 1];
      if (!w || w.day !== day) days.push((w = { day, ts: x.ts, ok: 0, n: 0, g: 0, idx: i }));
      w.ok += x.s;
      w.n++;
      w.g += x.k > 0 ? 1 / x.k : 0;
    });
    const u = (w: (typeof days)[number]) => {
      const g = w.g / w.n;
      const p = (w.ok + 0.5) / (w.n + 1);
      return Math.log(Math.max(0.02, Math.min(EAR_TOP, (p - g) / (1 - g))) / EAR_TOP);
    };
    for (let i = 1; i < days.length; i++) {
      const a = days[i - 1];
      const b = days[i];
      if (b.ts - a.ts < H8) continue;
      const ev = coldGainEvent(`ear:${ex}`, { u: u(a), day: a.day }, { u: u(b), day: b.day }, b.idx - a.idx, gain);
      // a day of few answers is a noisy accuracy: the pair counts by its smaller day (full from EAR_FULL_N answers)
      if (ev) out.push({ ...ev, w: Math.min(1, Math.min(a.n, b.n) / EAR_FULL_N) });
    }
  }
  return out;
}

/** The book with an area's derived events joined (new ones only, none older than RATE_KEEP_DAYS) — the same object when
 *  nothing is new. */
export function bookWithDerived(book: RateBook | undefined, area: string, evs: readonly RateEvent[], today: string): RateBook | undefined {
  const cutoff = new Date(Date.parse(`${today}T12:00:00Z`) - RATE_KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
  const before = rateOf(book, area);
  let r = before;
  // L-155: nothing from the day of "Reset my pace" or before comes back from the items' logs
  for (const e of [...evs].filter((e) => e.day >= cutoff && afterReset(book, e.day)).sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : 0))) r = addRateEvent(r, e);
  return r === before ? book : { ...(book ?? {}), [area]: r };
}

/** An area's pace today from its derived events (joined into the book first) and the book to keep. */
export function derivedPace(book: RateBook | undefined, area: string, evs: readonly RateEvent[], today: string): { pace: number; book: RateBook | undefined } {
  return paceOf(bookWithDerived(book, area, evs, today), area, today);
}

/** The drill side in one call: every area's derived events joined into the book (gain and retention), and the pace of
 *  `area` (`drill:<course>:<section>`) today. */
export function drillPaceOf(book: RateBook | undefined, items: Record<string, ItemState | undefined>, area: string, today: string, areaOf: (st: ItemState) => string | null): { pace: number; book: RateBook | undefined } {
  let b = book;
  for (const [k, evs] of drillRateEvents(Object.values(items), areaOf)) b = bookWithDerived(b, k, evs, today);
  return paceOf(b, area, today);
}
