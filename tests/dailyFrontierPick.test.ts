// Owner 2026-12-20 ("never hold back an advanced player"; docs/AUDIT-AREA-LEVEL-FRONTIER-2026-12-20.md §C, D3, D5): the
// block's pick over its cells. While the pool holds an open cell above its sub-area's level (the frontier), the due
// reviews of closed cells are capped (minutes and cells), the placed-known filler is none, and a frontier cell outranks a
// review; the unit selector reads each sub-area's level against its area's next level (§4.1).
import { describe, expect, it } from 'vitest';
import { cellUnits, FRONTIER_NEED, isFrontier, KNOWN_FILL_WITH_FRONTIER, pickCells, REVIEW_SHARE_WITH_FRONTIER, type CandCell } from '../src/engine/dailyAllocation';
import { unitNeed } from '../src/engine/drills/select';
import { subOf } from '../src/engine/subAreas';

const DAY = '2026-12-21';
const cell = (o: Partial<CandCell> & { rung: string }): CandCell => ({ key: `major:${o.root ?? 0}:${o.rung}`, axis: 'harmony', root: 0, group: 'major', i: 0, offered: true, s: 0, share: 0, last: '', minutes: 4, ...o });
/** An earned learner's block: `n` open frontier cells (never played, level + 1), `r` closed cells whose review is due (a minute each). */
const pool = (n: number, r: number): CandCell[] => [
  ...Array.from({ length: n }, (_, k) => cell({ rung: `new${k}`, i: k, s: 0, lvl: 1, minutes: 4 })),
  ...Array.from({ length: r }, (_, k) => cell({ rung: `old${k}`, i: 20 + k, s: 2, lvl: -1, minutes: 1, due: '2026-11-01T00:00:00Z', last: '2026-11-01T00:00:00Z', share: 1 })),
];
const isNew = (k: string) => /:new\d+$/.test(k);
const isOld = (k: string) => /:old\d+$/.test(k);

describe('the frontier in the block pick (owner 2026-12-20)', () => {
  it('a frontier cell is an offered open cell above its sub-area level', () => {
    expect(isFrontier(cell({ rung: 'a', lvl: 1 }))).toBe(true);
    expect(isFrontier(cell({ rung: 'a', lvl: 0 }))).toBe(false);
    expect(isFrontier(cell({ rung: 'a', lvl: 1, s: 2 }))).toBe(false);
    expect(isFrontier(cell({ rung: 'a', lvl: 1, offered: false }))).toBe(false);
    expect(isFrontier(cell({ rung: 'a' }))).toBe(false);
  });

  it('with a frontier in the pool, due reviews are at most their share of the block, in minutes and in cells', () => {
    for (const minutes of [6, 9, 12, 20]) {
      const ks = pickCells(pool(8, 12), 'harmony', minutes, { day: DAY });
      const olds = ks.filter(isOld);
      expect(olds.length * 1, `${minutes} min: review minutes`).toBeLessThanOrEqual(Math.round(REVIEW_SHARE_WITH_FRONTIER * minutes));
      // the cells: the share, rounded up once
      expect(olds.length, `${minutes} min: review cells`).toBeLessThanOrEqual(Math.ceil((REVIEW_SHARE_WITH_FRONTIER / (1 - REVIEW_SHARE_WITH_FRONTIER)) * ks.filter(isNew).length));
      expect(ks.filter(isNew).length, `${minutes} min: the frontier`).toBeGreaterThan(ks.length / 2);
    }
  });

  it('spaced review still happens: a review is in the block, and the leftover goes to reviews when nothing open is left', () => {
    expect(pickCells(pool(8, 12), 'harmony', 12, { day: DAY }).some(isOld)).toBe(true);
    // one frontier cell (4 min) in a 10-minute block: the rest is reviews, the block is never short
    const ks = pickCells(pool(1, 12), 'harmony', 10, { day: DAY });
    expect(ks.filter(isNew)).toHaveLength(1);
    expect(ks.filter(isOld).length).toBeGreaterThanOrEqual(5);
  });

  it('with no frontier the reviews are not capped (an old rule, unchanged)', () => {
    const cs = pool(0, 12);
    expect(pickCells(cs, 'harmony', 6, { day: DAY })).toHaveLength(6);
  });

  it('a frontier cell outranks a due review of the same unit (the need term)', () => {
    expect(FRONTIER_NEED).toBeGreaterThan(0);
    const ks = pickCells([cell({ rung: 'old', s: 2, lvl: -1, minutes: 4, due: '2026-11-01T00:00:00Z', last: '2026-11-01T00:00:00Z', share: 1 }), cell({ rung: 'new', s: 1, share: 0.5, lvl: 1, minutes: 4, last: '2026-12-20T10:00:00Z' })], 'harmony', 4, { day: DAY });
    expect(ks[0]).toBe('major:0:new');
  });

  it('the placed-known filler is none while the pool holds a frontier cell, and fills as before when it does not', () => {
    expect(KNOWN_FILL_WITH_FRONTIER).toBe(0);
    const known = Array.from({ length: 6 }, (_, k) => cell({ rung: `kn${k}`, i: 30 + k, s: 0, placed: true, minutes: 1, lvl: -1 }));
    const withFront = pickCells([cell({ rung: 'new0', lvl: 1, minutes: 2 }), ...known], 'harmony', 8, { day: DAY });
    expect(withFront).toEqual(['major:0:new0']);
    const without = pickCells([cell({ rung: 'cur', lvl: 0, minutes: 2 }), ...known], 'harmony', 8, { day: DAY });
    expect(without.filter((k) => /:kn\d$/.test(k)).length).toBeGreaterThan(0);
  });

  it('cellUnits carries each unit its level and its area\'s next level, and unitNeed reads them (§4.1)', () => {
    const cs = [cell({ rung: 'k-cadlib-1' }), cell({ rung: 'k-cadlib-2' })];
    const sub = subOf('k-cadlib-1') ?? 'harmony';
    const { units } = cellUnits(cs, 'harmony', DAY, { [sub]: { level: 2, next: 5 } });
    const u = units[0];
    expect(u.level).toBe(2);
    expect(u.next).toBe(5);
    // a unit three levels behind what its area needs next is weaker than one at it
    expect(unitNeed({ ...u, level: 2, next: 5 })).toBeGreaterThan(unitNeed({ ...u, level: 4, next: 5 }));
    // and one ahead of its area is not weak at all
    expect(unitNeed({ ...u, level: 6, next: 4 })).toBeLessThanOrEqual(unitNeed({ ...u, level: 4, next: 4 }) + 1e-9);
  });
});

describe('confirm by the harder step (owner 2026-12-20, SPEC-LEVEL-TEST-ADAPTIVE §6.6)', () => {
  // an unchecked placed step (a low take, 1 minute) and the frontier cell that builds on it: a clean take of the carrier confirms it
  const low = (k: number, level: string): CandCell => cell({ rung: `low${k}`, level, i: k, s: 0, lvl: -2, placed: true, confirm: 1, minutes: 4 });
  const carrier = (k: number, carries: string[]): CandCell => cell({ rung: `new${k}`, i: 10 + k, s: 0, lvl: 1, minutes: 4, ...(carries.length ? { carries } : {}) });
  it('a picked carrier replaces the separate low takes it confirms', () => {
    const cs = [low(0, 'step-a'), low(1, 'step-b'), carrier(0, ['step-a', 'step-b']), carrier(1, [])];
    const ks = pickCells(cs, 'harmony', 8, { day: DAY, confirmMax: 2 });
    expect(ks.some((k) => /:new0$/.test(k)), 'the carrier is served').toBe(true);
    expect(ks.some((k) => /:low\d$/.test(k)), 'no separate low take of a carried step').toBe(false);
  });
  it('a step no picked carrier covers keeps its own low take', () => {
    const cs = [low(0, 'step-a'), low(1, 'step-c'), carrier(0, ['step-a']), carrier(1, [])];
    const ks = pickCells(cs, 'harmony', 8, { day: DAY, confirmMax: 2 });
    expect(ks.some((k) => /:low0$/.test(k))).toBe(false);
    expect(ks.some((k) => /:low1$/.test(k))).toBe(true);
  });
  it('the carrier outranks a plain frontier cell of the same unit', () => {
    const cs = [carrier(0, []), carrier(1, ['step-x']), low(0, 'step-x')];
    const ks = pickCells(cs, 'harmony', 4, { day: DAY, confirmMax: 1 });
    expect(ks[0]).toMatch(/:new1$/);
  });
});
