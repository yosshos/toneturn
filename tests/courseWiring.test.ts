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
import { COURSE_AREAS, COURSE_IDS, COURSE_PLACEMENT_SKILLS, courseOf, normCourse, THEORY_SHARED_LESSONS, type CourseId } from '../src/engine/courses';
import { instrumentOfCourse, type TestCourse } from '../src/engine/testPlacement';
import { DA_COURSES } from '../src/engine/dailyAllocation';
import { courseTopTier } from '../src/engine/drills/tiers';
import { AXES } from '../src/engine/axes';
import { COURSE_OPENERS, COURSE_UNIT, JAZZ_LEG } from '../src/content/openers';
import { courseHasProgress, LADDER, PERSONAL_GOALS, PROMISE, REAL_MUSIC, TASTES } from '../src/engine/courseStart';
import { JAZZ_WORKOUT_GAMES, WORKOUT_GAMES } from '../src/engine/workout2';
import { COURSE_GAMES, COURSE_ROWS, JAZZ_ROWS } from '../src/ui/courseRows';
import { COURSE_SECTIONS } from '../src/engine/courseSections';
import { COURSE_SUB } from '../src/engine/courseSocial';
import { feedsGroove } from '../src/engine/analysis/groove';
import { instrumentOf, type KeyInstrument } from '../src/engine/analysis/keyMastery';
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
import { isGameKeyFamily } from '../src/engine/gameKeys';
import { existsSync, writeFileSync } from 'node:fs';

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
};

// ───────────────────────────── Partial / string-keyed course tables: present, or absent on purpose ─────────────────────────────

type Presence = true | Na;
interface PartialTable { file: string; name: string; keys: () => string[]; decl: Record<CourseId, Presence> }
const SRC = join(__dirname, '..', 'src');
const read = (rel: string): string => readFileSync(join(SRC, rel), 'utf8');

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
      if (m) keys.push(m[1]);
      expectKey = false;
      if (m) i += m[1].length - 1;
      continue;
    }
    if (depth === 1 && !/\s/.test(ch)) expectKey = false;
  }
  return keys;
}
const staticKeys = (file: string, name: string) => () => literalKeys(read(file), name);
const runtimeKeys = (t: object) => () => Object.keys(t);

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
  { file: 'engine/courseStart.ts', name: 'DRILL_PREFIX', keys: staticKeys('engine/courseStart.ts', 'DRILL_PREFIX'), decl: { ear: na('no families'), voice: na('vocalPassed instead'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'engine/courseStart.ts', name: 'JAZZ_WELL', keys: staticKeys('engine/courseStart.ts', 'JAZZ_WELL'), decl: { ear: na('Ear jazz tastes are JAZZ_TASTES'), voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: na('no jazz taste for drums yet') } },
  { file: 'engine/daHome.ts', name: 'FAMILY_HOME', keys: staticKeys('engine/daHome.ts', 'FAMILY_HOME'), decl: { ear: na('not in DA_COURSES'), voice: na('vocalSource homes its own items'), keys: ALL, guitar: ALL, bass: ALL, drums: na('not in DA_COURSES') } },
  { file: 'engine/pathBonus.ts', name: 'PLAYS', keys: staticKeys('engine/pathBonus.ts', 'PLAYS'), decl: { ear: na('plays nothing'), voice: na('sung steps, not forPlays'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'engine/workout2.ts', name: 'JAZZ_WORKOUT_GAMES', keys: runtimeKeys(JAZZ_WORKOUT_GAMES), decl: { ear: ALL, voice: na('no jazz workout games for voice yet'), keys: ALL, guitar: ALL, bass: ALL, drums: na('no jazz games for drums yet') } },
  { file: 'ui/Arcade.tsx', name: 'COURSE_BLURB', keys: staticKeys('ui/Arcade.tsx', 'COURSE_BLURB'), decl: { ear: na('shared words'), voice: na('shared words'), keys: na('KEYS_TX instead'), guitar: ALL, bass: ALL, drums: na('DRUMS_BLURB instead') } },
  { file: 'ui/Arcade.tsx', name: 'INSTRUMENT_TILE', keys: staticKeys('ui/Arcade.tsx', 'INSTRUMENT_TILE'), decl: { ear: na('ear tile'), voice: na('voice tile'), keys: na('keys games use the default tile'), guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'ui/Arcade.tsx', name: 'COURSE_TILE_CATS', keys: staticKeys('ui/Arcade.tsx', 'COURSE_TILE_CATS'), decl: { ear: ALL, voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'ui/courseRows.ts', name: 'JAZZ_ROWS', keys: runtimeKeys(JAZZ_ROWS), decl: { ear: na('no extra jazz row'), voice: ALL, keys: na('no extra jazz row'), guitar: na('no extra jazz row'), bass: na('no extra jazz row'), drums: na('no extra jazz row') } },
  { file: 'ui/recKeep.ts', name: 'INST_OF_COURSE', keys: staticKeys('ui/recKeep.ts', 'INST_OF_COURSE'), decl: { ear: na('nothing recorded on an instrument'), voice: ALL, keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'ui/StyleTaster.tsx', name: 'INST', keys: staticKeys('ui/StyleTaster.tsx', 'INST'), decl: { ear: na('no instrument taster'), voice: na('sung taster'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  // string-keyed course tables (tsc cannot see them at all)
  { file: 'engine/courses.ts', name: 'INSTR', keys: staticKeys('engine/courses.ts', 'INSTR'), decl: { ear: na('not an instrument'), voice: na('voice steps are sung, not forPlays'), keys: ALL, guitar: ALL, bass: ALL, drums: ALL } },
  { file: 'ui/dailyPlan.ts', name: 'CHAIN_INSTS', keys: staticKeys('ui/dailyPlan.ts', 'CHAIN_INSTS'), decl: { ear: na('not in DA_COURSES'), voice: na('vocalSource, no ladder chain'), keys: ALL, guitar: ALL, bass: ALL, drums: na('not in DA_COURSES') } },
  { file: 'ui/dailyPlan.ts', name: 'WARM_ROTATION', keys: staticKeys('ui/dailyPlan.ts', 'WARM_ROTATION'), decl: { ear: na('not in DA_COURSES'), voice: na('vocalSource warms up itself'), keys: ALL, guitar: ALL, bass: ALL, drums: na('not in DA_COURSES') } },
];
/** The inline `({ keys: …, guitar: … } as Partial<Record<CourseId, number>>)[co]!` badge supplies: a missing course is NaN. */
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
    .filter((l) => /as Partial<Record<CourseId, number>>\)\[co\]/.test(l))
    .map((l) => [...(/\(\{([^}]*)\}\s*as Partial/.exec(l)?.[1] ?? '').matchAll(/(\w+)\s*:/g)].map((m) => m[1]));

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
/** Unions that cannot be imported (not exported): checked by source scan only — R1 replaces them. */
const UNEXPORTED_UNIONS = ['ui/drillAreas.ts DrillCourse', 'ui/DrillCreator.tsx Inst', 'ui/SoloChorus.tsx Inst'];

// ───────────────────────────── edge families: the classifiers disagree today (SPEC-COURSE-REGISTRY §2.2.1) ─────────────────────────────
// What each family classifier answers TODAY for the families where they disagree, byte for byte (wrong answers
// included), next to the family's real owner. Every answer that differs from the owner must be a named KNOWN_GAP, and
// every KNOWN_GAP must still be wrong today (a fixed gap is removed here in the same commit as the fix).
type Owner = { course: CourseId; inst: KeyInstrument | 'drums' } | null;
interface EdgeRow { owner: Owner; courseOfFamily: CourseId; itemCourse: CourseId | null; instrumentOf: KeyInstrument | null; instOfFamily: HubInst; game: boolean; progressIn: CourseId[] }
const EDGE_FAMILIES: Record<string, EdgeRow> = {
  'g-bass': { owner: { course: 'bass', inst: 'bass' }, courseOfFamily: 'guitar', itemCourse: 'guitar', instrumentOf: 'bass', instOfFamily: 'guitar', game: false, progressIn: ['guitar'] },
  scales: { owner: { course: 'keys', inst: 'piano' }, courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: 'piano', instOfFamily: 'piano', game: false, progressIn: ['keys'] },
  'b-up-arco': { owner: { course: 'bass', inst: 'bass' }, courseOfFamily: 'bass', itemCourse: 'bass', instrumentOf: 'bass', instOfFamily: 'bass', game: false, progressIn: ['bass'] },
  'v-pitch': { owner: { course: 'voice', inst: 'voice' }, courseOfFamily: 'keys', itemCourse: 'voice', instrumentOf: 'voice', instOfFamily: 'piano', game: false, progressIn: [] },
  'v-game-x': { owner: { course: 'voice', inst: 'voice' }, courseOfFamily: 'keys', itemCourse: 'voice', instrumentOf: 'voice', instOfFamily: 'piano', game: true, progressIn: [] },
  'k-game-x': { owner: { course: 'keys', inst: 'piano' }, courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: 'piano', instOfFamily: 'piano', game: true, progressIn: ['keys'] },
  'g-game-x': { owner: { course: 'guitar', inst: 'guitar' }, courseOfFamily: 'guitar', itemCourse: 'guitar', instrumentOf: 'guitar', instOfFamily: 'guitar', game: true, progressIn: ['guitar'] },
  'b-game-x': { owner: { course: 'bass', inst: 'bass' }, courseOfFamily: 'bass', itemCourse: 'bass', instrumentOf: 'bass', instOfFamily: 'bass', game: true, progressIn: ['bass'] },
  'd-first': { owner: { course: 'drums', inst: 'drums' }, courseOfFamily: 'drums', itemCourse: 'drums', instrumentOf: null, instOfFamily: 'drums', game: false, progressIn: ['drums'] },
  licks: { owner: null, courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: null, instOfFamily: 'piano', game: false, progressIn: ['keys'] },
  custom: { owner: null, courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: null, instOfFamily: 'piano', game: false, progressIn: [] },
  transcribe: { owner: null, courseOfFamily: 'keys', itemCourse: 'keys', instrumentOf: null, instOfFamily: 'piano', game: false, progressIn: ['keys'] },
};
/** Lick-book item ids: the course is read from the third id segment (badgeCtx.ts:73–75); unknown → 'keys'. */
const LICK_IDS: Record<string, { today: CourseId | null; owner: CourseId | null }> = {
  'lick:a:piano': { today: 'keys', owner: 'keys' },
  'lick:a:guitar': { today: 'guitar', owner: 'guitar' },
  'lick:a:bass': { today: 'bass', owner: 'bass' },
  'lick:a:voice': { today: 'voice', owner: 'voice' },
  'lick:a': { today: 'keys', owner: null },
  'lick:a:sax': { today: 'keys', owner: null },
  'tx:a': { today: null, owner: null },
};
type Classifier = 'courseOfFamily' | 'itemCourse' | 'instOfFamily' | 'instrumentOf' | 'progressIn';
/** The wrong classifications R1 keeps byte for byte (D11) and fixes one by one afterwards, each as its own step. */
const KNOWN_GAPS: Record<string, { fn: Classifier | 'lickItem'; ids: string[] }[]> = {
  gBassAsGuitar: [{ fn: 'courseOfFamily', ids: ['g-bass'] }, { fn: 'itemCourse', ids: ['g-bass'] }, { fn: 'instOfFamily', ids: ['g-bass'] }, { fn: 'progressIn', ids: ['g-bass'] }],
  voiceAsKeysInSnapshot: [{ fn: 'courseOfFamily', ids: ['v-pitch', 'v-game-x'] }],
  voiceAsPianoInHub: [{ fn: 'instOfFamily', ids: ['v-pitch', 'v-game-x'] }],
  unownedAsKeys: [{ fn: 'courseOfFamily', ids: ['licks', 'custom', 'transcribe'] }, { fn: 'itemCourse', ids: ['licks', 'custom', 'transcribe'] }, { fn: 'instOfFamily', ids: ['licks', 'custom', 'transcribe'] }, { fn: 'progressIn', ids: ['licks', 'transcribe'] }],
  lickItemByIdSegment: [{ fn: 'lickItem', ids: ['lick:a', 'lick:a:sax'] }],
};
const intended = (o: Owner, fn: Classifier): unknown => {
  if (fn === 'courseOfFamily' || fn === 'itemCourse') return o?.course ?? null;
  if (fn === 'instrumentOf') return o && o.inst !== 'drums' ? o.inst : null;
  if (fn === 'instOfFamily') return o && o.inst !== 'voice' ? o.inst : null;
  return o && o.course !== 'voice' ? [o.course] : []; // voice counts its vocal levels as progress, not families
};
const todayEdge = (f: string): Omit<EdgeRow, 'owner'> => ({
  courseOfFamily: courseOfFamily(f),
  itemCourse: itemCourse(`${f}:x:0`, f),
  instrumentOf: instrumentOf(f as FamilyId),
  instOfFamily: instOfFamily(f),
  game: isGameKeyFamily(f),
  progressIn: COURSE_IDS.filter((c) => courseHasProgress(c, { history: [], drillFamilies: [f] } as never)),
});

// ───────────────────────────── monotone ratchets: counts per file may fall, never rise (SPEC-COURSE-REGISTRY §2.7) ─────────────────────────────
// Ceilings live in tests/fixtures/courseWiringCeilings.json. WIRING_CEILINGS_WRITE=1 lowers them to today's counts and
// refuses to raise any (or to add a file). Every R1 step lowers them in the same commit.
const CEILINGS_FILE = join(__dirname, 'fixtures', 'courseWiringCeilings.json');
const NOT_AUDIO = (rel: string) => !/^audio\//.test(rel);
const RATCHETS: Record<string, { re: RegExp; files?: (rel: string) => boolean }> = {
  /** startsWith('<1–3 letters>-'): every family / kind prefix check, course or not. */
  shortPrefix: { re: /startsWith\(['"`][a-z]{1,3}-/g },
  /** /^(g|b|d|v)-/.test, /^[kgbv]-game-/ and the like. */
  regexPrefix: { re: /\/\^\(?[a-z|]{1,12}\)?-\/\.test|\/\^\[[a-z]+\]-/g },
  /** ?? '<course | instrument>': a silent default to a course or an instrument. */
  nullishDefault: { re: /\?\? '(piano|keys|ear|guitar|bass|drums|voice)'/g },
  /** Partial<Record<course or instrument type, …>>: tsc does not find a missing course. */
  partialRecord: { re: /Partial<Record<(CourseId|Instrument|KeyInstrument|LickInstrument|PlaybackInst|RepCourse|TestCourse|PieceInstrumentId)\b/g },
  /** `as Record<…>` / `as Partial<Record<…>>` casts that hide a missing key. */
  asRecord: { re: /as (Partial<)?Record<(CourseId|Instrument|KeyInstrument|LickInstrument|PlaybackInst|RepCourse|TestCourse)\b/g },
  /** course === '<id>' comparisons. */
  courseCompare: { re: /\b(activeCourse|course|courseId|cid|c|co)(\.id)? (===|!==) '(ear|voice|keys|guitar|bass|drums)'/g },
  /** instrument === '<id>' comparisons (src/audio/ excluded: sound-bank names). */
  instCompare: { re: /\b(inst|instrument|i|ins)(\.id)? (===|!==) '(piano|keys|guitar|bass|drums|voice|upright|organ)'/g, files: NOT_AUDIO },
  /** case '<course | instrument>': labels. */
  caseLabel: { re: /case '(ear|voice|keys|guitar|bass|drums|piano)':/g, files: NOT_AUDIO },
};
const ratchetCounts = (): Record<string, Record<string, number>> => {
  const out: Record<string, Record<string, number>> = {};
  const texts = srcFiles().map((f) => [relative(SRC, f).replace(/\\/g, '/'), readFileSync(f, 'utf8')] as const);
  for (const [name, r] of Object.entries(RATCHETS)) {
    const by: Record<string, number> = {};
    for (const [rel, t] of texts) {
      if (r.files && !r.files(rel)) continue;
      const n = (t.match(r.re) ?? []).length;
      if (n) by[rel] = n;
    }
    out[name] = sorted(by);
  }
  return out;
};
const total = (o: Record<string, number>) => Object.values(o).reduce((a, n) => a + n, 0);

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
  { file: 'engine/analysis/groove.ts', fn: 'feedsGroove', n: 1, status: 'runtime' },
  { file: 'engine/analysis/keyMastery.ts', fn: 'NO_KEYS', n: 1, status: 'runtime', why: 'through instrumentOf' },
  { file: 'engine/analysis/keyMastery.ts', fn: 'instrumentOf', n: 3, status: 'runtime' },
  { file: 'engine/badgeCatalog.ts', fn: 'examLevels', n: 1, status: 'needs-R1', why: 'module-private, builds the bass exam badges once' },
  { file: 'engine/badgeCtx.ts', fn: 'itemCourse', n: 4, status: 'runtime' },
  { file: 'engine/badgeCtx.ts', fn: 'parseItem', n: 1, status: 'runtime' },
  { file: 'engine/channelPlan.ts', fn: 'fadeable', n: 1, status: 'runtime' },
  { file: 'engine/courseStart.ts', fn: 'DRILL_PREFIX', n: 3, status: 'runtime', why: 'through courseHasProgress' },
  { file: 'engine/drills/bandTimeline.ts', fn: 'unisonLine', n: 1, status: 'runtime' },
  { file: 'engine/drills/custom.ts', fn: 'customFromDrill', n: 3, status: 'runtime' },
  { file: 'engine/drills/drums.ts', fn: 'isDrumFamily', n: 1, status: 'runtime' },
  { file: 'engine/drills/drums.ts', fn: 'placeDrums', n: 1, status: 'runtime' },
  { file: 'engine/drills/events.ts', fn: 'isGuitarDrill', n: 2, status: 'runtime' },
  { file: 'engine/drills/events.ts', fn: 'isBassTechDrill', n: 1, status: 'runtime' },
  { file: 'engine/drills/events.ts', fn: 'isDrumDrill', n: 1, status: 'runtime' },
  { file: 'engine/drills/events.ts', fn: 'secondTag', n: 1, status: 'runtime', why: 'through drillEvents (the d- catch-all)' },
  { file: 'engine/drills/generate.ts', fn: 'generateRaw', n: 3, status: 'runtime', why: 'through generate' },
  { file: 'engine/drills/guitar.ts', fn: 'isBassFamily', n: 1, status: 'needs-R1', why: 'module-private helper of the guitar generator' },
  { file: 'engine/drills/guitar.ts', fn: 'guitarItemId', n: 1, status: 'needs-R1', why: 'item-id format detail (tuning segment); no course answer to declare' },
  { file: 'engine/drills/guitar.ts', fn: 'generateGuitar', n: 1, status: 'runtime', why: 'through generate (bass dispatch)' },
  { file: 'engine/drills/guitarAnalyze.ts', fn: 'isBassDrill', n: 1, status: 'runtime' },
  { file: 'engine/drills/guitarMeter.ts', fn: 'generateGuitarMeter', n: 1, status: 'needs-R1', why: 'inside one family generator' },
  { file: 'engine/drills/notMeasured.ts', fn: 'isBass', n: 1, status: 'runtime', why: 'through notMeasuredLine' },
  { file: 'engine/drills/offerLevel.ts', fn: 'instOfFamily', n: 3, status: 'runtime' },
  { file: 'engine/drills/plan.ts', fn: 'withBassTuning', n: 1, status: 'runtime' },
  { file: 'engine/drills/roadmap.ts', fn: 'keyOf', n: 1, status: 'needs-R1', why: 'module-private' },
  { file: 'engine/drills/standardRef.ts', fn: 'resolve', n: 1, status: 'not-course', why: 'content branch (bass standards by kind), not a course classifier' },
  { file: 'engine/drills/switchLines.ts', fn: 'instOf', n: 2, status: 'needs-R1', why: 'module-private, falls back to piano' },
  { file: 'engine/drills/tierBounds.ts', fn: 'drillInst', n: 2, status: 'runtime' },
  { file: 'engine/drills/touch.ts', fn: 'pianoTouch', n: 2, status: 'runtime' },
  { file: 'engine/fingering/drums.ts', fn: 'isMixedSticking', n: 1, status: 'runtime' },
  { file: 'engine/pathMastery.ts', fn: 'strengthenGate', n: 2, status: 'needs-R1', why: 'module-private, falls back to piano' },
  { file: 'engine/snapshot.ts', fn: 'courseOfFamily', n: 3, status: 'runtime' },
  { file: 'engine/verifiedContent.ts', fn: 'itemIdVerified', n: 1, status: 'needs-R1', why: 'drum level-id format; answer depends on the verified list' },
  { file: 'ui/DrillTake.tsx', fn: 'isBassDrill', n: 1, status: 'runtime' },
];
const FALLBACK_SITES: Site[] = [
  { file: 'content/openers.ts', fn: 'themeGlyph', n: 1, status: 'not-course', why: 'keyed by Ear unit theme, not by course' },
  { file: 'engine/courses.ts', fn: 'courseOf', n: 1, status: 'runtime', why: '?? COURSES[0] = Ear' },
  { file: 'engine/encore/assign.ts', fn: 'decodePhraseRef', n: 1, status: 'runtime' },
  { file: 'engine/encore/assign.ts', fn: 'submissionKey', n: 1, status: 'runtime' },
  { file: 'ui/dailyPlan.ts', fn: 'daLearner', n: 1, status: 'static', why: 'CHAIN_INSTS keys checked by source scan' },
  { file: 'ui/dailyPlan.ts', fn: 'cellAxis', n: 1, status: 'static', why: 'CHAIN_INSTS keys checked by source scan' },
  { file: 'ui/drillAreas.ts', fn: 'drillCourseOf', n: 1, status: 'runtime' },
  { file: 'ui/Path.tsx', fn: 'iconOf', n: 1, status: 'not-course', why: 'keyed by path domain, not by course' },
];

const PREFIX_RE = /startsWith\('(g|b|d|k|v|s)-'\)/g;
const FALLBACK_RE = /\]\s*\?\? '(piano|keys|ear)'|\?\? COURSES\[0\]/g;
function srcFiles(dir = SRC): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? srcFiles(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
}
const countByFile = (re: RegExp): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const f of srcFiles()) {
    const n = (readFileSync(f, 'utf8').match(re) ?? []).length;
    if (n) out[relative(SRC, f).replace(/\\/g, '/')] = n;
  }
  return out;
};
const sumByFile = (sites: Site[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const s of sites) out[s.file] = (out[s.file] ?? 0) + s.n;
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
    expect(coverage(PREFIX_SITES).total).toBe(55);
  });

  it('ratchet: the 8 table lookups with a piano / keys / Ear fallback are exactly the inventory', () => {
    expect(sorted(countByFile(FALLBACK_RE))).toEqual(sorted(sumByFile(FALLBACK_SITES)));
    expect(coverage(FALLBACK_SITES).total).toBe(8);
  });

  it('ratchet: every module-level Partial<Record<CourseId, …>> table is in the inventory', () => {
    const found: string[] = [];
    for (const f of srcFiles()) {
      const rel = relative(SRC, f).replace(/\\/g, '/');
      for (const m of readFileSync(f, 'utf8').matchAll(/^(?:export )?const ([A-Za-z_]+): (?:Readonly<)?Partial<Record<CourseId/gm)) found.push(`${rel} ${m[1]}`);
    }
    const listed = PARTIAL_TABLES.filter((t) => !['INSTR', 'CHAIN_INSTS', 'WARM_ROTATION'].includes(t.name)).map((t) => `${t.file} ${t.name}`);
    expect(found.sort()).toEqual(listed.sort());
    expect(badgeSupplyKeys().length).toBe(BADGE_SUPPLY_ABSENT.length);
  });

  it('ratchet: the unexported instrument unions are still where the inventory says (R1 removes them)', () => {
    for (const u of UNEXPORTED_UNIONS) {
      const [file, name] = u.split(' ');
      expect(read(file), u).toMatch(new RegExp(`type ${name} = '`));
    }
  });

  it('coverage: every runtime site is exercised by a probe, and the numbers are as reported', () => {
    const covered = new Set(PROBES.flatMap((p) => p.covers));
    for (const s of [...PREFIX_SITES, ...FALLBACK_SITES].filter((x) => x.status === 'runtime')) expect(covered.has(`${s.file} ${s.fn}`), `${s.file} ${s.fn}`).toBe(true);
    for (const k of covered) expect([...PREFIX_SITES, ...FALLBACK_SITES].some((s) => `${s.file} ${s.fn}` === k), k).toBe(true);
    expect(coverage(PREFIX_SITES)).toEqual({ total: 55, runtime: 44, static: 0, needsR1: 10, notCourse: 1 });
    expect(coverage(FALLBACK_SITES)).toEqual({ total: 8, runtime: 4, static: 2, needsR1: 0, notCourse: 2 });
  });

  it('edge families: every classifier answers exactly what it answers today (wrong answers included)', () => {
    for (const [f, row] of Object.entries(EDGE_FAMILIES)) {
      const { owner: _o, ...want } = row;
      expect(todayEdge(f), f).toEqual(want);
    }
    for (const [id, r] of Object.entries(LICK_IDS)) expect(itemCourse(id, 'licks'), id).toBe(r.today);
    // the game families are the prefix table of gameKeys.ts (k/g/b/v), one regex
    expect(Object.entries(EDGE_FAMILIES).filter(([, r]) => r.game).map(([f]) => f).sort()).toEqual(['b-game-x', 'g-game-x', 'k-game-x', 'v-game-x']);
  });

  it('edge families: every wrong classification is a named KNOWN_GAP, and every KNOWN_GAP is still wrong', () => {
    const wrong = new Set<string>();
    for (const [f, row] of Object.entries(EDGE_FAMILIES)) {
      for (const fn of ['courseOfFamily', 'itemCourse', 'instrumentOf', 'instOfFamily', 'progressIn'] as const) {
        if (JSON.stringify(row[fn]) !== JSON.stringify(intended(row.owner, fn))) wrong.add(`${fn} ${f}`);
      }
    }
    for (const [id, r] of Object.entries(LICK_IDS)) if (r.today !== r.owner) wrong.add(`lickItem ${id}`);
    const named = new Set(Object.values(KNOWN_GAPS).flatMap((g) => g.flatMap((x) => x.ids.map((id) => `${x.fn} ${id}`))));
    expect([...wrong].sort()).toEqual([...named].sort());
    expect(Object.keys(KNOWN_GAPS).sort()).toEqual(['gBassAsGuitar', 'lickItemByIdSegment', 'unownedAsKeys', 'voiceAsKeysInSnapshot', 'voiceAsPianoInHub']);
  });

  it('monotone ratchets: no file has more course / instrument checks than its ceiling', () => {
    const now = ratchetCounts();
    if (process.env.WIRING_CEILINGS_WRITE) {
      const old = existsSync(CEILINGS_FILE) ? (JSON.parse(readFileSync(CEILINGS_FILE, 'utf8')) as Record<string, Record<string, number>>) : null;
      if (old) for (const [name, by] of Object.entries(now)) for (const [f, n] of Object.entries(by)) expect(n, `${name} ${f}: a ceiling is never raised`).toBeLessThanOrEqual(old[name]?.[f] ?? 0);
      writeFileSync(CEILINGS_FILE, `${JSON.stringify(now, null, 1)}\n`);
    }
    const ceil = JSON.parse(readFileSync(CEILINGS_FILE, 'utf8')) as Record<string, Record<string, number>>;
    expect(Object.keys(ceil).sort()).toEqual(Object.keys(RATCHETS).sort());
    const over: string[] = [];
    for (const [name, by] of Object.entries(now)) for (const [f, n] of Object.entries(by)) if (n > (ceil[name]?.[f] ?? 0)) over.push(`${name} ${f}: ${n} > ${ceil[name]?.[f] ?? 0}`);
    expect(over, 'a new course / instrument check: use the registry (SPEC-COURSE-REGISTRY), or explain it and raise the ceiling in review').toEqual([]);
    // the totals SPEC-COURSE-REGISTRY §2.7 reports (ceilings; counts may only fall)
    expect(Object.fromEntries(Object.entries(ceil).map(([k, v]) => [k, [total(v), Object.keys(v).length]]))).toEqual({
      shortPrefix: [109, 56], regexPrefix: [11, 9], nullishDefault: [200, 59], partialRecord: [53, 22], asRecord: [13, 4],
      courseCompare: [378, 72], instCompare: [341, 91], caseLabel: [21, 6],
    });
  });
});
