// Local progress + settings. XP and completion writes are idempotent by event id,
// so a repeated callback or an app resume can never award points twice.

import { markResultSaved, resultTag } from './resultsDirty';
import { markDrillDirty } from './drillDirty';
import { mergeItem, mergeItems } from './drillMerge';
import { voidMarks } from '../engine/diagnose/void';
import { activeLocale } from '../i18n/translate';
import { LOCALES, localeInfo, type LocaleCode } from '../i18n/locales';
import { addGameKeyTakes, isKeyGame, keyTakesOf } from '../engine/gameKeys';
import { keyCellsOf } from '../engine/newGamesKit';
import { coursesFromProfile, migrateExamCourse, migrateJazzCourse } from '../engine/courses';
import { COURSE_DEFS } from '../engine/registry';
import { defaultPacks, type Pack } from '../engine/path';
import { entryExpired, mergeCourseStart, mergeEntry } from '../engine/courseEntry';
import type { CourseSet, CourseSetMap } from '../engine/registry/settings';
import type { CourseTracks } from '../engine/trackRecord';
import { courseProfile, familyOwner, profileOf } from '../engine/registry/owner';
import { earTestResults } from '../engine/earLevelTest';
import { mergeRateBooks } from '../engine/mastery/learnerRate';
import { mergeTuneMaps } from '../engine/tunes/takeStore';
import { isLog, logMinutes } from '../engine/practiceLog';
import type { MetricKey, VibratoStyle, VoiceRange } from '../engine/vocal';
import { memoryFactor } from '../engine/vocal';
import type { AidMode, NoteView } from '../engine/aids';
import { gemsEarned, gemsSpent, streakState, weekStartOf, type Purchase, type StreakState } from '../engine/streak';
import { addSessionRecord, type SessionRecord } from '../engine/practiceSession';
import { placementUnlocks } from '../engine/recommend';
import { outcomeOf, type InputMode, type SessionState } from '../engine/session';
import { ratingScore } from '../engine/scoring';
import { questionSkill, questionTag, type Answer, type Question } from '../engine/lesson';
import { canonicalRunTag, mergeRunReviewKeys } from '../engine/runRung';
import { questionTags, type Tag } from '../engine/taxonomy';
import { readClick } from '../engine/clicks';
import { activityInnerClock } from '../engine/drills/timeline';
import { mergeRanks } from '../engine/ranks';
import { mySongShare, rowAggregates } from '../engine/badgeRows';
import { mergeBadgeLog } from '../engine/badgeEngine';
import { mergeBadgeFacts, pruneFacts, type BadgeFacts } from '../engine/badgeFacts';
import { applyLocalBadgeWrites, localBadgeWrites } from '../engine/badgeLocal';
import { stampLick } from '../engine/badgeLicks';
import { addBadgeEvidence, installId } from './badgeEvidence';
import { queueFacts } from './factsOutbox';
import { mergeSessions, mergeSessionTotals } from '../engine/practiceSession';

/** Items carry their tag vector (spec AD) so ratings and sub-skills can credit every skill they train. */
export const compactTags = (tags: Tag[]): Tag[] | undefined => (tags.length ? tags : undefined);
import { ratingGain, SKILLS, type RatingEvent, type Ratings } from '../engine/rating';
import { bumpCount, foldFromMemo, mergeBase, mergeCounts, mergePeaks, mergeRecords, mergeStatsDays, mergeStatsHours, statsAfterEvents, statsAfterResult, trimIntoBase } from '../engine/stats';
import { gameEvents } from '../engine/gameRating';
import { afterRun, clearsRun, gameXp, isTier, ladderAfterRun, LADDER_STAGES, TIERS, tierDifficulty, tierKey, tierSpec, type DailyBand, type DynName, type GameTiers, type LadderStage } from '../engine/gameTiers';
import { medalFor, weekId, type Medal } from '../engine/adaptive';
import type { Naming } from '../engine/pitch';
import type { KV } from './kv';
import { fromLeitner, fsrsInit, fsrsReview, nextInterval, type FsrsCard } from '../engine/fsrs';
import { bookDrillTake, bookGameRun, bookResult } from './practice';
import { isXpOnly } from '../engine/xpOnly';
import { firstRecordOfDay, fourWeeksBonus, mergePaid, momentum, payBonuses, weekGoalBonus, type Bonus, type Momentum, type PaidBonus, type WeekGains } from '../engine/momentum';
import type { TakeCounts } from '../engine/stretch';
import { addDay, measuredMsOn, type PracticeLedger } from '../engine/practiceTime';
import { itemStatus, STATUS_ORDER } from '../engine/drills/itemStatus';
import { resultKind } from '../engine/resultKind';
import { normCourse, testOf, testSessionId, testXpSessionId } from '../engine/sessionIds';
import { tuningById } from '../engine/fretboard';
type CourseId = import('../engine/courses').CourseId;
import { axisRowsChanged, isAxisRowId, mergeAxisRows, normalizeAxisRows } from './axisRows';
import { stepRowFields } from './stepRows';
import { srcOfResult } from '../engine/eventSource';
import { activityDays } from '../engine/activity';
import { activityRecords, activityStore } from './activity';

/** SPEC-PRACTICE-SESSION §11.4: the lesson id Momentum's XP bonuses ride on (XP for the league, never a practice day). */
export const BONUS_RESULT_ID = 'momentum-bonus';
/** Results that carry XP only (engine/xpOnly.ts XP_ONLY_IDS: this id and the sharer's): not a practice day, not a
 *  "good session". */
const xpOnly = isXpOnly;

// AUDIT-5 #4's MEASURED_STREAK_FROM gate (2026-11-15) is dropped (SPEC-TEACHER-VIEW §4.2): it predates PROGRESS_CUTOFF
// (2026-11-24), so it is moot. The streak's row rule is `countsForStreak` below.
/** Practice bookkeeping must never stop a result from being saved. */
/**
 * SPEC-CROSS-MODULE-CREDIT §2.3: the shared take ends of the modules whose takes are written here (lessons — Ear,
 * reading, path steps, the piece coach's session minutes —, the voice trainer, every game). One listener
 * (ui/dayCreditStore.ts) turns each into a TakeFact for the one credit function; a writer never credits a block itself.
 */
export type TakeEnd = { kind: 'result'; r: LessonResult } | { kind: 'vocal'; r: LessonResult; takes: number; /** The vocal level sung (its ref), or the warm-up. */ level?: number | 'warmup' } | { kind: 'game'; game: string; detail: Record<string, unknown>; tool: boolean };
const TAKE_END: ((e: TakeEnd) => void)[] = [];
export const onTakeEnd = (f: (e: TakeEnd) => void): (() => void) => {
  TAKE_END.push(f);
  return () => void TAKE_END.splice(TAKE_END.indexOf(f) >>> 0, 1);
};
const takeEnded = (e: TakeEnd): void => {
  for (const f of TAKE_END) safe(() => f(e), undefined);
};

const safe = <T,>(f: () => T, fallback: T): T => {
  try {
    return f();
  } catch {
    return fallback;
  }
};

export const PROGRESS_VERSION = 1;

export interface LessonResult {
  lessonId: string;
  lessonVersion: number;
  sessionId: string;
  completedAt: string; // ISO
  firstTry: number;
  total: number;
  xp: number;
  /** Question keys that were missed / revealed — feeds the review queue. */
  missed: { questionId: string; key: string; answer: Answer; given: Answer[] }[];
  /** First-attempt results per rated item (ratings + review clearing). Absent on old results. */
  items?: { id: string; skill: RatingEvent['skill']; difficulty: number; correct: boolean; tag: string; score?: number; /** Spec AD: the skills this item trains, with weights. */ tags?: RatingEvent['tags']; timeMs?: number | null; /** Placement: the measured rating. */ set?: number; /** Placement 3.0: evidence the set counts as, and fast-converging answers after it. */ setN?: number; fast?: number; /** SPEC-PLACEMENT §9.5 (v3.4–3.6): the search's clamped `lo` rung rating and the items asked in the skill. */ low?: number; asked?: number; /** Vocal technique: the take's metric values (teacher view). */ m?: Partial<Record<MetricKey, number>> }[];
  /** 0.61: the XP was already added take by take on this device (a technique session); the result carries it for
   * the server (teacher, league), and a rebuild from the server counts it once. Never uploaded. */
  xpCounted?: boolean;
  /** 0.65: the course the player was in (settings.activeCourse) — the league card's XP per course reads it where the
   * content alone can't tell (generic technique, a practice log, ear topics shared by Ear and Exams). Local only. */
  course?: import('../engine/courses').CourseId;
  /** The account signed in when the result was recorded (or the device's owner when signed out): it uploads only to
   *  that account (storage/resultsDirty.ts, sync.ts uploadableBy). Local only. */
  uid?: string;
  /** Weekly puzzle outcome (only for lessonId "weekly-puzzle"). */
  puzzle?: { week: string; band: string; medal: Medal };
  /** SPEC-LEVEL-TEST-ADAPTIVE §2.3: an area or sub-area test (no fixed test bonus; local, read when recorded). */
  partialTest?: true;
  /** AUDIT-5: the player's own note on an off-app practice block ("What did you work on?") or a log entry. */
  note?: string;
  /** AUDIT-5 #1: active practice time of the session (idle-trimmed, storage/practice.ts); logs: their minutes. */
  durationMs?: number;
}

export interface Progress {
  version: number;
  xp: number;
  /** Personal bonus XP already granted, by key (gifts: "ded:<gift>:to|from" → the XP). Never posted as a result, so
   *  the weekly league does not count it (engine/encore/gifts.ts). */
  granted?: Record<string, number>;
  /** Event ids already applied (completion + per-question awards). */
  applied: string[];
  lessons: Record<string, { best: number; completions: number; lastAt: string; /** SPEC-BADGES R04: My song's best first-try share. */ share?: number }>;
  history: LessonResult[];
  review: ReviewEntry[];
  /** Longest chains on this device in the memory games. */
  games?: { melody: number; rhythm: number };
  /** Rated first attempts (lessons) and solo game rounds (ids starting "g:"). */
  ratingEvents?: RatingEvent[];
  /** One Skill Map snapshot per week (normalised later), newest last. */
  snapshots?: { week: string; ratings: Partial<Record<RatingEvent['skill'], number>> }[];
  /** Weekly puzzle results, separate from lesson retries and XP. */
  puzzles?: Record<string, { band: string; medal: Medal; completedAt: string }>;
  /** Daily challenge: the first play of each local day (later plays are practice). */
  daily?: Record<string, DailyRecord>;
  /** Streak 2.0 / gems facts kept beyond the 100-result history (spec N). */
  stats?: { days: string[]; goodSessions: number; xpByDay: Record<string, number>; /** Owner 2026-12-01: self-reported (practice-log) days, kept apart: they count for the streak only within the cap (`capSelfDays`). */ selfDays?: string[] };
  /** Path lessons opened by "Find my level" (everything below the player's level, per skill). */
  placementUnlocks?: string[];
  /** "True or false?": best solo score per level (spec O). */
  tfBest?: Record<string, number>;
  /** Ghost race: your best run per set ("kind:rounds"), replayed as an opponent. */
  ghosts?: Record<string, GhostRun>;
  /** Vocal technique (spec P): best score per item, passed levels and a short per-metric history (local only). */
  vocal?: VocalProgress;
  // ---- stats (spec AG): long-lived aggregates and counters, merged by max on sync (S1–S3) ----
  statsDays?: import('../engine/stats').StatsDays;
  statsHours?: import('../engine/stats').StatsHours;
  peaks?: import('../engine/stats').Peaks;
  counts?: import('../engine/stats').Counts;
  records?: import('../engine/stats').PersonalRecords;
  /** @deprecated SPEC-BADGES §2.7: retired with achievements.ts; no longer merged (dropped at the next sync). */
  awards?: import('../engine/stats').Awards;
  /** Area ranks (spec AG §9): division per area + technique, with the 7-day no-demotion floor. */
  ranks?: import('../engine/ranks').Ranks;
  /** SPEC-BADGES D1: the badge log, key `<def>[:<inst>][#<tier>]` → the tier's evidence (crossing) date. Never synced:
   *  each device derives it from synced data; `mergeBadgeLog` is a union with the earliest date. */
  badges?: import('../engine/badgeEngine').BadgeLog;
  /** SPEC-BADGES §2.3: the client cache of `toneturn_badge_facts` (written locally first, merged by key rule). */
  badgeFacts?: import('../engine/badgeFacts').BadgeFacts;
  /** SPEC-BADGES §1.1: measured row time per local day (kinds other than test, self, reward, games), rebuilt from rows.
   *  `c` = the same milliseconds per `rowCourse` (P04); `id` = the day's latest row (card evidence). */
  resultDays?: Record<string, ResultDay>;
  /** SPEC-BADGES §1.1: correct counted items per local month and area (P05's row answers), rebuilt from rows. */
  resultAreas?: Record<string, Partial<Record<import('../engine/rating').DomainId, number>>>;
  /** SPEC-BADGES §1.1: the earliest practice row per course (F01), rebuilt from rows. */
  firstRow?: Partial<Record<import('../engine/courses').CourseId, { at: string; id: string }>>;
  /** SPEC-BADGES E05: guess-corrected fine-pitch trials per level, rebuilt from rows; `at` once the level holds. */
  finePitch?: Record<string, FinePitchLevel>;
  /** Ratings folded from events dropped by the 3000 cap (S1). */
  ratingBase?: import('../engine/stats').RatingBase;
  /** Best per new game (spec AE §8). */
  bests?: Record<string, number>;
  /** Pitch Memory log (spec AE §8). */
  pitchMemory?: { day: string; cents: number; note: number }[];
  /** Technique drills: progress per item (spec AI §10). */
  drillItems?: Record<string, import('../engine/drills/types').ItemState>;
  /** AUDIT-GAMES §1: key cells of the key-relative games (gameKeys.ts), read with the drill items for key mastery. */
  gameKeys?: Record<string, import('../engine/drills/types').ItemState>;
  /** Game tiers (GAMES_TIERS_PLAN): cleared tier, last runs and bests per tier, per game. */
  gameTiers?: GameTiers;
  /** The last tier a run cleared (the one-line message on the next screen). */
  lastTierClear?: { game: string; tier: DynName; at: string };
  /** Recent tiered runs (quests read today's; badges read the cleared state). */
  tierRuns?: { game: string; tier: DynName; pass: boolean; cleared?: boolean; at: string; /** The course the run was played in (Today's quests count a course's own runs). */ course?: import('../engine/courses').CourseId }[];
  /** SPEC-PRACTICE-SESSION §8: the last 500 daily practice sessions (finished or ended early), oldest first. */
  sessions?: import('../engine/practiceSession').SessionRecord[];
  /** Sessions finished, total time and the records (longest session, best week, best month) from the start. */
  sessionTotals?: import('../engine/practiceSession').SessionTotals;
  // ---- SPEC-PRACTICE-SESSION §11 (rewards), device-local like the sessions, merged on a sync rebuild ----
  /** §11.4: the Momentum bonuses paid (each key once; weekly limits per kind). */
  paidBonuses?: PaidBonus[];
  /** §11.3: takes per item today (the daily cap: full for 6, half to 15, then nothing). */
  takeCounts?: TakeCounts;
  /** §11.4: this player's real gains per week (the Monday), for Momentum's progress half and their own pace. */
  weekGains?: Record<string, Partial<WeekGains>>;
  /** §11.4: Momentum per week (the Monday), the last score seen (the next week's boost reads it). */
  momentumWeeks?: Record<string, number>;
  /** §6: the day "Make it N minutes a day?" was last asked. */
  raiseAskedOn?: string;
  /** §5: the session whose end screen is showing, and the totals before it (its milestones compare against them). */
  sessionEnd?: { id: string; before?: import('../engine/practiceSession').SessionTotals };
  // ---- SPEC-TEACHER-VIEW §4.2 (phase 0) ----
  /** Take XP already added to `xp` on this device whose session row is not written yet (3c): `recordDrillNow` adds each
   *  take's XP, any `xpCounted` row subtracts its own. Device-local; `mergeSynced` adds it back after a rebuild. */
  openTakeXp?: number;
  /** Courses with a complete level test (A-PM-3 step 5): rebuilt by `applyResult` from parsed test ids and legacy rows. */
  /** The `ax:` rows (SM §4.8, PM §2.8 / §3.2a / §3.3, TV M8): Ear trials and rounds, the axis stores, the level-up logs
   *  (storage/axisRows.ts). Merged by union / max, never rebuilt from results. */
  axisRows?: Record<string, import('./axisRows').AxisRow>;
  testsDone?: Partial<Record<import('../engine/courses').CourseId, true>>;
  /** A-LT-TV-2: the latest complete level test per course (ISO), rebuilt. */
  testsAt?: Partial<Record<import('../engine/courses').CourseId, string>>;
  /** A-LT-TV-2: the latest `test-xp` reward per course (ISO), rebuilt. */
  lastTestXpAt?: Partial<Record<import('../engine/courses').CourseId, string>>;
  /** SPEC-PLACEMENT §9.5: per Ear skill, the rating up to which its topic steps are Placed (stepRows.ts), rebuilt. */
  earPlaced?: Partial<Record<import('../engine/lesson').SkillId, import('./stepRows').EarPlacedSkill>>;
  /** SPEC-LEVEL-TEST §6.2 (a): steps with an own answer (a `step-…` session row), and when; rebuilt. */
  ownAnswered?: Record<string, string>;
  /** §6.2 order 3: steps whose `pquick` check passed (every question first-try right), and when; rebuilt. */
  quickPassed?: Record<string, { at: string; n: number }>;
  /** §6.2: the distinct `pquick` sessions per step (the quick check's seed; never decreasing); rebuilt. */
  pquickCount?: Record<string, number>;
}

/** SPEC-BADGES §1.1 `resultDays[d]`. */
export interface ResultDay {
  ms: number;
  n: number;
  id: string;
  /** The latest row's `completedAt` (picks `id`). */
  at?: string;
  c?: Partial<Record<import('../engine/courses').CourseId, number>>;
}
/** SPEC-BADGES E05 `finePitch[L]`: first-try trials `n`, right `k`, the days they fell on, and the date the level first held. */
export interface FinePitchLevel {
  n: number;
  k: number;
  days: string[];
  at?: string;
}

/**
 * SPEC-TEACHER-VIEW §4.2 3d: the class of every `Progress` field in `mergeSynced` — `replace` (a true device-local copy,
 * taken from the fresh re-read), `merge` (merged with the functions `rebuildProgress` uses), `rebuilt` (taken from the
 * rows). Type-level exhaustive: a new field cannot be left out (`tv-progress-field-map`). There is no `never` class.
 */
export const PROGRESS_FIELD_CLASS: Record<keyof Progress, 'replace' | 'merge' | 'rebuilt'> = {
  version: 'rebuilt', xp: 'rebuilt', applied: 'rebuilt', lessons: 'rebuilt', history: 'rebuilt', review: 'rebuilt',
  placementUnlocks: 'rebuilt', testsDone: 'rebuilt', testsAt: 'rebuilt', lastTestXpAt: 'rebuilt',
  earPlaced: 'rebuilt', ownAnswered: 'rebuilt', quickPassed: 'rebuilt', pquickCount: 'rebuilt',
  resultDays: 'rebuilt', resultAreas: 'rebuilt', firstRow: 'rebuilt', finePitch: 'rebuilt', badgeFacts: 'merge',
  games: 'replace', daily: 'replace', ghosts: 'replace', tfBest: 'replace', bests: 'replace', vocal: 'replace', lastTierClear: 'replace',
  pitchMemory: 'replace', gameKeys: 'replace', gameTiers: 'replace', tierRuns: 'replace', granted: 'replace', openTakeXp: 'replace',
  ratingEvents: 'merge', drillItems: 'merge', axisRows: 'merge', snapshots: 'merge', puzzles: 'merge', stats: 'merge', statsDays: 'merge', statsHours: 'merge', peaks: 'merge',
  counts: 'merge', records: 'merge', awards: 'replace', ranks: 'merge', badges: 'merge', ratingBase: 'merge', sessions: 'merge', sessionTotals: 'merge',
  paidBonuses: 'merge', takeCounts: 'merge', weekGains: 'merge', momentumWeeks: 'merge', raiseAskedOn: 'merge', sessionEnd: 'merge',
};

export interface VocalTake {
  at: string;
  item: string;
  level: number;
  score: number;
  /** Raw metric values of the take (for the per-metric trends). */
  m: Partial<Record<MetricKey, number>>;
  /** SPEC-VOICE-2 §5: true when the browser's automatic gain control was on (the take never feeds Expression);
   *  undefined = an older take, or not reported (counted as unmeasured, not as on). */
  agc?: boolean;
}

export interface VocalProgress {
  best: Record<string, number>;
  passed: number[];
  takes: VocalTake[];
  /** Range map: latest score per range note (MIDI → 0..1). */
  rangeMap?: Record<string, number>;
  /** SPEC-VOICE-2 §6 item 3: when this device's one-time legacy pass records (and the §4.3.1 grandfathered open levels)
   *  were written, in the same write. Absent = not yet (retried at the next start). */
  legacyAt?: string;
}

export interface GhostRun {
  seed: number;
  points: number;
  answers: { answer: string | number | null; timeMs: number | null }[];
  at: string;
}

export const ratingsOf = (p: Progress): Ratings => foldFromMemo(p.ratingBase, p.ratingEvents ?? []);
/**
 * Append rating events, folding the oldest beyond the cap into the base (S1). SPEC-PRACTICE-SESSION §11.4: the rating
 * the new events gained (the rises only) goes into their week's gains — Momentum's progress half counts it.
 */
function withEvents(p: Progress, fresh: RatingEvent[]): Pick<Progress, 'ratingEvents' | 'ratingBase' | 'weekGains'> {
  const t = trimIntoBase(p.ratingBase, [...(p.ratingEvents ?? []), ...fresh], 3000);
  const g = withRatingGain(p, fresh);
  return { ratingEvents: t.events, ratingBase: t.base, ...(g !== p && g.weekGains ? { weekGains: g.weekGains } : {}) };
}

/** §11.4: the rating new events gained (ids already in progress are skipped), added to the week of the latest event.
 *  Pure; returns `p` itself when nothing was gained. */
export function withRatingGain(p: Progress, events: readonly RatingEvent[]): Progress {
  if (!events.length) return p;
  const have = new Set((p.ratingEvents ?? []).map((e) => e.id));
  const fresh = events.filter((e) => !have.has(e.id));
  if (!fresh.length) return p;
  const gain = ratingGain(ratingsOf(p), fresh);
  if (!(gain > 0)) return p;
  const at = fresh.reduce((a, e) => (e.at > a ? e.at : a), '');
  const t = Date.parse(at);
  return withWeekGains(p, localDay(Number.isFinite(t) ? new Date(t) : new Date()), { rating: gain });
}

function snapshot(p: Progress, now: Date): Progress['snapshots'] {
  const r = ratingsOf(p);
  const week = weekId(now);
  const ratings: Partial<Record<RatingEvent['skill'], number>> = {};
  for (const k of SKILLS) if (r[k]?.n) ratings[k] = r[k]!.r;
  const rest = (p.snapshots ?? []).filter((s) => s.week !== week);
  return [...rest, { week, ratings }].slice(-26);
}

export type NamingPref = 'auto' | Naming;
export type VoiceGender = 'any' | 'female' | 'male';

export interface Settings {
  version: number;
  mode: InputMode;
  uiLang: 'he' | 'en';
  /** The screen's language when it is one of the translated ones (docs/SPEC-I18N.md); uiLang is then 'en' (the text
   *  the translation starts from). Undefined = uiLang. */
  locale?: import('../i18n/locales').LocaleCode;
  /** The language spoken answers are recognised in: any locale (engine/speechLocale.ts). Defaults to the screen's. */
  inputLang: import('../i18n/locales').LocaleCode;
  outputLang: 'he' | 'en';
  /** Keep the screen on while the app is open (Screen Wake Lock); undefined = on. */
  keepAwake?: boolean;
  /** auto = Hebrew → Do-Re-Mi, English → letters (per channel language). */
  naming: NamingPref;
  /** Preferred narration voice gender, used when no specific voice is chosen or it is missing. */
  voiceGender: VoiceGender;
  /** Chosen speechSynthesis voiceURI per narration language (null = automatic). */
  voices: { he: string | null; en: string | null };
  reducedMotion: boolean | null; // null = follow OS
  voiceConsent: boolean;
  /** Local hour for the streak reminder push. */
  reminderHour: number;
  /** Last app version whose changelog the player has seen. */
  seenVersion: string | null;
  /** Measured tap delay for Beat Echo, ms (positive = taps land late). */
  tapLatencyMs: number;
  /** Calibrated delay of a MIDI keyboard (ms; absent = 0) — removed from timing (owner, 2026-11-07). */
  midiLatencyMs?: number;
  /** MEASUREMENT-AUDIT B6: the player's own early (−) / late (+) habit against a click on MIDI (ms), reported, never removed. */
  midiBiasMs?: number;
  /** Calibrated delay of the microphone pipeline (ms; absent = the built-in 70). */
  micLatencyMs?: number;
  /** ZOOMOUT-B measurement trust: the timing calibration per device ROUTE (input × output, engine/latencyRoute.ts) —
   *  calibrated (the median saved) or skipped (timing graded leniently). This device only (DEVICE_SETTINGS). */
  latencyRoutes?: import('../engine/latencyRoute').LatencyRoutes;
  /** Response time affects scores. null = automatic (untimed for the first days). */
  timedScoring: boolean | null;
  /** First time the app was used on this device (ISO). */
  firstUseAt: string | null;
  /** Answer and "sing" with a MIDI keyboard instead of the voice. Since SPEC-INPUT-SOURCE (0.146) the stored value is
   *  only the source of the one-time migration to `midiPref`; the value the screens see is the LIVE one (App: MIDI in use). */
  midiInput?: boolean;
  /** SPEC-INPUT-SOURCE R1: auto (MIDI when a keyboard is connected, else the mic; the default), MIDI only, mic only.
   *  This device only (never synced). */
  midiPref?: import('../speech/inputSource').MidiPref;
  /** Settings audit (0.41): MIDI device (null = all), octave shift for small keyboards, inverted sustain pedal. */
  midiDevice?: string | null;
  midiOctave?: number;
  midiPedalInvert?: boolean;
  /** GUITAR-AUDIT B7: a MIDI guitar's strings by channel (auto: decided from what it sends) and its pitch-bend range (semitones). */
  midiGuitarChannels?: 'auto' | '1-6' | '2-7' | 'off';
  midiBendRange?: number;
  /** Sound the keys through the app (on unless turned off: most MIDI keyboards have no speakers). */
  midiSound?: boolean;
  /** The one-time "does your keyboard make its own sound?" question was answered (owner 2026-11-20). */
  midiSoundAsked?: boolean;
  /** Volume of your own keys (0–1.5), apart from the app's playback. */
  midiVolume?: number;
  /** Touch response of the keys. */
  midiCurve?: 'light' | 'normal' | 'heavy' | 'fixed';
  /** Audio output device id (null = the system default). */
  audioOutput?: string | null;
  /** The daily progression puzzle: the guesses per local day. */
  progPuzzle?: Record<string, { rows: string[][] }>;
  /** Chords the player knows (songbook by known chords). */
  knownChords?: string[];
  /** The computer keyboard plays notes (A W S E D F T G Y H U J K; Z / X octave). */
  computerKeys?: boolean;
  /** Microphone chosen in Settings (deviceId; null = system default). */
  micDeviceId?: string | null;
  /** Master volume 0..1, right/wrong chimes, narration speed, vibration. */
  volume?: number;
  cues?: boolean;
  ttsRate?: number;
  haptics?: boolean;
  /** Display (0.41): text size (root scale). The colour-blind opt-in was removed: the v2 mark palette (teal / pink heads,
   *  tangerine / purple ticks, each with a shape twin) is the safe one for everybody (COURSE-FEEDBACK-UI §4.1). */
  textScale?: number;
  /** The notation engine (owner 2026-12-06, L-092 / S-072–S-078; ui/notationPrefs.ts): the moving cursor in every
   *  notation view (absent = on), the current-bar highlight's opacity 0–1 (absent = 1; 0 = off), and the high-reading
   *  hint ("try without the cursor") once dismissed. Synced: the learner's choice, not the device's. */
  notationCursor?: boolean;
  notationBarAlpha?: number;
  cursorHintSeen?: boolean;
  /** Profile (SPEC-SOCIAL §1): nickname, country flag, picture (instrument icon + colour, or a cropped photo). */
  nickname?: string;
  /** Today's "choose a nickname" row was dismissed. */
  hideNickPrompt?: boolean;
  /** The metronome tool's last settings (tempo, meter, accents, sound, groove, speed trainer). */
  metronome?: import('../engine/grooves').MetroSettings;
  /** ISO 3166 alpha-2; null = no flag. */
  country?: string | null;
  avatarIcon?: string;
  avatarColor?: string;
  /** The cropped circle (256 px WebP data URL), kept on the device until the server stores it. */
  avatarPhoto?: string | null;
  /** Privacy & friends (SPEC-SOCIAL §2, §8): a preset plus advanced overrides. */
  privacy?: import('../engine/privacy').Privacy;
  /** Year of birth (age gate, SPEC-SOCIAL §8): under 13 → young-player mode. */
  birthYear?: number | null;
  /** Daily XP goal (Today ring): 10 / 20 / 30 / 50. */
  dailyGoal?: number;
  /** Gem purchases (streak freezes, repairs) — append-only, synced with the profile settings (spec N.4). */
  purchases?: Purchase[];
  /** Last freeze day the player was told about (freeze-used toast). */
  seenFreezeDay?: string | null;
  /** Mini-lessons heard to the end (spec X): lesson id → ISO date. */
  learned?: Record<string, string>;
  /** Quick lessons the player skipped: they don't open again before practice (spec AC). They stay in "Topics I learned". */
  miniSeen?: Record<string, string>;
  /** Start every unit with its mini-lesson until it is learned (default on). */
  miniLessons?: boolean;
  /** Highest weekly league ever reached (spec Y), as last seen. */
  bestLeague?: number;
  /** The league shown last time — a change plays the move animation once (spec Y.5). */
  leagueSeen?: number;
  /** Rhythm reading in voice mode also counts "ta" / knocks from the microphone (default off: the tap pad is more precise). */
  rhythmByVoice?: boolean;
  /** Which note views to show for non-rhythm exercises (spec M.1). Default keyboard + staff. */
  noteViews?: NoteView[];
  /** Visual aids while answering (spec M.3). Default auto. */
  aids?: AidMode;
  /** Comfortable singing range (spec P.0); null = not calibrated (a conservative default is used). */
  voiceRange?: VoiceRange | null;
  /** Echo Chain: sung-note tolerance in cents (playtest; default 80). */
  echoTolerance?: number;
  /** Instrument mode (spec S.12): answer on an acoustic instrument; written-pitch names for transposing ones. */
  instrument?: 'voice' | 'C' | 'Bb' | 'Eb' | 'F' | 'guitar' | 'bass' | 'keys' | 'strings';
  /** Where notes are entered in "place" exercises (spec AE §3.3): automatic = the first chosen note view. */
  answerSurface?: 'auto' | 'keys' | 'neck' | 'staff';
  /** Draw the neck and chord boxes for a left-handed player. */
  leftHanded?: boolean;
  /** Guitar tuning id (src/engine/fretboard.ts). Before 0.64 it also held the bass tuning (moved to bassTuning). */
  tuning?: string;
  /** Bass tuning id (0.64, B12): 4- / 5- / 6-string, drop D, fretless, upright — the bass-course drills follow it. */
  bassTuning?: string;
  /** Tuner calibration, Hz (430–450). */
  a4?: number;
  /** The player confirmed headphones for low-frequency / stereo sound exercises (spec AE R2). */
  headphones?: boolean;
  /** SPEC-PRACTICE-CAPTURE: record the microphone beside MIDI takes, on this device only (DEVICE_SETTINGS; default off). */
  practiceCapture?: boolean;
  /** Owner 2026-12-14: the count-in before every timed take — 'auto' (whole bars of the meter, at least 4 counted
   *  beats, the same at every tempo: 4/4 one bar, 3/4 and 2/4 two; the default), or always 1 / 2 bars. Read only by timeline.ts countInBarsFor. This device only (DEVICE_SETTINGS). */
  countInBars?: 'auto' | 1 | 2;
  /** Owner 2026-12-18: the chord chart's Extensions switch (chord names with the voicing's extensions: G13, Dm9) — on or
   *  off (absent = off). This device only (DEVICE_SETTINGS). */
  chartExtensions?: boolean;
  /** Owner 2026-12-21 (improvisation transcript): "Colours while playing" on the live lead sheet (default off). This device only (DEVICE_SETTINGS). */
  txColoursLive?: boolean;
  /** Owner 2026-12-24 (landing marks): "Show the keyboard" on an improvisation take (default off: the staff alone). This device only (DEVICE_SETTINGS). */
  improvKeys?: boolean;
  /** Owner 2026-12-18 (mock-from-symbols): a step from chord symbols — Show notes on or off, by step id, once the
   *  learner flipped it (absent = the default: off once the voicing's Harmony step is clean). This device only. */
  showNotesBy?: Record<string, boolean>;
  /** Tuner preset last used. */
  tunerPreset?: string;
  // ---- the learning path (spec AF): choices and facts; synced with the settings (P9) ----
  // Removed 2026-12-03 (owner): `pathLeaveOut` (areas left out) and `pathHidden` (topics hidden). Topics cannot be
  // left out, only modes and hardware (noSing / noMic). migrateLeaveOut retires old saved values once.
  /** ✓ steps the player keeps on the path. */
  pathKeep?: string[];
  /** Facts: finished steps, frozen units, test-outs. */
  pathFacts?: import('../engine/path').PathFacts;
  /** SPEC-STANDARDS-LIBRARY v1.8: the tunes take stores (Role takes + counts), one per TunesTrack (`course:track`);
   *  synced, joined by union (engine/tunes/takeStore.ts mergeTuneMaps). */
  tunes?: Record<string, import('../engine/tunes/takeStore').TuneStore>;
  /** Courses (0.61, SPEC-COURSES): the player's courses and the active one. pathFacts / pathKeep hold the ACTIVE
   *  course's path; the other courses wait in pathFactsBy / pathKeepBy and swap in on a switch (engine/courses.ts). */
  courses?: import('../engine/courses').CourseId[];
  activeCourse?: import('../engine/courses').CourseId;
  pathFactsBy?: Partial<Record<import('../engine/courses').CourseId, import('../engine/path').PathFacts>>;
  pathKeepBy?: Partial<Record<import('../engine/courses').CourseId, string[]>>;
  /** SPEC-COURSE-START (2026-11-11): how each course started — welcome and self-report, setup, taste, first win,
   *  level-test offer, personal goal (engine/courseStart.ts). Existing players' courses are migrated as legacy. */
  courseStart?: import('../engine/courseStart').CourseStartMap;
  /** SPEC-COURSE-ENTRY §2.1: the one pending course entry (first entry or adding a course) before its commit on Tracks;
   *  dropped after 7 days. Back and reload resume from it. */
  courseEntry?: import('../engine/courseEntry').CourseEntryPending | null;
  /** SPEC-COURSE-ENTRY §3.4 (v0.2): per course, its goal, its New-steps mode and its left-out answer modes (unset = the
   *  course row's default; read only through registry/settings.ts courseSetting). */
  courseSet?: import('../engine/registry/settings').CourseSetMap;
  /** SPEC-COURSE-ENTRY §5: the one-time "Add another course" card on Home was dismissed ("Not now" hides it for good). */
  addCourseCard?: 'hidden';
  /** BUILD-PLAN-2026-11 phase 6 (SPEC-EAR-AND-READING §8.3): per instrument course, the two 1–5 self-ratings asked at
   *  its start — playing by ear, playing from notes. They seed the channel profile (channelProfile's prior). */
  channelSelf?: Partial<Record<import('../engine/courses').CourseId, import('../engine/channelPlan').ChannelSelf>>;
  /** SPEC-EAR-AND-READING §5: this week's takes per channel (every place), for the weekly balance's measured shares. */
  channelWeek?: import('../engine/channelPlan').ChannelWeek;
  /** Phase 6 (§3.1): today's sight dose (kept for the day so it stays the same item). */
  sightDose?: import('../engine/channelPlan').StoredSight;
  /** Course and unit openers seen (content/openers.ts): each plays once on its own, then only from its replay button. */
  openers?: import('../content/openers').OpenersSeen;
  /** 0.67 (owner 2026-11-10): the Ear course's exam-prep mode (was the separate "Exams" course): exam-weighted path
   *  and workout, mock exams first on Practice, an exam card on Today. */
  examPrep?: boolean;
  /** SPEC-FINGERING §14.6 / §15.3: Settings → Learning → Fingering coach. "Suggest fingering work" (synced; undefined =
   *  on): off = no offers at all, and no drum orchestrated pool takes. */
  fingeringOffer?: boolean;
  /** SPEC-FINGERING §12.3: the drums orchestrated-take consent (synced; undefined = off). */
  fingeringOrch?: boolean;
  /** SPEC-FINGERING §14.6: answer the fingering question by voice — this device only (DEVICE_SETTINGS; default off). */
  fingeringVoice?: boolean;
  /** SPEC-JAZZ-FOLD §3: the courses where climbing to mf opened the jazz pack by itself (never closed again). */
  jazzOpen?: import('../engine/courses').CourseId[];
  /** SPEC-JAZZ-FOLD: a one-time notice still to show — 'fold' (the Jazz course is now jazz focus) or the course whose jazz just opened. */
  jazzNotice?: 'fold' | import('../engine/courses').CourseId;
  /** SPEC-STYLE-FOCUS (owner 2026-11-22): per course, the main style and up to 2 more — one setting instead of jazzFocus,
   *  the old piano style setting, the guitar add-ons / style and the bass track (read only by the migrations). Since
   *  SPEC-WORKOUT-SUBAREA §8 the workout and Drills read the track record (`courseTracks`), not this; it is kept for
   *  the migration to tracks, the path of a course without a track table and the style taster. */
  styleFocus?: import('../engine/styleFocus').StyleFocusMap;
  /** SPEC-MULTI-TRACK §2.9, §4.2: per course with tracks, the chosen tracks in order (the first is the main track; order
   *  only) and the jazz electives. Not `track`, which is the intake path. Written once from the style focus. */
  courseTracks?: import('../engine/trackRecord').CourseTracksMap;
  /** SPEC-MULTI-TRACK §3.1: the workout's lead per course (the one-tap swap; a change of main reopens with it). */
  trackLead?: import('../engine/leadTrack').LeadMap;
  /** SPEC-STYLE-FOCUS §9: the exposure service — tastes, answers, "don't offer" until, the 6-month look. */
  styleTaste?: import('../engine/styleFocus').StyleTaste;
  /** §9.4: minutes per style per day (improvisation, repertoire, tastes), kept 200 days. */
  styleMinutes?: import('../engine/styleFocus').StyleMinutes[];
  /** §3: a teacher's focus suggestion waiting for the student's yes (the assignment id it came from). */
  styleSuggest?: { id: string; course: import('../engine/courses').CourseId; focus: import('../engine/styleFocus').StyleFocus; from?: string } | null;
  /** §3: teacher suggestions already answered (assignment ids), so a suggestion is asked once. */
  styleSuggestSeen?: string[];
  /** The next step ids last shown (to tell the player when a rebuild changed them). */
  pathSeen?: string[];
  /** IA 2026-12-07 (owner): concepts skipped with "Skip, I know this" in front of their lesson (step id → when). The
  *  workout never offers that lesson again (workout2.skippedSteps); no ✓ — the concept's practice still counts. Synced
  *  with the settings (every device keeps the same skips). */
  conceptSkips?: Record<string, string>;
  // ---- stats (spec AG) ----
  /** Share my stats with friends (S9). */
  shareStats?: import('../engine/stats').ShareStats;
  monthReviewSeen?: string;
  // ---- today's workout (spec AH) ----
  // SPEC-WORKOUT-PICKER §12.2 (owner 2026-12-20): one automatic plan. The saved defaults (`workoutTemplates`,
  // `workoutTemplateAt`) are gone; an old stored value is ignored, never read.
  /** SPEC-WEEK-PLAN-TILT §1: the teacher's saved weekly plans (several assignments sent to a class in one action). */
  teacherPlans?: import('../engine/weekPlan').WeekPlan[];
  /** Today's own edits (W18), per course (SPEC-PRACTICE-SESSION §2). */
  workoutToday?: import('../engine/practiceSession').TodayEdits;
  /** SPEC-PRACTICE-SESSION §7: the daily practice length in minutes (5–180, steps of 5; absent = 30). */
  dailyMinutes?: number;
  /** §6–§7: practice days a week for the weekly minutes goal (3–7; absent = 5). */
  practiceDays?: number;
  /** docs/BUILD-DA-SLICE-1.md: the daily workout — the new one (DA, default) or the classic one (the fallback). */
  dailyPlan?: 'new' | 'classic';
  /** DA §8: the pace per course (sessions a week × minutes; daily / 3× / 1× / custom). */
  pace?: Partial<Record<string, import('../engine/dailyAllocation').Pace>>;
  /** After-workout feedback (W11): tomorrow's suggested total moves by delta, and the step window by rating (±50), until this day. */
  workoutNudge?: { until: string; delta: number; rating?: number };
  /** The same answers as the daily plan reads them (engine/practice/planStep.ts): a unit one step easier or harder until two clean takes. */
  planStep?: import('../engine/practice/planStep').PlanStepStore;
  /** SPEC-WORKOUT §9.4 "Less room": areas whose weight in each unit halves. */
  pathLessRoom?: import('../engine/rating').DomainId[];
  // ---- technique drills (spec AI) ----
  drills?: import('../engine/drills/types').DrillSettings;
  /** Per-device: latency and the player's velocity range. */
  drillCal?: import('../engine/drills/types').DrillCalibration;
  /** The player's own drills (drill creator). */
  customDrills?: import('../engine/drills/types').CustomDrill[];
  /** "I use a different fingering": per drill item, the player's own finger numbers (0 = not entered; [] = no numbers). */
  ownFingering?: import('../engine/drills/ownFingering').OwnFingerings;
  /** Licks (SPEC-LICKS-TRANSCRIPTION): my licks, own licks from transcriptions, the spaced review, "Use it" passes. */
  lickBook?: import('../engine/licks').LickBook;
  /** Level test (technique section): the start level per family (spec AI §13). */
  drillStart?: Partial<Record<import('../engine/drills/types').FamilyId, number>>;
  /** Drums course (0.65): the e-kit's learned map, hi-hat pedal range, per-pad velocity, or practice-pad (mic) mode. */
  drumKit?: import('../engine/drumKit').KitProfile;
  /** Re-calibration offers declined (skill or area → ISO day): not offered again for 7 days (SPEC-PLACEMENT §6). */
  recalSnooze?: Record<string, string>;
  /** My recordings (SPEC-PHRASE-STUDIO §6.1, owner 2026-11-16): keep the audio of every microphone take on this device.
   *  Default on (undefined = on); false = notes only. Before 0.99 it meant "one vocal take a week" (opt-in). */
  keepTakes?: boolean;
  /** My recordings: keep the notes of every measured take (default on; false = only starred / Encore takes). */
  keepTakeNotes?: boolean;
  /** My recordings (§6.2): sync the NOTES (never audio) of starred / foldered / phrase takes to my other devices.
   *  Default off; needs the cloud flag too (src/cloud/takeNotes.ts). */
  syncTakeNotes?: boolean;
  /** My charts (SPEC-0.48 §P2): typed chord charts for backing tracks. */
  myCharts?: import('../ui/Charts').MyChart[];
  /** Improvisation levels: best rules score (0..1) per level id. */
  improvBest?: Record<string, number>;
  /** Best compliance per improvisation challenge (0.58). */
  challengeBest?: Record<string, number>;
  /** The learner's learning rate per area (engine/mastery/learnerRate.ts, 2026-12-08): cold-pair events and the applied
   *  pace. Synced with the settings (never-lose-progress); two copies join by mergeRateBooks, never one over the other. */
  learnerRates?: import('../engine/mastery/learnerRate').RateBook;
  /** Scale rotation (SPEC-RBI-ROTATION §3, phase 5): measured use per (function, scale) — takes, mean colour coverage,
   *  last played; the rotation picks by need from it, and the profile reads it. */
  rotationStats?: import('../engine/rotation').ModeStats;
  /** The rotation tier the player chose (1–3 in the first version; absent = from the technique tier). */
  rotationTier?: 1 | 2 | 3 | 4 | 5;
  /** Phase 8 (the Barry Harris way, RBI track B): the tier the player chose (H-1…H-5). */
  harrisTier?: 1 | 2 | 3 | 4 | 5;
  /** Phase 8, the coach's tilt (aiTilt.ts): this week's proposal and the player's answer (the plan uses it only on yes). */
  aiTilt?: import('../engine/aiTilt').TiltAnswer;
  /** The mixer: levels, EQ and effects per channel (absent = the default mix). */
  mixer?: Partial<import('../audio/mixer').MixerSettings>;
  /** Instrument sound for every exercise (spec Q): 'classic' (synth) or a sample set id. */
  sound?: string;
  /** GUITAR_DEEPENING §8: the guitar course's voice — auto (by the add-ons: prog / jazz → clean electric, fingerstyle / flamenco → nylon, else steel) or a fixed one. */
  guitarVoice?: 'auto' | 'steel' | 'nylon' | 'electric';
  /** The concert grand's detail (0.54): 'auto' = all 16 layers on a computer, 8 on a light phone. */
  pianoDetail?: 'auto' | 'full' | 'light';
  /** Sound quality (0.69): how much decoded audio a session may hold — 'auto' picks by device (Standard on iPhone/iPad). */
  soundQuality?: import('../audio/quality').SoundQuality;
  /** Live play latency (0.69): 'low' asks the browser for its smallest output buffer (applies after a reload). */
  audioLatency?: import('../audio/quality').LatencyMode;
  /** The tonewheel organ (0.55): registration and rotating-speaker speed; the tine piano's tremolo (0–1); the band's drums. */
  organReg?: string;
  organFast?: boolean;
  epTremolo?: number;
  bandDrums?: 'jazz' | 'classic';
  /** Drone sound: 'soft' (synthesised, default) or a sustained recorded set ('organ'). */
  droneSound?: string;
  /** Appearance: 'auto' | 'light' | 'dark' | 'contrast' (older colour-theme ids map to a mode, see ui/themes.ts). */
  theme?: string;
  /** Avatar frame bought with gems ('gold' | 'staff' | 'notes'); none = plain. */
  avatarFrame?: string | null;
  /** Intake questionnaire answers (src/engine/intake.ts); null/absent = not taken. */
  intake?: import('../engine/intake').Intake | null;
  /** The catch-up card's key when the player chose "Not now" (it comes back when what it offers changes). */
  catchUpHidden?: string;
  /** The track the intake chose. */
  track?: import('../engine/intake').Track;
  /** Learning-first players: no reward nudges (avatar card, unlock toasts). */
  cleanView?: boolean;
  /** Vibrato target style (spec P.1). */
  vibratoStyle?: VibratoStyle;
  /** AUDIT-5 #4: weekly-target streak — practice days a week (3–6); absent / 0 = every day. */
  streakWeekly?: number;
  /** TV §4.2: the dated weekly target (engine/datedLog.ts; appended only on an explicit pace or target change, synced,
   *  unioned by `from`). Absent: the live `streakWeekly` for every day. */
  streakWeeklyLog?: import('../engine/datedLog').WeeklyEntry[];
  /** TV §4.2 / DA v12: the dated daily minutes per course (P04). */
  dailyMinutesLog?: import('../engine/datedLog').MinutesEntry[];
  /** TV §4.2 / DA §11.2: the week start, an integer 0..6 (0 = Sunday); absent = Monday (HEAD's week). */
  weekStart?: number;
  /** The dated week start (stub weeks on a change). */
  weekStartLog?: import('../engine/datedLog').WeekStartEntry[];
  /** The fresh-start epoch these settings belong to (storage/freshStart.ts). */
  progressEpoch?: string;
  /** SPEC-REPERTOIRE-READING §2.8 (owner Q10): the widest chord one hand reaches, in semitones — octave 12, 9th 14,
   *  10th 16 (absent = a 9th). A wider written chord may be spread or leave out an inner note (piece/accept.ts). Synced. */
  handSpan?: 12 | 14 | 16;
  /** Per connected device (owner 2026-11-24, storage/deviceProfiles.ts): each MIDI input's sound choice, latency and
   *  touch; each microphone's latency; each audio output's tap latency and latency mode. Never leaves this device. */
  perDevice?: import('./deviceProfiles').PerDevice;
}

/**
 * Preferences that belong to THIS device (owner 2026-11-24: "play through the app or the keyboard" and the timing
 * calibration kept coming back wrong): they are never pushed to the cloud, never taken from a cloud copy (another
 * device's or an older one), and they survive every fresh start. One list for push, pull and fresh start.
 */
export const DEVICE_SETTINGS: readonly (keyof Settings)[] = [
  'voiceConsent', 'keepAwake', 'voices', 'haptics', 'textScale', 'volume',
  'tapLatencyMs', 'midiLatencyMs', 'midiBiasMs', 'micLatencyMs', 'latencyRoutes', 'drillCal', 'audioLatency', 'soundQuality', 'pianoDetail',
  'midiInput', 'midiPref', 'midiDevice', 'midiOctave', 'midiPedalInvert', 'midiGuitarChannels', 'midiBendRange', 'midiSound', 'midiSoundAsked', 'midiVolume', 'midiCurve',
  'audioOutput', 'computerKeys', 'micDeviceId', 'headphones', 'drumKit', 'perDevice', 'fingeringVoice', 'practiceCapture', 'countInBars',
  'chartExtensions', 'showNotesBy', 'txColoursLive', 'improvKeys',
];

/** The cloud copy over this device's settings: the person's keys from the cloud, every device key stays as it is here. */
export function mergeCloudSettings(local: Settings, remote: Partial<Settings>, purchases: Purchase[] | undefined, epoch: string): Settings {
  const next = migrateSettings({ ...local, ...withoutDeviceSettings(remote), purchases, progressEpoch: epoch });
  const keep = next as unknown as Record<string, unknown>;
  for (const k of DEVICE_SETTINGS) {
    if (local[k] === undefined) delete keep[k];
    else keep[k] = local[k];
  }
  // SPEC-LEVEL-TEST §5.3: an answered re-test card keeps the later time per course (a stale push never brings it back)
  for (const [c, cs] of Object.entries(local.courseStart ?? {})) {
    const mine = cs?.retestOfferAt;
    const theirs = next.courseStart?.[c as keyof NonNullable<Settings['courseStart']>]?.retestOfferAt;
    if (mine && (!theirs || mine > theirs)) next.courseStart = { ...(next.courseStart ?? {}), [c]: { ...(next.courseStart?.[c as keyof NonNullable<Settings['courseStart']>] ?? {}), retestOfferAt: mine } };
    // (the return offer: the later gap's answer stays, comeback.ts)
    const gapMine = cs?.returnOfferFor;
    const gapTheirs = next.courseStart?.[c as keyof NonNullable<Settings['courseStart']>]?.returnOfferFor;
    if (gapMine && (!gapTheirs || gapMine > gapTheirs)) next.courseStart = { ...(next.courseStart ?? {}), [c]: { ...(next.courseStart?.[c as keyof NonNullable<Settings['courseStart']>] ?? {}), returnOfferFor: gapMine } };
  }
  // SPEC-COURSE-ENTRY §2.5: a course's start stamps move forward only; the pending entry goes by its time (an expired one,
  // or one whose course is already added, is dropped); a course's own values join field by field (the cloud's value wins)
  next.courseStart = mergeCourseStart(local.courseStart, next.courseStart);
  const entry = mergeEntry(local.courseEntry, remote.courseEntry, next.courses);
  next.courseEntry = entry && !entryExpired(entry, new Date()) ? entry : null;
  if (local.courseSet || remote.courseSet) {
    const set: CourseSetMap = { ...(local.courseSet ?? {}) };
    for (const [c, v] of Object.entries(next.courseSet ?? {}) as [CourseId, CourseSet | undefined][]) set[c] = { ...(local.courseSet?.[c] ?? {}), ...(remote.courseSet?.[c] ?? v ?? {}) };
    next.courseSet = set;
  }
  // the learning-rate book joins (both devices' events), never one copy over the other (never-lose-progress)
  const rates = mergeRateBooks(local.learnerRates, remote.learnerRates);
  if (rates) next.learnerRates = rates;
  // the tunes take stores join (every take and count once), never one copy over the other (never-lose-progress)
  const tunes = mergeTuneMaps(local.tunes, remote.tunes);
  if (tunes) next.tunes = tunes;
  return next;
}

/** The settings without this device's own keys (what is pushed to, and taken from, the cloud). */
export function withoutDeviceSettings<T extends Partial<Settings>>(s: T): T {
  const out = { ...s };
  for (const k of DEVICE_SETTINGS) delete (out as Record<string, unknown>)[k];
  return out;
}

export const SETTINGS_VERSION = 2;

/** The instrument when the player never chose one: the recorded grand (the synth piano plays until it loads). */
export const DEFAULT_SOUND = 'grand';

/** Bumped when every tester starts over (storage/freshStart.ts). */
export const PROGRESS_EPOCH = '2026-11-24';

export const DEFAULT_SETTINGS: Settings = {
  version: SETTINGS_VERSION,
  progressEpoch: PROGRESS_EPOCH,
  mode: 'voice',
  uiLang: 'en',
  inputLang: 'en',
  outputLang: 'en',
  naming: 'auto',
  voiceGender: 'any',
  voices: { he: null, en: null },
  reducedMotion: null,
  voiceConsent: false,
  reminderHour: 19,
  seenVersion: null,
  tapLatencyMs: 0,
  timedScoring: null,
  firstUseAt: null,
};

/** Effective note naming for a channel in a given language. */
export function namingFor(pref: NamingPref, lang: 'he' | 'en'): Naming {
  if (pref !== 'auto') return pref;
  if (lang === 'he') return 'solfege';
  // a translated locale runs on English: "auto" follows the locale (es, pt, fr, it: Do Re Mi; docs/SPEC-I18N.md §3)
  return localeInfo(activeLocale()).naming === 'solfege' && activeLocale() ? 'solfege' : 'letter';
}

/** How spoken note names are read in the answer language: the player's choice, else the language's own convention
 *  (German letters use H for B and B for B♭). Hebrew and English keep namingFor. */
export function inputNamingFor(pref: NamingPref, input: LocaleCode): Naming | 'german' {
  if (input === 'he' || input === 'en') return namingFor(pref, input);
  const own = localeInfo(input).naming;
  if (pref === 'solfege') return 'solfege';
  if (pref === 'letter') return own === 'german' ? 'german' : 'letter';
  return own;
}

/** The phone's / browser's language: Hebrew when any preferred language is Hebrew (he, or the old code iw), else English. */
export function browserLang(nav: { languages?: readonly string[]; language?: string } | undefined = typeof navigator !== 'undefined' ? navigator : undefined): 'he' | 'en' {
  const ls = [...(nav?.languages ?? []), nav?.language ?? ''];
  return ls.some((l) => /^(he|iw)(-|_|$)/i.test(l)) ? 'he' : 'en';
}

/** v1 stored only first-run defaults (Hebrew + letters); move them to the v2 defaults. */
export function migrateSettings(raw: Partial<Settings> | undefined): Settings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  if (!raw.version || raw.version < 2) {
    return { ...DEFAULT_SETTINGS, mode: raw.mode ?? DEFAULT_SETTINGS.mode, voiceConsent: raw.voiceConsent ?? false, reducedMotion: raw.reducedMotion ?? null };
  }
  const s = migrateCourseSettings(migrateLeaveOut(migrateMidiPref(migrateBassTuning({ ...withCourses({ ...DEFAULT_SETTINGS, ...raw, voices: { ...DEFAULT_SETTINGS.voices, ...(raw.voices ?? {}) } }) }))));
  return LOCALES.some((l) => l.code === s.inputLang) ? s : { ...s, inputLang: DEFAULT_SETTINGS.inputLang };
}

/** A stored settings object before migrateCourseSettings (the legacy global fields still on it). */
type LegacySettings = Settings & LegacyCourseFields;
/** SPEC-DAILY-ALLOCATION §8 / PM M9, owner 2026-12-03: topics cannot be left out, only modes and hardware. An old
 *  `pathLeaveOut` is retired once: a `voice` entry (it meant "no singing") becomes `noSing: true`, every other area
 *  entry is dropped; an old `pathHidden` (topics hidden from the path) is dropped too. Nothing else changes. */
export function migrateLeaveOut(s: Settings): Settings {
  const old = s as LegacySettings & { pathLeaveOut?: unknown; pathHidden?: unknown };
  if (old.pathLeaveOut === undefined && old.pathHidden === undefined) return s;
  const { pathLeaveOut, pathHidden: _hidden, ...rest } = old;
  return (Array.isArray(pathLeaveOut) && pathLeaveOut.includes('voice') ? { ...rest, noSing: true } : rest) as Settings;
}

/** The legacy global fields SPEC-COURSE-ENTRY §3.4 (v0.2) moves into each course (read here only). */
type LegacyCourseFields = { goal?: string; pathMode?: import('../engine/workout2').PathMode; noSing?: boolean; noMic?: boolean; pathPacks?: Pack[]; jazzFocus?: CourseId[] };
/** The course whose extras are the path's packs and which has exam prep (its row lists examPrep: Ear). */
const packCourse = (): CourseId => (Object.keys(COURSE_DEFS) as CourseId[]).find((c) => (COURSE_DEFS[c].settings as readonly string[]).includes('examPrep'))!;
/** Owner 2026-12-18: drop `goal` from every course's own values (the setting is deleted). */
function dropCourseGoals(s: Settings): Settings {
  const cs = s.courseSet as Record<string, Record<string, unknown>> | undefined;
  if (!cs || !Object.values(cs).some((v) => v && 'goal' in v)) return s;
  const out: Record<string, Record<string, unknown>> = {};
  for (const [c, v] of Object.entries(cs)) {
    const { goal: _g, ...keep } = v ?? {};
    if (Object.keys(keep).length) out[c] = keep;
  }
  return { ...s, courseSet: out as Settings['courseSet'] };
}
/** The Ear extra a legacy goal meant (the goal ids differ from the extra ids for the producer). */
const GOAL_EXTRA: Record<string, Pack> = { jazz: 'jazz', maqam: 'maqam', producer: 'production' };

/**
 * SPEC-COURSE-ENTRY §3.4 (v0.2), once and idempotent: the global goal, path mode, left-out modes, packs and jazz-focus list
 * become each course's own values, keeping today's effective behaviour:
 * - goal (owner 2026-12-18: the goal setting is deleted): exam → Ear exam prep (unless set); jazz / maqam / producer →
 *   that Ear extra (content the goal used to add); any other value is dropped. A per-course goal is dropped too;
 * - pathMode → each of my courses; noSing / noMic → each of my courses whose row lists the mode;
 * - pathPacks → the Ear extras (the jazz pack is never a lock, so it is not carried: the Ear jazz extra is jazz focus);
 *   when only a goal or the focus adds an extra, the extras start from the old background defaults so the packs stay;
 * - the jazz-focus list (and the Ear's old style focus): Ear → its jazz extra; another course → jazz as its chosen main
 *   style (when none was chosen) and first among its tracks when it offers jazz.
 * A value a course already holds is never overwritten. The legacy keys are then removed.
 */
export function migrateCourseSettings(s0: Settings): Settings {
  // owner 2026-12-18: a per-course goal left by an earlier build of this migration is dropped
  const s = dropCourseGoals(s0);
  const old = s as Settings & LegacyCourseFields;
  const ear = packCourse();
  const earStyle = s.styleFocus?.[ear];
  if (old.goal === undefined && old.pathMode === undefined && old.noSing === undefined && old.noMic === undefined && old.pathPacks === undefined && old.jazzFocus === undefined && !earStyle) return s;
  const { goal, pathMode, noSing, noMic, pathPacks, jazzFocus, ...rest } = old;
  const out = rest as Settings;
  const mine = ((s.courses?.length ? s.courses : [s.activeCourse ?? ear]) as CourseId[]).filter((c) => !!COURSE_DEFS[c]);
  const set: CourseSetMap = { ...(s.courseSet ?? {}) };
  const put = (c: CourseId, p: CourseSet) => (set[c] = { ...p, ...(set[c] ?? {}) });
  const tracks: Partial<Record<CourseId, CourseTracks>> = { ...(s.courseTracks ?? {}) };
  const styleFocus = { ...(s.styleFocus ?? {}) };
  // the Ear extras: the stored packs, else (only when something adds one) the old background defaults
  const plays = [...((s.intake as { plays?: string[] } | null | undefined)?.plays ?? []), ...(s.midiInput ? ['keys'] : []), ...(s.instrument && !['voice', 'C', 'Bb', 'Eb', 'F'].includes(s.instrument) ? [s.instrument] : [])];
  const offeredExtra = (t: string) => (COURSE_DEFS[ear].extras as readonly string[]).includes(t);
  let extras: Pack[] | undefined = (tracks[ear]?.extras as Pack[] | undefined) ?? pathPacks?.filter((p) => p !== 'jazz' && offeredExtra(p));
  const addExtra = (t: Pack) => {
    extras ??= defaultPacks(s.track ?? 'hobby', plays).filter((p) => p !== 'jazz' && offeredExtra(p));
    if (!extras.includes(t)) extras = [...extras, t];
  };
  // the goal
  if (goal === 'exam') {
    if (out.examPrep === undefined) out.examPrep = true;
  } else if (goal && GOAL_EXTRA[goal]) addExtra(GOAL_EXTRA[goal]);
  // the path mode and the left-out modes
  for (const c of mine) {
    const answers = COURSE_DEFS[c].answers as readonly string[];
    put(c, { ...(pathMode ? { pathMode } : {}), ...(noSing && answers.includes('sing') ? { noSing } : {}), ...(noMic && answers.includes('mic') ? { noMic } : {}) });
    if (set[c] && !Object.keys(set[c]!).length) delete set[c];
  }
  // jazz focus (as jazzFold.jazzFocusOn read it before: a stored style focus first, else the list)
  if (earStyle ? earStyle.main === 'jazz' : !!jazzFocus?.includes(ear)) addExtra('jazz');
  delete styleFocus[ear];
  for (const c of jazzFocus ?? []) {
    if (c === ear || !COURSE_DEFS[c] || styleFocus[c]) continue;
    styleFocus[c] = { main: 'jazz', also: [] };
    const r = tracks[c];
    if (r && (COURSE_DEFS[c].tracks as readonly string[]).includes('jazz')) tracks[c] = { ...r, tracks: ['jazz', ...r.tracks.filter((t) => t !== 'jazz')] };
  }
  if (extras) tracks[ear] = { ...(tracks[ear] ?? { tracks: [], electives: [] }), extras: extras as CourseTracks['tracks'] };
  if (Object.keys(set).length) out.courseSet = set;
  if (Object.keys(tracks).length) out.courseTracks = tracks;
  if (Object.keys(styleFocus).length) out.styleFocus = styleFocus;
  else delete out.styleFocus;
  return out;
}

/** SPEC-INPUT-SOURCE §3.1: the old MIDI on/off becomes the three-way preference once (true → auto, false → mic only,
 *  never set → auto). The old key stays as it was (read-only from now on). */
export function migrateMidiPref(s: Settings): Settings {
  if (s.midiPref) return s;
  return { ...s, midiPref: s.midiInput === false ? 'mic' : 'auto' };
}

/** Is this the id of a tuning of a bass-line neck (fretboard.ts: bass, bass5, bass6, bass-dropd, bass-fretless, upright)? */
const tunesBassLine = (id: string | undefined): boolean => {
  const tu = tuningById(id);
  return tu.id === id && profileOf(tu.instrument).bassLine;
};

/** 0.64 (B12): a bass tuning saved in the shared 	uning key moves to assTuning; the guitar keeps its own. */
export function migrateBassTuning(s: Settings): Settings {
  if (!tunesBassLine(s.tuning)) return s;
  const { tuning, ...rest } = s;
  return { ...rest, bassTuning: s.bassTuning ?? tuning };
}

/** The player's bass tuning (the new key, else an old bass value still in 	uning). */
export function bassTuningOf(s: Pick<Settings, 'bassTuning' | 'tuning'>): string | undefined {
  return s.bassTuning ?? (tunesBassLine(s.tuning) ? s.tuning : undefined);
}

/** The neck games and pictures draw (final bass check): the bass course → the player's bass tuning, else the guitar's. */
export function neckTuningOf(s: Pick<Settings, 'bassTuning' | 'tuning' | 'activeCourse'>): string | undefined {
  const p = courseProfile(s.activeCourse, { bassTuning: bassTuningOf(s) });
  return p?.bassLine ? (bassTuningOf(s) ?? p.neck?.tuning) : s.tuning;
}

/** Does the player play an instrument with key cells (a keyboard, a guitar, a bass): the open course's, one of their other courses',
 *  or one they told us of? */
const playsAKeyInstrument = (s: Settings): boolean => keyCellsOf(s.activeCourse, [...(s.intake?.plays ?? []), ...(s.courses ?? [])]) !== null;

/** The instrument the screens assume: an instrument course decides (keys / guitar / bass), else the profile's. */
export function courseInstrumentOf(s: Pick<Settings, 'instrument' | 'activeCourse'>): Settings['instrument'] {
  const c = s.activeCourse;
  return courseProfile(c)?.keySession ? (c as Settings['instrument']) : s.instrument;
}

/** 0.61 (SPEC-COURSES): a player from before courses gets them from the goal and instruments they chose; the mixed
 *  path's facts stay with the course that matches the goal (the active one). Nothing is lost. */
export function withCourses(s0: Settings): Settings {
  const s1 = s0 as LegacySettings;
  // 0.67: the old "Exams" course → the Ear course with exam prep on (engine/courses.ts migrateExamCourse).
  // SPEC-JAZZ-FOLD: the old "Jazz & improv" course → Ear (and the instrument courses) in jazz focus, progress merged.
  const s = migrateExamCourse(migrateJazzCourse(s0));
  if (s.courses?.length && s.activeCourse) return s;
  const plays = [...((s.intake as { plays?: string[] } | null | undefined)?.plays ?? []), ...(s.instrument && !['voice', 'C', 'Bb', 'Eb', 'F'].includes(s.instrument) ? [s.instrument] : [])];
  const { courses, active, examPrep, jazzFocus } = coursesFromProfile(s1.goal as Parameters<typeof coursesFromProfile>[0], plays);
  return { ...s, courses: s.courses?.length ? s.courses : courses, activeCourse: s.activeCourse ?? active, ...(examPrep && s.examPrep === undefined ? { examPrep } : {}), ...(jazzFocus && s1.jazzFocus === undefined ? { jazzFocus: ['ear' as const] } : {}) } as Settings;
}

export const emptyProgress = (): Progress => ({
  version: PROGRESS_VERSION,
  xp: 0,
  applied: [],
  lessons: {},
  history: [],
  review: [],
});

/** Local calendar day, YYYY-MM-DD (streaks follow the player's local midnight). */
export interface DailyRecord {
  points: number;
  text: string;
  /** What was answered (for the server leaderboard; uploaded once signed in). */
  answers?: (string | null)[];
  times?: (number | null)[];
  submitted?: boolean;
  /** The daily band played (absent = soft, the set from before bands). */
  band?: DailyBand;
}

/** A review-queue item with a Leitner box: due again after 0, 1, 3, 7, 16, 35 days (spaced repetition). */
export interface ReviewEntry {
  lessonId?: string;
  questionId: string;
  key: string;
  answer: Answer;
  addedAt: string;
  /** On-time correct recalls since the last miss (0 = just missed, due now). Absent on old data = 0. */
  box?: number;
  /** ISO time it is due again. Absent = addedAt. */
  due?: string;
  /** FSRS memory (src/engine/fsrs.ts): stability (days), difficulty, last review. Absent on old (Leitner) entries. */
  s?: number;
  d?: number;
  last?: string;
  lapses?: number;
}
/** The old Leitner intervals: now only used to migrate a box-only entry (its box interval becomes the stability). */
export const REVIEW_INTERVAL_DAYS = [0, 1, 3, 7, 16, 35];
/** An item leaves the queue once its next FSRS gap would pass this many days (learned). */
export const REVIEW_GRADUATE_DAYS = 35;
/** A review entry as an FSRS card; a box-only entry migrates (its box interval becomes the stability). */
export function reviewCard(e: ReviewEntry): FsrsCard {
  if (typeof e.s === 'number' && typeof e.d === 'number') return { s: e.s, d: e.d, last: e.last ?? e.addedAt, reps: e.box ?? 0, lapses: e.lapses ?? 0 };
  const box = Math.max(0, Math.min(REVIEW_INTERVAL_DAYS.length - 1, e.box ?? 0));
  const iv = REVIEW_INTERVAL_DAYS[box];
  const last = e.due ? new Date(new Date(e.due).getTime() - iv * 86400000).toISOString() : e.addedAt;
  return fromLeitner(iv, last, box);
}
const cardFields = (c: FsrsCard) => ({ s: Math.round(c.s * 1000) / 1000, d: Math.round(c.d * 1000) / 1000, last: c.last, lapses: c.lapses });
export const reviewDue = (e: ReviewEntry) => e.due ?? e.addedAt;
export const dueReviews = (items: ReviewEntry[], now: Date) => items.filter((e) => new Date(reviewDue(e)).getTime() <= now.getTime());

/**
 * Spaced repetition (FSRS since 2026-11-12): a first-try correct recall when due is graded "good" and waits until recall
 * is predicted to fall to 90 %; once that gap passes REVIEW_GRADUATE_DAYS the tag leaves the queue. A miss is graded
 * "again" (its memory lapses, it is due now).
 */
export function scheduleReview(items0: ReviewEntry[], correctTags0: Set<string>, missed0: ReviewEntry[], at: string): ReviewEntry[] {
  // SPEC-SUNG-TIME review fix 2: old slowed srun keys join their level's full-speed key (history rebuilds included)
  const items = mergeRunReviewKeys(items0);
  const missed = mergeRunReviewKeys(missed0);
  const correctTags = new Set([...correctTags0].map(canonicalRunTag));
  const missedKeys = new Set(missed.map((m) => m.key));
  const prevByKey = new Map(items.map((e) => [e.key, e]));
  const out: ReviewEntry[] = [];
  for (const e of items) {
    if (missedKeys.has(e.key)) continue; // replaced by the new miss below
    if (!correctTags.has(e.key)) {
      out.push(e);
      continue;
    }
    // Only promote when it was due (an early correct answer does not skip a box).
    if (new Date(reviewDue(e)).getTime() > new Date(at).getTime()) {
      out.push(e);
      continue;
    }
    const c = fsrsReview(reviewCard(e), 3, at);
    const days = nextInterval(c.s, undefined, 3650);
    if (days > REVIEW_GRADUATE_DAYS) continue; // learned
    out.push({ ...e, box: (e.box ?? 0) + 1, due: new Date(new Date(at).getTime() + days * 86400000).toISOString(), ...cardFields(c) });
  }
  const lapsed = missed.map((m) => {
    const prev = prevByKey.get(m.key);
    const c = prev ? fsrsReview(reviewCard(prev), 1, at) : fsrsInit(1, at);
    return { ...m, box: 0, due: at, ...cardFields(c) };
  });
  return [...out, ...lapsed].slice(-80);
}

export function localDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** SPEC-SUNG-TIME §16.1 / §18.1: a run sung below tempo (a tempo-ladder rung, the workshop's 60 / 80 %). */
const slowedRun = (q: Question | undefined) => q?.kind === 'sing-run' && !!q.run.slowed;

export function resultFromSession(s: SessionState, sessionId: string, now: Date): LessonResult {
  // A slowed run never reaches the rating, the sequences row, the mistakes or the review queue (§16.1): filtered here,
  // since progress is rebuilt from the stored results.
  const missed = s.records
    .map((r, i) => ({ r, q: s.lesson.questions[i] }))
    .filter(({ q }) => !slowedRun(q))
    .filter(({ r }) => r.outcome === 'revealed' || r.outcome === 'correct-retry')
    .map(({ r, q }) => ({ questionId: q.id, key: questionTag(q), answer: q.answer, given: r.attempts.map((a) => a.answer) }));
  const items = s.records
    .map((r, i) => ({ r, q: s.lesson.questions[i] }))
    .filter(({ r, q }) => r.attempts.length > 0 && !slowedRun(q)) // skipped / never answered → not rated
    .map(({ r, q }) => {
      const o = outcomeOf(r, s.timed ?? false);
      const k = o.correctOn ?? 1;
      return {
        id: `${sessionId}:${q.id}`,
        skill: questionSkill(q),
        difficulty: q.difficulty,
        correct: r.attempts[0].correct,
        tag: questionTag(q),
        tags: compactTags(questionTags(q)),
        // Graded rating score: accuracy × attempts (guess-corrected) × time × replays (spec J.6).
        score: Math.round(ratingScore(q, o) * 1000) / 1000,
        timeMs: o.attempts[k - 1]?.timeMs ?? null,
      };
    })
    // Sung passages from memory also measure melodic memory (spec P.9): the right notes, less for every
    // extra listen to the reference (replays).
    .concat(
      s.records
        .map((r, i) => ({ r, q: s.lesson.questions[i] }))
        .filter(({ r, q }) => (q.kind === 'sing-seq' || q.kind === 'sing-run') && r.attempts.length > 0 && !slowedRun(q))
        .map(({ r, q }) => {
          const o = outcomeOf(r, s.timed ?? false);
          const acc = Math.max(0, ...o.attempts.map((a) => a.accuracy));
          const score = Math.round(acc * memoryFactor(o.replays) * 1000) / 1000;
          return { id: `${sessionId}:${q.id}:mem`, skill: 'sequences' as const, difficulty: q.difficulty, correct: score >= 0.6, tag: questionTag(q), score, timeMs: null, tags: undefined };
        }),
    )
    // Rhythm reading also measures rhythmic precision (spec G.1), on attempts whose pattern was right.
    .concat(
      s.records
        .map((r, i) => ({ r, q: s.lesson.questions[i] }))
        .filter(({ r, q }) => q.kind === 'rhythm-read' && r.attempts[0]?.correct && r.attempts[0].precision !== undefined)
        .map(({ r, q }) => ({
          id: `${sessionId}:${q.id}:timing`,
          skill: 'timing' as const,
          difficulty: q.difficulty,
          correct: (r.attempts[0].precision ?? 0) >= 0.5,
          tag: questionTag(q),
          score: Math.round((r.attempts[0].precision ?? 0) * 1000) / 1000,
          timeMs: null,
          // One time engine (owner 2026-12-09): passed on the first try through a click that isn't full (gaps, 2&4,
          // clicks that stop …) = the inner clock held — the timing/gap evidence drillEvents writes for drills.
          tags: q.kind === 'rhythm-read' && activityInnerClock(readClick(q), true) ? compactTags([{ skill: 'timing', sub: 'timing/gap', w: 1 }]) : undefined,
        })),
    );
  const result: LessonResult = {
    lessonId: s.lesson.id,
    lessonVersion: s.lesson.version,
    sessionId,
    completedAt: now.toISOString(),
    firstTry: s.records.filter((r) => r.outcome === 'correct').length,
    total: s.records.length,
    // SPEC-LEVEL-TEST-ADAPTIVE owner decision 2026-12-18 (2), superseding BADGES D18 here: every test answer earns the
    // practice XP; the fixed bonus stays the separate `test-xp` row
    xp: s.xp,
    missed,
    items,
  };
  // the bonus only on a whole-course test (an area test of the Ear course is partial)
  const ltScope = (s.lesson as { placementScope?: { kind: string } }).placementScope;
  if (s.lesson.id === 'placement' && ltScope && ltScope.kind !== 'course') result.partialTest = true;
  // Find my level (SPEC-LEVEL-TEST-ADAPTIVE §6.1): each skill's rating is SET from its placed tier.
  if (s.lesson.id === 'placement' && s.lesson.version >= 4) {
    const sets = earTestResults(s).map((x) => ({ id: `${sessionId}:place:${x.skill}`, skill: x.skill, difficulty: x.rating, correct: x.tier !== null, tag: `place:${x.skill}`, set: x.rating, ...(x.n !== undefined ? { setN: x.n } : {}), ...(x.fast ? { fast: x.fast } : {}), low: x.low, asked: x.asked }));
    result.items = [...(result.items ?? []), ...sets];
  }
  if (s.lesson.id === 'weekly-puzzle') {
    const qid = s.lesson.questions[0].id; // "<week>-<band>"
    const cut = qid.lastIndexOf('-');
    result.puzzle = { week: qid.slice(0, cut), band: qid.slice(cut + 1), medal: medalFor(s.records[0].outcome) };
  }
  return result;
}

/** SPEC-TEACHER-VIEW §4.2 step 0b / §4.2.1: the level-test facts a row sets (complete `test` rows; `test-xp` rewards).
 *  Legacy unparsed rows count as complete: `placement` always for Ear, `technique-test` by the row's local course. */
function testFields(p: Progress, r: LessonResult, kind: ReturnType<typeof resultKind>): Pick<Progress, 'testsDone' | 'testsAt' | 'lastTestXpAt'> {
  if (r.lessonId === 'test-xp') {
    const c = normCourse(/^testxp-([a-z]+)-/.exec(r.sessionId)?.[1] ?? r.course);
    if (!c) return {};
    const prev = p.lastTestXpAt?.[c];
    return { lastTestXpAt: { ...(p.lastTestXpAt ?? {}), [c]: prev && prev > r.completedAt ? prev : r.completedAt } };
  }
  if (kind !== 'test') return {};
  const t = testOf(r.sessionId);
  const course = t ? t.course : r.lessonId === 'placement' ? 'ear' : normCourse(r.course);
  if (!course || (t && !t.complete)) return {};
  const prev = p.testsAt?.[course];
  return { testsDone: { ...(p.testsDone ?? {}), [course]: true }, testsAt: { ...(p.testsAt ?? {}), [course]: prev && prev > r.completedAt ? prev : r.completedAt } };
}

/**
 * Pure, idempotent application of a completed result. It only appends to `history`: the keep-until-confirmed trim runs
 * in the store's sections (`trimHistory`), so `rebuildProgress` stays pure (SPEC-TEACHER-VIEW §4.2). A `test` row (A-PM-3
 * step 0b) keeps the row, the lesson entry, `applied`, placement's set events and unlocks and the level-test facts, and
 * skips stats, session stats, XP, the streak, the review queue and the snapshot; its events carry `test: true`.
 */
export function applyResult(p: Progress, r: LessonResult, now: Date): Progress {
  const eventId = `complete:${r.sessionId}`;
  if (p.applied.includes(eventId)) return p;
  const kind = resultKind(r.sessionId, r.lessonId);
  const isTest = kind === 'test';
  const prev = p.lessons[r.lessonId];
  const at = r.completedAt;
  const setAt = new Date(new Date(at).getTime() + 1).toISOString();
  // PM §3A.1: every event carries its source (lesson / drill pass the allow-list; game, chart, mysong never do)
  const src0 = srcOfResult(r.sessionId, r.lessonId);
  const tf = { ...(isTest ? { test: true as const } : {}), ...(src0 ? { src: src0 } : {}) };
  const newEvents: RatingEvent[] = (r.items ?? []).map((it) => (it.set !== undefined ? { id: it.id, skill: it.skill, difficulty: it.difficulty, correct: it.correct, set: it.set, ...(it.setN !== undefined ? { setN: it.setN } : {}), ...(it.fast ? { fast: it.fast } : {}), ...(it.tags ? { tags: it.tags } : {}), ...tf, at: setAt } : { id: it.id, skill: it.skill, difficulty: it.difficulty, correct: it.correct, score: it.score, ...(it.tags ? { tags: it.tags } : {}), ...tf, at }));
  const cleared = new Set((r.items ?? []).filter((it) => it.correct).map((it) => it.tag));
  const puzzles = { ...(p.puzzles ?? {}) };
  // Only the first scored try at a week's puzzle counts; later plays are practice.
  if (r.puzzle && !puzzles[r.puzzle.week]) puzzles[r.puzzle.week] = { band: r.puzzle.band, medal: r.puzzle.medal, completedAt: at };
  const withEv: Progress = { ...p, ...withEvents(p, newEvents), puzzles };
  // Practice log (SPEC-0.48 §P1): its minutes are its duration — also after a cloud rebuild, which has no duration column.
  // The piece coach (`piece-*` `log:piece`) keeps its measured duration (TV §8, round 9 minor 2).
  const rd = isLog(r.lessonId) && !r.sessionId.startsWith('piece-') ? { ...r, durationMs: logMinutes(r) * 60000 } : r;
  const st = isTest ? {} : statsAfterResult(p, rd, ratingsOf(withEv));
  const withEvents2: Progress = { ...withEv, ...st };
  const unlocks = r.lessonId === 'placement' ? [...new Set([...(p.placementUnlocks ?? []), ...placementUnlocks(ratingsOf(withEvents2))])] : p.placementUnlocks;
  // 3c: an xpCounted row's own XP leaves the open take XP (its takes added it), in the same section
  const open = r.xpCounted && p.openTakeXp ? { openTakeXp: Math.max(0, p.openTakeXp - Math.max(0, r.xp)) } : {};
  // Owner 2026-12-01: a level test keeps the streak (its day counts) but adds no good session; owner 2026-12-18
  // (SPEC-LEVEL-TEST-ADAPTIVE decision 2): its answers earn the per-answer XP of any practice (an instrument test's rows
  // carry 0, their takes paid as they were played); the fixed bonus is the separate `test-xp` row.
  const kept = { stats: addSessionStats(p.stats, isTest ? { ...r, total: 0 } : r) };
  return {
    ...withEvents2,
    ...(unlocks ? { placementUnlocks: unlocks } : {}),
    ...(isTest ? {} : { snapshots: snapshot(withEvents2, now) }),
    xp: p.xp + (r.xpCounted ? 0 : r.xp),
    ...open,
    ...testFields(p, r, kind),
    // SPEC-LEVEL-TEST §6.2 / SPEC-PLACEMENT §9.5: placed Ear marks, own answers, quick-check passes and counts
    ...stepRowFields(p, r, isTest),
    applied: [...p.applied, eventId].slice(-500),
    lessons: {
      ...p.lessons,
      [r.lessonId]: {
        best: Math.max(prev?.best ?? 0, r.firstTry),
        completions: (prev?.completions ?? 0) + 1,
        lastAt: r.completedAt,
        ...(r.lessonId.startsWith('my-song-') && !isTest ? { share: mySongShare(prev?.share, r) } : prev?.share !== undefined ? { share: prev.share } : {}),
      },
    },
    // SPEC-BADGES §1.1: the rebuilt badge aggregates (skipped for test, self and reward rows)
    ...rowAggregates(p, r, kind),
    history: [...p.history, r],
    ...kept,
    // Spaced repetition: right first try → next box; a miss → box 0, due now. (Never for a level test.)
    review: isTest
      ? p.review
      : scheduleReview(
          p.review,
          cleared,
          r.missed.map((m) => ({ lessonId: r.lessonId, questionId: m.questionId, key: m.key, answer: m.answer, addedAt: r.completedAt })),
          r.completedAt,
        ),
  };
}

/** Lesson ids of game results (they carry a game's XP to the league, the daily goal and the course split). */
export const GAME_RESULT_PREFIX = 'game-';
export const isGameResult = (lessonId: string) => lessonId.startsWith(GAME_RESULT_PREFIX);

/**
 * A finished game at a tier (GAMES_TIERS_PLAN P1): the tier state moves (2 of the last 3 runs clear it, no
 * demotion), and the game's XP (× tier, at most 25; SPEC-XP Q5: no daily cap) is recorded as a result with the
 * course, so the weekly league, the daily goal ring and the per-course split see games. Pure and idempotent by `runId`.
 */
/** A ladder game's run (GameTierSpec.ladder): its level, stage and line from the run detail, else null. */
function ladderRun(game: string, detail: unknown): { level: number; stage: LadderStage; line: number } | null {
  const spec = tierSpec(game);
  const d = (detail && typeof detail === 'object' ? detail : {}) as Record<string, unknown>;
  if (!spec?.ladder || typeof d.level !== 'number' || !LADDER_STAGES.includes(d.stage as LadderStage)) return null;
  return { level: d.level, stage: d.stage as LadderStage, line: typeof d.line === 'number' ? d.line : 0 };
}

export function applyGameRun(
  p: Progress,
  run: { game: string; tier: DynName; score: number; detail?: unknown; runId: string; course?: import('../engine/courses').CourseId; pass?: boolean },
  now = new Date(),
): { progress: Progress; xp: number; cleared: DynName | null; pass: boolean } {
  const key = tierKey(run.game);
  const eventId = `complete:game:${run.runId}`;
  if (p.applied.includes(eventId)) return { progress: p, xp: 0, cleared: null, pass: false };
  const pass = run.pass ?? clearsRun(run.game, run.tier, run.score, run.detail);
  const at = now.toISOString();
  const runPart = run.detail && typeof run.detail === 'object' && typeof (run.detail as { part?: unknown }).part === 'string' ? (run.detail as { part: string }).part : undefined;
  const ladderOf = ladderRun(run.game, run.detail);
  // SPEC-SING-YOUR-LINE Q2: a ladder game's run moves its own levels and stages on the same record, never a pp–ff tier
  const { state, newlyCleared } = ladderOf
    ? (() => {
        const cur = p.gameTiers?.[key] ?? { cleared: null, recent: {}, best: {}, runs: 0 };
        const l = ladderAfterRun(cur.ladder, ladderOf.level, ladderOf.stage, pass, ladderOf.line);
        return { state: { ...cur, best: { ...cur.best, [run.tier]: Math.max(cur.best[run.tier] ?? 0, run.score) }, runs: cur.runs + 1, at, ladder: l.state }, newlyCleared: null };
      })()
    : afterRun(p.gameTiers?.[key], run.tier, pass, run.score, at, { part: runPart, needParts: tierSpec(run.game)?.tiers[run.tier]?.distinctParts });
  // SPEC-XP Q5 (owner 2026-12-19): the 100-a-day games cap is deleted; time and the repeat rule limit games
  const xp = gameXp(run.game, run.tier, run.score, run.detail);
  const tierRuns = [...(p.tierRuns ?? []), { game: key, tier: run.tier, pass, ...(newlyCleared ? { cleared: true } : {}), at, ...(run.course ? { course: run.course } : {}) }].slice(-60);
  let next: Progress = { ...p, gameTiers: { ...(p.gameTiers ?? {}), [key]: state }, tierRuns, ...(newlyCleared ? { lastTierClear: { game: key, tier: newlyCleared, at } } : {}) };
  if (xp > 0) {
    const d = (run.detail && typeof run.detail === 'object' ? run.detail : {}) as Record<string, unknown>;
    const answered = (typeof d.right === 'number' ? d.right : 0) + (typeof d.wrong === 'number' ? d.wrong : 0);
    // The server's plausibility checks: 1 ≤ total ≤ 50, xp ≤ 20 × total; first_try 0 keeps games out of "good
    // sessions" and perfect counts. The id matches the server's lesson-id pattern (lowercase words and dashes).
    const r: LessonResult = { lessonId: `${GAME_RESULT_PREFIX}${key}`, lessonVersion: 1, sessionId: `game:${run.runId}`.slice(0, 64), ...resultTag(), completedAt: at, firstTry: 0, total: Math.max(2, Math.min(50, answered || 2)), xp, missed: [], ...(run.course ? { course: run.course } : {}) };
    next = applyResult(next, r, now);
  }
  if (!next.applied.includes(eventId)) next = { ...next, applied: [...next.applied, eventId].slice(-500) };
  return { progress: next, xp, cleared: newlyCleared, pass };
}

/** TV §4.2.2 (M2): the retired Perform tab's local-only events (`<improv|read|guitar|clock>:<13 digits>`). Improvise's
 *  `improv:<course>:<kind>:<b36>` and the chart player's `improv:chart:<ms>` never match. */
export const PERFORM_EVENT_RE = /^(improv|read|guitar|clock):\d{13}$/;
/** The one-time local cleanup of those events (run in the startup section; idempotent). */
export function retirePerformEvents(p: Progress): Progress {
  const evs = p.ratingEvents ?? [];
  const kept = evs.filter((e) => !PERFORM_EVENT_RE.test(e.id));
  return kept.length === evs.length ? p : { ...p, ratingEvents: kept };
}

/** TV §4.2.2 the progression puzzle's row (pure; `recordPuzzleSolve`'s body). */
export const PUZZLE_XP = 20;
export function applyPuzzleSolve(p: Progress, pts: number, course: import('../engine/courses').CourseId | undefined, now: Date): Progress {
  if (!(pts > 0)) return p;
  const day = localDay(now);
  const sessionId = `game:prog-puzzle:${day.replace(/-/g, '')}`;
  if (p.applied.includes(`complete:${sessionId}`)) return p;
  const xp = PUZZLE_XP;
  const r: LessonResult = { lessonId: `${GAME_RESULT_PREFIX}prog-puzzle`, lessonVersion: 1, sessionId, ...resultTag(), completedAt: now.toISOString(), firstTry: 0, total: 2, xp, missed: [], items: [], ...(course ? { course } : {}) };
  return applyResult(p, r, now);
}

/** SPEC-BADGES F10: the chorus share that writes `chorus:<level>`. */
export const CHORUS_SHARE = 0.9;
/** SPEC-BADGES D05: evenness counts only from clean practice takes at ≥ this share of the target tempo. */
export const EVEN_TARGET_SHARE = 0.95;

/**
 * SPEC-BADGES D05 (`evenCvTarget`, rule `min`, in percent): a clean, hands-together piano practice take at ≥ 95 % of
 * the item's target tempo. The take's tempo is `m.bpm`, else the pass-log entry of this take. Drums and other
 * instruments never count (their items are `hands: 'RL'` too).
 */
export function evenCvWrites(st: import('../engine/drills/types').ItemState, m: { verdict: string; hands: string; cv: number | null; bpm?: number } | undefined): { key: string; v: number; at: string }[] {
  if (!m || m.verdict !== 'clean' || m.hands !== 'RL' || m.cv === null || !Number.isFinite(m.cv) || !st.targetBpm) return [];
  // the registry's legacy view (SPEC-COURSE-REGISTRY step 3): a piano family, not custom, not a lick (gap transcribeAsPianoEvenness)
  if (!familyOwner({ family: String(st.family), itemId: st.itemId }, { legacy: 'evenCv' })) return [];
  const log = st.passLog ?? [];
  const bpm = m.bpm ?? (log.length && log[log.length - 1].at === st.last ? log[log.length - 1].bpm : 0);
  if (!(bpm >= EVEN_TARGET_SHARE * st.targetBpm - 1e-9)) return [];
  const pct = m.cv <= 1 ? m.cv * 100 : m.cv;
  return [{ key: 'evenCvTarget', v: Math.round(pct * 100) / 100, at: st.last }];
}

/** SPEC-CLIMB-SYNC §5: a drill save built on an older revision than the stored item (a merge from another device came in
 *  after it was read) is merged onto the stored one — its own tempo and goal as the base, the rest the union. */
function staleWrite(stored: import('../engine/drills/types').ItemState | undefined, state: import('../engine/drills/types').ItemState): import('../engine/drills/types').ItemState {
  if (!stored) return state;
  if ((stored.rev ?? '') === (state.rev ?? '')) {
    // SPEC-BADGES §1.1: the lick stamp is carried forward from the stored copy (the earlier of the two, or whichever is set)
    const l = stored.lickClosedAt && (!state.lickClosedAt || stored.lickClosedAt < state.lickClosedAt) ? stored.lickClosedAt : undefined;
    return l ? { ...state, lickClosedAt: l } : state;
  }
  const m = mergeItem(state, stored, true);
  return stored.rev ? { ...m, rev: stored.rev } : m;
}

// ======================================================================= the keep-until-confirmed trim (TV §4.2)

/** The newest rows kept whatever their state, and the cap on rows the server has not confirmed (100 + 500). */
export const HISTORY_KEEP = 100;
export const UNCONFIRMED_MAX = 500;

/**
 * SPEC-TEACHER-VIEW §4.2: keeps the newest 100 rows, and never drops a row the server has not confirmed (nor refused) —
 * a signed-out or offline device keeps every row's XP and aggregates through sign-in. At most 500 unconfirmed rows stay
 * (the oldest beyond go, an accepted loss). A refused row is settled and leaves at the normal trim. Pure.
 */
export function trimHistory(p: Progress, confirmed: ReadonlySet<string>, refused: ReadonlySet<string>): Progress {
  const h = p.history;
  if (h.length <= HISTORY_KEEP) return p;
  const cut = h.length - HISTORY_KEEP;
  const open = (r: LessonResult) => !confirmed.has(r.sessionId) && !refused.has(r.sessionId);
  const newest = h.slice(cut);
  const room = Math.max(0, UNCONFIRMED_MAX - newest.filter(open).length);
  let older = h.slice(0, cut).filter(open);
  if (older.length > room) older = older.slice(older.length - room);
  if (older.length === cut) return p;
  return { ...p, history: [...older, ...newest] };
}

/**
 * SPEC-TEACHER-VIEW §4.2 `mergeSynced`, the pure part: `merged` (the sync's rebuild over `rows`, the server ∪ local row
 * set) folded with a fresh re-read of this device's progress, so nothing written while the sync was in flight is lost
 * and a repeated sync changes nothing. Steps: 1 extra rows (xpCounted false), 2 events by id, 3a replaced, 3b merged,
 * 3c XP with no row (`openTakeXp` + `granted`), 3d rebuilt (taken from `merged`). The caller trims.
 */
export function mergeSyncedPure(reRead: Progress, out: { rows: readonly LessonResult[]; merged: Progress }): Progress {
  // 1. rows this device wrote during the sync
  const have = new Set(out.rows.map((r) => r.sessionId));
  let m = out.merged;
  for (const r of reRead.history) if (r.completedAt >= PROGRESS_CUTOFF && !have.has(r.sessionId)) m = applyResult(m, r.xpCounted ? { ...r, xpCounted: false } : r, new Date(r.completedAt));
  // 2. rating events: merged's, plus the re-read's absent ids (never appended wholesale)
  const ids = new Set((m.ratingEvents ?? []).map((e) => e.id));
  const ratingEvents = [...(m.ratingEvents ?? []), ...(reRead.ratingEvents ?? []).filter((e) => !ids.has(e.id))];
  // 3b. merged with the functions rebuildProgress uses
  const days = [...new Set([...(m.stats?.days ?? []), ...(reRead.stats?.days ?? [])])].sort().slice(-800);
  const xpByDay: Record<string, number> = { ...(m.stats?.xpByDay ?? {}) };
  for (const [d, x] of Object.entries(reRead.stats?.xpByDay ?? {})) xpByDay[d] = Math.max(xpByDay[d] ?? 0, x);
  const selfDays = [...new Set([...(m.stats?.selfDays ?? []), ...(reRead.stats?.selfDays ?? [])])].sort().slice(-800);
  const stats = m.stats || reRead.stats ? { days, xpByDay, goodSessions: Math.max(m.stats?.goodSessions ?? 0, reRead.stats?.goodSessions ?? 0), ...(selfDays.length ? { selfDays } : {}) } : undefined;
  const snapshots = (reRead.snapshots?.length ?? 0) > (m.snapshots?.length ?? 0) ? reRead.snapshots : m.snapshots;
  const next: Progress = {
    ...m,
    ratingEvents,
    // 3a. true device-local copies
    games: reRead.games, daily: reRead.daily, ghosts: reRead.ghosts, tfBest: reRead.tfBest, bests: reRead.bests, vocal: reRead.vocal,
    lastTierClear: reRead.lastTierClear, pitchMemory: reRead.pitchMemory, gameKeys: reRead.gameKeys, gameTiers: reRead.gameTiers,
    tierRuns: reRead.tierRuns, granted: reRead.granted, openTakeXp: reRead.openTakeXp,
    // 3b.
    statsDays: mergeStatsDays(reRead.statsDays, m.statsDays),
    statsHours: mergeStatsHours(reRead.statsHours, m.statsHours),
    peaks: mergePeaks(reRead.peaks, m.peaks),
    counts: mergeCounts(reRead.counts, m.counts),
    records: mergeRecords(reRead.records, m.records),
    ranks: mergeRanks(reRead.ranks, m.ranks),
    badges: mergeBadgeLog(reRead.badges, m.badges),
    badgeFacts: mergeBadgeFacts(reRead.badgeFacts, m.badgeFacts),
    ratingBase: mergeBase(reRead.ratingBase, m.ratingBase),
    sessions: mergeSessions(reRead.sessions, m.sessions),
    sessionTotals: mergeSessionTotals(reRead.sessionTotals, m.sessionTotals),
    ...mergeRewards(reRead, m),
    puzzles: { ...(reRead.puzzles ?? {}), ...(m.puzzles ?? {}) },
    ...(snapshots ? { snapshots } : {}),
    ...(stats ? { stats } : {}),
    // 4. the drill items: the re-read holds every take and merge made since the sync read them (drillMerge runs in drillSync)
    drillItems: reRead.drillItems,
    // the `ax:` rows: union / max (axisRows.ts), so a row written during the sync survives and a repeat changes nothing
    axisRows: mergeAxisRows(reRead.axisRows, m.axisRows),
    // 3c. XP with no row
    xp: m.xp + Math.max(0, reRead.openTakeXp ?? 0) + Object.values(reRead.granted ?? {}).reduce((a, x) => a + (x > 0 ? x : 0), 0),
  };
  for (const k of Object.keys(next) as (keyof Progress)[]) if (next[k] === undefined) delete next[k];
  return next;
}

/** Results completed before this moment belong to the old path (storage/freshStart.ts re-exports it). */
// round 2 (owner 2026-11-24): the daily session, menus and screens changed; testers start again as new players,
// keeping their streak
export const PROGRESS_CUTOFF = '2026-11-24T18:45:00Z';

/** Device-local KV keys of the server's confirmations (TV §4.2; never in the progress object, never synced). */
const CONFIRMED_KEY = 'results.confirmedIds';
const REFUSED_KEY = 'results.refusedIds';

export class ProgressStore {
  constructor(private kv: KV) {}

  /** SPEC-CLIMB-SYNC §3.2 / TV §4.2: every progress write runs one at a time, in one FIFO chain. `updateProgress` asks
   *  for the lock with no await before it, so writes run first come, first served. */
  private drillChain: Promise<unknown> = Promise.resolve();
  private drillLock<T>(f: () => Promise<T>): Promise<T> {
    // TV §4.2 (round 9 minor 4): across tabs each section also holds the Web Lock `toneturn-progress` where the API
    // exists, so two tabs never interleave; the per-tab chain stays the fallback (and the in-tab order)
    const locks = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: { request<R>(name: string, cb: () => Promise<R>): Promise<R> } }).locks : undefined;
    const g = locks ? () => locks.request('toneturn-progress', f) : f;
    const run = this.drillChain.then(g, g);
    this.drillChain = run.catch(() => undefined);
    return run;
  }

  /** The server's confirmed and refused session ids (device-local; loaded once). */
  private settled: { confirmed: Set<string>; refused: Set<string> } | null = null;
  private async settledIds(): Promise<{ confirmed: Set<string>; refused: Set<string> }> {
    if (!this.settled) {
      const [c, r] = await Promise.all([this.kv.get<string[]>(CONFIRMED_KEY), this.kv.get<string[]>(REFUSED_KEY)]);
      this.settled = { confirmed: new Set(Array.isArray(c) ? c : []), refused: new Set(Array.isArray(r) ? r : []) };
    }
    return this.settled;
  }
  /** Record server confirmations (an accepted upload, or ids seen in a download) and constraint refusals. Pruned to the
   *  ids still in `history`, so both sets stay as small as the history. */
  async noteSettled(confirmed: readonly string[], refused: readonly string[] = []): Promise<void> {
    if (!confirmed.length && !refused.length) return;
    await this.drillLock(async () => {
      const s = await this.settledIds();
      for (const id of confirmed) {
        s.confirmed.add(id);
        s.refused.delete(id);
      }
      for (const id of refused) if (!s.confirmed.has(id)) s.refused.add(id);
      const p = await this.loadProgress();
      await this.persistSettled(p);
    });
  }
  private async persistSettled(p: Progress): Promise<void> {
    const s = await this.settledIds();
    const inHistory = new Set(p.history.map((r) => r.sessionId));
    for (const id of [...s.confirmed]) if (!inHistory.has(id)) s.confirmed.delete(id);
    for (const id of [...s.refused]) if (!inHistory.has(id)) s.refused.delete(id);
    await Promise.all([this.kv.set(CONFIRMED_KEY, [...s.confirmed]), this.kv.set(REFUSED_KEY, [...s.refused])]);
  }
  /** Session ids the server has refused (a constraint violation): the upload-only path skips them; runSync retries. */
  async refusedIds(): Promise<ReadonlySet<string>> {
    return (await this.settledIds()).refused;
  }
  private async trimmed(p: Progress): Promise<Progress> {
    if (p.history.length <= HISTORY_KEEP) return p;
    const s = await this.settledIds();
    return trimHistory(p, s.confirmed, s.refused);
  }

  /**
   * SPEC-TEACHER-VIEW §4.2: the one update function for every progress writer — read → `f` → trim → write inside the
   * lock, so two overlapping writers never lose each other's change. A listener fired inside `f` that calls
   * `updateProgress` again queues behind this section, and its read sees this write.
   */
  updateProgress(f: (p: Progress) => Progress | Promise<Progress>): Promise<Progress> {
    return this.drillLock(async () => {
      this.axisFromSync = false;
      const p = await this.loadProgress();
      const n0 = await f(p);
      if (n0 === p) return p;
      const next = await this.trimmed(n0);
      await this.kv.set('progress', next);
      // SM §4.8 phase 2b: every local writer's changed `ax:` rows go up with the drill sync (a pulled merge does not:
      // the sync itself decides what goes back)
      if (next.axisRows !== p.axisRows && !this.axisFromSync) safe(() => markDrillDirty(axisRowsChanged(p.axisRows, next.axisRows)), undefined);
      return next;
    });
  }
  /** Set inside a section by `mergeAxisRowsRemote` (one section at a time: the lock). */
  private axisFromSync = false;

  /**
   * SPEC-BADGES §2.2 / §2.3 / §2.6: `updateProgress` for a LOCAL writer — the writer's section, then, in the same
   * section, the badge facts its change implies (local-first into the `badgeFacts` cache) and the evidence ids; after
   * the write resolves, the evidence joins `badgeEvidence` and the changed facts are queued for the server. Merge paths
   * never use it (their evaluation is `'sync'`).
   */
  updateBadged(o: { chal?: boolean; device: string; now?: Date; writes?: { key: string; v: number; at: string }[]; evidence?: string[] }, f: (p: Progress) => Progress | Promise<Progress>): Promise<Progress> {
    let changed: string[] = [];
    let evidence: string[] = [];
    let facts: BadgeFacts | undefined;
    return this.updateProgress(async (p) => {
      const n = await f(p);
      if (n === p && !o.writes?.length) return p;
      const now = o.now ?? new Date();
      const w = localBadgeWrites(p, n, { chal: o.chal, device: o.device, now, writes: o.writes, evidence: o.evidence, streakDays, localDay });
      const a = applyLocalBadgeWrites(n, w.writes);
      changed = a.changed;
      evidence = [...w.evidence, ...a.evidence];
      facts = a.progress.badgeFacts;
      return a.progress;
    }).then((next) => {
      safe(() => addBadgeEvidence(evidence), undefined);
      safe(() => queueFacts(facts, changed), undefined);
      return next;
    });
  }

  /** SPEC-BADGES F10: a chorus (improvisation level) scored ≥ 0.9 writes `chorus:<level>` once (rule `first`), outside
   *  any `improvBest` comparison, so a stale remote best cannot block it. */
  async recordChorus(level: string | number, score: number, at = new Date().toISOString()): Promise<Progress> {
    if (!(score >= CHORUS_SHARE)) return this.loadProgress();
    const key = `chorus:${level}`.slice(0, 64);
    return this.updateBadged({ device: installId(), writes: [{ key, v: 1, at }] }, (p) => p);
  }

  /** SPEC-BADGES B7 (R03, D14): a clean whole-piece run from memory (score hidden) at or above the piece's target tempo
   *  writes `piece:<pieceId>` (v = the piece's bars, rule `first`) and `piecebpm:<pieceId>` (v = bpm, rule `max`) into
   *  the badgeFacts cache in its own section, with their `fact:` evidence, and queues the put. A shown-score run and the
   *  memo checklist never call it. Keys longer than 64 characters are refused by the server, so such a piece is not written. */
  async recordPieceMemory(pieceId: string, bars: number, bpm: number, at = new Date().toISOString()): Promise<Progress> {
    const key = `piece:${pieceId}`;
    const bkey = `piecebpm:${pieceId}`;
    if (!pieceId || bkey.length > 64 || !(bars > 0) || !(bpm > 0)) return this.loadProgress();
    return this.updateBadged({ device: installId(), writes: [{ key, v: Math.round(bars), at }, { key: bkey, v: Math.round(bpm), at }] }, (p) => p);
  }

  /** SPEC-SESSION-SUMMARY §9.3 (P06 Steady Piece): a piece's day run that beat its record writes `piecerun:<pieceId>`
   *  (v = days, rule `max`) with its `fact:` evidence, and queues the put. Runs under 3 days are not written (no tier). */
  async recordPieceRun(pieceId: string, days: number, at = new Date().toISOString()): Promise<Progress> {
    const key = `piecerun:${pieceId}`;
    if (!pieceId || key.length > 64 || !(days >= 3)) return this.loadProgress();
    return this.updateBadged({ device: installId(), writes: [{ key, v: Math.round(days), at }] }, (p) => p);
  }

  /** SPEC-BADGES §2.3: the server's rows folded into the cache (never a replace; the same prune as the server). */
  async mergePulledFacts(server: BadgeFacts, now = new Date()): Promise<Progress> {
    return this.updateProgress((p) => {
      const merged = pruneFacts(mergeBadgeFacts(p.badgeFacts, server), now);
      return JSON.stringify(merged ?? {}) === JSON.stringify(p.badgeFacts ?? {}) ? p : { ...p, badgeFacts: merged };
    });
  }

  /**
   * SPEC-TEACHER-VIEW §4.2 `mergeSynced({ rows, merged })`: `runSync`'s locked merge. `serverIds` (the downloaded ids
   * plus the ids accepted in this call) seed the confirmations before the trim; `refused` marks constraint refusals.
   */
  async mergeSynced(out: { rows: readonly LessonResult[]; merged: Progress; serverIds?: readonly string[]; refused?: readonly string[] }): Promise<Progress> {
    return this.drillLock(async () => {
      const reRead = await this.loadProgress();
      const s = await this.settledIds();
      for (const id of out.serverIds ?? []) {
        s.confirmed.add(id);
        s.refused.delete(id);
      }
      for (const id of out.refused ?? []) if (!s.confirmed.has(id)) s.refused.add(id);
      const next = trimHistory(mergeSyncedPure(reRead, out), s.confirmed, s.refused);
      await this.kv.set('progress', next);
      await this.persistSettled(next);
      return next;
    });
  }

  /**
   * SPEC-TEACHER-VIEW §4.2 `replaceProgress()`: the fresh start only. Every row at or after the cutoff is kept with its
   * XP; every older row, the drill items and everything else go; the streak and its days are kept (keepStreak).
   */
  async replaceProgress(keep: (p: Progress) => Progress, cutoff: string): Promise<Progress> {
    return this.drillLock(async () => {
      const reRead = await this.loadProgress();
      const kept = keep(reRead);
      const rows = reRead.history.filter((r) => r.completedAt >= cutoff);
      const rebuilt = rows.reduce((p, r) => applyResult(p, r.xpCounted ? { ...r, xpCounted: false } : r, new Date(r.completedAt)), emptyProgress());
      const rowDays = rows.filter((r) => streakKindOf(r) === 'measured').map((r) => localDay(new Date(r.completedAt)));
      const rowSelf = rows.filter((r) => streakKindOf(r) === 'self').map((r) => localDay(new Date(r.completedAt)));
      const days = [...new Set([...(kept.stats?.days ?? []), ...rowDays])].sort().slice(-800);
      const selfDays = [...new Set([...(kept.stats?.selfDays ?? []), ...rowSelf])].sort().slice(-800);
      const next: Progress = { ...rebuilt, drillItems: {}, stats: { days, goodSessions: rebuilt.stats?.goodSessions ?? 0, xpByDay: rebuilt.stats?.xpByDay ?? {}, ...(selfDays.length ? { selfDays } : {}) } };
      await this.kv.set('progress', next);
      return next;
    });
  }

  async loadProgress(): Promise<Progress> {
    const raw = await this.kv.get<Progress & { streak?: unknown }>('progress');
    if (!raw || raw.version !== PROGRESS_VERSION) return emptyProgress();
    // the stored streak counter is gone (one source: `streakDays` over the practice records); an old blob drops it
    const p: Progress = 'streak' in raw ? (({ streak: _gone, ...rest }) => rest)(raw) : raw;
    // SPEC-SUNG-TIME review fix 2: an old slowed srun review key joins its level's full-speed key
    const review = mergeRunReviewKeys(p.review ?? []);
    return p.review && review.length === p.review.length && review.every((e, i) => e === p.review[i]) ? p : { ...p, review };
  }

  async loadSettings(): Promise<Settings> {
    return this.settingsOp(() => this.loadSettingsNow());
  }

  private async loadSettingsNow(): Promise<Settings> {
    const raw = await this.kv.get<Partial<Settings>>('settings');
    // A first visit opens in the phone's language (owner 2026-11-19: most testers speak Hebrew).
    if (!raw) { const l = browserLang(); return { ...DEFAULT_SETTINGS, uiLang: l, inputLang: l, outputLang: l }; }
    return migrateSettings(raw);
  }

  /** Rate solo memory-game rounds (local; ids "g:<seed>:<turn>" so each round counts once). */
  async recordGameRounds(
    kind: 'melody' | 'rhythm',
    seed: number,
    log: { length: number; pass: boolean; memoryPass?: boolean; precision?: number | null; timingDifficulty?: number }[],
    now = new Date(),
    tier?: DynName,
  ): Promise<Progress> {
    const course = tier ? await this.course() : undefined;
    let wrote = false;
    const next = await this.updateBadged({ chal: true, device: installId(), now }, (p) => {
      const at = now.toISOString();
      const events: RatingEvent[] = [];
      log.forEach((x, i) => {
        // Memory: melodic → 'sequences'; rhythmic → 'rhythm' (judged with a lenient timing window).
        // A tiered run (GAMES_TIERS_PLAN): the tier's band, rising with the chain length inside it.
        events.push({
          id: `g:${kind}:${seed}:${i}`,
          skill: kind === 'melody' ? 'sequences' : 'rhythm',
          difficulty: tier ? tierDifficulty(tier, Math.max(0, x.length - 3), 6) : 760 + 70 * x.length,
          correct: kind === 'rhythm' && x.memoryPass !== undefined ? x.memoryPass : x.pass,
          src: 'game',
          at,
        });
        // Precision: only on rhythm rounds whose pattern was remembered, graded 0..1.
        if (kind === 'rhythm' && x.precision !== undefined && x.precision !== null) {
          events.push({ id: `g:timing:${seed}:${i}`, skill: 'timing', difficulty: x.timingDifficulty ?? 1000, correct: x.precision >= 0.5, score: x.precision, src: 'game', at });
        }
      });
      const have = new Set((p.ratingEvents ?? []).map((e) => e.id));
      const fresh = events.filter((e) => !have.has(e.id));
      if (!fresh.length) return p;
      const next0: Progress = { ...p, ...withEvents(p, fresh) };
      let n: Progress = { ...next0, ...statsAfterEvents(p, fresh, ratingsOf(next0)) };
      n.snapshots = snapshot(n, now);
      if (tier) {
        // The chain the player reached (the longest round remembered) is the tier rule's measure.
        const best = log.reduce((a, x) => ((kind === 'rhythm' && x.memoryPass !== undefined ? x.memoryPass : x.pass) ? Math.max(a, x.length) : a), 0);
        n = applyGameRun(n, { game: kind, tier, score: best, detail: { best, rounds: log.length }, runId: `${kind}-${seed}`, course }, now).progress;
      }
      wrote = true;
      return n;
    });
    if (wrote) safe(() => bookGameRun(kind, { right: log.filter((x) => x.pass).length, of: log.length, edge: !!tier }), undefined);
    return next;
  }

  /** The course the player is in (results and game XP carry it). */
  private async course(): Promise<import('../engine/courses').CourseId | undefined> {
    return (await this.loadSettings()).activeCourse;
  }

  /** Best score of a 0.38 game (spec AE §8), plus Pitch Memory log entries. */
  /** A drill take's item state (spec AI); returns the new progress. Its XP also goes into `openTakeXp` until the
   *  session's row carries it (TV §4.2 3c). */
  async recordDrill(state0: import('../engine/drills/types').ItemState, evs: RatingEvent[] = [], xp = 0, m?: { verdict: string; hands: string; cv: number | null; test?: boolean; bpm?: number }, extra?: { takeCounts?: TakeCounts; test?: true }): Promise<Progress> {
    let prev: import('../engine/drills/types').ItemState | undefined;
    let state: import('../engine/drills/types').ItemState = state0;
    const isTest = !!(extra?.test || m?.test);
    let stamped: string[] = [];
    const badge = isTest ? { device: installId() } : { chal: true, device: installId(), evidence: [`item:${state0.itemId}@${state0.last}`], writes: evenCvWrites(state0, m) };
    const next = await this.updateBadged(badge, (p0) => {
      // a take built on a copy from before a merge (another device's takes came in meanwhile): merged, never overwritten
      state = staleWrite(p0.drillItems?.[state0.itemId], state0);
      // A-PM-3 step 4: a level-test take adds its (test-flagged) events for the internal Elo fold only and its item's test
      // tally — no gains, take counts, counts, statsDays / records / peaks or snapshot. Owner 2026-12-18
      // (SPEC-LEVEL-TEST-ADAPTIVE decision 2): it earns the per-take XP of any practice take.
      if (isTest) {
        const fresh = evs.filter((e) => !(p0.ratingEvents ?? []).some((x) => x.id === e.id)).map((e) => ({ ...e, test: true as const, ...(e.src ? {} : { src: 'drill' as const }) }));
        const day = localDay(new Date());
        const s0 = p0.stats ?? { days: [], goodSessions: 0, xpByDay: {} };
        const paid: Partial<Progress> = xp > 0 ? { xp: p0.xp + xp, openTakeXp: (p0.openTakeXp ?? 0) + xp, stats: { ...s0, xpByDay: { ...s0.xpByDay, [day]: (s0.xpByDay[day] ?? 0) + xp } } } : {};
        const base: Progress = { ...p0, ...paid, drillItems: { ...(p0.drillItems ?? {}), [state.itemId]: state } };
        prev = p0.drillItems?.[state.itemId];
        return fresh.length ? { ...base, ...withEvents(p0, fresh) } : base;
      }
      // SPEC-PRACTICE-SESSION §11: today's take counts (the daily cap) and the week's gains (a record, a status step up)
      const p = withDrillGains({ ...p0, ...(extra?.takeCounts ? { takeCounts: extra.takeCounts } : {}) }, p0.drillItems?.[state.itemId], state, localDay(new Date()));
      // Badge counters (spec AG §9): clean takes, tempo records, the best hands-together evenness.
      let counts = p.counts;
      prev = p.drillItems?.[state.itemId];
      if (m?.verdict === 'clean') counts = bumpCount(counts, 'drillClean', 1);
      const day = localDay(new Date());
      const s0 = p.stats ?? { days: [], goodSessions: 0, xpByDay: {} };
      const stats = xp ? { ...s0, days: s0.days.includes(day) ? s0.days : [...s0.days, day].slice(-800), xpByDay: { ...s0.xpByDay, [day]: (s0.xpByDay[day] ?? 0) + xp } } : p.stats;
      // PM §3A.1: a take's events are channelled drill events unless the caller tagged another source
      const fresh = evs.filter((e) => !(p.ratingEvents ?? []).some((x) => x.id === e.id)).map((e) => (e.src ? e : { ...e, src: 'drill' }));
      const base: Progress = { ...p, xp: p.xp + xp, ...(xp > 0 ? { openTakeXp: (p.openTakeXp ?? 0) + xp } : {}), ...(stats ? { stats } : {}), ...(counts ? { counts } : {}), drillItems: { ...(p.drillItems ?? {}), [state.itemId]: state } };
      const next0: Progress = fresh.length ? { ...base, ...withEvents(p, fresh) } : base;
      const n: Progress = fresh.length ? { ...next0, ...statsAfterEvents(base, fresh, ratingsOf(next0)) } : next0;
      if (fresh.length) n.snapshots = snapshot(n, new Date());
      // SPEC-BADGES §1.1: the lick's closed stamp on every item of the (lick, instrument); a test take never stamps
      const st = isTest ? null : stampLick(state.itemId, n.drillItems ?? {});
      if (st) {
        const rev = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        stamped = Object.keys(st);
        n.drillItems = { ...(n.drillItems ?? {}), ...Object.fromEntries(Object.entries(st).map(([id, x]) => [id, { ...x, rev }])) };
      }
      return n;
    });
    markDrillDirty([state.itemId, ...stamped.filter((id) => id !== state.itemId)]);
    safe(() => bookDrillTake(state, prev, m?.verdict, m?.test ? 'test' : 'technique'), undefined);
    return next;
  }

  /** The `ax:` rows (axisRows.ts): Ear trials / rounds, the axis stores (high-waters, passes, placed starts), level-ups —
   *  merged into the stored rows in one section (union / max: idempotent, order-free). */
  async recordAxisRows(rows: Record<string, import('./axisRows').AxisRow>): Promise<Progress> {
    if (!Object.keys(rows).length) return this.loadProgress();
    return this.updateProgress((p) => {
      // SM §4.8 phase 2b: normalized (trial retention + shards, round compaction); `updateProgress` marks the changed
      // rows for the drill sync's push
      const axisRows = normalizeAxisRows(mergeAxisRows(p.axisRows, rows), Date.now(), Object.keys(rows));
      return axisRowsChanged(p.axisRows, axisRows).length ? { ...p, axisRows } : p;
    });
  }

  /**
   * SM §4.8 phase 2b: `ax:` rows pulled from another device (already cleaned, cloud/drillSync.ts) merged into the rows as
   * they are now (union / max, then `normalizeAxisRows`); the ids that changed here. An `ax:` id an older build took for a
   * drill item is lifted out of `drillItems` into the rows. Not marked dirty here: the sync decides what goes back up.
   */
  async mergeAxisRowsRemote(remote: Record<string, import('./axisRows').AxisRow>): Promise<{ progress: Progress; changed: string[] }> {
    let changed: string[] = [];
    const progress = await this.updateProgress((p) => {
      const stray = Object.keys(p.drillItems ?? {}).filter(isAxisRowId);
      const merged = mergeAxisRows(p.axisRows, remote);
      const axisRows = normalizeAxisRows(merged, Date.now(), Object.keys(remote));
      changed = axisRowsChanged(p.axisRows, axisRows);
      if (!changed.length && !stray.length) return p;
      this.axisFromSync = true;
      const n: Progress = { ...p, axisRows };
      if (stray.length) n.drillItems = Object.fromEntries(Object.entries(p.drillItems ?? {}).filter(([id]) => !isAxisRowId(id)));
      return n;
    });
    return { progress, changed };
  }

  /** Take XP with no item state (Licks `onUsed`, TV §4.2.1): the device XP and `openTakeXp` rise together, so the
   *  session row's subtraction matches. */
  async recordTakeXp(xp: number, now = new Date()): Promise<Progress> {
    if (!(xp > 0)) return this.loadProgress();
    return this.updateProgress((p) => {
      const day = localDay(now);
      const s0 = p.stats ?? { days: [], goodSessions: 0, xpByDay: {} };
      return { ...p, xp: p.xp + xp, openTakeXp: (p.openTakeXp ?? 0) + xp, stats: { ...s0, xpByDay: { ...s0.xpByDay, [day]: (s0.xpByDay[day] ?? 0) + xp } } };
    });
  }

  /**
   * SPEC-PRACTICE-SESSION §11.4: pay Momentum bonuses (each key once, the weekly limits). Their XP is one result
   * (BONUS_RESULT_ID): the total, the daily goal and the league count it; it is never a practice day. TV §4.2: two
   * steps — the bonuses are marked paid in one section, then the bonus row takes its own (marked paid before its row
   * exists, as before).
   */
  async payBonuses(offered: readonly (Bonus | null | undefined)[], course?: string, now = new Date()): Promise<{ progress: Progress; xp: number; now: Bonus[] }> {
    let r: { p: Progress; xp: number; now: Bonus[] } = { p: emptyProgress(), xp: 0, now: [] };
    const after = await this.updateProgress((p) => {
      r = withBonuses(p, offered);
      return r.now.length ? r.p : p;
    });
    if (!r.now.length) return { progress: after, xp: 0, now: [] };
    // xp ≤ total × 20 (the server's plausibility rule): one "item" per 20 XP
    const total = Math.max(1, Math.min(50, Math.ceil(r.xp / 20)));
    let h = 0;
    for (const ch of r.now.map((b) => b.key).join('|')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const res: LessonResult = { lessonId: BONUS_RESULT_ID, lessonVersion: 1, sessionId: `bonus-${h.toString(36)}-${now.getTime().toString(36)}`, completedAt: now.toISOString(), firstTry: 0, total, xp: r.xp, missed: [], items: [], ...(course ? { course: course as LessonResult['course'] } : {}) };
    const next = await this.recordCompletion(res, now);
    return { progress: next, xp: r.xp, now: r.now };
  }

  /** SPEC-PRACTICE-SESSION §11.4 / §6: small reward bookkeeping (gains from other places, Momentum's weekly score, the
   *  "raise the goal" day). */
  async patchRewards(f: (p: Progress) => Progress): Promise<Progress> {
    return this.updateProgress(f);
  }

  /** Personal bonus XP (a completed dedication, engine/encore/gifts.ts), once per key: the total and the day's goal ring
   *  rise; no rating events, no lesson result, so leagues and ratings are untouched. */
  async recordBonusXp(key: string, xp: number, now = new Date()): Promise<Progress> {
    return this.updateProgress((p) => {
      if (!key || xp <= 0 || p.granted?.[key] !== undefined) return p;
      const day = localDay(now);
      const s0 = p.stats ?? { days: [], goodSessions: 0, xpByDay: {} };
      return { ...p, xp: p.xp + xp, granted: { ...(p.granted ?? {}), [key]: xp }, stats: { ...s0, xpByDay: { ...s0.xpByDay, [day]: (s0.xpByDay[day] ?? 0) + xp } } };
    });
  }

  /** Replace a drill item's state without counting a take (AUDIT-5 #5: a plateau's step back on the tempo ladder). */
  async setDrillItem(state0: import('../engine/drills/types').ItemState): Promise<Progress> {
    let id = state0.itemId;
    const stamped: string[] = [];
    const next = await this.updateProgress((p) => {
      const state = staleWrite(p.drillItems?.[state0.itemId], state0);
      id = state.itemId;
      const items = { ...(p.drillItems ?? {}), [state.itemId]: state };
      // SPEC-BADGES §1.1: the same lick check, stamping the qualifying date (no take here)
      const st = stampLick(state.itemId, items);
      if (st) {
        const rev = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        for (const [sid, x] of Object.entries(st)) (items[sid] = { ...x, rev }), stamped.push(sid);
      }
      return { ...p, drillItems: items };
    });
    markDrillDirty([id, ...stamped.filter((x) => x !== id)]);
    return next;
  }

  /**
   * SPEC-DIAGNOSTIC-FEEDBACK §5.3 / §5.5: a void take. One drill write, and only on an item that already has a state: its
   * `lastSoundAt` (max) and `lookedAt` (§6.1). Never a new state, never `takes`, `activeMs`, `last`, rating events, XP,
   * counts, gains or snapshots, never a result (V15). The device's fgDay marks are written by the caller.
   */
  async recordVoid(itemId: string, soundAt: string): Promise<Progress> {
    let changed = false;
    const next = await this.updateProgress((p) => {
      const cur = p.drillItems?.[itemId];
      if (!cur) return p;
      changed = true;
      return { ...p, drillItems: { ...(p.drillItems ?? {}), [itemId]: voidMarks(cur, soundAt) } };
    });
    if (changed) markDrillDirty([itemId]);
    return next;
  }
  /** R3 / §5.5: sound items without a take — `lastSoundAt` (max) on states that exist; never `lookedAt`, never a new state. */
  async markSound(itemIds: readonly string[], at: string): Promise<Progress> {
    const changed: string[] = [];
    const next = await this.updateProgress((p) => {
      const items = { ...(p.drillItems ?? {}) };
      for (const id of itemIds) {
        const cur = items[id];
        if (!cur || (cur.lastSoundAt && cur.lastSoundAt >= at)) continue;
        items[id] = { ...cur, lastSoundAt: at };
        changed.push(id);
      }
      return changed.length ? { ...p, drillItems: items } : p;
    });
    if (changed.length) markDrillDirty(changed);
    return next;
  }
  /** §6.1: Show me / Listen first — the looked mark on an existing state (max). */
  async markLooked(itemId: string, at: string): Promise<Progress> {
    let changed = false;
    const next = await this.updateProgress((p) => {
      const cur = p.drillItems?.[itemId];
      if (!cur || (cur.lookedAt && cur.lookedAt >= at)) return p;
      changed = true;
      return { ...p, drillItems: { ...(p.drillItems ?? {}), [itemId]: { ...cur, lookedAt: at } } };
    });
    if (changed) markDrillDirty([itemId]);
    return next;
  }

  /** SPEC-CLIMB-SYNC §3.2: rows from another device merged into the items as they are now (already in the cloud: not
   *  marked dirty here); the ids that changed. */
  async mergeDrillItems(remote: import('../engine/drills/types').ItemState[]): Promise<{ progress: Progress; changed: string[] }> {
    let changed: string[] = [];
    let stampedLocal: string[] = [];
    const progress = await this.updateProgress((p) => {
      const r = mergeItems(p.drillItems ?? {}, remote);
      if (!r.changed.length) return p;
      // SPEC-BADGES §1.1: the cross-item lick re-check on the merged items; newly stamped items join `changed`
      const local: string[] = [];
      for (const id of [...r.changed]) {
        const st = stampLick(id, r.items);
        if (!st) continue;
        for (const [sid, x] of Object.entries(st)) {
          r.items[sid] = x;
          if (!r.changed.includes(sid)) r.changed.push(sid), local.push(sid);
        }
      }
      stampedLocal = local;
      // a new revision on every item a merge changed: a save still built on the copy before it is merged (staleWrite)
      const rev = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      for (const id of r.changed) r.items[id] = { ...r.items[id], rev };
      changed = r.changed;
      return { ...p, drillItems: r.items };
    });
    // a sibling stamped here that the remote never sent goes up with the next drill push
    if (stampedLocal.length) markDrillDirty(stampedLocal);
    return { progress, changed };
  }

  /**
   * A single-player game's result. TV §4.2.2: with `opts.src === 'tool'` (the chord and cadence builder) it records only
   * the tagged events (internal Elo, PM §3A.1) and the best: no `game` lap (the screen's `tool` clock stands), no
   * `statsAfterEvents`, no snapshot, no tier run and so no row or XP.
   */
  async recordGame2(game: string, score: number, memory?: { day: string; cents: number; note: number }, detail?: Record<string, unknown>, opts: { src?: 'tool' | 'game' } = {}): Promise<Progress> {
    const d = detail ?? {};
    const tool = opts.src === 'tool';
    takeEnded({ kind: 'game', game, detail: d, tool });
    const course = isTier(d.tier) && !tool ? await this.course() : undefined;
    const feedsKeys = !tool && isKeyGame(game) && playsAKeyInstrument(await this.loadSettings());
    let p0: Progress | null = null;
    const next = await this.updateBadged({ chal: !tool, device: installId() }, (p) => {
      p0 = p;
      const bests = { ...(p.bests ?? {}), [game]: Math.max(p.bests?.[game] ?? 0, score) };
      const pitchMemory = memory ? [...(p.pitchMemory ?? []).filter((x) => x.day !== memory.day), memory].slice(-400) : p.pitchMemory;
      // Achievement counters (spec AG S2, S14).
      let counts = p.counts;
      if (game === 'flight' && d.input !== 'touch' && typeof d.gates === 'number') counts = bumpCount(counts, 'gates', d.gates);
      if (game === 'tuneup') {
        counts = bumpCount(counts, 'tuneUps', 1);
        if (typeof d.meanCents === 'number') counts = bumpCount(counts, 'tuneUpCents', d.meanCents, 'min');
      }
      if (game === 'highway' && d.fullCombo === true) counts = bumpCount(counts, 'highwayFC', 1);
      if (game === 'nametune') counts = bumpCount(counts, 'nameTuneBest', score, 'max');
      // Rudiment Rush's best tempo (drumRecords.ts): the fastest round passed in the run.
      if (game === 'rudiment-rush' && typeof d.topBpm === 'number' && d.topBpm > 0) counts = bumpCount(counts, 'rushBpm', d.topBpm, 'max');
      if (memory) {
        if (!(p.pitchMemory ?? []).some((x) => x.day === memory.day)) counts = bumpCount(counts, 'pitchMemoryDays', 1);
        counts = bumpCount(counts, 'pitchMemoryCents', Math.abs(memory.cents), 'min');
      }
      // Single-player games count (0.38): rated answers in the skills they train → ratings, stats, and the path's evidence.
      const at = new Date().toISOString();
      const evs = gameEvents(game, score, memory ? { ...(detail ?? {}), cents: memory.cents } : detail, at, Date.now().toString(36))
        .filter((e) => !(p.ratingEvents ?? []).some((x) => x.id === e.id))
        .map((e) => ({ ...e, src: tool ? 'tool' : 'game' }));
      if (tool) return evs.length ? { ...p, bests, ...withEvents(p, evs) } : { ...p, bests };
      // AUDIT-GAMES §1: a key-relative game's takes write key cells (key mastery), like drill takes: of a player with an
      // instrument that has them.
      const kt = feedsKeys ? keyTakesOf(d) : null;
      const gameKeys = kt ? addGameKeyTakes(p.gameKeys, game, kt.inst, kt.takes, at) : p.gameKeys;
      const base: Progress = { ...p, bests, ...(pitchMemory ? { pitchMemory } : {}), ...(counts ? { counts } : {}), ...(gameKeys ? { gameKeys } : {}) };
      const next0: Progress = evs.length ? { ...base, ...withEvents(p, evs) } : base;
      let n: Progress = evs.length ? { ...next0, ...statsAfterEvents(base, evs, ratingsOf(next0)) } : next0;
      if (evs.length) n.snapshots = snapshot(n, new Date());
      // A tiered run (GAMES_TIERS_PLAN P1): the tier state, and the game's XP with the course.
      if (isTier(d.tier)) n = applyGameRun(n, { game, tier: d.tier, score, detail: d, runId: `${game}-${typeof d.runId === 'string' ? d.runId : Date.now().toString(36)}`, course }).progress;
      return n;
    });
    if (tool) return next;
    const before = (p0 ?? next) as Progress;
    const right = typeof d.right === 'number' ? d.right : undefined;
    const of = right !== undefined ? right + (typeof d.wrong === 'number' ? d.wrong : 0) : undefined;
    safe(() => bookGameRun(game, { right, of, pass: score > 0, edge: isTier(d.tier) && TIERS.indexOf(d.tier as DynName) > TIERS.indexOf(before.gameTiers?.[tierKey(game)]?.cleared ?? (null as unknown as DynName)) }), undefined);
    return next;
  }

  /** Mark the last tier-cleared message as shown. */
  /**
   * TV §4.2.2: the progression puzzle's solve is a `games` row — lesson `game-prog-puzzle`, session
   * `game:prog-puzzle:<yyyymmdd>` (no course: the first solve of the day counts across courses), `firstTry` 0, `total` 2,
   * XP = min(20, the day's games XP left), no duration, no rating events. A 0-point solve, a capped day, a second solve
   * that day (`complete:<id>`) write nothing.
   */
  async recordPuzzleSolve(pts: number, course?: import('../engine/courses').CourseId, now = new Date()): Promise<Progress> {
    if (!(pts > 0)) return this.loadProgress();
    return this.updateProgress((p) => applyPuzzleSolve(p, pts, course, now));
  }

  async consumeTierClear(): Promise<Progress> {
    return this.updateProgress((p) => {
      if (!p.lastTierClear) return p;
      const next = { ...p };
      delete next.lastTierClear;
      return next;
    });
  }

  /** A tiered run of a game that keeps no score of its own here (Truth or Bluff, ghost, daily). */
  async recordTierRun(game: string, tier: DynName, score: number, detail: Record<string, unknown>, runId: string, now = new Date()): Promise<Progress> {
    const course = await this.course();
    let changed = false;
    const next = await this.updateBadged({ device: installId(), now }, (p) => {
      const n = applyGameRun(p, { game, tier, score, detail, runId: `${game}-${runId}`, course }, now).progress;
      changed = n !== p;
      return n;
    });
    if (changed) safe(() => bookGameRun(game, { pass: score > 0, edge: true }), undefined);
    return next;
  }

  /** Keep the longest chain per game (local only). */
  async recordGameBest(kind: 'melody' | 'rhythm', best: number): Promise<Progress> {
    return this.updateProgress((p) => {
      const games = { melody: 0, rhythm: 0, ...(p.games ?? {}) };
      if (best <= games[kind]) return p;
      return { ...p, games: { ...games, [kind]: best } };
    });
  }

  /** Store the daily challenge result; only the first play of a day counts. */
  async recordDaily(day: string, points: number, text: string, extra: Omit<DailyRecord, 'points' | 'text'> = {}): Promise<Progress> {
    return this.updateProgress((p) => {
      if (p.daily?.[day]) return p;
      const daily = Object.fromEntries(Object.entries({ ...(p.daily ?? {}), [day]: { points, text, ...extra } }).slice(-120));
      return { ...p, daily };
    });
  }

  /** Keep a ghost run if it is the first or beats the stored one. Returns whether it was kept. */
  async recordGhost(key: string, run: GhostRun): Promise<{ progress: Progress; kept: boolean }> {
    let kept = false;
    const progress = await this.updateProgress((p) => {
      const old = p.ghosts?.[key];
      if (old && run.points <= old.points) return p;
      kept = true;
      return { ...p, ghosts: { ...(p.ghosts ?? {}), [key]: run } };
    });
    return { progress, kept };
  }

  /** "True or false?" run: rating events for the Intervals skill (first answers) + best score per level. */
  /** Rating events from drills outside lessons (inner clock, improvisation, guitar from tab). Idempotent by id. */
  async recordRatingEvents(events: RatingEvent[], now = new Date()): Promise<Progress> {
    return this.updateBadged({ chal: true, device: installId(), now }, (p) => {
      const have = new Set((p.ratingEvents ?? []).map((e) => e.id));
      const fresh = events.filter((e) => !have.has(e.id));
      if (!fresh.length) return p;
      const next0: Progress = { ...p, ...withEvents(p, fresh) };
      const next: Progress = { ...next0, ...statsAfterEvents(p, fresh, ratingsOf(next0)) };
      next.snapshots = snapshot(next, now);
      return next;
    });
  }

  async recordTrueFalse(level: number | string, score: number, events: RatingEvent[], now = new Date()): Promise<{ progress: Progress; best: boolean }> {
    let best = false;
    const progress = await this.updateBadged({ chal: true, device: installId(), now }, (p) => {
      const have = new Set((p.ratingEvents ?? []).map((e) => e.id));
      const fresh = events.filter((e) => !have.has(e.id)).map((e) => ({ ...e, src: e.src ?? 'game' }));
      const prevBest = p.tfBest?.[level] ?? 0;
      best = score > prevBest;
      const next0: Progress = {
        ...p,
        ...withEvents(p, fresh),
        tfBest: { ...(p.tfBest ?? {}), [level]: Math.max(prevBest, score) },
      };
      const next: Progress = { ...next0, ...statsAfterEvents(p, fresh, ratingsOf(next0)) };
      next.snapshots = snapshot(next, now);
      return next;
    });
    return { progress, best };
  }

  /**
   * Vocal technique session (spec P): the result (XP, streak, Vocal technique ratings) plus the local
   * per-item bests, passed level and per-metric history. Idempotent per session id.
   */
  async recordVocal(r: LessonResult, takes: VocalTake[], opts: { passedLevel?: number | null; rangeMap?: Record<string, number>; /** The level sung (SPEC-CROSS-MODULE-CREDIT §2.3: the voice block's axis and ref). */ level?: number | 'warmup' } = {}, now = new Date()): Promise<Progress> {
    const r1 = await this.withCourse(r.uid ? r : { ...r, ...resultTag() });
    takeEnded({ kind: 'vocal', r: r1, takes: takes.length, ...(opts.level !== undefined ? { level: opts.level } : {}) });
    let wrote = false;
    const next = await this.updateBadged({ device: installId(), now }, (p) => {
      if (p.applied.includes(`complete:${r.sessionId}`)) return p;
      const n = applyResult(p, safe(() => bookResult(r1, lessonMastered(p, r.lessonId)), r1), now);
      const v: VocalProgress = n.vocal ?? { best: {}, passed: [], takes: [] };
      const best = { ...v.best };
      for (const t of takes) best[t.item] = Math.max(best[t.item] ?? 0, t.score);
      const passed = opts.passedLevel && !v.passed.includes(opts.passedLevel) ? [...v.passed, opts.passedLevel].sort((a, b) => a - b) : v.passed;
      wrote = true;
      return { ...n, vocal: { ...(v.legacyAt ? { legacyAt: v.legacyAt } : {}), best, passed, takes: [...v.takes, ...takes].slice(-400), rangeMap: opts.rangeMap ? { ...(v.rangeMap ?? {}), ...opts.rangeMap } : v.rangeMap } };
    });
    if (wrote) markResultSaved();
    return next;
  }

  /** Mark a day's result as uploaded to the leaderboard. */
  async markDailySubmitted(day: string): Promise<Progress> {
    return this.updateProgress((p) => {
      const d = p.daily?.[day];
      if (!d || d.submitted) return p;
      return { ...p, daily: { ...p.daily, [day]: { ...d, submitted: true } } };
    });
  }

  /**
   * Today counts as a practice day (the streak) once a session has some answers, finished or not (0.50.2): leaving
   * Find my level half-way — or the phone closing the tab — no longer leaves the day empty.
   */
  async markPracticeDay(now = new Date()): Promise<Progress> {
    // (the streak celebration at the end still treats this day as new: see provisionalDays)
    return this.updateBadged({ device: installId(), now }, (p) => {
      const day = localDay(now);
      const st = p.stats ?? { days: [], goodSessions: 0, xpByDay: {} };
      if (streakDays(p).has(day)) return p;
      provisionalDays.add(day);
      return { ...p, stats: { ...st, days: [...st.days, day].slice(-800) } };
    });
  }

  /**
   * SPEC-PRACTICE-SESSION §8: a daily practice session reached its end (or was ended early) — its record, the totals and
   * records; a finished session counts its day for the streak (§4, SPEC-WORKOUT W15). Once per session id.
   */
  async recordSession(rec: import('../engine/practiceSession').SessionRecord): Promise<Progress> {
    return this.updateBadged({ device: installId() }, (p) => withSessionRecord(p, rec));
  }

  /** Every recorded result carries the course the player was in (0.65, community per course). */
  private async withCourse(r: LessonResult): Promise<LessonResult> {
    if (r.course) return r;
    const c = (await this.loadSettings()).activeCourse;
    return c ? { ...r, course: c } : r;
  }

  async saveSettings(s: Settings) {
    await this.settingsOp(() => this.kv.set('settings', s));
  }

  /** Settings writes and reads run one after another, so a read-modify-write never loses another write. */
  private settingsQ: Promise<unknown> = Promise.resolve();
  private settingsOp<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.settingsQ.then(fn, fn);
    this.settingsQ = run.catch(() => undefined);
    return run;
  }

  /**
   * Writes only the changed keys onto the STORED settings (read-modify-write). The screen's copy may be stale, still
   * loading, or the defaults after a failed read; a patch never writes those back over values it did not change.
   */
  async patchSettings(patch: Partial<Settings>): Promise<void> {
    if (!Object.keys(patch).length) return;
    await this.settingsOp(async () => {
      const raw = await this.kv.get<Partial<Settings>>('settings');
      await this.kv.set('settings', { ...(raw ?? (await this.loadSettingsNow())), ...patch });
    });
  }

  /** Read-modify-write inside the one section; safe to call repeatedly for the same session. */
  async recordCompletion(r: LessonResult, now = new Date()): Promise<Progress> {
    const r1 = await this.withCourse(r.uid ? r : { ...r, ...resultTag() });
    takeEnded({ kind: 'result', r: r1 });
    let wrote = false;
    let booked: LessonResult = r1;
    const next = await this.updateBadged({ device: installId(), now }, (p) => {
      if (p.applied.includes(`complete:${r.sessionId}`)) return p;
      // AUDIT-5 #1: the session's measured time rides on the result (durationMs); logs book their minutes off-app.
      // XP-only results (Momentum's bonuses, the sharer's bonus) are not practice: they never take the clock's time
      // (a bonus paid between two takes took the lap and the session lost it) and carry no duration (2026-11-29).
      booked = xpOnly(r.lessonId) ? r1 : safe(() => bookResult(r1, lessonMastered(p, r.lessonId)), r1);
      const n = applyResult(p, booked, now);
      // BADGES D18: a finished level test pays its fixed XP as its own reward row, in the same write
      const award = n !== p ? testXpRow(p, r1) : null;
      const n2 = award ? applyResult(n, award, now) : n;
      wrote = n2 !== p;
      return n2;
    });
    if (wrote) {
      markResultSaved();
      // the session's activity record (storage/activity.ts): finalised, or the row listed on its session — counted once
      safe(() => activityStore.linkRow(booked), undefined);
    }
    return next;
  }
}

/** A session record into progress (pure; the same progress back when the id is already there). A finished session
 *  marks its day as a practice day (provisional, like markPracticeDay: the streak celebration still treats it as new). */
export function withSessionRecord(p: Progress, rec: SessionRecord): Progress {
  const old = (p.sessions ?? []).find((x) => x.id === rec.id);
  if (old) {
    // §4: the same session again after "+5 min" — the longer record replaces it (the totals move by the difference;
    // the end screen still compares against the totals from before the session)
    if (!(rec.activeMs > old.activeMs)) return p;
    const t0 = p.sessionTotals ?? { finished: 0, totalMs: 0, longestMs: 0 };
    const back = { ...t0, finished: Math.max(0, t0.finished - (old.finished ? 1 : 0)), totalMs: Math.max(0, t0.totalMs - old.activeMs) };
    const r = addSessionRecord(p.sessions!.filter((x) => x.id !== rec.id), back, rec);
    return { ...p, sessions: r.sessions, sessionTotals: r.totals, ...(p.sessionEnd?.id === rec.id ? {} : { sessionEnd: { id: rec.id, ...(p.sessionTotals ? { before: p.sessionTotals } : {}) } }) };
  }
  const { sessions, totals } = addSessionRecord(p.sessions, p.sessionTotals, rec);
  let stats = p.stats;
  if (rec.finished && !practiceDays(p).has(rec.day)) {
    const st = p.stats ?? { days: [], goodSessions: 0, xpByDay: {} };
    provisionalDays.add(rec.day);
    stats = { ...st, days: [...st.days, rec.day].slice(-800) };
  }
  return { ...p, sessions, sessionTotals: totals, sessionEnd: { id: rec.id, ...(p.sessionTotals ? { before: p.sessionTotals } : {}) }, ...(stats ? { stats } : {}) };
}

/** §11.4: a week's gains, added (the week of `day`; the last 60 weeks kept). Pure. */
export function withWeekGains(p: Progress, day: string, g: Partial<WeekGains>): Progress {
  const wk = weekStartOf(day);
  const cur = p.weekGains?.[wk] ?? {};
  const next: Partial<WeekGains> = { ...cur };
  let any = false;
  for (const [k, v] of Object.entries(g) as [keyof WeekGains, number][]) {
    if (!(v > 0)) continue;
    next[k] = (next[k] ?? 0) + v;
    any = true;
  }
  if (!any) return p;
  const all = { ...(p.weekGains ?? {}), [wk]: next };
  const keys = Object.keys(all).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 60))) delete all[k];
  return { ...p, weekGains: all };
}

/** §11.4: what one drill take gained — a new clean tempo record, steps up the status ladder (new → learning → almost →
 *  closed, against the item's target tempo). Pure. */
export function drillGains(prev: import('../engine/drills/types').ItemState | undefined, next: import('../engine/drills/types').ItemState): Partial<WeekGains> {
  // 2026-11-29: once a day per item, beating an earlier day's best (a key session's climb is not a record per rung)
  const at = [next.last, next.history.at(-1)?.at].filter((x): x is string => !!x && !Number.isNaN(Date.parse(x))).sort().at(-1);
  const day = localDay(at ? new Date(at) : new Date());
  const records = firstRecordOfDay(prev, next, day, (iso) => localDay(new Date(iso))) ? 1 : 0;
  const target = next.targetBpm ?? prev?.targetBpm ?? 0;
  const up = target > 0 ? STATUS_ORDER.indexOf(itemStatus(next, 0, target)) - STATUS_ORDER.indexOf(itemStatus(prev, 0, target)) : 0;
  return { records, statusUps: Math.max(0, up) };
}

const withDrillGains = (p: Progress, prev: import('../engine/drills/types').ItemState | undefined, next: import('../engine/drills/types').ItemState, day: string): Progress => withWeekGains(p, day, drillGains(prev, next));

/** §11.4: pay Momentum bonuses into progress (each key once, the weekly limits). Pure: the XP itself goes through a
 *  result (BONUS_RESULT_ID) so the league counts it. */
export function withBonuses(p: Progress, offered: readonly (Bonus | null | undefined)[]): { p: Progress; xp: number; now: Bonus[] } {
  const r = payBonuses(p.paidBonuses, offered);
  return r.now.length ? { p: { ...p, paidBonuses: r.paid }, xp: r.xp, now: r.now } : { p, xp: 0, now: [] };
}

/** One week's practice: practice days (the streak's days) and active ms (the ledger). */
export interface WeekPractice {
  week: string;
  days: number;
  ms: number;
}

/** The last `n` weeks of practice (oldest first, the week of `today` last). Pure. */
export function practiceWeeks(p: Progress, ledger: PracticeLedger, today: string, n: number): WeekPractice[] {
  const days = practiceDays(p);
  const w0 = weekStartOf(today);
  return Array.from({ length: n }, (_, i) => {
    const week = addDay(w0, -7 * (n - 1 - i));
    let d = 0;
    let ms = 0;
    for (let k = 0; k < 7; k++) {
      const day = addDay(week, k);
      if (day > today) break;
      if (days.has(day)) d++;
      // owner 2026-12-01: the minutes goal counts measured in-app time only (no self-reported, tool or test minutes)
      ms += measuredMsOn(ledger, day);
    }
    return { week, days: d, ms };
  });
}

/**
 * SPEC-PRACTICE-SESSION §11.4: this week's Momentum, last week's score (the boost reads it: the stored score, else
 * computed now) and the weeks behind them. Pure.
 */
export function momentumOf(p: Progress, ledger: PracticeLedger, goals: { daysGoal: number; minutesGoal: number }, today: string): { now: Momentum; last: number; weeks: WeekPractice[] } {
  const weeks = practiceWeeks(p, ledger, today, 10);
  const at = (i: number) => {
    const w = weeks[i];
    const trailing = weeks.slice(0, i).map((x) => ({ gains: p.weekGains?.[x.week] ?? {}, practised: x.days > 0 || x.ms > 0 }));
    return momentum({ days: w.days, daysGoal: goals.daysGoal, minutes: Math.round(w.ms / 60000), minutesGoal: goals.minutesGoal, gains: p.weekGains?.[w.week] ?? {}, trailing });
  };
  const n = weeks.length;
  const last = p.momentumWeeks?.[weeks[n - 2].week] ?? at(n - 2).score;
  return { now: at(n - 1), last, weeks };
}

/** §11.4: the weekly bonuses this week has earned (the weekly goal; four full weeks in a row). */
export function weeklyBonuses(weeks: readonly WeekPractice[], goals: { daysGoal: number; minutesGoal: number }): (Bonus | null)[] {
  const now = weeks[weeks.length - 1];
  if (!now) return [];
  return [weekGoalBonus(now.week, { days: now.days, daysGoal: goals.daysGoal, minutes: Math.round(now.ms / 60000), minutesGoal: goals.minutesGoal }), fourWeeksBonus(weeks.map((w) => ({ week: w.week, days: w.days, daysGoal: goals.daysGoal })))];
}

/** Two devices' reward data (a sync rebuild): paid bonuses by key, gains and Momentum by the larger per week. */
export function mergeRewards(local: Progress, rebuilt: Progress): Pick<Progress, 'paidBonuses' | 'takeCounts' | 'weekGains' | 'momentumWeeks' | 'raiseAskedOn' | 'sessionEnd'> {
  const maxRec = <T extends Record<string, number>>(a?: Record<string, T>, b?: Record<string, T>): Record<string, T> | undefined => {
    if (!a || !b) return a ?? b;
    const out: Record<string, T> = { ...b };
    for (const [w, x] of Object.entries(a)) {
      const y = out[w];
      if (!y) out[w] = x;
      else out[w] = Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((k) => [k, Math.max(x[k] ?? 0, y[k] ?? 0)])) as T;
    }
    return out;
  };
  const mw = local.momentumWeeks && rebuilt.momentumWeeks ? Object.fromEntries([...new Set([...Object.keys(local.momentumWeeks), ...Object.keys(rebuilt.momentumWeeks)])].map((w) => [w, Math.max(local.momentumWeeks?.[w] ?? 0, rebuilt.momentumWeeks?.[w] ?? 0)])) : (local.momentumWeeks ?? rebuilt.momentumWeeks);
  const paid = local.paidBonuses || rebuilt.paidBonuses ? mergePaid(local.paidBonuses, rebuilt.paidBonuses) : undefined;
  const asked = [local.raiseAskedOn, rebuilt.raiseAskedOn].filter((x): x is string => !!x).sort().pop();
  const out: Pick<Progress, 'paidBonuses' | 'takeCounts' | 'weekGains' | 'momentumWeeks' | 'raiseAskedOn' | 'sessionEnd'> = {};
  if (paid) out.paidBonuses = paid;
  const tc = local.takeCounts ?? rebuilt.takeCounts;
  if (tc) out.takeCounts = tc;
  const wg = maxRec(local.weekGains as Record<string, Record<string, number>> | undefined, rebuilt.weekGains as Record<string, Record<string, number>> | undefined);
  if (wg) out.weekGains = wg as Progress['weekGains'];
  if (mw) out.momentumWeeks = mw;
  if (asked) out.raiseAskedOn = asked;
  const se = local.sessionEnd ?? rebuilt.sessionEnd;
  if (se) out.sessionEnd = se;
  return out;
}

/** Done at least once with at least 80 % first-try correct (the latest result's total). */
export function lessonMastered(p: Progress, id: string): boolean {
  const l = p.lessons[id];
  if (!l?.completions) return false;
  const last = [...p.history].reverse().find((h) => h.lessonId === id);
  return !!last && l.best >= Math.ceil(0.8 * last.total);
}

// ======================================================================= streak 2.0 & gems (spec N)

/** Fold one completed session into the long-lived stats (days practiced, ≥80 % sessions, XP per day). */
export function addSessionStats(stats: Progress['stats'], r: LessonResult): NonNullable<Progress['stats']> {
  const day = localDay(new Date(r.completedAt));
  const s = stats ?? { days: [], goodSessions: 0, xpByDay: {} };
  const good = r.lessonId !== 'weekly-puzzle' && !xpOnly(r.lessonId) && r.total > 0 && r.firstTry / r.total >= 0.8;
  // TV §4.2: the same row rule as streakDays (no reward, test or self rows; a piece-coach `log:piece` row counts)
  const sk = streakKindOf(r);
  const xpByDay = { ...s.xpByDay, [day]: (s.xpByDay[day] ?? 0) + (r.xpCounted ? 0 : r.xp) };
  const keys = Object.keys(xpByDay).sort();
  if (keys.length > 800) for (const k of keys.slice(0, keys.length - 800)) delete xpByDay[k];
  const days = s.days.includes(day) || sk !== 'measured' ? s.days : [...s.days, day].slice(-800);
  const self = s.selfDays ?? [];
  const selfDays = sk === 'self' && !self.includes(day) ? [...self, day].slice(-800) : s.selfDays;
  return { days, goodSessions: s.goodSessions + (good ? 1 : 0), xpByDay, ...(selfDays ? { selfDays } : {}) };
}

/** Days counted early by markPracticeDay (five answers in) in this run: the first finished session still celebrates them. */
export const provisionalDays = new Set<string>();

/** Owner 2026-12-01: how a row's day counts for the streak. `reward` never; `self` (a practice-log entry) only within
 *  the cap (`capSelfDays`); every other row, the level test included, fully. */
export function streakKindOf(r: Pick<LessonResult, 'sessionId' | 'lessonId'>): 'none' | 'self' | 'measured' {
  const k = resultKind(r.sessionId, r.lessonId);
  return k === 'reward' ? 'none' : k === 'self' ? 'self' : 'measured';
}

/** TV §4.2: does a row's day count for the client streak at all (a `self` row: within the cap)? */
export function countsForStreak(r: Pick<LessonResult, 'sessionId' | 'lessonId'>): boolean {
  return streakKindOf(r) !== 'none';
}

/** Owner 2026-12-01: self-reported days per rolling 7 days that may keep the streak. */
export const SELF_DAYS_PER_WEEK = 2;

/** Owner 2026-12-01: the self-reported days that count. A self day counts when the 7 days ending on it hold at least
 *  one measured day and fewer than SELF_DAYS_PER_WEEK already-counted self days. Causal: a later day never removes an
 *  earlier one. A day that is also a measured day is not a self day. */
export function capSelfDays(measured: ReadonlySet<string>, self: Iterable<string>): string[] {
  const out: string[] = [];
  const back = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) - n * 86400000).toISOString().slice(0, 10);
  for (const d of [...new Set(self)].filter((x) => !measured.has(x)).sort()) {
    const from = back(d, 6);
    let hasMeasured = false;
    for (let i = 0; i <= 6 && !hasMeasured; i++) hasMeasured = measured.has(back(d, i));
    if (!hasMeasured) continue;
    if (out.filter((x) => x >= from).length >= SELF_DAYS_PER_WEEK) continue;
    out.push(d);
  }
  return out;
}

/** TV §4.2 step 5: the instrument / voice level test's one `test` row — lesson `technique-test`, id
 *  `testSessionId(course, complete)`, no duration, `total = min(takes, 50)` with `firstTry` scaled to it (server
 *  CHECK total 1..50). 0 takes: no row. Owner 2026-12-18 (SPEC-LEVEL-TEST-ADAPTIVE decision 2): the row carries the XP its
 *  takes earned (`pay.xp`), so the server's weekly league counts a test take like a practice take; `pay.counted` = the
 *  takes already added it to the device's XP (an instrument test's drill takes: the row only takes it out of the open take
 *  XP); a voice test's takes pay nothing at the take, so its row adds it. The server's CHECK is xp <= total * 20. */
export function testResult(course: CourseId, takes: number, clean: number, complete: boolean, now = new Date(), pay?: { xp: number; counted: boolean }): LessonResult | null {
  const t = Math.max(0, Math.floor(takes));
  if (t <= 0) return null;
  const total = Math.min(t, 50);
  const firstTry = Math.max(0, Math.min(total, Math.round((Math.max(0, Math.min(clean, t)) * total) / t)));
  const xp = Math.max(0, Math.min(Math.round(pay?.xp ?? 0), total * 20));
  return { lessonId: 'technique-test', lessonVersion: 1, sessionId: testSessionId(course, complete, now.getTime()), completedAt: now.toISOString(), firstTry, total, xp, ...(xp > 0 && pay?.counted ? { xpCounted: true } : {}), missed: [], items: [], course };
}

/** BADGES D18: the fixed level-test award. */
export const TEST_XP = 20;
const TEST_XP_WINDOW_MS = 30 * 86400000;

/** The fixed test bonus is due for `course` at `at` (none paid in the last 30 days). Owner decision 2026-12-18 (2): only
 *  a whole-course test pays it; the caller passes only those. */
export function testBonusDue(p: Pick<Progress, 'lastTestXpAt'>, course: import('../engine/courses').CourseId, at: string): boolean {
  const last = p.lastTestXpAt?.[course];
  return !(last && new Date(at).getTime() - new Date(last).getTime() < TEST_XP_WINDOW_MS);
}

/** BADGES D18: the `test-xp` row a finished test pays, or null (abandoned, no takes, or paid in the last 30 days for
 *  this course). Pure: the window reads `lastTestXpAt`, which is rebuilt from synced rows. */
export function testXpRow(p: Progress, r: LessonResult): LessonResult | null {
  if (resultKind(r.sessionId, r.lessonId) !== 'test' || !(r.total > 0) || r.partialTest) return null;
  const t = testOf(r.sessionId);
  if (t && !t.complete) return null;
  const course = normCourse(t?.course ?? (r.lessonId === 'placement' ? 'ear' : r.course));
  if (!course) return null;
  if (!testBonusDue(p, course, r.completedAt)) return null;
  const day = localDay(new Date(r.completedAt));
  return { lessonId: 'test-xp', lessonVersion: 1, sessionId: testXpSessionId(course, day), completedAt: r.completedAt, firstTry: 1, total: 1, xp: TEST_XP, missed: [], course, ...(r.uid ? { uid: r.uid } : {}) };
}

/** `streakDays(p)` — the client streak function's days (SPEC-TEACHER-VIEW §4.2, replacing practiceDays): every counted
 * row day; `stats.days` (the days of applied rows older than the 100-row window, plus the take and five-answer marks);
 * the daily challenge's first plays; memory-game (`g:`) event days. The last three's local parts count on this device
 * only. Distinct from the teacher's practice day. */
export function streakDays(p: Progress, opts: { settledOnly?: boolean } = {}): Set<string> {
  const out = new Set<string>(p.stats?.days ?? []);
  const self = new Set<string>(p.stats?.selfDays ?? []);
  for (const h of p.history) {
    const k = streakKindOf(h);
    if (k === 'measured') out.add(localDay(new Date(h.completedAt)));
    else if (k === 'self') self.add(localDay(new Date(h.completedAt)));
  }
  for (const d of Object.keys(p.daily ?? {})) out.add(d);
  for (const e of p.ratingEvents ?? []) if (e.id.startsWith('g:')) out.add(localDay(new Date(e.at)));
  // the practice-activity records (owner 2026-12-07): a session still going on another device, or one whose row has
  // not arrived yet, keeps its day too
  // `settledOnly` (the streak celebration's "before"): a record still open (the session that is just ending, which its own
  // clock and takes already count) is not yet a practice day; only a finished session's record is
  const act = activityDays(opts.settledOnly ? activityRecords().filter((r) => r.final) : activityRecords(), (iso) => localDay(new Date(iso)));
  for (const d of act.measured) out.add(d);
  for (const d of act.self) self.add(d);
  for (const d of capSelfDays(out, self)) out.add(d);
  return out;
}
/** @deprecated the old name of streakDays (kept for existing readers; same days). */
export const practiceDays = streakDays;

/** The streak's dated inputs (TV §4.2): a weekly target in force per day and the week a day belongs to. A plain number
 *  is HEAD's single live target on Monday weeks. */
export type StreakInputs = number | undefined | { targetOn?: (day: string) => number; weekOf?: (day: string) => import('../engine/streak').WeekRange; settledOnly?: boolean };

export function streakOf(p: Progress, purchases: Purchase[], now = new Date(), inputs?: StreakInputs): StreakState {
  const opts = typeof inputs === 'object' && inputs ? inputs : inputs ? { weeklyTarget: inputs } : {};
  return streakState(streakDays(p, { settledOnly: 'settledOnly' in opts && opts.settledOnly }), purchases, localDay(now), opts);
}

export function gemsOf(p: Progress, purchases: Purchase[], now = new Date(), inputs?: StreakInputs) {
  const st = streakOf(p, purchases, now, inputs);
  // Older data (before stats existed) still counts from the history.
  const goodFromHistory = p.history.filter((h) => h.lessonId !== 'weekly-puzzle' && !xpOnly(h.lessonId) && h.total > 0 && h.firstTry / h.total >= 0.8).length;
  const xpByDay: Record<string, number> = { ...(p.stats?.xpByDay ?? {}) };
  if (!p.stats) for (const h of p.history) xpByDay[localDay(new Date(h.completedAt))] = (xpByDay[localDay(new Date(h.completedAt))] ?? 0) + h.xp;
  const medals = Object.values(p.puzzles ?? {});
  const earned = gemsEarned({
    goodSessions: Math.max(p.stats?.goodSessions ?? 0, goodFromHistory),
    goalDays: Object.values(xpByDay).filter((x) => x >= 30).length,
    puzzleGold: medals.filter((m) => m.medal === 'gold').length,
    puzzleSilver: medals.filter((m) => m.medal === 'silver').length,
    dailyPlays: Object.keys(p.daily ?? {}).length,
    milestones: st.milestones.map((m) => m.days),
  });
  return { earned, spent: gemsSpent(purchases), balance: Math.max(0, earned - gemsSpent(purchases)), streak: st };
}
