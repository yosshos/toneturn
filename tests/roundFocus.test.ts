// Owner 2026-12-20 (brief point 3): between a failed round and its retry the practice planner focuses on the items that
// failed. The one planner (dailyAllocation pickCells → select.ts pickBudget `bonus`) gives their cells ROUND_FOCUS_NEED;
// the focus is the retry basis of the area rows (roundPlan.ts roundFocusOf), so it ends when the level is reached.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { pickCells, ROUND_FOCUS_NEED, FRONTIER_NEED, type CandCell } from '../src/engine/dailyAllocation';
import { roundFocusOf } from '../src/engine/roundPlan';
import type { AreaRow } from '../src/engine/progressView';

const DAY = '2026-12-21';
const cell = (o: Partial<CandCell> & { rung: string }): CandCell => ({ key: `major:${o.root ?? 0}:${o.rung}`, axis: 'technique', root: 0, group: 'major', i: 0, offered: true, s: 1, share: 0.5, last: '2026-12-19T10:00:00Z', minutes: 4, ...o });
const pool = (): CandCell[] => Array.from({ length: 10 }, (_, k) => cell({ rung: `step${k}`, level: `step${k}`, i: k, root: k % 12 }));

describe('the planner focuses on the failed round items until the retry', () => {
  it('the focus is every row\'s retry basis failed items; a row with no failed round has none', () => {
    const rows = [
      { round: { tier: 3, kind: 'cold-takes', retryIn: 2, retry: { of: 'r', kind: 'cold-takes', retest: true, pending: [], kept: [], failed: ['step7', 'step9'], keys: {} } } },
      { round: { tier: 2, kind: 'cold-takes', retryIn: null } },
      {},
    ] as unknown as Pick<AreaRow, 'round'>[];
    expect([...roundFocusOf(rows)]).toEqual(['step7', 'step9']);
    expect(roundFocusOf([{}] as Pick<AreaRow, 'round'>[]).size).toBe(0);
  });

  it('the failed items lead their block; without a focus the block is picked by need alone', () => {
    const plain = pickCells(pool(), 'technique', 8, { day: DAY });
    expect(plain.some((k) => k.endsWith(':step9'))).toBe(false);
    const ks = pickCells(pool(), 'technique', 8, { day: DAY, roundFocus: new Set(['step9', 'step7']) });
    expect(ks.slice(0, 2).sort()).toEqual(['major:7:step7', 'major:9:step9']);
  });

  it('the focus outranks the frontier (a failed item comes before a new step above the level)', () => {
    expect(ROUND_FOCUS_NEED).toBeGreaterThan(FRONTIER_NEED);
    const cs = [...pool(), cell({ rung: 'new', level: 'new', i: 20, s: 0, lvl: 1 })];
    const ks = pickCells(cs, 'technique', 4, { day: DAY, roundFocus: new Set(['step9']) });
    expect(ks[0]).toBe('major:9:step9');
  });
});
