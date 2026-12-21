// Owner 2026-12-21: every level-up says why, through the one function (riseWhy). A Repertoire rise names the newest piece, its
// tempo of its target and what it counts at, with the pieces beside it; another area names the exercises passed.
import { describe, expect, it } from 'vitest';
import { riseWhy, WHY_WINDOW_MS } from '../src/engine/riseWhy';

const sp = (id: string, u: number, at: string, tier = 2, target = 156) => ({ id, libId: id, plan: { target, rep: { learned: { u, tier, runs: [], at } } } }) as never;

describe('riseWhy', () => {
  const rec = { area: 'repertoire', at: '2026-12-21T16:20:10.157Z', to: 1 };
  const pieces = [sp('kohler', 1, '2026-12-13T16:24:36Z', 1, 120), sp('minuet', 0.986, '2026-12-13T15:35:36Z', 2, 140), sp('clementi', 0.647, '2026-12-21T16:02:35Z')];
  it('names the newest piece, its run tempo, the target and the level it counts at, with the pieces beside it', () => {
    const w = riseWhy(rec, { pieces });
    expect(w).toMatchObject({ kind: 'pieces', newest: { pieceId: 'clementi', tempo: 101, target: 156, level: 2, slower: true } });
    expect(w!.kind === 'pieces' && w!.with.map((x) => x.pieceId)).toEqual(['kohler', 'minuet']);
  });
  it('a run at the target is not "slower"', () => {
    expect(riseWhy(rec, { pieces: [sp('a', 1, '2026-12-21T16:00:00Z', 1, 120)] })).toMatchObject({ newest: { tempo: 120, slower: false } });
  });
  it('null when no piece was learned within the session before the record', () => {
    expect(riseWhy(rec, { pieces: [sp('a', 1, new Date(Date.parse(rec.at) - WHY_WINDOW_MS - 1000).toISOString())] })).toBeNull();
    expect(riseWhy(rec, { pieces: [] })).toBeNull();
  });
  it('another area: the exercises passed at the new level or above (one shared function)', () => {
    const passes = [{ exerciseId: 'a', tier: 2, at: 1 }, { exerciseId: 'b', tier: 3, at: 2 }, { exerciseId: 'c', tier: 1, at: 3 }];
    expect(riseWhy({ area: 'theory', at: '2026-12-21T16:00:00Z', to: 2 }, { passes })).toEqual({ kind: 'passes', n: 2, level: 2 });
    expect(riseWhy({ area: 'theory', at: '2026-12-21T16:00:00Z', to: 2 }, { passes: [] })).toBeNull();
  });
});
