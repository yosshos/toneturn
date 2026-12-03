// SPEC-SUNG-TIME §4.3 / §12.4 / §15.1 / §16.4: the window engine on synthetic frames.
import { describe, expect, it } from 'vitest';
import { gradeSungSequence, segmentNotes } from '../src/engine/memory';
import { midiToHz } from '../src/engine/pitch';
import type { SungFrame } from '../src/engine/sing';
import { blankBreak, gradeSungTake, gradeSungWindows, windowInTime, windowTimeLine, type SungGrid } from '../src/engine/sungWindows';
import { melodyMetrics } from '../src/engine/vocal';
import { sungMelodyRemarks } from '../src/engine/feedbackMelody';

const FPS = 30;
const BEAT = 0.75;
const ZERO = 1;
const F = 65;
const G = 67;
const A = 69;

/** A sung part: pitch (null = silence) from..to (s on the frames' clock), at a level. */
interface Part {
  m: number | null;
  from: number;
  to: number;
  rms?: number;
}
function frames(parts: Part[], end: number, extra: (f: SungFrame) => SungFrame = (f) => f): SungFrame[] {
  const out: SungFrame[] = [];
  for (let k = 0; k * (1 / FPS) < end; k++) {
    const t = Math.round((k / FPS) * 10000) / 10000;
    const p = parts.find((x) => t >= x.from && t < x.to);
    out.push(extra(p && p.m !== null ? { t, hz: midiToHz(p.m), confidence: 0.95, rms: p.rms ?? 0.1 } : { t, hz: null, confidence: 0, rms: 0.001 }));
  }
  return out;
}
const grid = (n: number): SungGrid => ({ zero: ZERO, onsets: Array.from({ length: n }, (_, i) => i * BEAT), beat: BEAT, end: n * BEAT });
/** Each note sung inside its window, `lag` s late, with a short unvoiced gap before the next. */
const sungLine = (midis: number[], lag = 0, gap = 0.1): Part[] => midis.map((m, i) => ({ m, from: ZERO + i * BEAT + lag, to: ZERO + (i + 1) * BEAT - gap }));
const opts = { frameShift: 0 };

describe('the window engine', () => {
  it('a clean line: every note right and on time', () => {
    const ts = [F, F, F, G, A, G];
    const g = gradeSungWindows(frames(sungLine(ts), ZERO + 6 * BEAT + 0.5), ts, grid(6), 60, opts);
    expect(g.pass).toBe(true);
    expect(g.extra).toBe(0);
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'ok']);
    expect(g.notes.every((n) => n.timing === 'on')).toBe(true);
    expect(windowInTime(g)).toBe(6);
    expect(g.sung?.[3]?.start).toBeCloseTo(ZERO + 3 * BEAT, 1);
  });

  it('legato "F F F" without a new start fails the repeats', () => {
    const parts: Part[] = [{ m: F, from: ZERO, to: ZERO + 3 * BEAT - 0.05 }];
    const g = gradeSungWindows(frames(parts, ZERO + 3 * BEAT + 0.5), [F, F, F], grid(3), 60, opts);
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'missed', 'missed']);
    expect(g.notes[1].reattack).toBe(false);
    expect(g.notes[1].timing).toBeNull();
    expect(g.pass).toBe(false);
    // …which the segment grader of today merged into one note too.
    expect(segmentNotes(frames(parts, ZERO + 3 * BEAT + 0.5)).length).toBe(1);
  });

  it('"F F F" with an unvoiced gap (a consonant) passes', () => {
    const g = gradeSungWindows(frames(sungLine([F, F, F], 0, 0.07), ZERO + 3 * BEAT + 0.5), [F, F, F], grid(3), 60, opts);
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'ok', 'ok']);
    expect(g.pass).toBe(true);
  });

  it('"F F F" with a 6 dB dip in level (no break in the voice) passes', () => {
    const parts: Part[] = [];
    for (let i = 0; i < 3; i++) {
      // the note at 0.1; the last 70 ms before the next note dips to 0.04 (−8 dB)
      parts.push({ m: F, from: ZERO + i * BEAT, to: ZERO + (i + 1) * BEAT - 0.07, rms: 0.1 });
      parts.push({ m: F, from: ZERO + (i + 1) * BEAT - 0.07, to: ZERO + (i + 1) * BEAT, rms: 0.04 });
    }
    const g = gradeSungWindows(frames(parts, ZERO + 3 * BEAT + 0.5), [F, F, F], grid(3), 60, opts);
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'ok', 'ok']);
    // a 3 dB dip is not a new start
    const soft = parts.map((p) => (p.rms === 0.04 ? { ...p, rms: 0.075 } : p));
    expect(gradeSungWindows(frames(soft, ZERO + 3 * BEAT + 0.5), [F, F, F], grid(3), 60, opts).notes.map((n) => n.status)).toEqual(['ok', 'missed', 'missed']);
  });

  it('blanked click frames are neither voice nor a new start', () => {
    const parts: Part[] = [{ m: F, from: ZERO, to: ZERO + 3 * BEAT - 0.05 }];
    // the click on every beat blanks ~80 ms
    const blank = (f: SungFrame): SungFrame => {
      const rel = (((f.t - ZERO) % BEAT) + BEAT) % BEAT;
      return f.t >= ZERO - 0.01 && rel < 0.08 ? { ...f, hz: null, confidence: 0, blanked: true } : f;
    };
    const fr = frames(parts, ZERO + 3 * BEAT + 0.5, blank);
    expect(fr.some((f) => f.blanked)).toBe(true);
    const g = gradeSungWindows(fr, [F, F, F], grid(3), 60, opts);
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'missed', 'missed']);
    // a line with real breaks still passes with the click blanked over it
    const ok = gradeSungWindows(frames(sungLine([F, G, A]), ZERO + 3 * BEAT + 0.5, blank), [F, G, A], grid(3), 60, opts);
    expect(ok.pass).toBe(true);
    // and the segmenter carries a note across a blanked frame
    expect(segmentNotes(fr).length).toBe(1);
  });

  describe('review fix 1: a restart hidden under the click', () => {
    /** The click on every beat blanks [beat − 30 ms, beat + 50 ms). */
    const onBeat = (f: SungFrame): SungFrame => {
      const rel = f.t - ZERO - Math.round((f.t - ZERO) / BEAT) * BEAT;
      return f.t >= ZERO - 0.04 && rel >= -0.03 && rel < 0.05 ? { ...f, hz: null, confidence: 0, blanked: true } : f;
    };
    /** "F F F": around each beat the edge frames at `edge` level, the middle (`mid`: null = a gap) under the blank. */
    const repeats = (edge: number, mid: number | null, edgeAfter = edge): Part[] => {
      const out: Part[] = [];
      for (let i = 0; i < 3; i++) {
        const ws = ZERO + i * BEAT;
        const nx = ZERO + (i + 1) * BEAT;
        out.push({ m: F, from: ws + 0.05, to: ws + 0.09, rms: i ? edgeAfter : 0.1 });
        out.push({ m: F, from: ws + 0.09, to: nx - 0.07, rms: 0.1 });
        out.push({ m: F, from: nx - 0.07, to: nx - 0.03, rms: edge });
        out.push({ m: mid === null ? null : F, from: nx - 0.03, to: nx + 0.05, rms: mid ?? 0.001 });
      }
      return out;
    };
    const grade3 = (parts: Part[]) => gradeSungWindows(frames(parts, ZERO + 3 * BEAT + 0.5, onBeat), [F, F, F], grid(3), 60, opts);
    it('a consonant gap exactly under the blank passes (the voice closes into it, its edge frames ~8 dB down)', () => {
      const g = grade3(repeats(0.04, null));
      expect(g.notes.map((n) => n.status)).toEqual(['ok', 'ok', 'ok']);
      expect(g.notes.map((n) => n.timing)).toEqual(['on', 'on', 'on']);
    });
    it('a dip under the blank passes when the frame before it shows the dip', () => {
      expect(grade3(repeats(0.04, 0.04, 0.1)).notes.map((n) => n.status)).toEqual(['ok', 'ok', 'ok']);
    });
    const legatoUnder = (gain: (t: number) => number) =>
      gradeSungWindows(frames([{ m: F, from: ZERO, to: ZERO + 3 * BEAT - 0.05 }], ZERO + 3 * BEAT + 0.5, (f) => onBeat(f.hz ? { ...f, rms: f.rms * gain(f.t) } : f)), [F, F, F], grid(3), 60, opts);
    it('legato with ±3 dB vibrato-like level changes under the click still fails the repeats', () => {
      const g = legatoUnder((t) => 10 ** ((3 * Math.sin(2 * Math.PI * 6 * t)) / 20));
      expect(g.notes.map((n) => n.status)).toEqual(['ok', 'missed', 'missed']);
    });
    it('legato with vibrato-like level changes fails the repeats at any phase, up to ±4 dB', () => {
      // a sung vibrato moves the level by ±2–4 dB; a 10 dB swing (±5) is beyond it and may read as a new start
      for (const db of [3, 4])
        for (const ph of [0, 0.25, 0.5, 0.75]) {
          const g = legatoUnder((t) => 10 ** ((db * Math.sin(2 * Math.PI * (6 * t + ph))) / 20));
          expect(g.notes.map((n) => n.status), `±${db} dB, phase ${ph}`).toEqual(['ok', 'missed', 'missed']);
        }
    });
    it('legato tapering 4 dB into each beat still fails the repeats', () => {
      const g = legatoUnder((t) => {
        const toBeat = ZERO + Math.ceil((t - ZERO) / BEAT) * BEAT - t; // s before the next beat
        return toBeat < 0.15 ? 10 ** ((-4 * (1 - toBeat / 0.15)) / 20) : 1;
      });
      expect(g.notes.map((n) => n.status)).toEqual(['ok', 'missed', 'missed']);
    });
    it('one unvoiced frame next to the blank (click leakage) is no break; two are', () => {
      // the n frames just before each blanked run (after the first beat) turn unvoiced
      const run = (n: number) => {
        const fr = frames([{ m: F, from: ZERO, to: ZERO + 3 * BEAT - 0.05 }], ZERO + 3 * BEAT + 0.5, onBeat);
        fr.forEach((f, k) => {
          if (f.blanked && !fr[k - 1].blanked && f.t > ZERO + 0.3) for (let j = 1; j <= n; j++) fr[k - j] = { ...fr[k - j], hz: null, confidence: 0 };
        });
        return gradeSungWindows(fr, [F, F, F], grid(3), 60, opts).notes.map((x) => x.status);
      };
      expect(run(1)).toEqual(['ok', 'missed', 'missed']);
      expect(run(2)).toEqual(['ok', 'ok', 'ok']);
    });
    it('a short previous note (0.1 s) with a dipped edge before the blank is still a restart', () => {
      const pt = (t: number, m: number | null, rms: number, blanked = false) => ({ t, m, rms, blanked });
      const pts = [pt(0, F, 0.1), pt(0.02, F, 0.1), pt(0.04, F, 0.1), pt(0.06, F, 0.03), pt(0.08, null, 0, true), pt(0.1, F, 0.1), pt(0.12, F, 0.1)];
      expect(blankBreak(pts, 4, 4, true)).toBe(true);
      // the same short note held level into the blank is no restart
      const flat = pts.map((p, k) => (k === 3 ? { ...p, rms: 0.1 } : p));
      expect(blankBreak(flat, 4, 4, true)).toBe(false);
    });
    it('fix 2: after an unsung note only an unvoiced frame next to the blank counts', () => {
      const pt = (m: number | null, rms: number, blanked = false) => ({ t: 0, m, rms, blanked });
      const dipped = [pt(F, 0.1), pt(F, 0.1), pt(F, 0.1), pt(F, 0.03), pt(null, 0, true), pt(F, 0.1), pt(F, 0.1)];
      expect(blankBreak(dipped, 4, 4, true)).toBe(true);
      expect(blankBreak(dipped, 4, 4, false)).toBe(false);
      const gap = [pt(F, 0.1), pt(null, 0.001), pt(null, 0, true), pt(F, 0.1)];
      expect(blankBreak(gap, 2, 2, false)).toBe(true);
    });
    it('legato under the click (full level on both sides) still fails the repeats', () => {
      const g = grade3(repeats(0.1, 0.1));
      expect(g.notes.map((n) => n.status)).toEqual(['ok', 'missed', 'missed']);
      expect(g.notes[2].reattack).toBe(false);
      // a gap wholly inside the blank with full-level voice on both sides cannot be told from legato
      expect(grade3(repeats(0.1, null)).notes[1].status).toBe('missed');
    });
  });

  describe('review fix 3: short notes are graded from start + min(R, half the note)', () => {
    // eighths of 0.35 s on a 0.6 s beat (R = 0.2 s); the previous note held legato into the late one
    const short = (lag: number) => {
      const parts: Part[] = [
        { m: F, from: ZERO, to: ZERO + 0.35 + lag },
        { m: G, from: ZERO + 0.35 + lag, to: ZERO + 0.68 },
        { m: A, from: ZERO + 0.7, to: ZERO + 1.03 },
      ];
      return gradeSungWindows(frames(parts, ZERO + 1.5), [F, G, A], { zero: ZERO, onsets: [0, 0.35, 0.7], beat: 0.6, end: 1.05 }, 60, opts);
    };
    it('180 ms late: on time and the right note', () => {
      const g = short(0.18);
      expect(g.notes[1].status).toBe('ok');
      expect(g.notes[1].timing).toBe('on');
      expect(g.pass).toBe(true);
    });
    it('300 ms late: the previous pitch fills the measured part, so wrong, and late', () => {
      const g = short(0.3);
      expect(g.notes[1].status).toBe('wrong');
      expect(g.notes[1].timing).toBe('late');
    });
  });

  it('review fix 4: an octave leap is found at its exact octave, so the tail before it is not "early"', () => {
    const ts = [F, F + 12, G];
    const g = gradeSungWindows(frames(sungLine(ts), ZERO + 3 * BEAT + 0.5), ts, grid(3), 65, { ...opts, octaveFree: true, ownTuning: true });
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'ok', 'ok']);
    expect(g.notes[1].timing).toBe('on');
  });

  it('detection lag (100 ms after the window opens) is still on time; 300 ms is late', () => {
    const ts = [F, G, A, G];
    const lag = gradeSungWindows(frames(sungLine(ts, 0.1), ZERO + 4 * BEAT + 0.5), ts, grid(4), 60, opts);
    expect(lag.notes.map((n) => n.timing)).toEqual(['on', 'on', 'on', 'on']);
    const late = gradeSungWindows(frames(sungLine(ts, 0.3, 0.02), ZERO + 4 * BEAT + 0.5), ts, grid(4), 60, opts);
    expect(late.notes.map((n) => n.status)).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(late.notes.map((n) => n.timing)).toEqual(['late', 'late', 'late', 'late']);
    expect(windowInTime(late)).toBe(0);
  });

  it('the analysis delay is taken out of every frame (half a window)', () => {
    const ts = [F, G, A];
    // frames stamped 22 ms after the sound: the third note's first frame is 267 ms in, 245 ms once the delay is out
    const fr = frames(sungLine(ts, 0.26), ZERO + 3 * BEAT + 0.5);
    expect(gradeSungWindows(fr, ts, grid(3), 60, { frameShift: 0 }).notes[2].timing).toBe('late');
    expect(gradeSungWindows(fr, ts, grid(3), 60).notes[2].timing).toBe('on');
  });

  it('a single voiced frame does not pass a note', () => {
    const parts: Part[] = [
      { m: F, from: ZERO, to: ZERO + BEAT - 0.1 },
      { m: G, from: ZERO + BEAT + 0.2, to: ZERO + BEAT + 0.2 + 1 / FPS },
      { m: A, from: ZERO + 2 * BEAT, to: ZERO + 3 * BEAT - 0.1 },
    ];
    const g = gradeSungWindows(frames(parts, ZERO + 3 * BEAT + 0.5), [F, G, A], grid(3), 60, opts);
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'missed', 'ok']);
    expect(g.pass).toBe(false);
  });

  it('a wrong note is wrong; nothing voiced is unclear', () => {
    const g = gradeSungWindows(frames(sungLine([F, 68, A]), ZERO + 3 * BEAT + 0.5), [F, G, A], grid(3), 60, opts);
    expect(g.notes.map((n) => n.status)).toEqual(['ok', 'wrong', 'ok']);
    expect(g.accuracy).toBeCloseTo(2 / 3);
    const quiet = gradeSungWindows(frames([], 4), [F, G, A], grid(3), 60, opts);
    expect(quiet.unclear).toBe(true);
  });

  it('octave-free: the whole line in another octave counts; one note off the octave counts only by name', () => {
    const low = [F - 12, G - 12, A - 12];
    expect(gradeSungWindows(frames(sungLine(low), ZERO + 3 * BEAT + 0.5), [F, G, A], grid(3), 60, opts).pass).toBe(true);
    const one = frames(sungLine([F, G + 12, A]), ZERO + 3 * BEAT + 0.5);
    const strict = gradeSungWindows(one, [F, G, A], grid(3), 60, opts);
    expect(strict.notes[1].status).toBe('wrong');
    expect(strict.octaveOff).toBe(1);
    const free = gradeSungWindows(one, [F, G, A], grid(3), 65, { ...opts, octaveFree: true, ownTuning: true });
    expect(free.pass).toBe(true);
    expect(free.octaveNotes).toEqual([1]);
    expect(free.tuning).toBe(0);
  });

  it('own tuning: a take sung flat throughout keeps a note a little further off', () => {
    const ts = [F, G, A, G];
    const fr = frames(sungLine([F - 0.4, G - 0.4, A - 0.75, G - 0.4]), ZERO + 4 * BEAT + 0.5);
    expect(gradeSungWindows(fr, ts, grid(4), 65, opts).notes[2].status).toBe('wrong');
    const own = gradeSungWindows(fr, ts, grid(4), 65, { ...opts, ownTuning: true, octaveFree: true });
    expect(own.tuning).toBe(-40);
    expect(own.notes[2].status).toBe('ok');
  });

  it('an early entry (a run of frames before the window) is in time, said "early"', () => {
    const parts: Part[] = [
      { m: F, from: ZERO, to: ZERO + BEAT - 0.25 },
      { m: G, from: ZERO + BEAT - 0.15, to: ZERO + 2 * BEAT - 0.1 },
      { m: A, from: ZERO + 2 * BEAT, to: ZERO + 3 * BEAT - 0.1 },
    ];
    const g = gradeSungWindows(frames(parts, ZERO + 3 * BEAT + 0.5), [F, G, A], grid(3), 60, opts);
    expect(g.notes[1].status).toBe('ok');
    expect(g.notes[1].timing).toBe('early');
    expect(g.notes[1].onset).toBeLessThan(ZERO + BEAT);
    expect(windowInTime(g)).toBe(3);
  });

  it('one feedback line: a repeat not started again, early and late notes', () => {
    const parts: Part[] = [{ m: F, from: ZERO, to: ZERO + 2 * BEAT - 0.1 }, { m: G, from: ZERO + 2 * BEAT + 0.3, to: ZERO + 3 * BEAT - 0.05 }];
    const g = gradeSungWindows(frames(parts, ZERO + 3 * BEAT + 0.5), [F, F, G], grid(3), 60, opts);
    expect(windowTimeLine(g, 'en')).toBe('Note 2: not started again; Late: note 3');
    expect(windowTimeLine(g, 'he')).toBe('צליל 2: לא התחלתם אותו מחדש; מאוחר: צליל 3');
    expect(windowTimeLine(null, 'en')).toBeNull();
  });

  it('no grid: exactly the segment grader of today', () => {
    const ts = [F, G, A, G];
    const fr = frames(sungLine([F, G + 0.3, A, 68]), ZERO + 4 * BEAT + 0.5);
    expect(gradeSungTake(fr, ts, null, 65, { ownTuning: true, octaveFree: true })).toEqual(gradeSungSequence(fr, ts, 65, { ownTuning: true, octaveFree: true }));
    expect(gradeSungTake(fr, ts, null, 60)).toEqual(gradeSungSequence(fr, ts, 60, {}));
    expect(melodyMetrics(fr, ts, 0.55, undefined, 60, null)).toEqual(melodyMetrics(fr, ts, 0.55, undefined, 60));
    expect(sungMelodyRemarks(fr, ts, null)).toEqual(sungMelodyRemarks(fr, ts));
  });

  it('a Voice melody with a grid: hits, cents and onsets from the windows; repeats need a new start', () => {
    const ts = [F, F, G, A];
    const legato: Part[] = [
      { m: F + 0.1, from: ZERO, to: ZERO + 2 * BEAT },
      { m: G, from: ZERO + 2 * BEAT, to: ZERO + 3 * BEAT - 0.1 },
      { m: A, from: ZERO + 3 * BEAT, to: ZERO + 4 * BEAT - 0.1 },
    ];
    const fr = frames(legato, ZERO + 4 * BEAT + 0.5).map((f) => ({ ...f, t: Math.round((f.t - ZERO) * 10000) / 10000 }));
    const g = { zero: 0, onsets: [0, BEAT, 2 * BEAT, 3 * BEAT], beat: BEAT, end: 4 * BEAT };
    const m = melodyMetrics(fr, ts, BEAT, undefined, 60, { ...g, frameShift: 0 });
    expect(m.notes.map((n) => n.cents === null)).toEqual([false, true, false, false]);
    expect(m.hit).toBeCloseTo(3 / 4);
    expect(m.notes[0].cents).toBe(10);
    expect(m.notes[2].onsetMs).toBe(0);
    expect(m.intonation).toBeCloseTo(10 / 3, 0);
  });
});
