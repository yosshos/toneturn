// SPEC-DIAGNOSTIC-FEEDBACK Phase 1b / 1b′: the call-site rules of the shown line, the fast path and the minimal void in a
// drill run, as pure functions (the run screen calls them; the guard tests read them).

import { lineFor, type Line } from '../engine/diagnose/lines';
import { lineShown } from '../engine/diagnose/cases';
import type { DiagResult, Diagnosis } from '../engine/diagnose';
import type { FastFire } from '../engine/diagnose/fast';
import type { LadderResult } from '../engine/drills/ladder';
import type { CoachLine } from '../engine/drills/coachPhrases';
import { PHRASES } from '../engine/drills/coachPhrases';
import type { SiblingSpec } from '../engine/drills/taskBrief';
import type { DrillSpec, ItemState } from '../engine/drills/types';

/** The store's diagnosis writes (App → store): a void, a sounding without a take, the looked mark. */
export type DiagOp = { k: 'void'; id: string; at: string } | { k: 'sound'; ids: string[]; at: string } | { k: 'looked'; id: string; at: string };

/** §5.5 sink table: what one take writes, by its class. 'void' is the fast-path minimal void; 'graded' every other take
 *  (a fast-path G case or a matcher line is graded normally). */
export interface Sinks {
  refineCal: boolean;
  recordTakeAnalysis: boolean;
  takeTrace: boolean;
  fgRecord: boolean;
  fingerEvidence: boolean;
  fgPlan: boolean;
  diagAsk: boolean;
  applyTake: boolean;
  notePresented: boolean;
  bests: boolean;
  setPrior: boolean;
  counts: boolean;
  onTake: boolean;
  setRes: boolean;
  setBpm: boolean;
  hfMiss: boolean;
  /** coachNext's XP: the take's XP, or 0 on a void (cXp never shows XP that was not awarded). */
  coachXp: 'take' | 'zero';
  voidCount: boolean;
  looked: boolean;
}
export function takeSinks(kind: 'normal' | 'fast-graded' | 'void'): Sinks {
  const v = kind === 'void';
  return {
    refineCal: true,
    recordTakeAnalysis: !v,
    takeTrace: true,
    fgRecord: true,
    fingerEvidence: !v,
    fgPlan: !v,
    // §5.5: a fast-path take asks no label question (it is exact); the matcher path keeps its label
    diagAsk: kind === 'normal',
    applyTake: !v,
    notePresented: !v,
    bests: !v,
    setPrior: !v,
    counts: !v,
    onTake: !v,
    setRes: true,
    setBpm: !v,
    hfMiss: !v,
    coachXp: v ? 'zero' : 'take',
    voidCount: v,
    looked: v,
  };
}

/** A fast-path fire as the take's diagnosis (`m.diag`) and its trace (`wv`, `fast: true`, shown). */
export function fastResult(f: FastFire, intended: string, src: 'midi' | 'mic', ms = 0): DiagResult {
  const line = lineFor(f.line);
  const conf = 1;
  const diag: Diagnosis = { case: f.case, cls: f.cls, intended, to: f.to, toCell: f.toCell, conf, dI: f.dI, dC: f.dC, e: f.e, line, show: src === 'midi' ? 'ab' : 'replay', fast: true };
  return {
    diag,
    wv: { c: f.case, cls: f.cls, to: f.to, dI: f.dI, dC: f.dC, e: f.e, conf, shown: true, src, fast: true, ...(f.credit ? { credited: { verdict: 'clean' as const, bpm: f.credit.bpm } } : {}) },
    ms,
  };
}

/** The line a take shows (a fast-path one, or a matcher one at the Line stage), else null. */
export function shownLine(r: DiagResult | null | undefined): Line | null {
  return r?.diag && lineShown(r.diag) ? r.diag.line : null;
}
/** The trace marks the line as shown when it is. */
export function markShown(r: DiagResult | null): DiagResult | null {
  if (!r?.wv || !shownLine(r)) return r;
  return { ...r, wv: { ...r.wv, shown: true } };
}

/** §6.1: the coach's line with the diagnosis in place of "Not yet." (the head phrase); its spoken parts likewise. */
export function diagHead(l: CoachLine, d: Line): CoachLine {
  const ny = PHRASES.notYet;
  const en = l.en.startsWith(ny.en) ? `${d.en}${l.en.slice(ny.en.length)}` : `${d.en} ${l.en}`;
  const he = l.he.startsWith(ny.he) ? `${d.he}${l.he.slice(ny.he.length)}` : `${d.he} ${l.he}`;
  const sayD = d.say ?? [];
  const say = l.say ? (l.say[0] === ny.en ? [...sayD, ...l.say.slice(1)] : [...sayD, ...l.say]) : undefined;
  return { ...l, en, he, ...(say ? { say } : {}), ...(l.sayHe ? { sayHe: [] } : {}) };
}

/** §5.5 `playedSpec`: the Rule B1 contrast after a fast-path take is what was actually played (a field pick). */
export function siblingSpecOf(s: DrillSpec): SiblingSpec {
  const out: SiblingSpec = { hands: s.hands };
  if (s.motion !== undefined) out.motion = s.motion;
  if (s.octaves !== undefined) out.octaves = s.octaves;
  if (s.perBeat !== undefined) out.perBeat = s.perBeat;
  if (s.swing !== undefined) out.swing = s.swing;
  if (s.variant !== undefined) out.variant = s.variant;
  out.kind = s.kind;
  return out;
}

/** The review after a void: the item's state untouched, the tempo held, the line as its message. */
export function voidLad(st: ItemState, bpm: number, line: Line): LadderResult {
  return { state: st, next: { bpm, action: 'again' }, message: { en: line.en, he: line.he } };
}
