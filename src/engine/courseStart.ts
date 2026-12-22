// How a course starts (docs/SPEC-COURSE-START.md, owner-approved 2026-11-11). Music before any test: a welcome card
// (what the course gets you, the destination ladder, "Where are you?"), the instrument check as a musical moment, a
// short taste lesson at the self-reported level with the band, a measured first win — then the three next choices
// (continue the path / find my level / a daily goal). The level test is offered after the first session for "I play
// well" and after session 3 for the rest; sessions 2–3 weave in the path's own probe steps.
//
// Pure: the per-course state, the stage machine, the migration for existing players, the timing rules, and the
// content tables (taste lessons, ladders, personal goals). The runnable taste sessions are built in tasteLessons.ts.
import { normCourse, type CourseId } from './courses';
import { familyOwner } from './registry/owner';
import { courseTrackIds, defaultTrackOf, hasTracks, TRACK_COURSES, type TrackId } from './styles';
import { soleTrack } from './tracks';
import { isXpOnly } from './xpOnly';
import { TEST_LESSON_IDS } from './resultKind';
import type { PathFacts, PathUnit, UnitStep } from './path';

export type SelfReport = 'new' | 'bit' | 'well';
export const SELF_REPORTS: SelfReport[] = ['new', 'bit', 'well'];
type T2 = { en: string; he: string };

/** The measured first win of a course (what the taste session actually did). */
export interface FirstWin {
  kind: 'lesson' | 'drills';
  /** Questions: right first time / total. */
  right?: number;
  total?: number;
  /** Playing: takes, clean takes, best note accuracy (0..1), bars played with the band. */
  takes?: number;
  clean?: number;
  acc?: number;
  bars?: number;
  xp: number;
}

/** A personal goal (optional, one tap): N path steps of this course in W weeks, counted from when it was set. */
export interface PersonalGoal {
  id: string;
  at: string;
  weeks: number;
  steps: number;
}

/** Settings.courseStart[course]. Every field is a fact with its time; absent = not yet. */
export interface CourseStartState {
  /** Existing player (progress in the course before this flow existed, or before it was added): never the welcome. */
  legacy?: boolean;
  /** The first course chosen in onboarding: its self-report also sets the quick questionnaire's level. */
  fromOnboarding?: boolean;
  welcomeAt?: string;
  report?: SelfReport;
  /** The instrument check was done (or skipped) for this course. */
  setupAt?: string;
  setupSkipped?: boolean;
  /** SPEC-COURSE-ENTRY §2.1: the 1-5 self-ratings were answered (each tap is stored in channelSelf at once). */
  ratingsAt?: string;
  /** SPEC-COURSE-ENTRY §5 E4 "How shall we begin?": the level test or from the beginning. */
  startChoice?: 'test' | 'zero';
  /** The taste session was opened (an abandoned one resumes from Home / Path). */
  tasteAt?: string;
  tasteDoneAt?: string;
  win?: FirstWin;
  winSeenAt?: string;
  /** "Not now" on the level-test offer: hidden until this local day (inclusive). */
  offerSnoozeUntil?: string;
  /** SPEC-LEVEL-TEST §5.3: the re-test card was answered ("Test now" / "Not now"), ISO; hidden for 30 days. */
  retestOfferAt?: string;
  /** Owner 2026-12-22: the return offer to retake the level test, answered for the gap that began after this practice day. */
  returnOfferFor?: string;
  goal?: PersonalGoal;
  /** Day 3: the first "real music" moment (a full chorus with the band). */
  real?: RealMusicState;
}
export type CourseStartMap = Partial<Record<CourseId, CourseStartState>>;

// SPEC-COURSE-ENTRY §2.1: the one function that says where a course stands lives with the entry flow.
export { stageOf, type Stage } from './courseEntry';

/** The setup facts setupNeeded reads (a slice of Settings). */
export interface SetupFacts {
  midiInput?: boolean;
  drumKit?: { done?: boolean } | null;
  voiceRange?: unknown;
  headphones?: boolean;
  courseStart?: CourseStartMap;
}

/** Has this course's instrument still to be checked? Skipped when it already was (here or in another course). */
export function setupNeeded(c: CourseId, s: SetupFacts): boolean {
  const done = (k: CourseId) => !!s.courseStart?.[k]?.setupAt;
  switch (c) {
    case 'keys':
      return !s.midiInput && !done('keys');
    case 'guitar':
      return !done('guitar');
    case 'bass':
      return !done('bass');
    case 'drums':
      return !s.drumKit?.done && !done('drums');
    case 'voice':
      return !s.voiceRange && !done('voice');
    case 'ear':
      // One headphones / volume check (a migrated Jazz-course player did it there: courseStart.jazz moved to ear).
      return s.headphones === undefined && !done('ear');
  }
}

// ---------------------------------------------------------------- transitions (pure: map in, map out)

const put = (m: CourseStartMap | undefined, c: CourseId, patch: Partial<CourseStartState>): CourseStartMap => ({ ...(m ?? {}), [c]: { ...(m?.[c] ?? {}), ...patch } });

/** SPEC-LEVEL-TEST §5.3: the re-test card answered (either button), never on show. */
export const answerRetest = (m: CourseStartMap | undefined, c: CourseId, now: string): CourseStartMap => put(m, c, { retestOfferAt: now });
/** The return offer answered (either button), once per gap (`lastDay`: the last practice day before it). */
export const answerReturn = (m: CourseStartMap | undefined, c: CourseId, lastDay: string): CourseStartMap => put(m, c, { returnOfferFor: lastDay });
export const reportCourse = (m: CourseStartMap | undefined, c: CourseId, report: SelfReport, now: string): CourseStartMap => put(m, c, { report, welcomeAt: m?.[c]?.welcomeAt ?? now });
export const markRatings = (m: CourseStartMap | undefined, c: CourseId, now: string): CourseStartMap => put(m, c, { ratingsAt: now });
export const markStartChoice = (m: CourseStartMap | undefined, c: CourseId, choice: 'test' | 'zero' | undefined): CourseStartMap => put(m, c, { startChoice: choice });
export const markSetup = (m: CourseStartMap | undefined, c: CourseId, now: string, skipped = false): CourseStartMap => put(m, c, { setupAt: now, ...(skipped ? { setupSkipped: true } : {}) });
export const markTasteOpened = (m: CourseStartMap | undefined, c: CourseId, now: string): CourseStartMap => (m?.[c]?.tasteAt ? (m ?? {}) : put(m, c, { tasteAt: now }));
/** The taste finished: the first win is kept once (a replay never overwrites it). */
/** The bars of a first-session take that were played WITH THE BAND: a free-time (rubato) or quarter-note take had no band, so its
 *  bars are not counted (walk 2026-12-19: "12 bars with the band" after one free and one timed take). */
export const bandBars = (bars: number, stage?: 'rubato' | 'slow' | 'tempo'): number => (stage === 'rubato' || stage === 'slow' ? 0 : bars);
export const markTasteDone = (m: CourseStartMap | undefined, c: CourseId, win: FirstWin, now: string): CourseStartMap => (m?.[c]?.tasteDoneAt ? (m ?? {}) : put(m, c, { tasteDoneAt: now, win, tasteAt: m?.[c]?.tasteAt ?? now }));
export const markWinSeen = (m: CourseStartMap | undefined, c: CourseId, now: string): CourseStartMap => (m?.[c]?.winSeenAt ? (m ?? {}) : put(m, c, { winSeenAt: now }));
export const snoozeOffer = (m: CourseStartMap | undefined, c: CourseId, today: string, days = 3): CourseStartMap => put(m, c, { offerSnoozeUntil: addDays(today, days) });
export const setPersonalGoal = (m: CourseStartMap | undefined, c: CourseId, g: PersonalGoal | null): CourseStartMap => {
  const cur = { ...(m?.[c] ?? {}) };
  if (g) cur.goal = g;
  else delete cur.goal;
  return { ...(m ?? {}), [c]: cur };
};

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- migration (existing players)

/** A slice of one recorded session (Progress.history). */
export interface HistoryLite {
  lessonId: string;
  completedAt: string;
  course?: CourseId | string;
  sessionId?: string;
}

/** What says a course was already played before this flow (Settings + Progress slices). */
export interface ProgressFacts {
  /** The active course's path facts and the parked ones. */
  activeCourse?: CourseId;
  pathFacts?: PathFacts;
  pathFactsBy?: Partial<Record<CourseId, PathFacts>>;
  history: HistoryLite[];
  /** Lesson completions (Progress.lessons): any = the ear course was played (results from before courses carry no course). */
  lessonsDone?: number;
  /** Technique items played per instrument family prefix ('' = piano families). */
  drillFamilies?: string[];
  /** Vocal technique levels passed (the voice course). */
  vocalPassed?: number;
}

const factsOf = (c: CourseId, p: ProgressFacts): PathFacts | undefined => ((p.activeCourse ?? 'ear') === c ? p.pathFacts : p.pathFactsBy?.[c]);
/** The families that count as a course's technique progress: the registry's legacy view (SPEC-COURSE-REGISTRY step 3).
 *  Each instrument course its own prefix; keys every family no other course prefixes, but custom (so a finished voice
 *  level test, v-, never marks the keys course as tested: REVIEW-TEACHER-VIEW round 16, R2); ear and voice none (voice
 *  counts vocal levels). Gaps: gBassAsGuitar ('g-bass' counts for guitar), unownedAsKeys (licks, transcribe → keys). */
const drillPrefix = (c: CourseId): ((fam: string) => boolean) | undefined =>
  familyOwner({ family: '' }, { legacy: 'drillPrefix', course: c }) === null ? undefined : (f) => familyOwner({ family: f }, { legacy: 'drillPrefix', course: c }) === true;

/** Did the player already make progress in this course (any measured step, session or technique item)? */
export function courseHasProgress(c: CourseId, p: ProgressFacts): boolean {
  const f = factsOf(c, p);
  if (Object.keys(f?.steps ?? {}).length || Object.keys(f?.tests ?? {}).length) return true;
  if (p.history.some((h) => normCourse(h.course) === c)) return true;
  // Results from before courses (0.61) carry no course: they were the one mixed path = the ear course.
  if (c === 'ear' && (p.history.some((h) => !h.course) || (p.lessonsDone ?? 0) > 0)) return true;
  const fam = drillPrefix(c);
  if (fam && p.drillFamilies?.some(fam)) return true;
  if (c === 'voice' && (p.vocalPassed ?? 0) > 0) return true;
  return false;
}

/**
 * Existing players: every course of theirs with progress and no start state counts as started (legacy) — they never
 * see the welcome. A course with a start state is never touched (a new player's taste records history too).
 * Returns the same object when nothing changes.
 */
export function migrateCourseStart(m: CourseStartMap | undefined, courses: CourseId[], p: ProgressFacts): CourseStartMap | undefined {
  // Owner 2026-11-20: a new player (ear + piano from onboarding) never got the piano question — shared credit (the
  // keyboard map, shared theory lessons, cross-course ✓) gave piano "progress" and it was taken for an old player.
  // Only players from before course starts existed (no start state at all) are migrated; a player who came through
  // onboarding answers each course's own question when they first open it.
  if (m && Object.keys(m).length) return m;
  let out = m;
  for (const c of courses) {
    if (out?.[c] || !courseHasProgress(c, p)) continue;
    out = { ...(out ?? {}), [c]: { legacy: true } };
  }
  return out;
}

// ---------------------------------------------------------------- sessions, the level-test offer, the first week

/** Sessions of this course finished after `since` (its taste counts as session 1 and is at `since`). XP-only rows (a
 *  bonus) are not sessions (SPEC-DIAGNOSTIC-FEEDBACK Appendix A). */
export function sessionsSince(history: HistoryLite[], c: CourseId, since: string | undefined): number {
  if (!since) return 0;
  const t = new Date(since).getTime();
  const ids = new Set<string>();
  // a level test is never a session (A-PM-3 step 5)
  for (const h of history) if (!isXpOnly(h.lessonId) && !TEST_LESSON_IDS.has(h.lessonId) && normCourse(h.course) === c && new Date(h.completedAt).getTime() > t + 1000) ids.add(h.sessionId ?? h.completedAt);
  return ids.size;
}

/** Was the course's own level test taken (ear / jazz / voice: the placement; instruments: the playing test)? */
export function levelTested(c: CourseId, testsDone: Partial<Record<CourseId, true>> | undefined, drillStartFamilies: string[] = []): boolean {
  // TV §4.2 step 5: `testsDone` is rebuilt by applyResult from parsed test ids and legacy rows; never the history
  if (testsDone?.[c]) return true;
  const fam = drillPrefix(c);
  return !!fam && drillStartFamilies.some(fam);
}

/**
 * Offer the explicit level test (path card and Home)? After the first session (the taste) for "I play well", after
 * session 3 for the rest (the taste + 2), never for a migrated player (they have their own Find my level), never
 * once taken, and not while snoozed.
 */
export function offerDue(cs: CourseStartState | undefined, sessionsAfterTaste: number, tested: boolean, today: string): boolean {
  if (!cs || cs.legacy || tested || !cs.tasteDoneAt || !cs.winSeenAt) return false;
  if (cs.offerSnoozeUntil && cs.offerSnoozeUntil >= today) return false;
  return cs.report === 'well' || sessionsAfterTaste >= 2;
}

/** Sessions 2–3 of a new course: Home shows the first-week card with the path's probe steps (null = not now). */
export function firstWeekDay(cs: CourseStartState | undefined, sessionsAfterTaste: number): 2 | 3 | null {
  if (!cs || cs.legacy || !cs.winSeenAt) return null;
  return sessionsAfterTaste === 0 ? 2 : sessionsAfterTaste === 1 ? 3 : null;
}

/**
 * The placement woven into sessions 2–3: the current unit's probe steps (first step of a skill never measured), one
 * per skill, at most `n`; when the unit has none, its current step. The player sees normal steps.
 */
export function pickProbes(units: PathUnit[], n = 2): { x: UnitStep; unit: PathUnit }[] {
  const unit = units.find((u) => u.status === 'current');
  if (!unit) return [];
  const live = unit.steps.filter((x) => x.state === 'current' || x.state === 'open' || x.state === 'quick');
  const out: { x: UnitStep; unit: PathUnit }[] = [];
  const skills = new Set<string>();
  for (const x of live) {
    if (!x.probe || skills.has(x.step.skill)) continue;
    skills.add(x.step.skill);
    out.push({ x, unit });
    if (out.length >= n) break;
  }
  if (!out.length) {
    const cur = live.find((x) => x.state === 'current') ?? live[0];
    if (cur) out.push({ x: cur, unit });
  }
  return out;
}

// ---------------------------------------------------------------- content: promises, ladders, personal goals

/** One line on the welcome card: what this course gets you. */
export const PROMISE: Record<CourseId, T2> = {
  ear: { en: 'Hear what is going on in the music: chords, keys and the moves of jazz harmony.', he: 'לשמוע מה קורה במוזיקה: אקורדים, סולמות והמהלכים של ההרמוניה בג׳אז.' },
  keys: { en: 'Comp a jazz blues by ear and hand, then play standards with the band.', he: 'ללוות בלוז ג׳אז מהאוזן ומהיד, ואז לנגן סטנדרטים עם הלהקה.' },
  guitar: { en: 'Play in time with a band: chords and riffs first, then jazz comping.', he: 'לנגן בזמן עם להקה: אקורדים וריפים קודם, ואחר כך ליווי ג׳אז.' },
  bass: { en: 'Lock with the drummer, then walk a blues and the standards.', he: 'להינעל עם המתופף, ואז ללכת בבלוז ובסטנדרטים.' },
  drums: { en: 'Hold a groove with the band, then fills, feels and odd meters.', he: 'להחזיק גרוב עם הלהקה, ואז מעברים, תחושות ומשקלים אי־זוגיים.' },
  voice: { en: 'Sing in tune with the band, from simple songs to standards and scat.', he: 'לשיר מדויק עם הלהקה, משירים פשוטים ועד סטנדרטים וסקאט.' },
};

/** The destination ladder (4 rungs): simple first material reads as the first step, not the point. */
export const LADDER: Record<CourseId, T2[]> = {
  ear: [
    { en: 'Foundations', he: 'שורשים' },
    { en: 'Chords & keys', he: 'אקורדים וסולמות' },
    { en: 'Harmony by ear', he: 'הרמוניה מהאוזן' },
    { en: 'Jazz harmony', he: 'הרמוניה של ג׳אז' },
  ],
  keys: [
    { en: 'Foundations', he: 'שורשים' },
    { en: 'Blues', he: 'בלוז' },
    { en: 'Standards', he: 'סטנדרטים' },
    { en: 'Advanced jazz piano', he: 'פסנתר ג׳אז מתקדם' },
  ],
  guitar: [
    { en: 'Chords & strumming', he: 'אקורדים ופריטה' },
    { en: 'Riffs & blues', he: 'ריפים ובלוז' },
    { en: 'Jazz comping', he: 'ליווי ג׳אז' },
    { en: 'Advanced', he: 'מתקדמים' },
  ],
  bass: [
    { en: 'Roots & pocket', he: 'שורשים וכיס' },
    { en: 'Grooves & blues', he: 'גרובים ובלוז' },
    { en: 'Walking', he: 'בס מהלך' },
    { en: 'Advanced', he: 'מתקדמים' },
  ],
  drums: [
    { en: 'Grooves', he: 'גרובים' },
    { en: 'Fills & feels', he: 'מעברים ותחושות' },
    { en: 'Odd meters', he: 'משקלים אי־זוגיים' },
    { en: 'Advanced', he: 'מתקדמים' },
  ],
  voice: [
    { en: 'In tune', he: 'מדויק' },
    { en: 'Songs', he: 'שירים' },
    { en: 'Standards & harmony', he: 'סטנדרטים והרמוניה' },
    { en: 'Scat & improvisation', he: 'סקאט ואלתור' },
  ],
};

/** The rung the path's current section stands on. */
export const rungOf = (section: string | undefined): number => Math.max(0, ['beginner', 'developing', 'solid', 'advanced'].indexOf(section ?? 'beginner'));

/** Personal goals (optional, one tap): concrete, measurable as path steps of the course in a few weeks. */
export const PERSONAL_GOALS: Record<CourseId, { id: string; title: T2; weeks: number; steps: number }[]> = {
  ear: [
    { id: 'ear-chords', title: { en: 'Name chord qualities by ear in 4 weeks', he: 'לזהות סוגי אקורדים מהאוזן בתוך 4 שבועות' }, weeks: 4, steps: 24 },
    { id: 'ear-iivi', title: { en: 'Hear a ii–V–I in any key in 8 weeks', he: 'לשמוע ii–V–I בכל סולם בתוך 8 שבועות' }, weeks: 8, steps: 48 },
    // SPEC-JAZZ-FOLD: the old Jazz course's ear goal (same id, so a migrated goal keeps its progress).
    { id: 'jazz-changes', title: { en: 'Hear the changes of a standard in 10 weeks', he: 'לשמוע את המהלכים של סטנדרט בתוך 10 שבועות' }, weeks: 10, steps: 60 },
  ],
  keys: [
    { id: 'keys-blues', title: { en: 'Comp a jazz blues in F in 6 weeks', he: 'ללוות בלוז ג׳אז ב־F בתוך 6 שבועות' }, weeks: 6, steps: 36 },
    { id: 'keys-standard', title: { en: 'Play your first standard with the band in 10 weeks', he: 'לנגן את הסטנדרט הראשון עם הלהקה בתוך 10 שבועות' }, weeks: 10, steps: 60 },
  ],
  guitar: [
    { id: 'guitar-changes', title: { en: 'Change chords in time with the band in 4 weeks', he: 'להחליף אקורדים בזמן עם הלהקה בתוך 4 שבועות' }, weeks: 4, steps: 24 },
    { id: 'guitar-comp', title: { en: 'Comp a ii–V–I with jazz voicings in 8 weeks', he: 'ללוות ii–V–I בקולות ג׳אז בתוך 8 שבועות' }, weeks: 8, steps: 48 },
  ],
  bass: [
    { id: 'bass-pocket', title: { en: 'Hold the pocket with the drummer in 4 weeks', he: 'להחזיק את הכיס עם המתופף בתוך 4 שבועות' }, weeks: 4, steps: 24 },
    { id: 'bass-walk', title: { en: 'Walk a full blues chorus in 8 weeks', he: 'ללכת סבב בלוז שלם בתוך 8 שבועות' }, weeks: 8, steps: 48 },
  ],
  drums: [
    { id: 'drums-groove', title: { en: 'Hold a groove for a whole song in 4 weeks', he: 'להחזיק גרוב לאורך שיר שלם בתוך 4 שבועות' }, weeks: 4, steps: 24 },
    { id: 'drums-odd', title: { en: 'Play a groove in 7/8 in 10 weeks', he: 'לנגן גרוב ב־7/8 בתוך 10 שבועות' }, weeks: 10, steps: 60 },
  ],
  voice: [
    { id: 'voice-tune', title: { en: 'Sing a song in tune from start to end in 4 weeks', he: 'לשיר שיר מדויק מתחילתו ועד סופו בתוך 4 שבועות' }, weeks: 4, steps: 24 },
    { id: 'voice-standard', title: { en: 'Sing a standard with the band in 10 weeks', he: 'לשיר סטנדרט עם הלהקה בתוך 10 שבועות' }, weeks: 10, steps: 60 },
  ],
};

export const goalById = (c: CourseId, id: string) => PERSONAL_GOALS[c].find((g) => g.id === id) ?? [...Object.values(PERSONAL_GOALS).flat(), ...Object.values(TRACK_ENTRY).flatMap((r) => Object.values(r ?? {}).flatMap((e) => e?.goals ?? []))].find((g) => g.id === id);

/** Progress toward the personal goal: path steps of the course first finished since it was set, and the weeks left. */
export function goalProgress(g: PersonalGoal, facts: PathFacts | undefined, now: Date): { done: number; total: number; weeksLeft: number } {
  const t0 = new Date(g.at).getTime();
  let done = 0;
  for (const st of Object.values(facts?.steps ?? {})) {
    const first = new Date(st.firstAt ?? st.at).getTime();
    if (st.stars >= 1 && first >= t0) done++;
  }
  const left = g.weeks - Math.floor((now.getTime() - t0) / (7 * 86400000));
  return { done: Math.min(done, g.steps), total: g.steps, weeksLeft: Math.max(0, left) };
}

// ---------------------------------------------------------------- the taste lessons (course × self-report)

/** One item of a question taste: a topic level, or a built-in moment (tap over a groove, echo a note / a phrase). */
export type TasteItem = { topic: string; level: number; n: number } | { beat: { bpm: number; bars: number } } | { echoNote: number } | { echoPhrase: number[][] };

/** A playing taste: technique levels (the first items of each, in the drill engine), with the band under them. */
export interface TasteDrillPick {
  level: string;
  /** Which items of the level (indices in key order 'difficulty'), or an item id fragment (e.g. ':5:' = in F). */
  items?: number[];
  match?: string;
  /** The band under the take (when the drill has none): style and the chart (bar by bar). */
  band?: { style: 'pop' | 'rock' | 'swing' | 'shuffle' | 'funk'; chart: string[]; bass?: boolean; drums?: string };
}

export type TasteRun = { kind: 'lesson'; items: TasteItem[] } | { kind: 'drills'; picks: TasteDrillPick[] } | { kind: 'melody' } | { kind: 'vocal'; level: number };

export interface TasteDef {
  id: string;
  course: CourseId;
  report: SelfReport;
  /** The button: "Start: <title>". */
  title: T2;
  /** One line under it: what you will do. */
  blurb: T2;
  run: TasteRun;
}

const T = (course: CourseId, report: SelfReport, en: string, he: string, ben: string, bhe: string, run: TasteRun): TasteDef => ({ id: `${course}-${report}`, course, report, title: { en, he }, blurb: { en: ben, he: bhe }, run });
const ROCK_A = ['A', 'D', 'E', 'A', 'A', 'D', 'E', 'A'];

/** Own material and generated items only (topics, drills, the band engine); songs are public-domain (songbook). */
export const TASTES: Record<CourseId, Record<SelfReport, TasteDef>> = {
  ear: {
    new: T('ear', 'new', 'High, low and home', 'גבוה, נמוך ובית', 'Hear which note is higher, then find the home note.', 'לשמוע איזה צליל גבוה יותר, ואז למצוא את צליל הבית.', {
      kind: 'lesson',
      // A gentle ramp (ramp.ts, 2026-11-18): a run at each level before the next, no jump to the top level.
      items: [{ topic: 'basics-highlow', level: 1, n: 3 }, { topic: 'find-tonic', level: 1, n: 2 }, { topic: 'basics-highlow', level: 2, n: 2 }],
    }),
    bit: T('ear', 'bit', 'Major or minor', 'מז׳ור או מינור', 'Hear chords as bright or dark, then in a band progression.', 'לשמוע אקורדים בהירים או כהים, ואז בתוך מהלך של להקה.', {
      kind: 'lesson',
      items: [{ topic: 'triads', level: 1, n: 4 }, { topic: 'progressions', level: 1, n: 2 }],
    }),
    well: T('ear', 'well', 'ii–V–I by ear', 'ii–V–I מהאוזן', 'Name seventh-chord qualities, then what the changes do.', 'לזהות סוגי ספטאקורדים, ואז מה המהלכים עושים.', {
      kind: 'lesson',
      items: [{ topic: 'seventh-chords', level: 1, n: 3 }, { topic: 'jazz-changes', level: 1, n: 3 }],
    }),
  },
  keys: {
    new: T('keys', 'new', 'Your first melody', 'המנגינה הראשונה שלכם', 'Four notes, C D E G, over a soft band. The keys light up.', 'ארבעה צלילים, דו רה מי סול, מעל להקה רכה. הקלידים נדלקים.', { kind: 'melody' }),
    // owner 2026-12-19 (AUDIT-FIRSTRUN B1): the pop on-ramp step (k-pop-1, shared by SPEC-TRACKS §1), not the classical cadence
    // step cadences-1, so this default text names no step of the other track; the classical track's own row keeps the cadence
    bit: T('keys', 'bit', 'Pop chords with both hands', 'אקורדי פופ בשתי ידיים', 'Left-hand roots, right-hand triads, the pop rhythm, with the band.', 'שורשים ביד שמאל, משולשים ביד ימין, בקצב פופ, עם הלהקה.', {
      kind: 'drills',
      picks: [{ level: 'k-pop-1', items: [0, 1, 2], band: { style: 'pop', chart: ['C G', 'Am F'] } }],
    }),
    well: T('keys', 'well', 'Shells on a blues in F', 'שלדים על בלוז ב־F', 'Left-hand shell voicings through a 12-bar blues with the band.', 'קולות שלד ביד שמאל לאורך בלוז של 12 תיבות עם הלהקה.', {
      kind: 'drills',
      picks: [{ level: 'voicings-6', match: ':5:', band: { style: 'swing', chart: ['F7', 'Bb7', 'F7', 'F7', 'Bb7', 'Bb7', 'F7', 'D7', 'Gm7', 'C7', 'F7', 'C7'], bass: true, drums: 'swing' } }],
    }),
  },
  guitar: {
    new: T('guitar', 'new', 'Two chords with the band', 'שני אקורדים עם הלהקה', 'A and D, one strum a bar, in time with the band.', 'לה ורה, פריטה אחת בתיבה, בזמן עם הלהקה.', {
      kind: 'drills',
      picks: [{ level: 'g-chords-2', items: [0], band: { style: 'pop', chart: ['A', 'D', 'A', 'D', 'A', 'D', 'A', 'D'], bass: true, drums: 'rock-8' } }],
    }),
    bit: T('guitar', 'bit', 'Power chords in time', 'אקורדי פאוור בזמן', 'A palm-muted riff, I–♭VII–IV, over a rock band.', 'ריף עם השתקת כף יד, I–♭VII–IV, מעל להקת רוק.', {
      kind: 'drills',
      picks: [{ level: 'g-chords-4', items: [0], band: { style: 'rock', chart: ['E', 'D', 'A', 'E'], bass: true, drums: 'rock-8' } }],
    }),
    well: T('guitar', 'well', 'Drop-2 on a ii–V–I', 'דרופ 2 על ii–V–I', 'Voice-led drop-2 voicings over a swinging band.', 'קולות דרופ 2 בהובלת קולות מעל להקה בסווינג.', {
      kind: 'drills',
      picks: [{ level: 'g-jazz-4', items: [0], band: { style: 'swing', chart: ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'], bass: true, drums: 'swing' } }],
    }),
  },
  bass: {
    new: T('bass', 'new', 'Roots with the drummer', 'שורשים עם המתופף', 'One note a beat, locked with the kick.', 'צליל אחד בכל פעמה, נעול עם הקיק.', { kind: 'drills', picks: [{ level: 'b-time-1', items: [0] }] }),
    bit: T('bass', 'bit', 'Root and fifth', 'שורש וקווינטה', 'Root–5th over a progression, with the band.', 'שורש–קווינטה על מהלך אקורדים, עם הלהקה.', {
      kind: 'drills',
      picks: [{ level: 'b-chord-2', items: [0], band: { style: 'rock', chart: ['C', 'Am', 'F', 'G'], drums: 'rock-8' } }],
    }),
    well: T('bass', 'well', 'Walk a blues', 'ללכת בבלוז', 'An arpeggio walk through a blues in C, with the band.', 'הליכה בארפג׳ים לאורך בלוז ב־C, עם הלהקה.', {
      kind: 'drills',
      picks: [{ level: 'b-walk-3', items: [0], band: { style: 'swing', chart: ['C7', 'F7', 'C7', 'C7', 'F7', 'F7', 'C7', 'C7', 'G7', 'F7', 'C7', 'G7'], drums: 'swing' } }],
    }),
  },
  drums: {
    new: T('drums', 'new', 'Your first rock groove', 'גרוב הרוק הראשון שלכם', 'Hi-hat, snare on 2 and 4, kick on 1 and 3: eight bars with the band.', 'היי־האט, סנר ב־2 וב־4, קיק ב־1 וב־3: שמונה תיבות עם הלהקה.', {
      kind: 'drills',
      picks: [{ level: 'd-rock-1', items: [0], band: { style: 'rock', chart: ROCK_A, bass: true } }],
    }),
    bit: T('drums', 'bit', 'Groove and a fill', 'גרוב ומעבר', 'Hold the groove, play a one-beat fill and land on 1.', 'להחזיק את הגרוב, לנגן מעבר של פעמה ולנחות על 1.', {
      kind: 'drills',
      picks: [{ level: 'd-rock-1', items: [0], band: { style: 'rock', chart: ROCK_A, bass: true } }, { level: 'd-fills-1', items: [0], band: { style: 'rock', chart: [...ROCK_A, 'A'], bass: true } }],
    }),
    well: T('drums', 'well', 'Shuffle and funk', 'שאפל ופאנק', 'A shuffle, then funk with ghost notes, with the band.', 'שאפל, ואז פאנק עם תווי רפאים, עם הלהקה.', { kind: 'drills', picks: [{ level: 'd-shuffle-2', items: [0] }, { level: 'd-funk-2', items: [0] }] }),
  },
  voice: {
    new: T('voice', 'new', 'Sing it back', 'לשיר בחזרה', 'Hear a note, then a three-note phrase, and sing it back.', 'לשמוע צליל, ואז משפט של שלושה צלילים, ולשיר אותו בחזרה.', {
      kind: 'lesson',
      items: [{ echoNote: 1 }, { echoNote: 5 }, { echoPhrase: [[1, 2, 3], [3, 2, 1], [1, 3, 5]] }],
    }),
    bit: T('voice', 'bit', 'Sing a folk tune', 'לשיר שיר עם', 'The opening of a public-domain song, in your range.', 'הפתיחה של שיר עם (נחלת הכלל), במנעד שלכם.', {
      kind: 'lesson',
      items: [{ topic: 'song-sing', level: 1, n: 3 }, { topic: 'song-sing', level: 2, n: 1 }],
    }),
    well: T('voice', 'well', 'Phrases and chord tones', 'משפטים וצלילי אקורד', 'A whole phrase of a public-domain song, then sing a chord’s arpeggio.', 'משפט שלם משיר בנחלת הכלל, ואז לשיר ארפג׳ של אקורד.', {
      kind: 'lesson',
      items: [{ topic: 'song-sing', level: 3, n: 2 }, { topic: 'sing-intervals', level: 5, n: 2 }],
    }),
  },
};

/** SPEC-JAZZ-FOLD: the old Jazz course's tastes — the Ear course's first taste in jazz focus (ids kept: "jazz-<report>"). */
const TJ = (report: SelfReport, en: string, he: string, ben: string, bhe: string, run: TasteRun): TasteDef => ({ ...T('ear', report, en, he, ben, bhe, run), id: `jazz-${report}` });
const JAZZ_TASTES: Record<SelfReport, TasteDef> = {
    new: TJ('new', 'Swing or straight', 'סווינג או ישר', 'Hear the swing feel, then keep the beat with the band.', 'לשמוע את תחושת הסווינג, ואז לשמור על הפעמה עם הלהקה.', {
      kind: 'lesson',
      items: [{ topic: 'swing-ratio', level: 1, n: 3 }, { beat: { bpm: 96, bars: 2 } }, { topic: 'swing-ratio', level: 1, n: 2 }],
    }),
    bit: TJ('bit', 'Guide tones on a blues', 'צלילים מנחים על בלוז', 'Hear the 3rds and 7ths that carry the changes, and the comping.', 'לשמוע את הטרצות והספטימות שנושאות את המהלכים, ואת הליווי.', {
      kind: 'lesson',
      items: [{ topic: 'guide-tones', level: 1, n: 3 }, { topic: 'comping', level: 1, n: 3 }],
    }),
    well: TJ('well', 'Hear the changes', 'לשמוע את המהלכים', 'ii–Vs, tritone subs and the blues forms, at band tempo.', 'ii–V, תחליפי טריטון וצורות הבלוז, בקצב של להקה.', {
      kind: 'lesson',
      items: [{ topic: 'jazz-changes', level: 2, n: 3 }, { topic: 'jazz-form', level: 1, n: 3 }],
    }),
};

/** The jazz "I play well" taste of a playing course in jazz focus: a singer sings it, a pianist, bassist or guitarist
 * plays it (owner 2026-11-11: "a singer has to sing, as a player has to play"). */
const JAZZ_WELL: Record<CourseId, TasteDef | null> = {
  voice: T('voice', 'well', 'Trade 2s with the band', 'חילופי שתיים עם הלהקה', 'Scat two bars, the band answers, over a swing blues.', 'סקאט של שתי תיבות, הלהקה עונה, על בלוז בסווינג.', { kind: 'vocal', level: 1510 }),
  keys: T('keys', 'well', 'Trade 4s with the band', 'חילופי ארבע עם הלהקה', 'Play four bars of a line, the band answers.', 'לנגן ארבע תיבות של קו, והלהקה עונה.', { kind: 'drills', picks: [{ level: 'k-bebop-8', items: [0] }] }),
  bass: T('bass', 'well', 'Trade 4s with the drums', 'חילופי ארבע עם התופים', 'Walk, then take four bars while the drums answer.', 'בס מהלך, ואז ארבע תיבות שלכם והתופים עונים.', { kind: 'drills', picks: [{ level: 'b-impro-14', items: [0] }] }),
  // A guitarist trades 4s on a ii–V–I (g-impro 7, option 0), judged by mic or MIDI like the guitar line drills.
  guitar: T('guitar', 'well', 'Trade 4s with the band', 'חילופי ארבע עם הלהקה', 'Play four bars of your own line on the guitar, the band answers.', 'לנגן בגיטרה ארבע תיבות של קו משלכם, והלהקה עונה.', { kind: 'drills', picks: [{ level: 'g-impro-7', match: ':op0:' }] }),
  ear: null,
  drums: null,
};
/** SPEC-JAZZ-FOLD: a course's first taste — in jazz focus, the jazz one (Ear: hear swing / guide tones / the changes;
 *  a playing course at "I play well": trade fours on the instrument, scat on the voice). */
export const tasteFor = (c: CourseId, r: SelfReport | undefined, jazz = false, track?: TrackId | null): TasteDef => {
  const own = entryRow(c, track)?.tastes?.[r ?? 'new'];
  if (own) return own;
  if (jazz && c === 'ear') return JAZZ_TASTES[r ?? 'new'];
  if (jazz && r === 'well' && JAZZ_WELL[c]) return JAZZ_WELL[c]!;
  return TASTES[c][r ?? 'new'];
};
/** Every taste there is (narration lines). */
export const ALL_TASTES = (): TasteDef[] => [...Object.values(TASTES).flatMap((x) => Object.values(x)), ...Object.values(TRACK_ENTRY).flatMap((r) => Object.values(r ?? {}).flatMap((e) => (e ? [...Object.values(e.tastes ?? {}), ...Object.values(e.real ?? {})] : []))), ...Object.values(JAZZ_TASTES), ...Object.values(JAZZ_WELL).filter((x): x is TasteDef => !!x)];
/** The quick questionnaire's music level for a self-report (onboarding's first course). */
export const levelOfReport = (r: SelfReport): 0 | 1 | 2 => (r === 'new' ? 0 : r === 'bit' ? 1 : 2);

// ---------------------------------------------------------------- day 3: the first "real music" moment

/**
 * The first week's third session (SPEC-COURSE-START "First-week rhythm"): a full chorus with the band in the course —
 * keys comp a blues chorus, guitar strums / comps a whole progression, bass walks a chorus, drums groove a whole form
 * with its fills, voice sings a whole song with the band, ear / jazz follow a whole chorus and answer form questions.
 * Existing drills, topics and vocal levels only, measured like any session. Kept under `courseStart[course].real`.
 */
export interface RealMusicState {
  /** Opened (an abandoned one is offered again with "Continue"). */
  at?: string;
  /** Finished with a measured result (kept once). */
  doneAt?: string;
  win?: FirstWin;
  /** The result card was closed on Home. */
  seenAt?: string;
  /** The last "Not now" on the offer. */
  skippedAt?: string;
  /** Sessions after the taste at the last "Not now": snoozed until a later session (owner 2026-11-12: a snooze). */
  skipAt?: number;
  /** The local day of the last "Not now": not offered again that day. */
  skipDay?: string;
  /** How many times "Not now" was tapped (gone after REAL_MAX_SNOOZES). */
  skips?: number;
}

const putReal = (m: CourseStartMap | undefined, c: CourseId, patch: Partial<RealMusicState>): CourseStartMap => put(m, c, { real: { ...(m?.[c]?.real ?? {}), ...patch } });

/** Sessions after the taste from which the moment is offered (the taste is session 1, so 1 = the third session). */
export const REAL_FROM = 1;
/** …and until which it is still offered when not taken (a few sessions, then the path carries on alone). */
export const REAL_UNTIL = 6;

/**
 * The day-3 card on Home: 'offer' from the third session (not taken, not declined, never for a migrated player),
 * 'result' once done until its card is closed, else null.
 */
export function realMusicCard(cs: CourseStartState | undefined, sessionsAfterTaste: number, today?: string): 'offer' | 'result' | null {
  if (!cs || cs.legacy || !cs.winSeenAt) return null;
  const r = cs.real;
  if (r?.doneAt) return r.seenAt ? null : 'result';
  if (r?.skippedAt && realSnoozed(r, sessionsAfterTaste, today)) return null;
  return sessionsAfterTaste >= REAL_FROM && sessionsAfterTaste < REAL_UNTIL ? 'offer' : null;
}
/** "Not now" on the day-3 card comes back at most this many times inside its window (sessions 3–6). */
export const REAL_MAX_SNOOZES = 3;
/**
 * A snoozed offer: hidden for the rest of the day and until the next session (a session finished after the snooze),
 * gone for good after REAL_MAX_SNOOZES. A skip saved before snoozing existed (no `skipAt`) counts as one snooze taken
 * in the session it was saved in, so it comes back next session.
 */
function realSnoozed(r: RealMusicState, sessions: number, today?: string): boolean {
  if ((r.skips ?? 1) >= REAL_MAX_SNOOZES) return true;
  if (today && r.skipDay && r.skipDay >= today) return true;
  return r.skipAt === undefined ? false : sessions <= r.skipAt;
}
export const markRealOpened = (m: CourseStartMap | undefined, c: CourseId, now: string): CourseStartMap => (m?.[c]?.real?.at ? (m ?? {}) : putReal(m, c, { at: now }));
/** The moment finished with a measured result: kept once (a replay never overwrites it). */
export const markRealDone = (m: CourseStartMap | undefined, c: CourseId, win: FirstWin, now: string): CourseStartMap => (m?.[c]?.real?.doneAt ? (m ?? {}) : putReal(m, c, { doneAt: now, win, at: m?.[c]?.real?.at ?? now }));
export const markRealSeen = (m: CourseStartMap | undefined, c: CourseId, now: string): CourseStartMap => (m?.[c]?.real?.seenAt ? (m ?? {}) : putReal(m, c, { seenAt: now }));
/** "Not now" on the day-3 card: a snooze until the next session day (see realSnoozed), not a goodbye. */
export const skipReal = (m: CourseStartMap | undefined, c: CourseId, now: string, sessionsAfterTaste?: number, today?: string): CourseStartMap =>
  putReal(m, c, { skippedAt: now, skips: (m?.[c]?.real?.skips ?? 0) + 1, ...(sessionsAfterTaste !== undefined ? { skipAt: sessionsAfterTaste } : {}), ...(today ? { skipDay: today } : {}) });

/** Courses with a measured first win (the "First session" badge; a migrated player never had one). */
export const firstWinCourses = (m: CourseStartMap | undefined): CourseId[] => (Object.keys(m ?? {}) as CourseId[]).filter((c) => !m?.[c]?.legacy && !!m?.[c]?.win);

const R = (course: CourseId, report: SelfReport, en: string, he: string, ben: string, bhe: string, run: TasteRun): TasteDef => ({ id: `${course}-${report}-real`, course, report, title: { en, he }, blurb: { en: ben, he: bhe }, run });
const BLUES_C = ['C7', 'F7', 'C7', 'C7', 'F7', 'F7', 'C7', 'C7', 'G7', 'F7', 'C7', 'G7'];
const BLUES_E = ['E7', 'A7', 'E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7', 'E7', 'B7'];
const SWING_BAND = { style: 'swing' as const, chart: BLUES_C, bass: true, drums: 'swing' };

/**
 * The day-3 moment per course × self-report: a whole chorus (or form) with the band, from existing levels, topics and
 * vocal levels. Levels named `real:…` are built in tasteLessons.ts (the blues roots; a chart drill by its kind).
 */
export const REAL_MUSIC: Record<CourseId, Record<SelfReport, TasteDef>> = {
  keys: {
    new: R('keys', 'new', 'Roots of a blues chorus', 'השורשים של סבב בלוז', 'The left hand plays each bar’s root through all 12 bars, with the band.', 'יד שמאל מנגנת את השורש של כל תיבה לאורך כל 12 התיבות, עם הלהקה.', { kind: 'drills', picks: [{ level: 'real:blues-roots', band: SWING_BAND }] }),
    bit: R('keys', 'bit', 'Comp a blues chorus', 'ללוות סבב בלוז', 'Guide tones, one voicing a chord, through a 12-bar blues in F with the band.', 'צלילים מנחים, קול אחד לכל אקורד, לאורך בלוז של 12 תיבות ב־F עם הלהקה.', { kind: 'drills', picks: [{ level: 'real:chart~tpl:blues-f~guide~whole~comp', band: SWING_BAND }] }),
    well: R('keys', 'well', 'Comp a blues chorus', 'ללוות סבב בלוז', 'Shells in a Charleston rhythm through a 12-bar blues in F with the band.', 'שלדים במקצב צ׳רלסטון לאורך בלוז של 12 תיבות ב־F עם הלהקה.', { kind: 'drills', picks: [{ level: 'real:chart~tpl:blues-f~shell~charleston~comp', band: SWING_BAND }] }),
  },
  guitar: {
    new: R('guitar', 'new', 'Strum a whole progression', 'לפרוט מהלך שלם', 'G C D G in quarter-note downstrokes, top to end, with the band.', 'סול דו רה סול ברבעים כלפי מטה, מההתחלה ועד הסוף, עם הלהקה.', { kind: 'drills', picks: [{ level: 'g-rhythm-1', items: [0], band: { style: 'pop', chart: ['G', 'C', 'D', 'G'], bass: true, drums: 'rock-8' } }] }),
    bit: R('guitar', 'bit', 'A blues chorus', 'סבב בלוז', 'The 5–6 shuffle through all 12 bars of a blues in A, with the band.', 'שאפל ⁨5–6⁩ לאורך כל 12 התיבות של בלוז ב־A, עם הלהקה.', { kind: 'drills', picks: [{ level: 'g-rhythm-3', items: [0], band: { style: 'shuffle', chart: ['A7', 'D7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], bass: true, drums: 'shuffle' } }] }),
    well: R('guitar', 'well', 'A blues chorus', 'סבב בלוז', 'The shuffle through a whole 12-bar chorus in E, locked with the band.', 'השאפל לאורך סבב שלם של 12 תיבות במי, נעול עם הלהקה.', { kind: 'drills', picks: [{ level: 'g-rhythm-3', items: [2], band: { style: 'shuffle', chart: BLUES_E, bass: true, drums: 'shuffle' } }] }),
  },
  bass: {
    new: R('bass', 'new', 'Walk a blues chorus', 'ללכת סבב בלוז', 'Roots and fifths in quarters through all 12 bars, with the band.', 'שורשים וקווינטות ברבעים לאורך כל 12 התיבות, עם הלהקה.', { kind: 'drills', picks: [{ level: 'b-walk-2', items: [0], band: { style: 'swing', chart: BLUES_E, drums: 'swing' } }] }),
    bit: R('bass', 'bit', 'A shuffle chorus', 'סבב שאפל', 'Boogie shapes through a whole 12-bar blues, with the band.', 'צורות בוגי לאורך בלוז שלם של 12 תיבות, עם הלהקה.', { kind: 'drills', picks: [{ level: 'b-styles-4', items: [0] }] }),
    well: R('bass', 'well', 'Walk a blues chorus', 'ללכת סבב בלוז', 'A walking line, R–3–5–6, through all 12 bars, with the band.', 'קו בס מהלך, R–⁨3–5–6⁩, לאורך כל 12 התיבות, עם הלהקה.', { kind: 'drills', picks: [{ level: 'b-walk-3', items: [1], band: { style: 'swing', chart: BLUES_C, drums: 'swing' } }] }),
  },
  drums: {
    new: R('drums', 'new', 'Verse to chorus', 'מבית לפזמון', 'Hold the verse groove, fill on the cue and lift into the chorus, with the band.', 'להחזיק את הגרוב של הבית, מעבר ברמז ולעלות לפזמון, עם הלהקה.', { kind: 'drills', picks: [{ level: 'd-song-1', items: [0] }] }),
    bit: R('drums', 'bit', 'A whole song form', 'מבנה שיר שלם', 'Verse, chorus and bridge with the fills between them, with the band.', 'בית, פזמון וגשר עם המעברים ביניהם, עם הלהקה.', { kind: 'drills', picks: [{ level: 'd-song-3', items: [0] }] }),
    well: R('drums', 'well', 'Two blues choruses', 'שני סבבי בלוז', 'A shuffle through two 12-bar choruses, marking the form, with the band.', 'שאפל לאורך שני סבבים של 12 תיבות, מסמנים את המבנה, עם הלהקה.', { kind: 'drills', picks: [{ level: 'd-form-3', items: [0] }] }),
  },
  voice: {
    new: R('voice', 'new', 'A whole song with the band', 'שיר שלם עם הלהקה', 'A public-domain song from start to end, in your range, with the band.', 'שיר בנחלת הכלל מתחילתו ועד סופו, במנעד שלכם, עם הלהקה.', { kind: 'vocal', level: 1303 }),
    bit: R('voice', 'bit', 'A whole song with the band', 'שיר שלם עם הלהקה', 'A public-domain song from start to end, in your range, with the band.', 'שיר בנחלת הכלל מתחילתו ועד סופו, במנעד שלכם, עם הלהקה.', { kind: 'vocal', level: 1303 }),
    well: R('voice', 'well', 'Our own song with the band', 'שיר שלנו עם הלהקה', 'A whole song of ours, verse and chorus, with the band.', 'שיר שלם שלנו, בית ופזמון, עם הלהקה.', { kind: 'vocal', level: 1304 }),
  },
  ear: {
    new: R('ear', 'new', 'Follow a whole chorus', 'לעקוב אחרי סבב שלם', 'A 12-bar blues plays: where did it stop? Then follow a whole song.', 'בלוז של 12 תיבות מתנגן: איפה הוא נעצר? ואז לעקוב אחרי שיר שלם.', { kind: 'lesson', items: [{ topic: 'song-form', level: 3, n: 3 }, { topic: 'song-form', level: 2, n: 1 }] }),
    bit: R('ear', 'bit', 'Follow a whole chorus', 'לעקוב אחרי סבב שלם', 'Follow a blues bar by bar, then the plan of a whole song.', 'לעקוב אחרי בלוז תיבה אחר תיבה, ואז אחרי המבנה של שיר שלם.', { kind: 'lesson', items: [{ topic: 'song-form', level: 3, n: 2 }, { topic: 'song-form', level: 2, n: 2 }] }),
    well: R('ear', 'well', 'Follow a whole chorus', 'לעקוב אחרי סבב שלם', 'Where are we in an AABA tune, and which blues is it?', 'איפה אנחנו בשיר AABA, ואיזה בלוז זה?', { kind: 'lesson', items: [{ topic: 'song-form', level: 4, n: 2 }, { topic: 'jazz-form', level: 1, n: 2 }] }),
  },
};
export const realMusicFor = (c: CourseId, r: SelfReport | undefined, track?: TrackId | null): TasteDef => entryRow(c, track)?.real?.[r ?? 'new'] ?? REAL_MUSIC[c][r ?? 'new'];

// ---------------------------------------------------------------- the entry text of a track (SPEC-COURSE-ENTRY L17, amended 2026-12-19)

/**
 * What a course says about itself to a learner of one track: the welcome promise, the destination ladder, the personal
 * goals, the first taste and the day-3 moment, per self-report. SPEC-COURSE-ENTRY L17 first left these as content tables
 * keyed by course only; a classical-only piano learner then read "Comp a jazz blues" and played a 12-bar blues as the
 * first take (AUDIT-FIRSTRUN B1). They are keyed by (course, track): the course row says which tracks it has
 * (registry `tracks`), and a track with no row here is a named gap (tests/courseEntrySweep.test.ts), never a fallback to
 * another track's text. A learner of two tracks reads the course's default track (registry `defaultTracks`).
 */
export interface TrackEntryText {
  promise: T2;
  ladder: T2[];
  goals: { id: string; title: T2; weeks: number; steps: number }[];
  /** Absent = the course's own taste logic (TASTES, JAZZ_TASTES, JAZZ_WELL: its default track's, jazz-focus aware). */
  tastes?: Partial<Record<SelfReport, TasteDef>>;
  real?: Record<SelfReport, TasteDef>;
}
/** The default tables of a course as one row (the course's own text, today the jazz track's on the piano). */
const COURSE_ENTRY = (c: CourseId): TrackEntryText => ({ promise: PROMISE[c], ladder: LADDER[c], goals: PERSONAL_GOALS[c] });
const TC = (report: SelfReport, en: string, he: string, ben: string, bhe: string, run: TasteRun): TasteDef => ({ ...T('keys', report, en, he, ben, bhe, run), id: `keys-classical-${report}` });
const TJZ = (report: SelfReport, en: string, he: string, ben: string, bhe: string, run: TasteRun): TasteDef => ({ ...T('keys', report, en, he, ben, bhe, run), id: `keys-jazz-${report}` });
const RC = (report: SelfReport, en: string, he: string, ben: string, bhe: string, run: TasteRun): TasteDef => ({ ...R('keys', report, en, he, ben, bhe, run), id: `keys-classical-${report}-real` });
export const TRACK_ENTRY: Readonly<Record<string, Partial<Record<TrackId, TrackEntryText>>>> = {
  keys: {
    // the piano's first track is the course's own text (the jazz comping and standards the tables above hold); owner 2026-12-19:
    // a jazz-only learner starts on blues and shells for every rating, never on the pop on-ramp (TASTES.keys.bit is pop chords:
    // that default text stays for the courses without a track row). "new" keeps the neutral first melody; "well" keeps TASTES.keys.well
    // (shells on a blues in F), so only the rating that fell to pop is given its own row here.
    jazz: {
      ...COURSE_ENTRY('keys'),
      tastes: {
        bit: TJZ('bit', 'Shells on a ii–V–I', 'שלדים על ii–V–I', 'The 3rd and the 7th of each chord in the left hand, ii–V–I, with the band: the voicings a blues is comped with.', 'הטרצה והספטימה של כל אקורד ביד שמאל, ii–V–I, עם הלהקה: הקולות שמלווים בהם בלוז.', {
          kind: 'drills',
          picks: [{ level: 'voicings-3', items: [0], band: { style: 'swing', chart: ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'], bass: true, drums: 'swing' } }],
        }),
      },
    },
    classical: {
      promise: { en: 'Build real piano technique, then play classical pieces and études.', he: 'לבנות טכניקת פסנתר אמיתית, ואז לנגן יצירות קלאסיות ואטיודים.' },
      ladder: [
        { en: 'Foundations', he: 'שורשים' },
        { en: 'Scales & technique', he: 'סולמות וטכניקה' },
        { en: 'Pieces & études', he: 'יצירות ואטיודים' },
        { en: 'Advanced repertoire', he: 'רפרטואר מתקדם' },
      ],
      goals: [
        { id: 'keys-cl-piece', title: { en: 'Play your first piece with both hands in 6 weeks', he: 'לנגן יצירה ראשונה בשתי ידיים בתוך 6 שבועות' }, weeks: 6, steps: 36 },
        { id: 'keys-cl-scales', title: { en: 'Play the major scales hands together in 10 weeks', he: 'לנגן את סולמות המז׳ור בשתי ידיים יחד בתוך 10 שבועות' }, weeks: 10, steps: 60 },
      ],
      tastes: {
        // the first is the neutral four-note melody; the cadences are the classical track's own steps, not a blues
        new: TASTES.keys.new,
        bit: TC('bit', 'I–IV–V with both hands', 'I–IV–V בשתי ידיים', 'Left-hand roots, right-hand triads, three top notes, with the band.', 'שורשים ביד שמאל, משולשים ביד ימין, שלושה צלילים עליונים, עם הלהקה.', { kind: 'drills', picks: [{ level: 'cadences-1', items: [0, 1, 2], band: { style: 'pop', chart: ['C F', 'G C'] } }] }),
        well: TC('well', 'A full cadence, three top positions', 'קדנצה שלמה, שלוש עמדות עליונות', 'Both hands through I–IV–I 6/4–V7–I, the top note on the root, the 3rd and the 5th.', 'בשתי ידיים: I–IV–I 6/4–V7–I, הצליל העליון על השורש, על הטרצה ועל הקווינטה.', { kind: 'drills', picks: [{ level: 'cadences-2', items: [0] }] }),
      },
      real: {
        new: RC('new', 'A first piece: Ode to Joy', 'יצירה ראשונה: אודה לשמחה', 'The theme of Beethoven’s Ode to Joy, bars 1 to 4, from start to end.', 'הנושא של אודה לשמחה מאת בטהובן, תיבות 1 עד 4, מההתחלה ועד הסוף.', { kind: 'drills', picks: [{ level: 'k-classic-1', items: [0] }] }),
        bit: RC('bit', 'A short piece: La Candeur', 'יצירה קצרה: La Candeur', 'Burgmüller’s La Candeur, bars 1 to 4, both hands.', 'La Candeur של בורגמילר, תיבות 1 עד 4, בשתי ידיים.', { kind: 'drills', picks: [{ level: 'k-classic-3', items: [0] }] }),
        well: RC('well', 'A sonatina movement', 'פרק של סונטינה', 'The first eight bars of Clementi’s Sonatina in C.', 'שמונה התיבות הראשונות של הסונטינה ב־C מאת קלמנטי.', { kind: 'drills', picks: [{ level: 'k-classic-5', items: [0] }] }),
      },
    },
  },
};

/** The track a learner's course text follows: their only track on a course with tracks; with two (or none recorded) the
 *  course's default track (registry `defaultTracks`); null on a course without tracks. */
export const entryTrackOf = (course: CourseId, tracks: readonly TrackId[] | undefined): TrackId | null => (hasTracks(course) ? soleTrack(tracks) ?? defaultTrackOf(course) : null);
/** The entry text of (course, track); undefined on a course without tracks (its own tables apply) and on a gap. */
export const entryRow = (course: CourseId, track: TrackId | null | undefined): TrackEntryText | undefined => (track ? TRACK_ENTRY[course]?.[track] : undefined);
/** The tracks a course with a track set (registry `pick: 'many'`) has and no entry text for: each a named gap (a test fails
 *  on any). The pick-one courses (guitar, bass, voice) keep their own tables for their one track until they get theirs. */
export const entryGaps = (): { course: CourseId; track: TrackId }[] =>
  TRACK_COURSES.flatMap((course) => courseTrackIds(course).filter((track) => !TRACK_ENTRY[course]?.[track]).map((track) => ({ course, track })));
const textOf = (course: CourseId, track: TrackId | null | undefined): TrackEntryText => entryRow(course, track) ?? COURSE_ENTRY(course);
export const promiseOf = (course: CourseId, track?: TrackId | null): T2 => textOf(course, track).promise;
export const ladderOf = (course: CourseId, track?: TrackId | null): T2[] => textOf(course, track).ladder;
export const goalsOf = (course: CourseId, track?: TrackId | null): TrackEntryText['goals'] => textOf(course, track).goals;
