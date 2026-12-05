// Principle sweep (owner 2026-12-05): course separation is complete — each course's screens show only that course's
// content. For every course × every resumable / counted kind, storage is seeded with entries from every OTHER course and
// the selectors Today and the Practice hub use must return nothing foreign, and the course's own entry when present.
import { beforeEach, describe, expect, it } from 'vitest';
import { COURSE_IDS, courseOfPlayed, type CourseId } from '../src/engine/courses';
import { questInputsFor, type QuestSource } from '../src/engine/quests';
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
  const INST: Partial<Record<CourseId, string>> = { keys: 'piano', guitar: 'guitar', bass: 'bass', drums: 'drums' };
  const src = (cs: CourseId[]): QuestSource => ({
    history: cs.map((c) => ({ lessonId: 'topic', sessionId: `s-${c}`, completedAt: iso(), xp: 10, course: c })),
    ratingEvents: cs.flatMap((c): RatingEvent[] => [
      { id: `s-${c}:q1`, skill: 'rhythm', difficulty: 900, correct: true, at: iso() },
      { id: `s-${c}:p:intervals:3`, skill: 'intervals', difficulty: 900, correct: true, at: iso() },
      ...(INST[c] ? [{ id: `tech-${c}-${now.getTime()}:item`, skill: 'instrument' as const, difficulty: 900, correct: true, at: iso() }] : []),
      ...(c !== 'ear' && c !== 'drums' ? [{ id: `g:lick:lk-${c}:0`, skill: 'improv' as const, difficulty: 900, correct: true, tags: [{ skill: 'improv' as const, sub: 'improv/vocab', w: 0.6 }, c === 'voice' ? { skill: 'singing' as const, sub: 'singing/sequence', w: 0.4 } : { skill: 'instrument' as const, sub: `instrument/${INST[c]}-tech`, w: 0.4 }], at: iso() }] : []),
    ]),
    tierRuns: cs.map((c) => ({ game: 'rush-chord', tier: 'mp', pass: true, cleared: true, at: iso(), course: c })),
    resultDays: { [DAY]: { c: Object.fromEntries(cs.map((c) => [c, 600_000])) } },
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
      const all = src(COURSE_IDS as unknown as CourseId[]);
      const mine = questInputsFor(course, DAY, all);
      expect(mine.sessions).toEqual(['topic']);
      expect(mine.events.length).toBe(src([course]).ratingEvents!.length);
      expect(mine.tierRuns!.map((r) => (r as { course?: string }).course)).toEqual([course]);
      expect(mine.minutesToday).toBe(10);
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
      if (course !== 'ear') expect([a.daily, a.puzzle, a.exams]).toEqual([false, false, false]);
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
