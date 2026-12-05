// SPEC-TEACHER-VIEW v32.5 §7 phase 1 tests: status words, attention order, the teacher-zone lesson day, window labels,
// the 45-minute session rule, Z2's day cap, the teacher_student keys, route restore, the profile line without zeros,
// and the one-screen budgets of Z1 / Z2 (a line-budget model of 390 × 844 at text size 1.3; engine/teacherView.ts).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  attentionOrder,
  contentLines,
  courseChips,
  daySheet,
  dowInZone,
  groupSessions,
  heatmap,
  noPracticeText,
  ONE_SCREEN,
  overviewWindow,
  profileLine,
  rhythmLine,
  rowLine,
  statusOf,
  statusText,
  stripCells,
  TEACHER_STUDENT_KEYS,
  teacherStudentFromRaw,
  tvHash,
  tvBase,
  tvRouteOf,
  tvRowFromRaw,
  TV_TEXT,
  weekLabel,
  windowLabel,
  z1Layout,
  z1Lines,
  z1Sentence,
  z2Lines,
  type TvRow,
} from '../src/engine/teacherView';
import { catalog } from '../src/engine/drills/generate';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const TODAY = '2026-12-06'; // a Sunday

const row = (o: Partial<TvRow> = {}): TvRow => ({
  userId: o.userId ?? 'u',
  name: o.name ?? 'Noa',
  readable: true,
  status: 'active',
  lessonDow: null,
  joinedAt: '2026-10-01',
  floorDay: '2026-10-01',
  practice: [{ d: '2026-12-05', p: 1, m: 20 }],
  days14: 1,
  minutes7: 20,
  selfMinutes7: 0,
  lastPracticeDay: '2026-12-05',
  lastPracticePart: 'evening',
  waiting: 0,
  dueSoon: 0,
  synced24h: true,
  stuckItem: null,
  closed7: 0,
  closed28: 0,
  weekXp: null,
  streak: null,
  league: null,
  courseLevels: null,
  ...o,
});

describe('tv-status-words', () => {
  it('the first matching rule wins, in the spec order', () => {
    expect(statusOf(row({ status: 'paused', waiting: 3, lastPracticeDay: null }), TODAY).id).toBe('paused');
    expect(statusOf(row({ joinedAt: '2026-12-02', lastPracticeDay: null, floorDay: '2026-12-02' }), TODAY).id).toBe('new');
    expect(statusOf(row({ lastPracticeDay: '2026-12-02' }), TODAY)).toEqual({ id: 'noPractice', n: 4 });
    expect(statusOf(row({ lastPracticeDay: '2026-12-03' }), TODAY).id).not.toBe('noPractice'); // 3 days: not yet
    expect(statusOf(row({ stuckItem: 'scales-maj:rh:2' }), TODAY)).toEqual({ id: 'stuck', item: 'scales-maj:rh:2' });
    expect(statusOf(row({ stuckItem: 'scales-maj:rh:2', closed7: 1 }), TODAY).id).toBe('climbing'); // one climbing: not stuck
    expect(statusOf(row({ closed7: 2 }), TODAY).id).toBe('climbing');
    expect(statusOf(row(), TODAY).id).toBe('practising');
  });
  it('never practised since the floor counts the floor day too; 4-week window reads closed_28', () => {
    expect(statusOf(row({ lastPracticeDay: null, floorDay: '2026-11-20', joinedAt: '2026-11-20' }), TODAY)).toEqual({ id: 'noPractice', n: 17 });
    expect(statusOf(row({ closed28: 1 }), TODAY, overviewWindow(TODAY, null, '4w')).id).toBe('climbing');
    expect(statusOf(row({ closed28: 1 }), TODAY, overviewWindow(TODAY, null, 'lesson')).id).toBe('practising');
  });
  it('words in both languages, the item named, the number set', () => {
    expect(statusText({ id: 'noPractice', n: 5 }, 'en')).toBe('No practice for 5 days');
    expect(statusText({ id: 'noPractice', n: 5 }, 'he')).toBe('5 ימים בלי אימון');
    expect(statusText({ id: 'stuck', item: 'x' }, 'he', () => 'סולמות')).toBe('עצירה ב־סולמות');
    expect(statusText({ id: 'new' }, 'he')).toBe('הצטרפות חדשה');
  });
  it('XP, streak and league never change a status or the order (tv-xp-profile-line-only)', () => {
    const a = row({ name: 'A', lastPracticeDay: '2026-12-01' });
    const b = row({ name: 'B' });
    const loud = (r: TvRow) => ({ ...r, weekXp: 9999, streak: 400, league: 7 });
    expect(statusOf(loud(a), TODAY)).toEqual(statusOf(a, TODAY));
    expect(attentionOrder([loud(b), loud(a)], TODAY, 0).map((r) => r.name)).toEqual(attentionOrder([b, a], TODAY, 0).map((r) => r.name));
  });
});

describe('tv-attention-order', () => {
  it('submission, due (synced), no practice, stuck, the rest (today\'s lessons first), paused last', () => {
    const rows = [
      row({ name: 'Rest-far', lessonDow: 5 }),
      row({ name: 'Paused', status: 'paused', waiting: 2 }),
      row({ name: 'Stuck', stuckItem: 'i' }),
      row({ name: 'NoPractice', lastPracticeDay: '2026-11-30' }),
      row({ name: 'Due', dueSoon: 1 }),
      row({ name: 'DueNotSeen', dueSoon: 1, synced24h: false }),
      row({ name: 'Rest-today', lessonDow: 0 }),
      row({ name: 'Waiting', waiting: 1 }),
      row({ name: 'Rest-none' }),
    ];
    expect(attentionOrder(rows, TODAY, 0).map((r) => r.name)).toEqual(['Waiting', 'Due', 'NoPractice', 'Stuck', 'Rest-today', 'Rest-far', 'DueNotSeen', 'Rest-none', 'Paused']);
  });
  it('a student who has not practised or is stuck always comes above one simply practising', () => {
    const order = attentionOrder([row({ name: 'P', lessonDow: 0 }), row({ name: 'S', stuckItem: 'i' }), row({ name: 'N', lastPracticeDay: null, floorDay: '2026-11-01' })], TODAY, 0);
    expect(order.map((r) => r.name)).toEqual(['N', 'S', 'P']);
  });
});

describe('tv-lesson-dow-teacher-zone', () => {
  it('"today\'s lessons" use the teacher\'s weekday, not UTC or the student\'s', () => {
    const t = new Date('2026-12-05T23:30:00Z'); // Saturday in UTC and Los Angeles, Sunday 01:30 in Jerusalem
    expect(dowInZone(t, 'Asia/Jerusalem')).toBe(0);
    expect(dowInZone(t, 'UTC')).toBe(6);
    expect(dowInZone(t, 'America/Los_Angeles')).toBe(6);
    const rows = [row({ name: 'Sat', lessonDow: 6 }), row({ name: 'Sun', lessonDow: 0 })];
    expect(attentionOrder(rows, TODAY, dowInZone(t, 'Asia/Jerusalem'))[0].name).toBe('Sun');
    expect(attentionOrder(rows, TODAY, dowInZone(t, 'UTC'))[0].name).toBe('Sat');
  });
  it('the window starts on the previous lesson date (the lesson day itself reads the week before)', () => {
    expect(overviewWindow(TODAY, 2)).toEqual({ from: '2026-12-01', to: TODAY, kind: 'sinceLesson' }); // Tue
    expect(overviewWindow(TODAY, 0).from).toBe('2026-11-29'); // lesson today: the previous Sunday
    expect(overviewWindow(TODAY, null)).toEqual({ from: '2026-11-30', to: TODAY, kind: 'last7' });
    expect(overviewWindow(TODAY, 3, '4w').from).toBe('2026-11-09');
  });
  it('the client writes the class week (R6) and the server validates it', () => {
    expect(src('src/ui/TeacherView.tsx')).toMatch(/setClassWeek\(c\.id, tz, weekStart\)/);
    expect(src('src/cloud/classes.ts')).toMatch(/toneturn_class_set_week/);
  });
});

describe('tv-window-labels', () => {
  it('every window is labelled with its dates', () => {
    expect(windowLabel({ from: '2026-11-24' }, 'en')).toBe('since Tue 24.11');
    expect(windowLabel({ from: '2026-11-24' }, 'he')).toBe('מאז שלישי 24.11');
    expect(weekLabel('2026-11-22', 'en')).toBe('week of Sun 22.11');
    expect(weekLabel('2026-11-22', 'he')).toBe('שבוע 22.11');
  });
  it('the row line counts only the window, drops zero clauses, and says since when when empty', () => {
    const r = row({ practice: [{ d: '2026-12-05', p: 1, m: 20 }, { d: '2026-12-01', p: 1 }, { d: '2026-11-20', p: 1, m: 30 }] });
    expect(rowLine(r, overviewWindow(TODAY, null), 'en')).toBe('2 practice days · 20 measured min');
    expect(rowLine(row({ practice: [{ d: '2026-12-05', p: 1 }] }), overviewWindow(TODAY, null), 'en')).toBe('1 practice day · time not measured');
    expect(rowLine(row({ practice: [], lastPracticeDay: '2026-11-24' }), overviewWindow(TODAY, null), 'en')).toBe('No practice since Tue 24.11');
    expect(rowLine(row({ practice: [], lastPracticeDay: null }), overviewWindow(TODAY, null), 'he')).toBe('אין אימון מאז ההצטרפות');
    expect(noPracticeText('2026-09-01', '2026-10-01', 'en')).toBe('No practice since joining'); // before the floor
  });
  it('the 14-day strip: no cell before the floor, "–" for no data', () => {
    const cells = stripCells(row({ floorDay: '2026-12-01', practice: [{ d: '2026-12-03', p: 1 }] }), TODAY);
    expect(cells).toHaveLength(14);
    expect(cells.filter((c) => c.state === 'before').map((c) => c.day)).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30']);
    expect(cells.find((c) => c.day === '2026-12-03')?.state).toBe('data');
    expect(cells.find((c) => c.day === '2026-12-04')?.state).toBe('none');
  });
});

describe('tv-sessions-gap45', () => {
  const at = (hm: string) => Date.parse(`2026-12-05T${hm}:00Z`);
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const part = () => 'evening' as const;
  it('a row starting ≤ 45 min after the previous ended joins; 46 min starts a new session', () => {
    const s = groupSessions(
      [
        { completedAt: at('17:10'), durationMs: 600_000, kind: 'technique', lessonId: 'technique', clean: 4 },
        { completedAt: at('18:00'), durationMs: 300_000, kind: 'technique', lessonId: 'licks', clean: 2 }, // starts 17:55 = 45 min
        { completedAt: at('18:51'), durationMs: null, kind: 'technique', lessonId: 'technique', clean: 1 }, // starts 18:51 = 51 min
      ],
      day,
      part,
    );
    expect(s).toHaveLength(2);
    expect(s[0]).toMatchObject({ minutes: 15, clean: 6, lessons: ['technique', 'licks'], unknown: false });
    expect(s[1]).toMatchObject({ minutes: 0, unknown: true, clean: 1 });
  });
  it('kinds never mix; test, games, reward and self rows form no session; < 5 s is unknown', () => {
    const s = groupSessions(
      [
        { completedAt: at('17:10'), durationMs: 600_000, kind: 'technique', lessonId: 'a', clean: 1 },
        { completedAt: at('17:12'), durationMs: 60_000, kind: 'ear', lessonId: 'b', clean: 1 },
        { completedAt: at('17:13'), durationMs: 60_000, kind: 'test', lessonId: 'technique-test', clean: 1 },
        { completedAt: at('17:14'), durationMs: null, kind: 'games', lessonId: 'game-x', clean: 1 },
        { completedAt: at('17:15'), durationMs: 60_000, kind: 'reward', lessonId: 'momentum-bonus', clean: 0 },
        { completedAt: at('17:16'), durationMs: 600_000, kind: 'self', lessonId: 'log:piece', clean: 0 },
        { completedAt: at('17:30'), durationMs: 3000, kind: 'ear', lessonId: 'c', clean: 1 },
      ],
      day,
      part,
    );
    expect(s.map((x) => x.kind).sort()).toEqual(['ear', 'technique']);
    expect(s.find((x) => x.kind === 'ear')).toMatchObject({ minutes: 1, unknown: true, lessons: ['b', 'c'] });
  });
  it('the server applies the same 45-minute rule and kind exclusions', () => {
    const sql = src('supabase/migrations/20270110010000_toneturn_teacher_view_1.sql');
    expect(sql).toMatch(/interval '45 minutes'/);
    expect(sql).toMatch(/not in \('test', 'games', 'reward', 'self'\)/);
  });
});

describe('tv-z2-day-cap', () => {
  const ts = teacherStudentFromRaw({
    enrolment: { name: 'Noa', floor_day: '2026-10-01' },
    profile: {},
    levels: {},
    days: [{ day: '2026-12-05', practised: true, minutes: 75, self_minutes: 20, unknown_rows: 0, kinds: { technique: 50, games: 25 } }],
    sessions: Array.from({ length: 6 }, (_, i) => ({ day: '2026-12-05', part: 'evening', kind: 'technique', minutes: 50 / 6, unknown: false, clean: i, lessons: ['technique'] })),
    tests: [{ day: '2026-12-05', course: 'keys', complete: true }],
    snapshots: [],
    submissions: [],
    starts: [],
  });
  it('at most 4 sessions, then "+n more"; level tests, other measured practice and self-reported apart', () => {
    const d = daySheet(ts, '2026-12-05');
    expect(d.sessions).toHaveLength(4);
    expect(d.more).toBe(2);
    expect(d.tests).toEqual([{ day: '2026-12-05', course: 'keys', complete: true }]);
    expect(d.other).toBe(25); // games minutes have no result session
    expect(d.self).toBe(20);
  });
  it('the heatmap: 12 × 7, before / none / data, the lesson day ringed', () => {
    const h = heatmap(ts.days, TODAY, '2026-12-01', 2, 0);
    expect(h).toHaveLength(12);
    expect(h.every((w) => w.length === 7)).toBe(true);
    const flat = h.flat();
    expect(flat.find((c) => c.day === '2026-12-05')?.state).toBe('data');
    expect(flat.find((c) => c.day === '2026-12-04')?.state).toBe('none');
    expect(flat.find((c) => c.day === '2026-11-30')?.state).toBe('before');
    expect(flat.filter((c) => c.lesson).every((c) => new Date(c.day + 'T00:00:00Z').getUTCDay() === 2)).toBe(true);
    expect(flat[flat.length - 1].day >= TODAY).toBe(true);
  });
  it('the rhythm line: gap only when ≥ 1, the no-practice fallbacks', () => {
    const days = ['2026-12-05', '2026-12-04', '2026-12-01'].map((day) => ({ day, practised: true, minutes: 10 }));
    expect(rhythmLine(days, TODAY, '2026-10-01', null, 'en')).toBe('Practised on 3 of the last 14 days · longest gap 2 days');
    expect(rhythmLine(days.slice(0, 2), TODAY, '2026-10-01', null, 'en')).toBe('Practised on 2 of the last 14 days');
    expect(rhythmLine([], TODAY, '2026-12-01', null, 'he')).toBe('אין אימון מאז ההצטרפות');
    expect(rhythmLine([], TODAY, '2026-10-01', null, 'en', '2026-11-24')).toBe('No practice since Tue 24.11');
  });
});

describe('tv-teacher-rpc-keys', () => {
  const sql = src('supabase/migrations/20270110010000_toneturn_teacher_view_1.sql');
  it('the client expects exactly the keys the function returns', () => {
    const top = [...sql.matchAll(/^ {4}'([a-z_]+)', /gm)].map((m) => m[1]).sort();
    expect(top).toEqual([...TEACHER_STUDENT_KEYS].sort());
    expect(src('tests/sql/teacherView0.sql')).toContain(`array[${[...TEACHER_STUDENT_KEYS].sort().map((k) => `'${k}'`).join(', ')}]`);
  });
  it('never returned: the private note, raw answers, missed, row-level counts, clock times', () => {
    const body = sql.slice(sql.indexOf('return jsonb_build_object('));
    expect(body).not.toMatch(/private_note|'items'|'missed'|'first_try'|'total'|'completed_at'/);
    expect(sql).toMatch(/if not public\.toneturn_teacher_can_read2\(me, p_student\) then raise exception/);
  });
  it('a reply missing a key fails loudly (no silent zeros)', () => {
    expect(() => teacherStudentFromRaw({ enrolment: {}, profile: {} })).toThrow(/missing/);
  });
});

describe('tv-route-restore', () => {
  it('every route round-trips through the address, in Community and in the Classes screen', () => {
    for (const base of ['friends/class', 'classes'])
      for (const r of [{ v: 'today' }, { v: 'review' }, { v: 'student', id: '00000000-0000-4000-8000-0000000007b1' }, { v: 'settings', id: 'c1' }] as const)
        expect(tvRouteOf(tvHash(base, r))).toEqual(r);
    expect(tvBase('#/friends')).toBe('friends/class');
    expect(tvBase('#/friends/class/review')).toBe('friends/class');
    expect(tvBase('#/classes')).toBe('classes');
  });
  it('a bare or broken address opens the overview', () => {
    expect(tvRouteOf('#/friends')).toEqual({ v: 'today' });
    expect(tvRouteOf('#/classes/student')).toEqual({ v: 'today' });
    expect(tvRouteOf('#/classes/student/../../x')).toEqual({ v: 'today' });
  });
  it('the app keeps the screen on a teacher address after a reload (route + Class tab)', () => {
    const app = src('src/ui/App.tsx');
    expect(app).toMatch(/replace\(\/\^friends\\\/class\\\/\.\*\$\/, 'friends'\)/);
    expect(app).toMatch(/replace\(\/\^classes\\\/\.\*\$\/, 'classes'\)/);
    expect(src('src/ui/Friends.tsx')).toMatch(/friends\\\/class\(\\\/\|\$\)\/\.test\(location\.hash\)\) return 'class'/);
  });
});

describe('tv-profile-line-no-zero', () => {
  const tiers = ['Root', 'Third', 'Fifth', 'Seventh', 'Ninth', '♯11', '13'];
  it('drops each clause at 0 and hides the line when all are 0 or missing', () => {
    expect(profileLine({ weekXp: 240, league: 4, streak: 12 }, 'en', tiers)).toBe('This week 240 XP · Seventh league · 12-day streak');
    expect(profileLine({ weekXp: 0, league: null, streak: 12 }, 'en', tiers)).toBe('12-day streak');
    expect(profileLine({ weekXp: 0, league: 0, streak: 0 }, 'en', tiers)).toBeNull();
    expect(profileLine({ weekXp: null, league: null, streak: null }, 'he', tiers)).toBeNull();
    expect(profileLine({ weekXp: 80, league: null, streak: 0 }, 'he', tiers)).toBe('השבוע 80 XP');
  });
  it('no zero in the Z1 sentence: zero clauses dropped, "open" instead of "0 of 4 passed"', () => {
    expect(z1Sentence({ days: 5, minutes: 62, unknown: false, self: 0, passed: 3, total: 4, lastDay: null, floorDay: null }, 'en')).toBe('5 practice days · 62 measured min · 3 of 4 assignments passed');
    expect(z1Sentence({ days: 0, minutes: 0, unknown: false, self: 0, passed: 0, total: 4, lastDay: '2026-11-24', floorDay: '2026-10-01' }, 'en')).toBe('No practice since Tue 24.11 · 4 assignments open');
    expect(z1Sentence({ days: 5, minutes: 0, unknown: true, self: 0, passed: 0, total: 0, lastDay: null, floorDay: null }, 'en')).toBe('5 practice days · time not measured');
    const all = [z1Sentence({ days: 0, minutes: 0, unknown: false, self: 0, passed: 0, total: 0, lastDay: null, floorDay: null }, 'he'), profileLine({ weekXp: 0, league: 0, streak: 0 }, 'he', tiers) ?? ''];
    for (const s of all) expect(s).not.toMatch(/(^|\s)0(\s|$)/);
  });
  it('the old Student data table (Ear rating, lessons count, exact times) is gone', () => {
    const c = src('src/ui/Classes.tsx');
    expect(c).not.toMatch(/t\.lessonsDoneShort|lastActive\)\.toLocaleDateString|<ClassHeatmap/);
  });
  it('course chips: v2 only — a retired mark or a bad area hides the chip', () => {
    expect(courseChips({ keys: { l: 2, a: { technique: { l: 2 } } }, ear: { a: { melody: { l: 0 } } }, guitar: 'mf', bass: { l: 9 }, drums: { a: { grooves: 3 } }, voice: {} }, 'en').map((x) => x.text)).toEqual(['Ear · First steps', 'Piano · Level 2']);
  });
  it('rows parse nulls as nulls, never as 0', () => {
    const r = tvRowFromRaw({ user_id: 'x', name: 'X', week_xp: null, streak: null, league: null, last_practice_day: null, practice_28: [] });
    expect([r.weekXp, r.streak, r.league, r.lastPracticeDay]).toEqual([null, null, null, null]);
  });
});

// The longest names in the catalogue (Hebrew), for the one-screen budgets.
const longestHe = Math.max(...catalog().map((f) => f.title.he.length));

describe('tv-one-screen-390-z1', () => {
  it('Week fits 390 × 844 at text size 1.3 with the longest catalogue names', () => {
    expect(ONE_SCREEN).toMatchObject({ width: 390, height: 844, scale: 1.3 });
    const sentence = z1Sentence({ days: 14, minutes: 1234, unknown: false, self: 120, passed: 12, total: 14, lastDay: null, floorDay: null }, 'he');
    const blocks = z1Layout({ sentence, assignments: 9, moved: 'x'.repeat(longestHe + 40), balance: 'y'.repeat(60), lastLesson: 'z'.repeat(200) });
    expect(z1Lines(blocks)).toBeLessThanOrEqual(contentLines());
    expect(blocks.find((b) => b.id === 'sentence')!.lines).toBeLessThanOrEqual(2);
    expect(blocks.find((b) => b.id === 'assignments')!.lines).toBe(5); // 2 rows + "+n more"
  });
  it('overflow drops Balance first, then Last lesson', () => {
    const p = { sentence: 'x'.repeat(100), assignments: 5, moved: 'm', balance: 'b', lastLesson: 'l' };
    const full = z1Lines(z1Layout(p, 99));
    expect(z1Layout(p, full - 0.5).map((b) => b.id)).toEqual(['sentence', 'assignments', 'moved', 'lastLesson', 'action']);
    expect(z1Layout(p, full - 2).map((b) => b.id)).toEqual(['sentence', 'assignments', 'moved', 'action']);
  });
  it('one-line blocks ellipsize and the sentence clamps to 2 lines (CSS)', () => {
    const css = src('src/teacher.css');
    expect(css).toMatch(/\.tv-sentence \{[^}]*-webkit-line-clamp: 2/);
    expect(css).toMatch(/\.tv-one \{[^}]*text-overflow: ellipsis/);
    expect(css).toMatch(/\.tv-ell \{[^}]*text-overflow: ellipsis/);
    expect(css).toMatch(/\.tv-head2 \{[^}]*max-height: 3\.6em/); // levels wrap to 2 lines at most
  });
});

describe('tv-one-screen-390-z2', () => {
  it('Calendar fits: 12 week columns in the 358 px column, legend and rhythm within the budget', () => {
    expect(12 * 22 + 11 * 3).toBeLessThanOrEqual(ONE_SCREEN.width - 32);
    const rhythm = `${TV_TEXT.rhythm.he} · ${TV_TEXT.gap.he} · ${TV_TEXT.beforeLesson.he}`.replace(/\{\w+\}/g, '14');
    const legend = [TV_TEXT.legendDay.he, TV_TEXT.legendNone.he, TV_TEXT.legendBefore.he, TV_TEXT.legendLesson.he].join('   ').length;
    expect(z2Lines(rhythm, legend)).toBeLessThanOrEqual(contentLines());
  });
  it('the day sheet scrolls in its own frame (never lengthens the page)', () => {
    const css = src('src/teacher.css');
    expect(css).toMatch(/\.tv-sheet \{[^}]*position: fixed/);
    expect(css).toMatch(/\.tv-sheet-body \{[^}]*overflow-y: auto/);
  });
});
