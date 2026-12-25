// The four faults of the shared improvisation engine found on 2026-12-25 by two simulations that called the real measureStage
// (docs/research/classical-2026-12-25 ANSWER-5 §5, §8; docs/SPEC-CLASSICAL-SOLO.md §6.7). Each one is proved here: a take that
// the engine passed (or failed) wrongly, then judged rightly. The players are built by rule (tests/helpers/lineSim.ts), not music.
import { describe, expect, it } from 'vitest';
import { competent, judge, memoriser, rng, takeOf, toPlayed, type LNote } from './helpers/lineSim';
import { measureStage, sharedShare, stageFactors } from '../src/engine/improv/stageMeasure';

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

describe('fault 2: novelty is read note by note on the same beat and degree, not in runs of four notes', () => {
  const sm = async () => import('../src/engine/improv/stageMeasure');
  const clean = (t: ReturnType<typeof takeOf>, r: () => number): LNote[] => {
    for (let i = 0; i < 200; i++) {
      const L = competent(t, r, { longEnd: false });
      if (judge(t, L).ok) return L;
    }
    throw new Error('no clean take');
  };
  it('a clean take replayed with every 4th, 3rd note changed is named the same line; the unchanged replay too', async () => {
    const { stageLineRef, STAGE_LIMITS } = await sm();
    const r = rng(21);
    let named = 0;
    for (const k of [4, 3]) {
      for (let i = 0; i < 20; i++) {
        const t = takeOf('3u', `f2-${k}-${i}`, { minPerBar: 1 });
        const ref = clean(t, r);
        const L = memoriser(t, ref, k, r);
        const refs = [stageLineRef(t.d.goal.stage!, t.bpm, toPlayed(ref, t.bpm))];
        const m = measureStage({ ...t.d.goal.stage!, refs }, t.bpm, toPlayed(L, t.bpm), t.meter);
        expect(m.novelty!, `every ${k}th`).toBeGreaterThanOrEqual(STAGE_LIMITS.novelty);
        expect(judge(t, L, refs).ids).toContain('novelty');
        named++;
      }
    }
    expect(named).toBe(40);
    // the old read (runs of four notes) scored these lines near zero: it is gone from the novelty measure
    const t = takeOf('3u', 'f2-old', { minPerBar: 1 });
    const ref = clean(t, r);
    const L = memoriser(t, ref, 4, r);
    expect(sharedShare(L.map((n) => n.midi), ref.map((n) => n.midi))).toBeLessThan(0.1);
  });
  it('the same line a fifth up, in another key, is the same line; and a line moved off its beats is not', async () => {
    const { stageLineRef } = await sm();
    const c = takeOf('3d', '', { key: 0 });
    const f = takeOf('3d', '', { key: 7 });
    const line = (t: ReturnType<typeof takeOf>, up: number, shift = 0): LNote[] => {
      const ns: LNote[] = [];
      for (let b = 0; b < t.bars * 4; b++) ns.push({ beat: b + shift, dur: 0.9, midi: 60 + [0, 2, 4, 5, 7, 5, 4, 2][b % 8] + up + 12 * Math.floor((b % 16) / 8) });
      return ns;
    };
    const ref = stageLineRef(c.d.goal.stage!, c.bpm, toPlayed(line(c, 0), c.bpm));
    const mine = (t: ReturnType<typeof takeOf>, ls: LNote[]) => measureStage({ ...t.d.goal.stage!, refs: [ref] }, t.bpm, toPlayed(ls, t.bpm), t.meter).novelty!;
    expect(mine(c, line(c, 0))).toBe(1);
    // a transposition to G: the same degrees on the same beats
    expect(mine(f, line(f, 7 - 12))).toBeGreaterThanOrEqual(0.99);
    // the same notes half a beat later: not the same line
    expect(mine(c, line(c, 0, 0.5))).toBeLessThan(0.1);
  });
  it('only the last ten clean takes are compared; none: not judged; a short line: not judged', async () => {
    const { stageLineRef, STAGE_LIMITS } = await sm();
    const r = rng(33);
    const t = takeOf('3u', 'f2-ten', { minPerBar: 1 });
    const lines = Array.from({ length: 11 }, () => clean(t, r));
    const refs = lines.map((l) => stageLineRef(t.d.goal.stage!, t.bpm, toPlayed(l, t.bpm)));
    const g = { ...t.d.goal.stage!, refs };
    // lines[0] is the 11th take back: past the ten
    expect(measureStage(g, t.bpm, toPlayed(lines[0], t.bpm), t.meter).novelty!).toBeLessThan(STAGE_LIMITS.novelty);
    expect(measureStage(g, t.bpm, toPlayed(lines[10], t.bpm), t.meter).novelty!).toBe(1);
    expect(measureStage(t.d.goal.stage!, t.bpm, toPlayed(lines[0], t.bpm), t.meter).novelty).toBeNull();
    expect(measureStage(g, t.bpm, toPlayed(lines[10].slice(0, 5), t.bpm), t.meter).novelty).toBeNull();
  });
  it('a fresh take of a player who keeps the rules is rarely taken for a repeat of ten earlier ones', async () => {
    const { stageLineRef } = await sm();
    const r = rng(77);
    let alarms = 0;
    const n = 60;
    for (let i = 0; i < n; i++) {
      const t = takeOf('3u', `f2-fresh-${i}`, { minPerBar: 1 });
      const refs = Array.from({ length: 10 }, () => stageLineRef(t.d.goal.stage!, t.bpm, toPlayed(competent(t, r, { longEnd: false }), t.bpm)));
      if (judge(t, competent(t, r, { longEnd: false }), refs).ids.includes('novelty')) alarms++;
    }
    expect(alarms / n).toBeLessThan(0.05);
  });
});
