// SPEC-IMPROV-FOLD §14.3–§14.4 (owner 2026-12-20): a take where the right hand improvises and the left hand plays a bass line
// or voicings. The free left hand is graded as accompaniment (lhAccomp: chord tones or approaches on the strong beats, every
// chord voiced, time), never as more improvisation; a clean one is the take's LH part (the solo-piano also-credit, subAreas
// STEP_ALSO / alsoRecordsOf) and makes it a two-hand take (drillDifficulty's two-hand share). The transcript names the credit
// only when the engine gave it.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import { drillDifficulty } from '../src/engine/drills/events';
import { chartTakeSpec } from '../src/engine/improv/stageGen';
import { IMPROV_LEVELS } from '../src/engine/charts';
import { LH_ACCOMP, freeLhTake, lhAccomp } from '../src/engine/improv/lhAccomp';
import { lhTakeResult } from '../src/engine/alsoEvidence';
import { alsoCreditsOf, alsoRecordsOf } from '../src/engine/subAreas';
import type { CapturedNote, StageGoal } from '../src/engine/improv/stageMeasure';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

const DM7 = { root: 2, pcs: [2, 4, 5, 7, 9, 11, 0], cts: [2, 5, 9, 0], sym: 'Dm7', mode: 'dorian' };
const G7 = { root: 7, pcs: [7, 9, 11, 0, 2, 4, 5], cts: [7, 11, 2, 5], sym: 'G7', mode: 'mixolydian' };
const CMAJ = { root: 0, pcs: [0, 2, 4, 5, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'Cmaj7', mode: 'ionian' };
const CH = [DM7, G7, CMAJ, CMAJ];
const goal = (extra: Partial<StageGoal> = {}): StageGoal =>
  ({ code: 'x', level: 4, checks: [], feel: 'straight', minPerBar: 1, windows: [[0, 16]], scales: CH.map((c, i) => ({ ...c, at: i * 4, beats: 4 })), chorusBeats: 16, choruses: 1, ...extra }) as StageGoal;
const note = (beat: number, midi: number, hand: 'L' | 'R', dur = 0.9): CapturedNote => ({ beat, dur, midi, hand, rule: 'in', ct: false }) as CapturedNote;
// the right hand's line: a chord tone each beat, an octave and more above the left hand
const rh = Array.from({ length: 16 }, (_, b) => note(b, 72 + CH[Math.floor(b / 4)].cts[b % 4], 'R'));
// a walking line: root, 3rd, 5th, then a chromatic step into the next root (A♭ → G, C♯ → C)
const walk = [50, 53, 57, 56, 43, 47, 50, 49, 48, 52, 55, 57, 48, 52, 55, 51].map((m, b) => note(b, m, 'L'));
// shells on each bar's 1: Dm7 C–F, G7 B–F, Cmaj7 B–E, B–E
const shells = [
  [48, 53],
  [47, 53],
  [47, 52],
  [47, 52],
].flatMap((ps, bar) => ps.map((p) => note(bar * 4, p, 'L', 3.8)));

describe('§14.3 a free left hand is accompaniment, graded as accompaniment', () => {
  it('a walking bass line: chord tones on 1 and 3, every strong beat covered, in time → clean (the bass part)', () => {
    const a = lhAccomp(goal(), [...rh, ...walk], 120)!;
    expect(a).toMatchObject({ kind: 'line', part: 'bass', ok: true, fit: { ok: 8, of: 8 }, cover: { ok: 8, of: 8 }, timeMs: 0 });
    expect(a.worst).toBeUndefined();
  });
  it('near miss: the 4th of the chord on most strong beats (neither a chord tone nor an approach) → not clean, fit named', () => {
    const fixed = walk.map((n) => (n.beat % 2 === 0 && n.beat < 12 ? { ...n, midi: 36 + ((CH[Math.floor(n.beat / 4)].root + 5) % 12) } : n));
    const a = lhAccomp(goal(), [...rh, ...fixed], 120)!;
    expect(a.ok).toBe(false);
    expect(a.worst).toBe('fit');
    expect(a.fit.ok / a.fit.of).toBeLessThan(LH_ACCOMP.fit);
  });
  it('near miss: a bass line late off the grid (a sixth of a beat at ♩120 ≈ 83 ms) → time named', () => {
    const a = lhAccomp(goal(), [...rh, ...walk.map((n) => ({ ...n, beat: n.beat + 1 / 6 }))], 120)!;
    expect(a.ok).toBe(false);
    expect(a.worst).toBe('time');
    expect(a.timeMs).toBeGreaterThan(LH_ACCOMP.timeMs);
  });
  it('voicings: each in its scale with its 3rd or 7th, every chord voiced → clean (the chord part)', () => {
    const a = lhAccomp(goal(), [...rh, ...shells], 120)!;
    expect(a).toMatchObject({ kind: 'voicings', part: 'chord', ok: true, fit: { ok: 4, of: 4 }, cover: { ok: 3, of: 3 } });
  });
  it('near miss: a G7 shell with A♭ (out of G mixolydian) and no voicing on Cmaj7 → not clean', () => {
    const bad = shells.filter((n) => n.beat < 8).map((n) => (n.beat === 4 && n.midi === 53 ? { ...n, midi: 56 } : n));
    const a = lhAccomp(goal(), [...rh, ...bad], 120)!;
    expect(a.ok).toBe(false);
    expect(a.fit).toEqual({ ok: 1, of: 2 });
    expect(a.cover).toEqual({ ok: 2, of: 3 });
  });
  it('only a free left hand under a right-hand line: a written left hand (split) and the hand rules are not accompaniment', () => {
    expect(lhAccomp(goal({ split: 60 }), [...rh, ...walk], 120)).toBeNull();
    expect(freeLhTake(goal({ constraints: [{ id: 'hands-8ve', card: 'hands-8ve' }] as never }))).toBe(false);
    expect(lhAccomp(goal({ constraints: [{ id: 'lh-line', card: 'lh-line' }] as never }), [...rh, ...walk], 120)).toBeNull();
    expect(lhAccomp(goal(), walk, 120)).toBeNull(); // no right hand: the left hand is the line itself
  });
});

describe('§14.9 no credit under an improvisation; §14.4 the steps a comping hand credits', () => {
  const lv = IMPROV_LEVELS[0];
  const d: Drill = generate(chartTakeSpec(lv.n, 0));
  const g = d.goal.stage!;
  const bpm = d.startBpm;
  const ms = (b: number) => (b * 60000) / bpm;
  const at = (b: number) => g.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
  const take = (lhMidi: (b: number) => number): PlayedNote[] => {
    const out: PlayedNote[] = [];
    for (const [a, z] of g.windows)
      for (let b = Math.ceil(a); b < z; b++) {
        const s = at(b);
        out.push({ pitch: 72 + s.cts[b % s.cts.length], on: ms(b), off: ms(b + 0.45), vel: 70 });
        out.push({ pitch: lhMidi(b), on: ms(b), off: ms(b + 0.9), vel: 60 });
      }
    return out.sort((x, y) => x.on - y.on || x.pitch - y.pitch);
  };
  /** The result's left-hand row for a take that wrote its clean part now. */
  const creditOf = (m: ReturnType<typeof analyzeTake>) => {
    const log = Object.values(m.parts ?? {}).some(Boolean) ? [{ at: '2026-12-22T10:00:00.000Z', bpm, ...(m.parts?.bass ? { bass: true as const } : {}), ...(m.parts?.chord ? { chord: true as const } : {}) }] : [];
    return lhTakeResult(d, m, { wrote: log.length > 0, log, others: [] })?.credit;
  };
  // (owner 2026-12-22: Improvisation is the right hand's line. A free left hand counts where it has its role — Solo piano's
  // walking steps, tests/lhCompCredit.test.ts; under an improvisation it leaves the line and credits nothing)
  it('a chart take with a bass line under the solo, right or wrong: the line alone is measured, no part, no two-hand share', () => {
    expect(g.split).toBeUndefined();
    const alone = analyzeTake(d, bpm, take(() => -1).filter((p) => p.pitch >= 60));
    for (const lh of [(b: number) => 36 + at(b).root, (b: number) => 36 + ((at(b).root + 6) % 12)]) {
      const m = analyzeTake(d, bpm, take(lh));
      expect([m.compOut, m.lhAcc, m.twoHand]).toEqual([true, undefined, undefined]);
      expect([m.verdict, m.stage, m.improv, m.parts]).toEqual([alone.verdict, alone.stage, alone.improv, alone.parts]);
      expect(drillDifficulty(d, m)).toBe(drillDifficulty(d, alone));
      expect(creditOf(m)).toBeUndefined();
      // what he played is kept: the transcript shows it as the left hand, nothing of it marked
      const low = m.captured!.filter((n) => n.hand === 'L');
      expect(low.length).toBe(m.captured!.length / 2);
      expect(low.every((n) => n.rule === 'in')).toBe(true);
    }
  });
  it('a right-hand line alone: no part, no credit line', () => {
    const m = analyzeTake(d, bpm, take(() => -1).filter((p) => p.pitch >= 60));
    expect(m.lhAcc).toBeUndefined();
    expect(m.twoHand).toBeUndefined();
    expect(creditOf(m)).toBeUndefined();
  });
  it('the stage steps (Lines, Vocabulary) credit Bass by a clean bass part and LH harmony by a clean chord part', () => {
    const step = 'k-istage-1';
    expect(alsoCreditsOf(step).map((c) => c.sub)).toEqual(['bass', 'lhharmony']);
    expect(alsoRecordsOf(step, 3, { bass: true })).toEqual(['also:bass:k-istage-1:3']);
    expect(alsoRecordsOf(step, 3, { bass: false })).toEqual([]);
  });
});
