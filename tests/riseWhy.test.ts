// Owner 2026-12-21: a Repertoire level-up after a piece not finished at its target tempo says what earned it.
import { describe, expect, it } from 'vitest';
import { riseWhy, WHY_WINDOW_MS } from '../src/engine/riseWhy';

const sp = (id: string, u: number, at: string, tier = 2, target = 156) => ({ id, libId: id, plan: { target, rep: { learned: { u, tier, runs: [], at } } } }) as never;

describe('riseWhy', () => {
  const rec = { area: 'repertoire', at: '2026-12-21T16:20:10.157Z' };
  it('names the newest learned piece, its run tempo, the target and the level it counts at', () => {
    const w = riseWhy(rec, [sp('old', 1, '2026-12-18T16:00:05Z', 1, 120), sp('clementi', 0.647, '2026-12-21T16:02:35Z')]);
    expect(w).toMatchObject({ pieceId: 'clementi', tempo: 101, target: 156, level: 2, slower: true });
  });
  it('a run at the target is not "slower"', () => {
    expect(riseWhy(rec, [sp('a', 1, '2026-12-21T16:00:00Z', 1, 120)])).toMatchObject({ tempo: 120, slower: false });
  });
  it('null for another area, or when no piece was learned within the session before the record', () => {
    expect(riseWhy({ ...rec, area: 'theory' }, [sp('a', 1, '2026-12-21T16:00:00Z')])).toBeNull();
    expect(riseWhy(rec, [sp('a', 1, new Date(Date.parse(rec.at) - WHY_WINDOW_MS - 1000).toISOString())])).toBeNull();
    expect(riseWhy(rec, [])).toBeNull();
  });
});
