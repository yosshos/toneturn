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

describe('fault 3: strong beats are judged however few notes land on them, in a take that counts (8 improvised bars or more)', () => {
  const t8 = takeOf('3u', 'f3');
  const g8 = t8.d.goal.stage!;
  /** Notes off the strong beats (beats 2 and 4 and an offbeat eighth), a few on strong beats at `strongAt` bars, each a scale note that is no chord tone. */
  const line = (t: typeof t8, strongAt: number[]): LNote[] => {
    const out: LNote[] = [];
    const at = t.d.goal.stage!.windows[0][0];
    for (let b = 0; b < t.bars; b++) for (const x of [1, 1.5, 3]) out.push({ beat: at + b * t.meter + x, dur: 0.5, midi: 72 });
    for (const b of strongAt) out.push({ beat: at + b * t.meter, dur: 0.5, midi: 74 });
    return out.sort((a, b) => a.beat - b.beat);
  };
  const strongFactor = (t: typeof t8, ls: LNote[]) => {
    const g = t.d.goal.stage!;
    const m = measureStage(g, t.bpm, toPlayed(ls, t.bpm), t.meter);
    return { m, f: stageFactors(m, g, t.bpm).find((x) => x.id === 'strong') };
  };
  it('the fixture: an 8-bar take of a Level 3 stage, notes on few strong beats', () => {
    expect(t8.bars).toBe(8);
    expect(g8.level).toBe(3);
    // D over C, Am, G ... 74 is no chord tone of bars 1, 2; two strong notes only
    const { m } = strongFactor(t8, line(t8, [0, 1]));
    expect(m.strong.of).toBe(2);
    expect(m.strong.ok).toBe(0);
  });
  it('fewer than four strong-beat notes, none a chord tone: the take does not keep the strong-beat rule', () => {
    const { f } = strongFactor(t8, line(t8, [0, 1]));
    expect(f).toBeTruthy();
    expect(f!.sev).toBeGreaterThan(1);
  });
  it('no note at all on a strong beat across 8 bars: not kept either, in words', () => {
    const { m, f } = strongFactor(t8, line(t8, []));
    expect(m.strong.of).toBe(0);
    expect(f).toBeTruthy();
    expect(f!.en).toMatch(/no note on a strong beat/i);
    expect(f!.he).toMatch(/פעמה חזקה/);
  });
  it('a few strong-beat notes that ARE chord tones keep it', () => {
    const t = takeOf('3u', 'f3');
    const ls = line(t, []).concat([{ beat: 0, dur: 0.5, midi: 72 }, { beat: 4, dur: 0.5, midi: 72 }]); // C over C, C over Am: both chord tones
    const { m, f } = strongFactor(t, ls.sort((a, b) => a.beat - b.beat));
    expect(m.strong.of).toBe(2);
    expect(m.strong.ok).toBe(2);
    expect(f).toBeUndefined();
  });
  it('a take under 8 improvised bars keeps the old floor (4 notes): the quick study of 4 bars at Level 3', () => {
    const t = takeOf('3q', 'f3');
    expect(t.bars).toBe(4);
    const a = strongFactor(t, line(t, [0]));
    expect(a.m.strong.of).toBe(1);
    expect(a.f).toBeUndefined();
    // four strong-beat notes, all wrong: judged, as before
    const b = strongFactor(t, line(t, [0, 1, 2, 3]));
    expect(b.m.strong.of).toBe(4);
    expect(b.f).toBeTruthy();
  });
});
