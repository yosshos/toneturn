// The Repertoire area's inputs to the one engine (docs/SPEC-REPERTOIRE-READING.md §2.6, §2.10, §4.1, D4): the pieces are
// the exercises (the course's library pieces at their tier, plus the learner's own pieces at their credited estimate),
// and every learned piece is one sticky record (`rep:` + pieceKey, its tier high-water, its tonic, its character class
// and period). The rank is `axisRankStageA` with the `character` condition (progressView). Nothing here derives a level.
// Pure.
//
// The ladder in one rule (§2.6): Level t stands when 3 learned pieces are credited at tier ≥ t (the min(3, |E(t)|) rule
// every axis uses), in ≥ 2 keys, from Level 2 of ≥ 2 character classes (A agile / B lyrical / C other style), from Level 4
// also of ≥ 2 periods or styles; Repertoire has no promotion round (owner 2026-12-18).

import { sessionsOf, type Session } from './measure/sessionsAdapter';
import { pieceInstOfCourse, type PieceInstrumentId } from './registry';
import type { CourseId } from './courses';
import type { AxisExercise, AxisPass } from './axisRank';
import { libraryFor, libraryItem, libraryPieceId } from '../content/classicalLibrary';
import { labelOf } from '../content/library/pieceLabels';
import { PIECE_FACTS } from '../content/library/pieceFacts';
import { estimateLevel, modelOf, modelOfTable } from './piece/pieceDifficulty';
import { charClassOf, creditedTier, DELTA, REP_PREFIX, repPassOf, repStateOf, runOk, spanOf, tonicOf, type CharClass, type RepCtx, type RepState } from './piece/repState';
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
import type { TrackId } from './styles';
import { ETUDE_INSTRUMENTS, ETUDE_MIN_BARS, ETUDE_MIN_NOTES, etudeLongEnough, etudeSubOf, etudeSubOfLib, etudeTier, listedEtudeId, type EtudeSub } from './etudes';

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

/** SPEC-ETUDES §4.1: on the piano's classical track an étude has one home, the Études area, never a Repertoire piece
 *  (guitar études stay pieces; the jazz track never counted a classical étude). */
/** Owner question pending (2026-12-19): on the classical track does a learned étude ALSO count in Repertoire? Default until
 *  the owner answers: yes (it counted there before the Études area existed; never lose a level). false = Repertoire skips études. */
export const REPERTOIRE_KEEPS_ETUDES = true;
/** Whether Repertoire leaves études to the Études area (classical piano, and only when the owner rule above says so). */
export const repertoireSkipsEtudes = (inst: PieceInstrumentId | null | undefined, track: TrackId | null | undefined): boolean => !REPERTOIRE_KEEPS_ETUDES && etudesOwnArea(inst, track);
export const etudesOwnArea = (inst: PieceInstrumentId | null | undefined, track: TrackId | null | undefined): boolean => !!inst && ETUDE_INSTRUMENTS.has(inst) && track === 'classical';

/** The exercises: the instrument's library pieces at their tier (labels; hints discounted by δ). The cache keys by the
 *  track too (§4.1, red team 10: the étude skip depends on it). */
const LIB_EX = new Map<string, AxisExercise[]>();
export function libraryExercises(inst: PieceInstrumentId, track: TrackId | null = null): AxisExercise[] {
  const ck = `${inst}|${track ?? '-'}`;
  const hit = LIB_EX.get(ck);
  if (hit) return hit;
  const out: AxisExercise[] = [];
  const skipEtudes = repertoireSkipsEtudes(inst, track);
  for (const it of libraryFor(inst)) {
    if (skipEtudes && etudeSubOf(it)) continue;
    const tier = libTier(it.id);
    if (tier === null) continue;
    const t = PIECE_FACTS[it.id]?.t ?? null;
    out.push({ id: REP_PREFIX + libraryPieceId(it.id), tier, available: true, keys: t === null ? 0 : 1, ...(t === null ? {} : { keySet: [t] }), cls: charClassOf(it), period: it.period });
  }
  LIB_EX.set(ck, out);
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
  pieces: { key: string; libId?: string; state: RepState; }[];
  /** Some piece's level or "learned" rests on a teacher's mark now. */
  teacher: boolean;
  /** The distinct local days with a piece take (display; the round's retry rule counts `sessions`). */
  days: string[];
  /** SPEC-AREA-MEASURE §2.5 the measurement sessions of the piece takes (sessions ≥ 2 h apart): the round's retry rule. */
  sessions: Session[];
}

/** §2.6 the area's inputs for a course (empty when the course has no piece source). On the piano's classical track the
 *  études are left out (SPEC-ETUDES §4.1: their records are the Études area's, etudeAreaInputs). */
export function repAreaInputs(course: CourseId, pieces: readonly RepPieceLike[], now?: string, track: TrackId | null = null): RepAreaInputs {
  const inst = pieceInstOfCourse(course);
  if (!inst) return { exercises: [], passes: [], measured: [], pieces: [], days: [], sessions: [], teacher: false };
  const skipEtudes = repertoireSkipsEtudes(inst, track);
  const mine = pieces.filter((sp) => pieceInstrument(sp.instrument).id === inst && !(skipEtudes && etudeSubOfLib(sp.libId)));
  const lib = libraryExercises(inst, track);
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
    out.push({ key, ...(sp.libId ? { libId: sp.libId } : {}), state });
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

// ---------------------------------------------------------------- the Études area (SPEC-ETUDES §3.1, §4.1, §9.1)

export interface EtudeAreaInputs {
  /** The piano's library études at their tier (`rep:lib:<id>`), each with its part. */
  exercises: AxisExercise[];
  /** One record per étude learned whole at its target tempo (never a half-learned or slower run). */
  passes: AxisPass[];
  /** The part of an exercise or record id. */
  partOf: (exerciseId: string) => EtudeSub | null;
  /** Per stored étude: its part and repertoire state (the list, the "learning" line). */
  pieces: { key: string; libId: string; sub: EtudeSub; state: RepState }[];
  sessions: Session[];
}

const ETUDE_EX = new Map<string, AxisExercise & { sub: EtudeSub }>();
/** The library études as the area's exercises (cached: the library is bundled). */
export function etudeExercises(): (AxisExercise & { sub: EtudeSub })[] {
  if (!ETUDE_EX.size)
    for (const it of libraryFor('piano')) {
      const sub = etudeSubOf(it);
      if (!sub || !etudeLongEnough(it.id)) continue;
      const t = PIECE_FACTS[it.id]?.t ?? null;
      const id = REP_PREFIX + libraryPieceId(it.id);
      ETUDE_EX.set(id, { id, tier: etudeTier(it), available: true, keys: t === null ? 0 : 1, ...(t === null ? {} : { keySet: [t] }), period: it.period, sub });
    }
  return [...ETUDE_EX.values()];
}

/** A clean continuous run of the whole étude at its target tempo (runOk, bars 0..end, u ≥ 1) at or after `from`. */
function wholeAtTarget(plan: PlanState, from = 0): string | null {
  const end = plan.chunks.reduce((m, c) => Math.max(m, c.to), 0);
  const target = plan.target || 1;
  for (const e of plan.log ?? []) {
    const sp = spanOf(plan, e);
    if (!sp || sp[0] > 0 || sp[1] < end || !runOk(e) || (e.u ?? e.tempo / target) < 1 - 1e-9) continue;
    if (Date.parse(e.at) >= from) return e.at;
  }
  return null;
}

/**
 * SPEC-ETUDES §3.1 the Études area's inputs: the learner's stored études (by library id), each counted only when
 *   1. whole: a clean run of the whole étude (`RepState.u` set) or a teacher's "Mark learned";
 *   2. at target: u ≥ 1, credited at creditedTier(1) — the label (less δ for a hint); a slower clean run counts nothing here;
 *   3. real: ≥ ETUDE_MIN_BARS bars and ≥ ETUDE_MIN_NOTES notes; a hint label more than one level from the piece model counts
 *      at the lower of the two.
 * Never lose progress (owner 2026-12-18): an étude learned before the area existed counts at once, like one learned now. Pure.
 */
export function etudeAreaInputs(course: CourseId, pieces: readonly RepPieceLike[], now?: string): EtudeAreaInputs {
  const inst = pieceInstOfCourse(course);
  const own = !!inst && ETUDE_INSTRUMENTS.has(inst);
  const exs = own ? etudeExercises() : [];
  const subOfEx = new Map(exs.map((e) => [e.id, e.sub]));
  const partOf = (id: string): EtudeSub | null => subOfEx.get(id) ?? null;
  if (!own) return { exercises: [], passes: [], partOf, pieces: [], sessions: [] };
  const mine = pieces.filter((sp) => pieceInstrument(sp.instrument).id === inst && sp.libId && etudeSubOfLib(sp.libId));
  const best = new Map<string, AxisPass>();
  const out: EtudeAreaInputs['pieces'] = [];
  for (const sp of mine) {
    const libId = listedEtudeId(sp.libId!);
    const sub = etudeSubOfLib(libId)!;
    const key = libraryPieceId(libId);
    const ctx = repCtxOf(sp, now);
    const state = repStateOf(sp.plan, ctx);
    out.push({ key, libId, sub, state });
    if (state.u === null) continue;
    const tm = sp.plan.rep?.teacher;
    const byMark = !!tm?.learned;
    // (a plan learned before the log was kept is "learned at the target": repStateOf's u = 1, dated by the plan)
    const at = byMark ? tm!.at : state.u >= 1 - 1e-9 ? (wholeAtTarget(sp.plan) ?? state.at) : null;
    if (!at) continue;
    const bars = PIECE_FACTS[libId]?.b ?? sp.plan.chunks.reduce((m, c) => Math.max(m, c.to), 0) + 1;
    const notes = sp.piece?.notes.length ?? null;
    if (bars < ETUDE_MIN_BARS || (notes !== null && notes < ETUDE_MIN_NOTES)) continue;
    const c = creditedTier(1, ctx);
    if (!c) continue;
    let tier = c.tier;
    // the label's sanity: a hint more than one level away from the piece model counts at the lower of the two
    if (!ctx.verified && ctx.model && ctx.level !== null && Math.abs(ctx.level - ctx.model.levelAtTarget) > 1) tier = Math.min(tier, clampTier(ctx.model.levelAtTarget));
    if (tm?.tier !== undefined) tier = tm.tier;
    const rec = repPassOf({ pieceKey: key, tierHW: tier, tonic: ctx.tonic, at, ...(ctx.period ? { period: ctx.period } : {}), src: byMark || tm?.tier !== undefined ? 'teacher' : 'piece', hand: piecePartsHand(sp.piece?.notes) });
    if (!rec) continue;
    const cur = best.get(rec.exerciseId);
    if (!cur || rec.tier > cur.tier || (rec.tier === cur.tier && rec.at < cur.at)) best.set(rec.exerciseId, rec);
  }
  return { exercises: exs, passes: [...best.values()], partOf, pieces: out, sessions: sessionsOf(mine.flatMap((sp) => sp.plan.log ?? [])) };
}
