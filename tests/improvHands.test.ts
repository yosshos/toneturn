// SPEC-IMPROV-FOLD §14.1 (owner 2026-12-20): the hand rule cards — improvise with the LEFT hand, and the same line in both
// hands an octave, a sixth or a tenth apart (note pairs: onsets together, the interval; the sixth and tenth counted inside
// the chord's scale, never a fixed semitone count). Kept / broken / unscored, where each opens, never under a split, the
// hands the transcript reads, and each card's two-bar example passing its own checker.
import { soloSpec } from './helpers/stagePerfect';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import { HAND_CONS, axisDrill, conById, conFits, constraintsFor, pickableRules, stageConstraint, type ConId } from '../src/engine/drills/variationAxes';
import { classifyNotes, measureConstraints, type StageGoal } from '../src/engine/improv/stageMeasure';
import { cardKept, checkCard, diatonicSteps, handsPairOk, RULE_CARDS } from '../src/engine/ruleCards';
import { exampleKey, ruleExample } from '../src/engine/improv/ruleExample';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

type Nt = { beat: number; dur: number; midi: number };
const DM7 = { root: 2, pcs: [2, 4, 5, 7, 9, 11, 0], cts: [2, 5, 9, 0], sym: 'Dm7', mode: 'dorian' };
const G7 = { root: 7, pcs: [7, 9, 11, 0, 2, 4, 5], cts: [7, 11, 2, 5], sym: 'G7', mode: 'mixolydian' };
const CMAJ = { root: 0, pcs: [0, 2, 4, 5, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'Cmaj7', mode: 'ionian' };
// C harmonic minor over a G7(b9): the shown scale decides the sixth's size, not a semitone count
const G7HM = { root: 7, pcs: [7, 8, 11, 0, 2, 3, 5], cts: [7, 11, 2, 5], sym: 'G7♭9', mode: 'phrygian-dominant' };
function goal(chords: (typeof DM7)[], split?: number): StageGoal {
  const bars = 4;
  return { code: 'x', level: 6, checks: [], feel: 'straight', minPerBar: 1, windows: [[0, bars * 4]], scales: Array.from({ length: bars }, (_, i) => ({ ...chords[i % chords.length], at: i * 4, beats: 4 })), chorusBeats: bars * 4, choruses: 1, ...(split !== undefined ? { split } : {}) };
}
const run = (id: ConId, g: StageGoal, ns: Nt[]) => measureConstraints({ ...g, constraints: [stageConstraint(id, 6)] }, 120, ns, 4)[0];
const eighths = (ps: number[], at = 0): Nt[] => ps.map((midi, i) => ({ beat: at + i * 0.5, dur: 0.45, midi }));
/** The line with the left hand's note under each one. */
const pairs = (line: number[], below: (p: number, beat: number) => number): Nt[] => eighths(line).flatMap((n) => [{ ...n, midi: below(n.midi, n.beat) }, n]);
const stageDrill = (code: string): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  const st = STAGES[i];
  return generate({ family: 'k-istage', kind: 'is-stage', hands: st.lh === 'none' ? 'R' : 'RL', option: i, key: 0, tempo: st.tempo[0], ...(st.mode === 'minor' ? { minor: true } : {}) } as DrillSpec);
};
/** A seven-note scale's step below: the note `steps` scale steps under `p`. */
const stepsBelow = (p: number, steps: number, pcs: number[]) => {
  let q = p;
  for (let k = 0; k < steps; ) if (pcs.includes((((--q % 12) + 12) % 12))) k++;
  return q;
};

/** The stage with its comping hand (Solo piano's row). */
const soloDrill = (code: string): Drill => generate(soloSpec(stageDrill(code).spec));

describe('the left-hand line (lh-line)', () => {
  const g = goal([DM7, G7]);
  it('kept: single notes from middle C down; broken: the line above middle C, or chords; unscored under 8 notes', () => {
    expect(run('lh-line', g, eighths([48, 50, 52, 53, 55, 57, 55, 53, 52, 50]))).toMatchObject({ kept: true });
    expect(run('lh-line', g, eighths([62, 64, 65, 67, 69, 67, 65, 64, 62, 60])).kept).toBe(false);
    const chords = eighths([48, 50, 52, 53, 55, 57, 55, 53, 52, 50]).flatMap((n) => [n, { ...n, midi: n.midi + 4 }]);
    expect(run('lh-line', g, chords).kept).toBe(false);
    expect(run('lh-line', g, eighths([48, 50, 52])).unscored).toBe(true);
  });
  it('the transcript reads a left-hand-line take as the left hand (no split: the register decides)', () => {
    const gg = { ...g, constraints: [stageConstraint('lh-line', 6)] };
    const c = classifyNotes(gg, eighths([48, 50, 52, 53, 55, 57]));
    expect(c.every((n) => n.hand === 'L')).toBe(true);
  });
});

describe('the same line in both hands (hands-8ve, hands-6th, hands-10th)', () => {
  const g = goal([DM7, G7, CMAJ]);
  const line = [72, 74, 76, 77, 79, 77, 76, 74, 72, 71];
  const scaleAt = (beat: number) => g.scales.find((s) => beat >= s.at && beat < s.at + s.beats)!.pcs;
  it('octave: every onset a pair 12 apart (two octaves too); a 7th or a single note is a miss', () => {
    expect(run('hands-8ve', g, pairs(line, (p) => p - 12)).kept).toBe(true);
    expect(run('hands-8ve', g, pairs(line, (p) => p - 24)).kept).toBe(true);
    expect(run('hands-8ve', g, pairs(line, (p) => p - 11)).kept).toBe(false);
    expect(run('hands-8ve', g, eighths(line)).kept).toBe(false);
  });
  it('sixth: counted inside the scale over the chord — major or minor as the scale gives (8 and 9 semitones both pass)', () => {
    const six = pairs(line, (p, b) => stepsBelow(p, 5, scaleAt(b)));
    const sizes = new Set(six.filter((_, i) => i % 2 === 0).map((n, k) => six[2 * k + 1].midi - n.midi));
    expect([...sizes].sort()).toEqual([8, 9]);
    expect(run('hands-6th', g, six).kept).toBe(true);
    // a fixed major sixth (9 semitones) everywhere: half the pairs leave the scale (near miss)
    expect(run('hands-6th', g, pairs(line, (p) => p - 9)).kept).toBe(false);
    // a fifth is not a sixth
    expect(run('hands-6th', g, pairs(line, (p, b) => stepsBelow(p, 4, scaleAt(b)))).kept).toBe(false);
  });
  it('tenth: nine scale steps (an octave and a third); a twelfth or an octave is a miss', () => {
    expect(run('hands-10th', g, pairs(line, (p, b) => stepsBelow(p, 9, scaleAt(b)))).kept).toBe(true);
    expect(run('hands-10th', g, pairs(line, (p) => p - 12)).kept).toBe(false);
    expect(run('hands-10th', g, pairs(line, (p, b) => stepsBelow(p, 11, scaleAt(b)))).kept).toBe(false);
  });
  it('the shown scale decides the sixth (C harmonic minor over G7): counted in steps, never by semitones', () => {
    expect(diatonicSteps(64, 71, G7HM.pcs)).toBeNull(); // E is not in C harmonic minor
    expect(handsPairOk(62, 71, 'sixth', G7HM.pcs)).toBe(true); // D under B: 5 steps, a major sixth
    expect(handsPairOk(59, 67, 'sixth', G7HM.pcs)).toBe(true); // B under G: 5 steps, a minor sixth
    expect(handsPairOk(63, 71, 'sixth', G7HM.pcs)).toBe(false); // E♭ under B: 8 semitones, but 4 steps (an augmented 5th)
    expect(handsPairOk(64, 71, 'sixth', G7HM.pcs)).toBe(false); // E is outside the scale
  });
  it('together within the window: 50 ms apart is a pair, 120 ms is two onsets (a miss)', () => {
    const beat = (ms: number) => (ms / 1000) * 2; // 120 bpm
    const late = (ms: number) => eighths(line).flatMap((n) => [{ ...n, midi: n.midi - 12 }, { ...n, beat: n.beat + beat(ms) }]);
    expect(run('hands-8ve', g, late(50)).kept).toBe(true);
    expect(run('hands-8ve', g, late(120)).kept).toBe(false);
  });
  it('the transcript reads each pair: the lower note the left hand', () => {
    const gg = { ...g, constraints: [stageConstraint('hands-8ve', 6)] };
    const c = classifyNotes(gg, pairs(line.slice(0, 4), (p) => p - 12));
    expect(c.map((n) => n.hand).join('')).toBe('LRLRLRLR');
  });
});

describe('where the hand rules open (spec §14.2)', () => {
  it('the left-hand line from L3, octaves from L4, sixths and tenths from L5; every one a card with he / en names', () => {
    expect(HAND_CONS.map((id) => [id, conById(id).from])).toEqual([['lh-line', 3], ['hands-8ve', 4], ['hands-6th', 5], ['hands-10th', 5]]);
    for (const id of HAND_CONS) {
      const c = RULE_CARDS[conById(id).card];
      expect(/[֐-׿]/.test(c.name.he) && /[֐-׿]/.test(c.how.he) && c.name.en.length > 3).toBe(true);
      expect(c.name.he.includes('דרגה')).toBe(false);
    }
  });
  it('open by level; never on a quick study (its given bars are written)', () => {
    const at = (level: number, checks: string[] = []) => constraintsFor({ level, split: 60, checks }, { harris: false, licks: true, acquired: true }).map((c) => c.id).filter((id) => HAND_CONS.includes(id));
    expect(at(2)).toEqual([]);
    expect(at(3)).toEqual(['lh-line']);
    expect(at(4)).toEqual(['lh-line', 'hands-8ve']);
    expect(at(5)).toEqual(['lh-line', 'hands-8ve', 'hands-6th', 'hands-10th']);
    expect(at(6, ['given', 'contGap'])).toEqual([]);
  });
  it("a hand rule's take lays out the stage's written left hand (notes, chord sets, split): the left hand is free", () => {
    const d = soloDrill('5a');
    expect(d.goal.stage!.split).toBeDefined();
    expect(d.notes.some((n) => n.hand === 'L')).toBe(true);
    for (const id of HAND_CONS) {
      const x = axisDrill(d, { kind: 'con', id })!;
      expect(x.goal.stage!.split, id).toBeUndefined();
      // (every note is the line: undefined graded each one as a wrong note of a written part that is not there)
      expect(x.freeAbove, id).toBe(0);
      expect(x.goal.chordSets, id).toBeUndefined();
      expect(x.notes.some((n) => n.hand === 'L'), id).toBe(false);
      expect(x.itemId).toBe(`${d.itemId}:con-${id}`);
    }
    // the plain stage keeps its left hand
    expect(d.notes.some((n) => n.hand === 'L')).toBe(true);
  });
  it("the picker lists them at the level; the left hand's line never with a texture, both hands never with a register rule", () => {
    const ids = pickableRules(stageDrill('5a'), { licks: true, acquired: true });
    for (const id of HAND_CONS) expect(ids, id).toContain(id);
    expect(conFits(conById('lh-line'), conById('dyad-3rds'))).toBe(false);
    expect(conFits(conById('lh-line'), conById('steps'))).toBe(true);
    expect(conFits(conById('hands-8ve'), conById('reg-top'))).toBe(false);
    expect(conFits(conById('hands-8ve'), conById('density'))).toBe(true);
  });
});

describe('each hand rule has its example (two bars, another key, kept by its own checker)', () => {
  for (const id of HAND_CONS)
    it(id, () => {
      const card = conById(id).card;
      for (const key of [0, 5, 10]) {
        const ex = ruleExample(card, key);
        expect(ex, `${card} ${key}`).not.toBeNull();
        expect(ex!.key).toBe(exampleKey(key));
        expect(cardKept(card, checkCard(card, { notes: ex!.notes, spans: ex!.spans, meter: 4, bpm: ex!.bpm }))).toBe(true);
        if (id === 'lh-line') expect(Math.max(...ex!.notes.map((n) => n.midi))).toBeLessThanOrEqual(60);
        else expect(ex!.notes.length % 2).toBe(0);
      }
    });
});
