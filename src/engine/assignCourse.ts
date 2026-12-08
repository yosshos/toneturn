// Course separation (owner 2026-12-05): a class assignment belongs to one course, and Today's homework card shows it only
// there. The course comes from what the assignment names — a phrase's locked instrument, a technique level's family, a
// repertoire piece's course, a style-focus suggestion's course, a lesson's or topic's content; an item with no course of
// its own (pure ear / theory, a free-text piece) goes to Ear, the registry's first course. Pure.

import { decodePhraseRef } from './encore/assign';
import { itemCourse } from './badgeCtx';
import { courseOfResult } from './courseSocial';
import { courseOf, courseOfPlayed, normCourse, type CourseId } from './courses';
import { itemOfAssign } from './itemAssign';
import { parseFocusRef } from './styleFocus';
import { parseTeacherScoreRef } from './piece/teacherScore';

/** The fields of an assignment row this reads (AssignItem without the cloud import). */
export interface AssignLike {
  kind: string;
  lessonId: string;
  ref: string | null;
}

const fallback = (): CourseId => courseOf(null).id;

export function courseOfAssign(a: AssignLike): CourseId {
  if (a.kind === 'phrase') return courseOfPlayed(decodePhraseRef(a.ref)?.instrument) ?? fallback();
  if (a.kind === 'focus') return parseFocusRef(a.ref)?.course ?? fallback();
  // a section of the teacher's own score: the course that plays its instrument
  if (a.kind === 'piece') {
    const ts = parseTeacherScoreRef(a.ref);
    if (ts) return courseOfPlayed(ts.instrument) ?? fallback();
  }
  const it = itemOfAssign(a);
  if (it?.k === 'level') return itemCourse(it.id, it.id) ?? fallback();
  // a lick travels as `lick:<id>[:<instrument>]`; without an instrument it is the keys course's (the lick book's default)
  if (it?.k === 'lick') return itemCourse(a.ref ?? '', '') ?? fallback();
  if (it?.k === 'piece') return normCourse(/^rep:([a-z]+):/.exec(it.key)?.[1]) ?? fallback();
  // an improvisation level or a chart drill: played comping, the keys course (the chart engine's default instrument)
  if (it?.k === 'improv' || a.kind === 'chart') return courseOfPlayed('piano') ?? fallback();
  if (a.kind === 'topic') {
    const m = /^(?:topic:)?([a-z0-9-]+):(\d+)/.exec(a.ref ?? '');
    if (m) return courseOfResult({ lessonId: `topic:${m[1]}:${m[2]}`, completedAt: '', xp: 0 });
  }
  if (a.kind === 'lesson') return courseOfResult({ lessonId: a.lessonId, completedAt: '', xp: 0 });
  return fallback();
}

/** The assignments of one course (Today's homework card, its "Done (n)" included). */
export const assignsOfCourse = <A extends AssignLike>(items: readonly A[], course: CourseId): A[] => items.filter((a) => courseOfAssign(a) === course);

/** The daily workout's teacher block, per course too (same rule as the homework card): the class list's open work keeps
 *  only the active course's. A row is read through the student's own assignment of the same id (it carries the kind and
 *  ref); without one, as a lesson of its lesson id. */
export function teacherWorkOfCourse<A extends { id: string; lessonId: string }>(open: readonly A[], mine: readonly (AssignLike & { id: string })[], course: CourseId): A[] {
  const byId = new Map(mine.map((m) => [m.id, m]));
  return open.filter((a) => courseOfAssign(byId.get(a.id) ?? { kind: 'lesson', lessonId: a.lessonId, ref: null }) === course);
}
