// SPEC-SOLO-PIANO §5.2 (owner Q6: SHADOW until the 2027-01-08 review): the shadow log of the two-role independence check
// (I1–I4) of every Solo take, with the `solo:` record it would write. Device only (the stage shadow's pattern,
// storage/stageShadow.ts), newest 300 takes; the review reads it: per measure, how often it would have failed a take the
// app passed.
import type { SoloShadowRecord } from '../engine/soloEvidence';

const KEY = 'tt.soloShadow';
const KEEP = 300;

export function loadSoloShadow(): SoloShadowRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? (v as SoloShadowRecord[]) : [];
  } catch {
    return [];
  }
}
export function logSoloShadow(r: SoloShadowRecord | null): void {
  if (!r) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...loadSoloShadow(), r].slice(-KEEP)));
  } catch {
    /* private mode: a log that cannot be kept is no loss */
  }
}
