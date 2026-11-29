// SPEC-DIAGNOSTIC-FEEDBACK Phase 1a: the call-site rules of the shadow diagnosis in a drill run, as pure functions (the
// run screen calls them; tests read them). The label question (§9.3) and the fingering question (SPEC-FINGERING §8.2).

import { askWorthy, ASKS_PER_SESSION, DIAG_VOID_LIVE, type DiagResult } from '../engine/diagnose';
import type { PlayedNote, TakeMetrics } from '../engine/drills/types';

/**
 * Coordinator M5: the calibration label is asked only on a calibration account, never during hands-free practice (a
 * coach run or a flowing list: the trace is recorded unlabelled, no hold, no count-in delay), at most ASKS_PER_SESSION
 * times a session, and only for a gate pass or a near miss close to its gate (askWorthy).
 */
export function labelAllowed(o: { calibOn: boolean; handsFree: boolean; asked: number; r: DiagResult | null | undefined }): boolean {
  return o.calibOn && !o.handsFree && o.asked < ASKS_PER_SESSION && askWorthy(o.r);
}

/**
 * Coordinator M6: the fingering plan always runs (its shadow step, saved state, `fgShadow` and slip-watch bookkeeping);
 * when the diagnosis label shows, only the fingering question waits — queued behind the label, shown when it closes.
 */
export function orderQuestions<D, F>(diag: D | null, fg: F | null): { show: 'diag' | 'fg' | null; queued: F | null } {
  if (diag) return { show: 'diag', queued: fg };
  return { show: fg ? 'fg' : null, queued: null };
}

/**
 * Coordinator M4: a rubato-only item's free take goes to `done()` exactly as before — no played notes for the velocity
 * refinement or the kept phrase — and its notes reach the diagnosis only.
 */
export function rubatoOnlyDone(m: TakeMetrics, bpm: number, p: PlayedNote[]): { m: TakeMetrics; played: PlayedNote[]; diagPlayed: PlayedNote[] } {
  return { m: { ...m, bpm }, played: [], diagPlayed: p };
}

/** Coordinator M3: a trace joins the session pool (cTraces) and the fingering evidence unless voids are live and it is
 *  void-class. In Phase 1a (DIAG_VOID_LIVE off) every trace pools as before. */
export function poolable(t: { wv?: { cls: string; fast?: true; micShadow?: true } } | null | undefined, live = DIAG_VOID_LIVE): boolean {
  // SPEC-DIAGNOSTIC-FEEDBACK §5.5: a fast-path void is live from 1b′ — never pooled, whatever the flag (a mic shadow is
  // graded normally, so it pools)
  if (t?.wv?.fast && t.wv.cls === 'void' && !t.wv.micShadow) return false;
  return !(live && t?.wv?.cls === 'void');
}

/** Coordinator M1: a trace recorded after the upload watermark moved past its time is re-stamped, so it is still sent. */
export function stampLate<T extends { at: string }>(t: T, sentAt: string, now = new Date().toISOString()): T {
  return sentAt && t.at <= sentAt ? { ...t, at: now > sentAt ? now : new Date(Date.parse(sentAt) + 1).toISOString() } : t;
}
