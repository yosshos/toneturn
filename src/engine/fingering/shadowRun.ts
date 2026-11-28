// SPEC-FINGERING §16.2, §8.1 (F3 shadow mode, the live step): after a take on a calibration account, update the shadow
// units from the evidence (T1 / T2 computed silently), draw the day's controls, and decide whether this take is the
// moment for a neutral label question (the top straight take, in a unit's band, once per cell per day). Nothing here
// changes any fingering state or anything in practice. Pure.

import type { TakeTrace, TraceShadow } from '../drills/tendency';
import { evidenceEligible, recentRows, type EvidenceStore } from './evidence';
import { cellFlags, t1Eligible } from './fingerFlags';
import { addFlagUnits, drawControls, unitsToLabel, upperBand, type ShadowState } from './shadow';

export interface ShadowStep {
  state: ShadowState;
  /** The flag that fired on this take (logged on the trace as `fgShadow`). */
  fired?: TraceShadow;
  /** Units to label with a question now (empty = no question). */
  ask: string[];
}

/** The groups' rows of a cell for its current signature (the last 21 days). */
export function cellGroups(store: EvidenceStore, cell: string, fs: string, now: string): Record<string, ReturnType<typeof recentRows>> {
  const out: Record<string, ReturnType<typeof recentRows>> = {};
  for (const g of Object.keys(store[cell] ?? {})) {
    const rows = recentRows(store, cell, g, now).filter((r) => r.fs === fs);
    if (rows.length) out[g] = rows;
  }
  return out;
}

/** The control candidates: cells with evidence, each hand's own upper band (T1-eligible rows of the last 21 days). */
export function controlCells(store: EvidenceStore, now: string): { cell: string; hands: Partial<Record<'R' | 'L', [number, number]>> }[] {
  const out: { cell: string; hands: Partial<Record<'R' | 'L', [number, number]>> }[] = [];
  for (const cell of Object.keys(store)) {
    const hands: Partial<Record<'R' | 'L', [number, number]>> = {};
    for (const h of ['R', 'L'] as const) {
      const nps = Object.keys(store[cell])
        .filter((g) => g[0] === h)
        .flatMap((g) => recentRows(store, cell, g, now).filter(t1Eligible).map((r) => r.nps));
      const b = nps.length >= 5 ? upperBand(nps) : null;
      if (b) hands[h] = b;
    }
    if (hands.R || hands.L) out.push({ cell, hands });
  }
  return out;
}

/**
 * One take's shadow step. `store` already holds this take's rows; `topToday` = the cell's highest clean straight nps
 * before this take today; `askedToday` = a shadow label was already asked for the cell today.
 */
export function shadowStep(o: { trace: TakeTrace; store: EvidenceStore; state: ShadowState; per: number; day: string; topToday: number; askedToday: boolean; rnd: () => number }): ShadowStep {
  const t = o.trace;
  let state = o.state;
  let fired: TraceShadow | undefined;
  if (t.cell && t.fs) {
    const flags = cellFlags(cellGroups(o.store, t.cell, t.fs, t.at), o.per);
    const r = addFlagUnits(state, t.cell, flags, t.at);
    state = r.state;
    const f = r.added[0];
    if (f) {
      const src = flags.find((x) => x.group === f.group)!;
      fired = { src: src.src, group: src.group, ...(src.t1 ? { c: Math.round(src.t1.c * 100) / 100, delta: src.t1.delta, t: src.t1.t } : {}), ...(src.t2 ? { strength: src.t2.strength } : {}) };
    }
  }
  // the day's controls, among cells with no flag (after this take's flags are known)
  state = drawControls(state, controlCells(o.store, t.at), o.day, t.at, o.rnd);
  // the moment: a clean straight evidence take that is the cell's highest clean straight tempo today
  const nps = t.ioi > 0 ? 1000 / t.ioi : 0;
  const top = evidenceEligible(t) && t.verdict === 'clean' && !t.cd && nps >= o.topToday - 1e-9;
  const ask = top && !o.askedToday && t.cell ? unitsToLabel(state, t.cell, nps, t.at).map((u) => u.id) : [];
  return { state, ...(fired ? { fired } : {}), ask };
}
