// SPEC-IMPROV-FOLD §6.2 (owner 2026-12-20): the one take adapter. An engine take over a ladder chart (charts.ts
// IMPROV_LEVELS, the `is-chart` takes of the k-istage family: practice and the announced round) becomes exactly what
// the studio wrote for the same notes: the rotation sheet's grade (the studio's score), the rated result (`improvTake`:
// rating event, XP, the mode × function stats) and the block take the one writer reads (`blockEntry`). Nothing here
// grades anew: it is the studio's check computation moved, so an engine take and a studio take with the same notes give
// the identical `improvLog` entry (tests/improvFoldAdapter.test.ts). Pure.
//
// Beats are from the chart's first beat (beat 0 = the band's downbeat heard), as the studio's take clock gave them.

import { chartInKey, levelOf, practiceKey, type BlockMode, type BlockTakeIn } from '../improvEvidence';
import { parseChart } from '../charts';
import { buildRotationSheet, gradeRotation, improvTake, type ImprovTake, type RbiTier } from '../rotationSheet';
import type { ModeStats, PlayedNote } from '../rotation';
import { isModalTask } from '../verdict/keyTable';
import type { CourseId } from '../courses';

/** One engine take over a ladder chart, as the adapter reads it. */
export interface ChartTakeIn {
  course: CourseId;
  /** The chart (charts.ts IMPROV_LEVELS n). */
  n: number;
  /** Semitones above the chart as written (the block key). */
  key: number;
  /** Every note of the take, beats from the chart's first beat. */
  notes: readonly { beat: number; midi: number; dur?: number }[];
  bpm: number;
  /** Choruses played (one form each). */
  choruses: number;
  /** Played on MIDI. */
  midi: boolean;
  /** The rotation tier in use (rotationSheet rbiTier) and the learner's mode × function stats (settings.rotationStats). */
  tier: RbiTier;
  stats: ModeStats;
  /** The announced round's record id: a round take ('check'); absent = a practice take ('rotation'). */
  rid?: string;
  at?: string;
}

/** The chart a take plays, in its key. */
export const chartTextOf = (n: number, key: number): string => chartInKey(n, key);
/** The tempo a round take plays at (the studio's check: the chart's tempo, capped by the rotation tier). */
export const roundBpm = (n: number, tier: RbiTier): number => Math.min(levelOf(n)?.bpm ?? 100, tier === 1 ? 92 : tier === 2 ? 104 : 116);
/** The key a practice take plays a chart in: never one of its held-out (round) keys. */
export const chartPracticeKey = (n: number, key: number): number => practiceKey(n, key);

/** The engine take → the studio's rated result with its block take (the writer decides whether it counts). */
export function chartTake(t: ChartTakeIn): ImprovTake & { block: BlockTakeIn; inSet?: number } {
  const L = levelOf(t.n);
  if (!L) throw new Error(`no ladder chart ${t.n}`);
  const meter = L.style === 'waltz' ? 3 : 4;
  const p = parseChart(chartTextOf(t.n, t.key), meter);
  const choruses = Math.max(1, t.choruses);
  const sheet = buildRotationSheet(p, { tier: t.tier, stats: t.stats, meter, choruses, modal: isModalTask(`c${t.n}`) });
  const total = p.bars * meter * choruses;
  // the studio's window: a note up to a sixteenth early still belongs to the take
  const inTake: PlayedNote[] = t.notes.filter((n) => n.beat >= -0.25 && n.beat <= total).map((n) => ({ beat: n.beat, midi: n.midi, dur: n.dur ?? 0.25 }));
  const g = sheet ? gradeRotation(sheet, inTake, t.stats, t.at ?? new Date().toISOString()) : null;
  const score = g?.score ?? 0;
  const mode: BlockMode = t.rid ? 'check' : 'rotation';
  const block: BlockTakeIn = { mode, course: t.course, level: t.n, key: t.key, notes: inTake.map((n) => ({ beat: n.beat, midi: n.midi, dur: n.dur })), bpm: t.bpm, bars: p.bars * choruses, score, midi: t.midi, ...(t.rid ? { rid: t.rid } : {}), ...(g ? { modes: g.key } : {}) };
  return { ...improvTake('rotation', { score, notes: inTake.length, tier: L.level || 1, bpm: t.bpm, stats: g?.stats, ...(t.at ? { at: t.at } : {}) }), block, ...(g && inTake.length ? { inSet: g.m.inSet } : {}) };
}
