// Owner 2026-12-21 (the level test's first by-ear probe was in A♭ at Level 1): a keyed probe is asked only in a key of the
// level's key set (practice/keySets.ts), nearest first on a unit's first probe. 48 simulated piano tests on the real
// registry; the registry's own keysOf (stepKeysAt) is the one under test.
import { describe, expect, it } from 'vitest';
import { catalog } from '../../src/engine/drills/generate';
import { openLevelTest, nextProbe, recordTake } from '../../src/engine/levelTest/run';
import { keySet, FORM_NEW_AT } from '../../src/engine/practice/keySets';
import { isPianoSub } from '../../src/engine/subAreas';
import { stepKeys, stepKeysAt, testEdges, testUnits } from '../../src/engine/testUnits';
import { ctxOf, makeLearner, outcomeOf, rng, simulate } from './simHarness';

const LEVELS = new Map(catalog().flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
const keysAt = (id: string, at?: { level: number }) => (at ? stepKeysAt(id, at.level) : stepKeys(id));

describe('the level test keeps a keyed probe inside the level key set', () => {
  it('48 simulated piano tests (both tracks, three profiles): no probe outside the level key set, none in a minor key a major step cannot be', () => {
    let keyed = 0;
    let fallback = 0;
    const out: string[] = [];
    const firsts: string[] = [];
    for (const track of ['classical', 'jazz'] as const) {
      const units = testUnits('keys', { tracks: [track] });
      const edges = testEdges(units);
      const unitOf = new Map(units.map((u) => [u.key, u]));
      const ctx = ctxOf(units, edges, { keysOf: keysAt });
      const r = rng(track === 'jazz' ? 7 : 3);
      for (let k = 0; k < 24; k++) {
        const lr = makeLearner(units, [1, 4, 7][k % 3] + r(), r);
        const sim = simulate(ctx, lr, { kind: 'course' }, r, { seed: `${track}${k}` });
        const seenUnit = new Set<string>();
        for (const p of sim.probes) {
          const u = unitOf.get(p.unit)!;
          if (p.key === null || !isPianoSub(u.sub)) continue;
          const own = stepKeys(p.step);
          if (!own.length) continue;
          const lv = LEVELS.get(p.step)!;
          const set = keySet(u.sub, p.level, lv.specs[0]?.minor ? 'minor' : 'major', FORM_NEW_AT[p.step]);
          if (!set.length) continue; // a key-free sub-area (touch, time, pedal, balance...): no key set
          keyed++;
          if (!own.some((x) => set.includes(x))) fallback++; // the set holds none of the step's keys: the step's own keys stand
          else if (!set.includes(p.key)) out.push(`${track} ${p.step} L${p.level} key ${p.key}`);
          if (!seenUnit.has(p.unit)) {
            seenUnit.add(p.unit);
            if (own.some((x) => set.includes(x))) firsts.push(`${p.step}:${p.key}:${set.find((x) => own.includes(x))}`);
          }
        }
      }
    }
    expect(keyed).toBeGreaterThan(500);
    expect(out).toEqual([]);
    // a fallback is the exception (a minor step at a level whose set has no minor key), never the rule
    expect(fallback / keyed).toBeLessThan(0.1);
    // the first probe of a unit is in the nearest key (the first of the set); the rest are steps another unit of the same test
    // already asked in that key (a key this test asked goes last)
    expect(firsts.filter((f) => f.split(':')[1] === f.split(':')[2]).length / firsts.length).toBeGreaterThan(0.9);
  }, 240000);

  it('the owner\'s case: the Level 1 by-ear step (k-ear-3) is asked only in C, G or F', () => {
    expect(stepKeysAt('k-ear-3', 1)).toEqual([0, 7, 5]);
    expect(stepKeysAt('k-ear-3', 0)).toEqual([0, 7, 5]);
    // a step outside the piano's sub-areas (a guitar step), or a key-free one, keeps its own keys
    expect(stepKeysAt('g-first-1', 1)).toEqual(stepKeys('g-first-1'));
  });

  it('a probe of the unit uses the first key nearest, then varies', () => {
    const units = testUnits('keys', { tracks: ['classical'] });
    const ctx = ctxOf(units, testEdges(units), { keysOf: keysAt });
    const r = rng(1);
    const lr = makeLearner(units, 2, r);
    let st = openLevelTest({ kind: 'units', units: ['melodic'] }, ctx, { seed: 'a', catalogue: 'c' });
    const keys: (number | null)[] = [];
    for (let i = 0; i < 6; i++) {
      const nx = nextProbe(st, ctx);
      st = nx.state;
      if (nx.kind !== 'probe') break;
      keys.push(nx.probe.key);
      st = recordTake(st, ctx, outcomeOf(lr.theta[nx.probe.unit], nx.probe.level, r), { notesClean: true, notes: 16, sev: {}, dims: [] });
    }
    expect(keys[0]).toBe(0);
    for (const k of keys) expect([0, 7, 5, 2, 9, 10, 3, 4, 8, 1, 6, 11]).toContain(k);
  });
});
