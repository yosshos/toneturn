// Sing Your Line (docs/SPEC-SING-YOUR-LINE.md, owner-approved 2026-12-18): hear a line inside, sing it, then play it
// on a MIDI keyboard. This module is the game's own part — the level table (§4.1), the anti-degenerate rules on the sung
// line (§4.2), the voice-to-line step (§6.2), the played-vs-sung verdict (§6.3), Together's grade (§5.2), the bleed
// self-test (§5.2), the gates (O5) and the retry policy (§3.3). Everything else is a shared engine: the run frame and
// matcher (beginnerRun.ts), the segmenter (memory.segmentNotes), the Ear sung rule (sungRule.ts), the one window grader
// (sungWindows.gradeSungWindows), the free-time matcher (transcribe.comparePhrase), the bleed gate (bleed.ts), the
// ladder record (gameTiers.ts). Pure.
//
// Never: a Path step, a sub-area take, a level, a rating event. The game writes only its own ladder record and game XP.

import { bWindow, clampLevel, lapOutcome, matchLap, type BEvent, type BJudge, type BLap, type BLapOutcome, type BMark, type BTarget } from './beginnerRun';
import { segmentNotes } from './memory';
import { sungRule } from './sungRule';
import { gradeSungWindows, type WindowGrade } from './sungWindows';
import { comparePhrase, type HeardNote, type Phrase } from './transcribe';
import { hzToMidi } from './pitch';
import { K_I } from './practice/keySets';
import type { SungFrame } from './sing';
import type { LadderStage } from './gameTiers';

export type SLStage = LadderStage;
export const SL_STAGES: SLStage[] = ['a', 'b', 'c', 'd'];
export const SL_LEVELS = 9;

const pc = (n: number) => ((Math.round(n) % 12) + 12) % 12;

// ---------------------------------------------------------------- the level table (§4.1; every number a guess)

export type Backdrop = 'drone' | 'chord' | 'iiVI' | 'iiVImin' | 'turn' | 'blues' | 'jazzblues' | 'standard';
export type MatchKind = 'names' | 'contour' | 'loose' | 'tight' | 'register';
export type NoteSet = 'deg5' | 'scale' | 'approach' | 'blue' | 'tension' | 'altered';
export type Required = 'third' | 'fourth' | 'approach' | 'enclosure' | null;

export interface SLLevel {
  level: number;
  minNotes: number;
  maxNotes: number;
  /** The sung window, in bars of 4. */
  bars: number;
  backdrops: Backdrop[];
  notes: NoteSet;
  required: Required;
  /** The rhythm grid the sung line is read on for the rules and the Why? staff (beats). */
  grid: number;
  bpm: [number, number];
  /** The widest the line may reach (semitones), null = the voice range (D9 applies L0–L3 only). */
  span: number | null;
  match: MatchKind;
}

export const SL_TABLE: SLLevel[] = [
  { level: 0, minNotes: 3, maxNotes: 3, bars: 1, backdrops: ['drone'], notes: 'deg5', required: null, grid: 1, bpm: [60, 72], span: 7, match: 'names' },
  { level: 1, minNotes: 4, maxNotes: 5, bars: 1, backdrops: ['chord'], notes: 'scale', required: 'third', grid: 1, bpm: [63, 76], span: 9, match: 'names' },
  { level: 2, minNotes: 5, maxNotes: 8, bars: 2, backdrops: ['chord'], notes: 'scale', required: 'fourth', grid: 1, bpm: [66, 84], span: 12, match: 'names' },
  { level: 3, minNotes: 6, maxNotes: 10, bars: 2, backdrops: ['iiVI'], notes: 'scale', required: null, grid: 0.5, bpm: [72, 92], span: 12, match: 'contour' },
  { level: 4, minNotes: 6, maxNotes: 12, bars: 2, backdrops: ['iiVI', 'iiVImin'], notes: 'approach', required: 'approach', grid: 0.5, bpm: [76, 100], span: null, match: 'loose' },
  { level: 5, minNotes: 8, maxNotes: 14, bars: 2, backdrops: ['iiVI', 'iiVImin', 'turn'], notes: 'approach', required: 'approach', grid: 0.5, bpm: [80, 112], span: null, match: 'tight' },
  { level: 6, minNotes: 10, maxNotes: 20, bars: 4, backdrops: ['blues'], notes: 'blue', required: null, grid: 0.5, bpm: [88, 120], span: null, match: 'tight' },
  { level: 7, minNotes: 12, maxNotes: 24, bars: 4, backdrops: ['jazzblues'], notes: 'tension', required: 'enclosure', grid: 0.5, bpm: [96, 132], span: null, match: 'register' },
  { level: 8, minNotes: 12, maxNotes: 28, bars: 4, backdrops: ['standard'], notes: 'altered', required: null, grid: 0.5, bpm: [104, 144], span: null, match: 'register' },
];
export const slLevel = (level: number): SLLevel => SL_TABLE[clampLevel(level, 'singline')];

/** D2: distinct pitch classes. */
export const minDistinct = (level: number, n: number): number => (level <= 0 ? 2 : level === 1 ? 3 : level <= 3 ? 4 : Math.min(5, Math.ceil(n / 2)));
/** D3: the longest run of one note (the note plus 2 repeats, Q3). */
export const MAX_SAME_RUN = 3;
/** D4: direction changes. */
export const minTurns = (level: number): number => (level <= 2 ? 1 : level <= 5 ? 2 : 3);
/** D8: a line may not repeat one of this player's last lines at this level. */
export const D8_WINDOW = 5;
/** §6.2: a note this close (¢) to the half-way point keeps both names. */
export const AMBIGUOUS_CENTS = 15;
/** §6.2: a sliding median when the line drifts more than this (¢) end to end. */
export const DRIFT_CENTS = 50;
/** §3.3: more than this share of ambiguous notes is a retry. */
export const UNCLEAR_SHARE = 0.3;
/** §3.2: frames are attributed to the line up to the output latency + this (ms) after the window. */
export const SING_TAIL_MS = 150;
/** §3.3: retries in a row in one lap before the one pause; retries in a run before the run ends. */
export const RETRY_PAUSE = 3;
export const RETRY_STOP = 6;
/** §5.2: note-ons this close (ms) are one onset of Together's reference line. */
export const ONSET_GROUP_MS = 40;
/** §5.2: a played pitch the mic reads back within this (¢) is bleed. */
export const BLEED_CENTS = 65;
/** §4.2: the shortest sung note value (s) at the level's tempo. */
export const SUNG_NOTE_FLOOR = 0.2;
/** §6.1: bWindow slack of the loose and tight rhythm rules. */
export const SLACK_LOOSE = 1.3;
export const SLACK_TIGHT = 1.0;

/** The stage's tempo: b starts at the level's start tempo; c adds the run's boost up to the target (§4.3). */
export const stageBpm = (level: number, stage: SLStage, boost = 0): number => {
  const [lo, hi] = slLevel(level).bpm;
  return stage === 'c' ? Math.min(hi, lo + 4 * boost) : lo;
};
/** The key pool of a level: the Improvise key set of the same level (K_I(L), §4.1 Keys). */
export const levelKeys = (level: number): readonly number[] => {
  const k = K_I[clampLevel(level, 'singline')];
  return k.maj;
};

// ---------------------------------------------------------------- the backdrop's chart (rules, never composed music)

export type ChordQ = 'maj' | 'min' | 'maj7' | 'm7' | '7' | 'm7b5' | 'dim7';
export interface SLChord {
  /** Root, semitones above the key. */
  root: number;
  q: ChordQ;
  /** Beats it lasts. */
  beats: number;
}
const Q_TONES: Record<ChordQ, number[]> = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9] };
export const chordTones = (key: number, c: SLChord): number[] => Q_TONES[c.q].map((x) => pc(key + c.root + x));
const ch = (root: number, q: ChordQ, beats: number): SLChord => ({ root, q, beats });

/** The chart of a lap: the level's form (roman numerals only), one window long; `minor` for a minor-key chart. */
export function lapChart(level: number, lap: number, seed: number): { chart: SLChord[]; minor: boolean; backdrop: Backdrop } {
  const L = slLevel(level);
  const pick = (n: number) => (((seed >>> 3) + lap * 7) >>> 0) % n;
  const backdrop = L.backdrops[pick(L.backdrops.length)];
  switch (backdrop) {
    case 'drone':
      return { chart: [ch(0, 'maj', 4 * L.bars)], minor: false, backdrop };
    case 'chord': {
      const minor = level >= 2 && pick(2) === 1;
      return { chart: [ch(0, minor ? 'min' : level >= 2 ? 'maj7' : 'maj', 4 * L.bars)], minor, backdrop };
    }
    case 'iiVI':
      return { chart: [ch(2, 'm7', 2), ch(7, '7', 2), ch(0, 'maj7', 4)], minor: false, backdrop };
    case 'iiVImin':
      return { chart: [ch(2, 'm7b5', 2), ch(7, '7', 2), ch(0, 'min', 4)], minor: true, backdrop };
    case 'turn':
      return { chart: [ch(0, 'maj7', 2), ch(9, 'm7', 2), ch(2, 'm7', 2), ch(7, '7', 2)], minor: false, backdrop };
    case 'blues': {
      // a 12-bar blues, one 4-bar segment a lap
      const seg = [[ch(0, '7', 4), ch(5, '7', 4), ch(0, '7', 8)], [ch(5, '7', 8), ch(0, '7', 8)], [ch(7, '7', 4), ch(5, '7', 4), ch(0, '7', 4), ch(7, '7', 4)]][(lap >>> 0) % 3];
      return { chart: seg, minor: false, backdrop };
    }
    case 'jazzblues': {
      const seg = [
        [ch(0, '7', 4), ch(5, '7', 4), ch(0, '7', 4), ch(7, 'm7', 2), ch(0, '7', 2)],
        [ch(5, '7', 4), ch(6, 'dim7', 4), ch(0, '7', 4), ch(9, '7', 4)],
        [ch(2, 'm7', 4), ch(7, '7', 4), ch(0, '7', 2), ch(9, '7', 2), ch(2, 'm7', 2), ch(7, '7', 2)],
      ][(lap >>> 0) % 3];
      return { chart: seg, minor: false, backdrop };
    }
    case 'standard': {
      // ii–V chains as standards use them (rhythm-changes A and a descending ii–V chain; changes only, never a melody)
      const seg = [
        [ch(0, 'maj7', 2), ch(9, '7', 2), ch(2, 'm7', 2), ch(7, '7', 2), ch(4, 'm7', 2), ch(9, '7', 2), ch(2, 'm7', 2), ch(7, '7', 2)],
        [ch(4, 'm7', 2), ch(9, '7', 2), ch(2, 'm7', 2), ch(7, '7', 2), ch(0, 'maj7', 8)],
      ][(lap >>> 0) % 2];
      return { chart: seg, minor: false, backdrop };
    }
  }
}
/** The chord sounding at beat `b` of the window. */
export function chordAt(chart: SLChord[], b: number): SLChord {
  let t = 0;
  for (const c of chart) {
    if (b < t + c.beats) return c;
    t += c.beats;
  }
  return chart[chart.length - 1];
}

// ---------------------------------------------------------------- the sung line

/** One note of the line as the voice gave it (§6.2). */
export interface SLNote {
  /** The nearest semitone after the take's own tuning (register kept). */
  midi: number;
  /** The names that count: one, or two when the note sat half-way (ambiguous). */
  pcs: number[];
  ambiguous: boolean;
  /** Onset and end, s on the window's clock (0 = the window's first beat, latency removed). */
  t: number;
  end: number;
}

const median = (xs: number[]): number => {
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0;
};

/**
 * Frames of the sing window → the line (§6.2): segmentNotes with the re-attack split, the take's own tuning removed
 * (a sliding median over the last 3 notes when the line drifts more than 50 ¢), the nearest semitone, and both
 * neighbours for a note within 15 ¢ of the half-way point. `t0` = the window's first beat on the frames' clock.
 */
export function lineFromFrames(frames: SungFrame[], t0: number): SLNote[] {
  const raw = segmentNotes(frames, { splitOnAttack: true });
  if (!raw.length) return [];
  // each note's offset from its nearest semitone, unwrapped along the line (a slow drift past 50 ¢ stays one drift)
  const offs = raw.map((n) => n.midi - Math.round(n.midi));
  for (let i = 1; i < offs.length; i++) {
    while (offs[i] - offs[i - 1] > 0.5) offs[i] -= 1;
    while (offs[i] - offs[i - 1] < -0.5) offs[i] += 1;
  }
  const drift = Math.abs(offs[offs.length - 1] - offs[0]) * 100 > DRIFT_CENTS;
  const whole = median(offs);
  return raw.map((n, i) => {
    const own = drift ? median(offs.slice(Math.max(0, i - 2), i + 1)) : whole;
    const m = n.midi - own;
    const lo = Math.floor(m);
    const amb = Math.abs(m - lo - 0.5) * 100 <= AMBIGUOUS_CENTS;
    const near = Math.round(m);
    return { midi: near, pcs: amb ? [pc(lo), pc(lo + 1)] : [pc(near)], ambiguous: amb, t: n.start - t0, end: n.end - t0 };
  });
}

/** Frames attributed to a sing window: from its first beat to its end plus the output latency + 150 ms (§3.2). */
export function windowFramesOf(frames: SungFrame[], t0: number, t1: number, outLatencyMs: number): SungFrame[] {
  const until = t1 + (outLatencyMs + SING_TAIL_MS) / 1000;
  return frames.filter((f) => f.t >= t0 && f.t <= until);
}

// ---------------------------------------------------------------- the anti-degenerate rules (§4.2)

export type RetryCause = 'voice' | 'keys' | 'held' | 'unclear' | 'd1.short' | 'd1.long' | 'd2' | 'd3' | 'd4.up' | 'd4.down' | 'd4.more' | 'd5' | 'd6.third' | 'd6.fourth' | 'd6.approach' | 'd6.enclosure' | 'd7' | 'd8' | 'd9';
/** A retry: its copy key (singline.retry.* / singline.d*) and the numbers the line fills in. */
export interface SLRetry {
  cause: RetryCause;
  n?: number;
  m?: number;
  k?: number;
  key?: number;
  chord?: SLChord;
}

export interface LineCtx {
  level: number;
  key: number;
  minor: boolean;
  chart: SLChord[];
  /** Seconds per beat. */
  beat: number;
  /** Hashes of this player's last lines at this level (D8). */
  recent: string[];
}

/** Scale steps of the key (major or natural minor; the minor V7's leading tone is a chord tone, so it passes D5). */
const scaleOf = (key: number, minor: boolean) => (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => pc(key + x));

/** The beat of a sung note's onset, snapped to the level's grid (rules and the Why? staff only, §6.2 step 5). */
export const snapBeat = (t: number, beat: number, grid: number): number => Math.max(0, Math.round(t / beat / grid) * grid);

/** Is note i a chromatic approach: outside the scale, a half step into the next note, which is a chord tone? */
function isApproach(line: SLNote[], i: number, ctx: LineCtx): boolean {
  const nx = line[i + 1];
  if (!nx) return false;
  const c = chordAt(ctx.chart, snapBeat(nx.t, ctx.beat, slLevel(ctx.level).grid));
  const ct = chordTones(ctx.key, c);
  return Math.abs(nx.midi - line[i].midi) === 1 && nx.pcs.some((p) => ct.includes(p));
}
/** Enclosure: a note a step from a chord tone that the line reaches within the next two notes, from the other side. */
function isEnclosure(line: SLNote[], i: number, ctx: LineCtx): boolean {
  for (const j of [i + 1, i + 2]) {
    const tgt = line[j];
    if (!tgt) continue;
    const c = chordAt(ctx.chart, snapBeat(tgt.t, ctx.beat, slLevel(ctx.level).grid));
    const ct = chordTones(ctx.key, c);
    const d = line[i].midi - tgt.midi;
    if (Math.abs(d) >= 1 && Math.abs(d) <= 2 && tgt.pcs.some((p) => ct.includes(p))) {
      if (j === i + 2 && Math.sign(line[i + 1].midi - tgt.midi) === Math.sign(d)) continue;
      return true;
    }
  }
  return false;
}
/** A tension (9, 11, 13) or an altered tension (L8: ♭9 ♯9 ♯11 ♭13) on a dominant chord. */
function tensionOn(p: number, key: number, c: SLChord, altered: boolean): boolean {
  if (c.q !== '7') return false;
  const d = pc(p - key - c.root);
  return [2, 5, 9].includes(d) || (altered && [1, 3, 6, 8].includes(d));
}

/** Is note i inside the level's note set (D5)? An ambiguous note counts when either name is. */
function inSet(line: SLNote[], i: number, ctx: LineCtx): boolean {
  const L = slLevel(ctx.level);
  const n = line[i];
  const c = chordAt(ctx.chart, snapBeat(n.t, ctx.beat, L.grid));
  const ct = chordTones(ctx.key, c);
  const sc = scaleOf(ctx.key, ctx.minor);
  const ok = (p: number): boolean => {
    if (L.notes === 'deg5') return [0, 2, 4, 5, 7].map((x) => pc(ctx.key + x)).includes(p);
    if (sc.includes(p) || ct.includes(p)) return true;
    if (L.notes === 'scale') return false;
    if ((L.notes === 'blue' || L.notes === 'tension' || L.notes === 'altered') && c.q === '7' && [3, 6, 10].includes(pc(p - ctx.key - c.root))) return true;
    if ((L.notes === 'tension' || L.notes === 'altered') && tensionOn(p, ctx.key, c, L.notes === 'altered')) return true;
    return false;
  };
  if (n.pcs.some(ok)) return true;
  // chromatic notes the level allows: approach notes (L4+), enclosures (L7+)
  if (L.notes !== 'deg5' && L.notes !== 'scale' && isApproach(line, i, ctx)) return true;
  if ((L.notes === 'blue' || L.notes === 'tension' || L.notes === 'altered') && isEnclosure(line, i, ctx)) return true;
  return false;
}

/** The interval-and-rhythm hash of a line (D8): degrees relative to the key + snapped onsets — transposition-invariant. */
export function lineHash(line: SLNote[], key: number, beat: number, grid: number): string {
  return line.map((n) => `${pc(n.midi - key)}@${snapBeat(n.t, beat, grid)}`).join(',');
}

/** The direction changes of a line (repeated notes neither turn nor break a direction). */
export function turnsOf(line: SLNote[]): { turns: number; dir: 1 | -1 | 0 } {
  let last = 0;
  let turns = 0;
  let first: 1 | -1 | 0 = 0;
  for (let i = 1; i < line.length; i++) {
    const d = Math.sign(line[i].midi - line[i - 1].midi);
    if (!d) continue;
    if (!first) first = d as 1 | -1;
    if (last && d !== last) turns++;
    last = d;
  }
  return { turns, dir: first };
}

/** The first broken rule of a sung line (§4.2, D1–D9 in order), or null when the line may be played. */
export function checkLine(line: SLNote[], ctx: LineCtx): SLRetry | null {
  const L = slLevel(ctx.level);
  const n = line.length;
  if (!n) return { cause: 'voice' };
  if (line.filter((x) => x.ambiguous).length > UNCLEAR_SHARE * n) return { cause: 'unclear' };
  // D1
  if (n < L.minNotes) return { cause: 'd1.short', n, m: L.minNotes };
  if (n > L.maxNotes) return { cause: 'd1.long', n: L.bars };
  // D2
  const distinct = new Set(line.map((x) => x.pcs[0])).size;
  const need = minDistinct(ctx.level, n);
  if (distinct < need) return { cause: 'd2', n: distinct, m: need };
  // D3
  let run = 1;
  for (let i = 1; i < n; i++) {
    run = line[i].midi === line[i - 1].midi ? run + 1 : 1;
    if (run > MAX_SAME_RUN) {
      let r = run;
      for (let j = i + 1; j < n && line[j].midi === line[i].midi; j++) r++;
      return { cause: 'd3', n: r };
    }
  }
  // D4
  const tw = turnsOf(line);
  const turnsNeed = minTurns(ctx.level);
  if (tw.turns < turnsNeed) return tw.turns === 0 && turnsNeed === 1 ? { cause: tw.dir < 0 ? 'd4.down' : 'd4.up' } : { cause: 'd4.more', n: turnsNeed };
  // D5
  for (let i = 0; i < n; i++) if (!inSet(line, i, ctx)) return { cause: 'd5', k: i + 1, key: ctx.key };
  // D6
  if (L.required) {
    const ivs = line.slice(1).map((x, i) => Math.abs(x.midi - line[i].midi));
    const has =
      L.required === 'third'
        ? ivs.some((v) => v === 3 || v === 4)
        : L.required === 'fourth'
          ? ivs.some((v) => v >= 5)
          : L.required === 'approach'
            ? line.some((x, i) => !scaleOf(ctx.key, ctx.minor).some((p) => x.pcs.includes(p)) && isApproach(line, i, ctx))
            : line.some((x, i) => isEnclosure(line, i, ctx) || tensionOn(x.pcs[0], ctx.key, chordAt(ctx.chart, snapBeat(x.t, ctx.beat, L.grid)), ctx.level >= 8));
    if (!has) return { cause: `d6.${L.required}` as RetryCause };
  }
  // D7 (L5+): the last note is a chord tone of the last chord
  if (ctx.level >= 5) {
    const last = ctx.chart[ctx.chart.length - 1];
    if (!line[n - 1].pcs.some((p) => chordTones(ctx.key, last).includes(p))) return { cause: 'd7', chord: last };
  }
  // D8
  const h = lineHash(line, ctx.key, ctx.beat, L.grid);
  if (ctx.recent.slice(-D8_WINDOW).includes(h)) return { cause: 'd8' };
  // D9 (L0–L3)
  if (L.span !== null) {
    const ms = line.map((x) => x.midi);
    if (Math.max(...ms) - Math.min(...ms) > L.span) return { cause: 'd9', n: L.span };
  }
  return null;
}

// ---------------------------------------------------------------- the sing phase's void (§3.2 step 1)

/** A MIDI event during the sing phase: a note-on, or the sustain pedal (CC64 value). */
export interface SingPhaseEvent {
  kind: 'on' | 'cc64';
  value?: number;
}
/**
 * The sing phase is void when a key or the pedal was still down at its start ("held"), or any note-on or CC64 ≥ 64
 * came in it ("keys"). Null: the sing phase is clean.
 */
export function singPhaseVoid(heldAtStart: { keys: number; pedal: boolean }, events: SingPhaseEvent[]): SLRetry | null {
  if (heldAtStart.keys > 0 || heldAtStart.pedal) return { cause: 'held' };
  if (events.some((e) => e.kind === 'on' || (e.kind === 'cc64' && (e.value ?? 0) >= 64))) return { cause: 'keys' };
  return null;
}

// ---------------------------------------------------------------- retries (§3.3)

export interface RetryState {
  inLap: number;
  inRun: number;
}
/** After a retry: go on (a new sing window on the click), the one pause (Shorter / Go on), or the run ends uncounted. */
export function afterRetry(s: RetryState): { state: RetryState; next: 'retry' | 'pause' | 'stop' } {
  const st = { inLap: s.inLap + 1, inRun: s.inRun + 1 };
  if (st.inRun >= RETRY_STOP) return { state: st, next: 'stop' };
  if (st.inLap >= RETRY_PAUSE) return { state: { ...st, inLap: 0 }, next: 'pause' };
  return { state: st, next: 'retry' };
}

// ---------------------------------------------------------------- the lap: targets filled late (§6.1)

/** The lap's targets from the sung line: the sung onsets as sung, moved to the play window's bars (§6.2 step 5). */
export function lineTargets(line: SLNote[], beat: number, spell: (midi: number) => string): BTarget[] {
  return line.map((n) => ({ beat: n.t / beat, midi: n.midi, pcs: n.pcs, label: spell(n.midi) }));
}

/** The level's judge: a played note is right when its name is one of the target's names (any octave). */
export const slJudge: BJudge = (t, e) => (e.midi === undefined ? 'skip' : (t.pcs ?? [pc(t.midi ?? 0)]).includes(pc(e.midi)) ? 'right' : 'wrong');

/** A played note on the play window's clock (ms from its first beat, input latency removed). */
export interface PlayedNote {
  midi: number;
  ms: number;
}

export interface SLVerdict {
  /** Per sung note: hit, wrong or miss. */
  marks: BMark[];
  /** The played note decided for each sung note (null none). */
  got: (number | null)[];
  /** Played notes that matched no sung note (each one wrong). */
  extra: PlayedNote[];
  /** Notes marked wrong by the contour or the register rule, not the name. */
  why: ('name' | 'contour' | 'register' | 'rhythm' | null)[];
  outcome: BLapOutcome;
}

/** Q7: a single sung note an octave off from its neighbours' line (≥ 10 semitones there and back) is register-free. */
function registerFree(line: SLNote[], i: number): boolean {
  const a = line[i - 1];
  const b = line[i + 1];
  if (!a || !b) return false;
  const up = line[i].midi - a.midi;
  const back = b.midi - line[i].midi;
  return Math.abs(up) >= 10 && Math.abs(back) >= 10 && Math.sign(up) !== Math.sign(back);
}

/**
 * The lap verdict, played vs sung (§6.3). Stage a, and L0–L3 in any stage: order and names (comparePhrase, rhythm
 * ignored). L4+ in stages b–c: the run's matchLap against the click with bWindow's loose / tight slack. L3+: every move
 * between two matched notes in the sung direction. L7–L8: one octave shift for the whole line, then exact pitches.
 */
export function verdictOf(level: number, stage: SLStage, line: SLNote[], played: PlayedNote[], bpm: number): SLVerdict {
  const L = slLevel(level);
  const beatMs = 60000 / bpm;
  const n = line.length;
  let marks: BMark[];
  let got: (number | null)[];
  let extra: PlayedNote[];
  const why: SLVerdict['why'] = line.map(() => null);
  const ordered = stage === 'a' || level <= 3;
  if (ordered) {
    const phrase: Phrase = {
      id: 'singline',
      level: 3,
      key: 0,
      minor: false,
      notes: line.map((x) => ({ midi: x.midi, ...(x.ambiguous ? { alt: x.midi + (pc(x.midi) === x.pcs[0] ? 1 : -1) } : {}), beat: x.t / (beatMs / 1000), dur: 0.5 })),
      chords: null,
      swing: false,
      bpm,
      source: 'own',
      title: { en: '', he: '' },
    };
    const heard: HeardNote[] = played.map((p) => ({ midi: p.midi, start: p.ms / 1000, end: null }));
    const r = comparePhrase(phrase, heard, bpm, { octaveFree: L.match !== 'register', beatTol: 99 });
    marks = r.notes.map((x) => (x.verdict === 'missing' ? 'miss' : x.verdict === 'pitch' ? 'wrong' : 'hit'));
    got = r.notes.map((x) => (x.heard ? Math.round(x.heard.midi) : null));
    const used = new Set(r.notes.map((x) => x.heard).filter(Boolean));
    extra = played.filter((_p, i) => !used.has(heard[i]));
    marks.forEach((m, i) => m === 'wrong' && (why[i] = 'name'));
  } else {
    const lap: Pick<BLap, 'targets' | 'bpm' | 'level'> & { game: 'singline' } = { targets: lineTargets(line, beatMs / 1000, () => ''), bpm, level, game: 'singline' };
    const win = bWindow(lap, L.match === 'loose' ? SLACK_LOOSE : SLACK_TIGHT);
    const events: BEvent[] = played.map((p) => ({ ms: p.ms, midi: p.midi }));
    const m = matchLap(lap, events, slJudge, Infinity, win);
    marks = m.marks.map((x) => x ?? 'miss');
    got = m.got.map((e) => (e?.midi === undefined ? null : e.midi));
    extra = m.extra.map((e) => ({ midi: e.midi ?? 0, ms: e.ms }));
    marks.forEach((mk, i) => mk === 'wrong' && (why[i] = 'name'));
    marks.forEach((mk, i) => mk === 'miss' && played.some((p) => line[i].pcs.includes(pc(p.midi))) && (why[i] = 'rhythm'));
  }
  // contour (L3+): each move between matched notes goes in the sung direction
  if (level >= 3) {
    for (let i = 1; i < n; i++) {
      if (marks[i] !== 'hit' || marks[i - 1] !== 'hit') continue;
      // a lone sung note an octave off its neighbours (a tracker or passaggio flip, Q7) has no direction to keep
      if (registerFree(line, i) || registerFree(line, i - 1)) continue;
      const s = Math.sign(line[i].midi - line[i - 1].midi);
      const p = Math.sign((got[i] ?? 0) - (got[i - 1] ?? 0));
      if (s && p !== s) {
        marks[i] = 'wrong';
        why[i] = 'contour';
      }
    }
  }
  // register (L7–L8): one shift for the whole line, then exact (a lone octave-flipped sung note is register-free)
  if (L.match === 'register') {
    const votes = new Map<number, number>();
    got.forEach((g, i) => g !== null && marks[i] === 'hit' && votes.set(Math.round((g - line[i].midi) / 12), (votes.get(Math.round((g - line[i].midi) / 12)) ?? 0) + 1));
    const shift = [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
    got.forEach((g, i) => {
      if (g === null || marks[i] !== 'hit' || registerFree(line, i)) return;
      if (g - 12 * shift !== line[i].midi && !(line[i].ambiguous && Math.abs(g - 12 * shift - line[i].midi) === 1)) {
        marks[i] = 'wrong';
        why[i] = 'register';
      }
    });
  }
  const outcome = lapOutcome({ marks: [...marks, ...extra.map((): BMark => 'wrong')] });
  return { marks, got, extra, why, outcome };
}

/** The one diagnostic line of a lap (diagnostic-feedback): the copy key and its numbers. */
export interface SLLine {
  key: 'clean' | 'note' | 'extra' | 'contour' | 'rhythm' | 'passed';
  k?: number;
  a?: number;
  b?: number;
}
export function verdictLine(line: SLNote[], v: SLVerdict): SLLine {
  if (v.outcome.clean) return { key: 'clean' };
  const i = v.marks.findIndex((m, j) => m !== 'hit' && j >= 0);
  if (i < 0 && v.extra.length) {
    // the extra note's place: after the last sung note played before it
    const after = Math.max(1, v.got.filter((g) => g !== null).length);
    return { key: 'extra', k: after };
  }
  if (i < 0) return { key: 'passed' };
  if (v.why[i] === 'contour') return { key: 'contour', k: i + 1 };
  if (v.why[i] === 'rhythm') return { key: 'rhythm', k: i + 1 };
  return { key: 'note', k: i + 1, a: line[i].midi, ...(v.got[i] !== null ? { b: v.got[i]! } : {}) };
}

// ---------------------------------------------------------------- Together (§5.2)

/** Together's reference line: the highest note of each onset (note-ons within 40 ms are one onset). */
export function referenceLine(played: PlayedNote[]): PlayedNote[] {
  const out: PlayedNote[] = [];
  for (const p of [...played].sort((a, b) => a.ms - b.ms)) {
    const last = out[out.length - 1];
    if (last && p.ms - last.ms <= ONSET_GROUP_MS) {
      if (p.midi > last.midi) out[out.length - 1] = { ...p, ms: last.ms };
    } else out.push(p);
  }
  return out;
}

/** Decay signature (§5.2 (b)): a window whose voiced energy only falls from its start (no rise, no sustain ±3 dB). */
export function decayOnly(frames: SungFrame[], t0: number, t1: number): boolean {
  const xs = frames.filter((f) => f.t >= t0 && f.t < Math.min(t1, t0 + 0.15) && f.hz && f.rms > 0);
  if (xs.length < 3) return false;
  for (let i = 1; i < xs.length; i++) if (20 * Math.log10(xs[i].rms / xs[i - 1].rms) > 0.5) return false;
  return 20 * Math.log10(xs[0].rms / xs[xs.length - 1].rms) > 3;
}

export interface TogetherGrade {
  /** The windows sung with the hands (status ok), out of the reference line. */
  sung: number;
  of: number;
  pass: boolean;
  /** No voice at all, or every matched window shows the piano's decay: void ("No voice heard"), never a pass. */
  void: boolean;
  grade: WindowGrade | null;
}
/**
 * Together's grade: the voice against what the hands played — the one window grader under the Ear sung rule (±65 ¢ by
 * name, any octave, the take's own tuning removed). `zero` = the play window's first beat on the frames' clock.
 */
export function gradeTogether(frames: SungFrame[], played: PlayedNote[], zero: number, bpm: number): TogetherGrade {
  const ref = referenceLine(played);
  if (!ref.length) return { sung: 0, of: 0, pass: false, void: true, grade: null };
  const rule = sungRule('ear');
  const beat = 60 / bpm;
  const onsets = ref.map((p) => p.ms / 1000);
  const grade = gradeSungWindows(
    frames,
    ref.map((p) => p.midi),
    { zero, onsets, beat },
    rule.passCents,
    { octaveFree: rule.octaveFree, ownTuning: rule.ownTuning },
  );
  const okIdx = grade.notes.map((x, i) => (x.status === 'ok' ? i : -1)).filter((i) => i >= 0);
  const voiced = grade.notes.filter((x) => x.midi !== null).length;
  const allDecay = okIdx.length > 0 && okIdx.every((i) => decayOnly(frames, zero + onsets[i], zero + (onsets[i + 1] ?? onsets[i] + beat)));
  const isVoid = voiced < 1 || (okIdx.length === ref.length && allDecay);
  const sung = okIdx.length;
  return { sung, of: ref.length, pass: !isVoid && sung >= Math.ceil(0.75 * ref.length), void: isVoid, grade };
}

// ---------------------------------------------------------------- the bleed self-test (§5.2 step 1)

/** The three loud notes: low C, middle E, high G (three registers). */
export const BLEED_NOTES = [36, 64, 91] as const;
export interface BleedNote {
  midi: number;
  /** s on the frames' clock: the note-on and the note-off (or the test's end). */
  on: number;
  off: number;
}
/** Did the mic read back this played note (by name, ±65 ¢, inside its MIDI span)? */
export function micHeard(frames: SungFrame[], n: BleedNote): boolean {
  return frames.some((f) => f.t >= n.on && f.t <= n.off && !!f.hz && f.confidence >= 0.8 && Math.abs(((((hzToMidi(f.hz) - n.midi) * 100 + 600) % 1200) + 1200) % 1200 - 600) <= BLEED_CENTS);
}
/** The route bleeds when the mic hears any of the played notes (1 of 3 is enough). */
export function bleedVerdict(frames: SungFrame[], notes: BleedNote[]): { heard: boolean[]; bleeds: boolean } {
  const heard = notes.map((n) => micHeard(frames, n));
  return { heard, bleeds: heard.some(Boolean) };
}

// ---------------------------------------------------------------- the gates (O5)

/** A MIDI keyboard is connected: an active input (not a drum kit) that sent a note-on in 21–108 since it connected. */
export function midiKeyboardOn(o: { devices: readonly string[]; touched: boolean; kit?: boolean }): boolean {
  return o.devices.length > 0 && o.touched && !o.kit;
}
export type SLGate = 'open' | 'needs-midi' | 'needs-mic';
/** The whole game opens only with a MIDI keyboard (every stage); then the mic must be allowed. */
export function singlineGate(o: { midi: boolean; mic: 'ok' | 'denied' | 'unknown' }): SLGate {
  if (!o.midi) return 'needs-midi';
  if (o.mic === 'denied') return 'needs-mic';
  return 'open';
}
/** Together opens after stage c of the level is cleared, and only on a route that passed this run's bleed test. */
export const togetherOpen = (cCleared: boolean, bleed: { bleeds: boolean } | null): boolean => cCleared && !!bleed && !bleed.bleeds;

// ---------------------------------------------------------------- the run result (for the shared result path)

/** The longest clean line of a run (notes, at every level — owner 2026-12-18, mockup decision). */
export const lineSpan = (cleanLines: number[]): number => (cleanLines.length ? Math.max(...cleanLines) : 0);
/** What a run gives the result path: never a path, sub-area or rating field (the game moves no level). */
export function slResult(o: { level: number; stage: SLStage; hits: number; total: number; laps: number; passed: number; bpm: number; line: number; retries: number; stopped: boolean }) {
  const accuracy = Math.round((100 * o.hits) / Math.max(1, o.total));
  return {
    game: 'singline' as const,
    score: o.hits * (4 + clampLevel(o.level, 'singline')),
    detail: {
      right: o.hits,
      wrong: Math.max(0, o.total - o.hits),
      accuracy,
      laps: o.laps,
      passed: o.passed,
      bpm: o.bpm,
      level: clampLevel(o.level, 'singline'),
      stage: o.stage,
      line: o.line,
      retries: o.retries,
      input: 'midi' as const,
      // a run ended by 6 retries is not counted for a clear (§3.3); stage c clears only at the target tempo (§4.3)
      ...(o.stopped ? { uncounted: true } : {}),
      ...(o.stage === 'c' ? { atTarget: o.bpm >= slLevel(o.level).bpm[1] } : {}),
    },
  };
}
/** Does a run count toward its rung's clear (≥ 80 % and not ended by retries; c also at the target tempo)? */
export function runClears(r: ReturnType<typeof slResult>): boolean {
  if (r.detail.uncounted) return false;
  if (r.detail.accuracy < 80) return false;
  if ('atTarget' in r.detail && r.detail.atTarget === false) return false;
  return true;
}
