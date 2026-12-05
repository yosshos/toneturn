// SPEC-COURSE-REGISTRY §8.2 (CR-GOLD-2): the registry golden. Readable JSON, one file per part, one row per input, so a red
// golden shows exactly what moved. Recorded at step 0, BEFORE any registry change (parent of the first R1 commit), and
// compared byte for byte after every step 1–9 and 12 (a diff there is a bug; only steps 10, 11 and 13 may change a part,
// with the changed rows shown to the owner).
//
// This file imports ONLY module paths that exist at step 0 (R1 keeps them as re-exports until step 12), so the same file
// runs on the parent tree and on the step tree (the A/B of §8.2):
//   REG_GOLDEN_OUT=<dir> npx vitest run tests/registryGolden.test.ts   → writes every part to <dir> (no comparison)
//   REG_GOLDEN_WRITE=<part|all> npx vitest run tests/registryGolden.test.ts → rewrites the readable baseline (docs only)
//
// The parts (§8.2):
//   1 classifiers: every catalogue family + the R3 edge ids + lick / phrase ids, through every classifier of §2.2 / §2.2.1;
//     the key games × 4 prefixes; the regex-list probes of §2.2.2 per course (+ a fake 'sax'); courseOfInstrument;
//     drillEvents(...)[0].tags of the first item of each family's first level.
//   2 path: buildPath(courseInput(...)) per course × examPrep × jazzFocus (fresh learner, and one that plays everything);
//     coursesFromProfile per goal × plays.
//   3 speed: benchNps / speedNps per tier × instrument, tierBounds, courseTopTier.
//   4 level test: instrumentOfCourse, strandsFor (upright on / off), familiesOfStrand.
//   5 tables: the per-course tables of courses.ts, DA_COURSES; stylesFor and normFocus per style × course.
//   6 boundaries: decodePhraseRef / submissionKey per wire character, normCourse per stored string.
//   7 pure UI: courseRows, COURSE_GAMES, COURSE_GAME_CAT, drillCourseOf.
//   9 daily plans missing from daGolden: voice, drums, and bass per bassTuning (+ the legacy `tuning: 'upright'` key).
// Part 8 (badges and areas per course) is not recorded yet (deferred; see the R1 build report).
import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { COURSE_AREAS, COURSE_IDS, COURSE_PLACEMENT_SKILLS, courseInput, coursesFromProfile, courseOf, normCourse, type CourseId } from '../src/engine/courses';
import { buildPath, type Goal, type PathInput } from '../src/engine/path';
import { instrumentOfCourse } from '../src/engine/testPlacement';
import { familiesOfStrand } from '../src/engine/testPlacement';
import { strandsFor } from '../src/engine/drills/levelTest';
import { DA_COURSES } from '../src/engine/dailyAllocation';
import { courseTopTier } from '../src/engine/drills/tiers';
import { benchNps, speedNps } from '../src/engine/drills/stages';
import { tierBounds } from '../src/engine/drills/tierBounds';
import { instrumentOf, phraseInstrument } from '../src/engine/analysis/keyMastery';
import { itemCourse } from '../src/engine/badgeCtx';
import { courseOfInstrument } from '../src/engine/channelPlan';
import { drillEvents } from '../src/engine/drills/events';
import { instOfFamily } from '../src/engine/drills/offerLevel';
import { families, levelDrills } from '../src/engine/drills/plan';
import { courseHasProgress } from '../src/engine/courseStart';
import { courseOfFamily } from '../src/engine/snapshot';
import { decodePhraseRef, encodePhraseRef, submissionKey, type PhraseAssignment } from '../src/engine/encore/assign';
import { drillCourseOf } from '../src/ui/drillAreas';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { gameKeyFamily, gameKeyTitle, isGameKeyFamily, KEY_GAMES } from '../src/engine/gameKeys';
import { itemIdVerified } from '../src/engine/verifiedContent';
import { evenCvWrites, type Settings } from '../src/storage/progress';
import { parseRepLesson } from '../src/engine/repertoire';
import { parsePieceKey } from '../src/engine/repLibrary';
import { itemOfAssign } from '../src/engine/itemAssign';
import { normFocus, parseFocusRef } from '../src/engine/styleFocus';
import { testOf, testSessionId } from '../src/engine/sessionIds';
import { STYLE_IDS, stylesFor } from '../src/engine/styles';
import { COURSE_GAMES, courseRows } from '../src/ui/courseRows';
import { COURSE_GAME_CAT } from '../src/ui/Arcade';
import { daPlan } from '../src/ui/dailyPlan';
import type { Drill, TakeMetrics } from '../src/engine/drills/types';
import type { PathView } from '../src/engine/path';

const DIR = new URL('./fixtures/registryGolden/', import.meta.url);
type Rows = Record<string, unknown>;
const safe = <T,>(f: () => T): T | string => {
  try {
    return f();
  } catch (e) {
    return `throws: ${(e as Error).message.slice(0, 80)}`;
  }
};

// ───────────────────────────── part 1: classifiers ─────────────────────────────
const EDGE_IDS = ['g-bass', 'scales', 'b-up-arco', 'v-pitch', 'k-game-rootsear', 'k-game-call5432', 'g-game-rootsear', 'b-game-rootsear', 'v-game-rootsear', 'v-game-call5432', 'd-first', 'licks', 'custom', 'transcribe', 's-long', 'sax-x'];
const LICK_IDS = ['lick:a:piano', 'lick:a:guitar', 'lick:a:bass', 'lick:a:voice', 'lick:a', 'lick:a:sax', 'tx:a'];
const PHRASE_IDS = ['lick:enc-x:piano:0', 'lick:enc-x:guitar:0', 'lick:enc-x:bass:0', 'lick:enc-x:voice:0', 'lick:enc-x:sax:0'];
const EVEN_M = { verdict: 'clean', hands: 'RL', cv: 0.05, bpm: 100 };
const M = { verdict: 'clean', accuracy: 1 } as unknown as TakeMetrics;
const itemIdOf = (f: string) => (f === 'licks' ? 'lick:a:piano:0' : `${f}:x:0`);
const allFamilies = (): string[] => {
  const ids = new Set<string>();
  for (const i of ['piano', 'guitar', 'bass', 'drums'] as const) for (const f of families(i)) ids.add(f.id);
  for (const f of VOICE_FAMILIES) ids.add(f.id);
  for (const e of EDGE_IDS) ids.add(e);
  return [...ids].sort();
};
const PROBE_COURSES = [...COURSE_IDS, 'jazz', 'exam', 'sax'];
function part1(): Rows {
  const fams: Rows = {};
  for (const f of allFamilies())
    fams[f] = {
      courseOfFamily: safe(() => courseOfFamily(f)),
      itemCourse: safe(() => itemCourse(itemIdOf(f), f)),
      instrumentOf: safe(() => instrumentOf(f as never)),
      instOfFamily: safe(() => instOfFamily(f)),
      isGameKeyFamily: isGameKeyFamily(f),
      drillPrefix: Object.fromEntries(COURSE_IDS.map((c) => [c, safe(() => courseHasProgress(c, { history: [], drillFamilies: [f] } as never))])),
      evenCvWrites: safe(() => evenCvWrites({ family: f, itemId: itemIdOf(f), targetBpm: 100, passLog: [] } as never, EVEN_M as never).length),
      gameKeyTitle: gameKeyTitle(f)?.en ?? null,
      itemIdVerified: safe(() => itemIdVerified(`${f}:game:0`)),
      itemIdVerifiedPlain: safe(() => itemIdVerified(itemIdOf(f))),
    };
  const games: Rows = {};
  for (const g of KEY_GAMES)
    for (const inst of ['piano', 'guitar', 'bass', 'voice'] as const) {
      const f = gameKeyFamily(g, inst);
      games[f] = { title: gameKeyTitle(f)?.en ?? null, verified: itemIdVerified(`${f}:game:0`), isGame: isGameKeyFamily(f) };
    }
  const lick: Rows = {};
  for (const id of LICK_IDS) lick[id] = safe(() => itemCourse(`${id}:0`, id.startsWith('lick:') ? 'licks' : 'transcribe'));
  const phrase: Rows = {};
  for (const id of PHRASE_IDS) phrase[id] = phraseInstrument(id);
  const probes: Rows = {};
  for (const c of PROBE_COURSES)
    probes[c] = {
      parseRepLesson: parseRepLesson(`rep-${c}-x`)?.course ?? null,
      parsePieceKey: safe(() => {
        const r = parsePieceKey(`rep:${c}:x`);
        return r && r.kind === 'rep' ? r.course : null;
      }),
      itemOfAssign: itemOfAssign({ kind: 'piece', ref: `rep:${c}:x` } as never)?.k ?? null,
      parseFocusRef: parseFocusRef(`focus:${c}:jazz`)?.course ?? null,
      testOf: safe(() => testOf(testSessionId(c as CourseId, false, 1))?.course ?? null),
    };
  const coi: Rows = {};
  for (const i of ['piano', 'guitar', 'bass', 'drums', 'voice', 'sax', 'x']) coi[i] = courseOfInstrument(i as never);
  const tags: Rows = {};
  for (const i of ['piano', 'guitar', 'bass', 'drums'] as const)
    for (const f of families(i)) {
      const d: Drill | undefined = f.levels[0] ? levelDrills(f.levels[0], 'fifths-up')[0] : undefined;
      tags[f.id] = d ? safe(() => drillEvents(d, M, '2026-12-04T00:00:00Z', 's', 0)[0]?.tags?.map((t) => `${t.sub}@${t.w}`).join(' + ') ?? null) : null;
    }
  return { families: fams, games, lick, phrase, probes, courseOfInstrument: coi, firstTags: tags };
}

// ───────────────────────────── part 2: path ─────────────────────────────
const base: PathInput = {
  track: 'hobby', goal: 'general', hidden: [], noSing: false, noMic: false, priorities: null,
  packs: [], plays: [], minutes: 10, ratings: {}, events: [], facts: {}, keep: [], reviewDue: 0, now: new Date('2026-11-10T10:00:00Z'),
};
const pathSummary = (v: PathView) => ({
  current: v.current ? (v.current as { id?: string }).id ?? null : null,
  progress: v.progress,
  units: v.units.map((u) => `${u.id}[${(u as { status?: string }).status}]: ${u.steps.map((s) => `${s.step.id}=${s.state}`).join(' ')}`),
});
function part2(): Rows {
  const out: Rows = {};
  const learners: [string, PathInput][] = [
    ['fresh', base],
    ['allplays', { ...base, plays: ['keys', 'guitar', 'bass', 'drums', 'voice'], minutes: 30 }],
  ];
  for (const [lid, b] of learners)
    for (const c of COURSE_IDS)
      for (const ep of [false, true])
        for (const jf of [false, true]) out[`path|${lid}|${c}|exam=${ep}|jazz=${jf}`] = safe(() => pathSummary(buildPath(courseInput(b, c, ep, jf))));
  const GOALS: (Goal | undefined)[] = [undefined, 'general', 'sing', 'jazz', 'read', 'guitar', 'producer', 'exam', 'maqam'];
  const PLAYS = [[], ['keys'], ['piano'], ['guitar'], ['bass'], ['drums'], ['voice'], ['keys', 'guitar', 'bass', 'drums', 'voice'], ['sax'], ['winds']];
  for (const g of GOALS) for (const p of PLAYS) out[`profile|${g ?? '-'}|${p.join('+') || '-'}`] = coursesFromProfile(g, p);
  return out;
}

// ───────────────────────────── part 3: speed ─────────────────────────────
function part3(): Rows {
  const out: Rows = {};
  for (const i of ['piano', 'guitar', 'bass'] as const) for (let t = -1; t <= 9; t++) out[`nps|${i}|${t}`] = { bench: benchNps(t, i), speed: speedNps(t, i) };
  for (const i of ['piano', 'guitar'] as const) out[`tierBounds|${i}`] = tierBounds(i);
  for (const c of [...COURSE_IDS, 'sax']) out[`topTier|${c}`] = courseTopTier(c as CourseId);
  return out;
}

// ───────────────────────────── part 4: level test ─────────────────────────────
function part4(): Rows {
  const out: Rows = {};
  for (const c of [...COURSE_IDS, 'sax']) out[`instrumentOfCourse|${c}`] = safe(() => instrumentOfCourse(c as never) ?? null);
  for (const i of ['piano', 'guitar', 'bass', 'drums'] as const)
    for (const emph of ['both', 'classical', 'jazz'] as const)
      for (const upright of [false, true])
        out[`strands|${i}|${emph}|upright=${upright}`] = safe(() => strandsFor(i, emph, { upright }).map((s) => `${s.id}: ${familiesOfStrand(s).join(',')} | ${s.rungs.map((r) => `${r.level}@${r.key}`).join(' ')}`));
  return out;
}

// ───────────────────────────── part 5: tables ─────────────────────────────
function part5(): Rows {
  const out: Rows = {};
  for (const c of COURSE_IDS) {
    const d = courseOf(c);
    out[`course|${c}`] = { def: d, areas: COURSE_AREAS[c], placement: COURSE_PLACEMENT_SKILLS[c], da: (DA_COURSES as readonly string[]).includes(c) };
    out[`styles|${c}`] = { all: stylesFor(c), main: stylesFor(c, { main: true }) };
    for (const s of STYLE_IDS) out[`normFocus|${c}|${s}`] = normFocus(c, { main: s, also: [] });
    out[`normFocus|${c}|null`] = normFocus(c, null);
  }
  for (const id of ['ear', 'voice', 'keys', 'guitar', 'bass', 'drums', 'jazz', 'exam', 'piano', 'sax', '', 'x']) out[`courseOf|${id}`] = courseOf(id).id;
  out['COURSE_IDS'] = COURSE_IDS;
  return out;
}

// ───────────────────────────── part 6: boundaries ─────────────────────────────
const phraseOn = (ch: string): string | null => {
  const a: PhraseAssignment = { v: 1, name: 'x', homeKey: 0, minor: false, meter: 4, swing: 0.5, chords: [], rh: [[0, 0, 1]], lh: [], instrument: 'piano', plan: { goalBpm: 100, keys: 'all', order: 'easiest', hands: 'R', band: false } };
  const ref = encodePhraseRef(a).replace('"i":"p"', `"i":"${ch}"`);
  return decodePhraseRef(ref)?.instrument ?? null;
};
function part6(): Rows {
  const out: Rows = {};
  for (const ch of ['p', 'g', 'b', 'v', 'x', 'd', 's']) {
    out[`decodePhraseRef|${ch}`] = phraseOn(ch);
    out[`submissionKey|${ch}`] = submissionKey({ kind: 'phrase', key: 0, bpm: 100, inst: ch });
  }
  out['submissionKey|none'] = submissionKey({ kind: 'phrase', key: 0, bpm: 100 });
  for (const id of ['ear', 'voice', 'keys', 'guitar', 'bass', 'drums', 'jazz', 'exam', 'piano', 'sax', '', 'Ear', 'x']) out[`normCourse|${id || '-'}`] = normCourse(id);
  out['normCourse|null'] = normCourse(null);
  out['normCourse|undefined'] = normCourse(undefined);
  return out;
}

// ───────────────────────────── part 7: pure UI ─────────────────────────────
function part7(): Rows {
  const out: Rows = {};
  for (const c of COURSE_IDS) {
    for (const ep of [false, true]) for (const jz of ['off', 'on', 'focus'] as const) out[`courseRows|${c}|${ep}|${jz}`] = courseRows(c, ep, jz);
    out[`COURSE_GAMES|${c}`] = COURSE_GAMES[c];
    out[`COURSE_GAME_CAT|${c}`] = COURSE_GAME_CAT[c];
  }
  for (const i of ['piano', 'guitar', 'bass', 'drums', undefined, 'voice', 'sax']) out[`drillCourseOf|${i ?? '-'}`] = drillCourseOf(i as never);
  return out;
}

// ───────────────────────────── part 9: daily plans daGolden lacks ─────────────────────────────
const DAY = '2026-11-30';
const emptyView: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const conceptView = {
  ...emptyView,
  units: [{ id: 'u-golden', status: 'current', steps: [{ step: { id: 'topic:golden-concept:1', kind: 'topic', topic: 'golden-concept', level: 1, skill: 'intervals', sub: 'x', domain: 'intervals', difficulty: 800, choices: 4 }, state: 'current' }] }],
} as unknown as PathView;
function part9(): Rows {
  const out: Rows = {};
  const settings = (c: string, extra: Record<string, unknown> = {}) => ({ courseStart: { [c]: { report: 'new' } }, drillStart: {}, styleFocus: { [c]: { main: 'jazz', also: [] } }, ...extra }) as unknown as Settings;
  const variants: [string, CourseId, string | undefined, Record<string, unknown>][] = [
    ['voice', 'voice', undefined, {}],
    ['drums', 'drums', 'drums', {}],
    ['bass|bass', 'bass', 'bass', { bassTuning: 'bass' }],
    ['bass|upright', 'bass', 'bass', { bassTuning: 'upright' }],
    ['bass|bass-fretless', 'bass', 'bass', { bassTuning: 'bass-fretless' }],
    ['bass|legacy-tuning-upright', 'bass', 'bass', { tuning: 'upright' }],
  ];
  for (const [id, c, inst, extra] of variants)
    for (const T of [10, 30, 60])
      for (const mic of [false, true]) {
        const ds = { instrument: inst, keyOrder: 'fifths-up', ...(extra.bassTuning ? { bassTuning: extra.bassTuning } : {}), ...(extra.tuning ? { tuning: extra.tuning } : {}) } as never;
        out[`${id}|T${T}|mic=${mic}`] = safe(() => daPlan({ s: settings(c, extra), ds, items: {}, course: c, day: DAY, T, reviewsDue: 0, view: conceptView, midi: !mic, input: true, cover: {}, voice: { mic } } as Parameters<typeof daPlan>[0]));
      }
  return out;
}

const PARTS: Record<string, () => Rows> = { '1-classifiers': part1, '2-path': part2, '3-speed': part3, '4-levelTest': part4, '5-tables': part5, '6-boundaries': part6, '7-ui': part7, '9-dailyPlans': part9 };
const norm = (x: unknown) => JSON.parse(JSON.stringify(x));

describe('registryGolden (SPEC-COURSE-REGISTRY §8.2, CR-GOLD-2)', () => {
  const outDir = process.env.REG_GOLDEN_OUT;
  const write = process.env.REG_GOLDEN_WRITE;
  for (const [name, fn] of Object.entries(PARTS))
    it(`part ${name} is unchanged`, () => {
      const got = norm(fn());
      if (outDir) {
        mkdirSync(outDir, { recursive: true });
        writeFileSync(join(outDir, `${name}.json`), JSON.stringify(got, null, 1) + '\n');
        return;
      }
      const file = new URL(`${name}.json`, DIR);
      if (write === 'all' || write === name || !existsSync(file)) {
        if (!write && !existsSync(file)) throw new Error(`no baseline for part ${name}: REG_GOLDEN_WRITE=${name} records it (step 0 only)`);
        mkdirSync(DIR, { recursive: true });
        writeFileSync(file, JSON.stringify(got, null, 1) + '\n');
        return;
      }
      const want = JSON.parse(readFileSync(file, 'utf8'));
      for (const k of Object.keys({ ...want, ...got })) expect(got[k], `${name} › ${k}`).toEqual(want[k]);
    }, 300_000);
});
