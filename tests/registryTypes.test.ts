// SPEC-COURSE-REGISTRY §4.4 / §10 (R1 step 1): the registry's derived unions equal today's local unions (CR-TYPE-1, CR-TYPE-2,
// the rows step 1 can derive; the rest come with their flags in step 5), every flag and value field lists exactly today's
// ids (CR-FLAGS-1, at runtime: `Equals` on a union does not see a value moving between ids), the course order is today's
// (CR-ORDER-1), and the registry imports nothing at runtime from outside its folder (CR-IMPORT-1).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { COURSE_DEFS, COURSE_IDS as REG_COURSE_IDS, INSTRUMENT_DEFS, INSTRUMENT_IDS, type CourseId as RegCourseId, type CourseWith, type Equals, type HubInst as RegHubInst, type IdsIn, type Flag, type ItemInput as RegItemInput, type PieceInstrumentId as RegPiece } from '../src/engine/registry';
import { COURSES, COURSE_IDS, type CourseId } from '../src/engine/courses';
import type { KeyInstrument } from '../src/engine/analysis/keyMastery';
import type { LadderInst } from '../src/engine/drills/keyIndex';
import type { LadderInst as TuneLadderInst } from '../src/engine/tuneLadder';
import type { TierInst } from '../src/engine/drills/tierBounds';
import type { SubInst } from '../src/engine/offer/subScan';
import type { LickInstrument } from '../src/engine/licks';
import type { HubInst } from '../src/engine/drills/offerLevel';
import type { DrillInst } from '../src/ui/drillAreas';
import type { TestCourse } from '../src/engine/testPlacement';
import type { PieceInstrumentId } from '../src/engine/piece/instrument';
import type { ItemInput } from '../src/speech/inputSource';
import type { TuneInst } from '../src/engine/tuneUp';
import type { NeckInstrument } from '../src/engine/fretboard';
import type { HeadInstrument } from '../src/engine/heads';
import type { PlaybackInst } from '../src/engine/instGames';
import type { RiffInstrument } from '../src/engine/riffEcho';
import type { ChannelCourse } from '../src/engine/snapshot';
import type { InstrumentId as PartnerInstrument } from '../src/partner/counts';
import type { DrillCourse } from '../src/ui/drillAreas';
import type { Inst as DrillCreatorInst } from '../src/ui/DrillCreator';
import type { Inst as SoloChorusInst } from '../src/ui/SoloChorus';
import { courseTopTier } from '../src/engine/drills/tiers';
import { instrumentOfCourse } from '../src/engine/testPlacement';

// CR-TYPE-1 / CR-TYPE-2 (compile time: a wrong row fails tsc -b)
export const unionChecks: [
  Equals<RegCourseId, CourseId>,
  Equals<IdsIn<'inKeyInstrument'>, KeyInstrument>,
  Equals<IdsIn<'inLadderInst'>, LadderInst>,
  Equals<IdsIn<'inLadderInst'>, TuneLadderInst>,
  Equals<IdsIn<'inLadderInst'>, TierInst>,
  Equals<IdsIn<'inLadderInst'>, SubInst>,
  Equals<IdsIn<'inLickInstrument'>, LickInstrument>,
  Equals<RegHubInst, HubInst>,
  Equals<RegHubInst, DrillInst>,
  Equals<CourseWith<'testCourse'>, TestCourse>,
  Equals<RegPiece, PieceInstrumentId>,
  Equals<RegItemInput, ItemInput>,
  // step 5: the rest of §4.4 (the three unexported unions are exported so they can be checked here)
  Equals<IdsIn<'inTuneInst'>, TuneInst>,
  Equals<IdsIn<'inHeadInstrument'>, HeadInstrument>,
  Equals<CourseWith<'playbackGames'>, PlaybackInst>,
  Equals<CourseWith<'playbackGames'>, RiffInstrument>,
  Equals<CourseWith<'channel'>, ChannelCourse>,
  Equals<IdsIn<'inPartnerInstrument'>, PartnerInstrument>,
  Equals<CourseWith<'drills'>, DrillCourse>,
  Equals<IdsIn<'inDrillCreatorInst'>, DrillCreatorInst>,
  Equals<IdsIn<'inDrillCreatorInst'>, SoloChorusInst>,
  // NeckInstrument is a tuning-table type (violin, viola, cello are no registry rows): inclusion only
  IdsIn<'inNeckInstrument'> extends NeckInstrument ? true : false,
] = [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true];

const idsWith = (k: Flag) => INSTRUMENT_IDS.filter((i) => INSTRUMENT_DEFS[i][k]);
const field = <K extends 'storedAs' | 'piece' | 'itemInput' | 'kind' | 'variantOf'>(k: K) => Object.fromEntries(INSTRUMENT_IDS.map((i) => [i, INSTRUMENT_DEFS[i][k]]));

describe('registry types and flags (SPEC-COURSE-REGISTRY step 1)', () => {
  it('CR-ORDER-1: COURSE_IDS in today\'s order, and courses.ts agrees', () => {
    expect([...REG_COURSE_IDS]).toEqual(['ear', 'voice', 'keys', 'guitar', 'bass', 'drums']);
    expect([...COURSE_IDS]).toEqual([...REG_COURSE_IDS]);
    expect(COURSES.map((c) => c.id)).toEqual([...REG_COURSE_IDS]);
    expect(Object.keys(COURSE_DEFS)).toEqual([...REG_COURSE_IDS]);
    expect(Object.keys(INSTRUMENT_DEFS)).toEqual([...INSTRUMENT_IDS]);
  });
  it('CR-FLAGS-1: every flag and value field lists exactly today\'s ids', () => {
    expect(idsWith('inLadderInst')).toEqual(['piano', 'guitar', 'bass']);
    expect(idsWith('inKeyInstrument')).toEqual(['piano', 'guitar', 'bass', 'voice']);
    expect(idsWith('inLickInstrument')).toEqual(['piano', 'guitar', 'bass', 'voice']);
    expect(idsWith('inTuneInst')).toEqual(['guitar', 'bass']);
    expect(idsWith('inNeckInstrument')).toEqual(['guitar', 'bass']);
    expect(idsWith('inHeadInstrument')).toEqual(['piano', 'guitar']);
    expect(idsWith('inDrillCreatorInst')).toEqual(['piano', 'guitar', 'bass']);
    expect(idsWith('inPartnerInstrument')).toEqual(['piano', 'guitar', 'bass', 'drums', 'voice']);
    expect(REG_COURSE_IDS.filter((c) => COURSE_DEFS[c].playbackGames)).toEqual(['keys', 'guitar', 'bass']);
    expect(REG_COURSE_IDS.filter((c) => COURSE_DEFS[c].channel)).toEqual(['keys', 'guitar', 'bass', 'drums']);
    expect(REG_COURSE_IDS.filter((c) => COURSE_DEFS[c].drills)).toEqual(['keys', 'guitar', 'bass', 'drums']);
    expect(field('storedAs')).toEqual({ piano: 'piano', organ: 'piano', guitar: 'guitar', bass: 'bass', upright: 'bass', drums: 'drums', voice: null });
    // drums.piece: 'piano' would compile; this is where it fails
    expect(field('piece')).toEqual({ piano: 'piano', organ: null, guitar: 'guitar', bass: null, upright: null, drums: null, voice: null });
    expect(field('itemInput')).toEqual({ piano: 'keys', organ: 'keys', guitar: 'guitar', bass: 'guitar', upright: 'guitar', drums: 'drums', voice: 'sung' });
    expect(field('kind')).toEqual({ piano: 'keyboard', organ: 'keyboard', guitar: 'strings-on-neck', bass: 'strings-on-neck', upright: 'strings-on-neck', drums: 'kit', voice: 'voice' });
    expect(field('variantOf')).toEqual({ piano: null, organ: 'piano', guitar: null, bass: null, upright: 'bass', drums: null, voice: null });
    expect(REG_COURSE_IDS.filter((c) => COURSE_DEFS[c].testCourse)).toEqual(['voice', 'keys', 'guitar', 'bass', 'drums']);
    expect(Object.fromEntries(REG_COURSE_IDS.map((c) => [c, COURSE_DEFS[c].familyPrefixes]))).toEqual({ ear: [], voice: ['v-'], keys: ['k-'], guitar: ['g-'], bass: ['b-'], drums: ['d-'] });
    expect(Object.fromEntries(REG_COURSE_IDS.map((c) => [c, COURSE_DEFS[c].modes.map((m) => `${m.id}:${m.instrument}:${m.fromSetting ? `${m.fromSetting.key}=${m.fromSetting.values.join('|')}` : '-'}`)]))).toEqual({
      ear: ['ear:null:-'], voice: ['voice:voice:-'], keys: ['piano:piano:-', 'organ:organ:-'], guitar: ['guitar:guitar:-'], bass: ['electric:bass:-', 'upright:upright:bassTuning=upright'], drums: ['kit:drums:-'],
    });
  });
  it('the rows hold today\'s values (topTier = courseTopTier, the main mode\'s stored instrument = instrumentOfCourse)', () => {
    for (const c of REG_COURSE_IDS) {
      expect(COURSE_DEFS[c].topTier, c).toBe(courseTopTier(c));
      const main = COURSE_DEFS[c].modes[0].instrument;
      const stored = main ? INSTRUMENT_DEFS[main].storedAs : null;
      if (COURSE_DEFS[c].testCourse) expect(stored, c).toBe(instrumentOfCourse(c as never) ?? null);
    }
  });
  it('CR-PREFIX-1: no family prefix is a prefix of another', () => {
    const ps = REG_COURSE_IDS.flatMap((c) => COURSE_DEFS[c].familyPrefixes);
    for (const a of ps) for (const b of ps) if (a !== b) expect(b.startsWith(a), `${a} / ${b}`).toBe(false);
  });
  it('CR-IMPORT-1: the registry imports only `import type { … }` (whole statement) from outside its folder', () => {
    const dir = new URL('../src/engine/registry/', import.meta.url);
    const bad: string[] = [];
    for (const f of readdirSync(dir).filter((n) => /\.tsx?$/.test(n))) {
      const text = readFileSync(new URL(f, dir), 'utf8');
      for (const m of text.matchAll(/^\s*(import|export)\b([^;]*?)\bfrom\s+['"]([^'"]+)['"]/gm)) {
        const local = m[3] === './index' || m[3] === '.' || m[3] === './';
        const typeOnly = /^\s*(import|export) type\s*\{/.test(m[0]);
        if (f === 'index.ts' && !typeOnly) bad.push(`${f}: ${m[0].trim()} (index.ts imports types only)`);
        else if (!local && !typeOnly) bad.push(`${f}: ${m[0].trim()} (outside the folder: whole-statement import type only)`);
      }
      if (/^\s*import\s+['"]/m.test(text)) bad.push(`${f}: a side-effect import`);
    }
    expect(bad).toEqual([]);
  });
});
