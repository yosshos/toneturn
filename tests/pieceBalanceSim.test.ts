// The balanced-piece-practice simulation (scripts/measure-piece-balance.ts; .claude/docs-src/pedagogy/
// balanced-piece-practice.md §4/§6) stays compiling and running: a tiny run of each scheduler on the minuet.
// Measurement only — nothing here is app behaviour.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { fitLog, metricsOf, PieceLearner, PROFILES, resizePiece, runPolicy, shapeOf, type LogTake } from '../src/engine/measure/sim/pieceSim';
import { Bps } from '../src/engine/measure/sim/pieceBps';
import { mulberry32 } from '../src/engine/measure/sim/prng';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));

describe('piece balance simulation (tiny)', () => {
  it('the minuet shape: 16 units, its repeats share skills', () => {
    const sh = shapeOf(minuet, 140);
    expect(sh.units).toHaveLength(16);
    expect(sh.nSkills).toBeLessThan(sh.nBars);
    expect(sh.skill[16]).toBe(sh.skill[0]);
    expect(shapeOf(resizePiece(minuet, 32), 140, false).nSkills).toBe(32);
  });

  it('A (the coach), B and C each run two short days on the same learner and give finite metrics', () => {
    const sh = shapeOf(minuet, 140);
    for (const pol of ['A', 'B', 'C'] as const) {
      const learner = new PieceLearner(sh, mulberry32(7), PROFILES[2]);
      const r = runPolicy(pol, sh, learner, { days: 2, sessionSec: 4 * 60, bps: { openWhenAlone: true } });
      expect(r.recs.length).toBeGreaterThan(5);
      const m = metricsOf(r, 8, 2);
      expect(m.cleanRate).toBeGreaterThanOrEqual(0);
      expect(m.cleanRate).toBeLessThanOrEqual(1);
      expect(m.longestSpot).toBeGreaterThan(0);
      if (pol === 'C') expect(m.zoomsPerSession).toBe(0);
    }
  });

  it('the BPS estimate rises on clean takes and falls on a miss in one bar only', () => {
    const b = new Bps([{ from: 0, to: 3 }, { from: 4, to: 7 }], [0], 100);
    b.startSession(0, 600);
    const mu0 = b.est[1].mu;
    const notes = { 0: 4, 1: 4, 2: 4, 3: 4 };
    b.observe({ from: 0, to: 3, bpm: 60, ctx: false }, { barErrors: {}, barNotes: notes });
    expect(b.est[1].mu).toBeGreaterThan(mu0);
    const before = b.est.map((e) => e.mu);
    b.observe({ from: 0, to: 3, bpm: 60, ctx: false }, { barErrors: { 2: 3 }, barNotes: notes });
    expect(b.est[2].mu).toBeLessThan(before[2]);
    expect(b.est[0].mu).toBeGreaterThanOrEqual(before[0]);
  });

  it('the log fit runs on a tiny log', () => {
    const log: LogTake[] = [
      { at: '2026-12-01T10:00:00Z', chunk: 'c0', tempo: 70, acc: 1, clean: true },
      { at: '2026-12-01T10:01:00Z', chunk: 'c0', tempo: 80, acc: 0.8, clean: false, bar: 2 },
      { at: '2026-12-02T10:00:00Z', chunk: 'c0', tempo: 75, acc: 1, clean: true },
    ];
    const f = fitLog(log, { c0: [0, 3] }, 140, [0, 1, 2, 3], [0.04]);
    expect(f.c0).toHaveLength(4);
    expect(f.observed.every(Boolean)).toBe(true);
    expect(Number.isFinite(f.ll)).toBe(true);
  });
});
