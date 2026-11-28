// SPEC-FINGERING §16.2 (F3 shadow mode; S5.9, N5, M7): on the calibration accounts only, T1 / T2 flags are logged
// without offering, and neutral "Fingering OK?" labels are asked at the top straight take when its tempo is in the flag's
// band (or, for a control, in its own upper band). Units, controls, the precision analysis and the gate. Nothing here
// changes any fingering state. Pure (the caller supplies the random draw).

import { betaCdf, lgamma } from '../measure/sim/stats';
import type { FlagResult } from './fingerFlags';

const DAY = 86_400_000;
export const UNIT_DAYS = 14;
export const UNIT_LABELS = 3;
export const CONTROL_SHARE = 1 / 3;

/** One label: the answer at an in-band top take. */
export interface ShadowLabel {
  at: string;
  rep: 'ok' | 'sR' | 'sL' | 's?';
  /** The take's tempo (nps): a label outside the unit's band is not counted. */
  nps: number;
}
/** A unit = one flag on (cell, hand, group), or one control draw on (cell, hand), with its first 3 in-band labels within 14 days. */
export interface ShadowUnit {
  id: string;
  kind: 'flag' | 'control';
  cell: string;
  hand: 'R' | 'L';
  group?: string;
  src?: 'T1' | 'T2';
  /** The band where labels are asked (nps). */
  band: [number, number];
  at: string;
  labels: ShadowLabel[];
}
export interface ShadowState {
  units: ShadowUnit[];
  /** The last local day controls were drawn. */
  drawDay?: string;
}

const open = (u: ShadowUnit, now: string) => Date.parse(now) - Date.parse(u.at) <= UNIT_DAYS * DAY;
const inBand = (b: [number, number], nps: number) => nps >= b[0] - 1e-9 && nps <= b[1] + 1e-9;

/** New flags become units (one open unit per (cell, hand, group)). Returns the state and the units added. */
export function addFlagUnits(s: ShadowState, cell: string, flags: FlagResult[], now: string): { state: ShadowState; added: ShadowUnit[] } {
  const added: ShadowUnit[] = [];
  for (const f of flags) {
    if (s.units.some((u) => u.kind === 'flag' && u.cell === cell && u.hand === f.hand && u.group === f.group && open(u, now))) continue;
    added.push({ id: `f:${cell}:${f.hand}:${f.group}:${now}`, kind: 'flag', cell, hand: f.hand, group: f.group, src: f.src, band: f.band, at: now, labels: [] });
  }
  return { state: added.length ? { ...s, units: [...s.units, ...added] } : s, added };
}

/**
 * The day's control draw (M7): a random 1 in 3 of the eligible cells with no shadow flag, at most one control unit per
 * (cell, hand) per 14 days. `cells` = eligible scale cells with their hands' upper bands (the top 1.25× band of the
 * cell's eligible takes in the last 21 days); `flagged` = cells with an open flag unit; `rnd` in [0, 1).
 */
export function drawControls(s: ShadowState, cells: { cell: string; hands: Partial<Record<'R' | 'L', [number, number]>> }[], day: string, now: string, rnd: () => number): ShadowState {
  if (s.drawDay === day) return s;
  const units = [...s.units];
  for (const c of cells) {
    if (units.some((u) => u.kind === 'flag' && u.cell === c.cell && open(u, now))) continue;
    if (rnd() >= CONTROL_SHARE) continue;
    for (const h of ['R', 'L'] as const) {
      const band = c.hands[h];
      if (!band) continue;
      if (units.some((u) => u.kind === 'control' && u.cell === c.cell && u.hand === h && open(u, now))) continue;
      units.push({ id: `c:${c.cell}:${h}:${now}`, kind: 'control', cell: c.cell, hand: h, band, at: now, labels: [] });
    }
  }
  return { ...s, units, drawDay: day };
}

/** The top 1.25× band of a set of tempi (a control's own upper band). */
export const upperBand = (nps: number[]): [number, number] | null => (nps.length ? [Math.max(...nps) / 1.25, Math.max(...nps)] : null);

/** Should a shadow label be asked at this top straight take? The open units of the cell whose band holds its tempo and
 *  that still need labels. (At most one shadow label per cell per day is the caller's day record.) */
export function unitsToLabel(s: ShadowState, cell: string, nps: number, now: string): ShadowUnit[] {
  return s.units.filter((u) => u.cell === cell && open(u, now) && u.labels.length < UNIT_LABELS && inBand(u.band, nps));
}

/** Record one answer on the units it labels (hand-specific slips label only that hand's units; OK and hand unknown all). */
export function addLabel(s: ShadowState, ids: string[], label: ShadowLabel): ShadowState {
  return {
    ...s,
    units: s.units.map((u) => {
      if (!ids.includes(u.id) || u.labels.length >= UNIT_LABELS || !inBand(u.band, label.nps)) return u;
      if ((label.rep === 'sR' && u.hand !== 'R') || (label.rep === 'sL' && u.hand !== 'L')) return u;
      return { ...u, labels: [...u.labels, label] };
    }),
  };
}

/** Positives are "slipped" answers only. */
const slipped = (l: ShadowLabel) => l.rep !== 'ok';

export interface ShadowAnalysis {
  nFlag: number;
  sFlag: number;
  nControl: number;
  sControl: number;
  unlabelled: number;
  precision: number | null;
  controlRate: number | null;
  /** P(p_flag > p_control) under independent Beta(1, 1) priors. */
  pBetter: number;
  gate: boolean;
  why: string[];
}

/** P(X > Y) for X ~ Beta(a1, b1), Y ~ Beta(a2, b2): ∫ f_X(x) F_Y(x) dx (numerical). */
export function pBetaGreater(a1: number, b1: number, a2: number, b2: number, steps = 4000): number {
  const lb = lgamma(a1 + b1) - lgamma(a1) - lgamma(b1);
  let s = 0;
  for (let i = 0; i < steps; i++) {
    const x = (i + 0.5) / steps;
    const f = Math.exp(lb + (a1 - 1) * Math.log(x) + (b1 - 1) * Math.log(1 - x));
    s += f * betaCdf(x, a2, b2);
  }
  return s / steps;
}

/** §16.2 gate thresholds. */
export const GATE = { minUnits: 10, precision: 0.5, ratio: 2, pBetter: 0.95 } as const;

/** The precision analysis and the gate (M7) over the units (labels outside the band and beyond the first 3 are ignored). */
export function shadowAnalysis(units: ShadowUnit[]): ShadowAnalysis {
  const lab = (u: ShadowUnit) => u.labels.filter((l) => inBand(u.band, l.nps) && Date.parse(l.at) - Date.parse(u.at) <= UNIT_DAYS * DAY).slice(0, UNIT_LABELS);
  const flags = units.filter((u) => u.kind === 'flag');
  const ctrls = units.filter((u) => u.kind === 'control');
  const lf = flags.filter((u) => lab(u).length > 0);
  const lc = ctrls.filter((u) => lab(u).length > 0);
  const sFlag = lf.filter((u) => lab(u).some(slipped)).length;
  const sControl = lc.filter((u) => lab(u).some(slipped)).length;
  const precision = lf.length ? sFlag / lf.length : null;
  const controlRate = lc.length ? sControl / lc.length : null;
  const pBetter = pBetaGreater(1 + sFlag, 1 + lf.length - sFlag, 1 + sControl, 1 + lc.length - sControl);
  const why: string[] = [];
  if (lf.length < GATE.minUnits) why.push('flag units < 10');
  if (lc.length < GATE.minUnits) why.push('control units < 10');
  if (precision === null || precision < GATE.precision) why.push('precision < 50 %');
  if (precision !== null && controlRate !== null && controlRate > 0 && precision < GATE.ratio * controlRate) why.push('precision < 2 × control rate');
  if (pBetter < GATE.pBetter) why.push('P(p_flag > p_control) < 0.95');
  return { nFlag: lf.length, sFlag, nControl: lc.length, sControl, unlabelled: units.length - lf.length - lc.length, precision, controlRate, pBetter, gate: why.length === 0, why };
}
