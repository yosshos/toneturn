// A stand-in for the teacher-loop RPCs (dev builds only, localStorage tt.mockTeacher = 1): one class "demo-class"
// where this device is both the teacher and a student. The e2e suite and local checks of the phrase assignment flow
// use it; production never loads this module (teacher.ts imports it only when teacherMockOn()).

import { addDaysISO, groupSessions, type Part } from '../engine/teacherView';

type Row = Record<string, unknown>;
interface Db {
  assignments: Row[];
  submissions: Row[];
  opts?: Record<string, Row>;
  students?: Record<string, Row>;
  scores?: Record<string, Row>;
  /** P7: the teacher's marks on students' pieces (toneturn_rep_marks). */
  marks?: Row[];
}
// "me" is this device as a student, so an assignment for one student can be tried locally
const MOCK_STUDENTS: [string, string][] = [
  ['me', 'Me'],
  ['s1', 'Noa'],
  ['s2', 'Ari'],
  ['s3', 'Maya'],
];
const KEY = 'tt.mockTeacher.db';
const load = (): Db => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Db | null;
    return o ?? { assignments: [], submissions: [] };
  } catch {
    return { assignments: [], submissions: [] };
  }
};
const save = (d: Db) => localStorage.setItem(KEY, JSON.stringify(d));
const id = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
export const MOCK_CLASS = 'demo-class';

// TV phase 1: a few weeks of practice per mock student (deterministic), the overview row and the student page.
const today = () => new Date().toISOString().slice(0, 10);
const practisedOn = (i: number, k: number) => (i === 3 ? k >= 6 && k % 3 === 0 : (k * (i + 2)) % 5 !== 0);
const mockDays = (i: number) =>
  Array.from({ length: 28 }, (_, k) => ({ d: addDaysISO(today(), -k), k }))
    .filter(({ k }) => practisedOn(i, k))
    .map(({ d, k }) => ({ d, p: 1 as const, m: 10 + ((k * 7 + i * 3) % 25) }));
function mockRow(user_id: string, name: string, i: number, enr?: Row): Row {
  const days = mockDays(i);
  return {
    user_id, name, readable: true, status: enr?.status ?? 'active', lesson_dow: enr?.lesson_dow ?? [2, 4, null, 0][i] ?? null,
    joined_at: addDaysISO(today(), -40), floor_day: addDaysISO(today(), -40), practice_28: days,
    days_14: days.filter((x) => x.d > addDaysISO(today(), -14)).length,
    minutes_7: days.filter((x) => x.d > addDaysISO(today(), -7)).reduce((s, x) => s + x.m, 0), self_minutes_7: i === 1 ? 20 : 0,
    last_practice_day: days[0]?.d ?? null, last_practice_part: days[0] ? 'evening' : null,
    waiting: i === 2 ? 1 : 0, due_soon: 0, synced_24h: true, stuck_item: i === 1 ? 'scales-maj:rh:2' : null, closed_7: i === 0 ? 2 : 0, closed_28: i === 0 ? 3 : 1,
    week_xp: [240, 0, 80, 0][i], streak: [12, 0, 3, 0][i], league: [3, null, 1, null][i],
    course_levels: { keys: { l: [2, 1, 0, 3][i], u: addDaysISO(today(), -2), a: { technique: { l: 2, i: 0.4 }, harmony: { l: 1, i: 0.7 } } }, ear: { a: { melody: { l: 0, i: 0.3 } } } },
  };
}
function mockStudent(id: string, enr?: Row): Row {
  const i = Math.max(0, MOCK_STUDENTS.findIndex(([u]) => u === id));
  const row = mockRow(id, MOCK_STUDENTS[i]?.[1] ?? 'Student', i, enr);
  const rows = Array.from({ length: 84 }, (_, k) => k).filter((k) => practisedOn(i, k % 28)).flatMap((k) => {
    const base = Date.parse(addDaysISO(today(), -k) + 'T17:00:00Z');
    return [
      { completedAt: base, durationMs: 600_000, kind: 'technique', lessonId: 'technique', clean: 6 },
      { completedAt: base + 30 * 60_000, durationMs: 300_000, kind: 'technique', lessonId: 'technique', clean: 3 },
      ...(k % 4 === 0 ? [{ completedAt: base + 3 * 3600_000, durationMs: 480_000, kind: 'ear', lessonId: 'intervals', clean: 8 }] : []),
    ];
  });
  const part = (ms: number): Part => { const h = new Date(ms).getUTCHours(); return h >= 5 && h < 12 ? 'morning' : h < 17 && h >= 12 ? 'afternoon' : h >= 17 && h < 22 ? 'evening' : 'night'; };
  const sessions = groupSessions(rows, (ms) => new Date(ms).toISOString().slice(0, 10), part);
  const byDay = new Map<string, Row>();
  for (const s of sessions) {
    const cur = (byDay.get(s.day) ?? { day: s.day, practised: true, minutes: 0, self_minutes: 0, unknown_rows: 0, kinds: {} }) as { minutes: number; kinds: Record<string, number> } & Row;
    cur.minutes += s.minutes;
    cur.kinds[s.kind] = (cur.kinds[s.kind] ?? 0) + s.minutes;
    byDay.set(s.day, cur);
  }
  return {
    enrolment: { name: row.name, lesson_dow: row.lesson_dow, status: row.status, joined_at: row.joined_at, share_history: false, floor_day: row.floor_day },
    profile: { week_xp: row.week_xp, total_xp: 1200, streak: row.streak, league: row.league },
    levels: row.course_levels,
    days: [...byDay.values()].sort((a, b) => String(a.day).localeCompare(String(b.day))),
    sessions,
    tests: i === 0 ? [{ day: addDaysISO(today(), -9), course: 'keys', complete: true }] : [],
    snapshots: [{ day: today(), data: { day: today(), rep: { keys: mockRep(i) } } }],
    submissions: [],
    starts: [],
  };
}

/** P7: a student's repertoire and reading summary as their device writes it into the day's snapshot (ui/repSnap.ts). */
function mockRep(i: number): Row {
  const day = (k: number) => addDaysISO(today(), -k);
  const pieces: Row[][] = [
    [
      { k: 'lib:burgmuller-100-02', lib: 'burgmuller-100-02', st: 'refresh', lv: 2, src: 'est', bpm: 132, target: 152, cold: day(61) },
      { k: 'up-minuet', title: 'Minuet (my upload)', st: 'learning', lv: null, src: 'est', bpm: 84, target: 112, cold: null, up: true, tm: 'strict' },
      { k: 'lib:clementi-36-1-i', lib: 'clementi-36-1-i', st: 'kept', lv: 3, src: 'label', bpm: 120, target: 120, cold: day(9) },
    ],
    [{ k: 'lib:burgmuller-100-01', lib: 'burgmuller-100-01', st: 'learning', lv: null, src: 'est', bpm: 70, target: 100, cold: null }],
    [],
    [],
  ];
  const reading = [
    { level: 2, n: 14, days: 4, need: 8, needDays: 3 },
    { level: null, n: 5, days: 2, need: 8, needDays: 3 },
    { level: null, n: 0, days: 0, need: 8, needDays: 3 },
    { level: 1, n: 9, days: 3, need: 8, needDays: 3 },
  ][i];
  return { pieces: pieces[i] ?? [], reading, ...(i === 0 ? { feeds: [{ fam: 'accomp', tier: 2 }, { fam: 'scales', tier: 3 }] } : {}) };
}

export async function mockTeacherRpc(fn: string, a: Record<string, unknown>): Promise<unknown> {
  const d = load();
  switch (fn) {
    case 'toneturn_class_assign_item': {
      const row = { id: id(), class: a.p_class === MOCK_CLASS ? 'Demo' : String(a.p_class), kind: a.p_kind, lesson_id: a.p_kind === 'lesson' ? a.p_lesson : a.p_kind, ref: a.p_ref, due_on: a.p_due, strictness: a.p_strict ?? 'moderate', target_bpm: a.p_bpm, note: a.p_note, created_at: new Date().toISOString(), student_id: a.p_student ?? null };
      if (typeof row.ref === 'string' && row.ref.length > 2000 && row.kind !== 'phrase') throw new Error('ref too long');
      d.assignments.push(row);
      save(d);
      return row.id;
    }
    case 'toneturn_class_submit': {
      if (!d.assignments.some((x) => x.id === a.p_assignment)) throw new Error('not your assignment');
      const row = { id: id(), assignment_id: a.p_assignment, user_id: 'me', name: 'Student', created_at: new Date().toISOString(), score: a.p_score, minutes: a.p_minutes, metrics: a.p_metrics, comment: null, mark: null };
      if (JSON.stringify(row.metrics ?? {}).length > 4096) throw new Error('metrics too big');
      d.submissions.push(row);
      save(d);
      return row.id;
    }
    case 'toneturn_class_assign_update': {
      const x = d.assignments.find((r) => r.id === a.p_assignment);
      if (!x) throw new Error('not your assignment');
      Object.assign(x, { ...(a.p_ref != null ? { ref: a.p_ref } : {}), due_on: a.p_due, strictness: a.p_strict ?? x.strictness, target_bpm: a.p_bpm, note: a.p_note || null, updated_at: new Date(Date.now() + 120_000).toISOString() });
      save(d);
      return null;
    }
    case 'toneturn_class_archive': {
      const x = d.assignments.find((r) => r.id === a.p_assignment);
      if (!x) throw new Error('not your assignment');
      x.archived_at = a.p_on ? new Date().toISOString() : null;
      save(d);
      return null;
    }
    case 'toneturn_teacher_set_student': {
      const st = (d.students ??= {});
      const cur = st[String(a.p_student)] ?? {};
      st[String(a.p_student)] = { ...cur, ...(a.p_clear_dow ? { lesson_dow: null } : a.p_dow != null ? { lesson_dow: a.p_dow } : {}), ...(a.p_note != null ? { private_note: a.p_note || null } : {}), ...(a.p_status ? { status: a.p_status } : {}) };
      save(d);
      return null;
    }
    // owner 2026-12-07: the teacher's converted score (migration 20270112000000); this device is teacher and student
    case 'toneturn_teacher_score_put': {
      const sid = `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0').slice(-12)}`;
      const sc = a.p_score as { bars?: unknown[] };
      if (!Array.isArray(sc?.bars) || !sc.bars.length) throw new Error('not a score');
      d.scores = { ...(d.scores ?? {}), [sid]: { id: sid, title: a.p_title, instrument: a.p_instrument, bars: sc.bars.length, score: a.p_score } };
      save(d);
      return sid;
    }
    case 'toneturn_teacher_score_get':
      return d.scores?.[String(a.p_id)] ?? null;
    case 'toneturn_class_new_code':
      return 'NEW' + Math.random().toString(36).slice(2, 5).toUpperCase();
    case 'toneturn_class_comment': {
      const s = d.submissions.find((x) => x.id === a.p_submission);
      if (!s) throw new Error('not your student');
      s.comment = a.p_comment || null;
      s.mark = a.p_mark ?? null;
      save(d);
      return null;
    }
    // SPEC-PATH-TODAY-PRACTICE §5.2: an assignment's options (channel, minutes a day, spread / all today)
    case 'toneturn_assignment_set_opts': {
      if (!d.assignments.some((x) => x.id === a.p_assignment)) throw new Error('not your assignment');
      d.opts = { ...(d.opts ?? {}), [String(a.p_assignment)]: { assignment_id: a.p_assignment, channel: a.p_channel, minutes: a.p_minutes, if_short: a.p_if_short } };
      save(d);
      return null;
    }
    case 'toneturn_assignment_opts_for':
      return ((a.p_ids as string[]) ?? []).map((k) => d.opts?.[k]).filter(Boolean);
    case 'toneturn_class_detail':
      return {
        assignments: [...d.assignments].reverse().map((x) => ({ ...x, submissions: d.submissions.filter((s) => s.assignment_id === x.id).reverse() })),
        minutes: { me: d.submissions.reduce((m, s) => m + Number(s.minutes ?? 0), 0) },
        students: MOCK_STUDENTS.map(([user_id, name]) => ({ user_id, name, lesson_dow: null, status: 'active', private_note: null, young: false, ...(d.students?.[user_id] ?? {}) })),
      };
    // BUILD-PLAN phase 6: the class page itself (the teacher charts read the snapshot mock, snapshotsMock.ts)
    case 'toneturn_my_classes':
      return {
        teaching: [
          {
            id: MOCK_CLASS,
            code: 'DEMO42',
            name: 'Demo',
            kind: 'group',
            code_expires_at: null,
            assignments: [],
            week_tz: 'UTC',
            week_start: 0,
            students: MOCK_STUDENTS.map(([user_id, name], i) => mockRow(user_id, name, i, d.students?.[user_id])),
          },
        ],
        member_of: [{ id: MOCK_CLASS, name: 'Demo', kind: 'group', teacher: 'Teacher', assignments: [] }],
      };
    case 'toneturn_teacher_student':
      return mockStudent(String(a.p_student), d.students?.[String(a.p_student)]);
    case 'toneturn_class_set_week':
      return null;
    case 'toneturn_rep_mark_put': {
      const m: Row = { id: id(), student: a.p_student, piece: a.p_piece, kind: a.p_kind, tier: a.p_tier ?? null, style: a.p_style ?? null, reason: a.p_reason, by_name: a.p_by || 'Teacher', created_at: new Date().toISOString(), undone_at: null };
      save({ ...d, marks: [...(d.marks ?? []), m] });
      return m.id;
    }
    case 'toneturn_rep_mark_undo':
      save({ ...d, marks: (d.marks ?? []).map((m) => (m.id === a.p_id && !m.undone_at ? { ...m, undone_at: new Date().toISOString() } : m)) });
      return null;
    case 'toneturn_rep_marks_for':
      // this device is the teacher and the student 'me': no id = my own marks
      return (d.marks ?? []).filter((m) => m.student === (a.p_student ?? 'me'));
    case 'toneturn_my_assignments':
      return d.assignments.filter((x) => !x.archived_at && (!x.student_id || x.student_id === 'me')).map((x) => ({ ...x, personal: !!x.student_id, submissions: d.submissions.filter((s) => s.assignment_id === x.id).reverse() }));
    default:
      throw new Error(`mock: ${fn} not offered`);
  }
}
