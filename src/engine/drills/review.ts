// The review after a take (COURSE-FEEDBACK-UI §4.1, slice 2): what the TakeReview card says, from the take's own
// numbers — one verdict, three chips (Notes, Time, Even), one suggestion. A weak take shows only the total and the
// suggestion (Fender's soft failure). Pure: the marks on the score and these counts come from the same perNote.

import { spreadOf } from '../verdict/say';
import type { TakeMetrics } from './types';

export type Tendency = 'early' | 'late' | 'even';
export type Suggestion = 'wait' | 'slower' | 'free' | null;

export interface Review {
  verdict: TakeMetrics['verdict'];
  /** Notes right of notes written (perNote), or the accuracy share when there is no per-note list. */
  notes: { ok: number; total: number; share: number };
  /** Timing: the mean offset (− early, + late) and the spread in ms; null in free time or with no timed notes. */
  time: { mean: number; sd: number | null; tendency: Tendency } | null;
  /** Evenness 1–5 (the waveform bars) from the worse hand's spread of intervals; null when not measured. */
  even: number | null;
  /** Very weak take: only the total and the suggestion. */
  soft: boolean;
  suggestion: Suggestion;
}

/** Below this share of notes right the review is "soft": no numbers wall, just the total and one way forward. */
export const SOFT_BELOW = 0.4;
/** Below this share (and not rushing), the suggestion is a slower take. */
export const SLOWER_BELOW = 0.6;
/** Ahead of the click on average by more than this (ms): the fix is waiting for the beat, not a slower tempo. */
export const RUSH_MS = 30;
/** A mean offset inside ± this (ms) reads as "on time". */
export const EVEN_MS = 15;

/** The evenness grade (1–5) of a coefficient of variation of the intervals (0.142 = 14.2 %). */
export function evenGrade(cv: number | null): number | null {
  if (cv === null || !Number.isFinite(cv)) return null;
  return cv < 0.04 ? 5 : cv < 0.06 ? 4 : cv < 0.09 ? 3 : cv < 0.13 ? 2 : 1;
}

/** One drum's chip in the review (slice 6): its mean offset, or a miss when under half its notes were hit. */
export interface LimbChip {
  voice: import('./types').DrumVoice;
  /** Mean offset in ms (− early, + late), rounded; null when not measured. */
  mean: number | null;
  state: 'ok' | 'early' | 'late' | 'miss';
}
/**
 * The per-drum split under the chips: "Kick ◂ 22 · Snare ✓ · Hat ▸ 14". A drum whose mean sits inside a third of the
 * window (at least 8 ms) is on time; under half its notes hit, it is a miss. Hi-hat open / closed and rim fold into
 * their drum. At most four chips, in kit order (cymbals, snare, toms, kick).
 */
export function limbChips(d: Pick<import('./types').DrumMetrics, 'voices' | 'windowMs'>, /** ZOOMOUT-B: timing calibration skipped — no early / late. */ uncal = false): LimbChip[] {
  const ORDER: import('./types').DrumVoice[] = ['crash', 'ride', 'hihat', 'snare', 'tom1', 'tom2', 'tom3', 'kick', 'hhPedal'];
  const fold = (v: import('./types').DrumVoice) => (v === 'hhOpen' ? 'hihat' : v === 'rim' ? 'snare' : v);
  const acc = new Map<import('./types').DrumVoice, { sum: number; k: number; n: number; of: number }>();
  for (const x of d.voices) {
    const v = fold(x.voice);
    const a = acc.get(v) ?? { sum: 0, k: 0, n: 0, of: 0 };
    if (x.mean !== null && Number.isFinite(x.mean) && x.n > 0) {
      a.sum += x.mean * x.n;
      a.k += x.n;
    }
    a.n += x.n;
    a.of += x.of;
    acc.set(v, a);
  }
  const tol = Math.max(8, (d.windowMs || 40) / 3);
  return ORDER.filter((v) => (acc.get(v)?.of ?? 0) > 0)
    .slice(0, 4)
    .map((v) => {
      const a = acc.get(v)!;
      const mean = a.k ? Math.round(a.sum / a.k) : null;
      const state: LimbChip['state'] = a.n / a.of < 0.5 || mean === null ? 'miss' : uncal ? 'ok' : mean < -tol ? 'early' : mean > tol ? 'late' : 'ok';
      return { voice: v, mean, state };
    });
}

export function reviewOf(m: TakeMetrics, opts: { free?: boolean; canFree?: boolean } = {}): Review {
  const total = m.perNote.length;
  const ok = m.perNote.filter((r) => r.ok).length;
  const share = total ? ok / total : m.accuracy;
  const timed = !opts.free && m.timingMean !== null && Number.isFinite(m.timingMean);
  // ZOOMOUT-B: a take on a route whose timing calibration was skipped has no trusted place vs the click (no early / late)
  const mean = timed && !m.latUncal ? m.timingMean! : 0;
  const tendency: Tendency = mean < -EVEN_MS ? 'early' : mean > EVEN_MS ? 'late' : 'even';
  const cvs = [m.cvR, m.cvL].filter((x): x is number => x !== null && Number.isFinite(x));
  const even = opts.free ? null : evenGrade(cvs.length ? Math.max(...cvs) : null);
  const rushing = timed && mean < -RUSH_MS;
  const clean = m.verdict === 'clean';
  // S-100 (2026-12-08): under half the notes right the notes are the problem, not the click (the miss rule's "reset"):
  // the easier take (free time / slower) is offered, not "wait for the click"
  const suggestion: Suggestion = clean ? null : rushing && share >= 0.5 ? 'wait' : opts.free ? null : share < SOFT_BELOW && opts.canFree ? 'free' : share < SLOWER_BELOW || m.verdict === 'not' ? 'slower' : null;
  return {
    verdict: m.verdict,
    notes: { ok: total ? ok : Math.round(m.accuracy * 100), total: total || 100, share },
    time: timed ? { mean, sd: spreadOf(m), tendency } : null,
    even,
    soft: !clean && share < SOFT_BELOW,
    suggestion,
  };
}
