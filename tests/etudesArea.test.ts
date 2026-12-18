// SPEC-ETUDES v0.3 + owner rounds (2026-12-18): the Études area on the piano classical track — its parts, the `parts`
// condition inside the one tier test, the at-target-only records, never lose progress (stored Repertoire étude records count at once), the counting floor (owner round 2:
// counted once every level holds its études), no double count with Repertoire, no round, not in the level test, the
// Drills track filter; and the two light §12.5 checks (course-level replay A 8 vs B 9 areas; the lucky learner).
import { describe, expect, it } from 'vitest';
import { ETUDE_FAMILIES } from '../src/engine/library/schema';
import {
  ETUDE_CHOICE_MIN,
  ETUDE_MIN_NOTES,
  ETUDE_OPEN_TOP,
  familySub,
  etudeFloorCounts,
  etudeOpenTop,
  etudeRequiredAt,
  etudesComplete,
  etudeSubOf,
  etudeSubOfLib,
  etudesOfSub,
} from '../src/engine/etudes';
import { axisRankStageA, partsMissing, type AxisExercise, type AxisPass, type TierParts } from '../src/engine/axisRank';
import { etudeAreaInputs, etudeExercises, etudesOwnArea, libraryExercises, REPERTOIRE_KEEPS_ETUDES, type RepPieceLike } from '../src/engine/repertoireArea';
import { courseAreas } from '../src/engine/progressView';
import { isCounted, majorityLevel } from '../src/engine/progressModel';
import { roundKindOf } from '../src/engine/promotion';
import { testUnits } from '../src/engine/testUnits';
import { SUB_AREA, SUB_SCOPE } from '../src/engine/subAreas';
import { areaDef } from '../src/engine/areaMap';
import { TRACK_FILTERS, trackFilterOf } from '../src/engine/tracks';
import { libraryFor, libraryPieceId } from '../src/content/classicalLibrary';
import { learnedU, runOk } from '../src/engine/piece/repState';
import { repClean } from '../src/engine/piece/coach';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { LibraryItem } from '../src/engine/library/schema';

const DAY = (d: number, h = 10) => new Date(Date.UTC(2026, 11, 1 + d, h)).toISOString();
const run = (d: number, u: number, o: Partial<RepLog> = {}, to = 31): RepLog =>
  ({
    at: DAY(d),
    chunk: 'all',
    kind: 'chunk',
    tempo: Math.round(100 * u),
    acc: 1,
    clean: true,
    from: 0,
    to,
    u,
    ...o,
  }) as RepLog;
const planOf = (log: RepLog[], to = 31) =>
  ({
    target: 100,
    chunks: [
      {
        id: 'all',
        kind: 'chunk',
        from: 0,
        to,
        tempo: 60,
        status: 'open',
        recent: [],
        fails: 0,
        downs: 0,
        best: 0,
      },
    ],
    order: ['all'],
    cursor: 'all',
    upsInRow: 0,
    repsOnCursor: 0,
    totalUps: 0,
    loop: null,
    burst: null,
    warm: [],
    day: '2026-12-01',
    fullRuns: [],
    done: false,
    log,
  }) as unknown as PlanState;
const etude = (libId: string, log: RepLog[]): RepPieceLike => ({
  id: libraryPieceId(libId),
  libId,
  instrument: 'piano',
  plan: planOf(log),
});
// real catalogue études (32 bars, label = verified level): L0 Finger work / Chords & hands
const L0_FINGERS = 'czerny-599-01';
const L0_FIGURES = 'czerny-599-05';

describe('the parts (§2.2, §12 item 7)', () => {
  it('every étude family maps to one part; the two parts are O-classical sub-areas from L0 and L3', () => {
    for (const f of ETUDE_FAMILIES) expect(familySub(f), f).not.toBeNull();
    expect(SUB_AREA.etfingers.first).toBe(0);
    expect(SUB_AREA.etfigures.first).toBe(3);
    expect(SUB_SCOPE.etfingers).toEqual({ kind: 'O', track: 'classical' });
    expect(SUB_SCOPE.etfigures).toEqual({ kind: 'O', track: 'classical' });
    expect([etudeRequiredAt(0), etudeRequiredAt(2), etudeRequiredAt(3), etudeRequiredAt(8)]).toEqual([
      ['etfingers'],
      ['etfingers'],
      ['etfingers', 'etfigures'],
      ['etfingers', 'etfigures'],
    ]);
  });
  it('an explicit part wins over the family (schema.ts ETUDE_SUB, the one default table); a piece has none', () => {
    const base = { type: 'etude', etudeFamily: 'arpeggios' } as Pick<LibraryItem, 'type' | 'part' | 'etudeFamily'>;
    expect(etudeSubOf(base)).toBe('etfigures');
    expect(etudeSubOf({ ...base, part: 'fingers' })).toBe('etfingers');
    expect(etudeSubOf({ ...base, type: 'piece' })).toBeNull();
    expect(etudeSubOf({ type: 'etude' } as never)).toBeNull();
    expect(etudeSubOfLib(L0_FINGERS)).toBe('etfingers');
    expect(etudeSubOfLib(L0_FIGURES)).toBe('etfigures');
  });
  it('names: the area is English in every UI language (Études, like Touch and Time); the parts keep their Hebrew names', () => {
    const def = areaDef('keys', 'etudes')!;
    expect(def.name).toBe('Études');
    expect(Object.keys(def)).not.toContain('nameHe');
    expect([SUB_AREA.etfingers.name.he, SUB_AREA.etfigures.name.he]).toEqual(['עבודת אצבעות', 'אקורדים וידיים']);
  });
});

describe('the parts condition inside the one tier test (§3.2)', () => {
  const ex = (id: string, tier: number): AxisExercise => ({
    id,
    tier,
    available: true,
    keys: 0,
  });
  const pass = (id: string, tier: number): AxisPass => ({
    exerciseId: id,
    tier,
    key: null,
    at: 1,
  });
  const part: Record<string, string> = {
    a: 'etfingers',
    b: 'etfingers',
    c: 'etfigures',
  };
  for (let t = 0; t <= 3; t++) Object.assign(part, { [`f${t}`]: 'etfingers', [`g${t}`]: 'etfigures' });
  const parts: TierParts = {
    of: (id) => part[id] ?? null,
    requiredAt: etudeRequiredAt,
  };
  // the catalogue holds études at every tier (the floor); the learner's are a, b (Finger work) and c (Chords & hands)
  const exercises = [ex('a', 3), ex('b', 3), ex('c', 3), ...[0, 1, 2, 3].flatMap((t) => [ex(`f${t}`, t), ex(`g${t}`, t)])];
  const rank = (ps: AxisPass[], withParts = true) =>
    axisRankStageA({
      exercises,
      passes: ps,
      rankHW: null,
      placedTier: null,
      courseTop: 8,
      started: true,
      creditDown: true,
      ...(withParts ? { conditions: ['parts'], tierChecks: { parts } } : {}),
    }).rank;
  it('one learned étude per required part ranks the tier; credited down to the levels below', () => {
    expect(rank([pass('a', 3), pass('c', 3)])).toBe(3);
  });
  it('two études of the same part never make Level 3 (Chords & hands missing); they hold Level 2', () => {
    expect(rank([pass('a', 3), pass('b', 3)])).toBe(2);
    expect(partsMissing(parts, [pass('a', 3), pass('b', 3)], 3)).toEqual(['etfigures']);
  });
  it('below Level 3 one Finger work étude is the whole need', () => {
    expect(rank([pass('a', 3)])).toBe(2);
    expect(partsMissing(parts, [pass('a', 3)], 2)).toEqual([]);
  });
});

describe('records: whole, at target, real (§3.1, Q-F)', () => {
  it('one clean whole run at target counts at the label; a slower clean run and a half run count nothing', () => {
    const now = DAY(40);
    expect(etudeAreaInputs('keys', [etude(L0_FINGERS, [run(30, 1)])], now).passes.map((p) => [p.exerciseId, p.tier])).toEqual([
      [`rep:${libraryPieceId(L0_FINGERS)}`, 0],
    ]);
    expect(etudeAreaInputs('keys', [etude(L0_FINGERS, [run(30, 0.85)])], now).passes).toEqual([]);
    expect(etudeAreaInputs('keys', [etude(L0_FINGERS, [run(30, 1, {}, 15)])], now).passes).toEqual([]);
    // a stop breaks the run
    expect(etudeAreaInputs('keys', [etude(L0_FINGERS, [run(30, 1, { stops: 1 })])], now).passes).toEqual([]);
  });
  it('a guitar course has no Études inputs; the piano classical track is the only own-area place', () => {
    expect(etudeAreaInputs('guitar', [etude(L0_FINGERS, [run(30, 1)])], DAY(40)).passes).toEqual([]);
    expect([etudesOwnArea('piano', 'classical'), etudesOwnArea('piano', 'jazz'), etudesOwnArea('guitar', 'classical')]).toEqual([true, false, false]);
  });
  it('never lose progress: an étude learned before the area existed counts at once (no new run needed)', () => {
    const old = etude(L0_FINGERS, [run(0, 1)]);
    expect(etudeAreaInputs('keys', [old], DAY(40)).passes.length).toBe(1);
  });
});

// The owner's shape (2026-12-18): Repertoire Level 1 from pieces learned before the Études area existed, among them
// Czerny's Practical Method (Op. 599) études; Melody in F and the Köhler Op. 190 pieces are pieces in the library.
describe('never lose progress: the owner-shape learner (stored Repertoire records, Repertoire Level 1)', () => {
  const ids = { minuet: 'minuet-g-anh114', melodyInF: 'kohler-190-27', kohler: 'kohler-190-02', czernyFingers: L0_FINGERS, czernyFigures: L0_FIGURES };
  const key = (libId: string) => `rep:${libraryPieceId(libId)}`;
  const rec = (libId: string, tier: number): AxisPass => ({ exerciseId: key(libId), tier, key: 7, at: Date.parse(DAY(2)), src: 'piece', period: 'romantic' });
  const storedRep = [rec(ids.minuet, 1), rec(ids.melodyInF, 1), rec(ids.kohler, 0), rec(ids.czernyFingers, 0), rec(ids.czernyFigures, 0)];
  const axis = {
    passes: (_c: string, area: string) => (area === 'repertoire' ? storedRep : []),
    rankHW: (_c: string, area: string) => (area === 'repertoire' ? 1 : null),
    shownHW: (_c: string, area: string) => (area === 'repertoire' ? 1 : null),
    barHW: () => null,
    placedTier: () => null,
    courseHW: () => null,
  } as never;
  const learned = (libId: string) => ({ ...etude(libId, [run(1, 1)]) });
  const rows = (pieces: RepPieceLike[]) => courseAreas('keys', { items: {}, pieces, axis, track: 'classical', now: Date.parse(DAY(20)) });
  for (const [label, pieces] of [
    ['the stored records alone (no piece plan on this device)', [] as RepPieceLike[]],
    ['the stored records and the piece plans', Object.values(ids).map(learned)],
  ] as const)
    it(`${label}: Repertoire stays Level 1; the Études parts credit both learned Czerny études`, () => {
      const r = rows([...pieces]);
      const repRow = r.find((a) => a.area === 'repertoire')!;
      const et = r.find((a) => a.area === 'etudes')!;
      expect(repRow.level).toBe(1);
      expect(et.passed).toBe(2);
      expect(et.subs).toEqual({ etfingers: 0, etfigures: 0 });
      // the pieces stay Repertoire's, the études are Études' (no record counts in two areas)
      expect(et.persist?.passes.map((p) => p.exerciseId).sort() ?? []).toEqual(pieces.length ? [key(ids.czernyFingers), key(ids.czernyFigures)].sort() : []);
    });
});

describe('no double count (§4.1): Repertoire skips études on piano classical only', () => {
  // owner question pending (REPERTOIRE_KEEPS_ETUDES): the skip tests run only when Repertoire leaves études to Études
  it.skipIf(REPERTOIRE_KEEPS_ETUDES)('libraryExercises keys the cache by track', () => {
    const cl = libraryExercises('piano', 'classical').map((e) => e.id);
    const jz = libraryExercises('piano', 'jazz').map((e) => e.id);
    const id = `rep:${libraryPieceId(L0_FINGERS)}`;
    expect(cl).not.toContain(id);
    expect(jz).toContain(id);
    expect(etudeExercises().map((e) => e.id)).toContain(id);
  });
  it.skipIf(REPERTOIRE_KEEPS_ETUDES)('a learned étude feeds Études on classical and never Repertoire there; on jazz Études is out of track', () => {
    const pieces = [etude(L0_FINGERS, [run(3, 1)])];
    const rows = (track: 'classical' | 'jazz') =>
      courseAreas('keys', {
        items: {},
        pieces,
        track,
        now: Date.parse(DAY(5)),
      });
    const cl = rows('classical');
    expect(cl.find((a) => a.area === 'repertoire')!.passed).toBe(0);
    expect(cl.find((a) => a.area === 'etudes')!.passed).toBe(1);
    const jz = rows('jazz');
    // (on the jazz track a classical piece counts nowhere in Repertoire: SPEC-TRACKS T2, V by period — unchanged)
    expect(jz.find((a) => a.area === 'repertoire')!.passed).toBe(0);
    expect(jz.find((a) => a.area === 'etudes')!.outOfTrack).toBe(true);
  });
});

describe('counting (owner round 2, Q-D rejected): the area counts once every level 0–8 holds its études', () => {
  it('the floor: ≥ 3 études per required part per level; the open top never falls below the frozen 3', () => {
    const counts = etudeFloorCounts();
    expect(counts).toHaveLength(9);
    const top = ETUDE_OPEN_TOP();
    expect(top).toBe(etudeOpenTop());
    expect(top).toBeGreaterThanOrEqual(3);
    for (let L = 0; L <= top; L++) for (const s of etudeRequiredAt(L)) expect(counts[L][s], `L${L} ${s}`).toBeGreaterThanOrEqual(ETUDE_CHOICE_MIN);
    expect(etudesComplete()).toBe(top >= 8);
  });
  it('a synthetic full catalogue opens every level; one level short holds the top below it', () => {
    const fake = (level: number, fam: string, n: number) =>
      Array.from(
        { length: n },
        (_, i) =>
          ({
            id: `f-${level}-${fam}-${i}`,
            type: 'etude',
            instrument: 'piano',
            level,
            etudeFamily: fam,
            period: 'romantic',
          }) as unknown as LibraryItem,
      );
    const full = Array.from({ length: 9 }, (_, L) => [...fake(L, 'fingers', 3), ...fake(L, 'arpeggios', 3)]).flat();
    expect(etudeOpenTop(full)).toBe(8);
    expect(etudeOpenTop(full.filter((x) => !(x.level === 5 && x.etudeFamily === 'arpeggios')))).toBe(4);
  });
  it('the row: opens-later and not counted until complete; out of track on jazz; isCounted follows the floor', () => {
    const row = courseAreas('keys', {
      items: {},
      pieces: [],
      track: 'classical',
      now: Date.parse(DAY(5)),
    }).find((a) => a.area === 'etudes')!;
    expect(row.status === 'opens-later').toBe(!etudesComplete());
    if (!etudesComplete()) expect(row.counted).toBe(false);
    expect(row.etudes?.openTop).toBe(ETUDE_OPEN_TOP());
    expect(isCounted({ area: 'etudes', status: row.status, course: 'keys' })).toBe(etudesComplete());
    expect(
      isCounted({
        area: 'etudes',
        status: 'started',
        course: 'keys',
        outOfTrack: true,
      }),
    ).toBe(false);
  });
});

describe('no round, not tested, its daily share', () => {
  it('roundKindOf is null; the level test leaves it unplaced', () => {
    expect(roundKindOf('keys', 'etudes')).toBeNull();
    const us = testUnits('keys').filter((u) => u.area === 'etudes');
    for (const u of us) expect(u.repertoire, u.key).toBe(true);
  });
  it('DA: classical Études 10, Repertoire 18; jazz none', () => {
    expect(areaDef('keys', 'etudes')!.da).toMatchObject({
      share: { jazz: 0, classical: 10 },
      host: 'repertoire',
      floor: 4,
    });
    expect(areaDef('keys', 'repertoire')!.da.share).toMatchObject({
      jazz: 0,
      classical: 18,
    });
  });
});

describe('Drills track filter (§8.2): one function over the step tags', () => {
  it('All keeps all; Classical = classical + shared; Jazz = jazz + shared; Shared = shared only', () => {
    expect(TRACK_FILTERS).toEqual(['all', 'classical', 'jazz', 'shared']);
    const ids = ['hanon-1', 'scales-1', 'k-comp-1', 'k-vocab-1'];
    const take = (f: (typeof TRACK_FILTERS)[number]) => ids.filter((id) => trackFilterOf(id, f));
    expect(take('all')).toEqual(ids);
    for (const id of take('shared')) {
      expect(take('classical')).toContain(id);
      expect(take('jazz')).toContain(id);
    }
    for (const id of take('classical')) if (take('jazz').includes(id)) expect(take('shared')).toContain(id);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// §12.5 the two light checks

/** Seeded PRNG (mulberry32): the same draws on every run, UTC and local. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('§12.5 lucky-learner check: the real verdict (repClean), runOk and learnedU over synthetic whole takes', () => {
  // the shortest counting étude (ETUDE_MIN_NOTES), and the L3 median and longest by bars × 8 notes a bar (PIECE_FACTS
  // keeps no note counts): Level 3 études hold 24–70 bars, median ≈ 45
  const NOTES = [ETUDE_MIN_NOTES, 45 * 8, 70 * 8];
  const share = (p: number, learners = 120): number => {
    const r = rng(Math.round(p * 1000));
    let got = 0;
    for (let l = 0; l < learners; l++) {
      let any = false;
      for (const n of NOTES) {
        const runs: { day: string; at: string; u: number; cold: boolean }[] = [];
        for (let k = 0; k < 30 && !any; k++) {
          let right = 0;
          let stopped = false;
          for (let i = 0; i < n; i++) {
            if (r() < p) right++;
            else if (r() < 0.3) {
              stopped = true;
              break;
            }
          }
          const e = {
            clean: repClean({ acc: right / n, timingOk: true, stopped }),
            stops: stopped ? 1 : 0,
            restarts: 0,
          };
          if (runOk(e))
            runs.push({
              day: DAY(k).slice(0, 10),
              at: DAY(k),
              u: 1,
              cold: true,
            });
        }
        if (learnedU(runs)) any = true;
      }
      if (any) got++;
    }
    return got / learners;
  };
  it('p = 0.3 and 0.5 ≈ 0; p = 0.7 ≤ 0.05; p = 0.95 ≥ 0.4', () => {
    const s = [0.3, 0.5, 0.7, 0.95].map((p) => share(p));
    if (process.env.ETUDE_REPORT) console.info('lucky-learner shares', s);
    expect(s[0]).toBe(0);
    expect(s[1]).toBe(0);
    expect(s[2]).toBeLessThanOrEqual(0.05);
    expect(s[3]).toBeGreaterThanOrEqual(0.4);
  });
});

describe('§12.5 course-level replay: A (8 counted areas) vs B (9, Études counted) on a fixture learner', () => {
  // A deterministic fixture: 8 counted classical areas rising at their own pace over 120 sessions, and the learner's
  // études learned along the way (the real `parts` tier test turns them into the Études level). B is never below A
  // (majorityNeed(9) = 5 = majorityNeed(8)) — the gate on every fixture. Sessions per level, per area: (even) eight areas
  // close together — the lift gate (≤ 1 level) holds; (split) four fast, four slow, Études the 5th area — report only: the
  // spec's lift gate is for the real calibration logs, and an over-gate lift goes to the owner (§12.5 "report and stop").
  const PACES: Record<string, number[]> = {
    even: [9, 10, 11, 12, 13, 14, 16, 18],
    split: [8, 8, 8, 8, 30, 30, 30, 30],
  };
  const exs = etudeExercises();
  const byPart = (sub: 'etfingers' | 'etfigures', tier: number) => exs.find((e) => e.sub === sub && e.tier === tier);
  const parts: TierParts = {
    of: (id) => exs.find((e) => e.id === id)?.sub ?? null,
    requiredAt: etudeRequiredAt,
  };
  const etudesAt = (s: number): number | null => {
    // one étude per part every 15 sessions, at the next open tier
    const passes: AxisPass[] = [];
    for (let k = 0; k * 15 <= s; k++) {
      const t = Math.min(ETUDE_OPEN_TOP(), k);
      for (const sub of etudeRequiredAt(t)) {
        const e = byPart(sub, t) ?? exs.filter((x) => x.sub === sub && x.tier <= t).sort((a, b) => b.tier - a.tier)[0];
        if (e) passes.push({ exerciseId: e.id, tier: e.tier, key: null, at: k });
      }
    }
    return axisRankStageA({
      exercises: exs,
      passes,
      rankHW: null,
      placedTier: null,
      courseTop: 8,
      started: true,
      conditions: ['parts'],
      tierChecks: { parts },
      creditDown: true,
    }).rank;
  };
  for (const [name, PACE] of Object.entries(PACES))
    it(`${name}: B is never below A${name === 'even' ? '; B is at most one level above A' : ' (lift reported)'}`, () => {
      const areaAt = (s: number) => PACE.map((k) => Math.min(8, Math.floor(s / k)));
      let hwA: number | null = null;
      let hwB: number | null = null;
      let lift = 0;
      const firstA = new Map<number, number>();
      const firstB = new Map<number, number>();
      for (let s = 0; s <= 120; s++) {
        const a = majorityLevel(areaAt(s));
        const b = majorityLevel([...areaAt(s), etudesAt(s)]);
        hwA = Math.max(hwA ?? -1, a ?? -1);
        hwB = Math.max(hwB ?? -1, b ?? -1);
        expect(hwB, `session ${s}`).toBeGreaterThanOrEqual(hwA);
        lift = Math.max(lift, hwB - hwA);
        if (!firstA.has(hwA)) firstA.set(hwA, s);
        if (!firstB.has(hwB)) firstB.set(hwB, s);
      }
      if (process.env.ETUDE_REPORT) console.info(name, 'max lift', lift, 'first session per level A', [...firstA], 'B', [...firstB]);
      if (name === 'even') expect(lift).toBeLessThanOrEqual(1);
    });
});

describe('the étude lists (§5.5): one list per part, the catalogue as listed', () => {
  it('every listed étude is in exactly one part', () => {
    const all = libraryFor('piano').filter((x) => etudeSubOf(x));
    const a = etudesOfSub('etfingers').map((x) => x.id);
    const b = etudesOfSub('etfigures').map((x) => x.id);
    expect(a.length + b.length).toBe(all.length);
    expect(a.filter((x) => b.includes(x))).toEqual([]);
  });
});
