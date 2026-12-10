// SPEC-REPERTOIRE-READING §2.5.1 / §2.8 (P6): continuity, a signal of its own beside accuracy, stored per take. Pure.
//
//  - Stop: between two written onsets that were played, no note at all for longer than 1.5 × the written gap AND more
//    than one beat beyond it (a rest or a long note in the score is its own written gap, so it is never a stop).
//  - Restart: the player goes back ≥ 1 beat and plays written notes again — at least RESTART_RUN extra notes in a row
//    whose pitches follow written notes, in order, that lie a beat or more behind the furthest point already played.
//  - Recovery: recovery.ts (beats back on track after a slip); its mean is stored with the take.
// A wait-mode take never reaches this (it is never a run).

import type { TakeMetrics } from '../drills/types';
import type { Recovery } from './recovery';

/** A gap this many times the written one … */
export const STOP_RATIO = 1.5;
/** … and at least this many beats beyond it, is a stop. */
export const STOP_BEATS = 1;
/** Extra notes in a row replaying written notes that make a restart. */
export const RESTART_RUN = 3;

export interface Continuity {
  stops: number;
  restarts: number;
  /** Mean beats back on track after a slip (recovery.ts); null without slips or without MIDI. */
  rec: number | null;
}

/** The continuity of one timed take (`bpm` = the take's click tempo). */
export function continuityOf(m: Pick<TakeMetrics, 'perNote' | 'extras'>, bpm: number, rec?: Recovery | null): Continuity {
  const beatMs = 60000 / Math.max(20, bpm);
  // the written onsets that were played: their beat and the first played time
  const byBeat = new Map<number, { beat: number; on: number }>();
  for (const r of m.perNote) {
    if (!r.played) continue;
    const k = Math.round(r.exp.beat * 48);
    const cur = byBeat.get(k);
    if (!cur || r.played.on < cur.on) byBeat.set(k, { beat: r.exp.beat, on: r.played.on });
  }
  const ons = [...byBeat.values()].sort((a, b) => a.beat - b.beat);
  const allOn = [...m.perNote.flatMap((r) => (r.played ? [r.played.on] : [])), ...(m.extras ?? []).map((e) => e.on)].sort((a, b) => a - b);
  let stops = 0;
  for (let i = 1; i < ons.length; i++) {
    const a = ons[i - 1];
    const b = ons[i];
    if (b.on <= a.on) continue;
    const written = (b.beat - a.beat) * beatMs;
    const gap = b.on - a.on;
    if (gap <= STOP_RATIO * written || gap - written < STOP_BEATS * beatMs) continue;
    // a note in between (a wrong one too) is not silence
    if (allOn.some((t) => t > a.on + 1 && t < b.on - 1)) continue;
    stops++;
  }
  // restarts: extras that replay written notes from a beat or more behind the furthest point reached
  const written = m.perNote.map((r) => ({ beat: r.exp.beat, pitch: r.exp.pitch }));
  const stream = [...m.perNote.flatMap((r) => (r.played ? [{ on: r.played.on, pitch: r.played.pitch, beat: r.exp.beat as number | null }] : [])), ...(m.extras ?? []).map((e) => ({ on: e.on, pitch: e.pitch, beat: null as number | null }))].sort((a, b) => a.on - b.on);
  let far = -Infinity;
  let run = 0;
  let last = -Infinity;
  let inEpisode = false;
  let restarts = 0;
  for (const x of stream) {
    if (x.beat !== null) {
      // a matched note: the run of replayed extras ends
      far = Math.max(far, x.beat);
      run = 0;
      last = -Infinity;
      inEpisode = false;
      continue;
    }
    const cand = written.filter((w) => w.pitch === x.pitch && w.beat <= far - STOP_BEATS + 1e-6 && w.beat > last + 1e-6).sort((a, b) => a.beat - b.beat)[0];
    if (!cand) {
      run = 0;
      last = -Infinity;
      inEpisode = false;
      continue;
    }
    run++;
    last = cand.beat;
    if (run >= RESTART_RUN && !inEpisode) {
      restarts++;
      inEpisode = true;
    }
  }
  return { stops, restarts, rec: rec && rec.slips > 0 ? rec.meanBeats : null };
}
