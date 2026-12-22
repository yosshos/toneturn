// Owner 2026-12-22 (Melody by ear): after a round's answer the free echo shows its result, then plays the next round's key
// lead-in and call — never the next call at once. echoRoundOk judges a round on its own (display only; the take's grade is
// the free grader over every round).
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { ECHO_ROUND_PAUSE_MS, echoCallOf, echoRoundOk, echoRounds } from '../src/engine/drills/echoFree';
import type { PlayedNote } from '../src/engine/drills/types';

const d = generate({ family: 'k-ear', kind: 'echo-motif', hands: 'R', key: 2, tempo: 72 });
const ans = (r: number) => {
  const w = d.listen!.windows;
  return d.notes.filter((n) => n.beat >= w[r][1] - 1e-6 && n.beat < (w[r + 1]?.[0] ?? Infinity) - 1e-6);
};
const play = (ps: number[], t0: number): PlayedNote[] => ps.map((p, i) => ({ pitch: p, on: t0 + i * 500, off: t0 + i * 500 + 300, vel: 64 }));

describe('a free echo round: its own key, its own result', () => {
  it('every round call (as the screen plays it) opens with the key lead-in', () => {
    const rs = echoRounds(d);
    expect(rs.length).toBe(4);
    rs.forEach((_, r) => {
      const c = echoCallOf(d, r)!;
      expect(c.listen!.notes[0].beat).toBe(0);
      expect(c.listen!.notes[0].midi.length).toBeGreaterThanOrEqual(3);
    });
  });
  it('a right round is right, a wrong note is not; any octave', () => {
    const r0 = play(ans(0).map((n) => n.pitch), 0);
    expect(echoRoundOk(d, 0, r0)).toBe(true);
    expect(echoRoundOk(d, 0, play(ans(0).map((n) => n.pitch + 12), 0))).toBe(true);
    const wrong = play(ans(0).map((n, i) => n.pitch + (i === 1 ? 1 : 0)), 0);
    expect(echoRoundOk(d, 0, wrong)).toBe(false);
    // round 1 after a round 0 miss: judged on its own groups
    const r1 = [...wrong, ...play(ans(1).map((n) => n.pitch), 10_000)];
    expect(echoRoundOk(d, 1, r1)).toBe(true);
  });
  it('the pause before the next round leaves time to read the result', () => {
    expect(ECHO_ROUND_PAUSE_MS).toBeGreaterThanOrEqual(1200);
  });
});
