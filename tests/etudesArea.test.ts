// SPEC-ETUDES v0.4 + owner rounds (2026-12-18, 2026-12-19): Repertoire · Études on the piano classical track — a
// sub-area of Repertoire beside Pieces (owner 2026-12-19, no Études area), its variety rule (one étude at Levels 0–2, two of contrasting kind from Level 3) as the `parts` condition
// inside the one tier test, the next need named by the one engine it shares with Repertoire, the at-target-only records, never lose progress (stored Repertoire étude records count at once), the counting floor (owner round 2:
// counted once every level holds its études), no double count with Repertoire, no round, not in the level test, the
// Drills track filter; and the two light §12.5 checks (course-level replay A 8 vs B 9 areas; the lucky learner).
import { describe, expect, it } from 'vitest';
import {
  ANY_PART,
  ETUDE_CHOICE_MIN,
  ETUDE_MIN_NOTES,
  ETUDE_OPEN_TOP,
  etudeFloorCounts,
  etudeNeedAt,
  etudeOpenTop,
  etudePartOf,
  etudePartOfLib,
  etudesComplete,
  pianoEtudes,
  type EtudePart,
} from '../src/engine/etudes';
import { axisRankStageA, partsMissing, type AxisExercise, type AxisPass, type TierParts } from '../src/engine/axisRank';
import { etudeAreaInputs, etudeExercises, etudesOwnArea, libraryExercises, type RepPieceLike } from '../src/engine/repertoireArea';
import { courseAreas, pieceAreaNeeds, pieceNeed } from '../src/engine/progressView';
import { SUB_AREAS, subsOfArea } from '../src/engine/subAreas';
import { pieceNeedText } from '../src/ui/pieceNeed';
import { libraryIdOf, libraryItem } from '../src/content/classicalLibrary';
import { labelOf } from '../src/content/library/pieceLabels';
import { isCounted, majorityLevel } from '../src/engine/progressModel';
import { roundKindOf } from '../src/engine/promotion';
import { testUnits } from '../src/engine/testUnits';
import { SUB_AREA, SUB_SCOPE } from '../src/engine/subAreas';
import { areaDef } from '../src/engine/areaMap';
import { COURSE_CONTENT } from '../src/engine/courseContent';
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

describe('Études is a sub-area of Repertoire (owner 2026-12-19), not an area', () => {
  it('Repertoire holds Pieces, Études, Standards and From memory; Études is O-classical, from Level 0, no part rows', () => {
    expect(subsOfArea('repertoire')).toEqual(['pieces', 'etudes', 'standards', 'memory']);
    expect(SUB_AREA.etudes.area).toBe('repertoire');
    expect(SUB_AREA.etudes.first).toBe(0);
    expect(SUB_SCOPE.etudes).toEqual({ kind: 'O', track: 'classical' });
    expect(SUB_AREAS.map((x) => x.id as string)).not.toContain('etfingers');
    expect(SUB_AREAS.map((x) => x.id as string)).not.toContain('etfigures');
  });
  it('the variety rule: one étude of any kind at Levels 0–2, one of each contrasting kind from Level 3', () => {
    expect([etudeNeedAt(0), etudeNeedAt(2), etudeNeedAt(3), etudeNeedAt(8)]).toEqual([[ANY_PART], [ANY_PART], ['fingers', 'figures'], ['fingers', 'figures']]);
  });
  it("the kind is the étude's explicit library tag (no family fallback); a piece and a guitar étude have none", () => {
    const base = { type: 'etude', etudeFamily: 'arpeggios' } as Pick<LibraryItem, 'type' | 'part' | 'etudeFamily'>;
    expect(etudePartOf(base)).toBeNull();
    expect(etudePartOf({ ...base, part: 'fingers' })).toBe('fingers');
    expect(etudePartOf({ ...base, part: 'fingers', type: 'piece' })).toBeNull();
    expect(etudePartOf({ type: 'etude', part: 'figures' } as never)).toBeNull();
    expect(etudePartOfLib(L0_FINGERS)).toBe('fingers');
    expect(etudePartOfLib(L0_FIGURES)).toBe('figures');
  });
  it('no Études area anywhere: not in the area list, not a row', () => {
    expect(areaDef('keys', 'etudes')).toBeUndefined();
    expect(courseAreas('keys', { items: {}, pieces: [], track: 'classical', now: Date.parse(DAY(5)) }).map((a) => a.area)).not.toContain('etudes');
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
    a: 'fingers',
    b: 'fingers',
    c: 'figures',
  };
  for (let t = 0; t <= 3; t++) Object.assign(part, { [`f${t}`]: 'fingers', [`g${t}`]: 'figures' });
  const parts: TierParts = {
    of: (id) => part[id] ?? null,
    requiredAt: etudeNeedAt,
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
  it('two études of contrasting kind rank Level 3; credited down to the levels below', () => {
    expect(rank([pass('a', 3), pass('c', 3)])).toBe(3);
  });
  it('two études of the same kind never make Level 3 (the contrasting kind missing); they hold Level 2', () => {
    expect(rank([pass('a', 3), pass('b', 3)])).toBe(2);
    expect(partsMissing(parts, [pass('a', 3), pass('b', 3)], 3)).toEqual(['figures']);
  });
  it('below Level 3 one étude of EITHER kind is the whole need', () => {
    expect(rank([pass('a', 3)])).toBe(2);
    expect(rank([pass('c', 3)])).toBe(2);
    expect(partsMissing(parts, [pass('c', 3)], 2)).toEqual([]);
    expect(partsMissing(parts, [], 1)).toEqual([ANY_PART]);
    expect(partsMissing(parts, [], 3)).toEqual(['fingers', 'figures']);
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
    it(`${label}: Repertoire stays Level 1; Repertoire · Études credits both learned Czerny études`, () => {
      const r = rows([...pieces]);
      const repRow = r.find((a) => a.area === 'repertoire')!;
      const et = repRow.pieceSubs!.find((l) => l.sub === 'etudes')!;
      expect(repRow.level).toBe(1);
      expect(et.level).toBe(0);
      expect(et.learned).toBe(pieces.length ? 2 : 0);
      expect(repRow.subs).toMatchObject({ etudes: 0 });
      // the étude records are Études', never a piece's: Pieces holds Level 1 from its high-water and its own records
      expect(repRow.pieceSubs!.find((l) => l.sub === 'pieces')!.level).toBe(1);
      // the session write stores the étude records under Repertoire (Pieces skips them on this track)
      const stored = repRow.persist?.passes.map((p) => p.exerciseId) ?? [];
      for (const id of pieces.length ? [key(ids.czernyFingers), key(ids.czernyFigures)] : []) expect(stored).toContain(id);
    });
  it('the 0.232 Études area records (stored under its own id) still count in Repertoire · Études', () => {
    const legacy = {
      passes: (_c: string, area: string) => (area === 'etudes' ? [rec(ids.czernyFingers, 0)] : []),
      rankHW: () => null,
      shownHW: () => null,
      barHW: () => null,
      placedTier: () => null,
      courseHW: () => null,
    } as never;
    const repRow = courseAreas('keys', { items: {}, pieces: [], axis: legacy, track: 'classical', now: Date.parse(DAY(20)) }).find((a) => a.area === 'repertoire')!;
    expect(repRow.pieceSubs!.find((l) => l.sub === 'etudes')!.level).toBe(0);
  });
});

describe('no double count (§4.1): Repertoire skips études on piano classical only', () => {
  // owner decision 2026-12-19: a learned étude counts only in Études, never also in Repertoire
  it('libraryExercises keys the cache by track', () => {
    const cl = libraryExercises('piano', 'classical').map((e) => e.id);
    const jz = libraryExercises('piano', 'jazz').map((e) => e.id);
    const id = `rep:${libraryPieceId(L0_FINGERS)}`;
    expect(cl).not.toContain(id);
    expect(jz).toContain(id);
    expect(etudeExercises().map((e) => e.id)).toContain(id);
  });
  it('a learned étude feeds Repertoire · Études on classical and never Pieces; on jazz there is no Études line', () => {
    const pieces = [etude(L0_FINGERS, [run(3, 1)])];
    const rows = (track: 'classical' | 'jazz') =>
      courseAreas('keys', {
        items: {},
        pieces,
        track,
        now: Date.parse(DAY(5)),
      });
    const cl = rows('classical').find((a) => a.area === 'repertoire')!;
    expect(cl.pieceSubs!.find((l) => l.sub === 'pieces')!.level).toBeNull();
    expect(cl.pieceSubs!.find((l) => l.sub === 'etudes')!.level).toBe(0);
    const jz = rows('jazz').find((a) => a.area === 'repertoire')!;
    // (on the jazz track a classical piece counts nowhere in Repertoire: SPEC-TRACKS T2, V by period — unchanged)
    expect(jz.passed).toBe(0);
    expect(jz.pieceSubs).toBeUndefined();
    expect(jz.subs?.etudes).toBeUndefined();
  });
});

describe('counting (owner round 2, Q-D rejected): Études holds the Repertoire level once every level 0–8 holds its études', () => {
  it('the floor: ≥ 3 études for each kind a level asks (any kind at Levels 0–2); the open top never falls below the frozen 3', () => {
    const counts = etudeFloorCounts();
    expect(counts).toHaveLength(9);
    const top = ETUDE_OPEN_TOP();
    expect(top).toBe(etudeOpenTop());
    expect(top).toBeGreaterThanOrEqual(3);
    for (let L = 0; L <= top; L++) for (const s of etudeNeedAt(L)) expect(s === ANY_PART ? counts[L].fingers + counts[L].figures : counts[L][s as EtudePart], `L${L} ${s}`).toBeGreaterThanOrEqual(ETUDE_CHOICE_MIN);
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
            part: fam === 'fingers' ? 'fingers' : 'figures',
            period: 'romantic',
          }) as unknown as LibraryItem,
      );
    const full = Array.from({ length: 9 }, (_, L) => [...fake(L, 'fingers', 3), ...fake(L, 'arpeggios', 3)]).flat();
    expect(etudeOpenTop(full)).toBe(8);
    expect(etudeOpenTop(full.filter((x) => !(x.level === 5 && x.etudeFamily === 'arpeggios')))).toBe(4);
  });
  it('the Études line: it holds the Repertoire level only once complete, and names the open top until then', () => {
    const row = courseAreas('keys', {
      items: {},
      pieces: [etude(L0_FINGERS, [run(3, 1)])],
      track: 'classical',
      now: Date.parse(DAY(5)),
    }).find((a) => a.area === 'repertoire')!;
    const et = row.pieceSubs!.find((l) => l.sub === 'etudes')!;
    expect(et.counts).toBe(etudesComplete());
    expect(et.openTop).toBe(ETUDE_OPEN_TOP());
    // while not complete, a learned étude alone never lifts Repertoire (Pieces has nothing yet)
    if (!etudesComplete()) expect(row.level).toBeNull();
    expect(isCounted({ area: 'repertoire', status: 'started', course: 'keys' })).toBe(true);
  });
});

describe('no round, not tested, its daily share (Repertoire\'s)', () => {
  it('roundKindOf is null; the level test leaves the sub-area unplaced (a Repertoire unit)', () => {
    expect(roundKindOf('keys', 'repertoire')).toBeNull();
    const us = testUnits('keys').filter((u) => u.sub === 'etudes');
    for (const u of us) expect([u.area, u.repertoire], u.key).toEqual(['repertoire', true]);
  });
  // the jazz column's Repertoire share is the owner's (2026-12-20: a standards block for jazz-only learners), read from the table
  it('DA: the Études 10 folds into Repertoire (classical 28); jazz reads the table; no Études share', () => {
    expect(areaDef('keys', 'repertoire')!.da).toMatchObject({ share: { jazz: COURSE_CONTENT.keys.shares.repertoire[0], classical: 28 }, host: 'repertoire', floor: 4 });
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
  const byPart = (part: EtudePart, tier: number) => exs.find((e) => e.part === part && e.tier === tier);
  const parts: TierParts = {
    of: (id) => exs.find((e) => e.id === id)?.part ?? null,
    requiredAt: etudeNeedAt,
  };
  const etudesAt = (s: number): number | null => {
    // one étude per part every 15 sessions, at the next open tier
    const passes: AxisPass[] = [];
    for (let k = 0; k * 15 <= s; k++) {
      const t = Math.min(ETUDE_OPEN_TOP(), k);
      // one étude per kind the level asks (the any-kind token takes a Finger work étude)
      for (const tok of etudeNeedAt(t)) {
        const sub: EtudePart = tok === ANY_PART ? 'fingers' : (tok as EtudePart);
        const e = byPart(sub, t) ?? exs.filter((x) => x.part === sub && x.tier <= t).sort((a, b) => b.tier - a.tier)[0];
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

describe('the étude list (§5.5): one list, the catalogue as listed', () => {
  it('every listed piano étude carries one kind (the contrast tag), and the list holds them all', () => {
    const all = libraryFor('piano').filter((x) => x.type === 'etude' && x.etudeFamily);
    expect(pianoEtudes().map((x) => x.id).sort()).toEqual(all.map((x) => x.id).sort());
    for (const x of pianoEtudes()) expect(['fingers', 'figures'], x.id).toContain(etudePartOf(x));
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Owner 2026-12-19: the transparent next need, ONE engine for every piece-fed area (repLadder shelfOf / pieceNeedOf)

describe('the next need, named (one engine with Repertoire)', () => {
  const lib = (exId: string) => libraryItem(libraryIdOf(exId.replace(/^rep:/, '')) ?? '');
  // a Level 3 Finger work étude learned whole at target (a real catalogue étude, label verified)
  const L3_FINGERS = etudeExercises().find((e) => e.part === 'fingers' && e.tier === 3 && labelOf(lib(e.id)!).verified)!;
  const l3 = (L3_FINGERS?.id ?? '').slice(8);
  const src = (pieces: RepPieceLike[], axis?: unknown) => ({ items: {}, pieces, track: 'classical' as const, now: Date.parse(DAY(20)), ...(axis ? { axis: axis as never } : {}) });
  it('one Level 3 étude learned: Level 2 stands, and Level 3 asks one more étude of the other kind, with picks of that kind', () => {
    expect(L3_FINGERS).toBeTruthy();
    const pieces = [etude(l3, [run(1, 1)])];
    const row = courseAreas('keys', src(pieces)).find((a) => a.area === 'repertoire')!.pieceSubs!.find((l) => l.sub === 'etudes')!;
    expect(row.level).toBe(2);
    expect(row.need).toMatchObject({ target: 3, kind: 'part', parts: ['figures'], picks: [] });
    // two cells toward Level 3, one filled (the Finger work étude)
    expect(row.cells.map((c) => c.mark)).toEqual(['ready', 'left']);
    const n = pieceNeed('keys', src(pieces), 'etudes')!;
    expect(n.kind).toBe('part');
    expect(n.picks.length).toBeGreaterThanOrEqual(2);
    expect(n.picks.length).toBeLessThanOrEqual(3);
    for (const id of n.picks) {
      expect(etudePartOf(lib(id)), id).toBe('figures');
      expect(etudeExercises().find((e) => e.id === id)!.tier, id).toBeGreaterThanOrEqual(3);
    }
    expect(pieceNeedText(n, 'en', 'etudes')).toBe('Toward Level 3: one more étude of chords and moving between hands');
    expect(pieceNeedText(n, 'he', 'etudes')).toBe('לקראת רמה 3: עוד אטיוד של אקורדים ומעבר בין הידיים');
  });
  it('no étude yet: the first level asks a first étude of any kind; picks are Level 0 études', () => {
    const n = pieceNeed('keys', src([]), 'etudes')!;
    expect(n).toMatchObject({ target: 0, kind: 'exercise' });
    expect(n.picks.length).toBeGreaterThanOrEqual(2);
    expect(pieceNeedText(n, 'en', 'etudes')).toBe('Toward First steps: a first étude');
  });
  // Repertoire: 3 pieces at Level 4 in 2 keys, 2 characters, all one period -> Level 3 stands, Level 4 misses a period
  const recs: AxisPass[] = [
    { exerciseId: 'rep:lib:x-a', tier: 4, key: 0, at: 1, src: 'piece', cls: 'A', period: 'baroque' },
    { exerciseId: 'rep:lib:x-b', tier: 4, key: 7, at: 2, src: 'piece', cls: 'B', period: 'baroque' },
    { exerciseId: 'rep:lib:x-c', tier: 4, key: 2, at: 3, src: 'piece', cls: 'A', period: 'baroque' },
  ];
  const axis = {
    passes: (_c: string, area: string) => (area === 'repertoire' ? recs : []),
    rankHW: () => null,
    shownHW: () => null,
    barHW: () => null,
    placedTier: () => null,
    courseHW: () => null,
  };
  it('Repertoire names WHAT is missing (a piece from another period), not a bare count; picks are of another period', () => {
    // 2026-12-21: the catalogue now holds every level (Czerny Op. 740 No. 2), so Études counts toward the Repertoire level
    // (owner round 2): with no étude learned the row's level is its lower sub-area's; the Pieces line keeps Level 3
    const row = courseAreas('keys', src([], axis)).find((a) => a.area === 'repertoire')!.pieceSubs!.find((l) => l.sub === 'pieces')!;
    expect(row.level).toBe(3);
    expect(row.need).toMatchObject({ target: 4, kind: 'period' });
    const n = pieceNeed('keys', src([], axis), 'pieces')!;
    expect(n.kind).toBe('period');
    expect(n.picks.length).toBeGreaterThanOrEqual(2);
    for (const id of n.picks) expect(lib(id)?.period, id).not.toBe('baroque');
    expect(pieceNeedText(n, 'en', 'pieces')).toBe('Toward Level 4: a piece from another period');
    expect(pieceNeedText(n, 'he', 'pieces')).toBe('לקראת רמה 4: יצירה מתקופה אחרת');
    // the library's need lines read the same row: Pieces first, Études second
    expect(pieceAreaNeeds('keys', src([], axis)).map((x) => [x.sub, x.need.kind])).toEqual([
      ['pieces', 'period'],
      ['etudes', 'exercise'],
    ]);
  });
});
