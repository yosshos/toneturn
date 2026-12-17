// ONE-ENGINE item 3 (owner 2026-12-18): the take games that grade a note at a place (Walk the Changes, Chord Change Race,
// 5-4-3-2 Call, Enclosure Target) on the shared take path, like Play It Back and Roots by Ear (instGames.gradeSequence).
// A game states its SLOTS — the note it wants at a beat (or in order, on a rubato take) and which played pitches count
// for it (a rule: the root, a chord tone, any octave of a pitch class). The played notes are matched to the slots, each
// matched note is read as its slot's pitch (the game's rule, kept), and the drill grader (analyzeTake) measures the take:
// its verdict is the pass (clean), its one line is missWhy. No score, no lives, no 70 % line. Pure.

import { onTimeWindowMs } from './onTimeWindow';
import { analyzeTake } from './drills/analyze';
import type { Drill, ExpNote, FamilyId, PlayedNote, TakeMetrics } from './drills/types';
import { BOUNDARY_DEFAULTS, familyNeckStored, keyFamilyPrefix } from './registry/owner';
import type { KeyInstrument } from './analysis/keyMastery';

/** One place of a take: the note wanted there. */
export interface Slot {
  /** Beats from the take's first beat (on a rubato take: the slot's place in the order). */
  beat: number;
  /** The pitch the matched note is read as (the written note, in the octave the game asks for). */
  pitch: number;
  /** Which played pitches count for this slot (a rule, or a pitch class in any octave). */
  accepts: (midi: number) => boolean;
  /** Written length in beats (default 1). */
  dur?: number;
}
/** A played note on the take's clock: ms from beat 0 (latency removed). */
export interface SlotPlayed {
  ms: number;
  midi: number;
}
/** hit: the right note in time; late: the right note off its place; wrong: a note in its place that does not count; miss: nothing. */
export type SlotMark = 'hit' | 'late' | 'wrong' | 'miss';
export interface SlotGrade {
  /** The shared grader's measure of the take: its verdict is the take's pass. */
  metrics: TakeMetrics;
  clean: boolean;
  /** 0-100 for the run's average: the share of notes right (the shared grader's accuracy). */
  score: number;
  /** One per slot, in the slots' order. */
  marks: SlotMark[];
  /** Played notes that matched no slot. */
  extra: number;
}

export interface SlotTake {
  /** The game's id (the drill's item id and kind). */
  game: string;
  /** The key the item is in (the drill's key). */
  key: number;
  inst?: KeyInstrument;
  slots: readonly Slot[];
  played: readonly SlotPlayed[];
  bpm: number;
  /** A rubato take: only the order counts (the notes sit at their slot's place). */
  rubato?: boolean;
  mic?: boolean;
}

/** The take as a drill of the by-ear family on its instrument (k-/g-/b-phrase) for the shared grader. */
export function slotDrill(game: string, key: number, slots: readonly Slot[], bpm: number, o: { inst?: KeyInstrument; rubato?: boolean } = {}): Drill {
  const family = `${keyFamilyPrefix(o.inst ?? BOUNDARY_DEFAULTS.instrumentDefault)}-phrase`;
  const neck = familyNeckStored(family);
  const notes: ExpNote[] = [...slots].sort((a, b) => a.beat - b.beat).map((s) => ({ pitch: s.pitch, beat: s.beat, dur: s.dur ?? 1, hand: 'R' }));
  const last = notes[notes.length - 1];
  return {
    spec: { family: family as FamilyId, kind: `take:${game}`, key, hands: 'R', ...(neck ? { instrument: neck } : {}) },
    itemId: `take:${game}:${o.inst ?? 'x'}:${key}`,
    title: { en: game, he: game },
    notes,
    beats: last ? last.beat + (last.dur || 1) : 1,
    meter: 4,
    keySig: '',
    goal: { evenness: false, hands: false },
    startBpm: bpm,
    ...(o.rubato ? { untimed: { maxMs: 20_000 } } : {}),
  };
}

/** Match played notes to the slots in time: nearest first, each within half the gap to its neighbouring slot (a beat at most). */
function matchTimed(slots: readonly Slot[], played: readonly SlotPlayed[], beatMs: number): (number | null)[] {
  const order = slots.map((_, k) => k).sort((a, b) => slots[a].beat - slots[b].beat);
  const cap = new Map<number, number>();
  order.forEach((k, i) => {
    const prev = i > 0 ? slots[k].beat - slots[order[i - 1]].beat : Infinity;
    const next = i < order.length - 1 ? slots[order[i + 1]].beat - slots[k].beat : Infinity;
    cap.set(k, 0.5 * Math.min(1, prev, next) * beatMs);
  });
  const pairs: { k: number; j: number; d: number }[] = [];
  slots.forEach((s, k) =>
    played.forEach((p, j) => {
      const d = Math.abs(p.ms - s.beat * beatMs);
      if (s.accepts(p.midi) && d <= cap.get(k)!) pairs.push({ k, j, d });
    }),
  );
  pairs.sort((a, b) => a.d - b.d);
  const out: (number | null)[] = slots.map(() => null);
  const used = new Set<number>();
  for (const { k, j } of pairs) {
    if (out[k] !== null || used.has(j)) continue;
    out[k] = j;
    used.add(j);
  }
  return out;
}

/** Match in order (a rubato take): the longest run of the played notes that count for the slots, in order. */
function matchOrdered(slots: readonly Slot[], played: readonly SlotPlayed[]): (number | null)[] {
  const ord = slots.map((_, k) => k).sort((a, b) => slots[a].beat - slots[b].beat);
  const m = ord.length;
  const n = played.length;
  const L = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const ok = (i: number, j: number) => slots[ord[i]].accepts(played[j].midi);
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = ok(i, j) ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: (number | null)[] = slots.map(() => null);
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (ok(i, j)) {
      out[ord[i]] = j;
      i++;
      j++;
    } else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return out;
}

/**
 * Grade a take of slots with the shared grader. A played note matched to a slot is read as the slot's pitch (the rule or
 * the any-octave reading kept); on a rubato take every note sits at its slot's place (an unmatched one half a beat after
 * the note before it), so only the order and the pitches are measured. The shared verdict is the pass.
 */
export function gradeSlots(t: SlotTake): SlotGrade {
  const beatMs = 60000 / t.bpm;
  const played = [...t.played].sort((a, b) => a.ms - b.ms);
  const match = t.rubato ? matchOrdered(t.slots, played) : matchTimed(t.slots, played, beatMs);
  const slotOf = new Map<number, number>();
  match.forEach((j, k) => j !== null && slotOf.set(j, k));
  let prev = -0.5;
  const notes: PlayedNote[] = played.map((p, j) => {
    const k = slotOf.get(j);
    if (t.rubato) prev = k !== undefined ? t.slots[k].beat : prev + 0.5;
    const on = t.rubato ? prev * beatMs : p.ms;
    return { pitch: k !== undefined ? t.slots[k].pitch : p.midi, on, off: null, vel: 80 };
  });
  const drill = slotDrill(t.game, t.key, t.slots, t.bpm, { ...(t.inst ? { inst: t.inst } : {}), ...(t.rubato ? { rubato: true } : {}) });
  const metrics = analyzeTake(drill, t.bpm, notes, undefined, { ...(t.mic ? { mic: true } : {}), ...(t.rubato ? { rubato: true } : {}) });
  const win = onTimeWindowMs(t.bpm);
  const near = (k: number) => played.some((p, j) => !slotOf.has(j) && Math.abs(p.ms - t.slots[k].beat * beatMs) <= 0.5 * beatMs);
  const marks = t.slots.map((s, k): SlotMark => {
    const j = match[k];
    if (j === null) return !t.rubato && near(k) ? 'wrong' : 'miss';
    return t.rubato || Math.abs(played[j].ms - s.beat * beatMs) <= win ? 'hit' : 'late';
  });
  return { metrics, clean: metrics.verdict === 'clean', score: Math.round(100 * Math.max(0, Math.min(1, metrics.accuracy))), marks, extra: played.length - slotOf.size };
}

/** The same grade with one more condition that keeps a take from clean (a start outside the called bar): the verdict is at
 *  most "almost" and the line names it measured against its aim (missWhy reads it as the worst factor). */
export function withFault(g: SlotGrade, why: { en: string; he: string }, aim: { en: string; he: string }): SlotGrade {
  if (g.metrics.verdict !== 'clean') return g;
  return { ...g, clean: false, metrics: { ...g.metrics, verdict: 'almost', why, whyAim: aim } };
}
