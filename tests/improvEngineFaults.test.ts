// The four faults of the shared improvisation engine found on 2026-12-25 by two simulations that called the real measureStage
// (docs/research/classical-2026-12-25 ANSWER-5 §5, §8; docs/SPEC-CLASSICAL-SOLO.md §6.7). Each one is proved here: a take that
// the engine passed (or failed) wrongly, then judged rightly. The players are built by rule (tests/helpers/lineSim.ts), not music.
import { describe, expect, it } from 'vitest';
import { competent, judge, rng, takeOf, toPlayed, type LNote } from './helpers/lineSim';
import { measureStage, stageFactors } from '../src/engine/improv/stageMeasure';

describe('fault 4: a long final note does not fail minPerBar', () => {
  it('a line that holds the tonic in the last bar passes a stage of 2 notes a bar', () => {
    const r = rng(5);
    let held = 0;
    for (let i = 0; i < 30; i++) {
      const t = takeOf('3u', `f4-${i}`);
      expect(t.d.goal.stage!.minPerBar).toBeGreaterThanOrEqual(2);
      const L = competent(t, r);
      const last = L[L.length - 1];
      expect(last.dur).toBeGreaterThanOrEqual(2);
      if (judge(t, L).ok) held++;
    }
    expect(held).toBe(30);
  });
  it('only the last bar is exempt, and only for a long note: a thin bar elsewhere, or a last bar of one short note, still fails', () => {
    const t = takeOf('3u', 'f4-x');
    const L = competent(t, rng(9));
    const m = (ls: LNote[]) => measureStage(t.d.goal.stage!, t.bpm, toPlayed(ls, t.bpm), t.meter);
    expect(m(L).thinBars).toBe(0);
    // bar 3 held as one long note: a thin bar
    const thin = [...L.filter((n) => n.beat < 8 || n.beat >= 12), { beat: 8, dur: 4, midi: 67 }].sort((a, b) => a.beat - b.beat);
    expect(m(thin).thinBars).toBe(1);
    expect(m(thin).thinAt).toEqual([3]);
    // the last bar as one note of a quarter: thin
    const shortEnd = [...L.filter((n) => n.beat < 28), { beat: 28, dur: 1, midi: 72 }];
    expect(m(shortEnd).thinBars).toBe(1);
    // the last bar empty: thin
    expect(m(L.filter((n) => n.beat < 28)).thinBars).toBe(1);
    expect(stageFactors(m(shortEnd), t.d.goal.stage!, t.bpm).some((f) => f.id === 'thin')).toBe(true);
  });
});
