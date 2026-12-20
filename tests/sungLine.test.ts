import { describe, expect, it } from 'vitest';
import { diatonicPos, lineTier, lineWidth, lowVoice, melodyMarks, rmsRange, sungLinePoints, sungMarks, sungOffsetSteps, sungPiece, timeToQ, LINE_MAX_W, LINE_MIN_W } from '../src/engine/sungLine';
import { ANALYSIS_HALF_SEC } from '../src/engine/sungWindows';
import type { SungFrame } from '../src/engine/sing';
import { meterPos } from '../src/ui/SungStaff';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

describe('SPEC-SUNG-TIME §4.6: pitch → staff place', () => {
  it('within ±1.5 semitones a semitone is half a space (one half-space step)', () => {
    expect(sungOffsetSteps(69, 69)).toBe(0);
    expect(sungOffsetSteps(69.3, 69)).toBeCloseTo(0.3); // 30¢ = 0.3 half spaces, visible
    expect(sungOffsetSteps(68, 69)).toBeCloseTo(-1);
    expect(sungOffsetSteps(70.5, 69)).toBeCloseTo(1.5);
  });
  it('farther out the ordinary staff place, never closer than the magnified edge (monotone)', () => {
    expect(sungOffsetSteps(76, 69)).toBeCloseTo(diatonicPos(76) - diatonicPos(69)); // a fifth up: 4 steps
    expect(sungOffsetSteps(76, 69)).toBeCloseTo(4);
    expect(sungOffsetSteps(71, 69)).toBeCloseTo(1.5); // B over A: 1 step in staff terms, kept at the edge
    expect(sungOffsetSteps(57, 69)).toBeCloseTo(-7); // an octave down
    let prev = -Infinity;
    for (let m = 60; m <= 78; m += 0.1) {
      const o = sungOffsetSteps(m, 69);
      expect(o).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = o;
    }
  });
  it('hidden notes: no octave fold onto the hidden line, and no points far outside the take', () => {
    const fr: SungFrame[] = Array.from({ length: 80 }, (_, k) => ({ t: k * 0.02 - 0.5, hz: hz(57.2), confidence: 0.9, rms: 0.1 }));
    const blind = sungLinePoints(fr, [69], [0], 0, 0, { fold: false, endS: 0.6 });
    expect(blind[5].sung).toBeCloseTo(57.2); // the pitch as sung, not folded onto the hidden 69
    expect(Math.min(...blind.map((p) => p.t))).toBeGreaterThanOrEqual(-0.1 - 1e-9);
    expect(Math.max(...blind.map((p) => p.t))).toBeLessThanOrEqual(0.7 + 1e-9);
  });
  it('diatonic place: naturals a step apart, E–F and B–C a step for one semitone', () => {
    expect(diatonicPos(60)).toBe(diatonicPos(48) + 7);
    expect(diatonicPos(64) + 1).toBe(diatonicPos(65));
    expect(diatonicPos(61)).toBeCloseTo(diatonicPos(60) + 0.5);
    expect(diatonicPos(71) + 1).toBe(diatonicPos(72));
  });
});

describe('colour tier from the centre', () => {
  it('teal in the pass band, amber below a semitone, pink from a semitone', () => {
    expect(lineTier(0, 60)).toBe('in');
    expect(lineTier(-60, 60)).toBe('in');
    expect(lineTier(61, 60)).toBe('near');
    expect(lineTier(-99, 65)).toBe('near');
    expect(lineTier(100, 60)).toBe('off');
    expect(lineTier(-150, 60)).toBe('off');
  });
  it('wide vibrato around the note stays teal: the colour follows the running centre, the shape the raw pitch', () => {
    const fr: SungFrame[] = [];
    for (let k = 0; k < 150; k++) {
      const t = k * 0.02;
      fr.push({ t, hz: hz(69 + 0.8 * Math.sin(2 * Math.PI * 5.5 * t)), confidence: 0.95, rms: 0.1 }); // ±80¢ at 5.5 Hz
    }
    const pts = sungLinePoints(fr, [69], [0], -ANALYSIS_HALF_SEC);
    const mid = pts.filter((p) => p.t > 0.3 && p.t < 2.6);
    expect(Math.max(...mid.map((p) => Math.abs(p.cents)))).toBeGreaterThan(70); // the wave shows
    expect(mid.every((p) => lineTier(p.centre, 60) === 'in')).toBe(true);
  });
  it('a slow drift down ends pink, below the note', () => {
    const fr: SungFrame[] = Array.from({ length: 150 }, (_, k) => ({ t: k * 0.02, hz: hz(69 - (1.5 * k) / 150), confidence: 0.95, rms: 0.1 }));
    const pts = sungLinePoints(fr, [69], [0], 0);
    const last = pts[pts.length - 1];
    expect(lineTier(last.centre, 60)).toBe('off');
    expect(last.off).toBeLessThan(0);
  });
});

describe('width from the level', () => {
  it('10–25 % of a space, normalised to the take’s 10th–90th percentiles, clamped', () => {
    const range = rmsRange(Array.from({ length: 101 }, (_, k) => k / 100)); // 0.1 … 0.9
    expect(range[0]).toBeCloseTo(0.1);
    expect(range[1]).toBeCloseTo(0.9);
    expect(lineWidth(0.1, range, 16)).toBeCloseTo(16 * LINE_MIN_W);
    expect(lineWidth(0.9, range, 16)).toBeCloseTo(16 * LINE_MAX_W);
    expect(lineWidth(0.5, range, 16)).toBeCloseTo(16 * 0.175);
    expect(lineWidth(0, range, 16)).toBeCloseTo(1.6); // clamped below
    expect(lineWidth(5, range, 16)).toBeCloseTo(4); // clamped above: never hides a space
  });
  it('a flat level (or one frame) draws the middle width', () => {
    expect(lineWidth(0.2, [0.2, 0.2], 10)).toBeCloseTo(1.75);
  });
});

describe('the line’s points', () => {
  it('blanked click frames are not drawn and do not break the line; a gap in the voice does', () => {
    const fr: SungFrame[] = [];
    for (let k = 0; k < 60; k++) {
      const t = k * 0.02;
      const blanked = k >= 20 && k < 23;
      const gap = k >= 40 && k < 43;
      fr.push(blanked ? { t, hz: null, confidence: 0, rms: 0, blanked: true } : gap ? { t, hz: null, confidence: 0, rms: 0.001 } : { t, hz: hz(62), confidence: 0.9, rms: 0.1 });
    }
    const pts = sungLinePoints(fr, [62, 62], [0, 0.8], 0);
    expect(pts.length).toBe(54);
    expect(pts.filter((p) => p.brk).length).toBe(2); // the first point, and after the gap
    expect(pts.find((p) => p.brk && p.t > 0.5)!.i).toBe(1);
  });
  it('a low voice an octave under the written line is folded onto it', () => {
    const fr: SungFrame[] = Array.from({ length: 30 }, (_, k) => ({ t: k * 0.02, hz: hz(57.2), confidence: 0.9, rms: 0.1 }));
    const pts = sungLinePoints(fr, [69], [0], 0);
    expect(pts[10].sung).toBeCloseTo(69.2);
    expect(pts[10].off).toBeCloseTo(0.2);
  });
});

describe('marks, piece and time', () => {
  it('window verdicts become the piece coach’s marks', () => {
    const m = sungMarks(['ok', 'ok', 'ok', 'missed', 'wrong'], ['on', 'late', 'early', null, null]);
    expect([...m.values()]).toEqual(['ok', 'late', 'early', 'missed', 'wrong']);
    const mm = melodyMarks([{ cents: 10, onsetMs: 20 }, { cents: null }, { cents: 80 }, { cents: 5, onsetMs: 300 }, { cents: 5, octave: true }], 65, 0.75);
    expect([...mm.values()]).toEqual(['ok', 'missed', 'wrong', 'late', 'wrong']);
  });
  it('a melody on its grid; a fast run as even sixteenths; low voices draw an octave up', () => {
    const p = sungPiece([65, 65, 65, 67, 69, 67], [0, 0.75, 1.5, 2.25, 3, 4.5], 6, 0.75);
    expect(p.starts).toEqual([0, 1, 2, 3, 4, 6]);
    expect(p.endQ).toBe(8);
    expect(p.piece.bars.length).toBe(2);
    expect(p.piece.notes[5]).toMatchObject({ start: 6, dur: 2, bar: 1 });
    const r = sungPiece([62, 64, 66, 67, 69, 71, 73, 74], [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k / 7), 8 / 7, 4 / 7, { run: true, shift: 12 });
    expect(r.starts[1]).toBe(0.25);
    expect(r.endQ).toBe(2);
    expect(r.piece.notes[0].midi).toBe(74);
    expect(timeToQ(1.5 / 7, r.piece.notes.map((_, k) => k / 7), r.starts, { s: 8 / 7, q: 2 })).toBeCloseTo(0.375);
    expect(lowVoice({ low: 48, high: 64 }, [])).toBe(true);
    expect(lowVoice({ low: 57, high: 74 }, [])).toBe(false);
    expect(lowVoice(null, [50, 52, 55])).toBe(true);
  });
  it('the in-tune meter: the teal band is the pass band, amber to a semitone', () => {
    expect(meterPos(0, 60)).toBe(50);
    expect(meterPos(60, 60)).toBeCloseTo(68);
    expect(meterPos(-100, 60)).toBeCloseTo(15);
    expect(meterPos(400, 60)).toBe(100);
  });
});

// Owner 2026-12-20: singing scale degrees in E♭ (low register), the live trace of the low notes fell below the visible area.
import { blindTraceY, clampTraceY, sungShift, TRACE_FLOOR, TRACE_MARGIN } from '../src/engine/sungLine';
describe('the pitch view follows the item\'s notes and the voice range', () => {
  // E♭ major, the tonic E♭3 (51): the degrees 1 2 3 4 5 6 7 8 → 51 53 55 56 58 60 62 63
  const EB_LOW = [51, 53, 55, 56, 58, 60, 62, 63];
  const BOX_BOTTOM = 9; // spaces under the staff's top line (130 drawing units a system, the stave at 40)
  const sp = 10;
  it('an E♭ low-register item drew its trace under the box with no range (hidden ear item) or a mid range', () => {
    // before: no saved range + hidden notes -> shift 0; the E♭3 trace sat 11.5 half spaces under the middle line
    expect(blindTraceY(51 - TRACE_MARGIN, 0, 0, sp)).toBeGreaterThan(BOX_BOTTOM * sp * 0.93);
    for (const range of [null, undefined, { low: 55, high: 79 }, { low: 52, high: 76 }]) expect(sungShift(range, EB_LOW)).toBe(12);
  });
  it('with the shift it chose, every note of the line (and the margin under it) is drawn inside the box, above the window bars', () => {
    for (const range of [null, { low: 55, high: 79 }, { low: 43, high: 67 }, { low: 60, high: 84 }]) {
      const shift = sungShift(range, EB_LOW);
      for (let m = Math.min(...EB_LOW) - TRACE_MARGIN; m <= Math.max(...EB_LOW) + 2; m++) {
        const y = blindTraceY(m, shift, 0, sp);
        expect(y, `${m} range ${JSON.stringify(range)}`).toBeGreaterThanOrEqual(-3.6 * sp);
        expect(y).toBeLessThanOrEqual(5.4 * sp); // above the window bars
        expect(m + shift).toBeGreaterThanOrEqual(TRACE_FLOOR);
      }
    }
  });
  it('a line in the middle of the staff stays unshifted; the voice range still decides a low voice', () => {
    expect(sungShift(null, [64, 66, 68])).toBe(0);
    expect(sungShift({ low: 60, high: 79 }, [64, 66, 68])).toBe(0);
    expect(sungShift({ low: 48, high: 64 }, [64, 66, 68])).toBe(12);
    expect(sungShift(null, [])).toBe(0);
  });
  it('a wild pitch is clamped to the box edge, never under it', () => {
    expect(clampTraceY(400, 0, sp)).toBe(8.4 * sp);
    expect(clampTraceY(-400, 0, sp)).toBe(-3.6 * sp);
    expect(clampTraceY(20, 0, sp)).toBe(20);
    expect(blindTraceY(30, 0, 0, sp)).toBe(8.4 * sp);
  });
});
