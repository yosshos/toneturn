// Diagnostic feedback (docs/SPEC-DIAGNOSTIC-FEEDBACK.md §3): when a failed take is, with high confidence, a different
// known task, say what was played and point to what was asked. One pure entry point, dispatched by activity kind.
//
// PHASE 1a built the shadow; Phase 1b shows a matcher-path line only for a case past its §9 Line-stage entry
// (cases.ts LINE_LIVE); Phase 1b′ adds the exact-match fast path (fast.ts), live at once.
// PHASE 1a — SHADOW ONLY (as first built). The result goes on `m.diag` and into the take's telemetry (`wv` / `wvN`, §8), plus a label
// question on the calibration accounts (§9.3). Nothing reads `m.diag`; grading, the ladder, XP and every sink are
// byte-identical to a build without diagnosis (D2, R5). No void, no credit, no visible line (Phases 1b / 1c).

import type { Drill, DrillSpec, PlayedNote, Verdict } from '../drills/types';
import { PHASE_1A, type CaseId, type DiagClass } from './cases';
import { ASK_NEAR, GATE, type D4In } from './gate';
import { lineFor, type Line } from './lines';
import { matchNotes } from './notes';
import { matchRhythm } from './rhythm';

export type { CaseId, DiagClass } from './cases';

/** §3.1 */
export interface Diagnosis {
  case: CaseId;
  cls: DiagClass;
  /** The intended item, the identified one (and its cell). */
  intended: string;
  to: string;
  toCell?: string;
  conf: number;
  dI: number;
  dC: number;
  e: number;
  line: Line;
  show?: 'replay' | 'ab' | 'diagram';
  /** §3.2: a piano-mic case that stays shadow only even once its phase is live (HT contrary / apart; HT on the mic). */
  micShadow?: true;
  /** §5.5: an exact-match fast-path diagnosis (live at once; no Line-stage gate). */
  fast?: true;
}

/** §8: a gate pass (`wv`) and a near miss (`wvN`) on a trace. */
export interface Wv {
  c: CaseId;
  cls: DiagClass;
  to: string;
  dI: number;
  dC: number;
  e: number;
  conf: number;
  credited?: { verdict: Verdict; bpm: number };
  shown: boolean;
  src: 'midi' | 'mic';
  label?: 'right' | 'wrong';
  /** §3.2: shadow only on the piano mic, whatever the phase (the Diagnosis flag of the same name). */
  micShadow?: true;
  /** §5.5: the exact-match fast path fired (never pooled when void-class, whatever DIAG_VOID_LIVE). */
  fast?: true;
}
export interface WvN {
  c: CaseId;
  to: string;
  dI: number;
  dC: number;
  e: number;
  gate: string;
  label?: 'right' | 'wrong';
}

/** The activity kinds (call sites, §3.1). */
export type DiagSite = 'drill' | 'stage' | 'level' | 'lick' | 'encore' | 'piece';

export interface DiagInput {
  site: DiagSite;
  /** The intended item as generated. */
  drill: Drill;
  /** The drill as played (`subDrill(drill, ksPlay.per)` / `quartersDrill(drill)`); default: `drill`. */
  takeDrill?: Drill;
  played: readonly PlayedNote[];
  verdict: Verdict;
  src: 'midi' | 'mic';
  /** §3.1 the beat's tempo: `ksPlay ? ksPlay.bpm : m.bpm` in `done()`. */
  clickBpm: number;
  /** A timed take with a beat (not the free stage, a rubato-only item or an untimed drill). */
  timed: boolean;
  /** The previous item (its spec) and the previous rotation key. */
  prevSpec?: DrillSpec | null;
  rotationKey?: number | null;
  /** D4's inputs: the recorded channel, hidden notation, the level test's measured sections, the brief. */
  d4?: Omit<D4In, 'family'>;
  /** The raw microphone frames (DrillTake's optional third onDone argument): only the heard share reads them. */
  frames?: readonly { t: number; hz: number | null }[];
  /** The clock (ms); `performance.now` by default. */
  now?: () => number;
  /** §3.5 hard cap (ms); GATE.CAP_MS by default (the tests lift it: a loaded test machine preempts single runs). */
  capMs?: number;
}

export interface DiagResult {
  diag?: Diagnosis;
  wv?: Wv;
  wvN?: WvN;
  /** The near miss's line (the calibration label question only; never shown as feedback) and how far it fell short of
   *  its failing gate (gate.ts shortfall). */
  nearLine?: Line;
  nearShort?: number;
  /** The time spent (ms). */
  ms: number;
  /** §5.5 F3: the note matcher's D(c) per candidate (content hash), for the fast path. */
  dOf?: Map<string, number>;
}

/** §3.2 piano mic: frames with a pitch between the first and the last expected onsets (ms at clickBpm). */
export function heardShare(d: Drill, clickBpm: number, frames: readonly { t: number; hz: number | null }[] | undefined): number | null {
  if (!frames?.length || !(clickBpm > 0)) return null;
  const beats = d.notes.map((n) => n.beat);
  const a = (Math.min(...beats) * 60000) / clickBpm;
  const b = (Math.max(...beats) * 60000) / clickBpm;
  const inWin = frames.filter((f) => f.t >= a && f.t <= b);
  if (!inWin.length) return 0;
  return inWin.filter((f) => (f.hz ?? 0) > 0).length / inWin.length;
}

/** §3.1: the beat's tempo in `done()` — the key session's click (`ksPlay.bpm`), never its overwritten `m.bpm`. */
export const clickBpmOf = (ksPlay: { bpm: number } | null | undefined, m: { bpm: number }): number => (ksPlay ? ksPlay.bpm : m.bpm);

const clock = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** The one entry point: never throws, never changes its inputs. */
export function diagnose(x: DiagInput): DiagResult {
  const now = x.now ?? clock;
  const t0 = now();
  try {
    return { ...run(x, now, t0), ms: Math.round((now() - t0) * 10) / 10 };
  } catch {
    return { ms: Math.round((now() - t0) * 10) / 10 };
  }
}

function run(x: DiagInput, now: () => number, t0: number): Omit<DiagResult, 'ms'> {
  // G1: only a failed take is diagnosed
  if (x.verdict !== 'not' || !x.played.length) return {};
  const d4: D4In = { family: x.drill.spec.family, ...(x.d4 ?? {}) };
  const takeDrill = x.takeDrill ?? x.drill;
  const heard = x.src === 'mic' ? heardShare(takeDrill, x.clickBpm, x.frames) : null;
  // the note-sequence matcher: piano technique (phase 1) wherever the played notes reach the call site
  const n = matchNotes({ drill: x.drill, played: x.played, verdict: x.verdict, src: x.src, timed: x.timed, prevSpec: x.prevSpec, rotationKey: x.rotationKey, d4, heard, now, deadline: t0 + (x.capMs ?? GATE.CAP_MS) });
  const withD = <T extends object>(o: T): T => (n.dOf ? { ...o, dOf: n.dOf } : o);
  if (n.fire && PHASE_1A.has(n.fire.case)) {
    const f = n.fire;
    return withD({
      diag: { case: f.case, cls: f.cls, intended: x.drill.itemId, to: f.to, toCell: f.toCell, conf: f.conf, dI: f.dI, dC: f.dC, e: f.e, line: lineFor(f.line), ...(f.shadowOnly ? { micShadow: true as const } : {}) },
      wv: { c: f.case, cls: f.cls, to: f.to, dI: f.dI, dC: f.dC, e: f.e, conf: f.conf, shown: false, src: x.src, ...(f.shadowOnly ? { micShadow: true as const } : {}) },
    });
  }
  const cap = x.capMs ?? GATE.CAP_MS;
  const timedOut = (): Omit<DiagResult, 'ms'> => ({ wvN: { c: 'previous-item', to: x.drill.itemId, dI: n.dI ?? 1, dC: 1, e: 0, gate: 'timeout' } });
  // §3.5 (review note 2): the notes matcher ran out of time — the take is a timeout; the rhythm matcher never fires on it
  if (n.near?.gate === 'timeout') return { wvN: { c: n.near.case, to: n.near.to, dI: n.near.dI, dC: n.near.dC, e: n.near.e, gate: 'timeout' } };
  // the rhythm matcher (timed takes with a beat), on every site
  const r = matchRhythm({ takeDrill, played: x.played, verdict: x.verdict, src: x.src, clickBpm: x.clickBpm, timed: x.timed, aI: n.aI, dI: n.dI, d4 });
  // a rhythm fire computed past the hard cap is dropped too (logged as a timeout)
  if (r && now() - t0 > cap) return timedOut();
  if (r) {
    const to = `${x.drill.itemId}~${r.case}`;
    return {
      diag: { case: r.case, cls: r.cls, intended: x.drill.itemId, to, conf: r.conf, dI: r.dI, dC: 0, e: 0, line: lineFor(r.line) },
      wv: { c: r.case, cls: r.cls, to, dI: r.dI, dC: 0, e: 0, conf: r.conf, shown: false, src: x.src },
    };
  }
  if (n.near) return withD({ wvN: { c: n.near.case, to: n.near.to, dI: n.near.dI, dC: n.near.dC, e: n.near.e, gate: n.near.gate }, nearShort: n.near.short, ...(n.near.line ? { nearLine: lineFor(n.near.line) } : {}) });
  if (now() - t0 > cap) return timedOut();
  return withD({});
}

/**
 * The phase flag (coordinator M3): voids are live — void-class traces leave the session pool (cTraces) and the
 * fingering evidence. Off in Phase 1a: nothing is voided yet, so every trace pools as before. Phase 1c turns it on.
 */
export const DIAG_VOID_LIVE = false;

/** §9.3 + coordinator M5: is this take's diagnosis worth a calibration label? A gate pass, or a near miss within ASK_NEAR
 *  of its failing gate (a distance gate). The caller adds: a calibration account, not hands-free, ≤ ASKS_PER_SESSION. */
export function askWorthy(r: DiagResult | null | undefined): boolean {
  if (!r) return false;
  if (r.wv) return true;
  return !!r.wvN && !!r.nearLine && (r.nearShort ?? Infinity) <= ASK_NEAR;
}
/** ⚙ At most this many label questions per session (coordinator M5c). */
export const ASKS_PER_SESSION = 3;

/** A take's diagnosis on its metrics (`m.diag`): shadow only — nothing reads it in Phase 1a. */
export function withDiag<M extends object>(m: M, r: DiagResult | null | undefined): M & { diag?: Diagnosis } {
  return r?.diag ? { ...m, diag: r.diag } : m;
}
