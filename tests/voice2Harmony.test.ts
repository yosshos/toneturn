// SPEC-VOICE-2 §4.7.4 (§7 stage 10d): Harmony entry — 2421–2425 (2422's content decided by the owner
// 2026-12-04). V2-HARM-1: the targets of `harmonyGen` are major or minor thirds or sixths only, on lines drawn by the
// rules (start on the tonic triad, end on the tonic, only major / minor / perfect melodic intervals). Also their place
// in v-harmony, the fresh line every session, and the hold grader of 2421.
import { describe, expect, it } from 'vitest';
import { DEFAULT_RANGE, gradeTake, HARMONY_VERTICALS, harmonyGatePitches, harmonyLine, itemAccompaniment, itemTargets, sessionHarmonyItem, synthHold, synthMelody, type HarmonyGen } from '../src/engine/vocal';
import { sessionEarItem } from '../src/engine/voiceEar';
import { familyOfRef, NEW_LEVEL_NAMES, STAGE10_RELEASE_AT, VOICE2_BUILT_SINCE, VOICE2_UNBUILT_AT_V2, vocalLevelByRef, voiceOrderV2 } from '../src/engine/voiceFamilies';
import { voiceAxisOf, voiceTierOf } from '../src/engine/voiceTier';
import { VOICE2_TIER_PLAN } from '../src/engine/voice2Placement';
import { BleedGate } from '../src/engine/bleed';

const BUILT = [2421, 2422, 2423, 2424, 2425];
const lvl = (n: number) => vocalLevelByRef(n)!;
const GENS: HarmonyGen[] = [{ gen: 2 }, { gen: 3, below: 3 }, { gen: 3, below: 6 }, { gen: 4 }];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
// natural minor only: no raised 6th / 7th in either voice (review fix 7)
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const pc = (x: number) => ((x % 12) + 12) % 12;

describe('V2-HARM-1: generated harmony targets are thirds or sixths only', () => {
  for (const g of GENS)
    it(`gen ${g.gen}${g.below ? ` below ${g.below}` : ''}: 500 seeds`, () => {
      const scale = g.gen === 4 ? MINOR : MAJOR;
      for (let seed = 1; seed <= 500; seed++) {
        const { melody, steps } = harmonyLine(seed, g);
        expect(steps.length).toBe(melody.length);
        expect(melody.length).toBe(7);
        steps.forEach((h, i) => {
          const v = Math.abs(h - melody[i]);
          expect(HARMONY_VERTICALS, `seed ${seed} note ${i}`).toContain(v);
          // the side the spec asks for: above (gen 2, 4) or below (gen 3), a sixth only when asked for
          if (g.gen === 3) {
            expect(h).toBeLessThan(melody[i]);
            expect(g.below === 6 ? [8, 9] : [3, 4]).toContain(v);
          } else {
            expect(h).toBeGreaterThan(melody[i]);
            expect([3, 4]).toContain(v);
          }
        });
        // diatonic: every note of both lines is in the key
        for (const x of [...melody, ...steps]) expect(scale, `seed ${seed}`).toContain(pc(x));
        // starts on a note of the tonic triad; ends on the tonic, or (a third below) on its 3rd or 5th so that the sung
        // part ends on the tonic triad too (review nit: it always ended on la)
        const triad = g.gen === 4 ? [0, 3, 7] : [0, 4, 7];
        expect(triad).toContain(pc(melody[0]));
        expect(g.gen === 3 && g.below === 3 ? [4, 7] : [0]).toContain(pc(melody[melody.length - 1]));
        expect(triad, `seed ${seed} sung end`).toContain(pc(steps[steps.length - 1]));
        // no run in one direction outlines a tritone in the sung part (review nit: B–A–G–F)
        for (let i = 0; i < steps.length; i++)
          for (let j = i + 2; j < steps.length; j++) {
            const run = steps.slice(i, j + 1);
            const mono = run.every((x, k) => k === 0 || Math.sign(x - run[k - 1]) === Math.sign(run[1] - run[0]));
            if (mono) expect(Math.abs(steps[j] - steps[i]), `seed ${seed}`).not.toBe(6);
          }
        // only major / minor / perfect melodic intervals, and the motion the generator asks for
        const leaps = melody.slice(1).map((m, i) => Math.abs(m - melody[i]));
        for (const l of leaps) expect(l).toBeGreaterThan(0);
        if (g.gen === 2) for (const l of leaps) expect(l).toBeLessThanOrEqual(2);
        if (g.gen === 3) for (const l of leaps) expect(l).toBeLessThanOrEqual(4);
        for (const l of leaps) expect(l).toBeLessThanOrEqual(7);
        for (const l of [...leaps, ...steps.slice(1).map((s, i) => Math.abs(s - steps[i]))]) expect([1, 2, 3, 4, 5, 7], `seed ${seed}`).toContain(l);
        // the sung part fits a small range (a sixth or less)
        expect(Math.max(...steps) - Math.min(...steps)).toBeLessThanOrEqual(9);
      }
    });

  it('gen 4 (review fix 7): over 1000 lines, no raised degree and no cross-relation between the voices', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const { melody, steps } = harmonyLine(seed, { gen: 4 });
      for (const x of [...melody, ...steps]) expect([9, 11], `seed ${seed}`).not.toContain(pc(x));
      for (let i = 1; i < melody.length; i++)
        for (const x of [pc(steps[i - 1]), pc(melody[i - 1])])
          for (const y of [pc(steps[i]), pc(melody[i])]) expect(Math.abs(x - y) === 1 && [8, 9, 10, 11].includes(x) && [8, 9, 10, 11].includes(y) && Math.min(x, y) % 2 === 0, `seed ${seed}`).toBe(false);
    }
  });

  it('gen 3 draws lines with skips; gen 4 lines with leaps past a third (not just steps)', () => {
    const big = (g: HarmonyGen, over: number) => Array.from({ length: 200 }, (_, k) => harmonyLine(k + 1, g).melody).filter((m) => m.slice(1).some((x, i) => Math.abs(x - m[i]) > over)).length;
    expect(big({ gen: 3, below: 3 }, 2)).toBeGreaterThan(50);
    expect(big({ gen: 4 }, 4)).toBeGreaterThan(30);
  });

  it('gen 1 (2421): the singer holds the tonic; the other voice moves by step above it', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { melody, steps, pre } = harmonyLine(seed, { gen: 1 });
      expect(steps).toEqual([0]);
      expect(melody.length).toBe(9);
      for (let i = 1; i < melody.length; i++) expect([1, 2]).toContain(Math.abs(melody[i] - melody[i - 1]));
      for (const m of melody) {
        expect(MAJOR).toContain(pc(m));
        expect(m).toBeGreaterThan(0);
        expect(m).toBeLessThanOrEqual(9);
      }
      expect([4, 7]).toContain(melody[0]);
      expect([4, 7]).toContain(melody[melody.length - 1]);
      expect(pre).toEqual([0, 4, 7]);
    }
  });

  it('gen 5 (2422, owner): the 5th held; the other voice moves between B, D, G above it (A) or E, G, C (B), diatonic', () => {
    // in C: held G = 7; (A) B4 D5 G5 = 11, 14, 19; (B) E4 G4 C5 = 4, 7, 12
    const SET = { A: [11, 14, 19], B: [4, 7, 12] } as const;
    for (const reading of ['A', 'B'] as const)
      for (let seed = 1; seed <= 300; seed++) {
        const { melody, steps, pre } = harmonyLine(seed, { gen: 5, reading });
        expect(steps).toEqual([7]);
        expect(melody.length).toBe(9);
        for (const m of melody) expect(SET[reading]).toContain(m);
        for (let i = 1; i < melody.length; i++) expect(melody[i]).not.toBe(melody[i - 1]);
        expect(melody[melody.length - 1]).toBe(reading === 'A' ? 19 : 12);
        for (const m of melody) expect(MAJOR).toContain(pc(m));
        // the melodic intervals are a minor third, a fourth or a minor sixth
        for (let i = 1; i < melody.length; i++) expect([3, 5, 8]).toContain(Math.abs(melody[i] - melody[i - 1]));
        // the tonic triad before the count-in, from the held 5th
        expect(pre).toEqual([-7, -3, 0]);
      }
  });

  it('2422 mixes both readings, 3+ items, and is graded like 2421 (a hold, the share held once)', () => {
    const items = lvl(2422).items;
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(new Set(items.map((it) => it.harmonyGen!.reading))).toEqual(new Set(['A', 'B']));
    for (const it of items) {
      expect(it.harmonyGen!.gen).toBe(5);
      const tg = itemTargets(it, DEFAULT_RANGE);
      expect(tg).toHaveLength(1);
      const full = gradeTake(it, synthHold(tg[0], { seconds: it.seconds - 1, jitter: 2 }), DEFAULT_RANGE);
      expect(full.score, it.id).toBeGreaterThanOrEqual(lvl(2422).pass);
      expect(gradeTake(it, synthHold(tg[0] - 2, { seconds: it.seconds - 1, jitter: 2 }), DEFAULT_RANGE).score, it.id).toBeLessThan(lvl(2422).pass);
      const half = gradeTake(it, synthHold(tg[0], { seconds: (it.seconds - 1) / 2, jitter: 2 }), DEFAULT_RANGE);
      expect(half.score, it.id).toBeLessThan(lvl(2422).pass);
      const held = half.metrics.find((m) => m.key === 'duration')!;
      expect(held.weight).toBe(0);
      expect(half.score, it.id).toBeCloseTo(full.score * held.score, 1);
    }
  });

  it('the tonic triad is played first (pre), from the first sung note; minor in gen 4', () => {
    const a = harmonyLine(7, { gen: 2 });
    expect(a.pre).toEqual([0, 4, 7].map((x) => x - a.steps[0]));
    const m = harmonyLine(7, { gen: 4 });
    expect(m.pre).toEqual([0, 3, 7].map((x) => x - m.steps[0]));
  });
});

describe('§4.7.4 the new Harmony levels', () => {
  it('built, in v-harmony in the planned order, Harmony axis, the planned tier, 3+ items, named in en + he, released', () => {
    const fam = familyOfRef(2421)!;
    expect(fam.id).toBe('v-harmony');
    expect(fam.refs).toEqual([2421, 2422, 201, 202, 2423, 2424, 203, 204, 2425, 1701, 205, 1702, 1703]);
    expect(voiceOrderV2('v-harmony').filter((r) => fam.refs.includes(r))).toEqual(fam.refs);
    for (const n of BUILT) {
      expect(voiceAxisOf(n)).toBe('harmony');
      expect(voiceTierOf(`vocal:${n}`), String(n)).toBe(VOICE2_TIER_PLAN[`vocal:${n}`]);
      expect(lvl(n).items.length).toBeGreaterThanOrEqual(3);
      for (const it of lvl(n).items) {
        expect(it.kind).toBe('harmony-line');
        expect(it.harmonyGen).toBeDefined();
        expect(itemAccompaniment(it, DEFAULT_RANGE)).toHaveLength(it.melody!.length);
      }
      expect(NEW_LEVEL_NAMES[n].en.length).toBeGreaterThan(3);
      expect(NEW_LEVEL_NAMES[n].he.length).toBeGreaterThan(3);
      expect(VOICE2_UNBUILT_AT_V2.has(n)).toBe(true);
      expect(VOICE2_BUILT_SINCE[n]).toBe(Math.floor(Date.parse(STAGE10_RELEASE_AT) / 1000).toString(36));
    }
    expect(lvl(2421).items.every((it) => it.harmonyGen!.gen === 1)).toBe(true);
    expect(lvl(2423).items.every((it) => it.harmonyGen!.gen === 2)).toBe(true);
    expect(new Set(lvl(2424).items.map((it) => it.harmonyGen!.below))).toEqual(new Set([3, 6]));
    expect(lvl(2425).items.every((it) => it.harmonyGen!.gen === 4)).toBe(true);
  });

  it('a fresh line every session (same id, tempo and difficulty), through the session hook', () => {
    const it = lvl(2423).items[0];
    const a = sessionEarItem(it, 11);
    const b = sessionEarItem(it, 12);
    expect(a.id).toBe(it.id);
    expect(a.bpm).toBe(it.bpm);
    expect(a.difficulty).toBe(it.difficulty);
    const lines = new Set(Array.from({ length: 20 }, (_, k) => JSON.stringify(sessionHarmonyItem(it, k + 1).melody)));
    expect(lines.size).toBeGreaterThan(5);
    expect(a.melody!.length).toBe(b.melody!.length);
  });

  it('graded: the right harmony sung in time passes; the melody sung instead fails', () => {
    for (const n of [2423, 2424, 2425])
      for (const it0 of lvl(n).items) {
        const it = sessionHarmonyItem(it0, 5);
        const tg = itemTargets(it, DEFAULT_RANGE);
        const beat = 60 / it.bpm!;
        expect(gradeTake(it, synthMelody(tg, beat), DEFAULT_RANGE).score, it.id).toBeGreaterThanOrEqual(lvl(n).pass);
        const mel = itemAccompaniment(it, DEFAULT_RANGE);
        expect(gradeTake(it, synthMelody(mel, beat), DEFAULT_RANGE).score, it.id).toBeLessThan(lvl(n).pass);
      }
  });

  it('2421: the tonic held through the line passes; a note a third off fails', () => {
    for (const it of lvl(2421).items) {
      const tg = itemTargets(it, DEFAULT_RANGE);
      expect(gradeTake(it, synthHold(tg[0], { seconds: it.seconds - 1, jitter: 2 }), DEFAULT_RANGE).score, it.id).toBeGreaterThanOrEqual(lvl(2421).pass);
      expect(gradeTake(it, synthHold(tg[0] + 4, { seconds: it.seconds - 1, jitter: 2 }), DEFAULT_RANGE).score, it.id).toBeLessThan(lvl(2421).pass);
      // a short hold (half the line) does not pass
      const full = gradeTake(it, synthHold(tg[0], { seconds: it.seconds - 1, jitter: 2 }), DEFAULT_RANGE);
      const half = gradeTake(it, synthHold(tg[0], { seconds: (it.seconds - 1) / 2, jitter: 2 }), DEFAULT_RANGE);
      expect(half.score, it.id).toBeLessThan(lvl(2421).pass);
      // review fix 8: the share held counts once — the half hold is the full hold's score times its held share
      const held = half.metrics.find((m) => m.key === 'duration')!;
      expect(held.weight).toBe(0);
      expect(half.score, it.id).toBeCloseTo(full.score * held.score, 1);
    }
  });
});

describe('review round 2 blocker: a held line passes without headphones', () => {
  // The gate hears the app's line through the speaker, the leak fluctuating 0.02–0.04 (its loudest, 0.04, is what the gate
  // learns; review round 3 N1: the 1.3x floor is exercised too). The singer holds the target at 1.5, 2 and 3 times that
  // leak. 2422 reading B also sounds the held 5th in the other voice: with the held note in the gate's list the correct
  // note was dropped (UNCLEAR) below 2.5 times the leak.
  const range = { low: 48, high: 72 };
  const gated = (it: ReturnType<typeof sessionHarmonyItem>, frames: ReturnType<typeof synthHold>) => {
    const gate = new BleedGate(harmonyGatePitches(it, range));
    for (let i = 0; i < 40; i++) gate.calibrate({ t: i / 50, hz: 440, confidence: 0.9, rms: 0.02 + (0.02 * ((i * 7) % 11)) / 10 });
    gate.finishCalibration();
    return gradeTake(it, frames.map((f) => gate.pass(f)), range);
  };
  for (const ref of [2421, 2422])
    for (const it0 of lvl(ref).items)
      it(`${it0.id} ${it0.harmonyGen?.reading ?? ''}: held at 1.5x, 2x and 3x the leak passes; the leak alone does not`, () => {
        const it1 = sessionHarmonyItem(it0, 777);
        const held = itemTargets(it1, range)[0];
        const line = (it1.melody!.length * 60) / it1.bpm!;
        for (const k of [1.5, 2, 3]) {
          const g = gated(it1, synthHold(held, { seconds: line, jitter: 2, rmsFrom: 0.04 * k }).map((f) => ({ ...f, t: f.t + 0.2 })));
          expect(g.unclear, `${k}x`).toBeFalsy();
          expect(g.score, `${k}x`).toBeGreaterThanOrEqual(lvl(ref).pass);
        }
        // silent singer: the microphone hears only the app (its own notes, the held one included, at leak level)
        const leakOnly = synthHold(held, { seconds: line, jitter: 2, rmsFrom: 0.03 }).map((f, i) => ({ ...f, t: f.t + 0.2, rms: 0.02 + (0.02 * ((i * 7) % 11)) / 10 }));
        const g0 = gated(it1, leakOnly);
        expect(!!g0.unclear || g0.score < lvl(ref).pass).toBe(true);
      });
  it('only hold levels leave the held note out of the gate', () => {
    const b = sessionHarmonyItem(lvl(2422).items[1], 777);
    expect(itemAccompaniment(b, range)).toContain(itemTargets(b, range)[0]);
    expect(harmonyGatePitches(b, range)).not.toContain(itemTargets(b, range)[0]);
    const by = sessionHarmonyItem(lvl(2423).items[0], 777);
    expect(harmonyGatePitches(by, range)).toEqual(itemAccompaniment(by, range));
  });
});
