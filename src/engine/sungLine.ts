// SPEC-SUNG-TIME §4.6 (as amended by §11 and §14): the sung pitch line on the staff, Ella style. Pure.
//
// - Place: near the written note (within ±1.5 semitones) a magnified scale, one semitone = half a staff space, so
//   30 cents show; farther out the line goes to its ordinary staff place (never closer than the magnified edge).
// - Shape: the raw pitch, so vibrato shows as a wave.
// - Colour: from the vibrato's centre (a ~200 ms running mean), three tiers: teal in the pass band, amber below a
//   semitone, pink a semitone or more (with ▲ / ▼ at the end of the stretch).
// - Width: the level, 10–25 % of a staff space, normalised to the take's own 10th–90th rms percentiles.
// - Blanked click frames are not drawn (the line bridges them); a gap in the voice breaks it.

import type { NoteMark } from './noteMarks';
import type { Piece } from './piece/score';
import { hzToMidi } from './pitch';
import type { SungFrame } from './sing';
import { ANALYSIS_HALF_SEC, type WindowTiming } from './sungWindows';

export const LINE_COLOR = { in: '#0b7a6d', near: '#a8650f', off: '#d6337a' } as const;
export type LineTier = keyof typeof LINE_COLOR;
/** Within this many semitones of the written note the scale is magnified (a semitone = half a space). */
export const LINE_MAGNIFY_SEMIS = 1.5;
/** The colour's running mean (s): one vibrato cycle at least. */
export const LINE_CENTRE_SEC = 0.2;
/** Width, as a share of a staff space (§14). */
export const LINE_MIN_W = 0.1;
export const LINE_MAX_W = 0.25;
/** A voiced frame needs this pitch confidence to be drawn. */
const MIN_CONF = 0.5;
/** Two voiced frames further apart than this are not joined (a hole in the capture). */
const MAX_JOIN_SEC = 0.15;
/** Early in a window a voice still on the previous note belongs to it (a late move is drawn as one, not as a miss). */
const CARRY_SEC = 0.15;
/** A pink stretch shorter than this gets no ▲ / ▼ (a passing scoop between notes). */
export const ARROW_MIN_SEC = 0.15;
/** Voice this far before the first onset or after the line's end is still drawn; beyond it, not. */
export const LINE_EDGE_SEC = 0.1;
/** Hidden notes: the line is placed against this pitch (B4, the treble staff's middle line), never the hidden note. */
export const BLIND_REF = 71;

/** The colour tier of a stretch from its centre (cents from the written note) and the course's pass band. */
export function lineTier(centreCents: number, pass: number): LineTier {
  const a = Math.abs(centreCents);
  return a <= pass ? 'in' : a < 100 ? 'near' : 'off';
}

const DIA = [0, 0.5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6];
const diaAt = (k: number) => Math.floor(k / 12) * 7 + DIA[((k % 12) + 12) % 12];
/** A (fractional) MIDI pitch's place on the staff, in diatonic steps (half spaces); sharps sit halfway. */
export function diatonicPos(m: number): number {
  const f = Math.floor(m);
  return diaAt(f) + (diaAt(f + 1) - diaAt(f)) * (m - f);
}

/** Where the sung pitch sits against the written note's head, in half spaces (up = positive). */
export function sungOffsetSteps(sung: number, written: number): number {
  const d = sung - written;
  if (Math.abs(d) <= LINE_MAGNIFY_SEMIS) return d;
  const normal = diatonicPos(sung) - diatonicPos(written);
  return Math.sign(d) * Math.max(LINE_MAGNIFY_SEMIS, Math.abs(normal));
}

const pct = (sorted: number[], p: number) => {
  if (!sorted.length) return 0;
  const x = (sorted.length - 1) * p;
  const a = Math.floor(x);
  const b = Math.min(sorted.length - 1, a + 1);
  return sorted[a] + (sorted[b] - sorted[a]) * (x - a);
};
/** The take's own level range (rms 10th and 90th percentiles of its voiced frames). */
export function rmsRange(rms: readonly number[]): [number, number] {
  const s = [...rms].sort((a, b) => a - b);
  return [pct(s, 0.1), pct(s, 0.9)];
}

/** The line's width for a level (same units as `space`), clamped to 10–25 % of a staff space. */
export function lineWidth(rms: number, range: readonly [number, number], space: number): number {
  const [lo, hi] = range;
  const u = hi - lo > 1e-9 ? Math.max(0, Math.min(1, (rms - lo) / (hi - lo))) : 0.5;
  return space * (LINE_MIN_W + (LINE_MAX_W - LINE_MIN_W) * u);
}

export interface LinePoint {
  /** s from beat 1 (the analysis delay taken out). */
  t: number;
  /** The written note whose window holds it. */
  i: number;
  /** Sung pitch (fractional MIDI, the take's octave folded onto the written line). */
  sung: number;
  /** Half spaces from the written head (sungOffsetSteps). */
  off: number;
  cents: number;
  /** Running-mean cents (LINE_CENTRE_SEC, within the note): decides the colour. */
  centre: number;
  rms: number;
  /** The voice stopped before this point: no join from the one before. */
  brk: boolean;
}

/** The note whose window holds `t` (s from beat 1): the last onset at or before it; before the first, the first. */
export function noteAt(onsets: readonly number[], t: number): number {
  let k = 0;
  for (let i = 0; i < onsets.length; i++) if (onsets[i] <= t + 1e-9) k = i;
  return k;
}

/**
 * The line's points from the take's frames. `zero` = beat 1 on the frames' clock (s). The take's octave against the
 * written line (a low voice an octave down) is folded out, so the line runs along the notes.
 */
export function sungLinePoints(frames: readonly SungFrame[], targets: readonly number[], onsets: readonly number[], zero: number, delay = ANALYSIS_HALF_SEC, opts: { fold?: boolean; endS?: number } = {}): LinePoint[] {
  if (!targets.length) return [];
  type Raw = { t: number; i: number; m: number; rms: number; brk: boolean };
  const raw: Raw[] = [];
  let gap = true;
  let lastT = -Infinity;
  for (const f of frames) {
    if (f.blanked) continue; // a click: not drawn, no break (the grader cannot see under it either)
    const t = f.t - zero - delay;
    // voice in the count-in or after the line would pile up at the staff's edges
    if (t < (onsets[0] ?? 0) - LINE_EDGE_SEC || (opts.endS !== undefined && t > opts.endS + LINE_EDGE_SEC)) continue;
    if (!f.hz || f.confidence < MIN_CONF) {
      gap = true;
      continue;
    }
    const m = hzToMidi(f.hz);
    let i = noteAt(onsets, t);
    if (i > 0 && t - onsets[i] < CARRY_SEC && !(gap || t - lastT > MAX_JOIN_SEC) && raw.length && raw[raw.length - 1].i === i - 1) {
      // still on the previous note (octave-blind): it carries on
      const dist = (x: number) => Math.abs(((((m - x) % 12) + 18) % 12) - 6);
      if (dist(targets[i - 1]) < dist(targets[i])) i = i - 1;
    }
    raw.push({ t, i, m, rms: f.rms, brk: gap || t - lastT > MAX_JOIN_SEC });
    gap = false;
    lastT = t;
  }
  if (!raw.length) return [];
  const d = raw.map((r) => r.m - targets[r.i]).sort((a, b) => a - b);
  const oct = opts.fold === false ? 0 : 12 * Math.round(d[Math.floor(d.length / 2)] / 12);
  const pts: LinePoint[] = raw.map((r) => {
    const sung = r.m - oct;
    return { t: r.t, i: r.i, sung, off: sungOffsetSteps(sung, targets[r.i]), cents: (sung - targets[r.i]) * 100, centre: 0, rms: r.rms, brk: r.brk };
  });
  // the centre: a running mean of the cents within the same note, LINE_CENTRE_SEC wide
  const h = LINE_CENTRE_SEC / 2;
  let a = 0;
  let b = 0;
  let sum = 0;
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k];
    while (b < pts.length && pts[b].t <= p.t + h) sum += pts[b++].cents;
    while (a < b && pts[a].t < p.t - h) sum -= pts[a++].cents;
    let s = sum;
    let n = b - a;
    for (let j = a; j < b; j++)
      if (pts[j].i !== p.i) {
        s -= pts[j].cents;
        n--;
      }
    p.centre = n > 0 ? s / n : p.cents;
  }
  return pts;
}

/** A take's per-note verdicts as the piece coach's marks (teal right, tangerine early, purple late, pink missed / wrong). */
export function sungMarks(statuses: readonly string[], timings?: readonly (WindowTiming | null | undefined)[]): Map<number, NoteMark> {
  const out = new Map<number, NoteMark>();
  statuses.forEach((s, i) => {
    const tm = timings?.[i];
    out.set(i, s === 'missed' ? 'missed' : s !== 'ok' ? 'wrong' : tm === 'early' ? 'early' : tm === 'late' ? 'late' : 'ok');
  });
  return out;
}

/** A Voice-course melody's notes as marks: not heard = missed; off the band or another octave = wrong; else its onset
 *  against the written place, outside max(120 ms, ⅓ beat) = early / late (the window engine's tolerance). */
export function melodyMarks(notes: readonly { cents: number | null; octave?: boolean; onsetMs?: number | null }[], pass: number, beat: number): Map<number, NoteMark> {
  const win = Math.max(120, (beat * 1000) / 3);
  const out = new Map<number, NoteMark>();
  notes.forEach((n, i) => {
    const o = n.onsetMs;
    out.set(i, n.cents === null ? 'missed' : n.octave || Math.abs(n.cents) > pass ? 'wrong' : typeof o === 'number' && o > win ? 'late' : typeof o === 'number' && o < -win ? 'early' : 'ok');
  });
  return out;
}

/** The line's colour while the written notes are hidden: it must say nothing about right or wrong. */
export const LINE_BLIND_COLOR = '#5b5775';

export interface SungPiece {
  piece: Piece;
  /** Each note's written start (quarter beats). */
  starts: number[];
  /** The line's written end (quarter beats). */
  endQ: number;
}

const Q = 0.25;
const qz = (x: number) => Math.round(x / Q) * Q;

/**
 * The sung line as a one-staff piece for the score view: 4/4 bars, onsets on the grid (quarter = the pulse's beat).
 * A run is written evenly, sixteenths when fast (under 0.2 s a note), else eighths (§4.6 "runs"). `shift` = the
 * drawing's transposition (12 under a treble clef with an 8 below).
 */
export function sungPiece(targets: readonly number[], onsets: readonly number[], length: number, beat: number, opts: { run?: boolean; shift?: number; title?: string } = {}): SungPiece {
  const n = targets.length;
  const shift = opts.shift ?? 0;
  let starts: number[];
  let endQ: number;
  if (opts.run) {
    const d = n > 1 ? (onsets[n - 1] - onsets[0]) / (n - 1) : length;
    const nq = d < 0.2 ? 0.25 : 0.5;
    starts = targets.map((_, i) => i * nq);
    endQ = n * nq;
  } else {
    starts = [];
    for (let i = 0; i < n; i++) starts.push(Math.max(qz(onsets[i] / beat), i ? starts[i - 1] + Q : 0));
    endQ = Math.max(qz(length / beat), starts[n - 1] + Q);
  }
  const bars = Math.max(1, Math.ceil(endQ / 4 - 1e-6));
  const piece: Piece = {
    title: opts.title ?? '',
    fifths: 0,
    source: 'midi',
    bars: Array.from({ length: bars }, (_, k) => ({ number: String(k + 1), start: 4 * k, beats: 4, sig: [4, 4] as [number, number] })),
    notes: targets.map((m, i) => ({ midi: m + shift, start: starts[i], dur: (i + 1 < n ? starts[i + 1] : endQ) - starts[i], bar: Math.floor(starts[i] / 4 + 1e-6), hand: 'R' as const })),
  };
  return { piece, starts, endQ };
}

/** s from beat 1 → quarter beats on the drawn line (piecewise between the onsets, so a run's even notes line up). */
export function timeToQ(t: number, onsets: readonly number[], starts: readonly number[], end: { s: number; q: number }): number {
  const n = onsets.length;
  if (!n) return 0;
  if (t <= onsets[0]) return starts[0] + (t - onsets[0]) * (n > 1 ? (starts[1] - starts[0]) / Math.max(1e-6, onsets[1] - onsets[0]) : end.q / Math.max(1e-6, end.s));
  for (let i = 0; i < n; i++) {
    const s0 = onsets[i];
    const s1 = i + 1 < n ? onsets[i + 1] : end.s;
    const q0 = starts[i];
    const q1 = i + 1 < n ? starts[i + 1] : end.q;
    if (t < s1 || i === n - 1) return Math.min(end.q, q0 + (q1 - q0) * Math.max(0, Math.min(1, (t - s0) / Math.max(1e-6, s1 - s0))));
  }
  return end.q;
}

/** The lowest written pitch the sung staff draws a head or a trace at: A3, two ledger lines under the staff. */
export const TRACE_FLOOR = 57;
/** Semitones under the lowest note the line may wander (a flat attack, a drop) and still be on the screen. */
export const TRACE_MARGIN = 3;

/**
 * The drawing's transposition (0, or 12 under a treble clef with an 8 below). The pitch view's range follows the
 * learner's voice (the saved range, else the line) AND the item's own notes plus a margin: an E♭ line in the low
 * register (E♭3 and down) on a voice whose range did not say "low" drew its trace under the box (owner 2026-12-20).
 * The notes are used even when they are hidden (an ear item): only the register shows (the "8" on the clef), never a pitch.
 */
export function sungShift(range: { low: number; high: number } | null | undefined, targets: readonly number[]): 0 | 12 {
  if (lowVoice(range, targets)) return 12;
  return targets.length && Math.min(...targets) - TRACE_MARGIN < TRACE_FLOOR ? 12 : 0;
}

/**
 * Keep the trace inside its system's box: `top` = the staff's top line (px), `sp` = a staff space. The box reaches
 * 4 spaces above the top line and 9 under it (130 drawing units a system, the stave at 40); the window bars sit at 5.4.
 */
export function clampTraceY(y: number, top: number, sp: number): number {
  return Math.max(top - 3.6 * sp, Math.min(top + 8.4 * sp, y));
}

/** Where a sung pitch is drawn when the notes are hidden: against the middle line (B4), `top` = the staff's top line. */
export function blindTraceY(sung: number, shift: number, top: number, sp: number): number {
  return clampTraceY(top + 2 * sp - ((diatonicPos(sung + shift) - diatonicPos(BLIND_REF)) * sp) / 2, top, sp);
}

/** A low voice reads a treble clef with an 8 below (§4.6.3): from the saved range, else from the line itself. */
export function lowVoice(range: { low: number; high: number } | null | undefined, targets: readonly number[]): boolean {
  if (range) return (range.low + range.high) / 2 < 60;
  if (!targets.length) return false;
  const s = [...targets].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] < 57;
}
