// The preview ("Listen", the coach's demo) as one timeline, owner 2026-12-05 ("the demo looks odd and its moving squares
// are not in step with the sound"). Pure. The same notes go to the audio engine and to every visual that follows it: each
// note sounds from `start` for `duration` seconds after the preview's time 0, and a visual lights it for exactly that span.
// The visual's clock is the audio clock (PianoEngine.heardNow: the output timestamp), never a timer or a guess.

import type { Drill, DynamicsGoal, ExpNote } from './drills/types';
import type { NoteEvent } from './lesson';
import { expTimeMs } from './drills/analyze';
import { cursorBeatAt } from './playhead';
import { isGuitarDrill } from './drills/events';

export interface DemoNote {
  midi: number;
  /** Seconds after the preview's time 0 the note is heard. */
  start: number;
  /** Seconds it sounds (the key is held): 95 % of its written length, at least 80 ms. */
  duration: number;
  velocity: number;
  /** The written note: beat, length (beats), hand and finger. */
  beat: number;
  dur: number;
  hand: 'R' | 'L';
  finger?: number;
}

export interface DemoTimeline {
  bpm: number;
  notes: DemoNote[];
  /** Seconds from time 0 to the end of the last sound (and a short tail). */
  length: number;
}

/** The lowest tempo a preview plays at. */
export const DEMO_MIN_BPM = 30;
/** Share of a note's written length it is held (a hair of air between repeated keys). */
export const DEMO_LEGATO = 0.95;

/** Share of a staccato note's written length it is held. */
export const DEMO_STACCATO = 0.45;
const EVEN_VEL: Partial<Record<DynamicsGoal, number>> = { 'even-pp': 0.3, 'even-p': 0.4, 'even-mf': 0.6, 'even-f': 0.82, 'even-ff': 0.92 };

/**
 * Owner 2026-12-06 (the variation layer): the demo plays the dynamics the take asks for — an even level, or the crescendo
 * out to the top note and the diminuendo back (the turning point as analyze.ts grades it: the highest onset), or the
 * reverse; accents stand out over the level. Written zone levels (dynMark, terraced), the top voice (voicing), and
 * without a goal a musical default shape (defaultShape).
 */
export function demoVelocity(d: Pick<Drill, 'notes' | 'goal' | 'spec'>): (n: ExpNote) => number {
  const g = d.goal.dynamics ?? d.spec.dynamics;
  const accent = (v: number) => (n: ExpNote) => (n.accent ? Math.min(1, Math.max(0.78, v + 0.18)) : v);
  const even = g ? EVEN_VEL[g] : undefined;
  if (even !== undefined) return accent(even);
  if (g === 'cresc' || g === 'dim-cresc') {
    const top = new Map<number, number>();
    for (const n of d.notes) top.set(n.beat, Math.max(top.get(n.beat) ?? -1, n.pitch));
    const onsets = [...top.keys()].sort((a, b) => a - b);
    let peak = 0;
    onsets.forEach((b, k) => top.get(b)! > top.get(onsets[peak])! && (peak = k));
    const last = onsets.length - 1;
    const share = (k: number) => (k <= peak ? (peak > 0 ? k / peak : 1) : last > peak ? (last - k) / (last - peak) : 0);
    const idx = new Map(onsets.map((b, k) => [b, k]));
    return (n) => {
      const s = share(idx.get(n.beat) ?? 0);
      return accent(g === 'cresc' ? 0.38 + 0.47 * s : 0.85 - 0.47 * s)(n);
    };
  }
  // Owner 2026-12-08 (every demo note was 0.60): the written level of a terraced zone, the singing top voice, and
  // without a goal a musical default — the phrase rising to its highest note and settling after it, the bar's downbeat
  // leaning a little, the left hand under the right.
  const marked = d.notes.some((n) => n.dynMark);
  if (g === 'voicing' && d.notes.some((n) => n.accent && n.hair)) {
    // balance L7–L8: the leading line swells through its hairpin (it holds its last level where none is written), the other
    // notes of its hand stay under it, a hand that only accompanies keeps its own written level
    const share = hairShares(d.notes);
    const lead = d.notes.filter((n) => n.accent).slice().sort((a, b) => a.beat - b.beat);
    const at = new Map<ExpNote, number>();
    let v = 0.46;
    for (const n of lead) {
      const s = share.get(n);
      if (n.hair && s !== undefined) v = 0.46 + HAIR_SWING * (n.hair === 'cresc' ? s : 1 - s);
      at.set(n, v);
    }
    const leads = new Set(lead.map((n) => n.hand));
    const under = (n: ExpNote): number => {
      const l = lead.reduce<ExpNote | null>((a, x) => (x.hand === n.hand && x.beat <= n.beat + 1e-6 ? x : a), null);
      return Math.max(0.24, (l ? at.get(l)! : 0.46) - 0.24);
    };
    return (n) => at.get(n) ?? (leads.has(n.hand) ? under(n) : n.dynMark ? MARK_VEL[n.dynMark] : under({ ...n, hand: lead[0].hand }));
  }
  if (marked) {
    // a written hairpin (a piece's, an expression combination's) swells across its run: a crescendo from its mark up about
    // two levels, a diminuendo down to its mark (or from a loud mark down)
    const share = hairShares(d.notes);
    return (n) => {
      const base = n.dynMark ? MARK_VEL[n.dynMark] : 0.6;
      const s = share.get(n);
      if (!n.hair || s === undefined) return accent(base)(n);
      const v = n.hair === 'cresc' ? base + HAIR_SWING * s : base >= 0.7 ? base - HAIR_SWING * s : base + HAIR_SWING * (1 - s);
      return accent(Math.max(0.2, Math.min(0.95, v)))(n);
    };
  }
  const tops = new Map<number, number>();
  for (const n of d.notes) tops.set(n.beat, Math.max(tops.get(n.beat) ?? -1, n.pitch));
  if (g === 'voicing') return (n) => accent(n.pitch === tops.get(n.beat) ? 0.74 : 0.46)(n);
  return defaultShape(d.notes, tops, accent);
}

const MARK_VEL: Record<NonNullable<ExpNote['dynMark']>, number> = { pp: 0.3, p: 0.4, mp: 0.5, mf: 0.6, f: 0.82, ff: 0.92 };
/** How far a written hairpin moves the demo (about p to f). */
const HAIR_SWING = 0.42;
/** Each hairpin note's place in its run, 0 at the start to 1 at the end (per hand; a run = consecutive onsets with one
 *  hairpin kind and segment). */
function hairShares(notes: readonly ExpNote[]): Map<ExpNote, number> {
  const out = new Map<ExpNote, number>();
  for (const h of ['R', 'L', undefined] as const) {
    const ns = notes.filter((n) => n.hand === h).slice().sort((a, b) => a.beat - b.beat);
    let run: ExpNote[] = [];
    const flush = () => {
      const bs = [...new Set(run.map((n) => n.beat))];
      for (const n of run) out.set(n, bs.length > 1 ? bs.indexOf(n.beat) / (bs.length - 1) : 1);
      run = [];
    };
    for (const n of ns) {
      const key = n.hair ? `${n.hair}|${n.hairSeg ?? 0}` : '';
      const prev = run[run.length - 1];
      if (run.length && (!key || `${prev.hair}|${prev.hairSeg ?? 0}` !== key)) flush();
      if (key) run.push(n);
    }
    flush();
  }
  return out;
}
/** The no-goal shape: an arc of ±0.06 around mf to the phrase's highest onset, +0.05 on a bar's downbeat, +0.02 on a beat,
 *  −0.06 for the left hand when both hands play; accents stand out as before. Stays inside 0.46–0.74. */
const DEFAULT_METER = 4;
function defaultShape(notes: readonly ExpNote[], tops: Map<number, number>, accent: (v: number) => (n: ExpNote) => number): (n: ExpNote) => number {
  const onsets = [...tops.keys()].sort((a, b) => a - b);
  let peak = 0;
  onsets.forEach((b, k) => tops.get(b)! > tops.get(onsets[peak])! && (peak = k));
  const last = onsets.length - 1;
  const idx = new Map(onsets.map((b, k) => [b, k]));
  const arc = (k: number) => (k <= peak ? (peak > 0 ? k / peak : 1) : last > peak ? 1 - (k - peak) / (last - peak) : 1);
  const both = notes.some((n) => n.hand === 'L') && notes.some((n) => n.hand === 'R');
  const t0 = onsets[0] ?? 0;
  return (n) => {
    const b = n.beat - t0;
    const metric = Math.abs(b / DEFAULT_METER - Math.round(b / DEFAULT_METER)) < 1e-6 ? 0.05 : Math.abs(b - Math.round(b)) < 1e-6 ? 0.02 : 0;
    const v = 0.54 + 0.12 * arc(idx.get(n.beat) ?? 0) + metric - (both && n.hand === 'L' ? 0.06 : 0);
    return accent(Math.round(Math.min(0.74, Math.max(0.46, v)) * 100) / 100)(n);
  };
}

/** The preview of `d` at `bpm`: every written note at the time a take expects it (expTimeMs: swing, the tempo map). */
export function demoTimeline(d: Drill, bpm: number): DemoTimeline {
  const b = Math.max(DEMO_MIN_BPM, bpm);
  const at = (beat: number) => expTimeMs(d, beat, b) / 1000;
  const vel = demoVelocity(d);
  const stacAll = (d.goal.articulation ?? d.spec.articulation) === 'staccato';
  const hold = (n: ExpNote) => (stacAll || n.stac ? DEMO_STACCATO : DEMO_LEGATO);
  const notes: DemoNote[] = d.notes.map((n) => ({
    midi: n.pitch,
    start: at(n.beat),
    duration: Math.max(0.08, (at(n.beat + n.dur) - at(n.beat)) * hold(n)),
    velocity: vel(n),
    beat: n.beat,
    dur: n.dur,
    hand: n.hand,
    ...(n.finger ? { finger: n.finger } : {}),
  }));
  const length = Math.max(at(d.beats), ...notes.map((n) => n.start + n.duration)) + 0.25;
  return { bpm: b, notes, length };
}

/** A piano drill's preview is played on the recorded grand (guitar and bass items keep their own sound, an item with its
 *  own sound — the tonewheel organ — keeps it). */
export const demoOnGrand = (d: Drill): boolean => !isGuitarDrill(d) && !d.sound;

/** The audio events of the timeline: exactly its notes (the unit test locks this). */
export function demoEvents(tl: DemoTimeline, grand: boolean): NoteEvent[] {
  return tl.notes.map((n) => ({ midi: n.midi, start: n.start, duration: n.duration, velocity: n.velocity, ...(grand ? { inst: 'grand' as const } : {}) }));
}

/** What the preview shows `pos` seconds after its time 0 is heard: the cursor's written beat, and the notes sounding. */
export interface DemoFrame {
  pos: number;
  beat: number;
  /** The notes sounding now, in time order (a key lit for exactly its note's duration). */
  sounding: DemoNote[];
}

export function demoFrame(d: Drill, tl: DemoTimeline, pos: number): DemoFrame {
  const sounding = tl.notes.filter((n) => pos >= n.start - 1e-9 && pos < n.start + n.duration - 1e-9);
  return { pos, beat: Math.max(0, cursorBeatAt(d, tl.bpm, pos * 1000)), sounding };
}

/** A short key for the sounding set (the screen updates only when it changes). */
export const soundingKey = (ns: readonly Pick<DemoNote, 'midi' | 'start'>[]): string => ns.map((n) => `${n.midi}@${n.start.toFixed(3)}`).join(',');

/** Rhythm items on the keys (the k-rhythm family, polyrhythms): their preview carries the pulse on drums (L-106). */
export const isRhythmDrill = (d: Pick<Drill, 'spec'>): boolean => d.spec.family === 'k-rhythm' || d.spec.kind === 'polyrhythm';

/**
 * L-106 (owner 2026-11-06/08, "rhythm exercises still sound like a piano instead of a drum"): a rhythm item's preview
 * plays the beat on the recorded kit under the written notes, so the figure is heard against a drum pulse - a kick on
 * each bar's downbeat, a closed hi-hat on every other beat, at the times a take expects (the tempo map, metric
 * modulation included). Every other item: none. The pulse is the meter only, never added music.
 */
export function demoPulse(d: Drill, tl: Pick<DemoTimeline, 'bpm'>): NoteEvent[] {
  if (!isRhythmDrill(d)) return [];
  const meter = Math.max(1, Math.round(d.meter || 4));
  const out: NoteEvent[] = [];
  for (let b = 0; b < Math.ceil(d.beats - 1e-6); b++) {
    const start = expTimeMs(d, b, tl.bpm) / 1000;
    if (b % meter === 0) out.push({ midi: 36, start, duration: 0.12, velocity: 0.55, perc: 'kick' });
    out.push({ midi: 42, start, duration: 0.05, velocity: b % meter === 0 ? 0.4 : 0.3, perc: 'hat' });
  }
  return out;
}
