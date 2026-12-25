// Owner 2026-12-25 (and 2026-12-20): an area rises only when all its sub-areas rose. A sub-area the level test found failing at its own
// first level was left out, so "Time: Level 4" stood over a Subdivision that is just starting. It caps its area one level below the level
// the area first asks for it. One that was not checked stays outside, and a beginner's result is as it was.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { stepKeys, stepKeysAt, testEdges } from '../src/engine/testUnits';
import { nextProbe, nextSitting, openLevelTest, recordTake } from '../src/engine/levelTest/run';
import { unitsRun, type UnitsRun } from '../src/engine/levelTest/write';
import { testPlacement } from '../src/engine/testPlacement';
import { areaOutcomes, justCap } from '../src/engine/levelTest/result';
import { fakeUnit } from './levelTest/fakeCatalogue';
import { keptLevels } from '../src/ui/levelTestWrite';
import { emptyProgress } from '../src/storage/progress';
import { axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LevelTestSummary } from '../src/ui/LevelTestSummary';
import { keptBeforeLabel } from '../src/engine/levelLabel';
import { levelTestUnitsOf } from '../src/ui/levelTestUnits';
import { placedSubLevel } from '../src/engine/workingLevel';
import { rowHold } from '../src/engine/areaHold';

const units = levelTestUnitsOf({ ds: { instrument: 'piano', keyOrder: 'fifths-up' }, tracks: ['jazz'], byMic: false, noJazz: false } as never);
const play = (ok: (sub: string, level: number) => boolean, self: number | null): UnitsRun => {
  const ctx = { units, edges: testEdges(units), known: () => null, knownArea: () => null, practice: () => null, selfLevel: self, cleanSteps: new Set(), use: { takes: {} }, keysOf: (id: string, at?: { level: number }) => (at ? stepKeysAt(id, at.level) : stepKeys(id)), secondsOf: () => 45 } as never;
  let st = openLevelTest({ kind: 'course' }, ctx, { seed: 'p', catalogue: 'x' });
  for (let i = 0; i < 900; i++) {
    const s = nextProbe(st, ctx);
    if (s.kind === 'done') return unitsRun(units, s.state, 'jazz');
    if (s.kind === 'sitting-end') st = nextSitting(s.state);
    else st = recordTake(s.state, ctx, ok(units.find((u) => u.key === s.probe.unit)!.sub, s.probe.level) ? 'clean' : 'miss');
  }
  throw new Error('the test never ended');
};
const areaOf = (r: UnitsRun, a: string) => r.areas.find((x) => x.area === a)?.t;

describe('no level shown before the test falls because of the cap', () => {
  const at = '2026-12-25T10:00:00.000Z';
  const run = (test: string, t: number, open: number | undefined, us: [string, number | null, 'own' | 'just'][]): UnitsRun =>
    ({ kind: 'units', test, areas: [{ area: 'time', t, steps: 4, ...(open !== undefined ? { open } : {}) }], units: us.map(([sub, level, how]) => ({ key: sub, sub, area: 'time', level, how, probed: [], families: [] })), clean: [] }) as unknown as UnitsRun;
  const write = (r: UnitsRun, prev = {}) => testPlacement('keys', [r], { byMic: false }, prev, at).records;
  it('a first test: the area is capped, also by a later part of the same test', () => {
    expect(write(run('a', 1, 4, [['pulse', 4, 'own'], ['subdivision', null, 'just']])).time).toMatchObject({ t: 1, open: 4, just: ['subdivision'], subs: { pulse: 4 } });
    const part1 = write(run('a', 4, undefined, [['pulse', 4, 'own']]));
    expect(part1.time).toMatchObject({ t: 4 });
    expect(write(run('a', 1, 4, [['pulse', 4, 'own'], ['subdivision', null, 'just']]), part1).time).toMatchObject({ t: 1 });
  });
  it('a later test of another sub-area alone does not lift the area over it', () => {
    const first = write(run('a', 1, 4, [['pulse', 4, 'own'], ['subdivision', null, 'just']]));
    expect(write(run('c', 6, undefined, [['pulse', 6, 'own']]), first).time).toMatchObject({ t: 1, subs: { pulse: 6 }, just: ['subdivision'] });
    expect(write(run('c', 3, undefined, [['subdivision', 3, 'own']]), first).time).toMatchObject({ t: 3 });
  });
  it('a level from an earlier test stays, in every part of the new one; a lower result of its own still counts as before', () => {
    const old = { time: { t: 4, src: 'test' as const, at: '2026-12-01T10:00:00.000Z', subs: { pulse: 4 } } };
    const part1 = write(run('b', 5, undefined, [['pulse', 5, 'own']]), old);
    expect(part1.time).toMatchObject({ t: 5, was: 4 });
    expect(write(run('b', 1, 5, [['pulse', 5, 'own'], ['subdivision', null, 'just']]), part1).time).toMatchObject({ t: 4, was: 4 });
    expect(write(run('b', 1, 3, [['pulse', 3, 'own'], ['subdivision', null, 'just']]), old).time).toMatchObject({ t: 3 });
  });
});
describe('asked and missed holds the area, only estimated does not (owner 2026-12-25: Balance and Pedal too)', () => {
  const us = [fakeUnit('dynamics', 'touch', 0), fakeUnit('balance', 'touch', 1, { passiveFrom: { baseline: 'area', dedicated: ['balance'] } })];
  const out = (how: string, level: number | null) => areaOutcomes(us, { dynamics: { level: 6, how: 'own' }, balance: { level, how } } as never, ['jazz'])[0];
  it('missed on its own takes: the area is at its level, and the level without it is kept for the others', () => {
    expect(out('passive-low', 3)).toMatchObject({ level: { jazz: 3 }, open: { jazz: 6 }, just: false });
  });
  it('estimated from its area, never asked: no level of its own, and the area stands without it', () => {
    expect(out('notMeasured', null)).toMatchObject({ level: { jazz: 6 }, just: false });
    expect(out('agreed', 3)).toMatchObject({ level: { jazz: 6 }, just: false });
  });
  it('the test never gives a level to a unit with no measure and no take of its own', () => {
    for (const self of [0, 3, 6]) {
      const r = play((_s, l) => l <= self, self);
      const own = new Set(units.filter((u) => u.passiveFrom && !u.passiveFrom.measure).map((u) => u.key));
      expect(own.size).toBeGreaterThan(0);
      for (const u of r.units.filter((x) => own.has(x.key))) expect(u.how, `${u.key} at ${self}`).not.toBe('passive');
    }
  });
});
describe('a test that came out lower than Progress says that what was reached stays', () => {
  const at = '2026-12-25T10:00:00.000Z';
  const p = (t: number) => ({ ...emptyProgress(), axisRows: mergeAxisRows(undefined, axisStoreRow('keys', { placedTier: { time: { t, src: 'test', at: '2026-12-01T10:00:00.000Z' } } } as never)) ?? undefined });
  const res = (t: number | null, steps: number, open?: number) => ({ course: 'keys' as const, setup: { byMic: false }, runs: [{ kind: 'units', test: 'b', areas: [{ area: 'time', t, steps, ...(open !== undefined ? { open } : {}) }], units: [], clean: [] }] as never });
  it('the level Progress goes on showing, only where it is higher than the result', () => {
    expect(keptLevels(p(4), res(1, 4, 5), at, 'jazz')).toEqual({ time: 4 }); // a sub-area that failed never lowers it
    expect(keptLevels(p(4), res(2, 1), at, 'jazz')).toEqual({ time: 4 }); // one take is too little to lower it
    expect(keptLevels(p(4), res(2, 4), at, 'jazz')).toEqual({}); // the placed level itself went down: nothing to explain
    expect(keptLevels(p(4), res(5, 4), at, 'jazz')).toEqual({});
    expect(keptLevels(emptyProgress(), res(null, 4), at, 'jazz')).toEqual({});
  });
  it("is one short line in the result's card, in both languages", () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src.slice(src.indexOf('function LevelTestResultView'))).toMatch(/className="lt2-wmark" data-lt-kept=\{keep\[a\.area\]\}>\{keptBeforeLabel\(keep\[a\.area\], lang\)\}/);
    for (const [lang, want] of [['en', 'What you reached before stays: Level\u00a04.'], ['he', 'מה שהושג קודם נשאר: רמה\u00a04.']] as const) {
      expect(keptBeforeLabel(4, lang)).toBe(want);
      // the voice test's summary says the same, only where the level it shows is lower
      const html = (t: number) => renderToStaticMarkup(createElement(LevelTestSummary, { lang, course: 'voice', lines: [{ area: 'technique', kind: 'written', t }], keep: { technique: 4 }, confirm: [], families: [], lowerAreas: new Set<string>(), onLower: () => undefined, onDone: () => undefined }));
      expect(html(2)).toContain(want);
      expect(html(4)).not.toContain(want);
    }
  });
});
describe('a sub-area that fails at its first level caps its area', () => {
  it.each([
    ['subdivision', 'time', 1],
    ['oddmeter', 'time', 5],
    ['pedal', 'touch', 3],
    ['chordmelody', 'solo', 4],
    ['harmonic', 'byear', 2],
    ['hands', 'technique', 0],
    ['fingers', 'technique', 0],
  ] as const)('a Level 6 player who cannot do %s: %s is Level %i', (sub, area, level) => {
    const r = play((s, l) => s !== sub && l <= 6, 6);
    const u = r.units.find((x) => x.sub === sub)!;
    // (one with a level from the other takes that missed its own is placed under what it missed, and the area is at that level)
    if (u.how !== 'just') {
      expect(u.how).toBe('passive-low');
      expect(areaOf(r, area)).toBe(u.level);
      return void expect(u.level!).toBeLessThan(6);
    }
    expect(areaOf(r, area)).toBe(level);
    expect(u.cap).toBe(level);
    for (const a of r.areas) if (a.area !== area && a.t !== null) expect(a.t, a.area).toBe(6);
  });
  it('one not reached or not checked changes nothing, and neither does a player clean in everything up to a level', () => {
    for (const L of [0, 1, 2, 4]) {
      const r = play((_s, l) => l <= L, L);
      for (const a of r.areas) if (a.t !== null) expect(a.t, `${a.area} at ${L}`).toBe(L);
    }
  });
  it('a beginner with nothing clean has no level, not a zero', () => {
    for (const a of play(() => false, null).areas) expect(a.t, a.area).toBeNull();
  });
  it('the cap is under the level the area first asks for it, never under Level 0; a sub-area that never gates caps nothing', () => {
    expect(justCap({ levels: [2, 3], first: 4, gates: true })).toBe(3);
    expect(justCap({ levels: [6, 7], first: 6, gates: true })).toBe(5);
    expect(justCap({ levels: [2, 3], gates: true })).toBe(1);
    expect(justCap({ levels: [0, 1], first: 0, gates: true })).toBe(0);
    expect(justCap({ levels: [0, 1], gates: false })).toBeNull();
  });
  it('the sub-areas the test did not reach keep the level they had from the placed ones, not from the cap', () => {
    expect(placedSubLevel('oddmeter', { t: 1, open: 5, subs: { pulse: 5 }, just: ['subdivision'] }, null)).toBe(4);
    expect(placedSubLevel('oddmeter', { t: 5, subs: { pulse: 5 } }, null)).toBe(4);
    expect(placedSubLevel('subdivision', { t: 1, subs: { pulse: 5 }, just: ['subdivision'] }, null)).toBeNull();
  });
  it('Progress names it as what holds the area', () => {
    const segs = ['pulse', 'subdivision'].map((sub) => ({ sub }));
    expect(rowHold({ level: null, placed: 1, placedSubs: { pulse: 5 }, placedJust: ['subdivision'], levelBar: { segs } })).toEqual({ kind: 'low', ids: ['subdivision'] });
    expect(rowHold({ level: null, placed: 1, placedSubs: { pulse: 5 }, levelBar: { segs } })).toEqual({ kind: 'unchecked', ids: ['subdivision'] });
  });
});
