// Teacher / class mode (needs sign-in). All reads and writes go through server functions.

import { supabase } from './cloud';
import { teacherBackend, teacherMockOn, type AssignChannel, type AssignOpts } from './teacher';
import { tvRowFromRaw, type TvRow } from '../engine/teacherView';

export interface Assignment {
  id: string;
  lessonId: string;
  dueOn: string | null;
  createdAt: string;
  /**
   * SPEC-PATH-TODAY-PRACTICE §5.1 (owner): the work in minutes (absent: one lesson, workout2 ASSIGN_MIN), and what the
   * daily workout does when the assignments don't fit today's window — spread until the due date (the default, also
   * when absent) or all today (today's window grows). Stored in toneturn_assignment_opts (withAssignOpts merges them in).
   */
  minutes?: number;
  ifShort?: 'spread' | 'today';
  /** §5.2: the teacher's minutes a day (optional; the workout serves that much a day). */
  perDay?: number | null;
  /** §5.2: the channel the teacher requires (free / from the page / by ear / from memory; absent = free). */
  channel?: AssignChannel;
}
export interface StudentRow {
  userId: string;
  name: string;
  lessonsDone: number;
  weekXp: number;
  streak: number;
  lastActive: string | null;
  /** Per skill over the last 30 days: rated items and first-try correct. */
  skills: Record<string, { n: number; correct: number }>;
  rating?: number | null;
  ratingProvisional?: boolean;
}
/** SPEC-TEACHER-CLASS §4.1: a studio (private students: no peer layer) or a group (a class, a combo). */
export type ClassKind = 'studio' | 'group';
export interface TeachingClass {
  id: string;
  code: string;
  name: string;
  kind: ClassKind;
  /** The join code stops working after this (null: never). */
  codeExpiresAt: string | null;
  assignments: (Assignment & { done: number })[];
  students: StudentRow[];
  /** SPEC-TEACHER-VIEW §3.1: the overview rows (floored practice, status and order inputs, the profile line). */
  rows: TvRow[];
  /** R6: the class week the teacher's client wrote (UTC / Monday until set). */
  weekTz: string;
  weekStart: number;
}
export interface MemberClass {
  id: string;
  name: string;
  kind: ClassKind;
  teacher: string;
  assignments: (Assignment & { done: boolean })[];
}
export interface MyClasses {
  teaching: TeachingClass[];
  memberOf: MemberClass[];
}

interface RawA {
  id: string;
  lesson_id: string;
  due_on: string | null;
  created_at: string;
  /** §5.2 options, when the server sends them with the assignment (the side table's columns). */
  minutes?: number | null;
  if_short?: 'spread' | 'today' | null;
  channel?: AssignChannel | null;
  per_day?: number | null;
}
const asA = (a: RawA): Assignment => ({
  id: a.id,
  lessonId: a.lesson_id,
  dueOn: a.due_on,
  createdAt: a.created_at,
  ...(a.minutes != null ? { minutes: Number(a.minutes) } : {}),
  ...(a.if_short ? { ifShort: a.if_short } : {}),
  ...(a.channel ? { channel: a.channel } : {}),
  ...(a.per_day != null ? { perDay: Number(a.per_day) } : {}),
});

/**
 * §5.2 on the student's side: the options the teacher set (assignOptsFor) merged into the assignments — the required
 * channel, the minutes a day and spread / all today. Options win over what came with the row.
 */
export function withAssignOpts<A extends Assignment>(as: A[], opts: Record<string, AssignOpts>): A[] {
  return as.map((a) => {
    const o = opts[a.id];
    return o ? { ...a, channel: o.channel, ifShort: o.ifShort, ...(o.minutes != null ? { perDay: o.minutes } : {}) } : a;
  });
}

export function classesFromRaw(r: {
  teaching: { id: string; code: string; name: string; kind?: ClassKind; code_expires_at?: string | null; week_tz?: string | null; week_start?: number | null; assignments: (RawA & { done: number })[]; students: ({ user_id: string; name: string; lessons_done: number | null; week_xp: number | null; streak: number | null; last_active: string | null; skills: Record<string, { n: number; correct: number }> | null; rating?: number | null; rating_provisional?: boolean | null } & Record<string, unknown>)[] }[];
  member_of: { id: string; name: string; kind?: ClassKind; teacher: string; assignments: (RawA & { done: boolean })[] }[];
}): MyClasses {
  return {
    teaching: r.teaching.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      kind: c.kind ?? 'group',
      codeExpiresAt: c.code_expires_at ?? null,
      assignments: c.assignments.map((a) => ({ ...asA(a), done: Number(a.done) })),
      students: c.students.map((s) => ({ userId: s.user_id, name: s.name, lessonsDone: Number(s.lessons_done ?? 0), weekXp: Number(s.week_xp ?? 0), streak: Number(s.streak ?? 0), lastActive: s.last_active, skills: s.skills ?? {}, rating: s.rating ?? null, ratingProvisional: !!s.rating_provisional })),
      rows: c.students.map((s) => tvRowFromRaw(s)),
      weekTz: c.week_tz || 'UTC',
      weekStart: c.week_start ?? 1,
    })),
    memberOf: r.member_of.map((c) => ({ id: c.id, name: c.name, kind: c.kind ?? 'group', teacher: c.teacher, assignments: c.assignments.map((a) => ({ ...asA(a), done: !!a.done })) })),
  };
}

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  // tests answer through the teacher backend (setTeacherBackend); the dev mock (tt.mockTeacher = 1): the demo class
  const be = teacherBackend();
  if (be) return (await be(fn, args)) as T;
  if (teacherMockOn()) return (await (await import('./teacherMock')).mockTeacherRpc(fn, args)) as T;
  const sb = supabase();
  if (!sb) throw new Error('Cloud is not configured');
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const myClasses = async () => classesFromRaw(await rpc('toneturn_my_classes'));
/** Create a class. Classes are 13+ (safety floor, 2026-12-01): the server checks the teacher's age and keeps the
 *  year sent only when the profile has none. A server without that migration (20261230000001) has no p_birth_year:
 *  the call is retried without it. */
export const createClass = async (name: string, kind: ClassKind = 'group', birthYear: number | null = null) => {
  try {
    return (await rpc<{ id: string; code: string }[]>('toneturn_class_create', { p_name: name, p_kind: kind, ...(birthYear ? { p_birth_year: birthYear } : {}) }))[0];
  } catch (e) {
    if (!birthYear || !/could not find the function|schema cache/i.test(String((e as Error).message))) throw e;
    return (await rpc<{ id: string; code: string }[]>('toneturn_class_create', { p_name: name, p_kind: kind }))[0];
  }
};
/** Join with a code. The server asks for a year of birth when the profile has none ('birth year needed'), and keeps
 *  the name the student chose for the teacher. */
export const joinClass = (code: string, p: { name?: string | null; birthYear?: number | null } = {}) =>
  rpc<string>('toneturn_class_join', { p_code: code, p_name: p.name ?? null, p_birth_year: p.birthYear ?? null });
/** A new join code; expires: true = 14 days, false = never, undefined = by kind (a group 14 days, a studio never). */
export const newClassCode = (id: string, expires?: boolean) => rpc<string>('toneturn_class_new_code', { p_class: id, p_expires: expires ?? null });
/** R6: the teacher's client writes its zone and week start into the class (validated by the server). */
export const setClassWeek = (id: string, tz: string, weekStart: number) => rpc<void>('toneturn_class_set_week', { p_class: id, p_tz: tz, p_week_start: weekStart });
export const leaveClass = (id: string) => rpc<void>('toneturn_class_leave', { p_class: id });
export const deleteClass = (id: string) => rpc<void>('toneturn_class_delete', { p_class: id });
export const assignLesson = (classId: string, lessonId: string, dueOn: string | null) => rpc<string>('toneturn_class_assign', { p_class: classId, p_lesson: lessonId, p_due: dueOn });
export const unassign = (id: string) => rpc<void>('toneturn_class_unassign', { p_assignment: id });

/** Open assignments for the Home card: not done yet, soonest due first. */
export function openAssignments(c: MyClasses) {
  return c.memberOf
    .flatMap((m) => m.assignments.filter((a) => !a.done).map((a) => ({ ...a, className: m.name })))
    .sort((a, b) => (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999'));
}


export interface StudentVocal {
  name: string;
  takes: number;
  score: number | null;
  intonation: number | null;
  stability: number | null;
  vibrato_evenness: number | null;
  transition_ms: number | null;
  right_notes: number | null;
}

/** Teacher: average vocal-technique metrics per student, last 30 days (migration 18). */
export async function classVocal(classId: string): Promise<StudentVocal[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data, error } = await sb.rpc('toneturn_class_vocal', { p_class: classId });
  if (error || !data) return [];
  return data as StudentVocal[];
}

/** Everything a teacher can assign: path lessons plus generated practice (vocal levels, modes, wrong notes). */
export const EXTRA_ASSIGNABLE: string[] = [
  ...Array.from({ length: 11 }, (_, i) => `vocal-${i + 1}`),
  ...Array.from({ length: 8 }, (_, i) => `vocal-modes-${i + 1}`),
  ...Array.from({ length: 5 }, (_, i) => `vocal-harmony-${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `vocal-barry-${i + 1}`),
  ...Array.from({ length: 5 }, (_, i) => `vocal-sight-${i + 1}`),
  ...Array.from({ length: 4 }, (_, i) => `vocal-orn-${i + 1}`),
  'modes',
  'wrong-notes',
];
