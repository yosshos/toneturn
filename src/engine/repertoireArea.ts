// The Repertoire area's inputs to the one engine (docs/SPEC-REPERTOIRE-READING.md §2.6, §2.10, §4.1, D4): the pieces are
// the exercises (the course's library pieces at their tier, plus the learner's own pieces at their credited estimate),
// and every learned piece is one sticky record (`rep:` + pieceKey, its tier high-water, its tonic, its character class
// and period). The rank is `axisRankStageA` with the `character` condition (progressView). Nothing here derives a level.
// Pure.
//
// The ladder in one rule (§2.6): Level t stands when 3 learned pieces are credited at tier ≥ t (the min(3, |E(t)|) rule
// every axis uses), in ≥ 2 keys, from Level 2 of ≥ 2 character classes (A agile / B lyrical / C other style), from Level 4
// also of ≥ 2 periods or styles; the promotion round (one cold performance run) is P3.

import { sessionsOf, type Session } from './measure/sessionsAdapter';
import { pieceInstOfCourse, type PieceInstrumentId } from './registry';
import type { CourseId } from './courses';
import type { AxisExercise, AxisPass } from './axisRank';
import { libraryFor, libraryItem, libraryPieceId } from '../content/classicalLibrary';
import { labelOf } from '../content/library/pieceLabels';
import { PIECE_FACTS } from '../content/library/pieceFacts';
import { estimateLevel, modelOf, modelOfTable } from './piece/pieceDifficulty';
import { charClassOf, DELTA, performanceRuns, REP_PREFIX, repPassOf, repStateOf, runOk, spanOf, tonicOf, type CharClass, type RepCtx, type RepState } from './piece/repState';
import { figuresOfLibrary } from './library/techSpans';
import { passageFigures, type Figure } from './piece/passageFigures';
import { passageTransfers, type PassageTake, type XferPass } from './library/transfer';
import type { PlanState } from './piece/coach';
import type { Piece } from './piece/score';
import { pieceInstrument } from './piece/instrument';
import { localDayOf } from './localDay';
import { cellId, PIECE_CELL_VALUE, type DirectUnit } from './levelReq';
import { touchEvidence, touchLineSub, touchSubAxis } from './piece/touchLayer';
import type { PianoSubId } from './subAreas';

export { pieceInstOfCourse };

/** A stored piece as the area reads it (storage/pieceStore StoredPiece's fields). */
export interface RepPieceLike {
  id: string;
  libId?: string;
  instrument?: PieceInstrumentId;
  plan: PlanState;
  piece?: Pick<Piece, 'fifths' | 'notes' | 'bars' | 'ornaments' | 'tempo'>;
}

/** The record / exercise key of a stored piece (a library piece by its library id on every device). */
export const pieceKeyOf = (sp: Pick<RepPieceLike, 'id' | 'libId'>): string => (sp.libId ? libraryPieceId(sp.libId) : sp.id);

const clampTier = (x: number) => Math.max(0, Math.min(8, Math.round(x)));

/** §2.10 the label of a library piece (checked, else the hint with δ). */
function libTier(id: string): number | null {
  const it = libraryItem(id);
  if (!it) return null;
  const l = labelOf(it);
  return clampTier(l.level - (l.verified ? 0 : DELTA));
}

/** The exercises: the instrument's library pieces at their tier (labels; hints discounted by δ). */
const LIB_EX = new Map<string, AxisExercise[]>();
export function libraryExercises(inst: PieceInstrumentId): AxisExercise[] {
  const hit = LIB_EX.get(inst);
  if (hit) return hit;
  const out: AxisExercise[] = [];
  for (const it of libraryFor(inst)) {
    const tier = libTier(it.id);
    if (tier === null) continue;
    const t = PIECE_FACTS[it.id]?.t ?? null;
    out.push({ id: REP_PREFIX + libraryPieceId(it.id), tier, available: true, keys: t === null ? 0 : 1, ...(t === null ? {} : { keySet: [t] }), cls: charClassOf(it), period: it.period });
  }
  LIB_EX.set(inst, out);
  return out;
}

/** §2.4 / §2.10 the context of a stored piece: its label (library, checked or hint) or the model's estimate (an upload). */
export function repCtxOf(sp: RepPieceLike, now?: string): RepCtx & { cls?: CharClass; period?: string; tonic: number | null } {
  const it = sp.libId ? libraryItem(sp.libId) : undefined;
  if (it) {
    const l = labelOf(it);
    const facts = PIECE_FACTS[it.id];
    return { level: l.level, verified: l.verified, model: facts ? modelOfTable(facts.d) : null, ...(now ? { now } : {}), cls: charClassOf(it), period: it.period, tonic: facts?.t ?? (sp.piece ? tonicOf(sp.piece) : null) };
  }
  // an upload (or a teacher's score without a level): the model's estimate, discounted by δ until a teacher confirms
  const target = sp.plan.target || sp.piece?.tempo || 100;
  const full = sp.piece && sp.piece.notes.length ? (sp.piece as Piece) : null;
  const teacher = sp.plan.rep?.teacher;
  return {
    level: teacher?.tier ?? (full ? estimateLevel(full, target) : null),
    verified: teacher?.tier !== undefined,
    model: full ? modelOf(full, target) : null,
    ...(now ? { now } : {}),
    // §3.12: an upload has no class until the learner or a teacher tags it (plan.rep.cls)
    ...(sp.plan.rep?.cls ? { cls: sp.plan.rep.cls.c } : {}),
    tonic: full ? tonicOf(full) : null,
  };
}

// ---------------------------------------------------------------- technique inside pieces (§2.9, P4)

const UPLOAD_FIGS = new Map<string, Figure[]>();
/** A stored piece's technique figures: a library piece's table (hand-checked spans over the detector's), an upload's
 *  from its own notes (cached per piece and note count). */
export function pieceFigures(sp: Pick<RepPieceLike, 'id' | 'libId' | 'instrument' | 'plan' | 'piece'>): Figure[] {
  const it = sp.libId ? libraryItem(sp.libId) : undefined;
  if (it) return figuresOfLibrary(it);
  const p = sp.piece;
  if (!p || !p.notes.length) return [];
  const k = `${sp.id}|${p.notes.length}|${sp.plan.target}`;
  const hit = UPLOAD_FIGS.get(k);
  if (hit) return hit;
  const inst = pieceInstrument(sp.instrument).id === 'guitar' ? 'guitar' : 'piano';
  const figs = passageFigures({ title: '', source: 'musicxml', ...p, bars: p.bars } as Piece, { target: sp.plan.target || p.tempo || 100, instrument: inst });
  UPLOAD_FIGS.set(k, figs);
  return figs;
}

/** Per-hand tracking: the hand(s) a piece's written parts play — both = 'RL' (together), one part = that hand; no notes
 *  (a library piece not loaded) = 'RL' (a piece is played hands together). */
export function piecePartsHand(notes: readonly { hand?: 'R' | 'L' }[] | undefined): 'R' | 'L' | 'RL' {
  if (!notes?.length) return 'RL';
  let r = false;
  let l = false;
  for (const n of notes) {
    if (n.hand === 'L') l = true;
    else r = true;
    if (r && l) return 'RL';
  }
  return l ? 'L' : 'R';
}

/** §2.9 (b) the transfer records of the learner's pieces on one course (every axis; the caller keeps its own axis's by
 *  `axisOfFamily`). The takes: every logged take that is not a first contact, with its bars and u; clean by runOk. */
export function transferPasses(course: CourseId, pieces: readonly RepPieceLike[], now?: string): XferPass[] {
  const inst = pieceInstOfCourse(course);
  if (!inst) return [];
  const out: XferPass[] = [];
  for (const sp of pieces) {
    if (pieceInstrument(sp.instrument).id !== inst || !sp.plan.log?.length) continue;
    const figs = pieceFigures(sp);
    if (!figs.length) continue;
    const ctx = repCtxOf(sp, now);
    const target = sp.plan.target || sp.piece?.tempo || 100;
    const takes: PassageTake[] = [];
    for (const e of sp.plan.log) {
      if (e.fc) continue;
      const span = spanOf(sp.plan, e);
      if (!span) continue;
      takes.push({ at: e.at, from: span[0], to: span[1], u: e.u ?? e.tempo / target, clean: runOk(e), ...(e.be ? { be: e.be } : {}) });
    }
    out.push(...passageTransfers(figs, takes, { inst: inst === 'guitar' ? 'guitar' : 'piano', dropAt: ctx.model ? (u) => ctx.model!.dropAt(u) : undefined }));
  }
  // one cell per (family, tier, key, hand) over all pieces: the earliest
  const m = new Map<string, XferPass>();
  for (const p of out) {
    const k = `${p.exerciseId}|${p.key}|${p.hand ?? ''}`;
    const cur = m.get(k);
    if (!cur || p.at < cur.at) m.set(k, p);
  }
  return [...m.values()];
}

// ---------------------------------------------------------------- Touch from pieces (SPEC-EVIDENCE-RULE §1.2, §2)

/**
 * The direct-tier Touch evidence of the course's pieces (levelReq.ts directCells reads it): per piece, one unit for each
 * Touch sub-area its level's touch items fall in (a piece is one item there, never the whole sub-area), at the piece's
 * credited level (its Repertoire tier: a hint discounted by δ, never above the level its touch lines were graded at), with
 * its evidence entries (one per session, touchLayer.ts touchEvidence) and its gate: fully learned with every layer (v:2).
 */
export function pieceTouchUnits(course: CourseId, pieces: readonly RepPieceLike[], now?: string): DirectUnit[] {
  const inst = pieceInstOfCourse(course);
  if (!inst) return [];
  const out: DirectUnit[] = [];
  for (const sp of pieces) {
    const touch = sp.plan.touch;
    if (pieceInstrument(sp.instrument).id !== inst || !touch?.bars.length || !sp.plan.log?.length) continue;
    const ctx = repCtxOf(sp, now);
    if (ctx.level === null) continue;
    const tier = Math.min(clampTier(ctx.level - (ctx.verified ? 0 : DELTA)), typeof touch.lv === 'number' ? clampTier(touch.lv) : 8);
    const full = sp.plan.full?.v === 2 ? Date.parse(sp.plan.full.at) : NaN;
    const sessions = touchEvidence(sp.plan);
    const subs = new Set(touch.ids.map(touchLineSub).filter((x): x is PianoSubId => x !== null));
    for (const sub of subs) {
      const axis = touchSubAxis(sub);
      if (axis) out.push({ id: cellId({ axis, value: PIECE_CELL_VALUE }, pieceKeyOf(sp)), sub, tier, sessions, gate: Number.isFinite(full) ? full : null });
    }
  }
  return out;
}

export interface RepAreaInputs {
  exercises: AxisExercise[];
  passes: AxisPass[];
  /** The same records on the measured evidence alone (no teacher mark: `RepState.hwMeasured`): what the session-end
   *  writer may store, so an undone mark takes its effect away from the stored high-water too (§2.10, §7.2). */
  measured: AxisPass[];
  /** Per stored piece of this instrument: its state (the list, the headline, refresh invitations). */
  pieces: { key: string; libId?: string; state: RepState; /** §4.2 its performance runs (the promotion round's evidence). */ perf: { at: string; pass: boolean }[] }[];
  /** Some piece's level or "learned" rests on a teacher's mark now. */
  teacher: boolean;
  /** The distinct local days with a piece take (display; the round's retry rule counts `sessions`). */
  days: string[];
  /** SPEC-AREA-MEASURE §2.5 the measurement sessions of the piece takes (sessions ≥ 2 h apart): the round's retry rule. */
  sessions: Session[];
}

/** §2.6 the area's inputs for a course (empty when the course has no piece source). */
export function repAreaInputs(course: CourseId, pieces: readonly RepPieceLike[], now?: string): RepAreaInputs {
  const inst = pieceInstOfCourse(course);
  if (!inst) return { exercises: [], passes: [], measured: [], pieces: [], days: [], sessions: [], teacher: false };
  const mine = pieces.filter((sp) => pieceInstrument(sp.instrument).id === inst);
  const lib = libraryExercises(inst);
  const own: AxisExercise[] = [];
  const passes: AxisPass[] = [];
  const measured: AxisPass[] = [];
  let teacher = false;
  const out: RepAreaInputs['pieces'] = [];
  const libIds = new Set(lib.map((e) => e.id));
  for (const sp of mine) {
    const ctx = repCtxOf(sp, now);
    const state = repStateOf(sp.plan, ctx);
    const key = pieceKeyOf(sp);
    out.push({ key, ...(sp.libId ? { libId: sp.libId } : {}), state, perf: performanceRuns(sp.plan, state.u ?? (state.sections.length ? Math.min(...state.sections.map((x) => x.u)) : null)) });
    // an own piece is an exercise at its credited estimate (a library excerpt kept under its own id: its record only)
    if (!libIds.has(REP_PREFIX + key) && !sp.libId && ctx.level !== null) own.push({ id: REP_PREFIX + key, tier: clampTier(ctx.level - (ctx.verified ? 0 : DELTA)), available: true, keys: ctx.tonic === null ? 0 : 1, ...(ctx.tonic === null ? {} : { keySet: [ctx.tonic] }), cls: ctx.cls });
    // owner 2026-12-12 per-hand tracking: a piece's run plays its written parts, so its record is credited to them
    // (both hands = 'RL', together; a one-hand piece to that hand)
    const hand = piecePartsHand(sp.piece?.notes);
    const rec = repPassOf({ pieceKey: key, tierHW: state.tierHW, tonic: ctx.tonic, at: state.at, cls: ctx.cls, ...(ctx.period ? { period: ctx.period } : {}), src: sp.plan.rep?.teacher?.tier !== undefined ? 'teacher' : 'piece', hand });
    if (rec) passes.push(rec);
    // the measured record: the tier the runs alone give (a teacher's mark is read live, never stored, §2.10)
    if (state.byTeacher) teacher = true;
    const m = state.byTeacher ? repPassOf({ pieceKey: key, tierHW: state.hwMeasured ?? null, tonic: ctx.tonic, at: state.hwMeasured === null || state.hwMeasured === undefined ? null : sp.plan.rep?.learned?.at ?? state.at, cls: ctx.cls, ...(ctx.period ? { period: ctx.period } : {}), src: 'piece', hand }) : rec;
    if (m) measured.push(m);
  }
  const days = [...new Set(mine.flatMap((sp) => (sp.plan.log ?? []).map((e) => localDayOf(e.at))))].sort();
  const sessions = sessionsOf(mine.flatMap((sp) => sp.plan.log ?? []));
  return { exercises: [...lib, ...own], passes, measured, pieces: out, days, sessions, teacher };
}
