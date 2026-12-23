// The prog / band timeline (docs/research/PROG_ENGINE.md): meter per bar (mixed meters, eighth-note groupings such as
// 2+2+3), a tempo map (metric modulation: new tempo = old × ratio at a bar), the click / count-in plan that follows
// both, and the notation bars (bar lines, a time signature where it changes). Shared by bass, guitar and drums.
//
// Pure. A drill without `meters` / `tempoMap` keeps the old constant grid: every function here returns exactly what the
// old code computed for it (tests/progTimeline.test.ts checks the click plan against the old rule).
//
// Units: a DRILL BEAT is a quarter note, or an eighth when `drill.pulse === 8` (as everywhere in the drills engine).
// `bpm` always counts drill beats at the start of the take; the tempo map scales it from a bar on.

import type { Drill, TakeMetrics } from './types';
import type { NoteEvent } from '../lesson';
import { PHRASES, type T2 } from './coachPhrases';
import { countNoun } from '../plural';

// ───────────────────────────── meters ─────────────────────────────

/** One bar's meter: num/den, and optional beat groups (in 1/`unit` notes, default 1/den), e.g. 7/8 = 2+2+3. */
export interface MeterSpec {
  num: number;
  den: 2 | 4 | 8 | 16;
  /** Beat groups that sum to the bar (9/8 = [2, 2, 2, 3]; 4/4 in eighths as [3, 3, 2] with unit 8). */
  groups?: number[];
  /** Note value of the group numbers (default `den`): 4/4 grouped 3+3+2 in eighths has unit 8. */
  unit?: 4 | 8 | 16;
  /**
   * An anacrusis (pickup) bar, only as bar 0: shorter than the bar after it. The staff writes the next bar's time
   * signature on it, and the count-in is a full bar of that meter plus the beats before the pickup (so the music's
   * downbeats fall on the count's).
   */
  pickup?: boolean;
}

/** A meter change: from bar `bar` (0-based) on, bars are in `meter` (until the next change). */
export interface MeterChange {
  bar: number;
  meter: MeterSpec;
}

/** A tempo change: from bar `bar` on, tempo = the tempo before × `ratio` (metric modulation). */
export interface TempoChange {
  bar: number;
  ratio: number;
}

/** "Old note value `from` becomes the new `to`" → the tempo ratio (values in quarter notes: triplet ♩ = 2/3, dotted ♪ = 3/4). */
export const metricRatio = (from: number, to: number): number => to / from;
/** Common modulations (the tempo ratio each gives). */
export const MODULATIONS = {
  /** The triplet quarter becomes the new quarter (120 → 180). */
  tripletQuarterToQuarter: metricRatio(2 / 3, 1),
  /** The dotted eighth becomes the new quarter (120 → 160). */
  dottedEighthToQuarter: metricRatio(3 / 4, 1),
  /** The quarter becomes the new dotted quarter (120 → 80). */
  quarterToDottedQuarter: metricRatio(1, 3 / 2),
  /** The triplet eighth becomes the new eighth (120 → 180). */
  tripletEighthToEighth: metricRatio(1 / 3, 1 / 2),
  /** The quarter becomes the new triplet quarter (180 → 120). */
  quarterToTripletQuarter: metricRatio(1, 2 / 3),
} as const;

/** Parse "7/8", "7/8 2+2+3", "4/4 3+3+2/8" (groups in eighths) into a MeterSpec. */
export function parseMeter(s: string): MeterSpec {
  const m = /^\s*(\d+)\s*\/\s*(\d+)\s*(?:\(?\s*([\d+\s]+?)\s*\)?\s*(?:\/\s*(\d+))?)?\s*$/.exec(s);
  if (!m) throw new Error(`bad meter "${s}"`);
  const den = Number(m[2]) as MeterSpec['den'];
  const out: MeterSpec = { num: Number(m[1]), den };
  if (m[3]) out.groups = m[3].split('+').map((x) => Number(x.trim()));
  if (m[4]) out.unit = Number(m[4]) as MeterSpec['unit'];
  return out;
}

/** The time signature text of a meter ("7/8"). */
export const meterSig = (m: MeterSpec): string => `${m.num}/${m.den}`;
/** The grouping text of a meter ("2+2+3"), or '' when it has none. */
export const groupText = (m: MeterSpec): string => (m.groups && m.groups.length > 1 ? m.groups.join('+') : '');

/** The usual grouping of an x/8 (or x/16) meter: 3s when it divides by 3, 5 = 3+2, 7 = 2+2+3, 11 = 3+3+3+2, 13 = 3+3+3+2+2, else 2s and a 3. */
export function defaultGroups(num: number, den: number): number[] | undefined {
  if (den < 8) return undefined;
  if (num % 3 === 0) return Array.from({ length: num / 3 }, () => 3);
  const T: Record<number, number[]> = { 2: [2], 4: [2, 2], 5: [3, 2], 7: [2, 2, 3], 8: [3, 3, 2], 10: [3, 3, 2, 2], 11: [3, 3, 3, 2], 13: [3, 3, 3, 2, 2], 14: [3, 3, 3, 3, 2] };
  if (T[num]) return T[num];
  const out: number[] = [];
  let left = num;
  while (left > 3) {
    out.push(2);
    left -= 2;
  }
  out.push(left);
  return out;
}

/** Length of a bar in drill beats (quarters; eighths for pulse 8). */
export function barBeats(m: MeterSpec, pulse?: 8): number {
  return (m.num * (pulse === 8 ? 8 : 4)) / m.den;
}

/** Group starts of a bar in drill beats from the bar's start (no groups: each beat of the meter, 1/den). */
export function groupStartsOf(m: MeterSpec, pulse?: 8): number[] {
  const len = barBeats(m, pulse);
  const groups = m.groups ?? defaultGroups(m.num, m.den);
  // No groups: every beat of the meter (1/den) — quarters of a 4/4 bar even on an eighth pulse.
  if (!groups) {
    const step = (pulse === 8 ? 8 : 4) / m.den;
    return Array.from({ length: Math.ceil(len / step - 1e-9) }, (_, i) => i * step);
  }
  const unitBeats = (pulse === 8 ? 8 : 4) / (m.unit ?? m.den);
  const out: number[] = [];
  let at = 0;
  for (const g of groups) {
    out.push(at);
    at += g * unitBeats;
  }
  return out;
}

/** Problems with a meter plan (empty = fine): groups that don't sum to the bar, bars that aren't whole drill beats. */
export function meterErrors(changes: MeterChange[], pulse?: 8): string[] {
  const errs: string[] = [];
  for (const c of changes) {
    const m = c.meter;
    const len = barBeats(m, pulse);
    if (Math.abs(len - Math.round(len)) > 1e-9) errs.push(`bar ${c.bar}: ${meterSig(m)} is not a whole number of drill beats (use pulse 8)`);
    if (m.groups) {
      const unit = m.unit ?? m.den;
      const sum = m.groups.reduce((a, b) => a + b, 0);
      if (Math.abs((sum * m.den) / unit - m.num) > 1e-9) errs.push(`bar ${c.bar}: groups ${m.groups.join('+')} don't fill ${meterSig(m)}`);
    }
  }
  return errs;
}

/** The meter a drill starts in: its first change at bar 0, or the old fields (meter beats, pulse, groups). */
export function baseMeter(drill: Pick<Drill, 'meter' | 'pulse' | 'groups' | 'meters'>): MeterSpec {
  const first = drill.meters?.find((c) => c.bar === 0);
  if (first) return first.meter;
  const n = drill.meter || 4;
  return drill.pulse === 8 ? { num: n, den: 8, ...(drill.groups ? { groups: drill.groups } : {}) } : { num: n, den: 4 };
}

// ───────────────────────────── the time map ─────────────────────────────

/** One bar of the timeline. */
export interface BarInfo {
  index: number;
  /** First drill beat of the bar. */
  start: number;
  /** Length in drill beats. */
  beats: number;
  meter: MeterSpec;
  /** Group starts in drill beats from the bar's start (accent points; every beat when the meter has no groups). */
  groups: number[];
  /** The time signature changed here (or bar 0): notation writes it. */
  sigChange: boolean;
  /** Onset of the bar in ms from beat 0, and the tempo (drill beats per minute) in force. */
  ms: number;
  bpm: number;
}

/** A drill's beat ↔ time map with its bars. */
export interface TimeMap {
  bars: BarInfo[];
  /** ms from beat 0 of a drill beat (negative beats: the count-in, at the first tempo). */
  msAt(beat: number): number;
  /** The drill beat at a time (inverse of msAt). */
  beatAt(ms: number): number;
  /** Tempo (drill beats per minute) at a beat. */
  bpmAt(beat: number): number;
  /** The bar a beat falls in (past the end: the last bar's meter repeated). */
  barAt(beat: number): BarInfo;
  /** Where a beat sits: bar, beat inside the bar, the group it belongs to and its offset inside it. */
  position(beat: number): { bar: number; inBar: number; group: number; inGroup: number };
  /** Total beats covered by `bars`. */
  beats: number;
  /** True when the drill uses neither meters nor a tempo map (the old constant grid). */
  constant: boolean;
}

/** The fields a timeline reads. */
export type TimelineFields = Pick<Drill, 'meter' | 'pulse' | 'groups' | 'meters' | 'tempoMap' | 'beats'>;

/** Does a drill use the prog timeline (meter changes or a tempo map)? */
export const hasTimeline = (d: Pick<Drill, 'meters' | 'tempoMap'>): boolean => !!(d.meters?.length || d.tempoMap?.length);

/** Build the time map of bars in `changes` (sorted by bar) covering at least `beats`, at `bpm`, with a tempo map. */
export function buildTimeMap(o: { beats: number; bpm: number; pulse?: 8; base: MeterSpec; meters?: MeterChange[]; tempo?: TempoChange[] }): TimeMap {
  const meters = [...(o.meters ?? [])].sort((a, b) => a.bar - b.bar);
  const tempo = [...(o.tempo ?? [])].sort((a, b) => a.bar - b.bar);
  const meterOf = (bar: number): MeterSpec => {
    let m = o.base;
    for (const c of meters) if (c.bar <= bar) m = c.meter;
    return m;
  };
  const bars: BarInfo[] = [];
  let start = 0;
  let ms = 0;
  let bpm = o.bpm;
  let prevSig = '';
  // At least one bar; bars until the beats are covered (and up to the last change so its bar exists).
  const lastChange = Math.max(0, ...meters.map((c) => c.bar), ...tempo.map((c) => c.bar));
  for (let i = 0; start < o.beats - 1e-9 || i <= lastChange || i === 0; i++) {
    for (const t of tempo) if (t.bar === i) bpm *= t.ratio;
    const meter = meterOf(i);
    const beats = barBeats(meter, o.pulse);
    const shown = meter.pickup ? meterOf(i + 1) : meter;
    const sig = `${meterSig(shown)} ${groupText(shown)}`;
    bars.push({ index: i, start, beats, meter, groups: groupStartsOf(meter, o.pulse), sigChange: sig !== prevSig, ms, bpm });
    prevSig = sig;
    start += beats;
    ms += (beats * 60000) / bpm;
    if (i > 10000) break;
  }
  const total = start;
  const constant = !meters.length && !tempo.length;
  const last = bars[bars.length - 1];
  const barAt = (beat: number): BarInfo => {
    if (beat < 0) return bars[0];
    if (beat >= total - 1e-9) {
      // Past the end: the last bar's meter and tempo repeated.
      const k = Math.floor((beat - total) / last.beats + 1e-9);
      const s = total + k * last.beats;
      return { ...last, index: last.index + 1 + k, start: s, sigChange: false, ms: last.ms + ((s - last.start) * 60000) / last.bpm };
    }
    let lo = 0;
    let hi = bars.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (bars[mid].start <= beat + 1e-9) lo = mid;
      else hi = mid - 1;
    }
    return bars[lo];
  };
  const msAt = (beat: number): number => {
    if (beat < 0) return (beat * 60000) / bars[0].bpm;
    const b = barAt(beat);
    return b.ms + ((beat - b.start) * 60000) / b.bpm;
  };
  const beatAt = (t: number): number => {
    if (t < 0) return (t * bars[0].bpm) / 60000;
    const endMs = last.ms + (last.beats * 60000) / last.bpm;
    if (t >= endMs) return total + ((t - endMs) * last.bpm) / 60000;
    let lo = 0;
    let hi = bars.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (bars[mid].ms <= t + 1e-9) lo = mid;
      else hi = mid - 1;
    }
    const b = bars[lo];
    return b.start + ((t - b.ms) * b.bpm) / 60000;
  };
  const position = (beat: number) => {
    const b = barAt(beat);
    const inBar = beat - b.start;
    let g = 0;
    for (let k = 0; k < b.groups.length; k++) if (b.groups[k] <= inBar + 1e-9) g = k;
    return { bar: b.index, inBar, group: g, inGroup: inBar - (b.groups[g] ?? 0) };
  };
  return { bars, msAt, beatAt, bpmAt: (beat) => barAt(beat).bpm, barAt, position, beats: total, constant };
}

const cache = new WeakMap<object, Map<number, TimeMap>>();
/** The time map of a drill at a start tempo (cached per drill object and tempo). */
export function timeMapOf(drill: TimelineFields, bpm: number): TimeMap {
  let byBpm = cache.get(drill);
  if (!byBpm) cache.set(drill, (byBpm = new Map()));
  const hit = byBpm.get(bpm);
  if (hit) return hit;
  const tm = buildTimeMap({ beats: drill.beats, bpm, pulse: drill.pulse, base: baseMeter(drill), meters: drill.meters, tempo: drill.tempoMap });
  byBpm.set(bpm, tm);
  return tm;
}

/** Drill beat → ms on the drill's timeline (swung 8ths at 2/3 of their own beat). The old `beat × 60000 / bpm` when constant. */
export function timelineMs(drill: TimelineFields & Pick<Drill, 'spec'>, beat: number, bpm: number): number {
  const tm = timeMapOf(drill, bpm);
  if (drill.spec.swing) {
    const f = beat - Math.floor(beat);
    if (Math.abs(f - 0.5) < 1e-6) {
      const b0 = Math.floor(beat);
      return tm.msAt(b0) + (2 / 3) * (tm.msAt(b0 + 1) - tm.msAt(b0));
    }
  }
  return tm.msAt(beat);
}

// ───────────────────────────── the click and the count-in ─────────────────────────────

/** One click of a take's timeline (seconds from the first count-in click), as `piano.playTimeline` takes it. */
export interface Click {
  t: number;
  accent: boolean;
  silent: boolean;
  /** 2 = bar start, 1 = group start, 0 = other pulse (engine detail; the audio plays accent / normal). */
  level?: 0 | 1 | 2;
  /** Count-in click. */
  count?: boolean;
}
export interface ClickPlan {
  clicks: Click[];
  /** Woodblock times (s): the off-beat click ('and'). */
  wood: number[];
  /** Count-in length in drill beats: `bars` whole bars, and a pickup's lead-in beats on top. */
  countIn: number;
  /** The count-in's whole bars (countInBarsFor: the same on every take of the item; a pickup's partial bar is on top of them). */
  bars: number;
  /** Soft subdivision clicks (s from the first click): the beat's eighths when it is slower than SUBDIVIDE_BEAT_S; [] otherwise and on an inner-clock item. */
  sub: number[];
  /** When the take starts and ends (s from the first click). */
  responseAt: number;
  responseEnd: number;
  /** Seconds from the first click of a drill beat (the backing's clock). */
  at: (beat: number) => number;
}

const legacyGroupStarts = (g: number[]): number[] => g.map((_, k) => g.slice(0, k).reduce((a, b) => a + b, 0));

/** The old rule (DrillTake.clickHeard), kept verbatim for constant-grid drills. */
export function legacyClickHeard(drill: Pick<Drill, 'meter' | 'click' | 'gap' | 'groups'>, i: number): boolean {
  const m = drill.meter || 4;
  if (drill.groups && !legacyGroupStarts(drill.groups).includes(i % m)) return false;
  if (i < m || !drill.click || drill.click === 'all') return true;
  const beat = (i - m) % m;
  const bar = Math.floor((i - m) / m);
  if (drill.click === 'gap') return !drill.gap || bar % (drill.gap[0] + drill.gap[1]) < drill.gap[0];
  if (drill.click === '24') return beat === 1 || beat === 3;
  if (drill.click === '13') return beat === 0 || beat === 2;
  // DRUMS P2 (d-time 9): 'one' with a gap = the 1 only in the bars the gap leaves on (every other bar with [1, 1]).
  if (drill.click === 'one') return beat === 0 && (!drill.gap || bar % (drill.gap[0] + drill.gap[1]) < drill.gap[0]);
  if (drill.click === 'and') return false;
  return bar < 2 || (bar < 4 && beat === 0);
}

/**
 * THE count-in rule (owner 2026-12-18, replacing the 2026-12-05 tempo rule; spec: SPEC-TIME-DEPTH §3.1a). The count-in is a
 * fixed number of WHOLE bars, at least COUNT_IN_MIN_BEATS counted beats, whatever the tempo: 4/4 one bar, 3/4 and 2/4 two
 * bars, 6/8 two bars (its two dotted-quarter beats), 12/8 one bar. It is the same on every take of an item and on every
 * retake: it depends on the meter only, never on the tempo (the old rule gave two bars under ♩60 and one above, so a
 * coach that climbed or dropped its tempo across ♩60 changed the count-in between takes). Every timed drill and activity
 * takes its count-in from `clickPlan` / `countInBeats`, which apply this; no screen sets a count-in length of its own
 * (tests/clickNoticeSweep).
 *
 * Owner 2026-12-14: the player's device setting `countInBars` ('auto' | 1 | 2; Settings → Sound, and the take's quick
 * toggle) is read HERE and only here, so every count-in follows it; 'auto' is the rule above. A pickup or an odd-meter
 * partial bar stays on top of these bars (clickPlan); a NO_COUNT_IN activity never asks, so it ignores it.
 */
export const COUNT_IN_MIN_BEATS = 4;
/**
 * Owner 2026-12-18: a counted beat slower than this (s; ♩ under 60) also sounds its subdivision — a soft click at the
 * eighths (thirds in a compound beat) — in the count-in and in the take's click, because the inner clock cannot hold
 * the gap between two quarter-note clicks that far apart. The visual now-cue is unchanged. Items whose purpose is the
 * inner clock (a sparse click, the slow-tempo axis) keep their click untouched (`innerClockItem`).
 */
export const SUBDIVIDE_BEAT_S = 1;
export type CountInPref = 'auto' | 1 | 2;
let countInPrefNow: CountInPref = 'auto';
const countInSubs = new Set<() => void>();
/** The device's count-in setting (App applies Settings.countInBars on load and on every change). */
export const countInPref = (): CountInPref => countInPrefNow;
export function setCountInPref(p: CountInPref | null | undefined): void {
  const next: CountInPref = p === 1 || p === 2 ? p : 'auto';
  if (next === countInPrefNow) return;
  countInPrefNow = next;
  for (const f of countInSubs) f();
}
/** Subscribe to the setting (the take chrome redraws its count-in tag); returns the unsubscribe. */
export function onCountInPref(f: () => void): () => void {
  countInSubs.add(f);
  return () => void countInSubs.delete(f);
}
/** The meter rule alone ('auto'): whole bars of `perBar` counted beats (clicks a bar), at least COUNT_IN_MIN_BEATS. */
export const autoCountInBars = (perBar: number): number => Math.max(1, Math.ceil(COUNT_IN_MIN_BEATS / Math.max(1, Math.round(perBar)) - 1e-9));
/** The count-in's whole bars for a bar of `perBar` counted beats (the device setting, else the meter rule). */
export const countInBarsFor = (perBar: number): number => (countInPrefNow === 'auto' ? autoCountInBars(perBar) : countInPrefNow);
/**
 * THE count-in length in counted beats for an activity outside the drill model (lessons, games, sung items, backings):
 * `perBar` counted beats a bar → whole bars (countInBarsFor). Every module that needs only the length asks here
 * (tests/clickNoticeSweep source guard); its own click sound and pattern stay its own. No tempo argument: the length
 * never depends on it.
 */
export const countInBeats = (perBar = 4): number => Math.max(1, Math.round(perBar)) * countInBarsFor(perBar);
/** Does a counted beat of `beatS` seconds also sound its subdivision (owner 2026-12-18)? */
export const subdividesAt = (beatS: number): boolean => beatS > SUBDIVIDE_BEAT_S + 1e-9;
/**
 * An activity that deliberately has NO count-in of its own (a call-and-response whose prompt is the cue, a backing whose
 * caller already counted in, tempo from memory). Written `countIn: NO_COUNT_IN` with a comment saying why, so the sweep
 * tells it apart from a forgotten count-in.
 */
export const NO_COUNT_IN = false as const;

/**
 * Soft subdivision times (s) for a run of counted beats: `beats` are the audible counted beats in order (`t` = when it
 * sounds, `units` = how many drill beats it lasts, to the next one), `end` = when the run stops (the take's start for
 * the count-in; the last beat has no span without it). A beat slower than SUBDIVIDE_BEAT_S splits in halves, or in
 * thirds when it is a whole number of threes of drill beats (a compound beat: 6/8, 9/8, 12/8). Pure.
 */
export function subdivide(beats: readonly { t: number; units?: number; /** The parts the music itself splits this beat in (beatParts); 1: no click between. */ parts?: 1 | 2 | 3 }[], end?: number): number[] {
  const out: number[] = [];
  beats.forEach((b, i) => {
    const next = i + 1 < beats.length ? beats[i + 1].t : end;
    if (next === undefined || next <= b.t || !subdividesAt(next - b.t)) return;
    const u = Math.round(b.units ?? 1);
    const parts = b.parts ?? (u > 0 && u % 3 === 0 ? 3 : 2);
    for (let k = 1; k < parts; k++) out.push(b.t + ((next - b.t) * k) / parts);
  });
  return out;
}

/**
 * Owner 2026-12-22: triplets at ♩30 over a click in eighths is two against three. The soft click splits a beat the way its
 * own notes do: thirds under triplets (and swung eighths), halves under eighths and sixteenths, nothing between where both
 * sound at once (the polyrhythm is the exercise). A beat with no note inside it follows the whole drill. Pure.
 */
export function beatParts(d: { notes?: readonly { beat: number }[]; spec?: { swing?: unknown } }): (beat: number) => 1 | 2 | 3 {
  const kind = new Map<number, { three: boolean; two: boolean }>();
  let threes = 0;
  let twos = 0;
  for (const n of d.notes ?? []) {
    const b = Math.floor(n.beat + 0.02);
    const f = n.beat - b;
    const three = Math.abs(f - 1 / 3) < 0.03 || Math.abs(f - 2 / 3) < 0.03 || Math.abs(f - 1 / 6) < 0.03 || Math.abs(f - 5 / 6) < 0.03;
    const two = Math.abs(f - 0.25) < 0.03 || Math.abs(f - 0.5) < 0.03 || Math.abs(f - 0.75) < 0.03;
    if (!three && !two) continue;
    const k = kind.get(b) ?? { three: false, two: false };
    if (three) (k.three = true), threes++;
    else (k.two = true), twos++;
    kind.set(b, k);
  }
  const swing = !!d.spec?.swing;
  const of = (three: boolean, two: boolean): 1 | 2 | 3 => (three && two ? (swing ? 3 : 1) : three || (swing && two) ? 3 : 2);
  const whole = of(threes > 0 && threes * 4 >= twos, twos > 0 && twos * 4 >= threes) === 3 || (swing && !threes) ? 3 : 2;
  return (beat) => {
    const k = kind.get(beat);
    return k ? of(k.three, k.two) : whole;
  };
}

/** The part of a timeline the subdivision reads (piano.playTimeline's RhythmTimelineLike, structurally). */
export interface SubTimeline {
  clicks: readonly { t: number; silent?: boolean; count?: boolean }[];
  responseAt: number;
  /** The producer's own subdivision (clickPlan): used as it is. */
  sub?: readonly number[];
  /** The producer's click is the exercise (a sparse click, the slow-tempo axis, a calibration): no subdivision. */
  subdivide?: false;
}
/**
 * The soft subdivision clicks of a timeline, one rule for every module (owner 2026-12-18; piano.playTimeline calls it
 * for every timeline). A producer that planned its own (`sub`, clickPlan) or opted out (`subdivide: false`) is taken as
 * it says. Otherwise: no flagged count-in = not a take (nothing); the count-in beat is the gap of its clicks; slower than
 * SUBDIVIDE_BEAT_S it splits, in the count-in and in every later click one beat after the last (a sparse pattern's
 * gaps of two beats are not beats: left alone). Pure.
 */
export function subdivisionOf(tl: SubTimeline): number[] {
  if (tl.subdivide === false) return [];
  if (tl.sub) return [...tl.sub];
  const counts = tl.clicks.filter((c) => c.count && !c.silent);
  if (!counts.length) return [];
  const beat = counts.length > 1 ? counts[1].t - counts[0].t : tl.responseAt - counts[0].t;
  if (!subdividesAt(beat)) return [];
  const out = subdivide(counts, tl.responseAt);
  // the take's clicks: a run of audible clicks one beat apart
  const take = tl.clicks.filter((c) => !c.count);
  for (let i = 0; i + 1 < take.length; i++) {
    const a = take[i];
    const b = take[i + 1];
    if (!a.silent && !b.silent && Math.abs(b.t - a.t - beat) <= beat * 0.08) out.push(...subdivide([{ t: a.t }], b.t));
  }
  return out.sort((x, y) => x - y);
}

/** The sound families of a click run: the percs of its accent and of its other beats. 'tick' is the pitchless click of a mic-open item. */
const CLICK_VOICES = { click: ['accent', 'click'], wood: ['wood', 'wood'], tick: ['tick', 'tick'] } as const;
export type ClickVoiceId = keyof typeof CLICK_VOICES;

/** A run of counted clicks outside the drill model: a count-in, then (optionally) the click through the take. */
export interface ClickRun {
  /** Seconds per counted beat, and the counted beats a bar (the bar's first is the accent). With `groups` (an x/8 bar's
   *  group sizes, 3 + 2 + 2): `beat` is the seconds of ONE unit (an eighth), the counted beats are the groups (perBar =
   *  groups.length), each sounding at its start and — a compound group of three — subdividing in thirds. */
  beat: number;
  perBar: number;
  groups?: readonly number[];
  /** Counted beats of count-in, from t = 0 (the length comes from `countInBeats`, never a number of its own). */
  countIn?: number;
  /** Counted beats of click through the take: `through` clicks from `takeFrom` (default: right after the count-in). */
  through?: number;
  takeFrom?: number;
  /** A take click (0-based) that stays silent: a sparse click or a silent stretch. Such an item keeps its click: `subdivide: false`. */
  gap?: (i: number) => boolean;
  /** The count-in's voice, and the take's (default: the count-in's). */
  voice?: ClickVoiceId;
  takeVoice?: ClickVoiceId;
  /** Velocities [accent, other beats] of the count-in and of the take. */
  count?: readonly [number, number];
  take?: readonly [number, number];
  /** The event's midi (accent, other beats) and length (s). */
  midi?: number | readonly [number, number];
  dur?: number;
  /** The soft half-beat click of a slow beat (subdividesAt): its midi and velocity, else the voice's own at 0.6 of the beat's. */
  sub?: { midi: number; vel: number };
  /** false: the click is the exercise (an inner-clock item): no subdivision. */
  subdivide?: boolean;
}

/**
 * THE click events of an activity outside the drill model (owner 2026-12-18; the count-in length itself is `countInBeats`):
 * the count-in clicks, then the take's, the bar's first accented — and, when the beat is slower than SUBDIVIDE_BEAT_S, a
 * softer `sub` click halfway between each beat and the next (after every count-in beat, so the downbeat is announced like
 * the rest; not after the take's last). Every producer that builds its own click calls this (tests/clickNoticeSweep). Pure.
 */
export function clickRun(o: ClickRun): NoteEvent[] {
  const ev: NoteEvent[] = [];
  const subOn = o.subdivide !== false;
  const dur = o.dur ?? 0.05;
  const per = o.groups?.length ?? o.perBar;
  const starts = o.groups ? o.groups.map((_, k) => o.groups!.slice(0, k).reduce((x, y) => x + y, 0)) : null;
  const barUnits = o.groups ? o.groups.reduce((x, y) => x + y, 0) : per;
  /** When counted beat i sounds (s), and how many units it lasts. */
  const pos = (i: number): number => (starts ? Math.floor(i / per) * barUnits + starts[i % per] : i) * o.beat;
  const unitsOf = (i: number): number => (o.groups ? o.groups[i % per] : 1);
  const mid = (accent: boolean): number => (typeof o.midi === 'number' ? o.midi : o.midi ? o.midi[accent ? 0 : 1] : 0);
  /** Counted beat `i` of the index space, the `rel`-th of its run (the accent is the run's first of every bar), its sub clicks up to `end`. */
  const put = (i: number, rel: number, voice: ClickVoiceId, vel: readonly [number, number], end: number): void => {
    const accent = rel % per === 0;
    ev.push({ midi: mid(accent), start: pos(i), duration: dur, velocity: vel[accent ? 0 : 1], perc: CLICK_VOICES[voice][accent ? 0 : 1] });
    if (!subOn) return;
    for (const t of subdivide([{ t: pos(i), units: unitsOf(i) }], end))
      ev.push({ midi: o.sub?.midi ?? mid(false), start: t, duration: dur, velocity: o.sub?.vel ?? vel[1] * 0.6, perc: 'sub' });
  };
  const voice = o.voice ?? 'click';
  const count = o.count ?? [0.5, 0.5];
  const ci = o.countIn ?? 0;
  for (let k = 0; k < ci; k++) put(k, k, voice, count, pos(k + 1));
  const tv = o.takeVoice ?? voice;
  const take = o.take ?? count;
  const from = o.takeFrom ?? ci;
  const n = o.through ?? 0;
  // the take's last click has no beat after it to split: its end is itself
  for (let i = 0; i < n; i++) if (!o.gap?.(i)) put(from + i, i, tv, take, i + 1 < n ? pos(from + i + 1) : pos(from + i));
  return ev;
}

/**
 * The count-in as note events (the backings: charts, band styles, the Bh vamp; sung takes): `count` clicks `beat` seconds
 * apart, the first of every `perBar` accented, and — when the beat is slower than SUBDIVIDE_BEAT_S — a soft `sub` click
 * halfway between each (the one after the last too, so the downbeat is announced like every beat). Pure.
 */
export const countInEvents = (count: number, beat: number, perBar = 4): NoteEvent[] => clickRun({ beat, perBar, countIn: count, midi: [96, 91], count: [0.5, 0.5], sub: { midi: 91, vel: 0.3 } });

/**
 * The take's click as note events under a band (the improv screens): a soft click on every beat from `startBeat` (the
 * count-in's length, from the backing), `total` beats, the bar's first accented — and, when the beat is slower than
 * SUBDIVIDE_BEAT_S, a softer `sub` click halfway between each beat and the next (not after the last). Pure.
 */
export const takeClickEvents = (startBeat: number, total: number, beat: number, perBar: number): NoteEvent[] => clickRun({ beat, perBar, through: total, takeFrom: startBeat, midi: 96, dur: 0.04, take: [0.26, 0.16], sub: { midi: 91, vel: 0.12 } });

/** One click of a counted run as `piano.playTimeline` takes it (game/adapters.ts RhythmTimelineLike.clicks). */
export interface TimelineClick {
  t: number;
  accent: boolean;
  soft?: boolean;
  silent?: boolean;
  count?: boolean;
}

/**
 * THE count-in clicks of a timeline (the playTimeline's twin of `countInEvents`; the length is `countInBeats`, never a number
 * of the caller's own): `count` clicks `beat` seconds apart from `from` (s), the first of every `perBar` the accent, each
 * flagged `count` (the woodblock). Every producer of a `piano.playTimeline` click list calls this and `beatClicks` (tests/takeClockOne). Pure.
 */
export const countInClicks = (count: number, beat: number, perBar = 4, from = 0): TimelineClick[] =>
  Array.from({ length: count }, (_, k) => ({ t: from + k * beat, accent: k % perBar === 0, count: true }));

/**
 * The take's clicks of a timeline: `n` clicks `beat` seconds apart from `after` counted beats (the count-in's length), the
 * first of every `perBar` the accent and the others soft (`silent`: the take's click stays unheard, the beat still counts).
 */
export const beatClicks = (n: number, after: number, beat: number, perBar = 4, silent = false): TimelineClick[] =>
  Array.from({ length: n }, (_, k) => ({ t: (after + k) * beat, accent: k % perBar === 0, soft: k % perBar !== 0, ...(silent ? { silent: true } : {}) }));

/** An item whose purpose is the inner clock keeps its own click untouched (owner 2026-12-18): a sparse click mode, or the slow / click axis of the variation engine. */
export const innerClockItem = (d: Pick<Drill, 'click' | 'gap'> & { goal?: Pick<Drill['goal'], 'expr'> }): boolean => !clickIsFull(d) || !!d.goal?.expr?.some((v) => v.axis === 'slow' || v.axis === 'click');

/**
 * The click plan of a take: the count-in (`bars` whole bars of the first meter, the same whatever the tempo: countInBarsFor;
 * a pickup: the same bars, then the bar's beats before the pickup, so the pickup lands on the beat it is written on), then a click per drill beat
 * on the timeline. On a timeline drill the click sounds on each group start (the bar's 1 accented) and follows the
 * tempo map; the drill's click mode ('one', '24', 'gap', 'fade', 'and') is read per bar. With the band playing
 * (`drums`), the click stops after the count-in, as before.
 */
export function clickPlan(drill: Pick<Drill, 'meter' | 'click' | 'gap' | 'groups' | 'pulse' | 'meters' | 'tempoMap' | 'beats' | 'spec'> & { goal?: Pick<Drill['goal'], 'expr'>; notes?: Drill['notes'] }, bpm: number, opts: { drums?: boolean } = {}): ClickPlan {
  const drums = !!opts.drums;
  if (!hasTimeline(drill)) {
    const beatS = 60 / bpm;
    // the counted beats a bar: the groups on grouped (odd-meter) drills, else the drill beats
    const bars = countInBarsFor(drill.groups?.length ?? drill.meter);
    const m = drill.meter;
    const ci = m * bars;
    // the extra bars click as the count-in bar does; from the usual count-in bar on, the old rule's own index
    const heard = (i: number) => (i < ci - m ? legacyClickHeard(drill, i % m) : legacyClickHeard(drill, i - (ci - m)));
    const clicks = Array.from({ length: ci + Math.ceil(drill.beats) + 1 }, (_, i) => ({ t: i * beatS, accent: i % m === 0, silent: !heard(i) || (drums && i >= ci) }));
    const wood = drill.click === 'and' && !drums ? Array.from({ length: Math.ceil(drill.beats) }, (_, k) => (ci + k + 0.5) * beatS) : [];
    const starts = drill.groups ? legacyGroupStarts(drill.groups) : null;
    const partsOf = beatParts(drill);
    const sub = innerClockItem(drill) ? [] : subdivide(clicks.map((c, i) => ({ c, i })).filter((x) => !x.c.silent).map((x) => ({ t: x.c.t, ...(starts ? { units: drill.groups![starts.indexOf(x.i % m)] ?? 1 } : { parts: partsOf(x.i - ci) }) })), ci * beatS);
    return { clicks, wood, countIn: ci, bars, sub, responseAt: ci * beatS, responseEnd: (ci + drill.beats + 1) * beatS, at: (b) => (ci + b) * beatS };
  }
  const tm = timeMapOf(drill, bpm);
  // A pickup bar: count a full bar of the next meter, then the beats before the pickup.
  const pk = tm.bars[0].meter.pickup && tm.bars[1] ? tm.bars[0] : null;
  const first = pk ? tm.bars[1] : tm.bars[0];
  const bars = countInBarsFor(first.groups.length);
  const countIn = Math.round(bars * first.beats) + (pk ? Math.round(first.beats - pk.beats) : 0);
  const lead = (countIn * 60) / tm.bars[0].bpm;
  const at = (b: number) => lead + tm.msAt(b) / 1000;
  const clicks: Click[] = [];
  for (let i = 0; i < countIn + Math.ceil(drill.beats) + 1; i++) {
    const b = i - countIn;
    if (b < 0) {
      const inBar = i % Math.round(first.beats);
      const lvl = inBar === 0 ? 2 : first.groups.some((g) => Math.abs(g - inBar) < 1e-9) ? 1 : 0;
      clicks.push({ t: at(b), accent: inBar === 0, silent: lvl === 0, level: lvl, count: true });
      continue;
    }
    const bar = tm.barAt(b);
    const inBar = b - bar.start;
    const lvl: 0 | 1 | 2 = Math.abs(inBar) < 1e-9 ? 2 : bar.groups.some((g) => Math.abs(g - inBar) < 1e-9) ? 1 : 0;
    const k = bar.index;
    const beatNo = bar.groups.findIndex((g) => Math.abs(g - inBar) < 1e-9);
    let heard = lvl > 0;
    if (heard && drill.click && drill.click !== 'all') {
      if (drill.click === 'gap') heard = !drill.gap || k % (drill.gap[0] + drill.gap[1]) < drill.gap[0];
      else if (drill.click === '24') heard = beatNo === 1 || beatNo === 3;
      else if (drill.click === '13') heard = beatNo === 0 || beatNo === 2;
      else if (drill.click === 'one') heard = lvl === 2 && (!drill.gap || k % (drill.gap[0] + drill.gap[1]) < drill.gap[0]);
      else if (drill.click === 'and') heard = false;
      else heard = k < 2 || (k < 4 && lvl === 2);
    }
    clicks.push({ t: at(b), accent: lvl === 2, silent: !heard || drums, level: lvl });
  }
  const wood: number[] = [];
  if (drill.click === 'and' && !drums) for (let k = 0; k < Math.ceil(drill.beats); k++) wood.push(at(k + 0.5));
  // the audible counted beats (the group starts) and how many drill beats each lasts to the next
  const audible = clicks.map((c, i) => ({ c, b: i - countIn })).filter((x) => !x.c.silent);
  const sub = innerClockItem(drill) ? [] : subdivide(audible.map((x, k) => ({ t: x.c.t, units: (audible[k + 1]?.b ?? 0) - x.b })), lead);
  return { clicks, wood, countIn, bars, sub, responseAt: lead, responseEnd: at(drill.beats + 1), at };
}

// ───────────────────────────── the click notice ─────────────────────────────

/** A drill's click mode after the count-in. */
export type ClickMode = NonNullable<Drill['click']>;
type Gap = [number, number] | undefined;

/** Does the click sound on every counted beat after the count-in? ('gap' / 'one' read `gap`; 'gap' without one is full.) */
export const clickIsFull = (d: Pick<Drill, 'click' | 'gap'>): boolean => !d.click || d.click === 'all' || (d.click === 'gap' && !d.gap);

export const barsEn = (n: number) => (n === 1 ? 'one bar' : `${countNoun(n, 'bars', 'en')}`);
export const barsHe = (n: number) => (n === 1 ? 'תיבה אחת' : `${countNoun(n, 'תיבות', 'he')}`);
/**
 * Owner 2026-12-09 (one time engine): a click that isn't full is announced before the take, in one line. Every non-full
 * mode has its notice here — a Record over the modes, so a new click mode without a notice does not compile. The coach's
 * recorded phrases (coachPhrases click13 / click24 / clickOne / clickGap) where one says it exactly.
 */
const CLICK_NOTICE: Record<Exclude<ClickMode, 'all'>, (gap: Gap) => T2> = {
  '13': () => PHRASES.click13,
  '24': () => PHRASES.click24,
  one: (g) =>
    !g
      ? PHRASES.clickOne
      : g[0] === 1 && g[1] === 1
        ? PHRASES.clickBar2
        : g[0] === 1 && g[1] === 3
          ? PHRASES.clickBar4
          : { en: `The click only on 1: ${barsEn(g[0])} on, ${barsEn(g[1])} off.`, he: `הקליק רק על 1: ${barsHe(g[0])} עם, ${barsHe(g[1])} בלי.` },
  gap: (g) =>
    !g || (g[0] === 1 && g[1] === 1)
      ? PHRASES.clickGap
      : { en: `${barsEn(g[0])[0].toUpperCase()}${barsEn(g[0]).slice(1)} with the click, ${barsEn(g[1])} without.`, he: `${barsHe(g[0])} עם קליק, ${barsHe(g[1])} בלי.` },
  and: () => ({ en: 'The click only on the "and"s.', he: 'הקליק רק על ה״וְ״.' }),
  // legacyClickHeard: two full bars, two with the 1 only, then none
  fade: () => ({ en: 'Two bars of click, then the 1 only, then none.', he: 'שתי תיבות קליק, אחר כך רק 1, ואז בלי.' }),
};

/**
 * The one-line notice a take's click needs (null = the click is full). The drill's own `clickNotice` wins (a family that
 * says it better); else the engine's line for the mode. DrillTake shows it before every take (`data-click-notice`).
 */
export function clickNotice(d: Pick<Drill, 'click' | 'gap' | 'clickNotice'>): T2 | null {
  if (clickIsFull(d)) return null;
  return d.clickNotice ?? CLICK_NOTICE[d.click as Exclude<ClickMode, 'all'>](d.gap);
}

/** A click outside the drill model, in drill terms (`click` / `gap`, plus the line when no drill mode says it exactly). */
export type ActivityClick = Pick<Drill, 'click' | 'gap' | 'clickNotice'>;
/** A lesson / game click pattern (lesson.ts ClickPattern, kept structural here so this module imports no lesson code). */
export type PatternLike =
  | { kind: 'beats' | 'backbeat' | 'one' | 'offbeat' | 'every2' }
  | { kind: 'gaps'; on: number; off: number }
  | { kind: 'random-gaps'; seed: number }
  | { kind: 'modulate'; atBeat: number; every: number };

/**
 * One time engine for lessons and games (owner 2026-12-09): their click — a pattern (lesson.ts ClickPattern), clicks that
 * stop after `silentAfterBars`, a click only in some bars (`onBars`) — described as a drill click, so `clickNotice` and
 * `clickIsFull` decide for them as for drills. 'modulate' moves the click to a new pulse but never leaves a beat silent: full.
 */
export function activityClick(o: { pattern?: PatternLike; silentAfterBars?: number; gap?: [number, number]; silentBars?: number }): ActivityClick {
  // a silent stretch, then the click comes back (Perform's inner clock)
  if (o.silentBars !== undefined && o.silentBars > 0)
    return { click: 'gap', gap: [1, o.silentBars], clickNotice: { en: `The click stops for ${barsEn(o.silentBars)}, then comes back.`, he: `הקליק נעצר ל${o.silentBars === 1 ? 'תיבה אחת' : `־${countNoun(o.silentBars, 'תיבות', 'he')}`}, ואז חוזר.` } };
  if (o.silentAfterBars !== undefined) {
    const n = o.silentAfterBars;
    return {
      click: 'fade',
      clickNotice:
        n <= 0
          ? { en: 'The click stops after the count-in.', he: 'הקליק נעצר אחרי הספירה.' }
          : { en: `The click for ${barsEn(n)}, then none — keep going.`, he: `קליק ל${n === 1 ? 'תיבה אחת' : `־${countNoun(n, 'תיבות', 'he')}`}, ואז בלי — המשיכו.` },
    };
  }
  if (o.gap) return { click: 'gap', gap: o.gap };
  const p = o.pattern;
  if (!p) return {};
  switch (p.kind) {
    case 'beats':
    case 'modulate':
      return {};
    case 'backbeat':
      return { click: '24' };
    case 'one':
      return { click: 'one' };
    case 'offbeat':
      return { click: 'and' };
    case 'every2':
      return { click: 'one', gap: [1, 1] };
    case 'gaps':
      return { click: 'gap', gap: [Math.max(1, p.on), Math.max(1, p.off)] };
    case 'random-gaps':
      return { click: 'gap', gap: [1, 1], clickNotice: { en: 'The click drops out at random bars.', he: 'הקליק נעלם בתיבות אקראיות.' } };
  }
}

/** A lesson / game take scored 0–100 at least this is clean (every note there and in time, the drill take's 'clean'). */
export const ACTIVITY_CLEAN_SCORE = 90;
/**
 * The inner clock outside the drill model (owner 2026-12-09): a clean take (a lesson item passed on its first try, a game
 * take scored ≥ ACTIVITY_CLEAN_SCORE) through a click that isn't full is evidence for the Time area's inner clock
 * (timing/gap). Lessons write it on the rhythm-read timing event (storage/progress resultFromSession), games as
 * `detail.innerClock` (gameRating gameEvents) — the same tag drillEvents adds.
 */
export const activityInnerClock = (c: ActivityClick | null | undefined, clean: boolean): boolean => !!c && !clickIsFull(c) && clean;

/** A tag vector with the inner clock's share (timing/gap, 0.2 — as drillEvents) when `held`, the rest scaled to 0.8;
 *  unchanged when not held or when the activity already rates timing/gap. */
export function withInnerClock<T extends { skill: string; sub: string; w: number }>(tags: T[], held: boolean): T[] {
  if (!held || tags.some((t) => t.sub === 'timing/gap')) return tags;
  return [...tags.map((t) => ({ ...t, w: Math.round(t.w * 0.8 * 100) / 100 })), { skill: 'timing', sub: 'timing/gap', w: 0.2 } as T];
}

/** The one-line notice of a lesson / game click (null = full): `clickNotice` over `activityClick`. */
export const activityClickNotice = (o: Parameters<typeof activityClick>[0]): T2 | null => clickNotice(activityClick(o));

// ───────────────────────────── the inner clock ─────────────────────────────

/**
 * Where a take plays through silence: a drill beat is "in the silence" when the last click a full click would sound at
 * or before it is silent in this take's click (a gap bar, the beats 2&4 leave out, the bars after a fade …). The beats
 * a full click leaves out by design (the off-group pulses of 7/8) are not silence. With a full click: never.
 */
export function inSilence(drill: Pick<Drill, 'meter' | 'click' | 'gap' | 'groups' | 'pulse' | 'meters' | 'tempoMap' | 'beats' | 'spec'>, bpm: number): (beat: number) => boolean {
  if (clickIsFull(drill)) return () => false;
  const full = clickPlan({ ...drill, click: undefined, gap: undefined }, bpm);
  const act = clickPlan(drill, bpm);
  const ci = act.countIn;
  // per counted beat after the count-in (full click heard): is this take's click silent there?
  const marks: { beat: number; silent: boolean }[] = [];
  for (let i = ci; i < full.clicks.length; i++) if (!full.clicks[i].silent) marks.push({ beat: i - ci, silent: !!act.clicks[i]?.silent });
  return (beat: number) => {
    let s = false;
    for (const k of marks) {
      if (k.beat > beat + 1e-6) break;
      s = k.silent;
    }
    return s;
  };
}

/** Notes in the silence a take needs before it says anything about the inner clock. */
export const INNER_CLOCK_MIN_NOTES = 2;
/**
 * Owner 2026-12-09 (one time engine): a clean take with a click that isn't full, whose notes in the silence were all
 * played and in time (each NoteResult ok), is evidence for the Time area's inner clock (timing/gap, "Through the
 * gaps") — drills/events.ts drillEvents adds the tag. A take with too few notes in the silence says nothing.
 */
export function innerClockHeld(drill: Drill, m: Pick<TakeMetrics, 'verdict' | 'perNote' | 'bpm'>): boolean {
  if (clickIsFull(drill) || m.verdict !== 'clean' || drill.untimed) return false;
  const silent = inSilence(drill, Math.max(30, m.bpm || drill.startBpm));
  // a take with no per-note results (a summary-only metrics object: a stored or synthetic take) says nothing either
  const inGap = (m.perNote ?? []).filter((r) => silent(r.exp.beat));
  return inGap.length >= INNER_CLOCK_MIN_NOTES && inGap.every((r) => r.ok && r.played && r.dev !== null);
}

// ───────────────────────────── notation bars ─────────────────────────────

/** One notation line: its bars in quarter notes, each with the signature to write (only where it changes). */
export interface StaffLine {
  /** First / end position of the line in quarter notes from beat 0. */
  from: number;
  to: number;
  /** `sig` only where the meter changes (write it there); `cur` always (the bar's own signature). */
  bars: { from: number; len: number; sig?: string; cur: string; groups?: number[] }[];
}

/**
 * Lines of bars for the staff: bars in quarter notes, a time signature at bar 0 and wherever the meter changes,
 * beam groups (in quarter notes from the bar's start) for x/8 bars. A line holds whole bars up to `perLine` quarters
 * (at least one bar a line).
 */
export function staffLines(drill: TimelineFields, perLine = 8): StaffLine[] {
  const tm = timeMapOf(drill, 60);
  const q = drill.pulse === 8 ? 0.5 : 1;
  const out: StaffLine[] = [];
  let cur: StaffLine | null = null;
  for (const b of tm.bars) {
    if (b.start >= drill.beats - 1e-9) break;
    const from = b.start * q;
    const len = b.beats * q;
    if (!cur || (cur.to - cur.from + len > perLine + 1e-9 && cur.bars.length)) {
      cur = { from, to: from, bars: [] };
      out.push(cur);
    }
    const groups = b.meter.den >= 8 ? b.groups.map((g) => g * q) : undefined;
    // a pickup bar is written in the meter of the bar after it
    const shown = b.meter.pickup ? (tm.bars[b.index + 1]?.meter ?? b.meter) : b.meter;
    cur.bars.push({ from, len, cur: meterSig(shown), ...(b.sigChange ? { sig: meterSig(shown) } : {}), ...(groups && groups.length > 1 ? { groups } : {}) });
    cur.to = from + len;
  }
  return out;
}

/** Beam-group start (in quarter notes) of a position (in quarter notes), on a timeline drill's mixed bars. */
export function beamGroupAt(drill: TimelineFields, q: number): number {
  const tm = timeMapOf(drill, 60);
  const k = drill.pulse === 8 ? 0.5 : 1;
  const b = tm.barAt(q / k);
  const inBar = q / k - b.start;
  let g = 0;
  for (const x of b.groups) if (x <= inBar + 1e-9) g = x;
  return (b.start + g) * k;
}

// ───────────────────────────── building drills ─────────────────────────────

/**
 * Give a drill a bar plan: a list of meters (one per bar, or [meter, bars] runs) and optional tempo changes. Sets
 * `meters`, `tempoMap`, `meter` (the first bar's beats, so the count-in and old readers stay right) and `groups` /
 * `pulse` hints. Throws on a plan the grid can't hold (meterErrors).
 */
export function withBarPlan<D extends Drill>(drill: D, plan: (MeterSpec | string | [MeterSpec | string, number])[], tempo: TempoChange[] = []): D {
  const changes: MeterChange[] = [];
  let bar = 0;
  let prev = '';
  for (const p of plan) {
    const [m0, n] = Array.isArray(p) ? p : [p, 1];
    const m = typeof m0 === 'string' ? parseMeter(m0) : m0;
    const key = `${meterSig(m)} ${(m.groups ?? []).join('+')} ${m.unit ?? ''}`;
    if (key !== prev) changes.push({ bar, meter: m });
    prev = key;
    bar += n;
  }
  const errs = meterErrors(changes, drill.pulse);
  if (errs.length) throw new Error(errs.join('; '));
  // A pickup bar: `meter` is the full bar after it (old readers count that bar in).
  const first = changes[0]?.meter.pickup ? (changes[1]?.meter ?? changes[0].meter) : changes[0]?.meter;
  const out: D = { ...drill, meters: changes, ...(tempo.length ? { tempoMap: tempo } : {}) };
  if (first) {
    out.meter = barBeats(first, drill.pulse);
    if (drill.pulse === 8 && first.den === 8) out.groups = first.groups ?? defaultGroups(first.num, first.den);
  }
  return out;
}

/** Total drill beats of a list of meters (for building notes bar by bar). */
export function planBars(plan: MeterSpec[], pulse?: 8): { start: number; beats: number; meter: MeterSpec; groups: number[] }[] {
  let s = 0;
  return plan.map((m) => {
    const b = { start: s, beats: barBeats(m, pulse), meter: m, groups: groupStartsOf(m, pulse) };
    s += b.beats;
    return b;
  });
}
