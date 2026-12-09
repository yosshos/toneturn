// SPEC-REPERTOIRE-READING §6.1 the shelf: a pick "fills" a condition exactly when its record removes that condition from
// the one tier test (axisRank tierGaps); the picks rank by how much they fill; the round offer and the refresh list.
import { describe, expect, it } from 'vitest';
import { axisRankStageA, tierGaps, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { nextTierTempo, refreshList, roundOfferOf, shelfOf, type LadderPiece } from '../src/engine/repLadder';
import type { RepState } from '../src/engine/piece/repState';

const ex = (id: string, tier: number, cls: 'A' | 'B' | 'C', period: string, key: number): AxisExercise => ({ id, tier, available: true, keys: 1, keySet: [key], cls, period });
const exs = [ex('a', 3, 'A', 'baroque', 0), ex('b', 3, 'A', 'baroque', 0), ex('c', 3, 'A', 'baroque', 7), ex('d', 3, 'B', 'baroque', 5), ex('e', 3, 'A', 'baroque', 0), ex('f', 1, 'B', 'baroque', 2), ex('g', 1, 'C', 'romantic', 9)];
const pass = (e: AxisExercise): AxisPass => ({ exerciseId: e.id, tier: e.tier, key: e.keySet![0], at: 1, cls: e.cls, period: e.period });
const passes = (ids: string[]) => exs.filter((e) => ids.includes(e.id)).map(pass);
const state = (o: Partial<RepState>): RepState => ({ state: 'learned', u: 1, tier: 3, tierHW: 3, at: '2026-12-01T10:00:00.000Z', sections: [], sectionCount: 1, lambda: 1, lastCold: null, R: null, bestU: 1, ...o });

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
  it('the round offer: ready this session waits, a later session opens, the coldest piece is chosen', () => {
    const ps = passes(['a', 'c', 'd']).map((p) => ({ ...p, at: Date.parse('2026-12-01T10:00:00Z') }));
    const pieces: LadderPiece[] = [
      { key: 'lib:a', state: state({}), lastAt: '2026-12-03T09:00:00.000Z' },
      { key: 'lib:c', state: state({ u: 0.9 }), lastAt: '2026-12-02T09:00:00.000Z' },
    ];
    const row = { round: { tier: 3, kind: 'performance' as const, retryIn: null } };
    expect(roundOfferOf(row, ps, pieces, Date.parse('2026-12-01T11:00:00Z'))!.wait).toBe('session');
    const o = roundOfferOf(row, ps, pieces, Date.parse('2026-12-04T09:00:00Z'))!;
    expect(o.open).toBe(true);
    expect(o.pieceKey).toBe('lib:c');
    expect(o.u).toBe(0.9);
    expect(roundOfferOf({ round: { ...row.round, retryIn: 2 } }, ps, pieces, Date.parse('2026-12-04T09:00:00Z'))!.wait).toBe('retry');
  });
  it('refresh list and the next tempo that raises a tier', () => {
    const l = refreshList([{ key: 'x', state: state({ state: 'kept' }), lastAt: null }, { key: 'y', state: state({ state: 'refresh' }), lastAt: null }]);
    expect(l.map((p) => p.key)).toEqual(['y']);
    expect(nextTierTempo(0.7, 2, (u) => (u >= 0.85 ? 3 : 2), 120)).toEqual({ tier: 3, bpm: 102 });
    expect(nextTierTempo(0.9, 3, () => 3, 120)).toBeNull();
  });
});
