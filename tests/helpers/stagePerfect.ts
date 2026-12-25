// A take that keeps an improvisation stage's rules, built by hand (never by the app): quarter-note chord tones with the 3rd
// on each new chord, and — on a "Today's lick" stage — the named lick written as the brief draws it, on a bar the brief names.
import type { Drill, DrillSpec, PlayedNote } from '../../src/engine/drills/types';
import { defaultLhComp, PIANO_LH } from '../../src/engine/improv/lhRung';
import { STAGES, stagePlayLevel } from '../../src/engine/improv/stageLadder';
import { todayLickView } from '../../src/engine/improv/namedLick';

/** A stage as Solo piano's comping row plays it (owner 2026-12-22: only there has a stage a left hand): the first comping
 *  step written under the line, as every stage take had it before that decision. */
export const soloSpec = (s: DrillSpec): DrillSpec => ({ ...s, lhComp: defaultLhComp(stagePlayLevel(STAGES[(s.option ?? 0) % STAGES.length]), PIANO_LH) });

export interface LineNote {
  beat: number;
  dur: number;
  pitch: number;
}
const mod12 = (n: number) => ((n % 12) + 12) % 12;

/**
 * Quarter notes on chord tones above the split: the 3rd as each chord starts, then the 5th, the root and the 3rd.
 * `v` (default 0, the line above): another line of the same kind, for a player who takes the step again and again (the novelty check
 * compares a take with the last ten clean ones): the chord tones turn by `v`, and some bars move up an octave.
 */
export function chordToneLine(d: Drill, v = 0): LineNote[] {
  const low = Math.max(d.freeAbove ?? d.goal.stage?.split ?? 60, 60);
  const out: LineNote[] = [];
  for (let b = 0; b < d.beats - 1e-6; b++) {
    const sp = d.goal.improv!.spans.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6);
    if (!sp) continue;
    const [root, third, fifth] = sp.iv;
    // (the 3rd stays on a chord's first beat, as the cards of the steps ask; the beats after it turn)
    const k = Math.round(b - sp.at);
    const iv = [third, fifth, root, third][v && k > 0 ? ((k - 1 + v) % 3) + 1 : k % 4];
    const up = v && (v * 7 + Math.floor(b / (d.meter || 4))) % 3 === 0 ? 12 : 0;
    out.push({ beat: b, dur: 0.9, pitch: low + mod12(sp.root + iv - low) + up });
  }
  return out;
}

/** The line with the named lick put on the first bar the brief names (`lick: false` leaves it out). */
export function perfectLine(d: Drill, o: { lick?: boolean; v?: number } = {}): LineNote[] {
  const line = chordToneLine(d, o.v ?? 0);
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

/**
 * A singing line that keeps a stage with the line rule (most moves by step: stageMeasure M1): a chord tone (the target of a change where the stage has
 * one) on every beat, a scale tone a step from it on the off-beat. `v` turns where it wanders, so another take is another line. It is made
 * on the degrees of the key (in C, then moved to the take's tonic), so the same `v` in another key is the same line a transposition away.
 */
export function singingLine(d: Drill, v = 0): LineNote[] {
  const g = d.goal.stage!;
  const out: LineNote[] = [];
  const t = g.tonic ?? 0;
  const shift = ((t + 6) % 12) - 6;
  const rel = (pcs: number[]) => pcs.map((pc) => mod12(pc - t));
  let prev = [72, 67, 76, 64, 70][v % 5];
  const pick = (pcs: number[], near: number) => {
    let best = near;
    let dist = 99;
    for (let p = 62; p <= 84; p++) if (pcs.includes(mod12(p)) && Math.abs(p - near) < dist && p !== near) (best = p), (dist = Math.abs(p - near));
    return best;
  };
  for (const [a, z] of g.windows)
    for (let b = a; b < z - 1e-6; b++) {
      const sc = g.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6);
      if (!sc) continue;
      const on = rel(g.targets?.find((x) => Math.abs(x.at - b) < 1e-6)?.pcs ?? sc.cts);
      const p1 = pick(on, Math.max(62, Math.min(84, prev + ((Math.round(b) * 7 + v * 5) % 7) - 3)));
      const p2 = pick(rel(sc.pcs), p1);
      prev = p2;
      out.push({ beat: b, dur: 0.45, pitch: p1 + shift }, { beat: b + 0.5, dur: 0.3, pitch: p2 + shift });
    }
  return out;
}
