// Owner 2026-12-09 "I can't find the 'Toward Level N' shelf": a piano learner with pieces in progress and none learned
// had no shelf at all (the Repertoire row has no rank and no bar before the first learned piece, so `shelfOf` had no
// target). §6.1: he must still see "Toward Level 1" with picks, and a piece he is already learning comes first.
import { describe, expect, it } from 'vitest';
import { repertoireArea } from '../src/engine/progressView';
import { FIRST_TARGET, shelfOf } from '../src/engine/repLadder';
import { ladderOf } from '../src/ui/RepShelf';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { RepPieceLike } from '../src/engine/repertoireArea';

const NOW = Date.parse('2026-12-09T18:00:00Z');
const DAY = (d: number) => new Date(Date.UTC(2026, 11, 5 + d, 10)).toISOString();
// section takes, not yet clean whole-piece runs: learning, nothing learned
const take = (d: number, u: number): RepLog => ({ at: DAY(d), chunk: 'a', tempo: Math.round(100 * u), acc: 0.85, clean: false, from: 0, to: 7, u }) as RepLog;
const planOf = (log: RepLog[]) =>
  ({ target: 100, chunks: [{ id: 'a', kind: 'chunk', from: 0, to: 7, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['a'], cursor: 'a', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-05', fullRuns: [], done: false, log }) as unknown as PlanState;

const inProgress: RepPieceLike[] = [
  { id: 'lib:minuet-g-anh114', libId: 'minuet-g-anh114', instrument: 'piano', plan: planOf([take(0, 0.5), take(1, 0.6), take(2, 0.65)]) },
  { id: 'lib:minuet-g-minor-anh115', libId: 'minuet-g-minor-anh115', instrument: 'piano', plan: planOf([take(1, 0.5)]) },
  { id: 'lib:behr-in-may', libId: 'behr-in-may', instrument: 'piano', plan: planOf([take(2, 0.55)]) },
];

describe('the shelf before the first learned piece (§6.1)', () => {
  it('the row has no rank and no bar, and the shelf still works toward Level 1', () => {
    const a = repertoireArea('keys', { pieces: inProgress, now: NOW })!;
    expect(a).not.toBeNull();
    expect(a.row.level).toBeNull();
    expect(a.passes).toEqual([]);
    const s = shelfOf(a.row, a.inp.exercises, a.passes, undefined, NOW)!;
    expect(s).not.toBeNull();
    expect(s.target).toBe(FIRST_TARGET);
    expect(s.done).toEqual([]);
    expect(s.need).toBe(3);
    expect(s.missing).toContain('exercise');
    expect(s.picks.length).toBeGreaterThan(0);
  });
  it('a fresh learner (no pieces at all) sees it too', () => {
    const a = repertoireArea('keys', { pieces: [], now: NOW })!;
    expect(shelfOf(a.row, a.inp.exercises, a.passes, undefined, NOW)?.target).toBe(FIRST_TARGET);
  });
  it('the ladder the screens read: a piece in progress that fills the level is the top pick', () => {
    const l = ladderOf('keys', inProgress, NOW)!;
    expect(l.shelf?.target).toBe(FIRST_TARGET);
    const learning = new Set(inProgress.map((p) => `rep:${p.id}`));
    const fillers = [...l.shelf!.fills.entries()].filter(([id, f]) => learning.has(id) && f.length).map(([id]) => id);
    expect(fillers.length).toBeGreaterThan(0);
    expect(learning.has(l.shelf!.picks[0].exId)).toBe(true);
  });
  it('no fallback once something is recorded: the bar names the target', () => {
    // the existing behaviour stays: with records and no bar (the top), no shelf
    expect(shelfOf({ bar: null, round: undefined, level: 8 }, [{ id: 'x', tier: 8, available: true, keys: 1, keySet: [0] }], [{ exerciseId: 'x', tier: 8, key: 0, at: 1 }])).toBeNull();
  });
});
