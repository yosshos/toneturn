// The four faults of the shared improvisation engine found on 2026-12-25 by two simulations that called the real measureStage
// (docs/research/classical-2026-12-25 ANSWER-5 §5, §8; docs/SPEC-CLASSICAL-SOLO.md §6.7). Each one is proved here: a take that
// the engine passed (or failed) wrongly, then judged rightly. The players are built by rule (tests/helpers/lineSim.ts), not music.
import { describe, expect, it } from 'vitest';
import { competent, judge, memoriser, PLAYERS, rng, takeOf, toPlayed, type LNote } from './helpers/lineSim';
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

describe('fault 1: the shape of the line is judged (a singing line, M1; one figure kept, M1b)', () => {
  /** A quarter-note line of the pitches given, from beat 0 of a take of `t`. */
  const qs = (t: ReturnType<typeof takeOf>, pitches: number[]): LNote[] => pitches.map((midi, i) => ({ beat: t.d.goal.stage!.windows[0][0] + i, dur: 0.9, midi }));
  const lineOf = (t: ReturnType<typeof takeOf>, pitches: number[]) => measureStage(t.d.goal.stage!, t.bpm, toPlayed(qs(t, pitches), t.bpm), t.meter).line;
  const t3 = takeOf('3u', 'f1');
  const walk = (n: number, lo = 62): number[] => Array.from({ length: n }, (_, i) => [0, 2, 4, 5, 7, 5, 4, 2][i % 8] + lo);

  it('the engine turns the singing line on from Level 1 for the improvised lines of the lines sub-area, and off where another rule owns the line', async () => {
    const { STAGES } = await import('../src/engine/improv/stageLadder');
    const { genImprovStage } = await import('../src/engine/improv/stageGen');
    const rule: Record<string, string | undefined> = {};
    STAGES.forEach((s, i) => (rule[s.code] = genImprovStage({ family: 'k-istage', kind: 'is-stage', key: 0, hands: 'RL', option: i } as never).goal.stage!.line));
    const steps = ['1b', '1c', '1d', '1u', '2c', '2q', '2u', '3c', '3d', '3q', '3u', '4a', '4b', '4c', '4d', '4e', '4q', '4u', '5a', '5b', '5d', '5e', '5q', '5u', '6a', '6c', '6d', '6e', '6f', '6g', '6u', '7b', '7c', '7d', '7u', '8a', '8e', '8f', '8u'];
    for (const s of STAGES) expect(rule[s.code], s.code).toBe(steps.includes(s.code) ? 'steps' : undefined);
    // none at Level 0; none under a rhythm card (1a 2a 2b 3a 3b 8c 8d), an arpeggio rule (7a 7e 7f 8b), a lick card (5c 6b) or in the vocabulary steps (v2-v8)
    for (const c of ['0a', '0b', '0c', '0u', '1a', '2a', '2b', '3a', '3b', '5c', '6b', '7a', '7e', '7f', '8b', '8c', '8d', 'v2', 'v5', 'v8']) expect(rule[c], c).toBeUndefined();
  });
  it('a chart take of the ladder (the block verdict) has no line rule', async () => {
    const { chartTakeSpec, genImprovStage } = await import('../src/engine/improv/stageGen');
    expect(genImprovStage(chartTakeSpec(4, 0)).goal.stage!.line).toBeUndefined();
  });
  it('random chord tones in quarters, and neighbouring chord tones in a tidy rhythm ending on the tonic, no longer pass', () => {
    const r = rng(3);
    let rnd = 0, near = 0, okRule = 0, okSlip = 0;
    const n = 40;
    for (let i = 0; i < n; i++) {
      const t = takeOf('3u', `f1-${i}`, { minPerBar: 1 });
      const a = judge(t, PLAYERS.randomCT(t, r));
      const b = judge(t, PLAYERS.tidyNearCT(t, r));
      if (a.ok) rnd++;
      else expect(a.ids).toContain('shape');
      if (b.ok) near++;
      else expect(b.ids).toContain('shape');
      if (judge(t, competent(t, r)).ok) okRule++;
      if (judge(t, competent(t, r, { slip: 0.05 })).ok) okSlip++;
    }
    expect(rnd).toBe(0);
    expect(near).toBe(0);
    // a player who keeps the rules still passes (the research's 95 percent), and with 5 percent wrong notes most takes do
    expect(okRule / n).toBeGreaterThanOrEqual(0.9);
    expect(okSlip / n).toBeGreaterThanOrEqual(0.8);
  });
  it('the measure: steps, leaps and what forgives them', () => {
    const ok = lineOf(t3, walk(32))!;
    expect(ok.kind).toBe('steps');
    expect(ok.ok).toBe(ok.of);
    expect(ok.of).toBeGreaterThanOrEqual(6);
    expect(ok.leaps).toBe(0);
    // a minor 6th (8 semitones) up then a step down: answered
    const p = walk(32);
    p[10] = 64; p[11] = 72; p[12] = 71; // E up to C (8), down a half step
    expect(lineOf(t3, p)!.leaps).toBe(0);
    // the same leap, then up again by a step: a fault
    p[12] = 74;
    expect(lineOf(t3, p)!.leaps).toBe(1);
    // an octave and a step, the move is over an octave: a fault whatever follows
    const big = walk(32);
    big[10] = 60; big[11] = 73; big[12] = 72;
    expect(lineOf(t3, big)!.leaps).toBe(1);
    // a leap of a 5th is no big leap (7 semitones)
    const fifth = walk(32);
    fifth[10] = 60; fifth[11] = 67; fifth[12] = 69;
    expect(lineOf(t3, fifth)!.leaps).toBe(0);
    // three notes of one chord (C, E, G over the C chord: E up to C is 8, then G): not a fault
    const chord = qs(t3, walk(32));
    chord[0] = { ...chord[0], midi: 64 }; chord[1] = { ...chord[1], midi: 72 }; chord[2] = { ...chord[2], midi: 67 };
    const m = measureStage(t3.d.goal.stage!, t3.bpm, toPlayed(chord, t3.bpm), t3.meter);
    expect(m.line!.leaps).toBe(0);
    // one fault is forgiven in 8 bars, two are not
    const two = walk(32);
    two[6] = 62; two[7] = 71; two[8] = 74; // 9 up, then up 3
    two[18] = 62; two[19] = 71; two[20] = 74;
    const lm = lineOf(t3, two)!;
    expect(lm.leaps).toBe(2);
    expect(lm.allowed).toBe(1);
    const F = (pp: number[]) => stageFactors(measureStage(t3.d.goal.stage!, t3.bpm, toPlayed(qs(t3, pp), t3.bpm), t3.meter), t3.d.goal.stage!, t3.bpm).filter((f) => f.id === 'shape');
    expect(F(walk(32))).toEqual([]);
    expect(F(two).length).toBe(1);
    expect(F(two)[0].en).toMatch(/2 big leaps/);
    // a line of thirds: no steps at all
    const thirds = Array.from({ length: 32 }, (_, i) => [60, 64, 67, 64][i % 4] + (i % 8 > 3 ? 12 : 0) - 12 * (i % 8 > 3 ? 1 : 0));
    const fs = F(thirds);
    expect(fs.length).toBeGreaterThan(0);
    expect(fs[0].en).toMatch(/A singing line: none of your \d+ moves is a step/);
    expect(fs[0].en).not.toMatch(/\b0\b/);
    expect(fs[0].he).toMatch(/קו שר/);
  });
  it('a leap after a rest is a new phrase, not a move; a repeated note is no move; under six moves it is not judged', () => {
    const base = qs(t3, walk(32));
    // a rest of a bar between two phrases, with a 9-semitone jump across it
    const gap = base.map((n, i) => (i < 12 ? n : { ...n, beat: n.beat + 4, midi: n.midi + 9 }));
    expect(measureStage(t3.d.goal.stage!, t3.bpm, toPlayed(gap, t3.bpm), t3.meter).line!.leaps).toBe(0);
    const same = Array.from({ length: 32 }, () => 67);
    expect(lineOf(t3, same)!.of).toBe(0);
    expect(stageFactors(measureStage(t3.d.goal.stage!, t3.bpm, toPlayed(qs(t3, same), t3.bpm), t3.meter), t3.d.goal.stage!, t3.bpm).some((f) => f.id === 'shape')).toBe(false);
  });
  it('not judged in a take that does not count: two-bar answers, a quick study, a take of one 4-bar window', () => {
    const leaps = Array.from({ length: 32 }, (_, i) => [60, 72, 62, 74][i % 4]);
    for (const code of ['1c', '1b', '3q']) {
      const t = takeOf(code, 'f1');
      const g = t.d.goal.stage!;
      expect(g.line, code).toBe('steps');
      const ls = t.d.goal.stage!.windows.flatMap(([a, z]) => Array.from({ length: Math.floor(z - a) }, (_, i) => ({ beat: a + i, dur: 0.9, midi: leaps[i % 4] })));
      const m = measureStage(g, t.bpm, toPlayed(ls, t.bpm), t.meter);
      expect(m.scored, code).toBe(false);
      expect(m.line, code).toBeNull();
      expect(stageFactors(m, g, t.bpm).some((f) => f.id === 'shape'), code).toBe(false);
    }
  });
  it('the take names the condition: the pass lines of a stage with the rule say it, and one without do not', async () => {
    const { passLines } = await import('../src/engine/improv/stageTask');
    expect(passLines(t3.d).some((x) => x.id === 'shape' && /singing line/.test(x.en) && /קו שר/.test(x.he))).toBe(true);
    expect(passLines(takeOf('1c', 'f1').d).some((x) => x.id === 'shape')).toBe(false);
    expect(passLines(takeOf('2b', 'f1').d).some((x) => x.id === 'shape')).toBe(false);
  });
  it('one figure kept (M1b): the same rhythm and shape on chord tones in every body bar passes; random chord tones do not', () => {
    const t = takeOf('3u', 'f1b', { minPerBar: 1 });
    const g = { ...t.d.goal.stage!, line: 'figure' as const };
    const sc = g.scales;
    const ct = (b: number): number[] => { const s = sc.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6)!; return Array.from({ length: 25 }, (_, i) => 60 + i).filter((m) => s.cts.includes(m % 12)); };
    const figure: LNote[] = [];
    for (let b = 0; b < 8; b++) {
      if (b === 7) { figure.push({ beat: 28, dur: 4, midi: 72 }); continue; }
      const c = ct(b * 4);
      // up, up, down: the third, fourth and fifth chord tones of the chord from middle C, then the fourth
      figure.push(...[2, 3, 4, 3].map((k, i) => ({ beat: b * 4 + i, dur: 0.9, midi: c[k] })));
    }
    const run = (ls: LNote[]) => measureStage(g, t.bpm, toPlayed(ls, t.bpm), t.meter);
    const m = run(figure);
    expect(m.line!.kind).toBe('figure');
    // bars 2, 3, 5, 6, 7 are the body (bar 4 and the last are cadence bars)
    expect(m.line!.of).toBe(5);
    expect(m.line!.ok).toBe(5);
    expect(stageFactors(m, g, t.bpm).some((f) => f.id === 'shape')).toBe(false);
    const r = rng(2);
    const random = run(PLAYERS.randomCT(t, r));
    expect(stageFactors(random, g, t.bpm).some((f) => f.id === 'shape')).toBe(true);
    // a bar of another rhythm costs it only when under 75 percent are kept: two of five bars changed fails
    const broken = figure.map((n) => (n.beat >= 4 && n.beat < 12 ? { ...n, beat: n.beat + (n.beat % 2 ? 0.5 : 0) } : n));
    expect(run(broken).line!.ok).toBeLessThanOrEqual(3);
    expect(stageFactors(run(broken), g, t.bpm).some((f) => f.id === 'shape')).toBe(true);
  });
});
