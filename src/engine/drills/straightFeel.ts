// Which items are judged in straight eighths, and which of them a jazz player would swing unless told otherwise (played review 2026-12-24:
// bebop lines, licks and triad pairs, played swung, were "late" with no word that they are straight). Read by the brief (taskBrief.ts) and by
// the grader's line (analyze.ts). Pure; a leaf.

import type { Drill } from './types';

/** A long eighth this many times the short one is a swing (diagnose/rhythm.ts and the grader read this one). */
export const SWUNG_FROM = 1.4;

/** Off-beat eighths on the grid, no finer or other division, and no swing asked: a timed item in straight eighths. */
export function straightEighths(d: Pick<Drill, 'notes' | 'spec' | 'swingRatio' | 'goal' | 'untimed' | 'rubatoOnly' | 'pulse'>): boolean {
  if (d.untimed || d.rubatoOnly || d.pulse === 8 || d.goal.improv || d.goal.stage || d.spec.swing || d.swingRatio !== undefined || d.goal.expr?.some((x) => x.axis === 'swing')) return false;
  let off = 0;
  for (const n of d.notes) {
    if (n.swing) return false;
    const x = n.beat * 2;
    if (Math.abs(x - Math.round(x)) > 1e-3) return false;
    if (Math.round(x) % 2) off++;
  }
  return off >= 3;
}

/** The material of the jazz line: Barry Harris's scales and lines, bebop, licks in keys, vocabulary, triad pairs (each instrument's). */
const JAZZ_LINE = /^(?:[kgb]-)?(?:harris|harrisline|hlfast|bebop|vocab|phrase|ctx|keylick|tpair|barry|jazz)$/;
export const saidStraight = (d: Parameters<typeof straightEighths>[0]): boolean => JAZZ_LINE.test(String(d.spec.family)) && straightEighths(d);
