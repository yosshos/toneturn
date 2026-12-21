// SPEC-REPERTOIRE-READING §6.1 the shelf: a pick "fills" a condition exactly when its record removes that condition from
// the one tier test (axisRank tierGaps); the picks rank by how much they fill; the refresh list (no round: owner 2026-12-18).
import { describe, expect, it } from 'vitest';
import { axisRankStageA, tierGaps, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { nextTierTempo, refreshList, shelfOf } from '../src/engine/repLadder';
import type { RepState } from '../src/engine/piece/repState';

const ex = (id: string, tier: number, cls: 'A' | 'B' | 'C', period: string, key: number): AxisExercise => ({ id, tier, available: true, keys: 1, keySet: [key], cls, period });
const exs = [ex('a', 3, 'A', 'baroque', 0), ex('b', 3, 'A', 'baroque', 0), ex('c', 3, 'A', 'baroque', 7), ex('d', 3, 'B', 'baroque', 5), ex('e', 3, 'A', 'baroque', 0), ex('f', 1, 'B', 'baroque', 2), ex('g', 1, 'C', 'romantic', 9)];
const pass = (e: AxisExercise): AxisPass => ({ exerciseId: e.id, tier: e.tier, key: e.keySet![0], at: 1, cls: e.cls, period: e.period });
const passes = (ids: string[]) => exs.filter((e) => ids.includes(e.id)).map(pass);
const state = (o: Partial<RepState>): RepState => ({ state: 'learned', u: 1, tier: 3, tierHW: 3, at: '2026-12-01T10:00:00.000Z', sections: [], sectionCount: 1, lambda: 1, lastCold: null, R: null, bestU: 1, acc: 1, ...o });

describe('repLadder shelf (§6.1)', () => {
  it('two agile pieces in C: the lyrical piece in F fills the level, a new key and the character', () => {
    const ps = passes(['a', 'b', 'f']);
    const core = axisRankStageA({ exercises: exs, passes: ps, rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['character'], creditDown: true });
    const s = shelfOf({ bar: core.bar, round: undefined }, exs, ps)!;
    expect(s.target).toBe(3);
    expect(s.missing).toEqual(expect.arrayContaining(['exercise', 'key', 'character']));
    expect(s.fills.get('d')).toEqual(['level', 'key', 'B']);
    // a third agile piece in C fills only the count: never offered first
    expect(s.fills.get('e')).toEqual(['level']);
    expect(s.picks[0].exId).toBe('d');
    // a piece below the level fills nothing (the soft line's case)
    expect(s.fills.get('g')).toEqual([]);
  });
  it('agrees with the tier test: after the top pick the tier holds', () => {
    const ps = [...passes(['a', 'b', 'f']), pass(exs[3])];
    expect(tierGaps(exs, ps, 3, ['character'], true)!.missing).toEqual([]);
  });
  it('refresh list and the next tempo that raises a tier', () => {
    const l = refreshList([{ key: 'x', state: state({ state: 'kept' }), lastAt: null }, { key: 'y', state: state({ state: 'refresh' }), lastAt: null }]);
    expect(l.map((p) => p.key)).toEqual(['y']);
    expect(nextTierTempo(0.7, 2, (u) => (u >= 0.85 ? 3 : 2), 120)).toEqual({ tier: 3, bpm: 102 });
    expect(nextTierTempo(0.9, 3, () => 3, 120)).toBeNull();
  });
});
