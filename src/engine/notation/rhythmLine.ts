// One staff renderer (owner rule: one shared engine per concern). A rhythm lesson's rhythm (engine/rhythm cells) as a
// line ScoreView draws on its percussion staff (LineScore `perc`): every note on the middle line, rests as rests, the
// triplets and cross-rhythms written as real tuplets by the shared layout (engine/piece/layout). Pure.

import { barBeats, CELLS, meterOf, type CellId, type Rhythm } from '../rhythm';
import type { StaffLine } from './linePiece';

/** Each cell's written notes (a rest marked) in drawing order, as relative values: their real lengths share the cell's
 *  beats in these proportions (a triplet: three equal thirds of a beat; 5:4: five equal fifths of the bar). */
const CELL_NOTES: Record<CellId, { v: number; rest?: boolean }[]> = {
  q: [{ v: 1 }],
  qr: [{ v: 1, rest: true }],
  h: [{ v: 2 }],
  w: [{ v: 4 }],
  ee: [{ v: 0.5 }, { v: 0.5 }],
  dqe: [{ v: 1.5 }, { v: 0.5 }],
  ssss: [{ v: 0.25 }, { v: 0.25 }, { v: 0.25 }, { v: 0.25 }],
  es: [{ v: 0.5 }, { v: 0.25 }, { v: 0.25 }],
  se: [{ v: 0.25 }, { v: 0.25 }, { v: 0.5 }],
  syn: [{ v: 0.5 }, { v: 1 }, { v: 0.5 }],
  ere: [{ v: 0.5, rest: true }, { v: 0.5 }],
  trip: [{ v: 1 }, { v: 1 }, { v: 1 }],
  dh: [{ v: 3 }],
  dq: [{ v: 1.5 }],
  qe: [{ v: 1 }, { v: 0.5 }],
  eq: [{ v: 0.5 }, { v: 1 }],
  eee: [{ v: 0.5 }, { v: 0.5 }, { v: 0.5 }],
  dqr: [{ v: 1.5, rest: true }],
  qtrip: [{ v: 1 }, { v: 1 }, { v: 1 }],
  q5: Array.from({ length: 5 }, () => ({ v: 1 })),
  q5in3: Array.from({ length: 5 }, () => ({ v: 1 })),
  q7: Array.from({ length: 7 }, () => ({ v: 1 })),
};

const r6 = (x: number) => Math.round(x * 1e6) / 1e6;

/** Every drawn note's (and rest's) start and real length, in quarter beats from the rhythm's start, in drawing order. */
function rhythmItems(rhythm: Rhythm): { at: number; dur: number; rest: boolean }[] {
  const out: { at: number; dur: number; rest: boolean }[] = [];
  let at = 0;
  for (const c of rhythm.cells) {
    const ns = CELL_NOTES[c];
    const sum = ns.reduce((a, n) => a + n.v, 0);
    let acc = 0;
    for (const n of ns) {
      // each length the step to the next start (both rounded alike), so the cell ends exactly where the next begins
      const a = r6(at + (acc / sum) * CELLS[c].beats);
      acc += n.v;
      out.push({ at: a, dur: r6(r6(at + (acc / sum) * CELLS[c].beats) - a), rest: !!n.rest });
    }
    at = r6(at + CELLS[c].beats);
  }
  return out;
}

/** Every drawn note's (and rest's) start, in beats from the rhythm's start — the order the staff draws them (the
 *  playhead's items: useRhythmNow). */
export function rhythmNoteStarts(rhythm: Rhythm): number[] {
  return rhythmItems(rhythm).map((x) => x.at);
}

/** The middle line of the percussion staff (B4); the drawing puts every head there whatever the pitch. */
export const PERC_MIDI = 71;

/** The rhythm as a staff line: bars of the meter (6/8 and 12/8 written in eighths), its time signature, rests. */
export function rhythmLine(rhythm: Rhythm, title = ''): StaffLine {
  const items = rhythmItems(rhythm);
  const m = meterOf(rhythm);
  const [a, b] = m.split('/').map(Number);
  return {
    notes: items.map(() => PERC_MIDI),
    durs: items.map((x) => x.dur),
    rests: items.map((x) => x.rest),
    keyPc: null,
    meter: barBeats(m),
    sig: [a, b] as const,
    title,
  };
}
