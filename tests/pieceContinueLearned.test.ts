// Owner 2026-12-15: the Continue card listed learned pieces — a stored plan holding a clean whole run at the target but no
// `full` mark (logged before the one-run rule) was learned only when the piece was opened. One test of "learned", shared
// by Continue, the open screen and the store (coach.ts promoteLearned).
import { describe, expect, it } from 'vitest';
import { initPlan, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { continuePieces } from '../src/engine/piece/continue';
import { _resetScoreCache, _setStoredRows, loadPieces, type StoredPiece } from '../src/storage/pieceStore';
import type { Piece } from '../src/engine/piece/score';

const P = {
  title: 'T',
  tempo: 100,
  bars: Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4 })),
  notes: Array.from({ length: 32 }, (_, i) => ({ midi: 40 + i, start: i, dur: 1, hand: 'R', bar: Math.floor(i / 4) })),
} as unknown as Piece;
const day = '2026-05-10';
// an old whole, clean run at the target with no `full` mark
const oldRun = { at: `${day}T10:00:00.000Z`, chunk: 'j0-7', tempo: 100, acc: 1, clean: true, from: 0, to: 7 };
const stored = (log: object[]): PlanState => adoptBalanced({ ...initPlan(P, { target: 100 }, day), log: log as never }, P, 'piece:t');

describe('Continue never lists a learned piece', () => {
  it('a clean whole run at the target with no `full` mark is learned: not listed', () => {
    const learned = stored([oldRun]);
    const partial = stored([{ ...oldRun, to: 3, chunk: 'j0-3' }]);
    expect(learned.done).toBe(false);
    const rows = continuePieces([
      { id: 'learned', piece: P, plan: learned, addedAt: `${day}T09:00:00Z` },
      { id: 'partial', piece: P, plan: partial, addedAt: `${day}T09:00:00Z` },
    ]);
    expect(rows.map((r) => r.id)).toEqual(['partial']);
  });

  it('the store persists the promotion on load (the next read finds it learned)', async () => {
    _resetScoreCache();
    const lib = (id: string, plan: PlanState) => ({ id, libId: `lib-${id}`, piece: P, plan, addedAt: `${day}T09:00:00Z`, minutes: {} }) as StoredPiece;
    await _setStoredRows([lib('a', stored([oldRun])), lib('b', stored([{ ...oldRun, tempo: 99 }]))]);
    const ps = await loadPieces();
    expect(ps.find((x) => x.id === 'a')!.plan.done).toBe(true);
    expect(ps.find((x) => x.id === 'b')!.plan.done).toBe(false);
    expect(continuePieces(ps).map((r) => r.id)).toEqual(['b']);
  });
});

describe('the library level rows say "First steps" once', () => {
  it('hintOf(0) is empty: levelLabel(0) is already "First steps"', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('src/ui/ClassicalLibrary.tsx', 'utf8');
    expect(src).toMatch(/if \(lv === 0\) return null;/);
    expect(src).not.toMatch(/lv === 0\) return he \?/);
  });
});
