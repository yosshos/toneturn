import { describe, expect, it } from 'vitest';
import { flexJudge, flexTiming } from '../src/engine/piece/rubato';

// 4 bars of 4/4, eighth notes in the right hand + a bass note each beat
const exp = (bars = 4) => {
  const out: { beat: number; pitch: number }[] = [];
  for (let b = 0; b < bars * 4; b += 0.5) out.push({ beat: b, pitch: 60 + ((b * 2) % 7) });
  for (let b = 0; b < bars * 4; b++) out.push({ beat: b, pitch: 48 });
  return out;
};
/** Play `exp` with a time map beat → ms. */
const perform = (e: { beat: number; pitch: number }[], tOf: (beat: number) => number, noise = (_i: number) => 0) => e.map((n, i) => ({ pitch: n.pitch, on: tOf(n.beat) + noise(i) }));
const steady = (bpm: number) => (b: number) => (b * 60000) / bpm;
/** A ritardando over the last `over` beats from `bpm` to `to`. */
const rit = (bpm: number, to: number, total: number, over: number) => (b: number) => {
  const start = total - over;
  if (b <= start) return (b * 60000) / bpm;
  // integrate the tempo falling linearly
  let t = (start * 60000) / bpm;
  const steps = 200;
  const d = (b - start) / steps;
  for (let k = 0; k < steps; k++) {
    const x = start + (k + 0.5) * d;
    const tempo = bpm + ((to - bpm) * (x - start)) / over;
    t += (d * 60000) / tempo;
  }
  return t;
};
// small deterministic "human" noise (±8 ms)
const human = (i: number) => ((i * 7919) % 17) - 8;

describe('flexible timing (rubato-aware)', () => {
  it('a steady take is clean', () => {
    const r = flexJudge(exp(), perform(exp(), steady(80), human), 80, { end: 15 });
    expect(r.acc).toBe(1);
    expect(r.ok).toBe(true);
    expect(r.hesitations).toEqual([]);
  });

  it('a ritardando into the cadence is accepted (it would leave the strict grid)', () => {
    const tOf = rit(80, 48, 16, 4);
    // the last note sits far behind the grid: more than a quarter beat
    expect(tOf(15) - steady(80)(15)).toBeGreaterThan(0.25 * 750);
    const r = flexJudge(exp(), perform(exp(), tOf, human), 80, { end: 15 });
    expect(r.acc).toBe(1);
    expect(r.ok).toBe(true);
    expect(r.curve[r.curve.length - 1].bpm).toBeLessThan(70);
  });

  it('a gentle push and pull through the phrase is accepted', () => {
    // tempo swings smoothly ±10 % over 8 beats
    const tOf = (b: number) => (b * 60000) / 80 + 60 * Math.sin((b * Math.PI) / 4);
    const r = flexJudge(exp(), perform(exp(), tOf, human), 80, { end: 15 });
    expect(r.ok).toBe(true);
  });

  it('uneven notes (jitter) are flagged', () => {
    const shaky = (i: number) => (((i * 104729) % 23) - 11) * 9; // ±100 ms scatter
    const r = flexJudge(exp(), perform(exp(), steady(80), shaky), 80, { end: 15 });
    expect(r.ok).toBe(false);
    expect(r.why).toBe('jitter');
  });

  it('a stop before a hard bar is a hesitation; the same breath at a phrase start is not', () => {
    const wait = (b: number) => steady(80)(b) + (b >= 8 ? 700 : 0);
    const r = flexJudge(exp(), perform(exp(), wait, human), 80, { end: 15 });
    expect(r.hesitations).toEqual([8]);
    expect(r.ok).toBe(false);
    expect(r.why).toBe('hesitation');
    const atPhrase = flexJudge(exp(), perform(exp(), wait, human), 80, { end: 15, boundaries: [8] });
    expect(atPhrase.hesitations).toEqual([]);
    expect(atPhrase.ok).toBe(true);
  });

  it('far too slow for the task tempo is not clean', () => {
    const r = flexJudge(exp(), perform(exp(), steady(60), human), 80, { end: 15 });
    expect(r.tempoOk).toBe(false);
    expect(r.why).toBe('slow');
  });

  it('missed and wrong notes lower the accuracy', () => {
    const e = exp();
    const pl = perform(e, steady(80)).filter((_, i) => i % 10 !== 0);
    pl.push({ pitch: 99, on: 1000 });
    const r = flexJudge(e, pl, 80, { end: 15 });
    expect(r.acc).toBeLessThan(0.95);
    expect(r.match.filter((x) => x === null).length).toBeGreaterThan(0);
  });

  it('few onsets: nothing to judge, timing passes', () => {
    expect(flexTiming([{ beat: 0, t: 0 }, { beat: 1, t: 700 }], 80).ok).toBe(true);
  });
});
