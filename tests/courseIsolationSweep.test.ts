// Principle sweep (owner 2026-12-05): course separation is complete — each course's screens show only that course's
// content. For every course × every resumable / counted kind, storage is seeded with entries from every OTHER course and
// the selectors Today and the Practice hub use must return nothing foreign, and the course's own entry when present.
import { beforeEach, describe, expect, it } from 'vitest';
import { COURSE_IDS, courseOfPlayed, type CourseId } from '../src/engine/courses';
import { dailyQuests, eventCourse, questInputsFor, type QuestSource } from '../src/engine/quests';
import { drillEvents } from '../src/engine/drills/events';
import { families, levelDrills } from '../src/engine/drills/plan';
import type { DrillSettings, TakeMetrics } from '../src/engine/drills/types';
type Instrument = NonNullable<DrillSettings['instrument']>;
import { lickDrill, type Lick } from '../src/engine/licks';
import type { LickInstrument } from '../src/engine/licks';
import type { RatingEvent } from '../src/engine/rating';
import { courseOfEntry, latestAnything, latestSession, saveSession, saveSlot, setResumeCourse } from '../src/storage/resume';
import { lastPlace, rememberPlace } from '../src/ui/continuePlace';
import { courseHasLicks } from '../src/ui/courseRows';
import { asideOf } from '../src/ui/Asides';
import { pickTodayPhrase } from '../src/ui/encore/FeaturedToday';
import { encoreInstOf } from '../src/ui/encore/EncoreToday';
import type { SharedPhrase } from '../src/cloud/challenges';
import type { SessionState } from '../src/engine/session';
import { assignsOfCourse, courseOfAssign, teacherWorkOfCourse } from '../src/engine/assignCourse';
import { encodePhraseRef, type PhraseAssignment } from '../src/engine/encore/assign';
import { weekStripOf } from '../src/engine/weekStrip';
import { weekRangeOf } from '../src/engine/datedLog';
import { doseQuota, type CoverLog } from '../src/engine/dailyAllocation';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};

const RESUME = 'toneturn.resume.v2';
const SLOTS = 'toneturn.slots.v1';
const now = new Date();
const iso = (msAgo = 0) => new Date(now.getTime() - msAgo).toISOString();
const pad = (n: number) => String(n).padStart(2, '0');
const DAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** A saved session the store accepts (one question, one record). */
const session = (key: string, course?: string, msAgo = 0) => ({
  key,
  title: key,
  lesson: { id: 'x', questions: [{ id: 'q1' }] },
  records: [{ outcome: 'right', attempts: [1] }],
  index: 1,
  xp: 0,
  savedAt: iso(msAgo),
  ...(course ? { course } : {}),
});
const slot = (key: string, course?: string, data: unknown = {}, msAgo = 0) => ({ key, title: key, route: 'home', done: 1, total: 2, data, savedAt: iso(msAgo), ...(course ? { course } : {}) });

/** Every session kind, for one course: legacy keys that name the course, and stamped keys that do not. */
const sessionsOf = (c: CourseId, msAgo = 0) => [
  session(`taste:${c}`, undefined, msAgo),
  session(`real:${c}`, undefined, msAgo + 1),
  session(`pathstep:${c}/check:u3`, undefined, msAgo + 2),
  session('pathstep:topic:intervals:2:step', c, msAgo + 3),
  session(`topic:${c}-own:2`, c, msAgo + 4),
];
/** Every slot kind, for one course (the game / vocal / daily slots carry the stamp; workouts name the course). */
const slotsOf = (c: CourseId, msAgo = 0) => [
  slot(`workout:${DAY}:${c}`, undefined, {}, msAgo),
  slot(`game:euclid-${c}`, c, {}, msAgo + 1),
  slot(`vocal:3-${c}`, c, {}, msAgo + 2),
  slot(`daily:${DAY}:${c}`, c, {}, msAgo + 3),
];
const others = (c: CourseId) => COURSE_IDS.filter((x) => x !== c);

beforeEach(() => {
  mem.clear();
  setResumeCourse(null);
});

describe('course separation — saved sessions and screens (Today "continue" card, boot resume)', () => {
  for (const course of COURSE_IDS) {
    it(`${course}: nothing from another course; its own entry when present`, () => {
      // other courses' entries are the NEWEST, so a missing filter would pick one of them
      mem.set(RESUME, JSON.stringify(others(course).flatMap((c) => sessionsOf(c))));
      mem.set(SLOTS, JSON.stringify(others(course).flatMap((c) => slotsOf(c))));
      expect(latestAnything(['placement'], course)).toBeNull();
      expect(latestSession([], course)).toBeNull();
      // legacy entries whose course cannot be read are shown in no course
      mem.set(RESUME, JSON.stringify([session('topic:intervals:2'), session('path:degrees-1'), session('placement')]));
      mem.set(SLOTS, JSON.stringify([slot('game:euclid'), slot('vocal:3'), slot(`workout:${DAY}`)]));
      expect(latestAnything([], course)).toBeNull();
      expect(latestSession([], course)).toBeNull();
      // an old Find my level save holding its skills: the course whose own test measures them (Ear)
      mem.set(RESUME, JSON.stringify([{ ...session('placement'), lesson: { id: 'p', questions: [{ id: 'q1' }], placementSkills: ['intervals', 'rhythm'] } }]));
      mem.set(SLOTS, '[]');
      expect(latestSession([], course)?.key ?? null).toBe(course === 'ear' ? 'placement' : null);
      // each own kind is found among foreign newer ones
      for (const own of sessionsOf(course, 60_000)) {
        mem.set(RESUME, JSON.stringify([...others(course).flatMap((c) => sessionsOf(c)), own]));
        mem.set(SLOTS, JSON.stringify(others(course).flatMap((c) => slotsOf(c))));
        expect(latestAnything(['placement'], course)?.v.key).toBe(own.key);
        expect(latestSession([], course)?.key).toBe(own.key);
      }
      for (const own of slotsOf(course, 60_000)) {
        mem.set(RESUME, JSON.stringify(others(course).flatMap((c) => sessionsOf(c))));
        mem.set(SLOTS, JSON.stringify([...others(course).flatMap((c) => slotsOf(c)), own]));
        expect(latestAnything(['placement'], course)?.v.key).toBe(own.key);
      }
      // an old day-only workout slot counts for the course its run names
      mem.set(RESUME, '[]');
      mem.set(SLOTS, JSON.stringify([slot(`workout:${DAY}`, undefined, { course: others(course)[0] }), slot(`workout:${DAY}x`, undefined, { course })]));
      expect(latestAnything([], course)?.v.key).toBe(`workout:${DAY}x`);
    });

    it(`${course}: a save made in another course is stamped there and never offered here`, () => {
      const st = { lesson: { id: 'x', questions: [{ id: 'q1' }] }, records: [{ outcome: 'right', attempts: [1] }], index: 1, xp: 0 } as unknown as SessionState;
      for (const c of others(course)) {
        setResumeCourse(c);
        saveSession(`topic:shared:${c}`, 't', st);
        saveSlot(`game:shared-${c}`, { title: 't', route: 'game', done: 0, total: 0, data: {} });
      }
      // what the key names wins over the course in play (a taste of another course saved while this one is active)
      setResumeCourse(course);
      saveSession(`taste:${others(course)[0]}`, 't', st);
      expect(courseOfEntry(JSON.parse(mem.get(RESUME)!)[0])).toBe(others(course)[0]);
      expect(latestAnything([], course)).toBeNull();
      saveSlot(`game:mine-${course}`, { title: 't', route: 'game', done: 0, total: 0, data: {} });
      expect(latestAnything([], course)?.v.key).toBe(`game:mine-${course}`);
    });
  }
});

describe('course separation — "continue where I stopped" (Today strip, Practice hub)', () => {
  for (const course of COURSE_IDS) {
    it(`${course}: only its own last place`, () => {
      mem.set('toneturn.lastPlace.v1', JSON.stringify({ place: 'licks', hash: '#/licks', title: 'Licks', at: iso() }));
      for (const c of others(course)) rememberPlace({ place: 'improv', hash: `#/improv?${c}`, title: c, course: c });
      expect(lastPlace(course)).toBeNull();
      rememberPlace({ place: 'licks', hash: '#/licks', title: 'mine', course });
      for (const c of others(course)) rememberPlace({ place: 'improv', hash: `#/improv?${c}`, title: c, course: c });
      expect(lastPlace(course)?.title).toBe('mine');
    });
  }
});

describe("course separation — Today's quests count only the course's own activity", () => {
  // REAL events, from the producers themselves: a technique take (drills/events.ts drillEvents, tags such as
  // instrument/drum-tech) per instrument course, a lick take (a lick drill through drillEvents, as Drills › Vocabulary books it) per lick course, a lesson's answers
  // (`<session>:<question>`) through today's result
  const INST: Partial<Record<CourseId, Instrument>> = { keys: 'piano', guitar: 'guitar', bass: 'bass', drums: 'drums' };
  const LICK: Partial<Record<CourseId, LickInstrument>> = { keys: 'piano', guitar: 'guitar', bass: 'bass', voice: 'voice' };
  const lick = { id: 'lk', v: 3, ctx: 'free', level: 3, name: { en: 'l', he: 'l' }, chords: [[2, 'm7', 4]], notes: [[0, 0, 1], [2, 1, 1], [4, 2, 1]], meter: 4, swing: 0.5, homeKey: 0 } as unknown as Lick;
  const take = { verdict: 'clean', accuracy: 1, nps: 4, cvR: 0.02, cvL: null } as unknown as TakeMetrics;
  const realEvents = (c: CourseId, at: string): RatingEvent[] => [
    { id: `s-${c}:q1`, skill: 'rhythm', difficulty: 900, correct: true, at },
    { id: `s-${c}:p:intervals:3`, skill: 'intervals', difficulty: 900, correct: true, at },
    ...(INST[c] ? drillEvents(levelDrills(families(INST[c]).find((f) => f.levels.length)!.levels[0], 'fifths-up')[0], take, at, `drill-${c}-${now.getTime()}`, 0) : []),
    ...(LICK[c] ? drillEvents(lickDrill(lick, 0, LICK[c]!), take, at, `lk-${c}`, 0) : []),
  ];
  const src = (cs: CourseId[], day = DAY, at = iso()): QuestSource => ({
    history: cs.map((c) => ({ lessonId: c === 'voice' ? 'vocal-3' : 'topic', sessionId: `s-${c}`, completedAt: at, xp: 10, course: c })),
    ratingEvents: cs.flatMap((c) => realEvents(c, at)),
    tierRuns: cs.map((c) => ({ game: 'rush-chord', tier: 'mp', pass: true, cleared: true, at, course: c })),
    resultDays: { [day]: { c: Object.fromEntries(cs.map((c) => [c, 600_000])) } },
  });
  it('the real technique and lick tags are the ones the attribution reads', () => {
    for (const c of Object.keys(INST) as CourseId[]) {
      const e = realEvents(c, iso()).find((x) => x.id.startsWith('g:drill:'))!;
      expect(eventCourse(e, new Map()), `${c}: ${e.tags?.map((t) => t.sub).join(',')}`).toBe(c);
    }
    for (const c of Object.keys(LICK) as CourseId[]) expect(eventCourse(realEvents(c, iso()).find((x) => x.id.startsWith('g:lick:'))!, new Map())).toBe(c);
  });
  for (const course of COURSE_IDS) {
    it(`${course}: nothing foreign; its own counted`, () => {
      const foreign = src(others(course));
      // unknown-course leftovers (a game event, an unstamped run) count for no course
      foreign.ratingEvents!.push({ id: 'g:rush:abc', skill: 'chords', difficulty: 900, correct: true, at: iso() });
      foreign.tierRuns!.push({ game: 'rush-note', tier: 'mp', pass: true, at: iso() });
      const q = questInputsFor(course, DAY, foreign);
      expect(q.sessions).toEqual([]);
      expect(q.events).toEqual([]);
      expect(q.tierRuns).toEqual([]);
      expect(q.minutesToday).toBe(0);
      const mine = questInputsFor(course, DAY, src(COURSE_IDS as unknown as CourseId[]));
      expect(mine.sessions.length).toBe(1);
      expect(mine.events.length).toBe(realEvents(course, iso()).length);
      expect(mine.tierRuns!.map((r) => (r as { course?: string }).course)).toEqual([course]);
      expect(mine.minutesToday).toBe(10);
    });
    it(`${course}: a real activity of the course moves its event quest`, () => {
      // the quest that reads this course's own takes: drums' rhythm, the lick courses' clean licks, ear's run, voice's songs
      const target = course === 'drums' ? 'rhythm' : course === 'voice' ? 'sing3' : course === 'ear' ? 'run10' : 'lick3';
      let found = false;
      for (let i = 0; i < 60 && !found; i++) {
        const d = new Date(2026, 10, 1 + i, 12);
        const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const q = dailyQuests({ day, course, stepsToday: 0, ...questInputsFor(course, day, src(COURSE_IDS as unknown as CourseId[], day, d.toISOString())) }).find((x) => x.id === target);
        if (!q) continue;
        found = true;
        expect(q.now, `${course} ${target}`).toBeGreaterThan(0);
        // and the other courses' activity alone never moves it
        const alone = dailyQuests({ day, course, stepsToday: 0, ...questInputsFor(course, day, src(others(course), day, d.toISOString())) }).find((x) => x.id === target)!;
        expect(alone.now).toBe(0);
      }
      expect(found, `${target} offered on some day`).toBe(true);
    });
  }
});

describe('course separation — Today cards tied to an instrument or a place', () => {
  const phrase = (id: string, instrument: LickInstrument): SharedPhrase => ({ id, code: `c-${id}`, mine: false, status: 'live', instrument }) as unknown as SharedPhrase;
  for (const course of COURSE_IDS) {
    it(`${course}: teacher phrase, licks cards, featured phrase and side panel`, () => {
      const insts: LickInstrument[] = ['piano', 'guitar', 'bass', 'voice'];
      // a teacher's phrase shows only in its instrument's course (never in Ear or Drums)
      expect(insts.filter((i) => courseOfPlayed(i) === course).length).toBe(course === 'ear' || course === 'drums' ? 0 : 1);
      // licks cards only where Practice has Licks; then the featured phrase is the course instrument's
      expect(courseHasLicks(course)).toBe(course !== 'ear' && course !== 'drums');
      if (courseHasLicks(course)) {
        const inst = encoreInstOf({ activeCourse: course, instrument: 'piano' } as never);
        const foreign = insts.filter((i) => i !== inst).map((i) => phrase(i, i));
        expect(pickTodayPhrase({ featured: foreign[0], friends: foreign }, new Set(), new Set(), inst)).toBeNull();
        expect(pickTodayPhrase({ featured: phrase('own', inst), friends: foreign }, new Set(), new Set(), inst)?.p.id).toBe('own');
      }
      // the desktop side panel: Ear's daily challenge / puzzle / exams never in an instrument course
      const a = asideOf(course);
      // IA 2026-12-07 (owner): the progression of the day is a Study place of the piano too (one progression, every key)
      if (course !== 'ear') expect([a.daily, a.puzzle && course !== 'keys', a.exams]).toEqual([false, false, false]);
      if (course === 'ear') expect(a.improv).toBe(false);
    });
  }
});

describe("course separation — Today's homework card (class assignments, Done (n) included)", () => {
  const phraseRef = (instrument: LickInstrument) =>
    encodePhraseRef({ v: 1, name: 'p', homeKey: 0, minor: false, meter: 4, swing: 0.5, chords: [], rh: [[0, 0, 1]], lh: [], instrument, plan: { goalBpm: 120, keys: 'all', order: 'easiest', hands: 'R', band: false } } as PhraseAssignment);
  const a = (id: string, kind: string, ref: string | null, lessonId = '') => ({ id, kind, ref, lessonId });
  /** One or more assignments of every kind per course. */
  const OWN: Record<CourseId, ReturnType<typeof a>[]> = {
    ear: [a('ear-lesson', 'lesson', null, 'intervals-1'), a('ear-free', 'piece', 'Autumn Leaves by ear'), a('ear-rep', 'piece', 'rep:ear:x'), a('ear-focus', 'focus', 'focus:ear:jazz')],
    voice: [a('voice-phrase', 'phrase', phraseRef('voice')), a('voice-rep', 'piece', 'rep:voice:x'), a('voice-focus', 'focus', 'focus:voice:jazz')],
    keys: [a('keys-drill', 'drill', 'drill:scales-4@2/10'), a('keys-phrase', 'phrase', phraseRef('piano')), a('keys-rep', 'piece', 'rep:keys:x'), a('keys-lick', 'piece', 'lick:abc'), a('keys-chart', 'chart', 'chart~x')],
    guitar: [a('guitar-drill', 'drill', 'drill:g-fretting-1'), a('guitar-phrase', 'phrase', phraseRef('guitar')), a('guitar-rep', 'piece', 'rep:guitar:x'), a('guitar-focus', 'focus', 'focus:guitar:jazz')],
    bass: [a('bass-drill', 'drill', 'drill:b-scale-2'), a('bass-phrase', 'phrase', phraseRef('bass')), a('bass-rep', 'piece', 'rep:bass:x')],
    drums: [a('drums-drill', 'drill', 'drill:d-rock-1'), a('drums-rep', 'piece', 'rep:drums:x'), a('drums-focus', 'focus', 'focus:drums:jazz')],
  };
  const all = COURSE_IDS.flatMap((c) => OWN[c]);
  for (const course of COURSE_IDS) {
    it(`${course}: only its own assignments (so its Done count is its own)`, () => {
      expect(assignsOfCourse(all, course).map((x) => x.id).sort()).toEqual(OWN[course].map((x) => x.id).sort());
      expect(assignsOfCourse(others(course).flatMap((c) => OWN[c]), course)).toEqual([]);
      for (const x of OWN[course]) expect(courseOfAssign(x)).toBe(course);
    });
    it(`${course}: the workout's teacher block serves only its own homework`, () => {
      // the class list's open rows carry only id + lessonId; the student's own rows give the kind and ref
      const open = all.map((x) => ({ id: x.id, lessonId: x.lessonId || 'drill', dueOn: null }));
      expect(teacherWorkOfCourse(open, all, course).map((x) => x.id).sort()).toEqual(OWN[course].map((x) => x.id).sort());
      expect(teacherWorkOfCourse(open.filter((x) => !x.id.startsWith(`${course}-`)), all, course)).toEqual([]);
    });
  }
});

describe("course separation — Today's week strip (DA §10: sessions, areas and doses this week)", () => {
  const week = weekRangeOf(DAY, undefined, 1);
  /** Every course practised every day of the week so far, with both doses and every area mark. */
  const busy = (c: CourseId): Record<string, string[]> => {
    const out: Record<string, string[]> = {};
    for (let d = week.start; d <= DAY; d = new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)) out[d] = [`${c}-area`, 'technique', 'dose-time', 'dose-touch'];
    return out;
  };
  for (const course of COURSE_IDS) {
    it(`${course}: counts only its own week`, () => {
      const log: CoverLog = Object.fromEntries(others(course).map((c) => [c, busy(c)]));
      const strip = (l: CoverLog) => weekStripOf({ log: l, course, today: DAY, week, sessions: 5, axes: ['technique', `${course}-area`], weekly: 3, plan: {}, dose: { quota: { cls: 'daily', time: 2, touch: 2 }, on: { time: true, touch: true } } });
      const foreign = strip(log);
      expect(foreign.k).toBe(0);
      expect(foreign.days.some((d) => d.done)).toBe(false);
      expect(foreign.axes.every((a) => a.k === 0)).toBe(true);
      expect(foreign.doses.map((d) => d.state)).toEqual(['next', 'next']);
      // its own entry, beside the others': only its own days count
      const own = strip({ ...log, [course]: { [DAY]: [`${course}-area`, 'dose-time'] } });
      expect(own.k).toBe(1);
      expect(own.axes.find((a) => a.id === `${course}-area`)!.k).toBe(1);
      expect(own.axes.find((a) => a.id === 'technique')!.k).toBe(0);
      expect(own.doses[0]).toMatchObject({ kind: 'time', k: 1 });
    });
  }
  it('voice: area ids it shares with the instruments (time, harmony, improv, reading) count only its own week; no dose line', () => {
    const shared = ['time', 'harmony', 'improv', 'reading', 'pitch', 'range'];
    const log: CoverLog = Object.fromEntries(others('voice').map((c) => [c, Object.fromEntries(Object.keys(busy(c)).map((d) => [d, [...shared, 'dose-time']]))]));
    const strip = (l: CoverLog) => weekStripOf({ log: l, course: 'voice', today: DAY, week, sessions: 7, axes: shared, weekly: 7, plan: { pitch: 4 }, dose: { quota: doseQuota('voice', 7, 25), on: { time: false, touch: false } } });
    const foreign = strip(log);
    expect(foreign.k).toBe(0);
    expect(foreign.axes.every((a) => a.k === 0)).toBe(true);
    expect(foreign.doses).toEqual([]);
    const own = strip({ ...log, voice: { [DAY]: ['time', 'warm'] } });
    expect(own.k).toBe(1);
    expect(own.axes.find((a) => a.id === 'time')!.k).toBe(1);
    expect(own.axes.find((a) => a.id === 'harmony')!.k).toBe(0);
    expect(own.doses).toEqual([]);
  });
});
