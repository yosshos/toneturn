// SPEC-REPERTOIRE-READING §2.10 / §6.1: a teacher's marks on a student's piece — Confirm level, Mark learned, Set style
// (strict / flexible, uploads only: a library piece has its own style flag). Each mark carries a required reason, is
// logged on the server (who, when), shown to the student ("Confirmed by your teacher") and can be undone; it never
// deletes the measured evidence. The server keeps the log; the student's device folds the live marks into the piece's
// `plan.rep.teacher` on every sync (repState reads it live and never caches it, so an undo takes the effect away). Pure.

import type { PlanState } from './coach';
import type { TeacherMark } from './repState';

export type RepMarkKind = 'tier' | 'learned' | 'style';

/** One logged mark (a row of toneturn_rep_marks). `undoneAt` set = undone (kept in the log, no longer in effect). */
export interface RepMark {
  id: string;
  /** The student's piece key (repertoireArea.pieceKeyOf: a library piece by its library id on every device). */
  piece: string;
  kind: RepMarkKind;
  tier?: number | null;
  style?: 'strict' | 'flexible' | null;
  reason: string;
  /** The teacher's display name (shown to the student). */
  by: string;
  at: string;
  undoneAt?: string | null;
}

/** A reason is required: a few words, at most a line or two. */
export const REASON_MIN = 3;
export const REASON_MAX = 160;
export const reasonOk = (s: string): boolean => {
  const t = s.trim();
  return t.length >= REASON_MIN && t.length <= REASON_MAX;
};

/** The marks in effect for one piece: the latest live mark of each kind (null when none is live). */
export function teacherOf(marks: readonly RepMark[], piece: string): TeacherMark | null {
  const live = marks.filter((m) => m.piece === piece && !m.undoneAt).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  if (!live.length) return null;
  const last = (k: RepMarkKind) => [...live].reverse().find((m) => m.kind === k);
  const t = last('tier');
  const l = last('learned');
  const s = last('style');
  const newest = live[live.length - 1];
  const out: TeacherMark = { reason: newest.reason.trim(), by: newest.by, at: newest.at };
  if (t && typeof t.tier === 'number' && t.tier >= 0 && t.tier <= 8) out.tier = Math.round(t.tier);
  if (l) out.learned = true;
  if (s && (s.style === 'strict' || s.style === 'flexible')) out.style = s.style;
  return out.tier === undefined && !out.learned && !out.style ? null : out;
}

/** The plan with the teacher's marks folded in (`plan.rep.teacher`); the same plan when nothing changes. */
export function withTeacher(plan: PlanState, t: TeacherMark | null): PlanState {
  const cur = plan.rep?.teacher ?? null;
  if (JSON.stringify(cur) === JSON.stringify(t)) return plan;
  const rep = { ...(plan.rep ?? {}) };
  if (t) rep.teacher = t;
  else delete rep.teacher;
  return { ...plan, rep };
}

/** The piece's timing as judged: a library piece keeps its own flag; an upload follows the teacher's style, else its own. */
export const timingOf = (own: 'strict' | 'flexible', isLibrary: boolean, t: Pick<TeacherMark, 'style'> | null | undefined): 'strict' | 'flexible' =>
  !isLibrary && t?.style ? t.style : own;

type Lang = 'en' | 'he';

/** The student's one line (piece page): what the teacher marked, by whom, and why. Null without a live mark. */
export function teacherLine(t: TeacherMark | null | undefined, lang: Lang, levelWord: (n: number) => string): string | null {
  if (!t) return null;
  const he = lang === 'he';
  const what: string[] = [];
  if (t.learned) what.push(he ? 'סומנה כנלמדה' : 'Marked learned');
  if (t.tier !== undefined) what.push(he ? `${levelWord(t.tier)} אושרה` : `${levelWord(t.tier)} confirmed`);
  if (t.style) what.push(t.style === 'flexible' ? (he ? 'סגנון גמיש' : 'flexible style') : he ? 'סגנון קבוע' : 'strict style');
  if (!what.length) return null;
  const head = he ? `המורה (${t.by}): ${what.join(', ')}` : `Your teacher (${t.by}): ${what.join(', ')}`;
  return `${head} · ${t.reason}`;
}

/** What the teacher sees of one student's piece (the snapshot's repertoire list, SPEC §6.1). Compact on purpose: the
 *  daily snapshot carries at most REP_SNAP_MAX of them. */
export interface RepSnapPiece {
  /** The piece key (marks are written against it). */
  k: string;
  /** Library id (the teacher's device names it), else the title. */
  lib?: string;
  title?: string;
  /** learning / learned / kept / refresh. */
  st: 'learning' | 'learned' | 'kept' | 'refresh';
  /** The credited level (the high-water), null while learning. */
  lv: number | null;
  /** The level source: a checked label, an estimate (δ), or the teacher's. */
  src: 'label' | 'est' | 'teacher';
  /** The reached clean tempo and the target (bpm). */
  bpm: number | null;
  target: number;
  /** The last clean cold run (local day) and the day a refresh is due (null = not learned). */
  cold: string | null;
  /** True for an upload (the style switch applies). */
  up?: boolean;
  /** The timing it is judged with. */
  tm?: 'strict' | 'flexible';
}

export const REP_SNAP_MAX = 24;

/** The reading summary of a student (§6.1): the level, the fresh attempts and the tier test's progress, the
 *  reading-kind errors named most often. */
export interface RepSnapReading {
  level: number | null;
  /** Fresh first-contact attempts so far, their sessions, and what the test needs (8 in 3). */
  n: number;
  days: number;
  need: number;
  needDays: number;
  /** The reading-kind errors (accidental missed, wrong octave, clef slip …) and how often, most first, at most 3. */
  errs?: { k: string; n: number }[];
}

/** The transfer feeds (§2.9): technique cells fed by passages of pieces, newest first (at most 4). */
export interface RepSnapFeed {
  /** The drill family the passage fed (scales, arpeggios, accomp …) and the tier. */
  fam: string;
  tier: number;
}

export interface RepSnap {
  pieces: RepSnapPiece[];
  reading?: RepSnapReading;
  feeds?: RepSnapFeed[];
}

/** The teacher's line for one piece: state, level, tempo against target, last cold run. */
export function snapPieceLine(p: RepSnapPiece, lang: Lang, levelWord: (n: number) => string, dayWord: (d: string) => string): string {
  const he = lang === 'he';
  const st = { learning: he ? 'בלמידה' : 'Learning', learned: he ? 'נלמדה' : 'Learned', kept: he ? 'נשמרת' : 'Kept', refresh: he ? 'לרענון' : 'Refresh due' }[p.st];
  const parts = [st];
  if (p.lv !== null) parts.push(`${p.src === 'est' ? '≈ ' : ''}${levelWord(p.lv)}`);
  if (p.bpm) parts.push(`⁦♩${p.bpm}/${p.target}⁩`);
  if (p.cold) parts.push(he ? `קרה ${dayWord(p.cold)}` : `cold ${dayWord(p.cold)}`);
  return parts.join(' · ');
}

/** Guards for a raw snapshot field (the teacher's device reads what the student's device wrote). */
export function repSnapFromRaw(x: unknown): RepSnap | null {
  if (!x || typeof x !== 'object') return null;
  const r = x as Record<string, unknown>;
  if (!Array.isArray(r.pieces)) return null;
  const pieces = (r.pieces as unknown[])
    .filter((p): p is RepSnapPiece => !!p && typeof p === 'object' && typeof (p as RepSnapPiece).k === 'string' && ['learning', 'learned', 'kept', 'refresh'].includes((p as RepSnapPiece).st))
    .slice(0, REP_SNAP_MAX);
  const rd = r.reading as RepSnapReading | undefined;
  const reading = rd && typeof rd === 'object' && typeof rd.n === 'number' ? rd : undefined;
  const feeds = Array.isArray(r.feeds) ? (r.feeds as RepSnapFeed[]).filter((f) => f && typeof f.fam === 'string').slice(0, 4) : undefined;
  return { pieces, ...(reading ? { reading } : {}), ...(feeds?.length ? { feeds } : {}) };
}
