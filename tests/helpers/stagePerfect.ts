// A take that keeps an improvisation stage's rules, built by hand (never by the app): quarter-note chord tones with the 3rd
// on each new chord, and — on a "Today's lick" stage — the named lick written as the brief draws it, on a bar the brief names.
import type { Drill, DrillSpec, PlayedNote } from '../../src/engine/drills/types';
import { defaultLhComp, PIANO_LH } from '../../src/engine/improv/lhRung';
import { STAGES, stagePlayLevel } from '../../src/engine/improv/stageLadder';
import { todayLickView } from '../../src/engine/improv/todayLick';

/** A stage as Solo piano's comping row plays it (owner 2026-12-22: only there has a stage a left hand): the first comping
 *  step written under the line, as every stage take had it before that decision. */
export const soloSpec = (s: DrillSpec): DrillSpec => ({ ...s, lhComp: defaultLhComp(stagePlayLevel(STAGES[(s.option ?? 0) % STAGES.length]), PIANO_LH) });

export interface LineNote {
  beat: number;
  dur: number;
  pitch: number;
}
const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** Quarter notes on chord tones above the split: the 3rd as each chord starts, then the 5th, the root and the 3rd. */
export function chordToneLine(d: Drill): LineNote[] {
  const low = Math.max(d.freeAbove ?? d.goal.stage?.split ?? 60, 60);
  const out: LineNote[] = [];
  for (let b = 0; b < d.beats - 1e-6; b++) {
    const sp = d.goal.improv!.spans.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6);
    if (!sp) continue;
    const [root, third, fifth] = sp.iv;
    const iv = [third, fifth, root, third][Math.round(b - sp.at) % 4];
    out.push({ beat: b, dur: 0.9, pitch: low + mod12(sp.root + iv - low) });
  }
  return out;
}

/** The line with the named lick put on the first bar the brief names (`lick: false` leaves it out). */
export function perfectLine(d: Drill, o: { lick?: boolean } = {}): LineNote[] {
  const line = chordToneLine(d);
  const v = o.lick === false ? null : todayLickView(d);
  if (!v) return line;
  const at = (v.bars[0] - 1) * (d.meter || 4);
  // (a long last note is let go after a beat: the line goes on, two notes in every bar)
  const notes = v.drill.notes.map((n, i, all) => ({ beat: at + n.beat, dur: (i === all.length - 1 ? Math.min(1, n.dur) : n.dur) * 0.9, pitch: n.pitch }));
  const end = Math.max(...notes.map((n) => n.beat + n.dur));
  return [...line.filter((n) => n.beat < at - 1e-6 || n.beat >= end - 0.2), ...notes].sort((a, b) => a.beat - b.beat);
}

/** The line as the keyboard sends it at `bpm`: a swing item's off-beat eighths at two thirds of the beat. */
export function played(d: Drill, line: readonly LineNote[], bpm = d.startBpm): PlayedNote[] {
  const ms = (beat: number) => {
    const f = beat - Math.floor(beat + 1e-9);
    const b = d.spec.swing && Math.abs(f - 0.5) < 1e-6 ? Math.floor(beat) + 2 / 3 : beat;
    return (b * 60000) / bpm;
  };
  return line.map((n) => ({ pitch: n.pitch, on: ms(n.beat), off: ms(n.beat) + (n.dur * 60000) / bpm - 5, vel: 72 }));
}
