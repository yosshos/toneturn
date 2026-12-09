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
import { charClassOf, DELTA, performanceRuns, REP_PREFIX, repPassOf, repStateOf, tonicOf, type CharClass, type RepCtx, type RepState } from './piece/repState';
import type { PlanState } from './piece/coach';
import type { Piece } from './piece/score';
import { pieceInstrument } from './piece/instrument';
import { localDayOf } from './localDay';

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
    const barNotes = sp.piece ? barNotesOf(sp.piece) : undefined;
    return { level: l.level, verified: l.verified, model: facts ? modelOfTable(facts.d) : null, ...(barNotes ? { barNotes } : {}), ...(now ? { now } : {}), cls: charClassOf(it), period: it.period, tonic: facts?.t ?? (sp.piece ? tonicOf(sp.piece) : null) };
  }
  // an upload (or a teacher's score without a level): the model's estimate, discounted by δ until a teacher confirms
  const target = sp.plan.target || sp.piece?.tempo || 100;
  const full = sp.piece && sp.piece.notes.length ? (sp.piece as Piece) : null;
  const teacher = sp.plan.rep?.teacher;
  return {
    level: teacher?.tier ?? (full ? estimateLevel(full, target) : null),
    verified: teacher?.tier !== undefined,
    model: full ? modelOf(full, target) : null,
    ...(full ? { barNotes: barNotesOf(full) } : {}),
    ...(now ? { now } : {}),
    // §3.12: an upload has no class until the learner or a teacher tags it (plan.rep.cls)
    ...(sp.plan.rep?.cls ? { cls: sp.plan.rep.cls.c } : {}),
    tonic: full ? tonicOf(full) : null,
  };
}

function barNotesOf(p: Pick<Piece, 'notes'>): Record<number, number> {
  const out: Record<number, number> = {};
  for (const n of p.notes) out[n.bar] = (out[n.bar] ?? 0) + 1;
  return out;
}

export interface RepAreaInputs {
  exercises: AxisExercise[];
  passes: AxisPass[];
  /** Per stored piece of this instrument: its state (the list, the headline, refresh invitations). */
  pieces: { key: string; libId?: string; state: RepState; /** §4.2 its performance runs (the promotion round's evidence). */ perf: { at: string; pass: boolean }[] }[];
  /** The distinct local days with a piece take (display; the round's retry rule counts `sessions`). */
  days: string[];
  /** SPEC-AREA-MEASURE §2.5 the measurement sessions of the piece takes (sessions ≥ 2 h apart): the round's retry rule. */
  sessions: Session[];
}

/** §2.6 the area's inputs for a course (empty when the course has no piece source). */
export function repAreaInputs(course: CourseId, pieces: readonly RepPieceLike[], now?: string): RepAreaInputs {
  const inst = pieceInstOfCourse(course);
  if (!inst) return { exercises: [], passes: [], pieces: [], days: [], sessions: [] };
  const mine = pieces.filter((sp) => pieceInstrument(sp.instrument).id === inst);
  const lib = libraryExercises(inst);
  const own: AxisExercise[] = [];
  const passes: AxisPass[] = [];
  const out: RepAreaInputs['pieces'] = [];
  const libIds = new Set(lib.map((e) => e.id));
  for (const sp of mine) {
    const ctx = repCtxOf(sp, now);
    const state = repStateOf(sp.plan, ctx);
    const key = pieceKeyOf(sp);
    out.push({ key, ...(sp.libId ? { libId: sp.libId } : {}), state, perf: performanceRuns(sp.plan, ctx, state.u ?? (state.sections.length ? Math.min(...state.sections.map((x) => x.u)) : null)) });
    // an own piece is an exercise at its credited estimate (a library excerpt kept under its own id: its record only)
    if (!libIds.has(REP_PREFIX + key) && !sp.libId && ctx.level !== null) own.push({ id: REP_PREFIX + key, tier: clampTier(ctx.level - (ctx.verified ? 0 : DELTA)), available: true, keys: ctx.tonic === null ? 0 : 1, ...(ctx.tonic === null ? {} : { keySet: [ctx.tonic] }), cls: ctx.cls });
    const rec = repPassOf({ pieceKey: key, tierHW: state.tierHW, tonic: ctx.tonic, at: state.at, cls: ctx.cls, ...(ctx.period ? { period: ctx.period } : {}), src: sp.plan.rep?.teacher?.tier !== undefined ? 'teacher' : 'piece' });
    if (rec) passes.push(rec);
  }
  const days = [...new Set(mine.flatMap((sp) => (sp.plan.log ?? []).map((e) => localDayOf(e.at))))].sort();
  const sessions = sessionsOf(mine.flatMap((sp) => sp.plan.log ?? []));
  return { exercises: [...lib, ...own], passes, pieces: out, days, sessions };
}
