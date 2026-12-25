// Owner BLOCKER 2026-12-22: the level the level test places a learner at sets what every selector offers. One working level per
// area and sub-area (engine/workingLevel.ts: practice or placement, the higher); an UNTOUCHED step wholly below the placement
// − 2 is offered by no selector and holds nothing back; a played one keeps its place; no level or pass is written; a learner
// with no placement gets exactly what they got before (the hashes below were taken from the code BEFORE the change).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { areaWorking, isPlacedLevel, placedFloor, placedSubLevel, PLACED_REVIEW, subWorking, workingLevel } from '../src/engine/workingLevel';
import { belowPlaced, GATE_REVIEW, gateOf, subGatesFrom, subWindow } from '../src/engine/practice/subGate';
import { contentTier } from '../src/engine/contentTier';
import { STEP_SUB, SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import { edgeMet, PREREQ_EDGES } from '../src/engine/offer/graph';
import { keyLearner, ladderRungs, laterRungs, openKeyRungs, rungIdOf, rungReady } from '../src/engine/drills/keyIndex';
import { linkReady } from '../src/engine/drills/switchFamily';
import { families, specDrills } from '../src/engine/drills/plan';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { newItem } from '../src/engine/drills/ladder';
import { courseView, levelBarOf, nextLevelOf, pieceShelf, placedRepStart } from '../src/engine/progressView';
import { courseBar } from '../src/engine/practice/levelBar';
import { testPlacement } from '../src/engine/testPlacement';
import type { UnitsRun } from '../src/engine/levelTest/write';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { sourcesOf, studioSubLevel, readingTierOf } from '../src/ui/courseProgress';
import { matrixTierFrom, matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import type { ItemState } from '../src/engine/drills/types';
import { DAY, dumpOf, offersOf, placedAt, register, type Offer } from './placedLib';
import { DS, earnedAll, earnedItems, placedRows, S, storeRows } from './frontierLib';

vi.setConfig({ testTimeout: 900_000 });
const P = families('piano');
const NOW = Date.parse(`${DAY}T12:00:00Z`);
const low = (o: Record<string, Offer[]>, min: (sub: string) => number): string[] => [...new Set(Object.entries(o).flatMap(([k, xs]) => xs.filter((x) => !x.played && x.tier < min(x.sub)).map((x) => `${k}: ${x.sub} ${x.id} T${x.tier}`)))];
/** One played, unfinished take on every item of a level in a key. */
const playedIn = (levelId: string, root: number): Record<string, ItemState> => {
  const l = P.flatMap((f) => f.levels).find((x) => x.id === levelId)!;
  const out: Record<string, ItemState> = {};
  for (let k = 0; k < l.specs.length; k++) for (const d of specDrills(l, k, 'fifths-up')) if (((d.spec.key % 12) + 12) % 12 === root) out[d.itemId] = { ...newItem(d), takes: 2, last: '2026-12-21T10:00:00Z', cleanBpm: d.startBpm };
  return out;
};

describe('the working level', () => {
  it('is the higher of practice and placement; null with neither', () => {
    expect([workingLevel(null, null), workingLevel(3, null), workingLevel(null, 7), workingLevel(3, 7), workingLevel(8, 7)]).toEqual([null, 3, 7, 7, 8]);
    expect(areaWorking({ level: 2, placed: 7 })).toBe(7);
    expect(areaWorking({ level: 2 })).toBe(2);
    expect(subWorking({ level: 2, subs: { lines: 1 }, placedSubs: { lines: 6 } }, 'lines')).toBe(6);
    expect([isPlacedLevel(null, 7), isPlacedLevel(7, 7), isPlacedLevel(2, null)]).toEqual([true, false, false]);
  });
  it('the floor is the placement − 2 (the gate’s own review span); none at or under Level 2, none without a placement', () => {
    expect(GATE_REVIEW).toBe(PLACED_REVIEW);
    expect([placedFloor(null), placedFloor(0), placedFloor(2), placedFloor(3), placedFloor(8)]).toEqual([undefined, undefined, undefined, 1, 6]);
  });
  it('a sub-area the test did not reach stands one under its area; one just starting, or practised beside a named record, does not', () => {
    const p = { t: 6, subs: { scales: 7 }, just: ['hands'] };
    expect(placedSubLevel('scales', p, null)).toBe(7);
    expect(placedSubLevel('fingers', p, null)).toBe(5);
    expect(placedSubLevel('hands', p, null)).toBeNull();
    expect(placedSubLevel('fingers', p, 2)).toBeNull(); // the test left it to its practice level
    expect(placedSubLevel('fingers', { t: 6 }, 2)).toBe(5); // an older record names no sub-area
    expect(placedSubLevel('fingers', { t: null }, null)).toBeNull();
  });
  it('the test writes its just-starting sub-areas, and a later test that places one takes it off', () => {
    const unit = (sub: string, level: number | null, how: 'own' | 'just'): UnitsRun['units'][number] => ({ key: sub, sub, area: 'harmony', level, how, probed: [], families: [] });
    const run = (units: UnitsRun['units']): UnitsRun => ({ kind: 'units', areas: [{ area: 'harmony', t: 5, steps: 4 }], units, clean: [] });
    const one = testPlacement('keys', [run([unit('build', 5, 'own'), unit('connect', null, 'just')])], { byMic: false }, {}, '2026-12-20T10:00:00Z').records;
    expect(one.harmony).toMatchObject({ subs: { build: 5 }, just: ['connect'] });
    const rows = mergeAxisRows({}, axisStoreRow('keys', { placedTier: one } as never))!;
    expect(axisReaders(rows).placedJust?.('keys', 'harmony')).toEqual(['connect']);
    register({ rows });
    const g = pianoGatesOf(S, DS, {}, {}, NOW)!;
    expect(g.build).toBe(5);
    expect(g.connect).toBe(0);
    expect(g.floors?.connect).toBeUndefined();
    const two = testPlacement('keys', [run([unit('connect', 3, 'own')])], { byMic: false }, one, '2026-12-21T10:00:00Z').records;
    expect((two.harmony as { just?: string[] }).just).toBeUndefined();
  });
});

describe('a placed learner’s offers (every selector)', () => {
  it('placed 8, no items: nothing untouched below 6 anywhere, and every selector offers something', () => {
    const o = offersOf({ rows: placedAt(8) }, [0, 3, 6, 9]);
    expect(low(o, () => 6)).toEqual([]);
    for (const k of ['session', 'improv', 'byKey', 'matrix', 'daily', 'fresh', 'reading', 'standards', 'pieces', 'etudes']) expect(o[k].length, k).toBeGreaterThan(0);
  });
  it.each([3, 4, 5, 6, 7])('placed %i: nothing untouched below the placement − 2', (t) => {
    expect(low(offersOf({ rows: placedAt(t) }), () => t - 2)).toEqual([]);
  });
  it.each([3, 5, 8])('a real level test at %i: no selector goes below each sub-area’s own placement − 2', (t) => {
    const p = placedRows(t);
    const lv = new Map(p.run.units.map((u) => [u.sub, u.level]));
    const o = offersOf({ rows: p.out.axisRows as never, starts: p.out.starts as never });
    // (a sub-area the test did not place is read from its area: never above, so only the placed ones bind here)
    expect(low(o, (sub) => (typeof lv.get(sub) === 'number' ? (lv.get(sub) as number) - 2 : 0))).toEqual([]);
    expect(o.doses.length).toBeGreaterThan(0);
  });
  it('a real level test at 8: the doses hold only the steps near the placement', () => {
    const p = placedRows(8);
    const lv = new Map(p.run.units.map((u) => [u.sub, u.level]));
    const o = offersOf({ rows: p.out.axisRows as never, starts: p.out.starts as never });
    for (const x of o.doses) expect(x.tier, `${x.sub} ${x.id}`).toBeGreaterThanOrEqual((lv.get(x.sub) ?? 0) - 2);
  });
  it('placed 2: no floor, the first steps still offered', () => {
    register({ rows: placedAt(2) });
    const g = pianoGatesOf(S, DS, {}, {}, NOW)!;
    expect(g.floors).toBeUndefined();
    const plain = openKeyRungs(P, 0, 'major', 2, { instrument: 'piano', gates: { ...g, placedSubs: undefined }, items: {} });
    const now = openKeyRungs(P, 0, 'major', 2, { instrument: 'piano', gates: g, items: {} });
    expect(now.built.map((b) => b.lvl.id)).toEqual(plain.built.map((b) => b.lvl.id));
    expect(offersOf({ rows: placedAt(2) }).byKey.some((x) => x.tier === 0)).toBe(true);
  });
  it('a played T3 step keeps its place in the session, by key, the matrix and the daily plan; the same step in another key does not appear', () => {
    const id = [...ladderRungs('major', 'piano')].find((r) => contentTier(r.id) === 3 && r.min === 3 && !r.max && !r.tag && !r.keyOnly && STEP_SUB[r.id] === 'scales')!.id;
    const o = offersOf({ rows: placedAt(8), items: playedIn(id, 0) }, [0, 3]);
    for (const k of ['byKey', 'matrix', 'daily']) expect(o[k].some((x) => x.id === id && x.played), k).toBe(true);
    for (const k of ['byKey', 'matrix', 'daily']) expect(o[k].some((x) => x.id === id && !x.played), k).toBe(false);
    expect(low(o, () => 6)).toEqual([]);
  });
});

describe('an explicit musical prerequisite hidden by the floor never holds the next step back', () => {
  const explicit = PREREQ_EDGES.filter((e) => e.kind === 'explicit' && e.source !== 'needs' && e.strength !== 'soft' && e.to.startsWith('tech:') && e.from.every((f) => f.node.startsWith('tech:')));
  const idOf = (n: string) => n.replace(/^tech:/, '');
  it('met by the placement when hidden (not a "needs" edge); by evidence only while the source is still offered', () => {
    let hiddenEdges = 0;
    let openEdges = 0;
    for (const t of [5, 6, 7, 8]) {
      register({ rows: placedAt(t) });
      const items = {};
      const g = pianoGatesOf(S, DS, items, {}, NOW)!;
      const learner = keyLearner(P, 'piano', items);
      for (const e of explicit) {
        if (!e.from.some((f) => learner.available(f.node))) continue;
        const hid = e.from.some((f) => learner.available(f.node) && belowPlaced(idOf(f.node), g.floors));
        expect(edgeMet(e, learner, 0), `${e.to} at ${t}`).toBe(hid);
        if (hid) hiddenEdges++;
        else openEdges++;
      }
    }
    expect(hiddenEdges).toBeGreaterThan(5);
    expect(openEdges).toBeGreaterThan(0);
  });
  it('every step inside the window with a hidden source is offered in the key (rungReady), and none was without the placement', () => {
    register({ rows: placedAt(8) });
    const items = {};
    const g = pianoGatesOf(S, DS, items, {}, NOW)!;
    let n = 0;
    for (const e of explicit.filter((x) => x.from.some((f) => belowPlaced(idOf(f.node), g.floors)))) {
      const id = idOf(e.to);
      const t = contentTier(id);
      const sub = STEP_SUB[id] as PianoSubId | undefined;
      if (!sub || t === null || t < 6 || t > subWindow(sub, gateOf(g, sub, 8))!.hi) continue;
      for (const row of ['major', 'minor'] as const) {
        const b = openKeyRungs(P, 0, row, 8, { instrument: 'piano', gates: g, items }).built.find((x) => x.rung.id === id && !x.rung.tag);
        if (!b || !explicit.every((x) => idOf(x.to) !== id || x.from.some((f) => belowPlaced(idOf(f.node), g.floors)))) continue;
        expect(rungReady(P, 0, row, 'piano', b, items), `${id} ${row}`).not.toBeNull();
        n++;
      }
    }
    expect(n).toBeGreaterThan(0);
  });
  it('the scale links (block K, their own code gate) wait for the one-octave scales only while those are offered', () => {
    const link = { family: 'k-switch', kind: 'sw-pair', option: 0, key: 0, hands: 'R' } as const;
    expect(linkReady(link, {})).toBe(false);
    expect(linkReady(link, {}, (id) => id === 'scales-1')).toBe(true);
    register({ rows: placedAt(5) });
    const items = {};
    const g = pianoGatesOf(S, DS, items, {}, NOW)!;
    const k = openKeyRungs(P, 0, 'major', 5, { instrument: 'piano', gates: g, items }).built.filter((b) => b.rung.block === 'K');
    // (a link still waits for the link before it, an explicit edge whose source the placement does not hide)
    const ready = k.filter((b) => rungReady(P, 0, 'major', 'piano', b, items)).map((b) => b.rung.id);
    expect(ready.length).toBeGreaterThan(0);
    for (const b of k.filter((x) => !ready.includes(x.rung.id))) expect(explicit.some((e) => idOf(e.to) === b.rung.id && e.from.every((f) => !belowPlaced(idOf(f.node), g.floors))), b.rung.id).toBe(true);
  });
});

describe('each reader reads the working level', () => {
  it('matrixTierOf: measured 2 and placed 8 is 8; without a placement the measured tier stands', () => {
    register({ rows: placedAt(8) });
    expect(matrixTierFrom(2, S, DS, {})).toBe(8);
    expect(matrixTierFrom(-1, S, DS, {})).toBe(8);
    expect(matrixTierOf(S, DS, {}, {})).toBe(8);
    register({ rows: {} });
    expect(matrixTierFrom(2, S, DS, {})).toBe(2);
    expect(matrixTierFrom(1, { courseStart: { keys: { report: 'well' } } } as never, DS, {})).toBe(1); // the self-report is no placement
    expect(matrixTierFrom(2, S, DS, { scales: 9 } as never)).toBeGreaterThan(2);
  });
  it('the studio, the reading dose, the standards, pieces and études start from the placement', () => {
    expect(studioSubLevel({ level: null, placed: 6, subs: { lines: null }, placedSubs: { lines: 7 } })).toBe(7);
    expect(studioSubLevel({ level: null, placed: 6, subs: { lines: null } })).toBe(6);
    register({ rows: placedAt(7) });
    expect(readingTierOf('keys', {}, NOW)).toBe(7);
    const src = { ...sourcesOf({ drillItems: {}, vocal: undefined }), pieces: [], now: NOW };
    expect(pieceShelf('keys', { ...src, track: 'classical' }, 'pieces')!.target).toBe(8);
    // Repertoire’s own placement without sub-areas: Études start one under it
    const rep = axisReaders(mergeAxisRows({}, axisStoreRow('keys', { placedTier: { repertoire: { t: 5, src: 'teacher', at: '2026-12-21T10:00:00Z' } } } as never))!);
    expect([placedRepStart('keys', rep, 'pieces'), placedRepStart('keys', rep, 'standards'), placedRepStart('keys', rep, 'etudes')]).toEqual([5, 5, 4]);
    expect(pieceShelf('keys', { ...src, axis: rep, track: 'classical' }, 'etudes')!.target).toBe(5);
    expect(pieceShelf('keys', { ...src, axis: rep, track: 'jazz' }, 'standards')!.target).toBe(6);
    // the level test places no piece: the lower median of the areas it placed
    const areas = axisReaders(mergeAxisRows({}, axisStoreRow('keys', { placedTier: { technique: { t: 7, src: 'test', at: 'a' }, harmony: { t: 4, src: 'test', at: 'a' }, comping: { t: 6, src: 'test', at: 'a' } } } as never))!);
    expect(placedRepStart('keys', areas, 'pieces')).toBe(6);
    expect(placedRepStart('keys', axisReaders({}), 'pieces')).toBeNull();
    expect(placedRepStart('guitar', areas, 'pieces')).toBeNull();
  });
  it('levelBarOf: placed 7 leads to 8 with 7 shown as placed; the reached level and a waiting round are untouched', () => {
    const learner = { passes: [], now: NOW };
    const row = { area: 'technique', level: null, top: 8, status: 'not-started' as const, placed: 7 };
    const b = levelBarOf('keys', row, null, learner)!;
    expect(b).toMatchObject({ next: 8, placed: 7, level: null });
    const own = levelBarOf('keys', { ...row, level: 2, placed: null }, null, learner)!;
    expect(own.next).toBe(3);
    expect(own.placed).toBeUndefined();
    expect(levelBarOf('keys', { ...row, level: 7 }, null, learner)!.placed).toBeUndefined();
    expect(levelBarOf('keys', { ...row, placed: 8 }, null, learner)).toBeUndefined(); // at the top: no bar, the row says it
    expect([nextLevelOf({ level: 1, placed: 7 }, 2), nextLevelOf({ level: 7, placed: 7 }, 8), nextLevelOf({ level: 1 }, 2)]).toEqual([8, 8, 2]);
    // on the course bar a placed area is on the way, never "there"
    expect(courseBar([{ area: 'technique', level: null, levelBar: b }], 7)).toMatchObject([{ level: 7, there: false }]);
    expect(courseBar([{ area: 'technique', level: null, levelBar: b }], 5)[0].there).toBe(false);
  });
  it('the course view shows the placement and writes nothing: no level, no pass, no high-water', () => {
    register({ rows: placedAt(7) });
    const v = courseView('keys', { ...sourcesOf({ drillItems: {}, vocal: undefined }), now: NOW });
    expect(v.placed).toBe(7);
    expect(v.level.level).toBeNull();
    expect(v.levelUps).toEqual([]);
    for (const a of v.areas) {
      expect(a.level, a.area).toBeNull();
      expect(a.persist?.rankHW ?? null, a.area).toBeNull();
      expect(a.persist?.passes ?? [], a.area).toEqual([]);
      if (a.levelBar && a.area !== 'repertoire') expect(a.levelBar, a.area).toMatchObject({ next: 8, placed: 7 });
    }
  });
});

describe('a learner with no placement gets exactly what they got before', () => {
  const HW = (n: number) => storeRows(Object.fromEntries(['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv'].map((a) => [a, n])));
  const well = { ...S, courseStart: { keys: { report: 'well' } } } as never;
  // without the drill's glyphs (Drill.sig, 2026-12-22): they are how it is drawn, not what is offered
  // without the mark of a key note (Note.keyNote, SPEC-FOCUS-NOTES): how a take is judged; the eight dumps differ in nothing else
  // (owner 2026-12-23: a block's `reserve`, what it goes on to when the plan is played, is read apart: the plan itself did not move)
  // (2026-12-24: without the names of the notes, `sharps` and `spell`: the raised 7th of a minor key is written raised.
  // The two dumps with Barry Harris's scales re-taken for the same naming: three titles, G6 + F♯°7 for G♭°7, and nothing else)
  const sha = (x: string) => createHash('sha1').update(x.replace(/,"sharps":\[[^\[\]]*\]/g, '').replace(/,"spell":"[^"]*"/g, '').replace(/,"sig":\{[^{}]*\}/g, '').replace(/,"keyNote":\{(?:[^{}]|\{[^{}]*\})*\}/g, '').replace(/,"reserve":\[[^\[\]]*\]/g, '')).digest('hex');
  // the same dump: tests/placedLib.ts dumpOf. Taken at 861eb5c69 (before the placement change); re-taken 2026-12-22 for the
  // track rule: this learner is jazz only, and the one difference is that the classical cells (cadences-1 …) left the matrix
  // and the plan, and a gap opens a step of the learner's own track
  // Re-taken 2026-12-23 (owner decisions of the day; the eight dumps compared with 0.263's): no area and no sub-area level fell in any of
  // them, in either track's view. What moved: the arpeggiated triads k-sharm-7 / -8 stand in Technique's cells, the shared cadences-1 / -11
  // open Harmony at Level 0, the approach licks are offered in Improvisation, comping steps of the tune and pop families count in Comping;
  // Pedal, Subdivision and Vocabulary rise to 2 for the learner who earned all of Level 2 (a level of two exercises opens with both passed)
  // Re-taken 2026-12-25 (owner decisions of 2026-12-24; the eight dumps compared with the code before them): no level, gate, reading or
  // studio level moved in any of them. The matrix holds only the keys of the level a step works toward (nothing new entered it), the plan
  // picks its keys in the order of the key ladder (C, then G; D minor), and the Level 0 plan of both tracks holds an easy song
  // (hashed without `sharps` and `spell`; against the code before the naming, dump by dump: the same but for three titles, F♯°7 for G♭°7,
  // in the two dumps with scales to 4)
  // Re-taken 2026-12-25 eve (owner's jazz tags; the dumps compared field by field with 0.268's): no level, gate or stored record fell. In
  // the classical view Building's Level 3 keys point at k-sharm-9 (voicings-18 is jazz), Improvisation (not a classical area) shows no
  // level from the jazz scales, and k-first-10's passes rank in Harmony instead of Technique (areaMap LEVEL_HOME; stored ones stay)
  it.each([
    ['nothing played', () => dumpOf({ rows: {} }), 'bad685d743c7d3df07b541770f74880fbe1f5339'],
    ['the self-report "well"', () => dumpOf({ rows: {} }, well), 'b55604eac4a1d4fad09ead34c116f1a2073ea376'],
    ['an earned Level 2', () => dumpOf({ rows: HW(2), items: earnedAll(2) }), 'a63bfe6a269899b03a4e42c977605b2f424d8798'],
    ['scales earned to 3, nothing else', () => dumpOf({ rows: {}, items: earnedItems('scales', 3) }), '9faec6dcb0cb69641a6d74687bc06e65618a72a2'],
    ['scales to 4, comping to 2, Level 1', () => dumpOf({ rows: HW(1), items: { ...earnedItems('scales', 4), ...earnedItems('comping', 2) } }), 'a965b66a3cd54562f77f0172bad03f927fbcaf08'],
  ])('%s', (_n, dump, hash) => expect(sha(dump())).toBe(hash));
  // Owner 2026-12-22 (piano audit #6, #17): a one-track learner's matrix and plan lost the other track's drills (the five above
  // are jazz only); with both tracks nothing changed (taken at 4970bf660, before it)
  it.each([
    ['jazz + classical, nothing played', () => dumpOf({ rows: {}, tracks: ['jazz', 'classical'] }), 'aca3587aa160bc65a7630c390d45f2b1b6a1b5d8'],
    ['classical + jazz, an earned Level 2', () => dumpOf({ rows: HW(2), items: earnedAll(2), tracks: ['classical', 'jazz'] }), 'bf8b4b6060aa4777af0250865ac5db15a0dd9dc6'],
    ['classical + jazz, scales to 4, comping to 2', () => dumpOf({ rows: HW(1), items: { ...earnedItems('scales', 4), ...earnedItems('comping', 2) }, tracks: ['classical', 'jazz'] }), '782950b99395ca7c563a9c59567033588d1609f4'],
  ])('%s', (_n, dump, hash) => expect(sha(dump())).toBe(hash));
  it('no gate, floor or mark appears without a placement', () => {
    register({ rows: HW(3) });
    const items = {};
    const g = pianoGatesOf(S, DS, items, {}, NOW)!;
    expect(g.floors).toBeUndefined();
    expect(keyLearner(P, 'piano', items).hidden).toBeUndefined();
    expect(subGatesFrom({ subLevel: () => 7, areaLevel: () => 7 }).floors).toBeUndefined();
    expect(keyMatrix(P, 3, items, { day: DAY, instrument: 'piano', gates: g }).every((c) => !('below' in c))).toBe(true);
  });
});

describe('one floor, one working level (source guard)', () => {
  const src = (f: string) => readFileSync(f, 'utf8');
  it('the old rule is gone and the floor has one definition', () => {
    const ki = src('src/engine/drills/keyIndex.ts');
    expect(ki).not.toMatch(/never a gate here/);
    // the readers ask the one function; nobody compares a level with a placement − 2 of its own
    for (const f of ['src/engine/drills/keyIndex.ts', 'src/ui/dailyPlan.ts']) expect(src(f)).toMatch(/belowPlaced\(/);
    for (const f of ['src/engine/drills/keyIndex.ts', 'src/engine/drills/keyMatrix.ts', 'src/ui/dailyPlan.ts', 'src/ui/todayTech.ts', 'src/ui/courseProgress.ts', 'src/engine/progressView.ts', 'src/ui/Drills.tsx', 'src/ui/App.tsx']) {
      expect(src(f), f).not.toMatch(/placed\w*(\?\?[^)]*)?\)? - (2|GATE_REVIEW|PLACED_REVIEW)/);
      if (f !== 'src/ui/todayTech.ts') expect(src(f), f).not.toMatch(/tier >= 0 \? (tier|techTier|measured) : priorTier/i);
    }
    expect(src('src/ui/dailyPlan.ts')).not.toMatch(/areas\[id\] = \{ level: areaTier\[id\] \?\? null, placed: null/);
  });
  it('a real level test at 8 leaves no sub-area empty (the floor never hides all of a sub-area’s content)', () => {
    register({ rows: placedRows(8).out.axisRows as never });
    const items = {};
    const g = pianoGatesOf(S, DS, items, {}, NOW)!;
    const rungs = [...ladderRungs('major', 'piano'), ...laterRungs('major', 'piano')];
    const empty = SUB_AREAS.filter((s) => rungs.some((r) => STEP_SUB[r.id] === s.id)).filter((s) => !openKeyRungs(P, 0, 'major', 8, { instrument: 'piano', gates: g, items, jazz: true }).built.some((b) => STEP_SUB[b.rung.id] === s.id)).map((s) => s.id);
    expect(empty).toEqual([]);
    expect(rungs.map(rungIdOf).length).toBeGreaterThan(0);
  });
});
