// R3 (docs/RESEARCH-INSTRUMENT-EXPANSION.he.md §2, owner 2026-12-04): the automatic course-wiring completeness check.
// Test-only, zero runtime change. For every course in COURSE_IDS it asserts that every per-course place the research
// found — the family-prefix checks (`startsWith('g-')` …), the table lookups that fall back to piano / Ear, the
// per-course tables (full and Partial), the local instrument unions and the course-level decisions — handles the
// course EXPLICITLY. "It silently behaves like piano (or like Ear)" is a failure.
//
// How it works:
// - Every probe carries a decision per course, typed `Record<CourseId, …>`: a new CourseId does not compile until each
//   probe has a row for it (the compile-time half). `na('why')` is an explicit "does not apply", never a default.
// - At runtime each probe is CALLED with a real family / drill of the course and must give the declared answer.
// - `wiringGaps(courses, …)` is a pure function: [] for the real courses; a fake course ('sax', family 's-long') must
//   come back with named gaps — and the probes show what the code does today (e.g. "returns 'piano'").
// - Ratchets re-run the research's greps (appendix B) over src/: a new prefix check, fallback lookup or Partial course
//   table anywhere in src/ fails here until it is added to the inventory below with a status.
// - The sites a runtime probe cannot reach (non-exported helpers) are listed as 'needs-R1': SPEC-COURSE-REGISTRY
//   removes them. The coverage numbers are computed here and asserted, so they cannot drift silently.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { COURSE_AREAS, COURSE_IDS, COURSE_PLACEMENT_SKILLS, courseOf, INSTR, normCourse, THEORY_SHARED_LESSONS, type CourseId } from '../src/engine/courses';
import { instrumentOfCourse, type TestCourse } from '../src/engine/testPlacement';
import { DA_COURSES } from '../src/engine/dailyAllocation';
import { courseTopTier } from '../src/engine/drills/tiers';
import { AXES } from '../src/engine/axes';
import { COURSE_OPENERS, COURSE_UNIT, JAZZ_LEG } from '../src/content/openers';
import { courseHasProgress, LADDER, PERSONAL_GOALS, PROMISE, REAL_MUSIC, TASTES } from '../src/engine/courseStart';
import { JAZZ_WORKOUT_GAMES, WORKOUT_GAMES } from '../src/engine/workout2';
import { COURSE_GAMES, COURSE_NAV, COURSE_ROWS, JAZZ_ROWS } from '../src/ui/courseRows';
import { COURSE_PLACE_TX } from '../src/ui/navRegistry';
import { COURSE_SECTIONS } from '../src/engine/courseSections';
import { COURSE_SUB } from '../src/engine/courseSocial';
import { feedsGroove } from '../src/engine/analysis/groove';
import { instrumentOf, phraseInstrument, type KeyInstrument } from '../src/engine/analysis/keyMastery';
import { itemCourse, parseItem } from '../src/engine/badgeCtx';
import { fadeable } from '../src/engine/channelPlan';
import { unisonLine } from '../src/engine/drills/bandTimeline';
import { customFromDrill } from '../src/engine/drills/custom';
import { isDrumFamily, placeDrums } from '../src/engine/drills/drums';
import { drillEvents, isBassTechDrill, isDrumDrill, isGuitarDrill } from '../src/engine/drills/events';
import { generate } from '../src/engine/drills/generate';
import { isBassDrill } from '../src/engine/drills/guitarAnalyze';
import { notMeasuredLine } from '../src/engine/drills/notMeasured';
import { instOfFamily, type HubInst } from '../src/engine/drills/offerLevel';
import { families, levelDrills, withBassTuning } from '../src/engine/drills/plan';
import { drillInst, type TierInst } from '../src/engine/drills/tierBounds';
import { pianoTouch } from '../src/engine/drills/touch';
import { isMixedSticking } from '../src/engine/fingering/drums';
import { courseOfFamily, type ChannelCourse } from '../src/engine/snapshot';
import { familyOwner, mustCourse } from '../src/engine/registry/owner';
import { KNOWN_GAPS as REGISTRY_KNOWN_GAPS } from '../src/engine/registry';
import { isBassDrill as uiIsBassDrill } from '../src/ui/DrillTake';
import { decodePhraseRef, encodePhraseRef, submissionKey, type PhraseAssignment } from '../src/engine/encore/assign';
import { drillCourseOf, type DrillInst } from '../src/ui/drillAreas';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import type { LadderInst } from '../src/engine/drills/keyIndex';
import type { LadderInst as TuneLadderInst } from '../src/engine/tuneLadder';
import type { TuneInst } from '../src/engine/tuneUp';
import type { NeckInstrument } from '../src/engine/fretboard';
import type { HeadInstrument } from '../src/engine/heads';
import type { PlaybackInst } from '../src/engine/instGames';
import type { LickInstrument } from '../src/engine/licks';
import type { SubInst } from '../src/engine/offer/subScan';
import type { PieceInstrumentId } from '../src/engine/piece/instrument';
import type { RiffInstrument } from '../src/engine/riffEcho';
import type { InstrumentId as PartnerInstrument } from '../src/partner/counts';
import type { ItemInput } from '../src/speech/inputSource';
import type { Drill, FamilyId, TakeMetrics } from '../src/engine/drills/types';
import { gameKeyTitle, isGameKeyFamily } from '../src/engine/gameKeys';
import { itemIdVerified } from '../src/engine/verifiedContent';
import { evenCvWrites } from '../src/storage/progress';
import { writeFileSync } from 'node:fs';
import { parseRepLesson } from '../src/engine/repertoire';
import { parsePieceKey } from '../src/engine/repLibrary';
import { itemOfAssign } from '../src/engine/itemAssign';
import { parseFocusRef } from '../src/engine/styleFocus';
import { testOf, testSessionId } from '../src/engine/sessionIds';
import { execSync } from 'node:child_process';

// ───────────────────────────── decisions: "does not apply" is explicit ─────────────────────────────

type Na = { readonly na: string };
const na = (why: string): Na => ({ na: why });
const isNa = (x: unknown): x is Na => typeof x === 'object' && x !== null && 'na' in x && Object.keys(x).length === 1;
const NOT_DRILLS = na('no Drill objects: the course runs on the vocal stack / the ear lessons');
const NO_FAMILIES = na('no technique families');

// ───────────────────────────── per-course fixtures (real catalogue families) ─────────────────────────────

interface FixtureDecl {
  /** Real families of the course (asserted to exist in the catalogue below). */
  families: string[];
  /** DrillSettings / spec instrument; null = the course plays no Drill. */
  inst: HubInst | null;
  /** The instrument its own phrases (licks, Encore) are on; null = none. */
  lick: LickInstrument | null;
}
const FIXTURE_DECL = {
  ear: { families: [], inst: null, lick: null },
  voice: { families: ['v-pitch', 'v-scat'], inst: null, lick: 'voice' },
  // piano families mostly carry k-, some none ('scales'): both are piano
  keys: { families: ['k-first', 'scales'], inst: 'piano', lick: 'piano' },
  guitar: { families: ['g-first', 'g-scales'], inst: 'guitar', lick: 'guitar' },
  bass: { families: ['b-first', 'b-walk'], inst: 'bass', lick: 'bass' },
  drums: { families: ['d-first', 'd-rock'], inst: 'drums', lick: null },
} satisfies Record<CourseId, FixtureDecl>;

interface Fixture { id: string; families: string[]; inst: string | null; lick: string | null; drill: Drill | null }

const realDrill = (fam: string, inst: HubInst): Drill => {
  const f = families(inst).find((x) => x.id === fam);
  if (!f) throw new Error(`fixture family ${fam} is not in the ${inst} catalogue`);
  return levelDrills(f.levels[0], 'fifths-up')[0];
};
const realFixture = (c: CourseId): Fixture => {
  const d: FixtureDecl = FIXTURE_DECL[c];
  return { id: c, families: d.families, inst: d.inst, lick: d.lick, drill: d.inst && d.families.length ? realDrill(d.families[0], d.inst) : null };
};

/** The negative self-test's fake course: a monophonic 'sax' with s- families. Its drill is a real piano drill relabelled
 *  (so every probe gets a structurally valid Drill and only the course identity is new). */
const FAKE = 'sax';
const fakeFixture = (): Fixture => {
  const base = realDrill('scales', 'piano');
  const spec = { ...base.spec, family: 's-long' as FamilyId, instrument: 'sax' as unknown as HubInst };
  return { id: FAKE, families: ['s-long'], inst: 'sax', lick: 'sax', drill: { ...base, spec, itemId: base.itemId.replace(/^[^:]+/, 's-long') } };
};

// ───────────────────────────── probes ─────────────────────────────

interface Probe {
  /** file + function: the place a gap is reported at */
  place: string;
  /** inventory keys (PREFIX_SITES / FALLBACK_SITES `${file} ${fn}`) this probe exercises at runtime */
  covers: string[];
  declared: Readonly<Record<string, unknown>>;
  run: (fx: Fixture) => unknown;
}
/** A probe whose decisions must name every CourseId (compile time) and whose run must agree with them (runtime). */
function probe<T>(place: string, covers: string[], declared: Record<CourseId, T | Na>, run: (fx: Fixture) => unknown): Probe {
  return { place, covers, declared, run };
}
/** Run once per family of the fixture; one value when they agree, else the list. */
const perFamily = <T>(fx: Fixture, f: (fam: string) => T): T | T[] => {
  const xs = fx.families.map(f);
  return xs.every((x) => JSON.stringify(x) === JSON.stringify(xs[0])) ? xs[0] : xs;
};
const drillOf = (fx: Fixture): Drill => {
  if (!fx.drill) throw new Error('no drill');
  return fx.drill;
};
/**
 * Run a drill probe twice: on the drill as generated (spec.instrument set) and on a copy with spec.instrument removed,
 * so the family prefix alone must decide (most sites test `instrument === … || family.startsWith(…)`: without the second
 * run the prefix branch would be dead in this test). Equal → the value; different → both, which never matches a decision.
 */
const both = <T>(fx: Fixture, f: (d: Drill) => T): T | { withInstrument: T; prefixOnly: T } => {
  const d = drillOf(fx);
  const a = f(d);
  const b = f({ ...d, spec: { ...d.spec, instrument: undefined } });
  return JSON.stringify(a) === JSON.stringify(b) ? a : { withInstrument: a, prefixOnly: b };
};
/** A copy of a drill with four alternating-then-doubled hand strokes (R L R R) — sticking-shaped. */
const stickingDrill = (d: Drill): Drill => {
  const n0 = d.notes[0];
  return { ...d, notes: ['R', 'L', 'R', 'R'].map((hand, i) => ({ ...n0, beat: i, hand: hand as 'R' | 'L', chordId: undefined })) };
};
const M = { verdict: 'clean', accuracy: 1 } as unknown as TakeMetrics;
const phraseOn = (lick: string): string | null => {
  const a: PhraseAssignment = { v: 1, name: 'x', homeKey: 0, minor: false, meter: 4, swing: 0.5, chords: [], rh: [[0, 0, 1]], lh: [], instrument: 'piano', plan: { goalBpm: 100, keys: 'all', order: 'easiest', hands: 'R', band: false } };
  const ref = encodePhraseRef(a).replace('"i":"p"', `"i":"${lick[0]}"`);
  return decodePhraseRef(ref)?.instrument ?? null;
};

const PROBES: Probe[] = [
  // ── family → course / instrument classifiers (silent default: piano / keys) ──
  probe('engine/snapshot.ts courseOfFamily', ['engine/snapshot.ts courseOfFamily'],
    // KNOWN GAP (today): a voice family reads as 'keys' — R1 replaces the prefix chain with the registry
    { ear: NO_FAMILIES, voice: 'keys', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => perFamily(fx, courseOfFamily)),
  probe('engine/badgeCtx.ts itemCourse', ['engine/badgeCtx.ts itemCourse'],
    { ear: NO_FAMILIES, voice: 'voice', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => perFamily(fx, (f) => itemCourse(`${f}:x:0`, f))),
  probe('engine/badgeCtx.ts parseItem', ['engine/badgeCtx.ts parseItem'],
    { ear: NO_FAMILIES, voice: 'one-segment kind', keys: 'one-segment kind', guitar: 'one-segment kind', bass: 'one-segment kind', drums: 'two-segment kind' },
    (fx) => perFamily(fx, (f) => (parseItem({ itemId: `${f}:1:rock:0`, family: f, key: 0 } as never).kind === '1:rock' ? 'two-segment kind' : 'one-segment kind'))),
  probe('engine/analysis/keyMastery.ts instrumentOf', ['engine/analysis/keyMastery.ts NO_KEYS', 'engine/analysis/keyMastery.ts instrumentOf'],
    { ear: NO_FAMILIES, voice: 'voice', keys: 'piano', guitar: 'guitar', bass: 'bass', drums: null } satisfies Record<CourseId, KeyInstrument | null | Na>,
    (fx) => perFamily(fx, (f) => instrumentOf(f as FamilyId))),
  probe('engine/drills/offerLevel.ts instOfFamily', ['engine/drills/offerLevel.ts instOfFamily'],
    { ear: NO_FAMILIES, voice: na('voice families are not offered through the drill hub'), keys: 'piano', guitar: 'guitar', bass: 'bass', drums: 'drums' } satisfies Record<CourseId, HubInst | Na>,
    (fx) => perFamily(fx, instOfFamily)),
  probe('engine/courseStart.ts DRILL_PREFIX (courseHasProgress)', ['engine/courseStart.ts DRILL_PREFIX'],
    // a family's items count as progress in exactly its own course (voice counts vocal levels instead)
    { ear: NO_FAMILIES, voice: [], keys: ['keys'], guitar: ['guitar'], bass: ['bass'], drums: ['drums'] },
    (fx) => perFamily(fx, (f) => [...COURSE_IDS, ...(COURSE_IDS.includes(fx.id as CourseId) ? [] : [fx.id])].filter((c) => courseHasProgress(c as CourseId, { history: [], drillFamilies: [f] } as never)))),
  probe('engine/drills/drums.ts isDrumFamily', ['engine/drills/drums.ts isDrumFamily'],
    { ear: NO_FAMILIES, voice: false, keys: false, guitar: false, bass: false, drums: true },
    (fx) => perFamily(fx, isDrumFamily)),
  probe('engine/drills/drums.ts placeDrums', ['engine/drills/drums.ts placeDrums'],
    { ear: NO_FAMILIES, voice: 'not placed', keys: 'not placed', guitar: 'not placed', bass: 'not placed', drums: 'placed' },
    (fx) => perFamily(fx, (f) => (placeDrums({}, [{ id: f as FamilyId, levels: 3 }])[f as FamilyId] === undefined ? 'not placed' : 'placed'))),

  // ── drill classifiers (silent default: piano technique) ──
  probe('engine/drills/events.ts drillEvents (isGuitarDrill / isBassTechDrill / isDrumDrill / secondTag)',
    ['engine/drills/events.ts isGuitarDrill', 'engine/drills/events.ts isBassTechDrill', 'engine/drills/events.ts isDrumDrill', 'engine/drills/events.ts secondTag'],
    // the technique sub-skill (isDrumDrill / isBassTechDrill / isGuitarDrill) and the timing share (secondTag: the d- catch-all
    // gives drums 0.3; keys and bass get the evenness 0.2)
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'instrument/piano-tech@0.8 + timing/subdivide@0.2', guitar: 'instrument/guitar-tech@1', bass: 'instrument/bass-tech@0.8 + timing/subdivide@0.2', drums: 'instrument/drum-tech@0.7 + timing/subdivide@0.3' },
    (fx) => both(fx, (d) => drillEvents(d, M, '2026-12-04T00:00:00Z', 's', 0)[0]?.tags?.map((t) => `${t.sub}@${t.w}`).join(' + '))),
  probe('engine/drills/events.ts isGuitarDrill', [],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: false, guitar: true, bass: true, drums: false },
    (fx) => both(fx, isGuitarDrill)),
  probe('engine/drills/events.ts isBassTechDrill', [],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: false, guitar: false, bass: true, drums: false },
    (fx) => both(fx, isBassTechDrill)),
  probe('engine/drills/events.ts isDrumDrill', [],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: false, guitar: false, bass: false, drums: true },
    (fx) => both(fx, isDrumDrill)),
  probe('engine/drills/tierBounds.ts drillInst', ['engine/drills/tierBounds.ts drillInst'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'piano', guitar: 'guitar', bass: 'bass', drums: na('drums are tiered by the drum ladder, not TierInst') } satisfies Record<CourseId, TierInst | Na>,
    (fx) => both(fx, drillInst)),
  probe('engine/drills/touch.ts pianoTouch', ['engine/drills/touch.ts pianoTouch'],
    // true = graded for piano touch (velocity) on MIDI
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: true, guitar: false, bass: false, drums: na('drum velocity is graded by drumAnalyze, not pianoTouch') },
    (fx) => both(fx, (d) => pianoTouch(d, false))),
  probe('engine/drills/guitarAnalyze.ts isBassDrill', ['engine/drills/guitarAnalyze.ts isBassDrill'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: false, guitar: false, bass: true, drums: false },
    (fx) => both(fx, isBassDrill)),
  probe('ui/DrillTake.tsx isBassDrill', ['ui/DrillTake.tsx isBassDrill'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: false, guitar: false, bass: true, drums: false },
    (fx) => both(fx, uiIsBassDrill)),
  probe('engine/drills/notMeasured.ts notMeasuredLine', ['engine/drills/notMeasured.ts isBass'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'piano line', guitar: 'guitar line', bass: 'bass line', drums: 'drum line' },
    (fx) => {
      const line = (d: Drill) => {
        const en = notMeasuredLine(d, 'mic').en;
        return /each stroke/.test(en) ? 'drum line' : en === 'Not measured: tone and posture.' ? 'bass line' : /buzz, muting/.test(en) ? 'guitar line' : /inside a chord/.test(en) ? 'piano line' : en;
      };
      return both(fx, line);
    }),
  probe('engine/analysis/groove.ts feedsGroove', ['engine/analysis/groove.ts feedsGroove'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: false, guitar: false, bass: true, drums: false },
    (fx) => both(fx, feedsGroove)),
  probe('engine/channelPlan.ts fadeable', ['engine/channelPlan.ts fadeable'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: true, guitar: true, bass: true, drums: false },
    (fx) => both(fx, (d) => fadeable({ ...d, show: undefined, untimed: undefined, listen: undefined, phrase: undefined, form: undefined, chart: undefined, goal: {} } as unknown as Drill))),
  probe('engine/drills/bandTimeline.ts unisonLine', ['engine/drills/bandTimeline.ts unisonLine'],
    // with a unison part and no written line: pitched courses double their own notes, drums none
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'doubles', guitar: 'doubles', bass: 'doubles', drums: 'silent' },
    (fx) => both(fx, (d) => (unisonLine({ ...d, unison: {} } as unknown as Drill).length ? 'doubles' : 'silent'))),
  probe('engine/fingering/drums.ts isMixedSticking', ['engine/fingering/drums.ts isMixedSticking'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: false, guitar: false, bass: false, drums: true },
    (fx) => both(fx, (d) => isMixedSticking(stickingDrill(d)))),
  probe('engine/drills/custom.ts customFromDrill', ['engine/drills/custom.ts customFromDrill'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'piano', guitar: 'guitar', bass: 'bass', drums: na('drum items are not copied into the drill creator') },
    (fx) =>
      both(fx, (d) => {
        const c = customFromDrill(d, 'x', '2026-12-04T00:00:00Z');
        return c ? (c.instrument ?? 'piano') : null;
      })),
  probe('engine/drills/plan.ts withBassTuning', ['engine/drills/plan.ts withBassTuning'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'unchanged', guitar: 'unchanged', bass: 'retuned', drums: 'unchanged' },
    (fx) => both(fx, (d) => (withBassTuning([{ ...d, spec: { ...d.spec, tuning: undefined } }], 'bass5')[0].spec.tuning === 'bass5' ? 'retuned' : 'unchanged'))),
  probe('engine/drills/generate.ts generateRaw (dispatch by prefix)', ['engine/drills/generate.ts generateRaw', 'engine/drills/guitar.ts generateGuitar'],
    // which generator built it, seen as the spec instrument it stamps (piano leaves it empty)
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'piano', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => {
      const d = drillOf(fx);
      try {
        return generate({ ...d.spec, instrument: undefined }).spec.instrument ?? 'piano';
      } catch {
        return 'throws';
      }
    }),

  // ── lookups with a fallback (silent default: piano / keys / Ear) ──
  probe('engine/courses.ts courseOf', ['engine/courses.ts courseOf'],
    { ear: 'ear', voice: 'voice', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => courseOf(fx.id).id),
  probe('engine/courses.ts normCourse', [],
    { ear: 'ear', voice: 'voice', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => normCourse(fx.id)),
  probe('engine/encore/assign.ts decodePhraseRef', ['engine/encore/assign.ts decodePhraseRef'],
    { ear: na('no phrases'), voice: 'voice', keys: 'piano', guitar: 'guitar', bass: 'bass', drums: na('no pitched phrases') } satisfies Record<CourseId, LickInstrument | Na>,
    (fx) => phraseOn(fx.lick ?? '?')),
  probe('engine/encore/assign.ts submissionKey', ['engine/encore/assign.ts submissionKey'],
    { ear: na('no phrases'), voice: 'voice', keys: 'piano', guitar: 'guitar', bass: 'bass', drums: na('no pitched phrases') } satisfies Record<CourseId, LickInstrument | Na>,
    (fx) => submissionKey({ kind: 'phrase', key: 0, bpm: 100, inst: fx.lick })?.inst ?? null),
  probe('ui/drillAreas.ts drillCourseOf', ['ui/drillAreas.ts drillCourseOf'],
    { ear: NOT_DRILLS, voice: NOT_DRILLS, keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => drillCourseOf(fx.inst as DrillInst)),

  // ── course-level decisions ──
  probe('engine/testPlacement.ts instrumentOfCourse', [],
    { ear: null, voice: null, keys: 'piano', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => instrumentOfCourse(fx.id as CourseId)),
  probe('engine/drills/tiers.ts courseTopTier', [],
    { ear: na('Ear ranks by skills, not technique tiers'), voice: 7, keys: 8, guitar: 8, bass: 8, drums: 8 },
    (fx) => courseTopTier(fx.id)),
  probe('engine/dailyAllocation.ts DA_COURSES', [],
    // drums and Ear have no daily allocation yet (research §1.2) — an explicit decision, not an omission
    { ear: false, voice: true, keys: true, guitar: true, bass: true, drums: false },
    (fx) => DA_COURSES.includes(fx.id as CourseId)),
  probe('engine/axes.ts AXES (non-empty)', [],
    { ear: true, voice: true, keys: true, guitar: true, bass: true, drums: true },
    (fx) => (AXES[fx.id as CourseId]?.length ?? 0) > 0),

  // ── course lists inside regexes (silent null for a course not in the alternation; SPEC-COURSE-REGISTRY §2.2.2) ──
  probe('engine/repertoire.ts parseRepLesson', ['engine/repertoire.ts parseRepLesson'],
    { ear: 'ear', voice: 'voice', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => parseRepLesson(`rep-${fx.id}-x`)?.course ?? null),
  probe('engine/repLibrary.ts parsePieceKey', ['engine/repLibrary.ts parsePieceKey'],
    { ear: 'ear', voice: 'voice', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => { const r = parsePieceKey(`rep:${fx.id}:x`); return r && r.kind === 'rep' ? r.course : null; }),
  probe('engine/itemAssign.ts itemOfAssign', ['engine/itemAssign.ts itemOfAssign'],
    { ear: 'piece', voice: 'piece', keys: 'piece', guitar: 'piece', bass: 'piece', drums: 'piece' },
    (fx) => itemOfAssign({ kind: 'piece', ref: `rep:${fx.id}:x` })?.k ?? null),
  probe('engine/styleFocus.ts parseFocusRef', ['engine/styleFocus.ts parseFocusRef'],
    { ear: 'ear', voice: 'voice', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => parseFocusRef(`focus:${fx.id}:jazz`)?.course ?? null),
  probe('engine/sessionIds.ts testOf (SESSION_COURSES)', ['engine/sessionIds.ts SESSION_COURSES'],
    // the server twin toneturn_test_of (teacher_view_0.sql:82–88) has the same six ids (tests/tvResultKind.test.ts pins the text)
    { ear: 'ear', voice: 'voice', keys: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' },
    (fx) => testOf(testSessionId(fx.id as CourseId, false, 1))?.course ?? null),
];

// ───────────────────────────── full per-course tables (tsc checks them; the fake course must be named) ─────────────────────────────

const FULL_TABLES: Record<string, Readonly<Record<string, unknown>>> = {
  'engine/courses.ts COURSE_AREAS': COURSE_AREAS,
  'engine/courses.ts COURSE_PLACEMENT_SKILLS': COURSE_PLACEMENT_SKILLS,
  'engine/axes.ts AXES': AXES,
  'content/openers.ts COURSE_OPENERS': COURSE_OPENERS,
  'engine/courseStart.ts PROMISE': PROMISE,
  'engine/courseStart.ts LADDER': LADDER,
  'engine/courseStart.ts PERSONAL_GOALS': PERSONAL_GOALS,
  'engine/courseStart.ts TASTES': TASTES,
  'engine/courseStart.ts REAL_MUSIC': REAL_MUSIC,
  'engine/workout2.ts WORKOUT_GAMES': WORKOUT_GAMES,
  'ui/courseRows.ts COURSE_GAMES': COURSE_GAMES,
  'ui/courseRows.ts COURSE_ROWS': COURSE_ROWS,
  'ui/courseRows.ts COURSE_NAV': COURSE_NAV,
  'ui/navRegistry.ts COURSE_PLACE_TX': COURSE_PLACE_TX,
};

// ───────────────────────────── Partial / string-keyed course tables: present, or absent on purpose ─────────────────────────────

type Presence = true | Na;
interface PartialTable { file: string; name: string; keys: () => string[]; decl: Record<CourseId, Presence> }
const SRC = join(__dirname, '..', 'src');
/** Every source file is read once per run (review round 5 B1: twelve ratchets used to re-read ~40 MB of src/ each). */
const TEXT = new Map<string, string>();
const textOf = (p: string): string => {
  let t = TEXT.get(p);
  if (t === undefined) TEXT.set(p, (t = readFileSync(p, 'utf8')));
  return t;
};
const read = (rel: string): string => textOf(join(SRC, rel));

/** Top-level keys of an object literal `NAME…= { … }` in a source file (strings, comments and regex literals skipped). */
export function literalKeys(src: string, name: string): string[] {
  const at = src.search(new RegExp(`(const|let)\\s+${name}\\b[^=]*=`));
  if (at < 0) throw new Error(`${name}: declaration not found`);
  let i = src.indexOf('{', src.indexOf('=', at));
  const keys: string[] = [];
  let depth = 0;
  let expectKey = false;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); continue; }
    if (ch === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (ch === "'" || ch === '"' || ch === '`') {
      const end = (() => { let j = i + 1; while (src[j] !== ch) j += src[j] === '\\' ? 2 : 1; return j; })();
      if (depth === 1 && expectKey && /^\s*:/.test(src.slice(end + 1))) keys.push(src.slice(i + 1, end));
      expectKey = false;
      i = end;
      continue;
    }
    if (ch === '/' && /[(,=:[!&|?{};]\s*$/.test(src.slice(Math.max(0, i - 40), i))) {
      let j = i + 1, cls = false;
      while (j < src.length && (src[j] !== '/' || cls)) { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
      i = j;
      continue;
    }
    if ('{[('.includes(ch)) { depth++; expectKey = depth === 1; continue; }
    if ('}])'.includes(ch)) { depth--; if (depth === 0) break; continue; }
    if (depth === 1 && ch === ',') { expectKey = true; continue; }
    if (depth === 1 && expectKey && /[A-Za-z_$]/.test(ch)) {
      const m = /^([A-Za-z_$][\w$]*)\s*:/.exec(src.slice(i));
      // a `course: null` row (R1 step 6: a full Record with an explicit absent course) is not an entry
      if (m && !/^\s*null\b/.test(src.slice(i + m[0].length))) keys.push(m[1]);
      expectKey = false;
      if (m) i += m[1].length - 1;
      continue;
    }
    if (depth === 1 && !/\s/.test(ch)) expectKey = false;
  }
  return keys;
}
const staticKeys = (file: string, name: string) => () => literalKeys(read(file), name);
/** The keys with an entry: a `null` value is an explicit absent course (R1 step 6), not an entry. */
const runtimeKeys = (t: object) => () => Object.entries(t).filter(([, v]) => v !== null).map(([k]) => k);

const ALL: Presence = true;
const PARTIAL_TABLES: PartialTable[] = [
  { file: 'content/openers.ts', name: 'JAZZ_LEG', keys: runtimeKeys(JAZZ_LEG), decl: { ear: ALL, voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'content/openers.ts', name: 'COURSE_UNIT', keys: runtimeKeys(COURSE_UNIT), decl: { ear: na('Ear units open from the theme opener'), voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'content/openers.ts', name: 'TOP_UNIT_FAMILIES', keys: staticKeys('content/openers.ts', 'TOP_UNIT_FAMILIES'), decl: { ear: na('no technique families'), voice: na('voice tops are vocal programs'), keys: ALL, guitar: ALL, bass: ALL, drums: na('no top units yet') } },
  { file: 'engine/badgeCatalog.ts', name: 'LICK_INST', keys: staticKeys('engine/badgeCatalog.ts', 'LICK_INST'), decl: { ear: na('no licks'), voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: na('no pitched licks') } },
  { file: 'engine/courses.ts', name: 'THEORY_SHARED_LESSONS', keys: runtimeKeys(THEORY_SHARED_LESSONS), decl: { ear: na('owns these lessons'), voice: na('VOICE_SHARED_LESSONS instead'), keys: ALL, guitar: ALL, bass: ALL, drums: na('no shared harmony lessons') } },
  { file: 'engine/courseSections.ts', name: 'COURSE_SECTIONS', keys: runtimeKeys(COURSE_SECTIONS), decl: { ear: na('Ear areas are its skills, not sections'), voice: na('voice areas come from axes.ts (SPEC-VOICE-2 §4.1)'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'engine/courseSocial.ts', name: 'COURSE_SUB', keys: runtimeKeys(COURSE_SUB), decl: { ear: na('no technique sub-skill'), voice: na('voice ranks by vocal tier'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'engine/courseSocial.ts', name: 'COURSE_SETS', keys: staticKeys('engine/courseSocial.ts', 'COURSE_SETS'), decl: { ear: ALL, voice: ALL, keys: na('an instrument course keeps every set'), guitar: na('an instrument course keeps every set'), bass: na('an instrument course keeps every set'), drums: ALL } },
  { file: 'engine/registry/owner.ts', name: 'drillPrefix', keys: () => COURSE_IDS.filter((c) => familyOwner({ family: 'x' }, { legacy: 'drillPrefix', course: c }) !== null), decl: { ear: na('no families'), voice: na('vocalPassed instead'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'engine/courseStart.ts', name: 'JAZZ_WELL', keys: staticKeys('engine/courseStart.ts', 'JAZZ_WELL'), decl: { ear: na('Ear jazz tastes are JAZZ_TASTES'), voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: na('no jazz taste for drums yet') } },
  { file: 'engine/daHome.ts', name: 'FAMILY_HOME', keys: staticKeys('engine/daHome.ts', 'FAMILY_HOME'), decl: { ear: na('not in DA_COURSES'), voice: na('vocalSource homes its own items'), keys: ALL, guitar: ALL, bass: ALL, drums: na('not in DA_COURSES') } },
  { file: 'engine/pathBonus.ts', name: 'PLAYS', keys: staticKeys('engine/pathBonus.ts', 'PLAYS'), decl: { ear: na('plays nothing'), voice: na('sung steps, not forPlays'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'engine/workout2.ts', name: 'JAZZ_WORKOUT_GAMES', keys: runtimeKeys(JAZZ_WORKOUT_GAMES), decl: { ear: ALL, voice: na('no jazz workout games for voice yet'), keys: ALL, guitar: ALL, bass: ALL, drums: na('no jazz games for drums yet') } },
  { file: 'ui/Arcade.tsx', name: 'COURSE_BLURB', keys: staticKeys('ui/Arcade.tsx', 'COURSE_BLURB'), decl: { ear: na('shared words'), voice: na('shared words'), keys: na('KEYS_TX instead'), guitar: ALL, bass: ALL, drums: na('DRUMS_BLURB instead') } },
  { file: 'ui/courseRows.ts', name: 'JAZZ_ROWS', keys: runtimeKeys(JAZZ_ROWS), decl: { ear: na('no extra jazz row'), voice: ALL, keys: na('no extra jazz row'), guitar: na('no extra jazz row'), bass: na('no extra jazz row'), drums: na('no extra jazz row') } },
  { file: 'ui/recKeep.ts', name: 'INST_OF_COURSE', keys: staticKeys('ui/recKeep.ts', 'INST_OF_COURSE'), decl: { ear: na('nothing recorded on an instrument'), voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'ui/StyleTaster.tsx', name: 'INST', keys: staticKeys('ui/StyleTaster.tsx', 'INST'), decl: { ear: na('no instrument taster'), voice: na('sung taster'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  // string-keyed course tables (tsc cannot see them at all)
  { file: 'engine/courses.ts', name: 'INSTR', keys: runtimeKeys(INSTR), decl: { ear: na('not an instrument'), voice: na('voice steps are sung, not forPlays'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'ui/dailyPlan.ts', name: 'CHAIN_INSTS', keys: staticKeys('ui/dailyPlan.ts', 'CHAIN_INSTS'), decl: { ear: na('not in DA_COURSES'), voice: na('vocalSource, no ladder chain'), keys: ALL, guitar: ALL, bass: ALL, drums: na('not in DA_COURSES') } },
  { file: 'ui/dailyPlan.ts', name: 'WARM_ROTATION', keys: staticKeys('ui/dailyPlan.ts', 'WARM_ROTATION'), decl: { ear: na('not in DA_COURSES'), voice: na('vocalSource warms up itself'), keys: ALL, guitar: ALL, bass: ALL, drums: na('not in DA_COURSES') } },
];
/** The inline `({ ear: null, keys: …, … } satisfies Record<CourseId, number | null>)[co] ?? NaN` badge supplies: a null course is NaN (step 6). */
const BADGE_SUPPLY_ABSENT: Record<CourseId, Presence>[] = [
  { ear: na('no licks'), voice: na('vocal programs'), keys: ALL, guitar: ALL, bass: ALL, drums: na('no licks') },
  { ear: na('no technique items'), voice: na('vocal programs'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL },
  { ear: na("'unbounded' branch"), voice: na('not offered for voice'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL },
  { ear: na("'unbounded' branch"), voice: na('not offered for voice'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL },
  { ear: na('not offered for ear'), voice: na('not offered for voice'), keys: na("'unbounded' branch"), guitar: ALL, bass: ALL, drums: ALL },
];
const badgeSupplyKeys = (): string[][] =>
  read('engine/badgeCatalog.ts')
    .split('\n')
    .filter((l) => /satisfies Record<CourseId, number \| null>\)\[co\]/.test(l))
    .map((l) => [...(/\(\{([^}]*)\}\s*satisfies Record<CourseId, number \| null>/.exec(l)?.[1] ?? '').matchAll(/(\w+):\s*(?!\s|null\b)/g)].map((m) => m[1]));

// ───────────────────────────── local instrument unions: one decision per course (compile-time) ─────────────────────────────

/** Each local instrument union (research §1.1 "~25 unions") and what a course maps to in it; null = not part of it. */
interface UnionRow {
  TestCourse: TestCourse | null;
  KeyInstrument: KeyInstrument | null;
  LadderInst: LadderInst | null;
  TuneLadderInst: TuneLadderInst | null;
  TierInst: TierInst | null;
  TuneInst: TuneInst | null;
  NeckInstrument: NeckInstrument | null;
  HeadInstrument: HeadInstrument | null;
  PlaybackInst: PlaybackInst | null;
  LickInstrument: LickInstrument | null;
  SubInst: SubInst | null;
  PieceInstrumentId: PieceInstrumentId | null;
  RiffInstrument: RiffInstrument | null;
  ChannelCourse: ChannelCourse | null;
  PartnerInstrument: PartnerInstrument | null;
  ItemInput: ItemInput | null;
  DrillInst: DrillInst | null;
  HubInst: HubInst | null;
}
const UNION_ROWS = {
  ear: { TestCourse: null, KeyInstrument: null, LadderInst: null, TuneLadderInst: null, TierInst: null, TuneInst: null, NeckInstrument: null, HeadInstrument: null, PlaybackInst: null, LickInstrument: null, SubInst: null, PieceInstrumentId: null, RiffInstrument: null, ChannelCourse: null, PartnerInstrument: null, ItemInput: null, DrillInst: null, HubInst: null },
  voice: { TestCourse: 'voice', KeyInstrument: 'voice', LadderInst: null, TuneLadderInst: null, TierInst: null, TuneInst: null, NeckInstrument: null, HeadInstrument: null, PlaybackInst: null, LickInstrument: 'voice', SubInst: null, PieceInstrumentId: null, RiffInstrument: null, ChannelCourse: null, PartnerInstrument: 'voice', ItemInput: 'sung', DrillInst: null, HubInst: null },
  keys: { TestCourse: 'keys', KeyInstrument: 'piano', LadderInst: 'piano', TuneLadderInst: 'piano', TierInst: 'piano', TuneInst: null, NeckInstrument: null, HeadInstrument: 'piano', PlaybackInst: 'keys', LickInstrument: 'piano', SubInst: 'piano', PieceInstrumentId: 'piano', RiffInstrument: 'keys', ChannelCourse: 'keys', PartnerInstrument: 'piano', ItemInput: 'keys', DrillInst: 'piano', HubInst: 'piano' },
  guitar: { TestCourse: 'guitar', KeyInstrument: 'guitar', LadderInst: 'guitar', TuneLadderInst: 'guitar', TierInst: 'guitar', TuneInst: 'guitar', NeckInstrument: 'guitar', HeadInstrument: 'guitar', PlaybackInst: 'guitar', LickInstrument: 'guitar', SubInst: 'guitar', PieceInstrumentId: 'guitar', RiffInstrument: 'guitar', ChannelCourse: 'guitar', PartnerInstrument: 'guitar', ItemInput: 'guitar', DrillInst: 'guitar', HubInst: 'guitar' },
  bass: { TestCourse: 'bass', KeyInstrument: 'bass', LadderInst: 'bass', TuneLadderInst: 'bass', TierInst: 'bass', TuneInst: 'bass', NeckInstrument: 'bass', HeadInstrument: null, PlaybackInst: 'bass', LickInstrument: 'bass', SubInst: 'bass', PieceInstrumentId: null, RiffInstrument: 'bass', ChannelCourse: 'bass', PartnerInstrument: 'bass', ItemInput: 'guitar', DrillInst: 'bass', HubInst: 'bass' },
  drums: { TestCourse: 'drums', KeyInstrument: null, LadderInst: null, TuneLadderInst: null, TierInst: null, TuneInst: null, NeckInstrument: null, HeadInstrument: null, PlaybackInst: null, LickInstrument: null, SubInst: null, PieceInstrumentId: null, RiffInstrument: null, ChannelCourse: 'drums', PartnerInstrument: 'drums', ItemInput: 'drums', DrillInst: 'drums', HubInst: 'drums' },
} satisfies Record<CourseId, UnionRow>;

// ───────────────────────────── family classifiers: today's answers, and the named wrong ones (SPEC-COURSE-REGISTRY §2.2.1) ─────────────────────────────
// Eight classifier columns are computed for EVERY catalogue family (owner = the catalogue it is in) and for the edge ids
// (owner declared here). Every answer that differs from the owner's must be matched by exactly one KNOWN_GAPS entry; every
// entry must match at least one wrong answer (a fixed gap is removed here in the same commit as the fix); and the edge
// rows are pinned byte for byte, wrong answers included.
type Owner = { course: CourseId; inst: KeyInstrument | 'drums' } | null;
interface Answers {
  courseOfFamily: CourseId; itemCourse: CourseId | null; instrumentOf: KeyInstrument | null; instOfFamily: HubInst;
  game: boolean; progressIn: CourseId[]; evenCv: boolean; gameTitle: boolean | null; gameVerified: boolean | null;
}
type Col = Exclude<keyof Answers, 'game'>;
const COLS: Col[] = ['courseOfFamily', 'itemCourse', 'instrumentOf', 'instOfFamily', 'progressIn', 'evenCv', 'gameTitle', 'gameVerified'];
/** The two games the edge rows use: one verified, one not (verifiedContent.ts). */
const EDGE_GAMES: Record<string, boolean> = { rootsear: true, call5432: false };
const gameOf = (f: string): string | null => /^[a-z]-game-(.+)$/.exec(f)?.[1] ?? null;
const P: Owner = { course: 'keys', inst: 'piano' };
const EDGE_OWNERS: Record<string, Owner> = {
  'g-bass': { course: 'bass', inst: 'bass' }, scales: P, 'b-up-arco': { course: 'bass', inst: 'bass' }, 'v-pitch': { course: 'voice', inst: 'voice' },
  'k-game-rootsear': P, 'k-game-call5432': P, 'g-game-rootsear': { course: 'guitar', inst: 'guitar' }, 'b-game-rootsear': { course: 'bass', inst: 'bass' },
  'v-game-rootsear': { course: 'voice', inst: 'voice' }, 'v-game-call5432': { course: 'voice', inst: 'voice' },
  'd-first': { course: 'drums', inst: 'drums' }, licks: null, custom: null, transcribe: null,
};
const itemIdOf = (f: string) => (f === 'licks' ? 'lick:a:piano:0' : `${f}:x:0`);
const EVEN_M = { verdict: 'clean', hands: 'RL', cv: 0.05, bpm: 100 };
const todayAnswers = (f: string): Answers => {
  const g = gameOf(f);
  return {
    courseOfFamily: courseOfFamily(f),
    itemCourse: itemCourse(itemIdOf(f), f),
    instrumentOf: instrumentOf(f as FamilyId),
    instOfFamily: instOfFamily(f),
    game: isGameKeyFamily(f),
    progressIn: COURSE_IDS.filter((c) => courseHasProgress(c, { history: [], drillFamilies: [f] } as never)),
    evenCv: evenCvWrites({ family: f, itemId: itemIdOf(f), targetBpm: 100, passLog: [] } as never, EVEN_M).length > 0,
    gameTitle: g ? !!gameKeyTitle(f) : null,
    gameVerified: g ? itemIdVerified(`${f}:game:0`) : null,
  };
};
const intended = (f: string, o: Owner, fn: Col): unknown => {
  const g = gameOf(f);
  switch (fn) {
    case 'courseOfFamily': case 'itemCourse': return o?.course ?? null;
    case 'instrumentOf': return o && o.inst !== 'drums' ? o.inst : null;
    case 'instOfFamily': return o && o.inst !== 'voice' ? o.inst : null;
    case 'progressIn': return o && o.course !== 'voice' ? [o.course] : []; // voice counts its vocal levels, not families
    case 'evenCv': return o?.inst === 'piano'; // the piano evenness log
    case 'gameTitle': return g ? true : null;
    case 'gameVerified': return g ? (EDGE_GAMES[g] ?? true) : null;
  }
};
/** Every family the app knows: the catalogues (owner = the catalogue) + the edge ids (owner declared). */
const allOwners = (): Map<string, Owner> => {
  const m = new Map<string, Owner>();
  const put = (id: string, o: Owner) => {
    if (m.has(id) && JSON.stringify(m.get(id)) !== JSON.stringify(o)) throw new Error(`${id}: two catalogue owners`);
    m.set(id, o);
  };
  for (const f of families('piano')) put(f.id, P);
  for (const i of ['guitar', 'bass', 'drums'] as const) for (const f of families(i)) put(f.id, { course: i, inst: i });
  for (const f of VOICE_FAMILIES) put(f.id, { course: 'voice', inst: 'voice' });
  for (const [id, o] of Object.entries(EDGE_OWNERS)) put(id, o);
  return m;
};
/** The edge rows, pinned byte for byte (wrong answers included). */
const EDGE_TODAY: Record<string, Answers> = {
  'g-bass': { courseOfFamily: 'guitar', itemCourse: 'guitar', instrumentOf: 'bass', instOfFamily: 'guitar', game: false, progressIn: ['guitar'], evenCv: false, gameTitle: null, gameVerified: null },
  scales: { courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: 'piano', instOfFamily: 'piano', game: false, progressIn: ['keys'], evenCv: true, gameTitle: null, gameVerified: null },
  'b-up-arco': { courseOfFamily: 'bass', itemCourse: 'bass', instrumentOf: 'bass', instOfFamily: 'bass', game: false, progressIn: ['bass'], evenCv: false, gameTitle: null, gameVerified: null },
  'v-pitch': { courseOfFamily: 'keys', itemCourse: 'voice', instrumentOf: 'voice', instOfFamily: 'piano', game: false, progressIn: [], evenCv: false, gameTitle: null, gameVerified: null },
  'k-game-rootsear': { courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: 'piano', instOfFamily: 'piano', game: true, progressIn: ['keys'], evenCv: true, gameTitle: true, gameVerified: true },
  'k-game-call5432': { courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: 'piano', instOfFamily: 'piano', game: true, progressIn: ['keys'], evenCv: true, gameTitle: true, gameVerified: false },
  'g-game-rootsear': { courseOfFamily: 'guitar', itemCourse: 'guitar', instrumentOf: 'guitar', instOfFamily: 'guitar', game: true, progressIn: ['guitar'], evenCv: false, gameTitle: true, gameVerified: true },
  'b-game-rootsear': { courseOfFamily: 'bass', itemCourse: 'bass', instrumentOf: 'bass', instOfFamily: 'bass', game: true, progressIn: ['bass'], evenCv: false, gameTitle: true, gameVerified: true },
  'v-game-rootsear': { courseOfFamily: 'keys', itemCourse: 'voice', instrumentOf: 'voice', instOfFamily: 'piano', game: true, progressIn: [], evenCv: false, gameTitle: true, gameVerified: true },
  'v-game-call5432': { courseOfFamily: 'keys', itemCourse: 'voice', instrumentOf: 'voice', instOfFamily: 'piano', game: true, progressIn: [], evenCv: false, gameTitle: true, gameVerified: false },
  'd-first': { courseOfFamily: 'drums', itemCourse: 'drums', instrumentOf: null, instOfFamily: 'drums', game: false, progressIn: ['drums'], evenCv: false, gameTitle: null, gameVerified: null },
  licks: { courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: null, instOfFamily: 'piano', game: false, progressIn: ['keys'], evenCv: false, gameTitle: null, gameVerified: null },
  custom: { courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: null, instOfFamily: 'piano', game: false, progressIn: [], evenCv: false, gameTitle: null, gameVerified: null },
  transcribe: { courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: null, instOfFamily: 'piano', game: false, progressIn: ['keys'], evenCv: true, gameTitle: null, gameVerified: null },
};
/** Item ids classified by an id segment: badgeCtx itemCourse (lick: / tx:) and keyMastery phraseInstrument (lick:enc-…). */
const LICK_IDS: Record<string, { today: CourseId | null; owner: CourseId | null }> = {
  'lick:a:piano': { today: 'keys', owner: 'keys' },
  'lick:a:guitar': { today: 'guitar', owner: 'guitar' },
  'lick:a:bass': { today: 'bass', owner: 'bass' },
  'lick:a:voice': { today: 'voice', owner: 'voice' },
  'lick:a': { today: 'keys', owner: null },
  'lick:a:sax': { today: 'keys', owner: null },
  'tx:a': { today: null, owner: null },
};
const PHRASE_IDS: Record<string, KeyInstrument | null> = {
  'lick:enc-x:piano:0': 'piano', 'lick:enc-x:guitar:0': 'guitar', 'lick:enc-x:bass:0': 'bass', 'lick:enc-x:voice:0': 'voice',
  'lick:enc-x:sax:0': null, // no key map for an unknown instrument segment (today; R1 makes it loud)
};
type GapFn = Col | 'lickItem';
/** The wrong answers R1 keeps byte for byte (D11), each fixed afterwards as its own owner-visible step. Ids are predicates;
 *  `today` is the wrong value itself (a gap whose answer changes to another wrong value fails, not only a moved one). */
interface GapEntry { fn: GapFn; ids: RegExp; today: unknown }
const KNOWN_GAPS: Record<string, GapEntry[]> = {
  gBassAsGuitar: [
    { fn: 'courseOfFamily', ids: /^g-bass$/, today: 'guitar' }, { fn: 'itemCourse', ids: /^g-bass$/, today: 'guitar' },
    { fn: 'instOfFamily', ids: /^g-bass$/, today: 'guitar' }, { fn: 'progressIn', ids: /^g-bass$/, today: ['guitar'] },
  ],
  voiceAsKeysInSnapshot: [{ fn: 'courseOfFamily', ids: /^v-/, today: 'keys' }],
  voiceAsPianoInHub: [{ fn: 'instOfFamily', ids: /^v-/, today: 'piano' }],
  unownedAsKeys: [
    { fn: 'courseOfFamily', ids: /^(licks|custom|transcribe)$/, today: 'keys' }, { fn: 'itemCourse', ids: /^(licks|custom|transcribe)$/, today: 'keys' },
    { fn: 'instOfFamily', ids: /^(licks|custom|transcribe)$/, today: 'piano' }, { fn: 'progressIn', ids: /^(licks|transcribe)$/, today: ['keys'] },
  ],
  transcribeAsPianoEvenness: [{ fn: 'evenCv', ids: /^transcribe$/, today: true }],
  // SPEC-COURSE-REGISTRY step −1 fixes these two before step 0 (KNOWN_GAPS then 6)
  lickItemByIdSegment: [{ fn: 'lickItem', ids: /^lick:a(:sax)?$/, today: 'keys' }],
};
/** How many wrong answers each gap owns today (asserted: moving an answer between gaps fails). */
const GAP_SIZES: Record<string, number> = {
  gBassAsGuitar: 4, voiceAsKeysInSnapshot: 30, voiceAsPianoInHub: 30, unownedAsKeys: 11, transcribeAsPianoEvenness: 1,
  lickItemByIdSegment: 2,
};
interface Wrong { fn: GapFn; id: string; value: string }
const wrongAnswers = (): Wrong[] => {
  const out: Wrong[] = [];
  for (const [f, o] of allOwners()) {
    const t = todayAnswers(f);
    for (const fn of COLS) if (JSON.stringify(t[fn]) !== JSON.stringify(intended(f, o, fn))) out.push({ fn, id: f, value: JSON.stringify(t[fn]) });
  }
  for (const [id, r] of Object.entries(LICK_IDS)) if (r.today !== r.owner) out.push({ fn: 'lickItem', id, value: JSON.stringify(r.today) });
  return out.sort((a, b) => `${a.fn} ${a.id}`.localeCompare(`${b.fn} ${b.id}`));
};
const gapMatches = (e: GapEntry, w: Wrong): boolean => e.fn === w.fn && e.ids.test(w.id) && JSON.stringify(e.today) === w.value;
const gapFnId = (e: GapEntry, w: Wrong): boolean => e.fn === w.fn && e.ids.test(w.id);

/** A literal array with two or more course / instrument ids (§2.2.3). */
const L_ID = "'(?:ear|voice|keys|guitar|bass|drums|piano)'";
const L_ANY = "'[A-Za-z0-9-]+'"; // upper case too: the Settings instrument picker mixes ids and keys ('Bb'; review round 5 S2)
const COURSE_LIST_LITERAL_RE = new RegExp(`\\[\\s*(?:${L_ANY},\\s*)*${L_ID},\\s*(?:${L_ANY},\\s*)*${L_ID}(?:,\\s*${L_ANY})*,?\\s*\\]`, 'g');
/** A course / instrument id list inside a regex: an alternation with two or more ids (SPEC-COURSE-REGISTRY §2.2.2). */
const COURSE_IN_REGEX_RE = /\((?:\?:)?(?:[a-z]+\|)*(?:ear|keys|guitar|bass|drums|voice|piano)\|(?:[a-z]+\|)*(?:ear|keys|guitar|bass|drums|voice|piano)(?:\|[a-z]+)*\)/g;

// ───────────────────────────── one-way ratchets: per-file counts equal their ceilings; ceilings only fall (SPEC-COURSE-REGISTRY §2.6, §2.7) ─────────────────────────────
// tests/fixtures/courseWiringCeilings.json holds { patterns, ceilings }. Every file's count must EQUAL its ceiling: a new
// check fails ("use the registry"), a removed one fails until the ceiling is lowered (WIRING_CEILINGS_WRITE=1, same
// commit). One-way: the base is the ceilings file main has (origin/main, the copy CI checked), never HEAD. Against it:
//   • a ceiling above the base needs a RAISES entry (reviewed, with a reason); an entry the base already covers is stale;
//   • a ratchet whose pattern differs from the base's is counted with the BASE pattern too, and those counts must stay
//     within the base ceilings (+ RAISES): editing a pattern exempts nothing; the change itself is listed in PATTERN_CHANGES;
//   • a ratchet the base does not have is listed in NEW_RATCHETS (stale once main has it).
// Off CI the base is origin/main; no git or no origin/main fails closed. In CI (pages.yml on main, fetch-depth 2) the base
// is main before the push (RATCHET_BASE = github.event.before; main is fast-forwarded, so the tip carries every pushed
// commit), else the first parent (HEAD~1). Stale entries are an error off CI and only a warning in CI (they are stale on
// main by design the moment their branch lands; the first branch commit after the deploy removes them). A base without the
// file, or none, is equality only, with a warning.
const CEILINGS_REL = 'tests/fixtures/courseWiringCeilings.json';
const CEILINGS_FILE = join(__dirname, 'fixtures', 'courseWiringCeilings.json');
/** The files a ratchet counts in, as data (review round 5 nit 7): stored in the ceilings file, so editing a definition (or
 *  the file filter) is a scope change, not a silent narrowing. */
const SRC_FILE_RE = /\.tsx?$/;
const SCOPE_DEFS = {
  all: { files: SRC_FILE_RE.source, exclude: null },
  'not-audio': { files: SRC_FILE_RE.source, exclude: '^audio/' },
} as const satisfies Record<string, { files: string; exclude: string | null }>;
const inScope = (d: { exclude: string | null }) => (rel: string) => d.exclude === null || !new RegExp(d.exclude).test(rel);
const NOT_AUDIO = inScope(SCOPE_DEFS['not-audio']);
const C_ID = "'(?:ear|voice|keys|guitar|bass|drums)'";
/** 1–3 letter id prefixes that are not courses (item / lesson / result kinds). A prefix not listed here is counted, so a new
 *  course's prefix (tpt-, fl-, vn-, cla-, s-…; D18) still fails. */
const NON_COURSE_PREFIXES = ['arp', 'bh', 'bw', 'cc', 'cm', 'cx', 'da', 'dim', 'enc', 'gm', 'gop', 'gs', 'hl', 'hm', 'kl', 'lh', 'ln', 'log', 'my', 'pl', 'rep', 'rh', 'rm', 'sb', 'sf', 'sw', 'tn', 'to', 'tx', 'wk', 'xpc'];
const NC = `(?!(?:${NON_COURSE_PREFIXES.join('|')})-)`;
/** A regex id prefix: one letter set, an alternation with a one-letter member, or a 1–3 letter prefix not in the allow-list. */
const RX_PREFIX = `(?:\\((?:[a-z]+\\|)*[a-z](?:\\|[a-z]+)*\\)|\\[[a-z]+\\]|${NC}[a-z]{1,3})-`;
/** The file scopes a ratchet can count in. The scope is stored in the ceilings file with the pattern: narrowing it is a
 *  pattern change (review round 4 S4). */
const SCOPES = { all: inScope(SCOPE_DEFS.all), 'not-audio': NOT_AUDIO } as const;
type Scope = keyof typeof SCOPES;
const RATCHETS: Record<string, { re: RegExp; scope?: Scope }> = {
  /** startsWith('<1–3 letters>-'): family prefix checks (non-course kinds excluded by NON_COURSE_PREFIXES). */
  shortPrefix: { re: new RegExp(`startsWith\\(['"\`]${NC}[a-z]{1,3}-`, 'g') },
  /** /^(g|b|d|v)-/.test, /^[kgb]-game-(.+)$/.exec, .match(/^…-/) and the like. */
  regexPrefix: { re: new RegExp(`\\/\\^${RX_PREFIX}[^/\\n]*\\/[a-z]*\\.(?:test|exec)\\(|\\.match\\(\\/\\^${RX_PREFIX}`, 'g') },
  /** ?? '<course | instrument>': a silent default to a course or an instrument. */
  nullishDefault: { re: /\?\? '(piano|keys|ear|guitar|bass|drums|voice)'/g },
  /** Partial<Record<course or instrument type, …>>: tsc does not find a missing course. */
  partialRecord: { re: /Partial<Record<(CourseId|Instrument|KeyInstrument|LickInstrument|PlaybackInst|RepCourse|TestCourse|PieceInstrumentId)\b/g },
  /** `as Record<…>` / `as Partial<Record<…>>` casts that hide a missing key. */
  asRecord: { re: /as (Partial<)?Record<(CourseId|Instrument|KeyInstrument|LickInstrument|PlaybackInst|RepCourse|TestCourse)\b/g },
  /** course comparisons: any `…course` / `…Course` / `courseId` / activeC / cid / c / co (also `.id`), either side, and
   *  `[course literals].includes(` (not when the argument is an instrument). */
  courseCompare: { re: new RegExp(`\\b(?:\\w*[cC]ourse(?:Id)?|activeC|cid|c|co)(?:\\??\\.id)? (?:===|!==) ${C_ID}|${C_ID} (?:===|!==) [\\w.]+|\\[(?:${C_ID},? ?)+\\]\\.includes\\((?![\\w.]*[iI]nstrument)`, 'g') },
  /** instrument === '<id>' comparisons (src/audio/ excluded: sound-bank names). */
  /** …and call-result comparisons: courseInstrument(s) === 'bass', instOf(c.settings) === 'bass', strongOf(p) === 'ear',
   *  courseOf(s).id === 'keys' (review round 4 S4). */
  instCompare: { re: /\b(?:inst|instrument|i|ins)(?:\??\.id)? (?:===|!==) '(?:piano|keys|guitar|bass|drums|voice|upright|organ)'|\)(?:\??\.id)? (?:===|!==) '(?:piano|keys|guitar|bass|drums|voice|upright|organ|ear)'/g, scope: 'not-audio' },
  /** case '<course | instrument>': labels. */
  caseLabel: { re: /case '(ear|voice|keys|guitar|bass|drums|piano)':/g, scope: 'not-audio' },
  /** a course / instrument id list inside a regex (an alternation with two or more ids): silent null for a new course. */
  courseIdInRegex: { re: COURSE_IN_REGEX_RE },
  /** literal-argument membership: plays.includes('guitar'), courses.includes('ear'), f.instruments.includes('drums'). */
  courseMembership: { re: /\.(?:includes|has|indexOf)\('(?:ear|voice|keys|guitar|bass|drums|piano)'\)/g, scope: 'not-audio' },
  /** a literal array of two or more course / instrument ids (CourseId[], as const, new Set([…]), inline […].includes):
   *  tsc accepts a subset, so a new course silently drops out (SAX review round 6 B2; LITERAL_LISTS names the ones that matter). */
  courseListLiteral: { re: COURSE_LIST_LITERAL_RE, scope: 'not-audio' },
  /** an object literal keyed by two or more courses / instruments ({ keys: […], guitar: […] }: per-course tiers, tables). */
  courseKeyedLiteral: { re: /\{\s*(?:ear|voice|keys|guitar|bass|drums|piano): [^{}\n]*?, (?:ear|voice|keys|guitar|bass|drums|piano): /g, scope: 'not-audio' },
};
/** Reviewed raises above the base ceilings (empty: none). */
const RAISES: { ratchet: string; file: string; to: number; why: string }[] = [
  // 2026-12-09 AUDIT-UNIFY step 7: the learner profile's per-course map holds only the courses with evidence (ByCourse,
  // one alias); a course with no takes is meant to be absent, not a missing table row
  { ratchet: 'partialRecord', file: 'engine/takes/profile.ts', to: 1, why: 'learner profile: courses with evidence only (one ByCourse alias)' },
  // 2026-12-10 repertoire P4: figure-to-drill tables exist for piano and guitar only (the library's two instruments);
  // each site picks the guitar table or the piano one, no other course reaches piece figures
  { ratchet: 'instCompare', file: 'engine/library/techSpans.ts', to: 2, why: 'P4: guitar vs piano figure-family table' },
  { ratchet: 'instCompare', file: 'engine/piece/drillLink.ts', to: 1, why: 'P4: guitar vs piano drill table' },
  { ratchet: 'instCompare', file: 'engine/piece/passageFigures.ts', to: 2, why: 'P4: guitar vs piano tiers and families' },
  { ratchet: 'instCompare', file: 'engine/repertoireArea.ts', to: 2, why: 'P4: piece instrument to the transfer table' },
  { ratchet: 'instCompare', file: 'ui/pieceLinks.ts', to: 2, why: 'P4: links listed for the active library instrument' },
  { ratchet: 'nullishDefault', file: 'engine/library/transfer.ts', to: 1, why: 'P4: transfer instrument defaults to piano (library default)' },
  { ratchet: 'courseCompare', file: 'ui/App.tsx', to: 98, why: 'P4: piece links and piece drill open only in the library courses (keys, guitar), like onClassical' },
  // 2026-12-10 repertoire P5 (SPEC-REPERTOIRE-READING C5): reading rules per instrument (piano hands, guitar/bass
  // positions, voice range, drum limbs) and the excerpt's piano/guitar library split
  { ratchet: 'instCompare', file: 'engine/measure/readingTier.ts', to: 7, why: 'P5 C5: per-instrument reading-tier rules' },
  { ratchet: 'instCompare', file: 'engine/library/excerpts.ts', to: 1, why: 'P5: excerpt family for the piano or guitar library' },
  { ratchet: 'courseKeyedLiteral', file: 'engine/library/excerpts.ts', to: 1, why: 'P5: EXCERPT_FAMILY per library instrument' },
  { ratchet: 'instCompare', file: 'engine/channelPlan.ts', to: 2, why: 'P5: a probe read credits the guitar or piano reading tier' },
  { ratchet: 'instCompare', file: 'ui/Drills.tsx', to: 39, why: 'P5: the Read a real piece card and its excerpt instrument' },
  { ratchet: 'nullishDefault', file: 'ui/Drills.tsx', to: 28, why: 'P5: drill settings instrument defaults to piano, as the rest of the file' },
  { ratchet: 'instCompare', file: 'ui/Pieces.tsx', to: 9, why: 'P5: Read it first credits the piece instrument reading tier' },
  // 2026-12-10 repertoire P7: the day's snapshot carries a repertoire summary only for the courses that have pieces
  // (pieceInstOfCourse: keys, guitar); a course with no piece instrument is meant to be absent, not a missing row
  { ratchet: 'partialRecord', file: 'engine/snapshot.ts', to: 1, why: 'P7: snapshot rep summary per course with pieces only' },
  { ratchet: 'partialRecord', file: 'ui/TeacherRep.tsx', to: 2, why: 'P7: the teacher reads that same per-course summary (latestRep)' },
];
/** Reviewed pattern edits against the base (stale once main has the new pattern). */
const PATTERN_CHANGES: { ratchet: string; why: string }[] = [];
/** Reviewed new ratchets the base does not have yet (stale once main has them). */
const NEW_RATCHETS: { ratchet: string; why: string }[] = [];
/** Reviewed removals of a ratchet main has (stale once main drops it). */
const REMOVED_RATCHETS: { ratchet: string; why: string }[] = [
];
interface CeilingsFile { patterns: Record<string, string>; scopes?: Record<string, Scope>; scopeDefs?: Record<string, { files: string; exclude: string | null }>; ceilings: Record<string, Record<string, number>> }
const scopeOf = (name: string): Scope => RATCHETS[name]?.scope ?? 'all';
/** Counts per file, memoized by (pattern, flags, scope): the one-way check re-counts a base pattern without a re-scan. */
const COUNTS = new Map<string, Record<string, number>>();
const countWith = (re: RegExp, scope: Scope = 'all'): Record<string, number> => {
  const key = `${re.source}|${re.flags}|${scope}`;
  const hit = COUNTS.get(key);
  if (hit) return hit;
  const files = SCOPES[scope];
  const by: Record<string, number> = {};
  for (const f of srcFiles()) {
    const rel = relative(SRC, f).replace(/\\/g, '/');
    if (!files(rel)) continue;
    const n = (textOf(f).match(re) ?? []).length;
    if (n) by[rel] = n;
  }
  const out = sorted(by);
  COUNTS.set(key, out);
  return out;
};
const ratchetCounts = (): Record<string, Record<string, number>> => Object.fromEntries(Object.entries(RATCHETS).map(([name, r]) => [name, countWith(r.re, r.scope)]));
type Base = { file: CeilingsFile | null; from: string; equalityOnly?: boolean; note?: string } | { error: string };
const gitOut = (args: string): string => execSync(`git ${args}`, { cwd: join(__dirname, '..'), stdio: ['ignore', 'pipe', 'ignore'] }).toString();
/** The CI base commit: RATCHET_BASE (pages.yml passes github.event.before, the main tip before the push), unless it is
 *  empty or all zeros (workflow_dispatch, a first push): then null, and the first parent is used (review round 5 S1). */
const ciBaseRef = (v: string | undefined): string | null => (v && /^[0-9a-f]{7,40}$/i.test(v) && !/^0+$/.test(v) ? v : null);
/** The base ceilings: in CI the copy main had before the push (else the first parent's); off CI the copy origin/main has
 *  (null = no ceilings file yet). */
const baseCeilings = (ci = !!process.env.CI): Base => {
  const pushBase = ci ? ciBaseRef(process.env.RATCHET_BASE) : null;
  // review round 6 S2: a pre-push commit missing from the clone (fetch failed or skipped, a force-push's old tip) falls back
  // to the first parent; only a commit that exists without a ceilings file (the push that brings R3) is equality only
  let missing = '';
  if (pushBase) {
    let present = true;
    // no caret: on Windows execSync goes through cmd.exe, which drops '^' (hence HEAD~1, never HEAD^1)
    try {
      present = gitOut(`cat-file -t ${pushBase}`).trim() === 'commit';
    } catch {
      present = false;
    }
    if (!present) missing = ` (RATCHET_BASE ${pushBase.slice(0, 8)} is not in the clone)`;
    if (present) {
      try {
        return { file: JSON.parse(gitOut(`show ${pushBase}:${CEILINGS_REL}`)) as CeilingsFile, from: `${pushBase.slice(0, 8)} (CI: main before the push)` };
      } catch {
        return { file: null, from: `CI: the pre-push commit ${pushBase.slice(0, 8)} has no ceilings file (this push brings R3): equality only`, equalityOnly: true };
      }
    }
  }
  if (ci) {
    try {
      gitOut('rev-parse --verify HEAD~1');
    } catch {
      return { file: null, from: `CI: no parent commit (fetch-depth 1?)${missing}: equality only`, equalityOnly: true };
    }
    try {
      return { file: JSON.parse(gitOut(`show HEAD~1:${CEILINGS_REL}`)) as CeilingsFile, from: `HEAD~1 (CI: the first parent)${missing}`, ...(missing ? { note: `the pre-push commit is missing${missing}: checked against the first parent only` } : {}) };
    } catch {
      return { file: null, from: `CI: the first parent has no ceilings file (this commit brings R3)${missing}: equality only`, equalityOnly: true };
    }
  }
  try {
    gitOut('rev-parse --verify origin/main');
  } catch {
    return { error: 'no git or no origin/main: the one-way check cannot run (fails closed outside CI)' };
  }
  try {
    return { file: JSON.parse(gitOut(`show origin/main:${CEILINGS_REL}`)) as CeilingsFile, from: 'origin/main' };
  } catch {
    // bootstrap until R3 reaches main: the first committed copy that has patterns (82b844e5), a fixed point
    for (const sha of gitOut(`log --reverse --format=%H -- ${CEILINGS_REL}`).split(/\s+/).filter(Boolean)) {
      const f = JSON.parse(gitOut(`show ${sha}:${CEILINGS_REL}`)) as Partial<CeilingsFile>;
      if (f.patterns && f.ceilings) return { file: f as CeilingsFile, from: `${sha.slice(0, 8)} (bootstrap: main has no ceilings file yet)` };
    }
    return { file: null, from: 'no committed ceilings file yet' };
  }
};
/** Everything `next` does against `base` that is not reviewed (RAISES, PATTERN_CHANGES, NEW_RATCHETS): `errors`; and the
 *  review entries the base already covers: `stale` (an error off CI, a warning in CI). */
type Counter = (re: RegExp, scope: Scope) => Record<string, number>;
/** Whether a ratchet differs from the base: its pattern, its scope name, or that scope's stored definition (both files must
 *  carry definitions). One helper for the PATTERN_CHANGES requirement and its stale test (review round 6 S1). */
const changedOf = (name: string, b: CeilingsFile, next: CeilingsFile): boolean => {
  const baseScope = b.scopes?.[name];
  const nextScope = next.scopes?.[name] ?? 'all';
  const defOf = (f: CeilingsFile, sc: string) => JSON.stringify(f.scopeDefs?.[sc] ?? null);
  return b.patterns[name] !== next.patterns[name] || (baseScope !== undefined && baseScope !== nextScope)
    || (!!b.scopeDefs && !!next.scopeDefs && defOf(b, baseScope ?? nextScope) !== defOf(next, nextScope));
};
const oneWayProblems = (next: CeilingsFile, base: CeilingsFile | null, count: Counter = countWith, patternChanges: { ratchet: string; why: string }[] = PATTERN_CHANGES): { errors: string[]; stale: string[] } => {
  const out: string[] = [];
  const stale: string[] = [];
  const has = (name: string) => !!base?.patterns?.[name];
  // a ratchet main has that this file drops needs a REMOVED_RATCHETS entry
  for (const name of Object.keys(base?.ceilings ?? {})) if (!(name in next.ceilings) && !REMOVED_RATCHETS.some((r) => r.ratchet === name)) out.push(`${name}: removed (main has it): list it in REMOVED_RATCHETS`);
  for (const name of Object.keys(next.ceilings)) {
    if (!has(name)) {
      if (!NEW_RATCHETS.some((r) => r.ratchet === name)) out.push(`${name}: a new ratchet (not on main): list it in NEW_RATCHETS`);
      continue;
    }
    const b = base as CeilingsFile;
    const allowed = (f: string, n: number) => n <= (b.ceilings[name]?.[f] ?? 0) || RAISES.some((r) => r.ratchet === name && r.file === f && r.to >= n);
    const baseScope = b.scopes?.[name];
    const changed = changedOf(name, b, next);
    // an unchanged ratchet: no file above its base ceiling. A changed one (pattern or scope) counts new forms, so its own
    // ceilings may rise; the guard is the base pattern in the base scope on today's tree.
    if (!changed) for (const [f, n] of Object.entries(next.ceilings[name])) if (!allowed(f, n)) out.push(`${name} ${f}: ${b.ceilings[name]?.[f] ?? 0} → ${n} (needs a RAISES entry)`);
    if (changed) {
      if (!patternChanges.some((r) => r.ratchet === name)) out.push(`${name}: the pattern or scope differs from main's: list it in PATTERN_CHANGES`);
      // the base pattern in the base scope on today's tree: an edited pattern or a narrowed scope must not hide a raise
      const old = count(new RegExp(b.patterns[name], 'g'), baseScope ?? scopeOf(name));
      for (const [f, n] of Object.entries(old)) if (!allowed(f, n)) out.push(`${name} ${f} (main's pattern): ${b.ceilings[name]?.[f] ?? 0} → ${n} (needs a RAISES entry)`);
    }
  }
  for (const r of RAISES) if (has(r.ratchet) && r.to <= ((base as CeilingsFile).ceilings[r.ratchet]?.[r.file] ?? 0)) stale.push(`RAISES ${r.ratchet} ${r.file}: stale (the base already allows ${r.to})`);
  for (const r of REMOVED_RATCHETS) if (!base?.ceilings[r.ratchet]) stale.push(`REMOVED_RATCHETS ${r.ratchet}: stale (the base does not have it)`);
  for (const r of patternChanges) if (has(r.ratchet) && r.ratchet in next.ceilings && !changedOf(r.ratchet, base as CeilingsFile, next)) stale.push(`PATTERN_CHANGES ${r.ratchet}: stale (the base has this pattern)`);
  for (const r of NEW_RATCHETS) if (has(r.ratchet)) stale.push(`NEW_RATCHETS ${r.ratchet}: stale (the base has it)`);
  return { errors: out, stale };
};
/** The verdict the ratchet test enforces: errors always fail; stale entries fail off CI and only warn in CI. */
const ratchetVerdict = (next: CeilingsFile, base: Base, ci: boolean, count: Counter = countWith): { fail: string[]; warn: string[] } => {
  if ('error' in base) return { fail: [base.error], warn: [] };
  if (base.equalityOnly) return { fail: [], warn: [`one-way check skipped: ${base.from}`] };
  const p = oneWayProblems(next, base.file, count);
  const note = base.note ? [base.note] : [];
  return ci ? { fail: p.errors, warn: [...note, ...p.stale] } : { fail: [...p.errors, ...p.stale], warn: note };
};

// ───────────────────────────── App.tsx: every course decision has a check (SPEC-COURSE-REGISTRY §2.4, §8.2) ─────────────────────────────
// Steps 7½–8 move App.tsx's course decisions into ui/courseView.ts and BOUNDARY_DEFAULTS. Each decision line is listed in
// tests/fixtures/appCourseSites.json by its normalized text (not its line number: other work moves lines every day), with
// the check that proves its move: tour:<route>[+midi] (the courseTour e2e records that screen), click:<action> (the tour
// clicks it and records the route reached) or verbatim (the courseView function carries this exact expression; the frozen
// text here is the reference). A new, changed or removed decision line fails until the file is updated
// (WIRING_APP_SITES_WRITE=1 keeps the checks of unchanged lines; a new line gets UNASSIGNED, which fails until assigned).
const APP_SITES_FILE = join(__dirname, 'fixtures', 'appCourseSites.json');
interface AppSite { text: string; n: number; hits: number; check: string; why?: string; at: number[] }
const APP_CHECK = /^(tour:[a-z0-9-]+(\+midi)?|click:[a-z-]+|verbatim|not-course)$/;
/** The ratchets whose App.tsx hits the inventory must cover (draft 5: instCompare and courseListLiteral too). */
const APP_RATCHETS = ['courseCompare', 'nullishDefault', 'courseMembership', 'instCompare', 'courseListLiteral'] as const;
/** Lines with no ratchet hit that still name a course or instrument (s.mode === 'voice', block kinds, ['ear'] defaults,
 *  hard-coded course arguments): listed too, so they are declared (not-course with a why) rather than skipped (S1). */
const APP_ID_RE = /'(?:ear|voice|keys|guitar|bass|drums|piano|upright|organ)'|\['ear'(?: as CourseId)?\]/;
const appSitesNow = (): AppSite[] => {
  const res = APP_RATCHETS.map((r) => RATCHETS[r].re);
  const by = new Map<string, AppSite>();
  read('ui/App.tsx').split(/\r?\n/).forEach((line, i) => {
    const hits = res.reduce((a, re) => a + (line.match(re) ?? []).length, 0);
    if (!hits && !APP_ID_RE.test(line)) return;
    const text = line.trim().replace(/\s+/g, ' ');
    const s = by.get(text);
    if (s) { s.n += 1; s.at.push(i + 1); } else by.set(text, { text, n: 1, hits, check: 'UNASSIGNED', at: [i + 1] });
  });
  return [...by.values()];
};

// ───────────────────────────── the check ─────────────────────────────

export interface Gap { place: string; course: string; why: string }
const show = (x: unknown): string => (x === undefined ? 'undefined' : JSON.stringify(x));
/** What a probe answering "like piano / keys / Ear" looks like (the fallback the fake course reveals). */
const isPianoish = (shown: string): boolean => /^"(piano|keys|ear)"$|^\["keys"\]$|^true$|piano-tech|piano line/.test(shown);

/** Every place that does not handle a course explicitly (pure; [] = fully wired). */
export function wiringGaps(courses: readonly string[], fixture: (c: string) => Fixture): Gap[] {
  const gaps: Gap[] = [];
  for (const c of courses) {
    const fx = fixture(c);
    for (const p of PROBES) {
      const exp = p.declared[c];
      let act: unknown;
      try {
        act = exp !== undefined && isNa(exp) ? undefined : p.run(fx);
      } catch (e) {
        act = `throws ${(e as Error).message}`;
      }
      if (exp === undefined) {
        const today = show(act);
        gaps.push({ place: p.place, course: c, why: `no decision for the course; today it returns ${today}${isPianoish(today) ? ' (silent piano/Ear fallback)' : ''}` });
      } else if (!isNa(exp) && show(act) !== show(exp)) gaps.push({ place: p.place, course: c, why: `declared ${show(exp)}, got ${show(act)}` });
    }
    for (const [place, t] of Object.entries(FULL_TABLES)) if (!(c in t)) gaps.push({ place, course: c, why: 'no entry' });
    for (const t of PARTIAL_TABLES) {
      const d = (t.decl as Record<string, Presence | undefined>)[c];
      const has = t.keys().includes(c);
      if (d === undefined) gaps.push({ place: `${t.file} ${t.name}`, course: c, why: has ? 'entry but no decision' : 'no entry and not declared absent' });
      else if (d === true && !has) gaps.push({ place: `${t.file} ${t.name}`, course: c, why: 'declared present, missing' });
      else if (isNa(d) && has) gaps.push({ place: `${t.file} ${t.name}`, course: c, why: `declared absent (${d.na}) but present` });
    }
    badgeSupplyKeys().forEach((keys, i) => {
      const d = (BADGE_SUPPLY_ABSENT[i] as Record<string, Presence | undefined> | undefined)?.[c];
      if (d === undefined) gaps.push({ place: `engine/badgeCatalog.ts supply #${i + 1}`, course: c, why: keys.includes(c) ? 'entry but no decision' : 'no entry and not declared absent (NaN supply)' });
      else if (d === true && !keys.includes(c)) gaps.push({ place: `engine/badgeCatalog.ts supply #${i + 1}`, course: c, why: 'declared present, missing' });
    });
    if (!(c in UNION_ROWS)) for (const u of Object.keys(UNION_ROWS.keys)) gaps.push({ place: `union ${u}`, course: c, why: 'no decision row' });
  }
  return gaps;
}

// ───────────────────────────── the research's inventory: 55 prefix checks, 8 fallback lookups ─────────────────────────────

type Status = 'runtime' | 'needs-R1' | 'static' | 'not-course';
interface Site { file: string; fn: string; n: number; status: Status; why?: string }
const PREFIX_SITES: Site[] = [
  { file: 'engine/analysis/groove.ts', fn: 'feedsGroove', n: 0, status: 'runtime', why: 'R1 step 3(e): engine/registry/owner.ts (familyPrefixIs / familyOnNeck / familyPrefixStored / specOnNeck / specStoredAs)' },
  { file: 'engine/analysis/keyMastery.ts', fn: 'NO_KEYS', n: 0, status: 'runtime', why: 'through instrumentOf; R1 step 3: a legacy view in engine/registry/owner.ts' },
  { file: 'engine/analysis/keyMastery.ts', fn: 'instrumentOf', n: 0, status: 'runtime', why: 'R1 step 3: a legacy view in engine/registry/owner.ts (familyOwner)' },
  { file: 'engine/badgeCatalog.ts', fn: 'examLevels', n: 0, status: 'needs-R1', why: 'module-private, builds the bass exam badges once; R1 step 3(e): engine/registry/owner.ts (familyPrefixIs / familyOnNeck / familyPrefixStored / specOnNeck / specStoredAs)' },
  { file: 'engine/badgeCtx.ts', fn: 'itemCourse', n: 0, status: 'runtime', why: 'R1 step 3: a legacy view in engine/registry/owner.ts (familyOwner)' },
  { file: 'engine/badgeCtx.ts', fn: 'parseItem', n: 0, status: 'runtime', why: 'R1 step 3: isKitFamily (engine/registry/owner.ts)' },
  { file: 'engine/channelPlan.ts', fn: 'fadeable', n: 0, status: 'runtime', why: 'R1 step 3(d): engine/registry/owner.ts (isKitFamily / specStoredAs)' },
  { file: 'engine/courseStart.ts', fn: 'DRILL_PREFIX', n: 0, status: 'runtime', why: 'through courseHasProgress; R1 step 3: a legacy view in engine/registry/owner.ts' },
  { file: 'engine/drills/bandTimeline.ts', fn: 'unisonLine', n: 0, status: 'runtime', why: 'R1 step 3(d): engine/registry/owner.ts (isKitFamily / specStoredAs)' },
  { file: 'engine/drills/custom.ts', fn: 'customFromDrill', n: 0, status: 'runtime', why: 'R1 step 3(e): engine/registry/owner.ts (familyPrefixIs / familyOnNeck / familyPrefixStored / specOnNeck / specStoredAs)' },
  { file: 'engine/drills/drums.ts', fn: 'isDrumFamily', n: 0, status: 'runtime', why: 'R1 step 3(d): engine/registry/owner.ts (isKitFamily / specStoredAs)' },
  { file: 'engine/drills/drums.ts', fn: 'placeDrums', n: 0, status: 'runtime', why: 'R1 step 3(d): engine/registry/owner.ts (isKitFamily / specStoredAs)' },
  { file: 'engine/drills/events.ts', fn: 'isGuitarDrill', n: 0, status: 'runtime', why: 'R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/drills/events.ts', fn: 'isBassTechDrill', n: 0, status: 'runtime', why: 'R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/drills/events.ts', fn: 'isDrumDrill', n: 0, status: 'runtime', why: 'R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/drills/events.ts', fn: 'secondTag', n: 0, status: 'runtime', why: 'through drillEvents (the d- catch-all); R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/drills/generate.ts', fn: 'generateRaw', n: 0, status: 'runtime', why: 'through generate; R1 step 3(c): engine/registry/owner.ts (isKitFamily / familyOnNeck / familyPrefixIs / familyStoredAs)' },
  { file: 'engine/drills/guitar.ts', fn: 'isBassFamily', n: 0, status: 'needs-R1', why: 'module-private helper of the guitar generator; R1 step 3(c): engine/registry/owner.ts (isKitFamily / familyOnNeck / familyPrefixIs / familyStoredAs)' },
  { file: 'engine/drills/guitar.ts', fn: 'guitarItemId', n: 0, status: 'needs-R1', why: 'item-id format detail (tuning segment); no course answer to declare; R1 step 3(c): engine/registry/owner.ts (isKitFamily / familyOnNeck / familyPrefixIs / familyStoredAs)' },
  { file: 'engine/drills/guitar.ts', fn: 'generateGuitar', n: 0, status: 'runtime', why: 'through generate (bass dispatch); R1 step 3(c): engine/registry/owner.ts (isKitFamily / familyOnNeck / familyPrefixIs / familyStoredAs)' },
  { file: 'engine/drills/guitarAnalyze.ts', fn: 'isBassDrill', n: 0, status: 'runtime', why: 'R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/drills/guitarMeter.ts', fn: 'generateGuitarMeter', n: 0, status: 'needs-R1', why: 'inside one family generator; R1 step 3(c): engine/registry/owner.ts (isKitFamily / familyOnNeck / familyPrefixIs / familyStoredAs)' },
  { file: 'engine/drills/notMeasured.ts', fn: 'isBass', n: 0, status: 'runtime', why: 'through notMeasuredLine; R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/drills/offerLevel.ts', fn: 'instOfFamily', n: 0, status: 'runtime', why: 'R1 step 3: a legacy view in engine/registry/owner.ts (familyOwner)' },
  { file: 'engine/drills/plan.ts', fn: 'withBassTuning', n: 0, status: 'runtime', why: 'R1 step 3(c): engine/registry/owner.ts (isKitFamily / familyOnNeck / familyPrefixIs / familyStoredAs)' },
  { file: 'engine/drills/roadmap.ts', fn: 'keyOf', n: 0, status: 'needs-R1', why: 'module-private; R1 step 3(d): engine/registry/owner.ts (isKitFamily / specStoredAs)' },
  { file: 'engine/drills/standardRef.ts', fn: 'resolve', n: 0, status: 'not-course', why: 'content branch (bass standards by kind), not a course classifier; R1 step 3(e): engine/registry/owner.ts (familyPrefixIs / familyOnNeck / familyPrefixStored / specOnNeck / specStoredAs)' },
  { file: 'engine/drills/switchLines.ts', fn: 'instOf', n: 0, status: 'needs-R1', why: 'module-private, falls back to piano; R1 step 3(e): engine/registry/owner.ts (familyPrefixIs / familyOnNeck / familyPrefixStored / specOnNeck / specStoredAs)' },
  { file: 'engine/drills/tierBounds.ts', fn: 'drillInst', n: 0, status: 'runtime', why: 'R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/drills/touch.ts', fn: 'pianoTouch', n: 0, status: 'runtime', why: 'R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
  { file: 'engine/fingering/drums.ts', fn: 'isMixedSticking', n: 0, status: 'runtime', why: 'R1 step 3(d): engine/registry/owner.ts (isKitFamily / specStoredAs)' },
  { file: 'engine/pathMastery.ts', fn: 'strengthenGate', n: 0, status: 'needs-R1', why: 'module-private, falls back to piano; R1 step 3(e): engine/registry/owner.ts (familyPrefixIs / familyOnNeck / familyPrefixStored / specOnNeck / specStoredAs)' },
  { file: 'engine/snapshot.ts', fn: 'courseOfFamily', n: 0, status: 'runtime', why: 'R1 step 3: a legacy view in engine/registry/owner.ts (familyOwner)' },
  { file: 'engine/verifiedContent.ts', fn: 'itemIdVerified', n: 0, status: 'needs-R1', why: 'drum level-id format; answer depends on the verified list; R1 step 3: isKitFamily (engine/registry/owner.ts)' },
  { file: 'ui/DrillTake.tsx', fn: 'isBassDrill', n: 0, status: 'runtime', why: 'R1 step 3(b): engine/registry/owner.ts (specOnNeck / specStoredAs / isKitFamily)' },
];
const FALLBACK_SITES: Site[] = [
  { file: 'content/openers.ts', fn: 'themeGlyph', n: 1, status: 'not-course', why: 'keyed by Ear unit theme, not by course' },
  { file: 'engine/courses.ts', fn: 'courseOf', n: 0, status: 'runtime', why: '?? COURSES[0] = Ear; R1 step 4: a named BOUNDARY_DEFAULTS entry (engine/registry/owner.ts), same value' },
  { file: 'engine/encore/assign.ts', fn: 'decodePhraseRef', n: 0, status: 'runtime', why: 'R1 step 4: a named BOUNDARY_DEFAULTS entry (engine/registry/owner.ts), same value' },
  { file: 'engine/encore/assign.ts', fn: 'submissionKey', n: 0, status: 'runtime', why: 'R1 step 4: a named BOUNDARY_DEFAULTS entry (engine/registry/owner.ts), same value' },
  { file: 'ui/dailyPlan.ts', fn: 'daLearner', n: 0, status: 'static', why: 'CHAIN_INSTS keys checked by source scan; R1 step 4: a named BOUNDARY_DEFAULTS entry (engine/registry/owner.ts), same value' },
  { file: 'ui/dailyPlan.ts', fn: 'cellAxis', n: 0, status: 'static', why: 'CHAIN_INSTS keys checked by source scan; R1 step 4: a named BOUNDARY_DEFAULTS entry (engine/registry/owner.ts), same value' },
  { file: 'ui/drillAreas.ts', fn: 'drillCourseOf', n: 0, status: 'runtime', why: 'R1 step 4: a named BOUNDARY_DEFAULTS entry (engine/registry/owner.ts), same value' },
  { file: 'ui/Path.tsx', fn: 'iconOf', n: 1, status: 'not-course', why: 'keyed by path domain, not by course' },
];

/** Course / instrument id lists inside regexes (an alternation with two or more ids; SPEC-COURSE-REGISTRY §2.2.2). A course
 *  missing from the list gets a silent null. Counted by the courseIdInRegex ratchet too. */
const REGEX_LIST_SITES: Site[] = [
  { file: 'engine/analysis/keyMastery.ts', fn: 'phraseInstrument', n: 0, status: 'static', why: 'pinned by PHRASE_IDS (lick:enc-x:sax:0 → null); R1 step 3: the alternation is built from the registry (owner.ts phraseItem)' },
  { file: 'engine/itemAssign.ts', fn: 'itemOfAssign', n: 0, status: 'runtime', why: 'R1 step 4: built from COURSE_IDS (+ LEGACY_JAZZ) by owner.ts courseIdAlternation' },
  { file: 'engine/repertoire.ts', fn: 'parseRepLesson', n: 0, status: 'runtime', why: 'R1 step 4: built from COURSE_IDS (+ LEGACY_JAZZ) by owner.ts courseIdAlternation' },
  { file: 'engine/repLibrary.ts', fn: 'parsePieceKey', n: 0, status: 'runtime', why: 'R1 step 4: built from COURSE_IDS (+ LEGACY_JAZZ) by owner.ts courseIdAlternation' },
  { file: 'engine/styleFocus.ts', fn: 'parseFocusRef', n: 0, status: 'runtime', why: 'R1 step 4: built from COURSE_IDS (+ LEGACY_JAZZ) by owner.ts courseIdAlternation' },
  { file: 'engine/sessionIds.ts', fn: 'SESSION_COURSES', n: 0, status: 'runtime', why: 'a literal list joined into five session-id regexes; server twin toneturn_test_of' },
];
/** Classifiers no probe can reach without vi.mock: their text is pinned (a change fails here and is reviewed with the spec). */
const STATIC_PINS: { file: string; what: string; text: string }[] = [
  // FamilyDef.instruments classifier: R1 step 4 reads the family's one stored instrument, no default (was: any family on
  // another instrument became bass, silently)
  { file: 'engine/path.ts', what: 'guitarCatalog step instrument', text: 'const inst = familyInstrumentOf(f.instruments);' },
  // the raw skill segment, cast unchecked: licks:phrase:sax → 'sax' (phraseInstrument answers null for the same phrase)
  { file: 'engine/analysis/keyMastery.ts', what: 'skillInstrument', text: "return phrase !== null ? (phrase as KeyInstrument) : instrumentOf(s.family);" },
  { file: 'engine/registry/owner.ts', what: 'phraseSkill (skillInstrument)', text: "(skill.startsWith('licks:phrase:') ? skill.split(':')[2] : null)" },
  { file: 'engine/sessionIds.ts', what: 'SESSION_COURSES', text: "export const SESSION_COURSES = ['keys', 'guitar', 'bass', 'drums', 'voice', 'ear'] as const;" },
  // Harris lenience by literal family (SAX v9 leaves it; SAX Q24): no prefix and no list, so no ratchet sees it
  { file: 'engine/drills/analyze.ts', what: 'Harris lenience', text: "const harris = (drill.spec.family === 'harris' || drill.spec.family === 'k-bebop')" },
];
/** EVERY literal course / instrument list in src/ (the courseListLiteral hits; SPEC-COURSE-REGISTRY §2.2.3, review round 4
 *  B2): each hit is claimed by exactly one entry, so a new list fails until it is classified.
 *  • rule: the list must equal a rule computed from COURSE_IDS / UNION_ROWS, so it fails the day a course is added
 *    without it ('all', 'all+jazz', 'all-but-ear', 'all-but-drums', 'union:<UnionRow column>' = the column's values,
 *    'courses-with:<column>[+jazz]' = the courses whose column is set);
 *  • pinned: a per-course decision in DECIDE (Record<CourseId, boolean>: a new CourseId fails tsc until every list says
 *    yes or no); `space` maps the courses to the list's ids (inst: keys → piano; plays: keys → keys + piano); `extra` ids
 *    that are not courses stay as they are;
 *  • content: not a course decision, with the reason.
 *  An entry finds its line by `anchor` (text before the array; unique in the file, or the first line holding it at or
 *  after the line holding `after`), and `i` is the array's index on the line. */
type ListRule = 'all' | 'all+jazz' | 'all-but-ear' | 'all-but-drums' | `union:${keyof UnionRow}` | `courses-with:${keyof UnionRow}` | `courses-with:${keyof UnionRow}+jazz`;
type ListSite = { file: string; anchor: string; after?: string; i?: number; name: string } & (
  | { rule: ListRule }
  | { decide: keyof typeof DECIDE; space: 'course' | 'inst' | 'plays'; extra?: string[]; why?: string }
  | { content: string }
);
const DECIDE = {
  'INSTRUMENT_COURSES': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'badge F09': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'badge F10': { ear: false, voice: true, keys: true, guitar: true, bass: true, drums: false },
  'badge P06': { ear: false, voice: false, keys: true, guitar: true, bass: false, drums: false },
  'badge F11': { ear: true, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'badge F12': { ear: false, voice: true, keys: true, guitar: true, bass: true, drums: false },
  'badge F16': { ear: false, voice: false, keys: false, guitar: true, bass: true, drums: false },
  'badge F19': { ear: true, voice: true, keys: false, guitar: false, bass: false, drums: false },
  'badge T03': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'badge D01': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'badge D03': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'badge D04': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'badge D08': { ear: false, voice: true, keys: true, guitar: true, bass: true, drums: false },
  'badge C03': { ear: true, voice: true, keys: false, guitar: false, bass: false, drums: false },
  'badge B01': { ear: true, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'badge E01': { ear: true, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'badge E03': { ear: true, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'badge E04': { ear: true, voice: true, keys: false, guitar: false, bass: false, drums: false },
  'badge E05': { ear: true, voice: true, keys: false, guitar: false, bass: false, drums: false },
  'RATED_COURSES': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'DA_COURSES': { ear: false, voice: true, keys: true, guitar: true, bass: true, drums: false },
  'keys only': { ear: false, voice: false, keys: true, guitar: false, bass: false, drums: false },
  'game rush-fretboard': { ear: false, voice: false, keys: false, guitar: true, bass: true, drums: false },
  'game drills': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'game tuneup': { ear: false, voice: false, keys: false, guitar: true, bass: true, drums: false },
  'game rootsear': { ear: false, voice: false, keys: false, guitar: true, bass: true, drums: false },
  'game playback': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'game voicingsprint': { ear: false, voice: false, keys: true, guitar: false, bass: false, drums: false },
  'game whichbrother': { ear: false, voice: false, keys: true, guitar: false, bass: false, drums: false },
  'game compcaller': { ear: false, voice: false, keys: true, guitar: true, bass: false, drums: false },
  'game elevator': { ear: false, voice: false, keys: true, guitar: true, bass: false, drums: false },
  'game guidetone': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'game enclosure': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'game call5432': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'game staffrunner': { ear: false, voice: false, keys: true, guitar: false, bass: false, drums: false },
  'TECH_COURSES': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'CHANNEL_COURSES': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'style brazil': { ear: true, voice: true, keys: true, guitar: true, bass: true, drums: true },
  'style afrocuban': { ear: true, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'style soul': { ear: true, voice: true, keys: true, guitar: true, bass: true, drums: true },
  'style neworleans': { ear: true, voice: false, keys: true, guitar: false, bass: true, drums: true },
  'style classical': { ear: true, voice: true, keys: true, guitar: true, bass: false, drums: false },
  'style prog': { ear: false, voice: false, keys: false, guitar: true, bass: true, drums: true },
  'songs chords topic': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'insight technique': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'insight keys': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'insight key-map': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'insight groove': { ear: true, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'insight confusions': { ear: true, voice: true, keys: false, guitar: false, bass: false, drums: false },
  'insight trouble-bars': { ear: false, voice: true, keys: true, guitar: true, bass: true, drums: true },
  'partner counts': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: true },
  'songbook': { ear: false, voice: false, keys: true, guitar: true, bass: true, drums: false },
  'string lanes': { ear: false, voice: false, keys: false, guitar: true, bass: true, drums: false },
  'PITCH_MEMORY_COURSES': { ear: true, voice: true, keys: false, guitar: false, bass: false, drums: false },
} satisfies Record<string, Record<CourseId, boolean>>;
const LITERAL_LISTS: ListSite[] = [
  { file: 'engine/badgeCatalog.ts', anchor: 'const INSTRUMENT_COURSES: CourseId[] = ', name: 'INSTRUMENT_COURSES', decide: 'INSTRUMENT_COURSES', space: 'course', why: 'F02 and the per-channel F badges' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'F09\', slug: \'all-twelve-keys\', family: ', name: 'badge F09 courses', decide: 'badge F09', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'measure: (c) => single(minDated((', name: 'badge F09 measure', decide: 'badge F09', space: 'course', why: 'twin of F09 courses' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'F10\', slug: \'first-chorus\', family: \'F\'', name: 'badge F10 courses', decide: 'badge F10', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'P06\', slug: \'steady-piece\', family: ', name: 'badge P06 courses', decide: 'badge P06', space: 'course', why: 'SPEC-SESSION-SUMMARY §9.3: the piece coach runs in keys and guitar only' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'F11\', slug: \'first-transcription\', fami', name: 'badge F11 courses', decide: 'badge F11', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'F12\', slug: \'first-lick\', family: \'F\', ', name: 'badge F12 courses', decide: 'badge F12', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'F16\', slug: \'walking-line\', family: \'F\'', name: 'badge F16 courses', decide: 'badge F16', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'F19\', slug: \'first-dictation\', family: ', name: 'badge F19 courses', decide: 'badge F19', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'T03\', slug: \'beyond-the-target\', family', name: 'badge T03 courses', decide: 'badge T03', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'instances: perCourse(', after: 'S({ id: \'T03\', slug: \'beyond-the-target\', family', name: 'badge T03 instances', decide: 'badge T03', space: 'course', why: 'perCourse twin of T03 courses' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'D01\', slug: \'around-the-keys\', family: ', name: 'badge D01 courses', decide: 'badge D01', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'instances: perCourse(', after: 'S({ id: \'D01\', slug: \'around-the-keys\', family: ', name: 'badge D01 instances', decide: 'badge D01', space: 'course', why: 'perCourse twin of D01 courses' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'D03\', slug: \'in-my-language\', family: \'', name: 'badge D03 courses', decide: 'badge D03', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'D04\', slug: \'your-phrase\', family: \'D\',', name: 'badge D04 courses', decide: 'badge D04', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'const best = (', name: 'badge D04 best phrase', decide: 'badge D04', space: 'inst', why: 'twin of D04 courses, in instrument ids' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'D08\', slug: \'lick-vocabulary\', family: ', name: 'badge D08 courses', decide: 'badge D08', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'instances: perCourse(', after: 'S({ id: \'D08\', slug: \'lick-vocabulary\', family: ', name: 'badge D08 instances', decide: 'badge D08', space: 'course', why: 'perCourse twin of D08 courses' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'C03\', slug: \'topics-secured\', family: \'', name: 'badge C03 courses', decide: 'badge C03', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'instances: perCourse(', after: 'S({ id: \'C03\', slug: \'topics-secured\', family: \'', name: 'badge C03 instances', decide: 'badge C03', space: 'course', why: 'perCourse twin of C03 courses' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'B01\', slug: \'full-week\', family: \'B\', c', name: 'badge B01 courses', decide: 'badge B01', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'instances: perCourse(', after: 'S({ id: \'B01\', slug: \'full-week\', family: \'B\', c', name: 'badge B01 instances', decide: 'badge B01', space: 'course', why: 'perCourse twin of B01 courses' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'E01\', slug: \'fresh-ears\', family: \'E\', ', name: 'badge E01 courses', decide: 'badge E01', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'instances: perCourse(', after: 'S({ id: \'E01\', slug: \'fresh-ears\', family: \'E\', ', name: 'badge E01 instances', decide: 'badge E01', space: 'course', why: 'perCourse twin of E01 courses' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'E03\', slug: \'transcription\', family: \'E', name: 'badge E03 courses', decide: 'badge E03', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'E04\', slug: \'pitch-memory\', family: \'E\'', name: 'badge E04 courses', decide: 'badge E04', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCatalog.ts', anchor: 'S({ id: \'E05\', slug: \'fine-pitch\', family: \'E\', ', name: 'badge E05 courses', decide: 'badge E05', space: 'course', why: 'SPEC-BADGES decides per badge' },
  { file: 'engine/badgeCtx.ts', anchor: 'export const BADGE_COURSES: CourseId[] = ', name: 'BADGE_COURSES', rule: 'all' },
  { file: 'engine/badgeMigrate.ts', anchor: 'const COURSES = ', name: 'COURSES (badges v1)', content: 'one-time legacy migration: a new course has no v1 data' },
  { file: 'ui/SettingsScreen.tsx', anchor: "'keys', 'strings', 'C', 'Bb'", name: 'instrument picker (transposition)', content: 'settings.instrument: transposition choices (C, Bb, Eb, F) beside a few instruments; sax maps to Eb / Bb through the saxType sync of SPEC-SAX, so no new option' },
  { file: 'engine/channelPlan.ts', anchor: 'export const RATED_COURSES = ', name: 'RATED_COURSES', decide: 'RATED_COURSES', space: 'course', why: 'self-rated channel start (CourseStart, Settings)' },
  { file: 'engine/registry/index.ts', anchor: 'export const COURSE_IDS = ', name: 'COURSE_IDS (the registry)', rule: 'all' },
  { file: 'engine/registry/index.ts', anchor: 'export const INSTRUMENT_IDS = ', name: 'INSTRUMENT_IDS (the registry)', content: 'the registry\'s own instrument rows: the source every instrument union derives from (SPEC-COURSE-REGISTRY §4.1)' },
  { file: 'engine/dailyAllocation.ts', anchor: 'export const DA_COURSES: readonly CourseId[] = ', name: 'DA_COURSES', decide: 'DA_COURSES', space: 'course', why: 'daily allocation (daSource)' },
  { file: 'engine/intakeVoice.ts', anchor: 'en: { none: [\'nothing\', \'none\', \'no\'], keys: ', i: 0, name: 'spoken intake words (keys)', content: 'words a learner says for an intake answer, not ids' },
  { file: 'engine/intakeVoice.ts', anchor: 'en: { none: [\'nothing\', \'none\', \'no\'], keys: [\'p', i: 1, name: 'spoken intake words (guitar)', content: 'words a learner says for an intake answer, not ids' },
  { file: 'engine/path.ts', anchor: 'out.push({ id: `tech:${lv.id}`, kind: \'tech\', ladder: { family: f.id, level: lv.level, ref: lv.id, instrument: \'', name: 'keys technique step forPlays', decide: 'keys only', space: 'plays', why: 'the piano technique ladder on the keys path' },
  { file: 'engine/path.ts', anchor: 'else out.push({ ...base, skill: \'instrument\', su', name: 'keys question step forPlays', decide: 'keys only', space: 'plays', why: 'the keys branch of the question-step builder' },
  { file: 'engine/path.ts', anchor: '\'rush-fretboard\': { domain: \'instrument\', skill:', name: 'game rush-fretboard forPlays', decide: 'game rush-fretboard', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'drills: { domain: \'instrument\', skill: \'instrume', name: 'game drills forPlays', decide: 'game drills', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'tuneup: { domain: \'instrument\', skill: \'instrume', name: 'game tuneup forPlays', decide: 'game tuneup', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'rootsear: { domain: \'instrument\', skill: \'instru', name: 'game rootsear forPlays', decide: 'game rootsear', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'playback: { domain: \'instrument\', skill: \'instru', name: 'game playback forPlays', decide: 'game playback', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'voicingsprint: { domain: \'instrument\', skill: \'i', name: 'game voicingsprint forPlays', decide: 'game voicingsprint', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'whichbrother: { domain: \'instrument\', skill: \'in', name: 'game whichbrother forPlays', decide: 'game whichbrother', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'compcaller: { domain: \'instrument\', skill: \'inst', name: 'game compcaller forPlays', decide: 'game compcaller', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'elevator: { domain: \'instrument\', skill: \'instru', name: 'game elevator forPlays', decide: 'game elevator', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'guidetone: { domain: \'instrument\', skill: \'instr', name: 'game guidetone forPlays', decide: 'game guidetone', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'enclosure: { domain: \'instrument\', skill: \'instr', name: 'game enclosure forPlays', decide: 'game enclosure', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'call5432: { domain: \'instrument\', skill: \'instru', name: 'game call5432 forPlays', decide: 'game call5432', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/path.ts', anchor: 'staffrunner: { domain: \'instrument\', skill: \'ins', name: 'game staffrunner forPlays', decide: 'game staffrunner', space: 'plays', why: 'which instruments see the game on the path' },
  { file: 'engine/pathBonus.ts', anchor: 'const PLAYS: Record<CourseId, string[] | null>', name: 'PLAYS aliases', content: 'the intake answers that mean keys (\'keys\', \'piano\'); counted by partialRecord too' },
  { file: 'engine/repertoire.ts', anchor: 'export const REP_COURSES: RepCourse[] = ', name: 'REP_COURSES', rule: 'all+jazz' },
  { file: 'engine/repLibrary.ts', anchor: 'const TECH_COURSES: CourseId[] = ', name: 'TECH_COURSES', decide: 'TECH_COURSES', space: 'course', why: 'technique pieces in the library' },
  { file: 'engine/sessionIds.ts', anchor: 'export const SESSION_COURSES = ', name: 'SESSION_COURSES', rule: 'all' },
  { file: 'engine/snapshot.ts', anchor: 'export const CHANNEL_COURSES: ChannelCourse[] = ', name: 'CHANNEL_COURSES', decide: 'CHANNEL_COURSES', space: 'course', why: 'channel profile (snapshots, teacher view)' },
  { file: 'engine/styles.ts', anchor: 'brazil: ', after: 'jazz: ALL,', name: 'STYLE_COURSES.brazil', decide: 'style brazil', space: 'course', why: 'the courses a style is offered in (CourseEntry.styles at step 7)' },
  { file: 'engine/styles.ts', anchor: 'afrocuban: ', after: 'jazz: ALL,', name: 'STYLE_COURSES.afrocuban', decide: 'style afrocuban', space: 'course', why: 'the courses a style is offered in (CourseEntry.styles at step 7)' },
  { file: 'engine/styles.ts', anchor: 'soul: ', after: 'jazz: ALL,', name: 'STYLE_COURSES.soul', decide: 'style soul', space: 'course', why: 'the courses a style is offered in (CourseEntry.styles at step 7)' },
  { file: 'engine/styles.ts', anchor: 'neworleans: ', after: 'jazz: ALL,', name: 'STYLE_COURSES.neworleans', decide: 'style neworleans', space: 'course', why: 'the courses a style is offered in (CourseEntry.styles at step 7)' },
  { file: 'engine/styles.ts', anchor: 'classical: ', after: 'jazz: ALL,', name: 'STYLE_COURSES.classical', decide: 'style classical', space: 'course', why: 'the courses a style is offered in (CourseEntry.styles at step 7)' },
  { file: 'engine/styles.ts', anchor: 'prog: ', after: 'pop: ALL,', name: 'STYLE_COURSES.prog', decide: 'style prog', space: 'course', why: 'the courses a style is offered in (CourseEntry.styles at step 7)' },
  { file: 'engine/topicsInstrument.ts', anchor: 'forPlays: ', after: 'title: { en: \'Play it back\', he: \'לנגן בחזרה\' },', name: 'topic forPlays (all instruments)', content: 'intake answers incl. \'strings\' and \'winds\': already open to every instrument' },
  { file: 'engine/topicsSongs.ts', anchor: 'forPlays: ', after: 'title: { en: \'Play the song\', he: \'לנגן את השיר\'', name: 'topic forPlays (all instruments)', content: 'intake answers incl. \'strings\' and \'winds\': already open to every instrument' },
  { file: 'engine/topicsSongs.ts', anchor: 'forPlays: ', after: '// Guitar strums (StrumChoice); bass plays the r', name: 'songs topic forPlays', decide: 'songs chords topic', space: 'plays', why: 'chord-playing song topic' },
  { file: 'engine/topicsSound.ts', anchor: 'const parts: FxPart[] = ', name: 'FxPart mix parts', content: 'mixer parts of the sound topic (audio stems), not courses' },
  { file: 'engine/analysis/insightCards.ts', anchor: 'technique: ', name: 'APPLIES.technique', decide: 'insight technique', space: 'course', why: 'coach card applicability' },
  { file: 'engine/analysis/insightCards.ts', anchor: 'keys: ', name: 'APPLIES.keys', decide: 'insight keys', space: 'course', why: 'coach card applicability' },
  { file: 'engine/analysis/insightCards.ts', anchor: '\'key-map\': ', name: 'APPLIES.key-map', decide: 'insight key-map', space: 'course', why: 'coach card applicability' },
  { file: 'engine/analysis/insightCards.ts', anchor: 'groove: ', name: 'APPLIES.groove', decide: 'insight groove', space: 'course', why: 'coach card applicability' },
  { file: 'engine/analysis/insightCards.ts', anchor: 'confusions: ', name: 'APPLIES.confusions', decide: 'insight confusions', space: 'course', why: 'coach card applicability' },
  { file: 'engine/analysis/insightCards.ts', anchor: '\'trouble-bars\': ', name: 'APPLIES.trouble-bars', decide: 'insight trouble-bars', space: 'course', why: 'coach card applicability' },
  { file: 'partner/counts.ts', anchor: 'for (const id of ', name: 'partner counts', decide: 'partner counts', space: 'inst', why: 'Open Studio counts per instrument (PartnerInstrument has voice; the loop does not)' },
  { file: 'partner/openstudio.ts', anchor: 'courses: ', name: 'Open Studio courses', content: 'the partner\'s own course catalogue, not ours' },
  { file: 'ui/App.tsx', anchor: 'const instrumentCourse = !!settings && ', name: 'instrumentCourse', rule: 'courses-with:HubInst' },
  { file: 'ui/App.tsx', anchor: 'window.setTimeout(() => (', after: '// Chosen explicitly in the full questionnaire: ', name: 'post-intake test router', rule: 'courses-with:HubInst' },
  { file: 'ui/App.tsx', anchor: 'whereOf={(level) => (', name: 'lick level whereOf', rule: 'courses-with:LickInstrument+jazz' },
  { file: 'ui/App.tsx', anchor: 'onSongbook={', name: 'songbook entry', decide: 'songbook', space: 'course', why: 'courses with the songbook' },
  { file: 'ui/Drills.tsx', anchor: '{!', after: '{/* 0.64 (owner): in an instrument course techni', name: 'Drills instrument picker gate', rule: 'courses-with:HubInst' },
  { file: 'ui/Drills.tsx', anchor: '{(', after: '<div className="chips drill-inst" role="radiogro', name: 'Drills instrument chips', rule: 'union:HubInst' },
  { file: 'ui/Highway.tsx', anchor: 'const laneKeyPc = (s: Settings) => (', name: 'lane key offset', decide: 'string lanes', space: 'inst', extra: ['strings'], why: 'string instruments read lanes from E (+ \'strings\')' },
  { file: 'ui/Intake.tsx', anchor: '{(', after: '<p className="intake-text">{q.playsHint}</p>', name: 'intake answers', content: 'the intake answer ids (plays), incl. strings / winds / production' },
  { file: 'ui/Learned.tsx', anchor: 'export const AREAS: AreaId[] = ', name: 'AREAS', content: 'learning areas, not courses' },
  { file: 'ui/levelTestMigrate.ts', anchor: 'const COURSES: CourseId[] = ', name: 'COURSES (level test v1)', content: 'one-time legacy migration' },
  { file: 'ui/ProgressOverTime.tsx', anchor: 'if (course && ', name: 'per-course lick filter', rule: 'courses-with:HubInst' },
  { file: 'ui/TeachPhrase.tsx', anchor: '{(', after: '<select value={inst} onChange={(e) => set({ inst', name: 'phrase instrument chips', rule: 'union:LickInstrument' },
  { file: 'ui/TodayCards.tsx', anchor: 'export const PITCH_MEMORY_COURSES: CourseId[] = ', name: 'PITCH_MEMORY_COURSES', decide: 'PITCH_MEMORY_COURSES', space: 'course', why: 'Ear / voice card' },
  { file: 'ui/Workout.tsx', anchor: '{(', after: '<div className="wk-presets" role="group">', name: 'workout presets', content: 'preset ids, not courses' },
  { file: 'ui/encore/Challenge.tsx', anchor: '{(', after: '<div className="chl-scroll-x" data-gfilters="1">', name: 'challenge instrument chips', rule: 'union:LickInstrument' },
  { file: 'ui/paper/Gallery.tsx', anchor: 'export const MOTION_SET = ', name: 'MOTION_SET', content: 'design gallery icon ids' },
  { file: 'ui/paper/Gallery.tsx', anchor: '', after: ').map(([cls, bg, st]) =>', name: 'gallery sample', content: 'design gallery icon ids' },
];
const ruleIds = (r: ListRule): string[] => {
  const ids: string[] = [...COURSE_IDS];
  if (r === 'all') return ids;
  if (r === 'all+jazz') return [...ids, 'jazz'];
  if (r === 'all-but-ear') return ids.filter((c) => c !== 'ear');
  if (r === 'all-but-drums') return ids.filter((c) => c !== 'drums');
  const rows = COURSE_IDS.map((c) => [c, (UNION_ROWS as Record<string, UnionRow>)[c]] as const);
  if (r.startsWith('union:')) {
    const col = r.slice(6) as keyof UnionRow;
    return [...new Set(rows.map(([, row]) => row[col]).filter((v): v is NonNullable<typeof v> => v !== null).map(String))];
  }
  const [col, jazz] = r.slice('courses-with:'.length).split('+') as [keyof UnionRow, string | undefined];
  return [...rows.filter(([, row]) => row[col] !== null).map(([c]) => c), ...(jazz ? ['jazz'] : [])];
};
const decidedIds = (l: Extract<ListSite, { decide: unknown }>): string[] => {
  const yes = COURSE_IDS.filter((c) => (DECIDE[l.decide] as Record<CourseId, boolean>)[c]);
  const mapped = yes.flatMap((c) => (l.space === 'inst' ? (c === 'ear' ? [] : [c === 'keys' ? 'piano' : c]) : l.space === 'plays' && c === 'keys' ? ['keys', 'piano'] : [c]));
  return [...mapped, ...(l.extra ?? [])];
};
/** Every courseListLiteral hit: file, line index, array index on the line, ids. */
const listHits = (): { file: string; line: number; i: number; ids: string[] }[] => {
  const out: { file: string; line: number; i: number; ids: string[] }[] = [];
  for (const f of srcFiles()) {
    const rel = relative(SRC, f).replace(/\\/g, '/');
    if (!NOT_AUDIO(rel)) continue;
    // the whole file (an array may span lines, as the ratchet counts it); the hit sits on the line where it starts
    const text = textOf(f);
    const seen = new Map<number, number>();
    for (const m of text.matchAll(new RegExp(COURSE_LIST_LITERAL_RE.source, 'g'))) {
      const line = text.slice(0, m.index).split('\n').length - 1;
      const i = seen.get(line) ?? 0;
      seen.set(line, i + 1);
      out.push({ file: rel, line, i, ids: [...m[0].matchAll(/'([A-Za-z0-9-]+)'/g)].map((x) => x[1]) });
    }
  }
  return out;
};
/** Claims each entry's hit; returns problems (unresolved entries, double claims, unclaimed hits) and the claimed ids. */
const claimLists = (): { problems: string[]; ids: Map<ListSite, string[]> } => {
  const hits = listHits();
  const byFile = new Map<string, typeof hits>();
  for (const h of hits) byFile.set(h.file, [...(byFile.get(h.file) ?? []), h]);
  const lines = new Map<string, string[]>();
  const claimed = new Set<string>();
  const problems: string[] = [];
  const ids = new Map<ListSite, string[]>();
  for (const l of LITERAL_LISTS) {
    const text = lines.get(l.file) ?? read(l.file).split(/\r?\n/);
    lines.set(l.file, text);
    const from = l.after === undefined ? 0 : text.findIndex((t) => t.includes(l.after as string));
    const i = l.i ?? 0;
    const hit = from < 0 ? undefined : (byFile.get(l.file) ?? []).filter((h) => h.line >= from && h.i === i && text[h.line].includes(l.anchor)).sort((a, b) => a.line - b.line)[0];
    if (!hit) { problems.push(`${l.file} ${l.name}: no list at its anchor`); continue; }
    if (l.after === undefined && text.filter((t) => t.includes(l.anchor)).length !== 1) problems.push(`${l.file} ${l.name}: anchor not unique`);
    const key = `${hit.file}:${hit.line}:${hit.i}`;
    if (claimed.has(key)) problems.push(`${l.file} ${l.name}: line ${hit.line + 1} already claimed`);
    claimed.add(key);
    ids.set(l, hit.ids);
  }
  for (const h of hits) if (!claimed.has(`${h.file}:${h.line}:${h.i}`)) problems.push(`${h.file}:${h.line + 1} [${h.ids.join(', ')}]: a literal course list not in LITERAL_LISTS (classify it: rule, pinned or content)`);
  return { problems, ids };
};
const PREFIX_RE = /startsWith\('(g|b|d|k|v|s)-'\)/g;
const FALLBACK_RE = /\]\s*\?\? '(piano|keys|ear)'|\?\? COURSES\[0\]/g;
let SRC_FILES: string[] | undefined;
function srcFiles(dir = SRC): string[] {
  if (dir === SRC && SRC_FILES) return SRC_FILES;
  const out = readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? srcFiles(p) : SRC_FILE_RE.test(n) ? [p] : [];
  });
  if (dir === SRC) SRC_FILES = out;
  return out;
}
const countByFile = (re: RegExp): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const f of srcFiles()) {
    const n = (textOf(f).match(re) ?? []).length;
    if (n) out[relative(SRC, f).replace(/\\/g, '/')] = n;
  }
  return out;
};
const sumByFile = (sites: Site[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const s of sites) if (s.n) out[s.file] = (out[s.file] ?? 0) + s.n;
  return out;
};
const sorted = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const coverage = (sites: Site[]) => {
  const by = (st: Status) => sites.filter((s) => s.status === st).reduce((a, s) => a + s.n, 0);
  return { total: sites.reduce((a, s) => a + s.n, 0), runtime: by('runtime'), static: by('static'), needsR1: by('needs-R1'), notCourse: by('not-course') };
};

// ───────────────────────────── tests ─────────────────────────────

const real = (c: string): Fixture => realFixture(c as CourseId);
const withFake = (c: string): Fixture => (c === FAKE ? fakeFixture() : realFixture(c as CourseId));

describe('R3 course wiring: every course is handled explicitly everywhere', () => {
  it('the fixtures are real: every fixture family is in its catalogue', () => {
    const voice = new Set(VOICE_FAMILIES.map((f) => f.id));
    for (const c of COURSE_IDS) {
      const d: FixtureDecl = FIXTURE_DECL[c];
      for (const f of d.families) expect(d.inst ? families(d.inst).some((x) => x.id === f) : voice.has(f), `${c}: ${f}`).toBe(true);
    }
  });

  it('no gaps for any course in COURSE_IDS', () => {
    const gaps = wiringGaps(COURSE_IDS, real);
    expect(gaps.map((g) => `${g.course} @ ${g.place}: ${g.why}`)).toEqual([]);
  });

  it('negative self-test: a fake course fails, and names the places it is missing from', () => {
    expect(wiringGaps(COURSE_IDS, real)).toEqual([]);
    const gaps = wiringGaps([...COURSE_IDS, FAKE], withFake);
    expect(gaps.length).toBeGreaterThan(0);
    expect(gaps.every((g) => g.course === FAKE)).toBe(true);
    // WIRING_DUMP=1 npx vitest run tests/courseWiring.test.ts: the checklist a new course must work through
    if (process.env.WIRING_DUMP) console.log(gaps.map((g) => `${g.place}: ${g.why}`).join(String.fromCharCode(10)));
    const at = (place: string) => gaps.find((g) => g.place === place);
    // every probe, table and union names the fake course
    for (const p of PROBES) expect(at(p.place), p.place).toBeDefined();
    for (const t of Object.keys(FULL_TABLES)) expect(at(t), t).toBeDefined();
    for (const t of PARTIAL_TABLES) expect(at(`${t.file} ${t.name}`), t.name).toBeDefined();
    for (const u of Object.keys(UNION_ROWS.keys)) expect(at(`union ${u}`), u).toBeDefined();
    // and shows the silent fallbacks the code takes today
    expect(at('engine/snapshot.ts courseOfFamily')?.why).toMatch(/"keys".*silent/);
    expect(at('engine/badgeCtx.ts itemCourse')?.why).toMatch(/"keys".*silent/);
    expect(at('engine/drills/offerLevel.ts instOfFamily')?.why).toMatch(/"piano".*silent/);
    expect(at('engine/drills/tierBounds.ts drillInst')?.why).toMatch(/"piano".*silent/);
    expect(at('engine/courses.ts courseOf')?.why).toMatch(/"ear".*silent/);
    expect(at('ui/drillAreas.ts drillCourseOf')?.why).toMatch(/"keys".*silent/);
    expect(at('engine/encore/assign.ts decodePhraseRef')?.why).toMatch(/"piano".*silent/);
    expect(at('engine/drills/events.ts drillEvents (isGuitarDrill / isBassTechDrill / isDrumDrill / secondTag)')?.why).toMatch(/piano-tech.*silent/);
    expect(at('engine/drills/touch.ts pianoTouch')?.why).toMatch(/true.*silent/);
    // the course lists inside regexes answer null for the new course (no error, no fallback: the result is dropped)
    for (const pl of ['engine/repertoire.ts parseRepLesson', 'engine/repLibrary.ts parsePieceKey', 'engine/itemAssign.ts itemOfAssign', 'engine/styleFocus.ts parseFocusRef', 'engine/sessionIds.ts testOf (SESSION_COURSES)']) {
      expect(at(pl)?.why, pl).toMatch(/today it returns null/);
    }
    // an s- family counts as KEYS progress today (DRILL_PREFIX.keys is "not g/b/d/v")
    expect(at('engine/courseStart.ts DRILL_PREFIX (courseHasProgress)')?.why).toMatch(/\["keys"\]/);
  });

  it('compile time: a CourseId without a decision row does not type-check', () => {
    // @ts-expect-error — 'sax' has no union decision row
    const rows: Record<CourseId | 'sax', UnionRow> = UNION_ROWS;
    // @ts-expect-error — 'sax' has no fixture
    const fx: Record<CourseId | 'sax', FixtureDecl> = FIXTURE_DECL;
    expect(rows).toBe(UNION_ROWS);
    expect(fx).toBe(FIXTURE_DECL);
  });

  it('every union decision row agrees with the code that maps a course into it', () => {
    for (const c of COURSE_IDS) {
      const r: UnionRow = UNION_ROWS[c];
      expect(instrumentOfCourse(c), c).toBe(r.HubInst === null || c === 'voice' ? null : r.HubInst);
      if (r.DrillInst) expect(drillCourseOf(r.DrillInst), c).toBe(c);
      if (r.LickInstrument) expect(phraseOn(r.LickInstrument), c).toBe(r.LickInstrument);
    }
  });

  it('ratchet: the 55 family-prefix checks in src/ are exactly the inventory', () => {
    expect(sorted(countByFile(PREFIX_RE))).toEqual(sorted(sumByFile(PREFIX_SITES)));
    expect(coverage(PREFIX_SITES).total).toBe(0); // 55 before R1 step 3; (a) moved 19 into engine/registry/owner.ts, (b) 12, (c) 8, (d) 6, (e) 10
  });

  it('CR-PREFIX-2 (R1 step 3 f): no course-prefix check outside engine/registry (only content/openers.ts level-id tables)', () => {
    const outside = (o: Record<string, number>) => Object.keys(o).filter((f) => !f.startsWith('engine/registry/') && f !== 'content/openers.ts');
    expect(outside(countByFile(PREFIX_RE)), "startsWith('<g/b/d/k/v/s>-')").toEqual([]);
    expect(outside(countWith(RATCHETS.shortPrefix.re)), 'shortPrefix').toEqual([]);
    expect(outside(countWith(RATCHETS.regexPrefix.re)), 'regexPrefix').toEqual([]);
  });

  it('ratchet: the 8 table lookups with a piano / keys / Ear fallback are exactly the inventory', () => {
    expect(sorted(countByFile(FALLBACK_RE))).toEqual(sorted(sumByFile(FALLBACK_SITES)));
    expect(coverage(FALLBACK_SITES).total).toBe(2); // 8 before R1 step 4 named six as BOUNDARY_DEFAULTS
    // CR-FALLBACK-1: what is left is not keyed by course (themeGlyph by Ear theme, iconOf by path domain)
    expect(Object.keys(countByFile(FALLBACK_RE)).sort()).toEqual(['content/openers.ts', 'ui/Path.tsx']);
    // CR-ASSERT-1 (D5): an unregistered course throws in tests; normCourse at the boundary answers null
    expect(() => mustCourse('sax' as CourseId)).toThrow(/unknown course sax/);
    expect(normCourse('sax')).toBeNull();
    expect(mustCourse('bass')).toBe('bass');
  });

  it('ratchet: the course lists inside regexes are exactly the inventory, and the unreachable classifiers are pinned', () => {
    expect(sorted(countByFile(COURSE_IN_REGEX_RE))).toEqual(sorted(sumByFile(REGEX_LIST_SITES)));
    for (const p of STATIC_PINS) expect(read(p.file).includes(p.text), `${p.file} ${p.what} changed: update SPEC-COURSE-REGISTRY §2.2.2`).toBe(true);
  });

  it('literal course lists (§2.2.3): every hit is classified; rule lists follow their rule, pinned lists their DECIDE row', () => {
    const { problems, ids } = claimLists();
    const bad = [...problems];
    const set = (a: string[]) => JSON.stringify([...new Set(a)].sort());
    for (const [l, got] of ids) {
      if ('rule' in l && set(got) !== set(ruleIds(l.rule))) bad.push(`${l.file} ${l.name}: [${got.join(', ')}] breaks rule ${l.rule} ([${ruleIds(l.rule).join(', ')}])`);
      if ('decide' in l && set(got) !== set(decidedIds(l))) bad.push(`${l.file} ${l.name}: [${got.join(', ')}] differs from DECIDE '${l.decide}' ([${decidedIds(l).join(', ')}])`);
    }
    expect(bad, 'follow the rule, or update LITERAL_LISTS / DECIDE and SPEC-COURSE-REGISTRY §2.2.3').toEqual([]);
    // every hit is claimed, so the inventory size is the ratchet's total
    const ceil = JSON.parse(readFileSync(CEILINGS_FILE, 'utf8')) as CeilingsFile;
    expect(LITERAL_LISTS.length).toBe(Object.values(ceil.ceilings.courseListLiteral).reduce((a, n) => a + n, 0));
    // every DECIDE row is used, and twins share one row (a badge's courses, its perCourse instances and its measure)
    expect(Object.keys(DECIDE).filter((k) => !LITERAL_LISTS.some((l) => 'decide' in l && l.decide === k))).toEqual([]);
  });

  it('App.tsx: every course decision line is in appCourseSites.json, with a tour / click / verbatim / not-course check', () => {
    const now = appSitesNow();
    const file = JSON.parse(readFileSync(APP_SITES_FILE, 'utf8')) as { note: string; sites: AppSite[] };
    if (process.env.WIRING_APP_SITES_WRITE) {
      const was = new Map(file.sites.map((x) => [x.text, x]));
      file.sites = now.map((x) => ({ ...x, check: was.get(x.text)?.check ?? 'UNASSIGNED', ...(was.get(x.text)?.why ? { why: was.get(x.text)?.why } : {}) }));
      writeFileSync(APP_SITES_FILE, `${JSON.stringify(file, null, 1)}
`);
    }
    const key = (x: AppSite) => `${x.text}  ×${x.n}  hits ${x.hits}`;
    expect(now.map(key).sort(), 'an App.tsx course decision was added, changed or removed: update tests/fixtures/appCourseSites.json').toEqual(file.sites.map(key).sort());
    expect(file.sites.filter((x) => !APP_CHECK.test(x.check)).map((x) => x.text), 'every site needs a check type').toEqual([]);
    expect(file.sites.filter((x) => x.check === 'not-course' && !x.why).map((x) => x.text), 'a not-course site needs a why').toEqual([]);
    // handler props, completion writes and session ids are invisible to an aria snapshot: never tour:* (S2)
    expect(file.sites.filter((x) => x.check.startsWith('tour:') && /\bon[A-Z]\w*=|\bload\w*=|recordCompletion|sessionId|\?\? '(?!ear')[a-z]+'/.test(x.text)).map((x) => x.text)).toEqual([]);
    // the hits equal the ceilings these ratchets give App.tsx (no fixed sum here)
    const ceil = JSON.parse(readFileSync(CEILINGS_FILE, 'utf8')) as CeilingsFile;
    expect(file.sites.reduce((a, x) => a + x.n * x.hits, 0)).toBe(APP_RATCHETS.reduce((a, r) => a + (ceil.ceilings[r]['ui/App.tsx'] ?? 0), 0));
  });

  it('ratchet: every module-level partial course table (Partial<Record<CourseId, …>>, or since R1 step 6 a full Record with null rows) is in the inventory', () => {
    /** Full tables with a null value that were never partial (not inventory rows). */
    const FULL_WITH_NULL = ['engine/courses.ts COURSE_PLACEMENT_SKILLS'];
    const found: string[] = [];
    for (const f of srcFiles()) {
      const rel = relative(SRC, f).replace(/\\/g, '/');
      for (const m of textOf(f).matchAll(/^(?:export )?const ([A-Za-z_]+): (?:Readonly<)?(?:Partial<Record<CourseId|Record<CourseId, .* \| null> = )/gm)) found.push(`${rel} ${m[1]}`);
    }
    // JAZZ_LEG and COURSE_TILE_CATS: full Records since step 6 (every course has a row)
    const listed = PARTIAL_TABLES.filter((t) => !['INSTR', 'drillPrefix', 'JAZZ_LEG', 'COURSE_TILE_CATS'].includes(t.name)).map((t) => `${t.file} ${t.name}`);
    expect(found.filter((x) => !FULL_WITH_NULL.includes(x)).sort()).toEqual(listed.sort());
    expect(badgeSupplyKeys().length).toBe(BADGE_SUPPLY_ABSENT.length);
  });

  it('R1 step 5: no instrument or course union is a literal any more (each derives from the registry; registryTypes checks it)', () => {
    for (const u of ['ui/drillAreas.ts DrillCourse', 'ui/DrillCreator.tsx Inst', 'ui/SoloChorus.tsx Inst']) {
      const [file, name] = u.split(' ');
      expect(read(file), u).not.toMatch(new RegExp(`type ${name} = '`));
    }
  });

  it('coverage: every runtime site is exercised by a probe, and the numbers are as reported', () => {
    const covered = new Set(PROBES.flatMap((p) => p.covers));
    const all = [...PREFIX_SITES, ...FALLBACK_SITES, ...REGEX_LIST_SITES];
    for (const s of all.filter((x) => x.status === 'runtime')) expect(covered.has(`${s.file} ${s.fn}`), `${s.file} ${s.fn}`).toBe(true);
    for (const k of covered) expect(all.some((s) => `${s.file} ${s.fn}` === k), k).toBe(true);
    expect(coverage(PREFIX_SITES)).toEqual({ total: 0, runtime: 0, static: 0, needsR1: 0, notCourse: 0 }); // before R1 step 3: 55, 44, 0, 10, 1; after 3(a): 36, 26, 0, 9, 1; 3(b): 24, 14, 0, 9, 1; 3(c): 16, 9, 0, 6, 1; 3(d): 10, 4, 0, 5, 1
    expect(coverage(FALLBACK_SITES)).toEqual({ total: 2, runtime: 0, static: 0, needsR1: 0, notCourse: 2 }); // before R1 step 4: 8, 4, 2, 0, 2
  });

  it('family classifiers: the edge rows answer exactly what they answer today (wrong answers included)', () => {
    for (const [f, want] of Object.entries(EDGE_TODAY)) expect(todayAnswers(f), f).toEqual(want);
    expect(Object.keys(EDGE_TODAY).sort()).toEqual(Object.keys(EDGE_OWNERS).sort());
    for (const [id, r] of Object.entries(LICK_IDS)) expect(itemCourse(id, 'licks'), id).toBe(r.today);
    for (const [id, inst] of Object.entries(PHRASE_IDS)) expect(phraseInstrument(id), id).toBe(inst);
    // the game families: one regex [kgbv] in isGameKeyFamily, gameKeyTitle and itemIdVerified (voice games fixed 0.161)
    expect(Object.entries(EDGE_TODAY).filter(([, r]) => r.game).map(([f]) => f[0])).toEqual(['k', 'k', 'g', 'b', 'v', 'v']);
  });

  it('family classifiers: over every catalogue family and edge id, each wrong answer belongs to exactly one KNOWN_GAP', () => {
    const wrong = wrongAnswers();
    const owners = (w: Wrong) => Object.entries(KNOWN_GAPS).filter(([, es]) => es.some((e) => gapFnId(e, w))).map(([g]) => g);
    const show1 = (w: Wrong) => `${w.fn} ${w.id} = ${w.value}`;
    expect(wrong.filter((w) => owners(w).length !== 1).map(show1), 'a wrong answer with no gap name (or two)').toEqual([]);
    // the wrong VALUE is pinned too: a gap whose answer changes to another wrong value fails here
    expect(wrong.filter((w) => !Object.values(KNOWN_GAPS).some((es) => es.some((e) => gapMatches(e, w)))).map(show1), 'a known gap answers a different wrong value than today').toEqual([]);
    for (const [g, es] of Object.entries(KNOWN_GAPS)) for (const e of es) {
      expect(wrong.some((w) => gapMatches(e, w)), `${g} ${e.fn} ${e.ids}: fixed? remove it`).toBe(true);
    }
    const size: Record<string, number> = {};
    for (const w of wrong) for (const g of owners(w)) size[g] = (size[g] ?? 0) + 1;
    expect(size).toEqual(GAP_SIZES);
    // the registry names the same gaps (SPEC-COURSE-REGISTRY §8.3: kept in the registry after step 3)
    expect([...REGISTRY_KNOWN_GAPS].sort()).toEqual(Object.keys(KNOWN_GAPS).sort());
  });

  it('one-way ratchets: every file\'s count equals its ceiling, and nothing rises above main\'s ceilings unreviewed', () => {
    const now = ratchetCounts();
    const patterns = Object.fromEntries(Object.entries(RATCHETS).map(([k, r]) => [k, r.re.source]));
    const scopes = Object.fromEntries(Object.keys(RATCHETS).map((k) => [k, scopeOf(k)])) as Record<string, Scope>;
    if (process.env.WIRING_CEILINGS_WRITE) writeFileSync(CEILINGS_FILE, `${JSON.stringify({ patterns, scopes, scopeDefs: SCOPE_DEFS, ceilings: now } satisfies CeilingsFile, null, 1)}\n`);
    const file = JSON.parse(readFileSync(CEILINGS_FILE, 'utf8')) as CeilingsFile;
    expect(file.patterns, 'a ratchet pattern changed: rewrite the ceilings (WIRING_CEILINGS_WRITE=1)').toEqual(patterns);
    expect(file.scopes, 'a ratchet scope changed: rewrite the ceilings (WIRING_CEILINGS_WRITE=1)').toEqual(scopes);
    expect(file.scopeDefs, 'a scope definition changed: rewrite the ceilings, and list the ratchets in PATTERN_CHANGES').toEqual(SCOPE_DEFS);
    const diff: string[] = [];
    for (const name of Object.keys(RATCHETS)) {
      const files = new Set([...Object.keys(now[name]), ...Object.keys(file.ceilings[name] ?? {})]);
      for (const f of files) {
        const n = now[name][f] ?? 0;
        const c = file.ceilings[name]?.[f] ?? 0;
        if (n > c) diff.push(`${name} ${f}: ${n} > ceiling ${c} (a new course / instrument check: use the registry, or raise it with a RAISES entry)`);
        if (n < c) diff.push(`${name} ${f}: ${n} < ceiling ${c} (lower the ceiling: WIRING_CEILINGS_WRITE=1)`);
      }
    }
    expect(diff).toEqual([]);
    const ci = !!process.env.CI;
    const base = baseCeilings(ci);
    const v = ratchetVerdict(file, base, ci);
    for (const w of v.warn) console.warn(`courseWiring ratchets (${'error' in base ? '' : base.from}): ${w}`);
    expect(v.fail, `against ${'error' in base ? 'no base' : base.from}`).toEqual([]);
  }, 60_000);

  it('ratchet base: a branch needs its review entries, a push passes against main before it, stale entries warn only in CI', () => {
    const cur = JSON.parse(readFileSync(CEILINGS_FILE, 'utf8')) as CeilingsFile;
    const drop = (f: CeilingsFile, names: string[]): CeilingsFile => ({
      patterns: Object.fromEntries(Object.entries(f.patterns).filter(([k]) => !names.includes(k))),
      ceilings: Object.fromEntries(Object.entries(f.ceilings).filter(([k]) => !names.includes(k))),
    });
    const newNames = NEW_RATCHETS.map((r) => r.ratchet);
    // main before the merge: lacks the new ratchets, and has the old patterns of the edited ones
    const oldMain = drop(cur, newNames);
    for (const r of PATTERN_CHANGES) oldMain.patterns[r.ratchet] = `${cur.patterns[r.ratchet]}(?!x)`;
    // main before the merge also lacks the reviewed raises (each sat one below its new ceiling there)
    for (const r of RAISES) oldMain.ceilings[r.ratchet] = { ...oldMain.ceilings[r.ratchet], [r.file]: r.to - 1 };
    const before: Base = { file: oldMain, from: 'old main' };
    // a stub counter (review round 5 B1): main's pattern on today's tree counts what the current pattern counts
    const stub: Counter = (re) => {
      const name = Object.keys(cur.patterns).find((k) => re.source === cur.patterns[k] || re.source === `${cur.patterns[k]}(?!x)`);
      return name ? cur.ceilings[name] : {};
    };
    const verdict = (next: CeilingsFile, base: Base, ci: boolean) => ratchetVerdict(next, base, ci, stub);
    // 1. the branch before the merge (off CI, base origin/main = old main): the entries are needed and present → passes
    expect(verdict(cur, before, false)).toEqual({ fail: [], warn: [] });
    // … and a new ratchet without its entry fails
    const extra: CeilingsFile = { patterns: { ...cur.patterns, zzz: 'x' }, ceilings: { ...cur.ceilings, zzz: { 'a.ts': 1 } } };
    expect(verdict(extra, before, false).fail).toContain('zzz: a new ratchet (not on main): list it in NEW_RATCHETS');
    // … and a raise against the base fails in CI too
    const raised: CeilingsFile = { patterns: cur.patterns, ceilings: { ...cur.ceilings, caseLabel: { ...cur.ceilings.caseLabel, 'zz/new.ts': 1 } } };
    expect(verdict(raised, before, true).fail).toContain('caseLabel zz/new.ts: 0 → 1 (needs a RAISES entry)');
    // 2. the push in CI against main before it (RATCHET_BASE = github.event.before: a fast-forward of many commits or a
    //    merge alike): passes, no warnings. A raise in any pushed commit shows in the tip's counts, so it fails (case 1).
    expect(verdict(cur, before, true)).toEqual({ fail: [], warn: [] });
    // 3. the next push (base = main after this one): the entries are stale → a warning in CI, an error off CI
    const after: Base = { file: cur, from: 'merged main' };
    const ci = verdict(cur, after, true);
    expect(ci.fail).toEqual([]);
    expect(ci.warn.length).toBe(PATTERN_CHANGES.length + NEW_RATCHETS.length + RAISES.length);
    expect(verdict(cur, after, false).fail.length).toBe(ci.warn.length);
    // 5. dropping a ratchet main has, or narrowing its scope, is not silent (review round 4 S4)
    const { courseCompare: _cc, ...restC } = cur.ceilings;
    const { courseCompare: _cp, ...restP } = cur.patterns;
    const dropped: CeilingsFile = { patterns: restP, scopes: cur.scopes, ceilings: restC };
    expect(verdict(dropped, after, true).fail).toContain('courseCompare: removed (main has it): list it in REMOVED_RATCHETS');
    const narrowed: CeilingsFile = { ...cur, scopes: { ...cur.scopes, caseLabel: 'all' } };
    const wider = verdict(narrowed, { file: { ...cur, scopes: { ...cur.scopes, caseLabel: 'not-audio' } }, from: 'm' }, true).fail;
    expect(wider).toContain('caseLabel: the pattern or scope differs from main\'s: list it in PATTERN_CHANGES');
    // 4. CI with no parent, or a parent without the file: equality only, with a warning
    expect(verdict(cur, { file: null, from: 'p', equalityOnly: true }, true)).toEqual({ fail: [], warn: ['one-way check skipped: p'] });
    // a missing pre-push commit falls back to the first parent, with a warning that names it (review round 6 S2)
    expect(verdict(cur, { file: cur, from: 'HEAD~1', note: 'missing x' }, true).warn[0]).toBe('missing x');
    // 7. a scope-definition-only change (review round 6 S1): with its PATTERN_CHANGES entries it passes, neither stale nor an
    //    error; without them it fails. The base differs only in the stored definition of 'not-audio'.
    const defBase: CeilingsFile = { ...cur, scopeDefs: { ...cur.scopeDefs, 'not-audio': { files: '\.tsx?$', exclude: '^audio/|^old/' } } };
    const inNotAudio = Object.keys(cur.ceilings).filter((k) => (cur.scopes?.[k] ?? 'all') === 'not-audio');
    expect(inNotAudio.length).toBeGreaterThan(0);
    const withEntries = oneWayProblems(cur, defBase, stub, inNotAudio.map((ratchet) => ({ ratchet, why: 'test' })));
    expect(withEntries.errors).toEqual([]);
    expect(withEntries.stale.filter((m) => m.startsWith('PATTERN_CHANGES'))).toEqual([]);
    expect(oneWayProblems(cur, defBase, stub, []).errors).toEqual(inNotAudio.map((n) => `${n}: the pattern or scope differs from main's: list it in PATTERN_CHANGES`));
    // 6. the CI base ref: github.event.before, unless empty or all zeros (workflow_dispatch, a first push) → first parent
    expect(ciBaseRef(undefined)).toBeNull();
    expect(ciBaseRef('')).toBeNull();
    expect(ciBaseRef('0000000000000000000000000000000000000000')).toBeNull();
    expect(ciBaseRef('1ea77237')).toBe('1ea77237');
  }, 30_000);
});
