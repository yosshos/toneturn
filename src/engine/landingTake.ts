// What became of a take's landing marks (landing.ts), from the take itself: the same line, read by the same rule cards, that graded it.
import type { Drill, PlayedNote, TakeMetrics } from './drills/types';
import { improvNotes } from './drills/analyze';
import { fifthsOfSig } from './improv/transcript';
import { landMarks, landResults, type LandResult } from './landing';

/** An improvisation take's landings; null where it asked for none. */
export function takeLandings(d: Drill, m: Pick<TakeMetrics, 'captured' | 'compOut' | 'bpm'>): LandResult[] | null {
  const marks = landMarks(d, fifthsOfSig(d.keySig));
  if (!marks.length || !m.captured) return null;
  const bpm = m.bpm || d.startBpm;
  const beatMs = 60000 / bpm;
  // (the learner's own comping under the line was left out of it: ownComp.ts)
  const line = m.captured.filter((n) => !m.compOut || n.hand !== 'L').map((n) => ({ pitch: n.midi, on: n.beat * beatMs, off: (n.beat + n.dur) * beatMs, vel: n.vel ?? 64 }) as PlayedNote);
  return landResults(d, marks, improvNotes(d, bpm, line));
}
