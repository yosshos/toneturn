// The level test's unit list for one player's setup, ONE builder: the run (Drills.tsx SectionLevelTest), the scope sheet
// and the start-choice line count the same sub-areas, so "N sub-areas, about M minutes" never differs between them
// (first-run audit S3, 2026-12-19: 22 on the sheet, 16 in the run). The steps this player's setup shows (add-ons, the
// bass track and tuning, a pad or acoustic kit, the jazz pack, by microphone only what a microphone can measure) are the
// registry's stepOk.
import { isJazzStep } from '../engine/courses';
import { micUnmeasurable } from '../engine/drills/analyze';
import { drumMicOf } from '../engine/drumKit';
import { generate } from '../engine/drills/generate';
import { families as familiesOf, shownFamilies, withBassTuning } from '../engine/drills/plan';
import type { Drill, DrillSettings } from '../engine/drills/types';
import { isFreshCall } from '../storage/freshCall';
import { localDayOf } from '../engine/localDay';
import { pathPianoLevels } from '../engine/ladderFacts';
import { courseOfInstrument } from '../engine/channelPlan';
import { jazzOpenIn } from '../engine/jazzFold';
import { hubItemInput } from '../engine/registry/owner';
import { testUnits } from '../engine/testUnits';
import { earTestUnits } from '../engine/earLevelTest';
import { isTested, TAKE_SEC, testEstimate } from '../engine/levelTest/run';
import { TRACK_IDS, tracksOf } from '../engine/trackRecord';
import type { TestUnit } from '../engine/levelTest/types';
import type { CourseId } from '../engine/courses';
import type { Settings } from '../storage/progress';
import { bassTuningOf } from '../storage/progress';
import { inputSource } from '../speech/inputSource';
import { drillSettingsOf } from './drillSettings';

type Inst = NonNullable<DrillSettings['instrument']>;
type Cat = ReturnType<typeof familiesOf>;
type LevelById = Map<string, { lv: Cat[number]['levels'][number]; fam: Cat[number] }>;

export const levelsById = (inst: string): LevelById => new Map(familiesOf(inst as Inst).flatMap((f) => f.levels.map((l) => [l.id, { lv: l, fam: f }] as const)));

/** A step's first drill in a key (the key a step's first spec names when none is given), as the test shows it. */
export function stepDrillOf(levelById: LevelById, inst: string, bassTuning: string | undefined, id: string, key?: number | null): Drill | null {
  const x = levelById.get(id);
  if (!x) return null;
  const lv = x.lv;
  const k = key ?? (Array.isArray(lv.keys) ? lv.keys[0] : 0);
  const sp0 = { ...lv.specs[0], key: Array.isArray(lv.keys) && !lv.keys.includes(k) ? lv.keys[0] : k };
  // AUDIT-BY-EAR G1: a by-ear step's call is the day's own
  const d0 = withBassTuning([generate(isFreshCall(sp0) ? { ...sp0, salt: `lt-${localDayOf()}` } : sp0)], bassTuning)[0];
  // one phone screen: a long one-hand scale shows two lines at a time
  return inst === 'piano' && d0.notes.length > 16 && !d0.paged ? { ...d0, paged: true } : d0;
}

export interface TestUnitsOpts {
  ds: DrillSettings;
  bassTuning?: string | undefined;
  kit?: Parameters<typeof drumMicOf>[0];
  noJazz: boolean;
  tracks?: readonly string[] | undefined;
  byMic: boolean;
}

export function levelTestUnitsOf(o: TestUnitsOpts): TestUnit[] {
  const ds = o.ds;
  const inst = ds.instrument ?? 'piano';
  const course = courseOfInstrument(ds.instrument);
  const levelById = levelsById(inst);
  const drumMic = inst === 'drums' ? drumMicOf(o.kit) : undefined;
  const shown = new Set(shownFamilies({ ...ds, bassTuning: o.bassTuning, drumMic }).flatMap((f) => f.levels.map((l) => l.id)));
  if (inst === 'piano') for (const id of pathPianoLevels(ds)) shown.add(id);
  const stepOk = (id: string): boolean => {
    if (!shown.has(id)) return false;
    const fam = levelById.get(id)?.fam;
    if (o.noJazz && fam && isJazzStep({ ladder: { family: fam.id, ref: id } as never })) return false;
    if (inst === 'piano' && o.byMic) {
      const d = stepDrillOf(levelById, inst, o.bassTuning, id);
      if (!d || micUnmeasurable(d).length) return false;
    }
    return true;
  };
  return testUnits(course, { tracks: (o.tracks ?? TRACK_IDS) as never, stepOk, mic: o.byMic });
}

/** The same list from the stored settings (the scope sheet and the start-choice line, which have no run in hand). The Ear and
 *  Voice courses have their own unit lists (no setup filter): the registry's. */
export function levelTestUnitsFromSettings(s: Settings, course?: CourseId): TestUnit[] {
  const ds = drillSettingsOf(s);
  const c: CourseId = course ?? courseOfInstrument(ds.instrument);
  if (c === 'ear' || c === 'voice') return testUnits(c, { tracks: tracksOf(s, c).tracks });
  return levelTestUnitsOf({
    ds: { ...ds, instrument: c === 'keys' ? 'piano' : (c as Inst) },
    bassTuning: bassTuningOf(s),
    kit: s.drumKit,
    noJazz: !!s.activeCourse && !jazzOpenIn(s, s.activeCourse),
    tracks: tracksOf(s, c).tracks,
    byMic: inputSource(hubItemInput(c === 'keys' ? 'piano' : c)).src !== 'midi',
  });
}

/**
 * How long the whole-course level test is for this player (the sub-areas it probes, the minutes, the sittings): the numbers
 * of the scope sheet's "The whole course" row, the start-choice line, the offer card and the first probe's header (one
 * unit list, one estimate: run.ts testEstimate).
 */
export function levelTestEstimateFromSettings(s: Settings, course?: CourseId): { subAreas: number; minutes: number; parts: number } {
  const c: CourseId = course ?? courseOfInstrument(drillSettingsOf(s).instrument);
  const units = c === 'ear' ? earTestUnits() : levelTestUnitsFromSettings(s, c);
  const subAreas = units.filter(isTested).length;
  return { subAreas, ...testEstimate(subAreas, c === 'voice' ? 30 : TAKE_SEC) };
}
