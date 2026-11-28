// SPEC-FINGERING §3 (F3): when a cell gets flagged. T1 (a crossing shift across tempo bands), T2 (break takes at a
// crossing), T3 (a report or the slip mark, by state), the guards (snoozes, new evidence only), the frozen warm and cold
// references and the "no break, no worse than flagged" check (§11.3). A flag is an offer, never a verdict; in shadow mode
// nothing here changes any state. Pure.

import { MAELZEL } from '../drills/stages';
import type { EvRow } from './evidence';
import { isBoundaryGroup } from './xs';
import { bpmOf, markBelow, npsOf } from './marks';
import type { CellState, FlagStat, HandState, RefBand } from './types';

const DAY = 86_400_000;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const variance = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1);
};
const r1 = (x: number) => Math.round(x * 10) / 10;

/** §3.2 thresholds (provisional until shadow mode, §16.2). */
export const T1 = { band: 1.25, minTakes: 5, deltaMs: 20, deltaIoi: 0.08, t: 3, side: 0.7, strongT: 5 } as const;
/** §3.3. */
export const T2 = { pairDays: 7, band: 1.25 } as const;
/** §3.5 (Q4). */
export const SNOOZE_DAYS = 14;
export const SNOOZE2_DAYS = 28;

/** Welch's t of b − a. */
export function welchT(a: number[], b: number[]): number {
  const d = mean(b) - mean(a);
  const se = Math.sqrt(variance(a) / a.length + variance(b) / b.length);
  if (se < 1e-9) return d === 0 ? 0 : Math.sign(d) * 1e6;
  return d / se;
}

/** §3.1 for T1: clean or almost, not a cold take. (fs, straightness, click and kind were checked when the row was written.) */
export const t1Eligible = (r: EvRow): boolean => (r.verdict === 'clean' || r.verdict === 'almost') && !r.cd;
/** §3.1 for T2: clean, almost, or a timing-only failure; cold takes included. */
export const t2Eligible = (r: EvRow): boolean => r.verdict === 'clean' || r.verdict === 'almost' || (r.verdict === 'not' && !!r.to);

export interface T1Fire {
  /** c* (nps) and its ♩ at the item's note value. */
  c: number;
  cBpm: number;
  /** The MIDI edge: one mark below c* (nps). */
  edge: number;
  delta: number;
  t: number;
  /** Share of upper-band takes on Δ's side of the lower mean. */
  side: number;
  /** The place named: the site with the largest mean |r| over the upper band (pitch class), or null. */
  sitePc: number | null;
  /** The upper band [c, 1.25 c] (nps): where shadow labels are asked. */
  band: [number, number];
}

/** §3.2 T1 over one group's rows (the last 21 days, the cell's current fs). `per` = the item's notes per beat. */
export function t1(rows: EvRow[], per: number): T1Fire | null {
  const xs = rows.filter(t1Eligible);
  let best: T1Fire | null = null;
  for (const m of MAELZEL) {
    const c = npsOf(m, per);
    const lo = xs.filter((r) => r.nps >= c / T1.band - 1e-9 && r.nps < c - 1e-9);
    const up = xs.filter((r) => r.nps >= c - 1e-9 && r.nps <= c * T1.band + 1e-9);
    if (lo.length < T1.minTakes || up.length < T1.minTakes) continue;
    const a = lo.map((r) => r.R);
    const b = up.map((r) => r.R);
    const delta = mean(b) - mean(a);
    const t = welchT(a, b);
    const ioi = 1000 / c;
    if (Math.abs(delta) < Math.max(T1.deltaMs, T1.deltaIoi * ioi)) continue;
    if (Math.abs(t) < T1.t) continue;
    const ml = mean(a);
    const side = b.filter((x) => Math.sign(x - ml) === Math.sign(delta)).length / b.length;
    if (side < T1.side) continue;
    if (best && Math.abs(t) <= Math.abs(best.t)) continue;
    const below = markBelow(m);
    best = { c, cBpm: m, edge: below === undefined ? c : npsOf(below, per), delta: r1(delta), t: Math.round(t * 100) / 100, side, sitePc: placeOf(up), band: [c, c * T1.band] };
  }
  return best;
}

/** The site with the largest mean |r| over rows (their per-take sites). */
export function placeOf(rows: EvRow[]): number | null {
  const by = new Map<number, number[]>();
  for (const r of rows) for (const [pc, v] of r.sites) (by.get(pc) ?? by.set(pc, []).get(pc)!).push(Math.abs(v));
  let best: number | null = null;
  let bv = -1;
  for (const [pc, vs] of by) {
    const v = mean(vs);
    if (v > bv) {
      bv = v;
      best = pc;
    }
  }
  return best;
}

export interface T2Fire {
  /** The MIDI edge: one mark below the slower of the two break takes (nps). */
  edge: number;
  /** The two break takes' 1.25× band (nps): where shadow labels are asked. */
  band: [number, number];
  /** Break takes of the group in the window (21 days). */
  breaks: number;
  /** Offer ranking (a t-equivalent, §3.3): 3 + breaks. */
  strength: number;
  sitePc: number | null;
  /** The newer break take's time. */
  at: string;
}

/** §3.3 T2: 2 break takes of the group within 7 days in one 1.25× band. */
export function t2(rows: EvRow[], per: number): T2Fire | null {
  const brk = rows.filter((r) => t2Eligible(r) && r.brk === 1).sort((a, b) => (a.at < b.at ? -1 : 1));
  let fire: { a: EvRow; b: EvRow } | null = null;
  for (let j = brk.length - 1; j > 0 && !fire; j--)
    for (let i = j - 1; i >= 0; i--) {
      const a = brk[i];
      const b = brk[j];
      if (Date.parse(b.at) - Date.parse(a.at) > T2.pairDays * DAY) break;
      const lo = Math.min(a.nps, b.nps);
      const hi = Math.max(a.nps, b.nps);
      if (hi <= lo * T2.band + 1e-9) {
        fire = { a, b };
        break;
      }
    }
  if (!fire) return null;
  const slow = Math.min(fire.a.nps, fire.b.nps);
  const below = markBelow(bpmOf(slow, per));
  return { edge: below === undefined ? slow : npsOf(below, per), band: [slow, slow * T2.band], breaks: brk.length, strength: 3 + brk.length, sitePc: placeOf([fire.a, fire.b]), at: fire.b.at };
}

/** §3.5: only new evidence fires. Rows after `exitAt` = max(retiredAt, stoppedAt), or after the last state change. */
export function rowsAfter(rows: EvRow[], since: string | undefined): EvRow[] {
  return since ? rows.filter((r) => r.at > since) : rows;
}
export const exitAt = (c: { retiredAt?: string; stoppedAt?: string }): string | undefined => {
  const xs = [c.retiredAt, c.stoppedAt].filter((x): x is string => !!x);
  return xs.length ? xs.sort()[xs.length - 1] : undefined;
};

/** One shadow / live flag result for a (cell, hand, group). */
export interface FlagResult {
  hand: 'R' | 'L';
  group: string;
  src: 'T1' | 'T2';
  /** T1: |t|; T2: the strength. */
  score: number;
  edge: number;
  band: [number, number];
  sitePc: number | null;
  t1?: T1Fire;
  t2?: T2Fire;
}

/**
 * T1 and T2 over a cell's groups (boundary groups excluded by default, §1.3): per hand the strongest fire, T1 first by
 * |t|, then T2 by strength. `rowsOf(group)` returns the group's rows of the last 21 days with the current fs.
 */
export function cellFlags(groups: Record<string, EvRow[]>, per: number, o: { boundary?: boolean } = {}): FlagResult[] {
  const out: FlagResult[] = [];
  for (const h of ['R', 'L'] as const) {
    let best: FlagResult | null = null;
    for (const [g, rows] of Object.entries(groups)) {
      if (g[0] !== h || (isBoundaryGroup(g) && !o.boundary)) continue;
      const a = t1(rows, per);
      if (a) {
        const r: FlagResult = { hand: h, group: g, src: 'T1', score: Math.abs(a.t), edge: a.edge, band: a.band, sitePc: a.sitePc, t1: a };
        if (!best || best.src !== 'T1' || r.score > best.score) best = r;
        continue;
      }
      const b = t2(rows, per);
      if (b && (!best || (best.src === 'T2' && b.strength > best.score))) best = { hand: h, group: g, src: 'T2', score: b.strength, edge: b.edge, band: b.band, sitePc: b.sitePc, t2: b };
    }
    if (best) out.push(best);
  }
  return out;
}

// ───────────────────────────── frozen references and the §11.3 check ─────────────────────────────

/** §11.3: 1.25× bands anchored at the Maelzel mark at or below the lowest row (half-open), n ≥ 5, at most 6 bands. */
export function freezeBands(rows: EvRow[], per: number): RefBand[] {
  if (!rows.length) return [];
  const lowBpm = bpmOf(Math.min(...rows.map((r) => r.nps)), per);
  let anchor = MAELZEL[0];
  for (const m of MAELZEL) if (m <= lowBpm + 1e-9) anchor = m;
  const lo0 = npsOf(anchor, per);
  const by = new Map<number, number[]>();
  for (const r of rows) {
    const k = Math.floor(Math.log(r.nps / lo0) / Math.log(1.25) + 1e-9);
    (by.get(k) ?? by.set(k, []).get(k)!).push(r.R);
  }
  return [...by]
    .filter(([, xs]) => xs.length >= 5)
    .sort((a, b) => a[0] - b[0])
    .slice(0, 6)
    .map(([k, xs]) => ({ lo: Math.round(lo0 * 1.25 ** k * 1000) / 1000, mean: r1(mean(xs)), sd: r1(Math.sqrt(variance(xs))), n: xs.length }));
}

/** The warm reference from T1-eligible rows and the cold reference from cold rows (clean or almost), the same way. */
export function freezeRefs(rows: EvRow[], per: number): { ref: RefBand[]; refCold: RefBand[] } {
  const ok = rows.filter((r) => r.verdict === 'clean' || r.verdict === 'almost');
  return { ref: freezeBands(ok.filter((r) => !r.cd), per), refCold: freezeBands(ok.filter((r) => r.cd), per) };
}

/** Δ's side for a T3 / manual flag: the sign of the highest band's mean minus the lowest band's (§11.3). */
export function dirOfBands(ref: RefBand[]): 1 | -1 | undefined {
  if (ref.length < 2) return undefined;
  const d = ref[ref.length - 1].mean - ref[0].mean;
  return d > 0 ? 1 : d < 0 ? -1 : undefined;
}

/** The band holding `nps`, or the nearest band below within one band. */
export function bandFor(ref: RefBand[] | undefined, nps: number): RefBand | null {
  if (!ref?.length) return null;
  const inside = ref.find((b) => nps >= b.lo - 1e-9 && nps < b.lo * 1.25 - 1e-9);
  if (inside) return inside;
  const below = ref.filter((b) => b.lo * 1.25 <= nps + 1e-9 && nps < b.lo * 1.25 * 1.25 - 1e-9);
  return below.length ? below[below.length - 1] : null;
}

/**
 * §11.3 "no break, no worse than flagged": not a break take, and R_g no further on Δ's side than the band's frozen
 * mean + 1 SD (cold takes against `refCold` when its band has ≥ 5 cold rows, else the break check only).
 */
export function noWorseThanFlagged(take: { R: number; nps: number; brk: boolean; cold: boolean }, flag: Pick<FlagStat, 'dir' | 'ref' | 'refCold'>): boolean {
  if (take.brk) return false;
  if (!flag.dir) return true;
  const band = bandFor(take.cold ? flag.refCold : flag.ref, take.nps);
  if (!band || band.n < 5) return true;
  return flag.dir > 0 ? take.R <= band.mean + band.sd + 1e-9 : take.R >= band.mean - band.sd - 1e-9;
}

// ───────────────────────────── T3 and the guards ─────────────────────────────

/** §3.4 table: what a slip does, by the cell's state. `visits` = 7 days of visits without a hold. */
export interface SlipOutcome {
  state: CellState;
  hold: boolean;
  /** The flag's T3 date is set (and a snooze ends). */
  t3: boolean;
  /** Visits without a hold for 7 days (and the next end line carries the offer). */
  visits: boolean;
  /** E is lowered / started from the slip (§9.4). */
  edgeFromSlip: boolean;
  /** The block runs and retraining starts with the hold (offered). */
  holdAtRetraining?: boolean;
}
export function slipOutcome(state: CellState | undefined): SlipOutcome {
  switch (state) {
    case 'offered':
      return { state: 'offered', hold: false, t3: true, visits: false, edgeFromSlip: true, holdAtRetraining: true };
    case 'retraining':
      return { state: 'retraining', hold: true, t3: true, visits: false, edgeFromSlip: true };
    case 'retired':
      // a failed recheck: back to retraining with the hold (§11.4)
      return { state: 'retraining', hold: true, t3: true, visits: false, edgeFromSlip: true };
    default:
      // none, flagged, done: a flag with its T3 date, no hold, 7 days of visits and an offer (M4, Q7) — "never caps a cell
      // that has not been through Yes, a manual start or a pin"
      return { state: 'flagged', hold: false, t3: true, visits: true, edgeFromSlip: false };
  }
}

/** §3.5, Q4, Q7: may this hand's flag be offered now? T3 always (it ends a snooze); a T1 with t ≥ 5 once inside a snooze. */
export function offerAllowed(o: { hs: Pick<HandState, 'snoozeUntil'> | undefined; src: 'T1' | 'T2' | 'T3'; t?: number; now: string; setting: boolean; strongUsed?: boolean }): boolean {
  if (!o.setting) return false;
  if (o.src === 'T3') return true;
  const snoozed = !!o.hs?.snoozeUntil && o.hs.snoozeUntil > o.now;
  if (!snoozed) return true;
  return o.src === 'T1' && Math.abs(o.t ?? 0) >= T1.strongT && !o.strongUsed;
}

/** "Not now": the hand is declined and snoozed 14 days, a second time 28 days (Q4). */
export function decline(hs: HandState, now: string): HandState {
  const declines = hs.declines + 1;
  const days = declines >= 2 ? SNOOZE2_DAYS : SNOOZE_DAYS;
  return { ...hs, declines, snoozeUntil: new Date(Date.parse(now) + days * DAY).toISOString(), upd: now };
}
