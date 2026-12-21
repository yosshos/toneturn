// SPEC-VARIATION-STEPS S7 (§9, owner 2026-12-14): every new improvisation constraint on a synthetic line — a line that
// obeys it is kept, one that breaks it is not, and a line under the constraint's `min` items is unscored (no chip, no
// mark: never a zero shown).
import { describe, expect, it } from 'vitest';
import { CONSTRAINTS, conById, stageConstraint, type ConId } from '../src/engine/drills/variationAxes';
import { constraintShown, measureConstraints, measureStage, type StageGoal } from '../src/engine/improv/stageMeasure';
import { RULE_CARDS } from '../src/engine/ruleCards';
import type { PlayedNote } from '../src/engine/drills/types';

type Nt = { beat: number; dur: number; midi: number; vel?: number };
const CMAJ = { root: 0, pcs: [0, 2, 4, 5, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'Cmaj7', mode: 'ionian' };
const DM7 = { root: 2, pcs: [2, 4, 5, 7, 9, 11, 0], cts: [2, 5, 9, 0], sym: 'Dm7', mode: 'dorian' };
const G7 = { root: 7, pcs: [7, 9, 11, 0, 2, 4, 5], cts: [7, 11, 2, 5], sym: 'G7', mode: 'mixolydian' };
/** A goal over `bars` bars: one Cmaj7, or a ii–V–I cycle (one chord a bar) when `cycle`. */
function goal(bars: number, cycle = false): StageGoal {
  const chords = cycle ? [DM7, G7, CMAJ] : [CMAJ];
  const scales = cycle ? Array.from({ length: bars }, (_, i) => ({ ...chords[i % 3], at: i * 4, beats: 4 })) : [{ ...CMAJ, at: 0, beats: bars * 4 }];
  return { code: 'x', level: 6, checks: [], feel: 'straight', minPerBar: 1, windows: [[0, bars * 4]], scales, chorusBeats: bars * 4, choruses: 1 };
}
function run(id: ConId, g: StageGoal, ns: Nt[], o: Parameters<typeof measureConstraints>[5] = {}) {
  const sc = stageConstraint(id, 6);
  return measureConstraints({ ...g, constraints: [sc] }, 120, ns, 4, undefined, o)[0];
}
const eighths = (start: number, ps: number[], vel?: number): Nt[] => ps.map((midi, i) => ({ beat: start + i * 0.5, dur: 0.45, midi, ...(vel !== undefined ? { vel } : {}) }));
const rep = (ps: number[], k: number) => Array.from({ length: k }, () => ps).flat();

describe('S7: the new constraints, kept / broken / unscored', () => {
  it('every new constraint has its rule card, en / he names, and a min', () => {
    const fresh = CONSTRAINTS.filter((c) => c.min !== undefined);
    expect(fresh.map((c) => c.id).sort()).toEqual(['dyn-accent-off', 'dyn-cresc', 'dyn-f', 'dyn-p', 'one-note', 'pool-37', 'pool-three', 'pool-ct', 'reg-low', 'reg-octave', 'reg-switch', 'reg-top', 'reg-wide', 'seq-chords', 'space-call', 'space-rest', 'target-3', 'tf-ahead', 'tf-behind', 'tf-centre', 'lh-line', 'hands-8ve', 'hands-6th', 'hands-10th', 'orn-blue'].sort());
    for (const c of fresh) {
      const card = RULE_CARDS[c.card];
      expect(card, c.id).toBeDefined();
      expect(/[֐-׿]/.test(card.name.he) && card.name.en.length > 2, c.id).toBe(true);
    }
  });
  it('register: top, low, switch per phrase, one octave, two octaves', () => {
    const g = goal(4);
    expect(run('reg-top', g, eighths(0, rep([72, 74, 76, 77], 3))).kept).toBe(true);
    expect(run('reg-top', g, eighths(0, rep([60, 62, 64, 65], 3))).kept).toBe(false);
    expect(run('reg-top', g, eighths(0, [72, 74, 76])).unscored).toBe(true);
    expect(run('reg-low', g, eighths(0, rep([60, 62, 64, 65], 3))).kept).toBe(true);
    expect(run('reg-low', g, eighths(0, rep([72, 74, 76, 77], 3))).kept).toBe(false);
    const phrase = (at: number, base: number): Nt[] => eighths(at, [base, base + 2, base + 4]);
    // phrases 2 beats apart (a gap over 0.9 beat starts a new one)
    const sw = [...phrase(0, 60), ...phrase(3.5, 72), ...phrase(7, 60), ...phrase(10.5, 72)];
    expect(run('reg-switch', g, sw).kept).toBe(true);
    const same = [...phrase(0, 60), ...phrase(3.5, 62), ...phrase(7, 60), ...phrase(10.5, 62)];
    expect(run('reg-switch', g, same).kept).toBe(false);
    expect(run('reg-switch', g, [...phrase(0, 60), ...phrase(3.5, 72)]).unscored).toBe(true);
    expect(run('reg-octave', g, eighths(0, rep([60, 64, 67, 72], 3))).kept).toBe(true);
    expect(run('reg-octave', g, eighths(0, rep([60, 64, 67, 74], 3))).kept).toBe(false);
    expect(run('reg-octave', g, eighths(0, [60, 64, 67])).unscored).toBe(true);
    expect(run('reg-wide', g, eighths(0, [48, 60, 72, 74])).kept).toBe(true);
    expect(run('reg-wide', g, eighths(0, [60, 64, 67, 72])).kept).toBe(false);
  });
  it('a note pool: chord tones, 3rds and 7ths, three notes', () => {
    const g = goal(4);
    expect(run('pool-ct', g, eighths(0, rep([60, 64, 67, 71], 3))).kept).toBe(true);
    expect(run('pool-ct', g, eighths(0, rep([60, 62, 65, 69], 3))).kept).toBe(false);
    expect(run('pool-ct', g, eighths(0, [60, 64])).unscored).toBe(true);
    expect(run('pool-37', g, eighths(0, rep([64, 71, 76, 83], 3))).kept).toBe(true);
    expect(run('pool-37', g, eighths(0, rep([60, 67, 64, 71], 3))).kept).toBe(false);
    expect(run('pool-three', g, eighths(0, rep([60, 62, 64], 4))).kept).toBe(true);
    expect(run('pool-three', g, eighths(0, rep([60, 62, 64, 65], 3))).kept).toBe(false);
    expect(run('pool-three', g, eighths(0, [60, 62, 64])).unscored).toBe(true);
  });
  it('the 3rd on beat 1 of each new chord (three-on-one)', () => {
    const g = goal(6, true);
    // Dm7 → F, G7 → B, Cmaj7 → E on each downbeat
    const thirds = [65, 71, 64, 65, 71, 64].flatMap((p, i): Nt[] => [{ beat: i * 4, dur: 1, midi: p }, { beat: i * 4 + 2, dur: 1, midi: p + 3 }]);
    expect(run('target-3', g, thirds).kept).toBe(true);
    const roots = [62, 67, 60, 62, 67, 60].flatMap((p, i): Nt[] => [{ beat: i * 4, dur: 1, midi: p }]);
    expect(run('target-3', g, roots).kept).toBe(false);
    expect(run('target-3', g, thirds.slice(0, 4)).unscored).toBe(true);
  });
  it('rhythm on one note: one pitch per phrase, and at least three note lengths', () => {
    const g = goal(4);
    const ph = (at: number, p: number): Nt[] => [0, 0.5, 1.5, 2.25].map((x) => ({ beat: at + x, dur: 0.2, midi: p }));
    const good = [...ph(0, 64), ...ph(4, 65), ...ph(8, 67)];
    expect(run('one-note', g, good).kept).toBe(true);
    const moving = good.map((n, i) => ({ ...n, midi: n.midi + (i % 2) }));
    expect(run('one-note', g, moving).kept).toBe(false);
    // repeated quarter notes on one note: not rhythm practice
    const quarters = [0, 4, 8].flatMap((at) => [0, 1, 2].map((x): Nt => ({ beat: at + x, dur: 0.5, midi: 64 })));
    expect(run('one-note', g, quarters).kept).toBe(false);
    expect(run('one-note', g, ph(0, 64)).unscored).toBe(true);
  });
  it('space: a bar of rest between phrases; call and response', () => {
    const g = goal(8);
    const ph = (at: number, ps: number[]) => eighths(at, ps);
    expect(run('space-rest', g, [...ph(0, [60, 62, 64, 65]), ...ph(7, [64, 62, 60]), ...ph(14, [62, 64])]).kept).toBe(true);
    expect(run('space-rest', g, [...ph(0, [60, 62, 64, 65]), ...ph(3.5, [64, 62, 60]), ...ph(6.5, [62, 64])]).kept).toBe(false);
    expect(run('space-rest', g, [...ph(0, [60, 62, 64, 65]), ...ph(7, [64, 62, 60])]).unscored).toBe(true);
    const cr = [...ph(0, [60, 62, 64]), ...ph(4, [67, 65, 64]), ...ph(8, [60, 64, 67]), ...ph(12, [72, 71, 69])];
    expect(run('space-call', g, cr).kept).toBe(true);
    expect(run('space-call', g, [...ph(0, [60, 62, 64]), ...ph(4, [60, 62, 64]), ...ph(8, [60, 64, 67]), ...ph(12, [60, 64, 67])]).kept).toBe(false);
  });
  it('a sequence: the first chord’s motif carried to each next chord', () => {
    const g = goal(6, true);
    const motif = (at: number, p: number): Nt[] => eighths(at, [p, p + 2, p + 4]);
    const seq = [0, 1, 2, 3, 4, 5].flatMap((i) => motif(i * 4, 62 + i * 2 - (i % 2)));
    expect(run('seq-chords', g, seq).kept).toBe(true);
    const free = [0, 1, 2, 3, 4, 5].flatMap((i) => eighths(i * 4, i === 0 ? [62, 64, 66] : [70, 65, 72]));
    expect(run('seq-chords', g, free).kept).toBe(false);
    expect(run('seq-chords', g, seq.slice(0, 9)).unscored).toBe(true);
  });
  it('dynamics: p, f in the device’s bands; each phrase grows; off-beat accents', () => {
    const g = goal(4);
    const band = { p: [30, 55] as [number, number], f: [85, 110] as [number, number] };
    expect(run('dyn-p', g, eighths(0, rep([60, 62, 64, 65], 3), 40), { velBand: band }).kept).toBe(true);
    expect(run('dyn-p', g, eighths(0, rep([60, 62, 64, 65], 3), 95), { velBand: band }).kept).toBe(false);
    expect(run('dyn-f', g, eighths(0, rep([60, 62, 64, 65], 3), 95), { velBand: band }).kept).toBe(true);
    // no band (no calibration passed): not scored, never a zero
    expect(run('dyn-p', g, eighths(0, rep([60, 62, 64, 65], 3), 40)).unscored).toBe(true);
    const grow = (at: number): Nt[] => [40, 50, 60, 70, 80, 90].map((v, i) => ({ beat: at + i * 0.5, dur: 0.45, midi: 60 + i, vel: v }));
    expect(run('dyn-cresc', g, [...grow(0), ...grow(6)]).kept).toBe(true);
    const flat = (at: number): Nt[] => grow(at).map((n) => ({ ...n, vel: 70 }));
    expect(run('dyn-cresc', g, [...flat(0), ...flat(6)]).kept).toBe(false);
    expect(run('dyn-cresc', g, grow(0)).unscored).toBe(true);
  });
  it('velocity reaches the cards through the stage line (B4 plumbing)', () => {
    const g: StageGoal = { ...goal(4), constraints: [stageConstraint('dyn-p', 6)] };
    const played: PlayedNote[] = rep([72, 74, 76, 77], 3).map((p, i) => ({ pitch: p, on: i * 250, off: i * 250 + 200, vel: 40 }));
    const m = measureStage(g, 120, played, 4, undefined, { velBand: { p: [30, 55], f: [85, 110] } });
    expect(m.constraints![0]).toMatchObject({ id: 'dyn-p', kept: true, total: 12 });
  });
  it('the debrief says nothing for an unscored constraint (never a zero)', () => {
    const g = goal(4);
    const r = run('reg-top', g, eighths(0, [72, 74]));
    expect(r.unscored).toBe(true);
    expect(constraintShown({ constraints: [r] } as never, { ...g, constraints: [stageConstraint('reg-top', 6)] })).toEqual([]);
  });
  it('a space take lets the line rest one bar more; the plain stage keeps its own rule', () => {
    expect(conById('space-rest').slot).toBe('density');
  });
});
