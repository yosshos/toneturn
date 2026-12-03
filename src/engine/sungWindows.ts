// SPEC-SUNG-TIME §4.3 (as amended by §12.4, §13.2, §15.1, §16.3–16.5): "the right pitch in the right window".
// Only for sung lines with a pulse grid and a known zero (a lesson's sing-seq, a Voice-course melody on its pulse).
// Without a grid the segment graders stay exactly as they were (memory.gradeSungSequence, vocal.melodyMetrics).
//
// Each written note owns its window: from its onset to the next note's onset (the last one to the end of the line).
// A note is the right note when at least 35 % of its window is sung (voiced frames, blanked click frames left out) and
// at least half of those voiced frames sit inside the course's pass band. It is in time when its first in-band frame
// comes within max(120 ms, ⅓ beat) of the window's start; a run of 3+ in-band frames just before the window is "early"
// (in time, said so). A note written at the same pitch as the one before must be started again (§12.4): an unvoiced
// frame or a 6 dB dip in level near its window's start; one long legato note never counts as three. Pure.

import { itemOctave, octaveOffset } from './feedback';
import { gradeSungSequence, type NoteStatus, type SungSequenceGrade, type SungSequenceOptions } from './memory';
import { hzToMidi } from './pitch';
import type { SungFrame } from './sing';

/** The grid of a sung line on the frames' clock: beat 1 at `zero` (s), onsets in s from beat 1, `end` = the line's end. */
export interface SungGrid {
  zero: number;
  onsets: readonly number[];
  beat: number;
  /** s from beat 1 where the last note's window closes; default: the last onset plus the last spacing (or a beat). */
  end?: number;
}

export type WindowTiming = 'on' | 'early' | 'late';

export interface WindowNote {
  status: NoteStatus;
  /** null = not heard (or not started again). */
  timing: WindowTiming | null;
  /** The first in-band frame (s, frames' clock with the analysis delay taken out); null = none. */
  onset: number | null;
  /** Median deviation (cents) of the window's voiced frames from the target (octave-folded when octaveFree). */
  cents: number | null;
  /** Median sung pitch of the window (fractional MIDI); null = nothing voiced. */
  midi: number | null;
  /** A repeated note sung without a new start (§12.4). */
  reattack?: false;
  /** The right note name in another octave than the rest of the line. */
  octave?: boolean;
}

export interface WindowGrade extends SungSequenceGrade {
  notes: WindowNote[];
}

/** Half the analysis window (2048 samples at 44.1–48 kHz ≈ 43–46 ms): a frame describes audio that far back. */
export const ANALYSIS_HALF_SEC = 0.022;
/** A note is sung when this share of its window is voiced. */
export const WINDOW_VOICED_SHARE = 0.35;
/** …and the right note when this share of its voiced frames is in the band. */
export const WINDOW_IN_BAND_SHARE = 0.5;
/** A new start of a repeated note: a dip of this many dB below the previous note's median level. */
export const REATTACK_DIP_DB = 6;
/** Next to a click's blank the level is judged against this much voice on the same side (s): one vibrato cycle at
 *  5–7 Hz, so a vibrato trough is not taken for a new start. */
export const BLANK_REF_SEC = 0.18;
/** Ear own tuning: half a semitone after the take's common offset (sungRule.EAR_NEAREST_CENTS). */
const OWN_TUNING_NEAREST = 50;

const isVoiced = (f: SungFrame) => !f.blanked && !!f.hz && f.confidence >= 0.8 && f.hz > 60 && f.hz < 1200;
const fold = (c: number) => ((((c + 600) % 1200) + 1200) % 1200) - 600;
const median = (xs: number[]): number => {
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The in-time tolerance: a third of a beat, at least 120 ms (the same as seqTiming). */
export const timeWindow = (beat: number) => Math.max(0.12, beat / 3);

interface Pt {
  t: number;
  m: number | null;
  rms: number;
  blanked: boolean;
}

/** Each written note's window [start, end) on the frames' clock. */
export function noteWindows(grid: SungGrid, n: number): [number, number][] {
  const on = grid.onsets;
  const last = on[n - 1] ?? 0;
  const end = grid.end ?? last + (n > 1 ? on[n - 1] - on[n - 2] : grid.beat);
  return Array.from({ length: n }, (_, i) => [grid.zero + on[i], grid.zero + (i + 1 < n ? on[i + 1] : Math.max(end, last + 0.05))]);
}

/** Voiced (not blanked) frames of each note's window, on the frames' own clock (for the per-note remarks). */
export function windowFrames(frames: SungFrame[], grid: SungGrid, n: number, frameShift = ANALYSIS_HALF_SEC): SungFrame[][] {
  return noteWindows(grid, n).map(([a, b]) => frames.filter((f) => isVoiced(f) && f.t - frameShift >= a && f.t - frameShift < b));
}

export interface WindowOptions extends SungSequenceOptions {
  /** Frame time correction (s): half the analysis window. */
  frameShift?: number;
}

/**
 * Grade a sung line window by window. Same result shape as gradeSungSequence (extra is always 0), plus per note the
 * timing, onset and cents.
 */
export function gradeSungWindows(frames: SungFrame[], targets: readonly number[], grid: SungGrid, tolCents: number, opts: WindowOptions = {}): WindowGrade {
  const n = targets.length;
  const shift = opts.frameShift ?? ANALYSIS_HALF_SEC;
  const pts: Pt[] = frames.map((f) => ({ t: f.t - shift, m: isVoiced(f) ? hzToMidi(f.hz!) : null, rms: f.rms, blanked: !!f.blanked }));
  const missedAll = (): WindowNote[] => targets.map(() => ({ status: 'missed', timing: null, onset: null, cents: null, midi: null }));
  if (!pts.some((p) => p.m !== null)) return { pass: false, accuracy: 0, notes: missedAll(), extra: 0, unclear: true };
  const R = timeWindow(grid.beat);
  const wins = noteWindows(grid, n);
  // The frame spacing (for how many frames a window should hold).
  const gaps = pts.slice(1).map((p, k) => p.t - pts[k].t).filter((d) => d > 0);
  const dt = gaps.length ? median(gaps) : 1 / 30;

  // Review fix 3: a note is graded on its window from start + min(R, half the note) on. A singer up to R late is on
  // time, and on a short note the previous pitch would otherwise fill half the window; lateness is the timing rule's.
  const measured = wins.map(([a, b]): [number, number] => [a + Math.min(R, 0.5 * (b - a)), b]);
  const inWin = measured.map(([a, b]) => pts.filter((p) => p.t >= a && p.t < b));
  const voicedIn = inWin.map((ps) => ps.filter((p) => p.m !== null));
  const med = voicedIn.map((vs) => (vs.length ? median(vs.map((p) => p.m!)) : null));
  const foldOf = (m: number, i: number) => fold((m - targets[i]) * 100);
  // The line may sit in another octave (a low voice on a treble line): the most common octave of the windows that
  // clearly hold their note. A window off that octave is the right name in the wrong octave.
  const clear = med.map((m, i) => (m !== null && Math.abs(foldOf(m, i)) <= tolCents ? i : -1)).filter((i) => i >= 0);
  const octShift = itemOctave(clear.map((i) => octaveOffset(med[i]!, targets[i])));
  // ownTuning (two passes, §12.6): the median offset of the windows that clearly count (2 or more).
  const sure = clear.map((i) => foldOf(med[i]!, i));
  const tuning = opts.ownTuning && sure.length >= 2 ? Math.round(median(sure)) : null;
  const centsOf = (m: number, i: number, free: boolean) => (free ? foldOf(m, i) : (m - (targets[i] + 12 * octShift)) * 100);
  const inBand = (m: number, i: number, free: boolean) => {
    const c = centsOf(m, i, free);
    if (Math.abs(c) <= tolCents) return true;
    if (!opts.ownTuning || tuning === null) return false;
    return Math.abs(free ? fold(c - tuning) : c - tuning) < OWN_TUNING_NEAREST;
  };
  const free = !!opts.octaveFree;
  /** At least 35 % of the measured window voiced (the frames it should hold, blanked click frames left out). */
  const sungEnough = (i: number) => {
    const [a, b] = measured[i];
    const blanked = inWin[i].filter((p) => p.blanked).length;
    const expected = Math.max(inWin[i].length, Math.round((b - a) / dt)) - blanked;
    return voicedIn[i].length > 0 && voicedIn[i].length >= WINDOW_VOICED_SHARE * Math.max(1, expected);
  };
  const pitchOk = (i: number, freeMode: boolean) => sungEnough(i) && voicedIn[i].filter((p) => inBand(p.m!, i, freeMode)).length >= WINDOW_IN_BAND_SHARE * voicedIn[i].length;

  const notes: WindowNote[] = [];
  const strictOk: boolean[] = [];
  const freeOk: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const [ws, we] = wins[i];
    strictOk.push(pitchOk(i, false));
    freeOk.push(pitchOk(i, true));
    const graded = free ? freeOk[i] : strictOk[i];
    const vs = voicedIn[i];
    const cents = med[i] === null ? null : Math.round(median(vs.map((p) => centsOf(p.m!, i, free))));
    // §12.4: a note written at the same pitch as the one before needs a new start near its window's start.
    let from = -Infinity;
    if (i > 0 && targets[i] === targets[i - 1]) {
      const at = reattackAt(pts, ws - R, ws + R, we, voicedIn[i - 1]);
      if (at === null) {
        notes.push({ status: 'missed', timing: null, onset: null, cents: null, midi: med[i], reattack: false });
        continue;
      }
      from = at;
    }
    const status: NoteStatus = graded ? 'ok' : sungEnough(i) ? 'wrong' : 'missed';
    let onset: number | null = null;
    if (status !== 'missed') {
      // Review fix 4: after a note of the same name (an octave leap) the onset is found at the exact octave, or the
      // previous note's tail would read as an early entry. The grade itself stays octave-free.
      const sameName = i > 0 && (((targets[i] - targets[i - 1]) % 12) + 12) % 12 === 0;
      const onsetFree = free && !sameName;
      const cand: number[] = [];
      pts.forEach((p, k) => {
        if (p.m !== null && p.t >= ws - R && p.t < we && p.t >= from && inBand(p.m, i, onsetFree)) cand.push(k);
      });
      for (const k of cand) {
        if (pts[k].t >= ws || runFrom(pts, k, i, onsetFree, inBand) >= 3) {
          onset = pts[k].t;
          break;
        }
      }
    }
    const timing: WindowTiming | null = onset === null ? null : onset < ws ? 'early' : onset <= ws + R ? 'on' : 'late';
    const octave = !strictOk[i] && freeOk[i] ? true : undefined;
    notes.push({ status, timing, onset: onset === null ? null : Math.round(onset * 1000) / 1000, cents, midi: med[i], ...(octave ? { octave } : {}) });
  }
  const ok = notes.filter((x) => x.status === 'ok').length;
  const octIdx = notes.map((x, i) => (x.octave && x.reattack === undefined ? i : -1)).filter((i) => i >= 0);
  return {
    pass: ok === n,
    accuracy: n ? ok / n : 0,
    notes,
    extra: 0,
    unclear: false,
    octaveOff: octIdx.length,
    ...(free ? { octaveNotes: octIdx.filter((i) => notes[i].status === 'ok') } : {}),
    ...(opts.ownTuning ? { tuning } : {}),
    sung: notes.map((x, i) => (x.status === 'missed' || x.midi === null ? null : { midi: Math.round(x.midi * 1000) / 1000, start: Math.round((x.onset ?? voicedIn[i][0].t) * 1000) / 1000 })),
  };
}

/** In-band voiced frames in a row from pts[k] (blanked frames skipped, not counted). */
function runFrom(pts: Pt[], k: number, i: number, free: boolean, inBand: (m: number, i: number, free: boolean) => boolean): number {
  let run = 0;
  for (let j = k; j < pts.length; j++) {
    const p = pts[j];
    if (p.blanked) continue;
    if (p.m === null || !inBand(p.m, i, free)) break;
    run++;
    if (run >= 3) break;
  }
  return run;
}

/**
 * Where a repeated note starts again: the first voiced frame after an unvoiced frame, or after a level dip of
 * REATTACK_DIP_DB under the previous note's median, inside [a, b]. null = none.
 *
 * Review fixes 1 and 6: the click falls on the beat, right where a repeated note restarts, and its blank can hide the
 * consonant. Frames next to a blanked run are judged by the blank rule only (`blankBreak`): a local dip (the frame
 * next to the blank against the voiced frames 2–3 further out on its side, REATTACK_DIP_DB), or two unvoiced frames on
 * one side, or one unvoiced frame plus a local dip on the other side (a single unvoiced frame can be click leakage
 * when the device's real latency differs from the setting). A held note's own level changes (vibrato, a taper into
 * the beat) are no break. A gap wholly inside the blank with full-level voice on both sides cannot be told from
 * legato and does not count.
 */
export function reattackAt(pts: Pt[], a: number, b: number, end: number, prevVoiced: Pt[]): number | null {
  const dip = prevVoiced.length ? median(prevVoiced.map((p) => p.rms)) * 10 ** (-REATTACK_DIP_DB / 20) : Infinity;
  const nextToBlank = (k: number) => !!pts[k - 1]?.blanked || !!pts[k + 1]?.blanked;
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k];
    if (p.t < a) continue;
    if (p.t > b) break;
    if (p.blanked) {
      let s0 = k;
      while (s0 > 0 && pts[s0 - 1].blanked) s0--; // a blank that began before the window: its real start
      let e = k;
      while (e + 1 < pts.length && pts[e + 1].blanked) e++;
      if (blankBreak(pts, s0, e, prevVoiced.length > 0)) {
        // the restart: the first voice after the blank
        for (let j = e + 1; j < pts.length && pts[j].t < end; j++) if (!pts[j].blanked && pts[j].m !== null) return pts[j].t;
      }
      k = e;
      continue;
    }
    if (nextToBlank(k)) continue; // the blank rule decides
    const gap = p.m === null;
    const low = !gap && p.rms <= dip;
    if (!gap && !low) continue;
    // …followed by the voice coming back (above the dip line) before the window ends.
    for (let j = k + 1; j < pts.length && pts[j].t < end; j++) {
      const q = pts[j];
      if (q.blanked || q.m === null) continue;
      if (gap || q.rms > dip) return q.t;
    }
  }
  return null;
}

/** Is the blanked run pts[k..e] a break? See reattackAt. `prevSung` = the previous note's window had voice (fix 2:
 *  with none, only an unvoiced frame next to the blank counts). */
export function blankBreak(pts: Pt[], k: number, e: number, prevSung: boolean): boolean {
  const unv = (j: number) => !!pts[j] && !pts[j].blanked && pts[j].m === null;
  if (!prevSung) return unv(k - 1) || unv(e + 1);
  /** The frame at `j` is a local dip against the median of the voiced frames on its side over one vibrato cycle
   *  (BLANK_REF_SEC): a vibrato trough sits a few dB under that median, a consonant's edge well under it. */
  const localDip = (j: number, side: -1 | 1) => {
    const x = pts[j];
    if (!x || x.blanked || x.m === null) return false;
    const ref: Pt[] = [];
    for (let r = j + 2 * side; r >= 0 && r < pts.length && Math.abs(pts[r].t - x.t) <= BLANK_REF_SEC; r += side) if (!pts[r].blanked && pts[r].m !== null) ref.push(pts[r]);
    return ref.length > 0 && x.rms <= median(ref.map((r) => r.rms)) * 10 ** (-REATTACK_DIP_DB / 20);
  };
  const dipBefore = localDip(k - 1, -1);
  const dipAfter = localDip(e + 1, 1);
  if (dipBefore || dipAfter) return true;
  // (a local dip on either side is a break by itself; one unvoiced frame alone is not: click leakage)
  return (unv(k - 1) && unv(k - 2)) || (unv(e + 1) && unv(e + 2));
}

/** A lesson's sung line: the window engine with a grid, else the segment grader exactly as before. */
export function gradeSungTake(frames: SungFrame[], targets: number[], grid: SungGrid | null, tolCents: number, opts: WindowOptions = {}): SungSequenceGrade | WindowGrade {
  return grid ? gradeSungWindows(frames, targets, grid, tolCents, opts) : gradeSungSequence(frames, targets, tolCents, { ownTuning: opts.ownTuning, octaveFree: opts.octaveFree });
}

/** How many notes of a windowed take are in time (on or early): the lesson's timing half (§15.1). */
export const windowInTime = (g: WindowGrade) => g.notes.filter((x) => x.timing === 'on' || x.timing === 'early').length;

/** One short line (§4.3 feedback): repeats not started again (§12.4), then early and late notes; null = nothing to say. */
export function windowTimeLine(g: WindowGrade | null, l: 'en' | 'he'): string | null {
  if (!g) return null;
  const list = (f: (x: WindowNote) => boolean) => g.notes.map((x, i) => (f(x) ? i + 1 : 0)).filter(Boolean).join(', ');
  const again = list((x) => x.reattack === false);
  const early = list((x) => x.timing === 'early');
  const late = list((x) => x.timing === 'late');
  const parts: string[] = [];
  if (again) parts.push(l === 'en' ? `Note ${again}: not started again` : `צליל ${again}: לא התחלתם אותו מחדש`);
  if (early) parts.push(l === 'en' ? `Early: note ${early}` : `מוקדם: צליל ${early}`);
  if (late) parts.push(l === 'en' ? `Late: note ${late}` : `מאוחר: צליל ${late}`);
  return parts.length ? parts.join('; ') : null;
}
