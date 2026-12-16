// The time model (SPEC-VOICING-ENGINE §6): voicing events (onsets within CLUSTER_MS), their assignment to chord spans
// (anticipation, late change), and approach chords / approach notes in the last beat. Times in beats unless named ms.
// Pure. The constants are exported; tests read them from here.

import { mod12, type VChord } from './chord';
import { holds, rolesByInterval, type VCtx } from './tensions';
import { readChord } from './read';

/** ⚙ One onset cluster is one voicing event (the owner's brief; free comping had 70 ms; guess, calibrate in shadow). */
export const CLUSTER_MS = 80;
/** An event this close before a change may sound the next chord (a swung 8th: the free-comp anticipation rule). */
export const ANTICIPATION_BEATS = 0.5;
/** ⚙ guess: an event this late after a change may still belong to the previous chord (the timing grade measures it). */
export const LATE_BEATS = 0.125;
/** ⚙ guess: an approach chord resolves to an event this close to the next chord's onset. */
export const APPROACH_RESOLVE_BEATS = 0.25;
/** ⚙ guess: an approach note (suspension, appoggiatura) resolves by step within this many beats. */
export const APPROACH_NOTE_BEATS = 1;
/** A voicing has at least this many pitch classes (Q5): a single note is not a voicing. */
export const MIN_PCS = 2;

export interface VNote {
  pitch: number;
  /** Onset (ms). */
  on: number;
}
export interface VEvent {
  /** First onset (ms). */
  on: number;
  pitches: number[];
}

/** Onset clusters: notes within `clusterMs` of the event's first onset are one event. */
export function eventsOf(notes: readonly VNote[], clusterMs = CLUSTER_MS): VEvent[] {
  const ps = [...notes].sort((a, b) => a.on - b.on);
  const out: VEvent[] = [];
  for (const p of ps) {
    const last = out[out.length - 1];
    if (last && p.on - last.on <= clusterMs) last.pitches.push(p.pitch);
    else out.push({ on: p.on, pitches: [p.pitch] });
  }
  return out;
}

export interface VSpan {
  chord: VChord;
  /** Start and end beats (end = the next chord's onset). */
  start: number;
  end: number;
}

/** How many of the event's pcs the chord explains (fits its table in the context). */
const explained = (pcs: readonly number[], c: VChord, ctx: VCtx): number => pcs.filter((p) => holds(c, p, ctx)).length;

/**
 * The span an event belongs to (§6.2): the containing span, or the next one when the event is in the last
 * ANTICIPATION_BEATS before the change, or the previous one when it is at most LATE_BEATS after a change. The candidate
 * that explains more notes wins; a tie goes to the containing span. Returns the span index, or -1 outside every span.
 */
export function assignSpan(beat: number, pcs: readonly number[], spans: readonly VSpan[], ctxOf: (i: number) => VCtx = () => ({})): number {
  const k = spans.findIndex((s) => beat >= s.start - 1e-6 && beat < s.end - 1e-6);
  if (k < 0) return -1;
  const cands = [k];
  if (k + 1 < spans.length && spans[k + 1].start - beat <= ANTICIPATION_BEATS + 1e-6) cands.push(k + 1);
  if (k > 0 && beat - spans[k].start <= LATE_BEATS + 1e-6) cands.push(k - 1);
  let best = k;
  let score = explained(pcs, spans[k].chord, ctxOf(k));
  for (const i of cands.slice(1)) {
    const s = explained(pcs, spans[i].chord, ctxOf(i));
    if (s > score) { best = i; score = s; }
  }
  return best;
}

const sortN = (v: readonly number[]): number[] => [...v].sort((a, b) => a - b);

export type ApproachKind = 'chromatic' | 'diatonic' | 'dominant';
/**
 * Does event E (pitches) approach event E′ (pitches, the next chord Y's first voicing) as an approach chord (§6.4)?
 * chromatic: every voice moves a half step, all one way; diatonic: every voice moves one scale step (1 or 2 semitones,
 * within the key when one is known), all one way; dominant: E reads as V7 of Y, its tritone sub, or Y's leading-tone °7.
 */
export function approachKind(E: readonly number[], E2: readonly number[], Y: VChord, key?: { tonic: number; minor: boolean }): ApproachKind | null {
  const a = sortN([...new Set(E)]);
  const b = sortN([...new Set(E2)]);
  if (a.length >= 2 && a.length === b.length) {
    const d = a.map((x, i) => b[i] - x);
    if (d.every((x) => x === 1) || d.every((x) => x === -1)) return 'chromatic';
    const scale = key ? (key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => mod12(key.tonic + x)) : null;
    const up = d.every((x) => x === 1 || x === 2);
    const down = d.every((x) => x === -1 || x === -2);
    if ((up || down) && (!scale || a.every((p) => scale.includes(mod12(p))))) return 'diatonic';
  }
  const r = readChord(a, { tolerant: true });
  if (r) {
    if (r.q === '7' && (mod12(r.root - Y.root) === 7 || mod12(r.root - Y.root) === 1)) return 'dominant';
    if (r.q === 'dim7' && [0, 3, 6, 9].some((x) => mod12(r.root + x - (Y.root - 1)) === 0)) return 'dominant';
  }
  // a rootless or shell dominant of Y (no root sounding)
  const dom = { root: mod12(Y.root + 7), family: 'dom' as const, ints: [0, 4, 7, 10], written: [], iv: [0, 4, 7, 10] };
  const sub = { ...dom, root: mod12(Y.root + 1) };
  for (const v of [dom, sub]) {
    const rel = a.map((p) => mod12(p - v.root));
    if (a.length >= 2 && rel.includes(4) && rel.includes(10) && a.every((p) => holds(v, p))) return 'dominant';
  }
  return null;
}

/**
 * An approach note (§6.4): a note that is avoid / outside for its chord and moves by a half or whole step, within
 * APPROACH_NOTE_BEATS, to a chord tone of the same chord, or (in the last beat) of the next chord.
 */
export function isApproachNote(pitch: number, at: number, later: readonly { beat: number; pitches: readonly number[]; chord: VChord }[], own: VChord, next?: VChord, spanEnd?: number): boolean {
  for (const l of later) {
    if (l.beat <= at + 1e-6 || l.beat - at > APPROACH_NOTE_BEATS + 1e-6) continue;
    const target = l.chord === own ? own : next && l.chord === next && spanEnd !== undefined && spanEnd - at <= 1 + 1e-6 ? next : null;
    if (!target) continue;
    const row = rolesByInterval(target);
    if (l.pitches.some((q) => Math.abs(q - pitch) >= 1 && Math.abs(q - pitch) <= 2 && (row[mod12(q - target.root)] === 'chord' || row[mod12(q - target.root)] === 'guide'))) return true;
  }
  return false;
}
