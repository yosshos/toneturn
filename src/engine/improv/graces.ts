// Grace notes from playing (owner 2026-12-21, SPEC-IMPROV-FOLD §15.3): a very short note played right before a note a half
// or whole step away is an acciaccatura on that note — written small before it by the shared staff (PieceNote.graces), never
// a cluster chord, and judged as an ornament of its main note (never red on its own). Two in a row are a double grace. ONE
// detector for the transcript (display), the playing profile (a stat) and the ornament rule card. Pure, no imports.

/** A grace is shorter than this (ms) … */
export const GRACE_MS = 70;
/** … or shorter than a 32nd note (in beats) at the take's tempo. */
export const GRACE_BEATS = 0.125;
/** The main note starts at most this long after the grace's onset (ms; a crushed note may even sound with it). */
export const GRACE_GAP_MS = 110;
/** … and under this share of a beat (a 16th apart is a run, never a grace; a slow tempo keeps a grace close to its note). */
export const GRACE_GAP_BEATS = 0.2;

export interface GraceIn {
  beat: number;
  dur: number;
  midi: number;
  hand?: string;
}

const short = (n: GraceIn, beatMs: number) => n.dur * beatMs < GRACE_MS || n.dur < GRACE_BEATS;

/**
 * Per note: the index of the main note it ornaments, or -1. A grace is short (under 70 ms or a 32nd), of the same hand as its
 * main note, starts at most 110 ms (and a fifth of a beat) before it — or with it, a crushed note — and lies a half or whole
 * step from it; the main note itself is not short. A second short note right before a grace, within a major 3rd of the main
 * note, makes a double grace (at most two). `bpm`: the take's tempo.
 */
export function graceTargets(ns: readonly GraceIn[], bpm: number): number[] {
  const beatMs = 60000 / Math.max(1, bpm);
  const out = ns.map(() => -1);
  const order = ns.map((_, i) => i).sort((a, b) => ns[a].beat - ns[b].beat || ns[a].midi - ns[b].midi);
  const near = (a: GraceIn, b: GraceIn) => {
    const gap = b.beat - a.beat;
    return gap >= -0.03 && gap * beatMs <= GRACE_GAP_MS && gap <= GRACE_GAP_BEATS;
  };
  for (const j of order) {
    const m = ns[j];
    if (short(m, beatMs)) continue;
    // the grace: the nearest short note of the hand before (or with) the main note, a step away
    const cands = order.filter((i) => i !== j && out[i] < 0 && (ns[i].hand ?? '') === (m.hand ?? '') && short(ns[i], beatMs) && near(ns[i], m) && [1, 2].includes(Math.abs(ns[i].midi - m.midi)));
    if (!cands.length) continue;
    const g = cands.reduce((a, b) => (Math.abs(ns[b].beat - m.beat) < Math.abs(ns[a].beat - m.beat) ? b : a));
    // no other note of the hand starts between the grace and its note
    if (order.some((i) => i !== g && i !== j && (ns[i].hand ?? '') === (m.hand ?? '') && ns[i].beat > ns[g].beat + 0.01 && ns[i].beat < m.beat - 0.01)) continue;
    out[g] = j;
    // a double grace: one more short note just before the first, within a major 3rd of the main note
    const g0 = ns[g];
    const prev = order.filter((i) => i !== g && i !== j && out[i] < 0 && (ns[i].hand ?? '') === (m.hand ?? '') && short(ns[i], beatMs) && ns[i].beat < g0.beat - 0.005 && near(ns[i], g0) && Math.abs(ns[i].midi - m.midi) >= 1 && Math.abs(ns[i].midi - m.midi) <= 4 && ns[i].midi !== g0.midi);
    if (prev.length) out[prev[prev.length - 1]] = j;
  }
  return out;
}
