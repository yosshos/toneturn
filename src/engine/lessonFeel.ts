// Lesson feel (owner 2026-12-01: "a melody in a lesson was not in swing and there was no band behind it"). Pure.
//
// One shared path for every example a quick lesson plays (MiniLessonPlayer: lessons, refreshers, "In depth", briefs).
// It changes how existing content is PERFORMED, never what it is — no new notes, no invented harmony, no humanising:
//   • swing-context lessons (the jazz area and a few jazz lessons filed elsewhere) play their eighth-note lines swung,
//     the off-beat 8th at the stylistic ratio of the tempo (touch.ts swingBand: a triplet up to ♩140, a little
//     straighter above — the same target the drills measure against). Quarter notes stay on the beat.
//   • when the example itself gives the harmony (a chord sounded before the line, as most Harris and bebop examples
//     do), the chord becomes the harmony UNDER the line: the chart band (charts.ts chartBacking, swing) plays it —
//     ride and hi-hat, walking bass, rootless comping — quietly, one bar in front so the time is set before the line.
//   • a step whose rhythm was written out on purpose (a swung or dotted melody, a straight-vs-swung comparison, free
//     timed events, a rhythm) plays exactly as written; so does every example outside the swing context.

import type { NoteEvent, Stimulus } from './lesson';
import { renderStimulus } from './lesson';
import { chartBacking, parseChord, type ChartChordEv, type ParsedChart } from './charts';
import { swingBand } from './drills/touch';
import { NO_COUNT_IN } from './drills/timeline';

export type LessonFeel = 'swing' | 'straight';

/** Jazz lessons filed outside the jazz area whose lines are swing lines. */
const SWING_ELSEWHERE = new Set(['key-sixdim', 'key-jazz', 'voice-standards', 'sp-stride', 'jazz-deceptive']);
/**
 * Jazz-area lessons played as written: the ballads (straight-ish, rubato 8ths) and the walking-bass lessons, whose
 * even runs are quarter notes at any spacing (a 0.3 s run there is ♩ = 200, not 8ths), and the arranged endings (the
 * Basie ending: the band stops and the piano answers in its own rhythm).
 */
const NOT_SWING = new Set(['ctx-intros-endings', 'gig-endings', 'gig-tune', 'gig-ballad', 'ctx-ballad', 'bass-swing', 'bass-form', 'bass-standards', 'bass-blues-walk', 'walk-approach', 'bh-m6-bass']);
/**
 * Lessons whose chords are the subject (voicings, comping, chord families): the band's own comping voicings would
 * blur what is being shown, so their lines swing but no band plays.
 */
const NO_BAND = new Set([
  'voicing-type', 'comping', 'g-jazz-comp', 'sp-comping', 'organ-comping', 'polychords', 'planing', 'borrowed-ext', 'key-jazz', 'key-sixdim',
  'bh-block', 'bh-family', 'bh-convert', 'bh-convert-2', 'bh-brothers', 'bh-dim-roles', 'bh-borrow', 'guide-tones', 'voice-guide-tones', 'harmonize-melody', 'reharm-tune', 'reharm-own',
]);
/** A step that talks about even / straight 8ths keeps its 8ths as written. */
const EVEN_TALK = /\b(even|straight)\s+(8ths|eighths|eighth notes)\b|\b(8ths|eighths)\s+(even|straight)\b/i;

/** The feel a lesson's examples are played in. */
export function lessonFeel(lesson: { id: string; area: string }): LessonFeel {
  if (NOT_SWING.has(lesson.id)) return 'straight';
  return lesson.area === 'jazz' || SWING_ELSEWHERE.has(lesson.id) ? 'swing' : 'straight';
}
export const lessonHasBand = (lesson: { id: string }): boolean => !NO_BAND.has(lesson.id);

/** The longest note-to-note gap (seconds) a 'notes' run is read as eighths: ♪ = 0.34 s is ♩ ≈ 88. Slower = quarters. */
export const EIGHTH_MAX = 0.34;
/** The band under a lesson example: well below the line (chartBacking's levels are a play-along's). */
export const BAND_GAIN = 0.5;
const EPS = 1e-6;

/** A melodic line read as rhythm on a beat grid: onsets and lengths in beats, at a tempo. */
interface Line {
  midis: number[];
  /** Note values in beats (onset to next onset; the last one its own length). */
  beats: number[];
  bpm: number;
}

const onsetsOf = (beats: number[]): number[] => {
  const out: number[] = [];
  let t = 0;
  for (const b of beats) {
    out.push(t);
    t += b;
  }
  return out;
};
const onHalfGrid = (x: number) => Math.abs(x * 2 - Math.round(x * 2)) < 1e-4;

/** The line a stimulus is, when it is a plain eighth / quarter line (null: anything else, or a rhythm written out). */
function lineOf(s: Stimulus): Line | null {
  if (s.kind === 'notes') {
    if (!s.midis.length) return null;
    // a run of even notes: eighths up to EIGHTH_MAX apart, else quarters (which never swing)
    return s.each <= EIGHTH_MAX ? { midis: s.midis, beats: s.midis.map(() => 0.5), bpm: 30 / s.each } : { midis: s.midis, beats: s.midis.map(() => 1), bpm: 60 / s.each };
  }
  if (s.kind === 'melody') {
    // only melodies written on the plain 8th grid; triplet, dotted or 16th rhythms are the author's own feel
    if (!s.midis.length || !onsetsOf(s.beats.slice(0, s.midis.length)).every(onHalfGrid)) return null;
    return { midis: s.midis, beats: s.midis.map((_, i) => s.beats[i] ?? 1), bpm: s.bpm };
  }
  return null;
}

/** A melody stimulus whose rhythm is written out (not on the plain 8th grid): the step's feel is the author's. */
function writtenFeel(s: Stimulus): boolean {
  if (s.kind === 'events' || s.kind === 'rhythm' || s.kind === 'fx') return true;
  if (s.kind === 'melody') return !onsetsOf(s.beats.slice(0, s.midis.length)).every(onHalfGrid);
  return false;
}

/** The swing ratio at a tempo (the off-beat 8th's place in the beat). */
export const swingRatioAt = (bpm: number): number => swingBand(bpm).target;

/** A beat position swung: an off-beat 8th (x.5) moves to x + ratio; beats stay. */
export const swingPos = (b: number, ratio: number): number => {
  const k = Math.floor(b + EPS);
  return Math.abs(b - k - 0.5) < 1e-4 ? k + ratio : b;
};

/** A line's notes swung, as events from 0 (seconds) and the line's length in beats. */
function lineEvents(l: Line, swing: boolean, bpm = l.bpm): { events: NoteEvent[]; beats: number } {
  const beat = 60 / bpm;
  const ratio = swingRatioAt(bpm);
  const on = onsetsOf(l.beats);
  const total = on[on.length - 1] + l.beats[l.beats.length - 1];
  const at = (b: number) => (swing ? swingPos(b, ratio) : b);
  const events = l.midis.map((midi, i) => {
    const s = at(on[i]);
    const e = i + 1 < on.length ? at(on[i + 1]) : at(on[i]) + l.beats[i];
    return { midi, start: s * beat, duration: Math.max(0.05, (e - s) * beat * 0.93), velocity: 0.7 };
  });
  return { events, beats: total };
}

/** Is the line one that swings (it has off-beat 8ths)? */
const swingsAny = (l: Line) => onsetsOf(l.beats).some((b) => Math.abs(b - Math.round(b)) > 1e-4);

/** The swung version of a step's stimuli without a band (lines re-timed; everything else as written). */
export function swingStimuli(play: Stimulus[]): Stimulus[] {
  if (play.some(writtenFeel)) return play;
  return play.map((s) => {
    const l = lineOf(s);
    if (!l || !swingsAny(l)) return s;
    const { events, beats } = lineEvents(l, true);
    // the same small breath after the line as renderStimulus gives a run
    return { kind: 'events', events, length: (beats * 60) / l.bpm + 0.15 };
  });
}

// ---------------------------------------------------------------- the chord a lesson example sounds

const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** The qualities a sounded chord is matched against (symbols charts.ts reads), simplest first. */
const SUFFIXES = ['', 'm', 'dim', 'aug', '7', 'maj7', 'm7', 'm7b5', 'dim7', '6', 'm6', 'mM7', 'sus4', '7sus4', '9', 'maj9', 'm9', '7b9', '7#9', '7#11', '7b13', '7#5', '13', '69', 'm11', 'maj7#11', 'maj7#5'];

/**
 * The chord symbol of a sounded chord, read from its own notes: the lowest note's (else another note's) quality whose
 * tones are exactly the chord's, the 5th alone allowed to be left out (shell and rootless voicings). Null when it is
 * not clearly one chord (fewer than three pitch classes, or no exact match): then no band plays.
 */
export function chordOfMidis(midis: number[]): ChartChordEv | null {
  if (!midis.length) return null;
  const lo = Math.min(...midis);
  const pcs = [...new Set(midis.map((m) => ((m % 12) + 12) % 12))];
  if (pcs.length < 3) return null;
  const bass = ((lo % 12) + 12) % 12;
  const roots = [bass, ...pcs.filter((p) => p !== bass)];
  for (const root of roots) {
    const rel = new Set(pcs.map((p) => (p - root + 12) % 12));
    for (const suf of SUFFIXES) {
      const sym = FLATS[root] + suf + (root === bass ? '' : '/' + FLATS[bass]);
      const c = parseChord(sym);
      if (!c) continue;
      const q = new Set(c.iv.map((x) => x % 12));
      const inChord = [...rel].every((x) => q.has(x));
      const missing = [...q].filter((x) => !rel.has(x));
      if (inChord && missing.every((x) => x === 7)) return { ...c, sym, beats: 0, bar: 0, at: 0 };
    }
  }
  return null;
}

// ---------------------------------------------------------------- the band under a line

export interface BandPlan {
  /** The chart the band plays (with the lead-in bar). */
  chart: ParsedChart;
  bpm: number;
  /** The line's notes, in beats from the chart's start (after the lead-in). */
  melody: { midi: number; beat: number; len: number }[];
  /** Beats the band plays (whole bars). */
  total: number;
}

/**
 * The band plan of a step: (chord, rest*, line, (rest | line)*)+ and an optional final chord, every chord a clear one,
 * every line a plain 8th / quarter line in the treble. Anything else: null (no band; the line may still swing).
 */
export function bandPlan(play: Stimulus[]): BandPlan | null {
  if (play.some(writtenFeel)) return null;
  type Item = { k: 'chord'; c: ChartChordEv } | { k: 'line'; l: Line } | { k: 'rest'; d: number };
  const items: Item[] = [];
  for (const s of play) {
    if (s.kind === 'chord') {
      if (s.arpeggio) return null;
      const c = chordOfMidis(s.midis);
      if (!c) return null;
      items.push({ k: 'chord', c });
    } else if (s.kind === 'rest') items.push({ k: 'rest', d: s.duration });
    else {
      const l = lineOf(s);
      if (!l) return null;
      items.push({ k: 'line', l });
    }
  }
  const firstLine = items.findIndex((x) => x.k === 'line');
  if (firstLine < 0 || !items.slice(0, firstLine).some((x) => x.k === 'chord')) return null;
  const lines = items.filter((x): x is { k: 'line'; l: Line } => x.k === 'line').map((x) => x.l);
  // a line in the bass register would sit on the walking bass
  if (lines.some((l) => Math.min(...l.midis) < 48)) return null;
  // the tempo: the first line's; the others keep their note values at it
  const bpm = lines[0].bpm;
  if (bpm < 70 || bpm > 220) return null;
  const beatSec = 60 / bpm;
  const LEAD = 4;
  const segs: { c: ChartChordEv; from: number }[] = [];
  const melody: BandPlan['melody'] = [];
  let t = 0;
  let lastWasChord = false;
  for (const it of items) {
    if (it.k === 'chord') {
      // two chords with no line between: which one the line is over is not clear
      if (lastWasChord) return null;
      t = Math.ceil(t / 2 - EPS) * 2; // chords change on 1 or 3
      segs.push({ c: it.c, from: t });
      lastWasChord = true;
    } else if (it.k === 'rest') {
      // a rest right after a chord is the gap the block chord needed; under the band the line comes in at once
      if (!lastWasChord) t += Math.round(it.d / beatSec);
    } else {
      t = Math.ceil(t - EPS); // a line starts on a beat
      const on = onsetsOf(it.l.beats);
      it.l.midis.forEach((midi, i) => melody.push({ midi, beat: t + on[i], len: it.l.beats[i] }));
      t += on[on.length - 1] + it.l.beats[it.l.beats.length - 1];
      lastWasChord = false;
    }
  }
  // the last note sounds at least a beat; the band rounds up to the bar (at least one beat after the line)
  const last = melody[melody.length - 1];
  last.len = Math.max(last.len, 1);
  const end = Math.max(t, last.beat + last.len, (segs[segs.length - 1]?.from ?? 0) + 2);
  const total = Math.ceil((end + 1 - EPS) / 4) * 4;
  // the chart: a lead-in bar on the first chord, the segments, and one more bar of the last chord so a comping push at
  // the very end voices the last chord, not the first (the bar is cut off)
  const chords: ChartChordEv[] = [];
  const add = (c: ChartChordEv, from: number, to: number) => {
    if (to <= from) return;
    // the same chord carrying on is one chord (the walking bass and the comping hear no change there)
    const prev = chords[chords.length - 1];
    if (prev && prev.sym === c.sym && prev.bar * 4 + prev.at + prev.beats === from) {
      prev.beats += to - from;
      return;
    }
    chords.push({ ...c, bar: Math.floor(from / 4), at: from % 4, beats: to - from });
  };
  add(segs[0].c, 0, LEAD);
  segs.forEach((s, i) => add(s.c, LEAD + s.from, LEAD + (i + 1 < segs.length ? segs[i + 1].from : total + 4)));
  const bars = (LEAD + total + 4) / 4;
  return { chart: { chords, bars, errors: [] }, bpm, melody: melody.map((m) => ({ ...m, beat: m.beat + LEAD })), total: LEAD + total };
}

/** The events of a band plan: the swung line over the chart band in swing, quietly, cut at the plan's end. */
export function bandEvents(plan: BandPlan): { events: NoteEvent[]; length: number } {
  const beat = 60 / plan.bpm;
  const ratio = swingRatioAt(plan.bpm);
  const endSec = plan.total * beat;
  // the feel demo's band, heard (not a take): countIn NO_COUNT_IN
  const back = chartBacking(plan.chart, 'swing', plan.bpm, 1, 4, { countIn: NO_COUNT_IN });
  const events: NoteEvent[] = [];
  for (const e of back.events) {
    if (e.start >= endSec - 1e-6 || e.perc === 'crash') continue;
    // the comping keeps to the piano even in the bass course (its own voice would take the low notes)
    events.push({ ...e, velocity: e.velocity * BAND_GAIN, ...(e.perc || e.inst ? {} : { inst: 'piano' as const }) });
  }
  plan.melody.forEach((m, i) => {
    const s = swingPos(m.beat, ratio);
    const next = plan.melody[i + 1];
    const e = next && next.beat < m.beat + m.len + EPS ? swingPos(next.beat, ratio) : swingPos(m.beat, ratio) + m.len;
    events.push({ midi: m.midi, start: s * beat, duration: Math.max(0.05, (e - s) * beat * 0.93), velocity: 0.74 });
  });
  events.sort((a, b) => a.start - b.start);
  return { events, length: endSec + 0.6 };
}

/** Does any example of the lesson (core or in depth) play over the band? */
type StepLike = { play?: Stimulus[]; say?: { en: string } };
export function lessonUsesBand(lesson: { id: string; area: string; steps: StepLike[]; more?: StepLike[] }): boolean {
  if (lessonFeel(lesson) !== 'swing' || !lessonHasBand(lesson)) return false;
  return [...lesson.steps, ...(lesson.more ?? [])].some((s) => !!s.play?.length && !EVEN_TALK.test(s.say?.en ?? '') && bandPlan(s.play) !== null);
}

/**
 * What a lesson example plays: in a swing-context lesson its lines swung, over the band when the example gives the
 * chord; otherwise exactly as written (renderStimulus).
 */
export function renderLessonExample(play: Stimulus[], lesson: { id: string; area: string } | null, say?: string): { events: NoteEvent[]; length: number; band: boolean } {
  if (!lesson || lessonFeel(lesson) !== 'swing' || (say && EVEN_TALK.test(say))) return { ...renderStimulus(play), band: false };
  const plan = lessonHasBand(lesson) ? bandPlan(play) : null;
  if (plan) return { ...bandEvents(plan), band: true };
  return { ...renderStimulus(swingStimuli(play)), band: false };
}
