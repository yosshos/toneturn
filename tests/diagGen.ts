// SPEC-DIAGNOSTIC-FEEDBACK §9.1: synthetic takes for the diagnosis tests — a precise take of any drill, and systematic
// sibling-like slips (an LH lag or dropout, a constant wrong accidental, one hand an octave off, a stop at the top, a late
// hand, a slide from 16ths to triplets, a missed turn) plus random noise. Deterministic (seeded).

import { analyzeTake } from '../src/engine/drills/analyze';
import type { Drill, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

/** A small seeded generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };

/** A precise take: every written note at its time (unisons as one key, as a keyboard plays them). */
export function precise(d: Drill, bpm: number, o: { jitter?: number; seed?: number; perScale?: number } = {}): PlayedNote[] {
  const r = rng(o.seed ?? 1);
  const ms = 60000 / bpm;
  const out: PlayedNote[] = [];
  const seen = new Set<string>();
  for (const n of d.notes) {
    const k = `${Math.round(n.beat * 1e4)}:${n.pitch}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const on = n.beat * ms * (o.perScale ?? 1) + (o.jitter ? (r() - 0.5) * 2 * o.jitter : 0);
    out.push({ pitch: n.pitch, on, off: on + Math.max(40, n.dur * ms * 0.9), vel: 64 + Math.round(r() * 20) });
  }
  return out.sort((a, b) => a.on - b.on);
}

export const verdictOf = (d: Drill, bpm: number, p: PlayedNote[]): TakeMetrics => analyzeTake(d, bpm, p, CAL);

export type Slip = 'random' | 'lh-lag' | 'lh-dropout' | 'wrong-accidental' | 'hand-octave' | 'stop-top' | 'late-hand' | 'slide-16-trip' | 'missed-turn';
export const SLIPS: Slip[] = ['random', 'lh-lag', 'lh-dropout', 'wrong-accidental', 'hand-octave', 'stop-top', 'late-hand', 'slide-16-trip', 'missed-turn'];

/**
 * A sloppy take of the intended drill itself (no other variant): `slip` plus timing noise. "Stop at the top" is a
 * hesitation at the turn (the take goes on), "missed turn" garbles the notes around the top.
 */
export function sloppy(d: Drill, bpm: number, slip: Slip, seed: number): PlayedNote[] {
  const r = rng(seed);
  const ms = 60000 / bpm;
  const beats = [...new Set(d.notes.map((n) => n.beat))].sort((a, b) => a - b);
  const top = d.notes.reduce((m, n) => (n.pitch > m.pitch ? n : m), d.notes[0]).beat;
  const lastBeat = beats[beats.length - 1];
  const ht = d.spec.hands === 'RL';
  // the wrong accidental: one scale degree (not a sibling's: the 4th, raised) played a semitone off every time
  const pcs = [...new Set(d.notes.map((n) => ((n.pitch % 12) + 12) % 12))].sort((a, b) => a - b);
  const tonic = ((d.spec.key % 12) + 12) % 12;
  const fourth = pcs.find((p) => ((p - tonic + 12) % 12) === 5) ?? pcs[Math.floor(r() * pcs.length)];
  const out: PlayedNote[] = [];
  const seen = new Set<string>();
  const lagMs = 70 + r() * 60;
  // the LH loses its place partway (40–90 % of the way through), the octave slip from a random point
  const dropAt = beats[Math.min(beats.length - 1, Math.floor(beats.length * (0.4 + r() * 0.5)))];
  const lateHand = r() < 0.5 ? 'L' : 'R';
  const octHand = r() < 0.5 ? 'L' : 'R';
  for (const n of d.notes) {
    const k = `${Math.round(n.beat * 1e4)}:${n.pitch}`;
    if (seen.has(k)) continue;
    seen.add(k);
    let pitch = n.pitch;
    let t = n.beat * ms + (r() - 0.5) * 50;
    if (slip === 'random') {
      const x = r();
      if (x < 0.08) continue;
      if (x < 0.16) pitch += r() < 0.5 ? 1 : -2;
      t += (r() - 0.5) * 120;
    }
    if (slip === 'lh-lag' && n.hand === 'L') t += lagMs;
    if (slip === 'lh-dropout' && ht && n.hand === 'L' && n.beat >= dropAt) continue;
    if (slip === 'wrong-accidental' && ((pitch % 12) + 12) % 12 === fourth) pitch += 1;
    if (slip === 'hand-octave' && (ht ? n.hand === octHand : true) && n.beat >= dropAt) pitch += n.hand === 'L' ? -12 : 12;
    if (slip === 'stop-top' && n.beat > top) t += ms * (1 + r());
    if (slip === 'late-hand' && n.hand === lateHand && ht) t += ms * 0.35;
    if (slip === 'slide-16-trip') t = n.beat * ms * (n.beat > lastBeat / 2 ? 1 + 0.25 * ((n.beat - lastBeat / 2) / (lastBeat / 2)) : 1);
    if (slip === 'missed-turn' && Math.abs(n.beat - top) <= 1) {
      if (r() < 0.4) continue;
      pitch += r() < 0.5 ? 2 : -1;
    }
    out.push({ pitch, on: t, off: t + ms * 0.4, vel: 50 + Math.round(r() * 50) });
  }
  // random: a few extra notes
  if (slip === 'random') for (let i = 0; i < 2; i++) out.push({ pitch: 60 + Math.floor(r() * 24), on: r() * lastBeat * ms, off: null, vel: 40 });
  return out.sort((a, b) => a.on - b.on);
}
