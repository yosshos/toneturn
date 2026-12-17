// Levels on Drills by topic (docs/mock-drills-levels.html, owner-approved 2026-12-18): what a sub-area's heading, its rows
// and its step list read. One source: the sub-area's level is progressView's subLevel (AreaRow.subs), and the level the
// marks count from is the session gate's (subGate.ts subGatesFrom: the sub-area's own level, else one under its area or
// the placement), so the screen and the session open the same steps. Pure; display only (pass rules are frozen).
//
//   • level: the pill ("Level 4"); null = no level yet (no pill, never "0").
//   • gate: the level "above your level" and the row bar count from (rowBar.ts counts steps up to it).
//   • now: the level being worked toward (the gate's window top: gate + 1, past a level with no content): the "Now" tag
//     and the step list's Now band.
//   • start: a sub-area with no level yet: the lowest open level ("Start here: Level 1 steps"); null when it has a level.

import { contentLevelsOf, subWindow } from './subGate';
import type { PianoSubId } from '../subAreas';

export interface SubMarks {
  level: number | null;
  gate: number;
  now: number | null;
  start: number | null;
}

export function subMarksOf(sub: PianoSubId, gate: number, level: number | null): SubMarks {
  const w = subWindow(sub, gate);
  const now = w ? w.hi : null;
  let start: number | null = null;
  if (level === null && w) {
    const open = contentLevelsOf(sub).filter((l) => l >= Math.max(0, w.lo) && l <= w.hi);
    start = open.length ? open[0] : null;
  }
  return { level, gate, now, start };
}

export type StepBand = 'review' | 'now' | 'above';
/** A step's band in the step list: below the level being worked toward = review, at it = now, past it = above. A step
 *  with no level sits in the Now band (no claim). */
export function stepBand(level: number | null, now: number | null): StepBand {
  if (level === null || now === null) return 'now';
  if (level < now) return 'review';
  return level === now ? 'now' : 'above';
}

/** Does a row hold a step of the level being worked toward (the row's "Now" tag)? */
export const rowIsNow = (steps: readonly { level: number | null }[], now: number | null): boolean => now !== null && steps.some((s) => s.level === now);
