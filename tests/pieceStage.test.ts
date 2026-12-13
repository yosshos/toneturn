// Owner 2026-12-12: the piece's last stage (ui/pieceStage.ts, the coach's pieceStageSummary) — its line on the practice
// screen. (The exit's whole-piece tile went with the old summary: SPEC-SESSION-FRAME's chart and map replace the tiles.)
import { describe, expect, it } from 'vitest';
import { pieceStageOf, setPieceStageSummary } from '../src/ui/pieceStage';

describe('the piece stage hook', () => {
  it('a broken plan gives no line; the hook can be swapped', () => {
    const sp = { piece: {} as never, plan: {} as never };
    expect(pieceStageOf(sp)).toBeNull();
    setPieceStageSummary(() => ({ stage: 'perform', final: true, tempo: 122, target: 140, remaining: null }));
    expect(pieceStageOf(sp)?.tempo).toBe(122);
    setPieceStageSummary(null);
  });
});
