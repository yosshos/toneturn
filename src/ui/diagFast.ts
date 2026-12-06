// SPEC-DIAGNOSTIC-FEEDBACK Phase 1b / 1b′: the call-site rules of the shown line, the fast path and the minimal void in a
// drill run, as pure functions (the run screen calls them; the guard tests read them).

import { lineFor, type Line } from '../engine/diagnose/lines';
import { lineShown } from '../engine/diagnose/cases';
import type { DiagResult, Diagnosis } from '../engine/diagnose';
import { MIC_FAST_LIVE, type FastFire, type FastOut } from '../engine/diagnose/fast';
import { withSideEntry } from '../engine/diagnose/credit';
import { voidMarks } from '../engine/diagnose/void';
import type { LadderResult } from '../engine/drills/ladder';
import type { CoachLine } from '../engine/drills/coachPhrases';
import { PHRASES, RESULT_CHARS, RESULT_WORDS, wordCount } from '../engine/drills/coachPhrases';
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
  const enRest = l.en.startsWith(ny.en) ? l.en.slice(ny.en.length) : ` ${l.en}`;
  const heRest = l.he.startsWith(ny.he) ? l.he.slice(ny.he.length) : ` ${l.he}`;
  const sayD = d.say ?? [];
  const say = l.say ? (l.say[0] === ny.en ? [...sayD, ...l.say.slice(1)] : [...sayD, ...l.say]) : undefined;
  // Hebrew: only the diagnosis part is silent (shown, never spoken); the rest of the coach's line is spoken as before
  const sayHe = l.sayHe ? (l.sayHe[0] === ny.he ? l.sayHe.slice(1) : l.sayHe) : heRest.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
  // L-127: one short line — the diagnosis and, when the whole does not fit, only the coach line's last sentence (the
  // tempo / what comes next); the dropped middle is still said
  const fit = (s: string) => s.length <= RESULT_CHARS && wordCount(s) <= RESULT_WORDS;
  const lastOf = (s: string) => s.trim().split(/(?<=[.!?])\s+/).filter(Boolean).slice(-1)[0] ?? '';
  const en = fit(`${d.en}${enRest}`) ? `${d.en}${enRest}` : fit(`${d.en} ${lastOf(enRest)}`) ? `${d.en} ${lastOf(enRest)}` : d.en;
  const he = en === `${d.en}${enRest}` ? `${d.he}${heRest}` : en === d.en ? d.he : `${d.he} ${lastOf(heRest)}`;
  return { ...l, en, he, ...(say ? { say } : {}), sayHe, quietHe: true };
}

/** The Hebrew a coach line speaks: a line marked `quietHe` speaks only its `sayHe` (the diagnosis part never). */
export function heSays(l: CoachLine): string[] {
  if (l.quietHe) return l.sayHe ?? [];
  return l.sayHe?.length ? l.sayHe : l.he.split(/(?<=[.!?])\s+/).filter((x) => x.trim());
}

/** Drills.tsx `done()`: the fast path's run-time inputs (R6 b / i, R7, the H2 hook). */
export function fastPolicy(o: { atTarget?: boolean; probe?: boolean; challenge?: boolean; closing?: boolean; bpm: number; goalBpm?: number; voidsLeft: boolean; pendingDue?: (cell: string) => boolean }): { slower: boolean; creditBlocked: boolean; voidsSpent: boolean; pendingDue?: (cell: string) => boolean } {
  return {
    // "Slower" is judged in the intended item's units (the tempo the take was offered at), as applyTake's `slower`
    slower: o.bpm < (o.goalBpm ?? 0) * 0.99,
    // R6(i): never credited in a checkpoint, a probe, a challenge or the closing review
    creditBlocked: !!o.atTarget || !!o.probe || !!o.challenge || !!o.closing,
    voidsSpent: !o.voidsLeft,
    // H2 step 1 is not in the app: no due checks are pending (the hook stays for it)
    ...(o.pendingDue ? { pendingDue: o.pendingDue } : {}),
  };
}

/** A fast-path outcome at a call site: live (the line, a void when void-class), or — on the mic while MIC_FAST_LIVE is
 *  off — shadow only: traced `wv.fast` with `shown: false`, no line, no void, no credit, no sounding. */
export function fastOutcome(out: FastOut, intended: string, src: 'midi' | 'mic', ms = 0, micLive = MIC_FAST_LIVE): { r: DiagResult; fire: FastFire | null; soundTo: boolean } | null {
  const f = out.fire;
  if (!f) return null;
  if (src === 'mic' && !micLive) {
    const r = fastResult(f, intended, src, ms);
    return { r: { ...r, diag: { ...r.diag!, fast: undefined, micShadow: true }, wv: { ...r.wv!, shown: false, micShadow: true, credited: undefined } }, fire: null, soundTo: false };
  }
  return { r: fastResult(f, intended, src, ms), fire: f, soundTo: !f.pending };
}

/** §5.5 the minimal void's writes: the intended item's marks (only on an existing state), the store ops, and the
 *  sibling's side entry when the credit rules allow one. Nothing else: no take, result, XP or count. */
export function voidWrites(o: { fire: FastFire; intendedId: string; intended?: ItemState; sibling?: ItemState; at: string }): { intended?: ItemState; sibling?: ItemState; ops: DiagOp[] } {
  const ops: DiagOp[] = [{ k: 'void', id: o.intendedId, at: o.at }];
  const intended = o.intended ? voidMarks(o.intended, o.at) : undefined;
  const sibling = o.fire.credit && o.sibling && o.sibling.itemId === o.fire.credit.itemId ? withSideEntry(o.sibling, { at: o.at, bpm: o.fire.credit.bpm }) : undefined;
  return { ...(intended ? { intended } : {}), ...(sibling ? { sibling } : {}), ops };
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
