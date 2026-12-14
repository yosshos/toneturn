// B2 / B3 / B6 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md): the shadow log of the improvisation stages' new measures (density, eighth
// share, gap, bars, swing, colour coverage). Device only (the fingering shadow's pattern, storage/fgZones.ts), newest 300 takes; the
// 2027-01-08 shadow review reads it: per measure, how often it would have failed a take the app passed.
import type { StageShadowRecord } from '../engine/improv/stageMeasure';

const KEY = 'tt.stageShadow';
const KEEP = 300;

export function loadStageShadow(): StageShadowRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? (v as StageShadowRecord[]) : [];
  } catch {
    return [];
  }
}
export function logStageShadow(r: StageShadowRecord | null): void {
  if (!r) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...loadStageShadow(), r].slice(-KEEP)));
  } catch {
    /* private mode: a log that cannot be kept is no loss */
  }
}
