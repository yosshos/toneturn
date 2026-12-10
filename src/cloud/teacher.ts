// The teacher loop (0.52, migration 20261125): assignments of any kind with strictness / target tempo / a note,
// submissions from students, the teacher's comments (grading inbox), and the parent digest link.
import { supabase } from './cloud';
import { reasonOk, type RepMark, type RepMarkKind } from '../engine/piece/teacherMarks';
import { isPhraseRef, LEGACY_REF_MAX, PHRASE_REF_MAX, refBytes } from '../engine/encore/assign';
import { parseFocusRef } from '../engine/styleFocus';
import type { AssignChannel } from '../engine/assignChannel';
import { teacherStudentFromRaw, type TeacherStudent } from '../engine/teacherView';

export type AssignKind = 'lesson' | 'topic' | 'drill' | 'chart' | 'piece' | 'phrase' | 'focus';

/**
 * SPEC-STYLE-FOCUS §3: the teacher suggests a style focus ("focus: Latin jazz") and the student approves. The ref is
 * "focus:<course>:<main>+<also>…". Until migration 20261210000000_toneturn_focus_assign is applied (it only adds the kind
 * to the check), a focus suggestion travels as a 'piece' assignment with that ref and reads back as kind 'focus' — the
 * same path phrases took — so it works on today's server.
 */
export const FOCUS_ASSIGN_SYNCED = true; // migration 20261210000000 applied 2026-11-24

/**
 * Encore v2 (SPEC-PHRASE-STUDIO §11): phrase assignments get their own kind, a 6000-char ref and the teacher's audio in
 * a private bucket once migration 20261203000000_toneturn_phrase_assign is applied (the owner dry-runs it first).
 * Until then a phrase travels as a 'piece' assignment whose ref is the phrase code (≤ 2000 chars, no audio), and the
 * client reads it back as kind 'phrase' — so the feature works on today's server.
 */
export const PHRASE_ASSIGN_SYNCED = true; // migration 20261203000000 applied by the owner 2026-11-16
/** The longest phrase code the server takes now. */
export const phraseRefLimit = () => (PHRASE_ASSIGN_SYNCED ? PHRASE_REF_MAX : LEGACY_REF_MAX);
/** The teacher's attached audio lives here (private; class members read it through signed URLs). */
export const ASSIGN_AUDIO_BUCKET = 'toneturn-assign-audio';
export type Strictness = 'lenient' | 'moderate' | 'strict';
export type Mark = 'great' | 'good' | 'again';

export interface Submission {
  id: string;
  userId?: string;
  name?: string;
  /** Since TV phase 0 the student-local day ('YYYY-MM-DD'); older servers sent a timestamp. */
  createdAt: string;
  /** TV Q2: part of day, never a clock time. */
  part?: 'morning' | 'afternoon' | 'evening' | 'night' | null;
  score: number | null;
  minutes?: number;
  metrics?: Record<string, unknown>;
  comment: string | null;
  mark: Mark | null;
}
export interface AssignItem {
  id: string;
  kind: AssignKind;
  lessonId: string;
  ref: string | null;
  dueOn: string | null;
  strictness: Strictness;
  targetBpm: number | null;
  note: string | null;
  createdAt: string;
  className?: string;
  classId?: string;
  /** SPEC-TEACHER-CLASS 1a: the teacher edited it after sending (the student sees "updated"). */
  updatedAt?: string | null;
  /** Archived by the teacher (only the teacher's view lists archived ones). */
  archivedAt?: string | null;
  /** Sent to one student: their id in the teacher's view; `personal` in the student's own view. */
  studentId?: string | null;
  personal?: boolean;
  submissions: Submission[];
}
/** SPEC-TEACHER-CLASS 1a: the teacher's own row per student (the name the student chose, lesson day, private note). */
export interface EnrolledStudent {
  userId: string;
  name: string;
  /** 0 = Sunday … 6 = Saturday. */
  lessonDow: number | null;
  status: 'active' | 'paused' | 'left';
  privateNote: string | null;
  /** Under 13 (or no year of birth): the stricter rules of SPEC-TEACHER-CLASS §6.4 apply. The year itself stays private. */
  young: boolean;
}
export interface ClassDetail {
  assignments: AssignItem[];
  /** Minutes sent with submissions in the last 7 days, per student id (older servers only; TV phase 0 drops it, D6). */
  minutes: Record<string, number>;
  students?: EnrolledStudent[];
}
export interface Digest {
  name: string;
  streak: number;
  sessions: number;
  xp: number;
  days: number;
  minutes: number;
  mastered: string[];
  comments: { at: string; comment: string; mark: Mark | null }[];
}

type RawSub = { id: string; user_id?: string; name?: string; created_at: string; part?: Submission['part']; score: number | null; minutes?: number; metrics?: Record<string, unknown>; comment: string | null; mark: Mark | null };
type RawItem = { id: string; kind: AssignKind; lesson_id: string; ref: string | null; due_on: string | null; strictness: Strictness; target_bpm: number | null; note: string | null; created_at: string; class?: string; class_id?: string; updated_at?: string | null; archived_at?: string | null; student_id?: string | null; personal?: boolean; submissions: RawSub[] };
type RawStudent = { user_id: string; name: string; lesson_dow: number | null; status: EnrolledStudent['status'] | null; private_note: string | null; young?: boolean | null };
const studentFromRaw = (s: RawStudent): EnrolledStudent => ({ userId: s.user_id, name: s.name, lessonDow: s.lesson_dow ?? null, status: s.status ?? 'active', privateNote: s.private_note ?? null, young: !!s.young });

const sub = (s: RawSub): Submission => ({ id: s.id, userId: s.user_id, name: s.name, createdAt: s.created_at, part: s.part ?? null, score: s.score, minutes: s.minutes, metrics: s.metrics, comment: s.comment, mark: s.mark });
export const itemFromRaw = (a: RawItem): AssignItem => ({
  id: a.id,
  // a phrase sent as a 'piece' (before the phrase migration) reads back as a phrase
  // (and a focus suggestion sent as a 'piece' reads back as a focus)
  kind: a.kind === 'piece' && isPhraseRef(a.ref) ? 'phrase' : a.kind === 'piece' && parseFocusRef(a.ref) ? 'focus' : (a.kind ?? 'lesson'),
  lessonId: a.lesson_id,
  ref: a.ref ?? null,
  dueOn: a.due_on,
  strictness: a.strictness ?? 'moderate',
  targetBpm: a.target_bpm ?? null,
  note: a.note ?? null,
  createdAt: a.created_at,
  ...(a.class ? { className: a.class } : {}),
  ...(a.class_id ? { classId: a.class_id } : {}),
  ...(a.updated_at ? { updatedAt: a.updated_at } : {}),
  ...(a.archived_at ? { archivedAt: a.archived_at } : {}),
  ...(a.student_id ? { studentId: a.student_id } : {}),
  ...(a.personal ? { personal: true } : {}),
  submissions: (a.submissions ?? []).map(sub),
});

/** Tests and the dev mock (?mockteach / localStorage tt.mockTeacher = 1, dev builds only) answer the RPCs instead. */
type Backend = (fn: string, args: Record<string, unknown>) => Promise<unknown>;
let backend: Backend | null = null;
export function setTeacherBackend(b: Backend | null) {
  backend = b;
}
/** The backend set by a test (null: the server, or the dev mock). */
export const teacherBackend = (): Backend | null => backend;
export const teacherMockOn = (): boolean => {
  if (!import.meta.env.DEV) return false;
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('tt.mockTeacher') === '1';
  } catch {
    return false;
  }
};
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!backend && teacherMockOn()) backend = (await import('./teacherMock')).mockTeacherRpc;
  if (backend) return (await backend(fn, args)) as T;
  const sb = supabase();
  if (!sb) throw new Error('Cloud is not configured');
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const assignItem = (p: { classId: string; kind: AssignKind; lessonId?: string | null; ref?: string | null; dueOn: string | null; strictness: Strictness; targetBpm?: number | null; note?: string | null; studentId?: string | null }) => {
  if (p.kind === 'phrase' && (!p.ref || refBytes(p.ref) > phraseRefLimit())) return Promise.reject(new Error('phrase too long'));
  return rpc<string>('toneturn_class_assign_item', {
    p_class: p.classId,
    p_kind: (p.kind === 'phrase' && !PHRASE_ASSIGN_SYNCED) || (p.kind === 'focus' && !FOCUS_ASSIGN_SYNCED) ? 'piece' : p.kind,
    p_lesson: p.lessonId ?? null,
    p_ref: p.ref ?? null,
    p_due: p.dueOn,
    p_strict: p.strictness,
    p_bpm: p.targetBpm ?? null,
    p_note: p.note ?? null,
    ...(p.studentId ? { p_student: p.studentId } : {}),
  });
};
/** SPEC-TEACHER-CLASS 1a: edit a sent assignment (everything but its kind); null ref = keep it. */
export const updateAssignment = (id: string, p: { ref?: string | null; dueOn: string | null; strictness: Strictness; targetBpm: number | null; note: string | null }) =>
  rpc<void>('toneturn_class_assign_update', { p_assignment: id, p_ref: p.ref ?? null, p_due: p.dueOn, p_strict: p.strictness, p_bpm: p.targetBpm, p_note: p.note });
export const archiveAssignment = (id: string, on: boolean) => rpc<void>('toneturn_class_archive', { p_assignment: id, p_on: on });
/** The teacher's own row per student: lesson day (null = none), private note ('' clears), paused / active. */
export const setStudent = (studentId: string, p: { lessonDow?: number | null; note?: string | null; status?: 'active' | 'paused' }) =>
  rpc<void>('toneturn_teacher_set_student', {
    p_student: studentId,
    p_dow: p.lessonDow ?? null,
    p_note: p.note ?? null,
    p_status: p.status ?? null,
    p_clear_dow: p.lessonDow === null,
  });
export const submitResult = (assignmentId: string, score: number, minutes: number, metrics: Record<string, unknown> = {}) =>
  rpc<string>('toneturn_class_submit', { p_assignment: assignmentId, p_score: Math.max(0, Math.min(1, score)), p_minutes: Math.max(0, Math.min(600, Math.round(minutes))), p_metrics: metrics });
export const commentOn = (submissionId: string, comment: string, mark: Mark | null) => rpc<void>('toneturn_class_comment', { p_submission: submissionId, p_comment: comment, p_mark: mark });
export async function classDetail(classId: string): Promise<ClassDetail> {
  const r = await rpc<{ assignments: RawItem[]; minutes: Record<string, number>; students?: RawStudent[] }>('toneturn_class_detail', { p_class: classId });
  return { assignments: (r.assignments ?? []).map(itemFromRaw), minutes: r.minutes ?? {}, students: (r.students ?? []).map(studentFromRaw) };
}
/** SPEC-TEACHER-VIEW §4.3 phase 1: one student's page (gated by can_read, floored on every set). */
export async function teacherStudent(studentId: string, from: string | null = null): Promise<TeacherStudent> {
  return teacherStudentFromRaw(await rpc<Record<string, unknown>>('toneturn_teacher_student', { p_student: studentId, p_from: from }));
}
export async function myAssignments(): Promise<AssignItem[]> {
  return ((await rpc<RawItem[]>('toneturn_my_assignments')) ?? []).map(itemFromRaw);
}
/** SPEC-STYLE-FOCUS §3: the teacher's focus suggestions among a student's assignments (newest first). */
export function focusSuggestions(items: AssignItem[]): { id: string; className?: string; course: import('../engine/courses').CourseId; focus: import('../engine/styleFocus').StyleFocus }[] {
  return items
    .filter((a) => a.kind === 'focus')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((a) => {
      const f = parseFocusRef(a.ref);
      return f ? [{ id: a.id, ...(a.className ? { className: a.className } : {}), ...f }] : [];
    });
}
export const createDigestLink = () => rpc<string>('toneturn_digest_link_create');
export const revokeDigestLink = () => rpc<void>('toneturn_digest_link_revoke');
export async function readDigest(token: string): Promise<Digest | null> {
  return (await rpc<Digest | null>('toneturn_digest', { p_token: token })) ?? null;
}

/** The grading inbox: every submission still without a comment, newest first, with its assignment. */
export function inboxOf(d: Pick<ClassDetail, 'assignments'>): { a: AssignItem; s: Submission }[] {
  return d.assignments
    .flatMap((a) => a.submissions.filter((s) => !s.comment && !s.mark).map((s) => ({ a, s })))
    .sort((x, y) => y.s.createdAt.localeCompare(x.s.createdAt));
}

/** Pass mark for a submission by the assignment's strictness. */
export const PASS: Record<Strictness, number> = { lenient: 0.6, moderate: 0.75, strict: 0.9 };
export const passed = (a: AssignItem, s: Submission) => s.score !== null && s.score >= PASS[a.strictness];

/**
 * SPEC-TEACHER-CLASS 1a, "again" reopens: a student's state on an assignment, from their submissions (newest first).
 * The teacher's mark wins over the machine's score: "again" on the newest take reopens it even if the score passed,
 * and "great" / "good" closes it even if it did not. A take sent after the "again" is judged again as usual.
 */
export type AssignState = 'open' | 'again' | 'sent' | 'passed';
export function assignState(a: AssignItem, subs: Submission[] = a.submissions): AssignState {
  const last = subs[0];
  if (!last) return 'open';
  if (last.mark === 'again') return 'again';
  if (last.mark === 'great' || last.mark === 'good') return 'passed';
  // only takes after the teacher's newest "again" count (an older passing take does not undo the request)
  const cut = subs.findIndex((x) => x.mark === 'again');
  const live = cut >= 0 ? subs.slice(0, cut) : subs;
  return live.some((x) => x.mark === 'great' || x.mark === 'good' || passed(a, x)) ? 'passed' : 'sent';
}
/** Edited after it was sent (a minute's grace for the send itself). */
export const wasUpdated = (a: AssignItem) => !!a.updatedAt && Date.parse(a.updatedAt) - Date.parse(a.createdAt) > 60_000;

/** Refs: a topic level is "topic:<id>:<level>"; a chart drill is its drill kind ("chart~…"); a drill its spec key. */
export function parseTopicRef(ref: string | null): { id: string; level: number } | null {
  const m = /^topic:([a-z0-9-]+):(\d+)$/.exec(ref ?? '');
  return m ? { id: m[1], level: Number(m[2]) } : null;
}

/**
 * A teacher's own score (owner 2026-12-07, migration 20270112000000_toneturn_teacher_scores): stored converted (the
 * notation engine's Piece), readable by the teacher and by the students a live assignment of it names. Returns its id.
 */
export const putTeacherScore = (classId: string, title: string, instrument: import('../engine/piece/instrument').PieceInstrumentId, score: import('../engine/piece/score').Piece) =>
  rpc<string>('toneturn_teacher_score_put', { p_class: classId, p_title: title.slice(0, 120), p_instrument: instrument, p_score: score });
/** One teacher score (null: gone, or not assigned to me). */
export async function getTeacherScore(id: string): Promise<{ id: string; title: string; instrument: import('../engine/piece/instrument').PieceInstrumentId; bars: number; score: import('../engine/piece/score').Piece } | null> {
  return (await rpc<{ id: string; title: string; instrument: import('../engine/piece/instrument').PieceInstrumentId; bars: number; score: import('../engine/piece/score').Piece } | null>('toneturn_teacher_score_get', { p_id: id })) ?? null;
}

/** Upload the teacher's recording of a phrase (only once the phrase migration's bucket exists). Returns its path. */
export async function uploadAssignAudio(classId: string, blob: Blob): Promise<string | null> {
  if (!PHRASE_ASSIGN_SYNCED || blob.size > 300_000) return null;
  const sb = supabase();
  if (!sb) return null;
  const ext = /mp4|aac|m4a/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
  const path = `${classId}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from(ASSIGN_AUDIO_BUCKET).upload(path, blob, { contentType: blob.type || 'audio/webm', upsert: false });
  return error ? null : path;
}
/** A short-lived link to the teacher's recording (null without the bucket or access). */
export async function assignAudioUrl(path: string): Promise<string | null> {
  if (!PHRASE_ASSIGN_SYNCED) return null;
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.storage.from(ASSIGN_AUDIO_BUCKET).createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}

// SPEC-PATH-TODAY-PRACTICE §5.2: an assignment's options (the required channel, minutes a day, spread / all today).
// Needs migration 20261209000000_toneturn_assignment_opts.sql — set ASSIGN_OPTS_SYNCED once the owner applied it.
export const ASSIGN_OPTS_SYNCED = true; // migration 20261209000000 applied 2026-11-24
export type { AssignChannel };
export interface AssignOpts {
  channel: AssignChannel;
  minutes: number | null;
  ifShort: 'spread' | 'today';
}
export async function setAssignOpts(assignmentId: string, o: AssignOpts): Promise<void> {
  if (!ASSIGN_OPTS_SYNCED) return;
  await rpc<void>('toneturn_assignment_set_opts', { p_assignment: assignmentId, p_channel: o.channel, p_minutes: o.minutes, p_if_short: o.ifShort });
}
/** The options of these assignments (student or teacher). `synced`: the migration is applied (tests pass true). */
export async function assignOptsFor(ids: string[], synced = ASSIGN_OPTS_SYNCED): Promise<Record<string, AssignOpts>> {
  if (!synced || !ids.length) return {};
  const rows = (await rpc<{ assignment_id: string; channel: AssignChannel; minutes: number | null; if_short: 'spread' | 'today' }[]>('toneturn_assignment_opts_for', { p_ids: ids })) ?? [];
  return Object.fromEntries(rows.map((r) => [r.assignment_id, { channel: r.channel, minutes: r.minutes, ifShort: r.if_short }]));
}

// SPEC-REPERTOIRE-READING §2.10 / §6.1 (P7): a teacher's marks on a student's piece (Confirm level, Mark learned, Set
// style), each with a required reason, logged, visible to the student, undoable. Needs migration
// 20270113000000_toneturn_rep_marks.sql — set REP_MARKS_SYNCED once the owner applied it; until then the teacher's
// buttons are hidden (a test or the dev mock answers instead).
export const REP_MARKS_SYNCED = false;
export const repMarksOn = (): boolean => REP_MARKS_SYNCED || !!backend || teacherMockOn();
type RawMark = { id: string; piece: string; kind: RepMarkKind; tier: number | null; style: 'strict' | 'flexible' | null; reason: string; by_name: string; created_at: string; undone_at: string | null };
const markOf = (r: RawMark): RepMark => ({ id: r.id, piece: r.piece, kind: r.kind, tier: r.tier, style: r.style, reason: r.reason, by: r.by_name, at: r.created_at, undoneAt: r.undone_at });
/** The teacher marks one of the student's pieces (the reason is required: reasonOk). */
export async function putRepMark(p: { studentId: string; piece: string; kind: RepMarkKind; tier?: number | null; style?: 'strict' | 'flexible' | null; reason: string; by: string }): Promise<string> {
  if (!reasonOk(p.reason)) throw new Error('a reason is required');
  return rpc<string>('toneturn_rep_mark_put', { p_student: p.studentId, p_piece: p.piece, p_kind: p.kind, p_tier: p.kind === 'tier' ? (p.tier ?? 0) : null, p_style: p.kind === 'style' ? (p.style ?? 'strict') : null, p_reason: p.reason.trim(), p_by: p.by });
}
export const undoRepMark = (id: string) => rpc<void>('toneturn_rep_mark_undo', { p_id: id });
/** The marks of one student (the teacher's own), or the student's own marks (no id). Empty before the migration. */
export async function repMarksFor(studentId: string | null): Promise<RepMark[]> {
  if (!repMarksOn()) return [];
  return ((await rpc<RawMark[] | null>('toneturn_rep_marks_for', { p_student: studentId })) ?? []).map(markOf);
}
