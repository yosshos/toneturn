// Owner 2026-12-14: time feel (`place`, ahead / behind / on the beat) is a general variation axis from L4, not an
// improvisation feature. One implementation of the on-beat baseline and the placement measure (drills/placement.ts):
// the Drills axis and improvisation's time feel both read it, so a device or Bluetooth delay cancels. Window ±30 ms.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as shared from '../src/engine/drills/placement';
import * as improv from '../src/engine/improv/timeFeel';
import { gradeAxes } from '../src/engine/drills/axisGrade';
import { exprCandidates, fits, type ExprValue } from '../src/engine/drills/expr';
import { pairCell, subAxisFrom } from '../src/engine/drills/pairMatrix';
import { generate } from '../src/engine/drills/generate';
import type { Drill, NoteResult } from '../src/engine/drills/types';

const BPM = 100;
const BEAT_MS = 60000 / BPM;
/** A take of `n` quarter notes whose onsets sit `ms` off the click (the delay the calibration missed + the feel), with a
 *  small human spread. */
const take = (ms: number, n = 16): NoteResult[] =>
  Array.from({ length: n }, (_, i) => {
    const dev = ms + [3, -4, 6, -2, 0, 5, -6, 2][i % 8];
    return { exp: { pitch: 60, beat: i, dur: 1, hand: 'R' }, played: { pitch: 60, on: i * BEAT_MS + dev, off: 0, vel: 70 }, dev, ok: true } as unknown as NoteResult;
  });
const scale = (): Drill => generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', octaves: 2 } as never);
const placeDrill = (value: string, placeBase?: number): Drill => {
  const d = scale();
  return { ...d, goal: { ...d.goal, expr: [{ axis: 'place', value }], ...(placeBase !== undefined ? { placeBase } : {}) } };
};

describe('one implementation: the shared measure, improvisation calls it', () => {
  it('improvisation time feel re-exports the shared baseline and measures through placeMeasure', () => {
    expect(improv.tfBaseline).toBe(shared.tfBaseline);
    expect(improv.onBeatOffsets).toBe(shared.onBeatOffsets);
    expect(improv.tfMean).toBe(shared.tfMean);
    expect(improv.TF).toBe(shared.TF);
    const src = readFileSync('src/engine/improv/timeFeel.ts', 'utf8');
    expect(src).toMatch(/placeMeasure\(raws, bpm, b\)/);
    // no second copy of the measure in the improvisation file
    expect(src).not.toMatch(/function (onBeatOffsets|tfBaseline|baseCentre|stats|tfMean)\b/);
    // and an improvisation take reads the same Δ the shared measure gives
    const raws = shared.placeRaws(take(210), BPM);
    expect(improv.tfTake(raws, BPM, 170, 'behind').delta).toBe(shared.placeMeasure(raws, BPM, 170).delta);
  });
});

describe('a device delay cancels: measured against the learner’s own beat', () => {
  it('a 170 ms device offset still grades a correct "behind by 40 ms" take as clean', () => {
    // the plain take: the learner on their own beat, the whole take 170 ms late through the device
    const base = shared.tfBaseline(shared.placeRaws(take(170), BPM), BPM);
    expect(base.valid).toBe(true);
    expect(base.b).toBeGreaterThan(165);
    // the time-feel take: 40 ms behind that beat
    const [v] = gradeAxes(placeDrill('behind', base.b), take(210), undefined, { bpm: BPM });
    expect(v).toMatchObject({ axis: 'place', ok: true, n: 1 });
    expect(Math.round(v.m!)).toBe(40);
    expect(v.line.en).toMatch(/^Behind by 40 ms; aim 10–70 behind\.$/);
  });
  it('the window is ±30 ms about the target: 75 ms behind is a miss that names measured and target', () => {
    const [v] = gradeAxes(placeDrill('behind', 170), take(245), undefined, { bpm: BPM });
    expect(v.ok).toBe(false);
    expect(v.n).toBe(1);
    expect(v.line.en).toMatch(/^Behind by 7[56] ms; aim 10–70 behind\.$/);
    expect(v.line.he).toContain('היעד');
  });
  it('ahead and centre read the same way; no baseline is "not measured", never a zero', () => {
    expect(gradeAxes(placeDrill('ahead', 170), take(130), undefined, { bpm: BPM })[0].ok).toBe(true);
    expect(gradeAxes(placeDrill('centre', 170), take(180), undefined, { bpm: BPM })[0].ok).toBe(true);
    const [none] = gradeAxes(placeDrill('behind'), take(210), undefined, { bpm: BPM });
    expect(none).toMatchObject({ n: 0, ok: false });
    // the microphone never measures it
    expect(gradeAxes(placeDrill('behind', 170), take(210), undefined, { bpm: BPM, mic: true })[0].n).toBe(0);
  });
});

describe('the axis opens from L4 by Time · pulse wherever the matrix allows', () => {
  it('matrix v1.2: the improvisation-only cells are △4; hands items stay ✗; the axis × axis cells stand', () => {
    for (const s of ['scales', 'arpeggios', 'fingers', 'build', 'connect', 'comping', 'bass', 'lhharmony', 'chordmelody']) expect(subAxisFrom(s, 'place'), s).toBe(4);
    expect(subAxisFrom('hands', 'place')).toBeNull();
    expect(subAxisFrom('pieces', 'place')).toBeNull();
    expect(pairCell('axis:place', 'axis:accent')?.v).toBe('no');
    const P = (value: string): ExprValue => ({ axis: 'place', value });
    expect(fits(P('behind'), { axis: 'artic', value: 'staccato' }, 8)).toBe(true);
    expect(fits(P('behind'), { axis: 'swing', value: 'triplet' }, 8)).toBe(true);
    expect(fits(P('behind'), { axis: 'click', value: '24' }, 8)).toBe(false);
    expect(fits(P('behind'), { axis: 'slow', value: '50' }, 8)).toBe(false);
  });
  it('offered only with this session’s baseline, from Time L4, never on a hands item', () => {
    const d = scale();
    const at = (pulse: number, o: { placeBase?: boolean; sub?: string } = {}) =>
      exprCandidates(d, { W: (s) => (s === 'pulse' ? pulse : 0), role: 'scale', bpm: BPM, sub: o.sub ?? 'scales', ...(o.placeBase !== undefined ? { placeBase: o.placeBase } : {}) }).filter((v) => v.axis === 'place').map((v) => v.value);
    expect(at(4, { placeBase: true }).sort()).toEqual(['ahead', 'behind', 'centre']);
    expect(at(3, { placeBase: true })).toEqual([]);
    expect(at(8)).toEqual([]);
    expect(at(8, { placeBase: true, sub: 'hands' })).toEqual([]);
  });
});
