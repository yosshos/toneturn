// SPEC-LH-FOUNDATIONS v0.2 §12.2–§12.3: the right-hand ladder over an LH pattern. One writer for every rung (R1–R3), one
// spec field (`rung`), applied once in generate() after the source item's whole pipeline, beside the part filter: keep
// the source's LH notes, write the RH from the source's chord timeline (`Drill.chords`), hands together. The id gains
// `:r<n>` (itemIdOf), so a rung item never shares a pass with its source. Chord tones and guide tones only: rules over the
// chart, no composed melody (memory no-claude-composed-music).
//   R1  one chord tone a chord, held: the 3rd or the 7th (a triad: the 3rd or the 5th), each the nearest to the last.
//       Option 0 whole (a note a chord), option 1 struck again on 1 and 3.
//   R2  the guide-tone dyad (3 and 7; a triad 3 and 5) in the RH register. Option 0 halves, 1 quarters, 2 the Charleston.
//   R3  a short line. Option 0 the guide-tone line (3rd ↔ 7th in halves), option 1 the chord-tone arpeggio 1-3-5-7 up in
//       quarters. (Chord melody's R3 is the head's top line over the LH: the part filter's 'L+top', part.ts.)

import type { Drill, DrillSpec, ExpNote } from './types';
import type { HarmonySpan } from './chordSymbols';
import { itemIdOf } from './generate';

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
type T2 = { en: string; he: string };

export const RUNG_T: Record<1 | 2 | 3, T2> = {
  1: { en: 'RH: one guide tone a chord', he: 'יד ימין: צליל מנחה אחד לכל אקורד' },
  2: { en: 'RH: guide tones in rhythm', he: 'יד ימין: צלילים מנחים בקצב' },
  3: { en: 'RH: a short line', he: 'יד ימין: קו קצר' },
};

/** The chord's guide tones as intervals, only from its own tones: 3rd and 7th (a triad or a 6th chord: 3rd and 5th, so a
 *  rung never sounds the added 6th, which Harmony teaches later). */
function guides(iv: number[]): [number, number] {
  const third = [4, 3, 5, 2].find((x) => iv.includes(x)) ?? iv[1] ?? 0;
  const sev = [10, 11].find((x) => iv.includes(x)) ?? [7, 6, 8].find((x) => iv.includes(x)) ?? iv[iv.length - 1];
  return [third, sev];
}
/** The chord tones up from the root, only its own tones (1-3-5-7; a triad 1-3-5-8). */
function tones(iv: number[]): number[] {
  const [third, sev] = guides(iv);
  const fifth = [7, 6, 8].find((x) => iv.includes(x));
  const up = [...new Set([0, third, ...(fifth !== undefined ? [fifth] : []), sev])].sort((a, b) => a - b);
  for (let i = 0; up.length < 4; i++) up.push(up[i] + 12);
  return up.slice(0, 4);
}
/**
 * The one RH voice-leading step (D9): the pitch in [lo, hi] of one of `pcs` nearest `p` (the lower on a tie), never
 * `avoid` while another fits. The rungs, accomp-18's stride melody (genStrideMelody) and the form lines (genFormLine)
 * all choose their notes with it.
 */
export function nearestIn(pcs: number[], p: number, lo: number, hi: number, avoid?: number): number {
  let best = NaN;
  for (let q = lo; q <= hi; q++) {
    if (!pcs.includes(mod12(q))) continue;
    if (Number.isNaN(best)) best = q;
    const better = (q !== avoid && best === avoid) || ((q !== avoid || best === avoid) && Math.abs(q - p) < Math.abs(best - p));
    if (better) best = q;
  }
  return best;
}
const nearest = (pc: number, near: number, lo: number, hi: number): number => nearestIn([mod12(pc)], near, lo, hi);

export function rungOf(src: Drill, spec: DrillSpec): Drill {
  const rung = spec.rung!;
  const harm = (src.chords ?? []).filter((c) => c.beat < src.beats - 1e-6);
  if (!harm.length) throw new Error(`rung ${rung}: ${src.itemId} has no chord timeline (Drill.chords)`);
  const op = spec.rungOp ?? 0;
  const lh = src.notes.filter((n) => n.hand === 'L');
  const lhTop = lh.length ? Math.max(...lh.map((n) => n.pitch)) : 55;
  const lo = Math.max(60, lhTop + 1);
  const hi = lo + 16;
  const end = src.beats;
  const meter = src.meter || 4;
  const spanEnd = (c: HarmonySpan) => Math.min(end, c.beat + c.beats);
  const at = (b: number) => harm.find((c) => b >= c.beat - 1e-6 && b < spanEnd(c) - 1e-6);
  const rh: ExpNote[] = [];
  let cid = Math.max(0, ...src.notes.map((n) => n.chordId ?? 0)) + 1000;
  const sets: NonNullable<Drill['goal']['chordSets']> = [];
  let last = lo + 7;
  const one = (beat: number, dur: number, c: HarmonySpan, which?: 0 | 1) => {
    const g = guides(c.iv).map((x) => mod12(c.root + x));
    const cands = (which === undefined ? g : [g[which]]).map((pc) => nearest(pc, last, lo, hi));
    const p = cands.sort((a, b) => Math.abs(a - last) - Math.abs(b - last))[0];
    last = p;
    rh.push({ pitch: p, beat, dur, hand: 'R' });
  };
  const dyad = (beat: number, dur: number, c: HarmonySpan) => {
    const g = guides(c.iv).map((x) => mod12(c.root + x));
    const a = nearest(g[0], last, lo, hi);
    const b = nearest(g[1], a, lo, hi);
    const ps = a === b ? [a] : [Math.min(a, b), Math.max(a, b)];
    last = ps[0];
    const id = ps.length > 1 ? ++cid : undefined;
    for (const p of ps) rh.push({ pitch: p, beat, dur, hand: 'R', ...(id !== undefined ? { chordId: id } : {}) });
    if (id !== undefined) sets.push({ chordId: id, required: ps.map(mod12).sort((x, y) => x - y), allowed: ps.map(mod12).sort((x, y) => x - y) });
  };
  /** Onsets inside a span on a grid (`step` beats), each lasting to the next onset or the span's end. */
  const grid = (c: HarmonySpan, step: number): [number, number][] => {
    const out: [number, number][] = [];
    const e = spanEnd(c);
    for (let b = Math.ceil((c.beat - 1e-6) / step) * step; b < e - 1e-6; b += step) out.push([b, Math.min(step, e - b)]);
    if (!out.length || out[0][0] > c.beat + 1e-6) out.unshift([c.beat, Math.min(step, e - c.beat)]);
    return out;
  };
  if (rung === 1) {
    for (const c of harm) {
      if (op === 1) for (const [b, d] of grid(c, 2)) one(b, d, c);
      else one(c.beat, spanEnd(c) - c.beat, c);
    }
  } else if (rung === 2) {
    if (op === 2) {
      // the Charleston: on 1 (a dotted quarter) and the "and" of 2, every bar, the chord sounding at each hit
      for (let bar = 0; bar * meter < end - 1e-6; bar++)
        for (const [h, d] of [[0, 1.5], [1.5, 0.5]] as const) {
          const b = bar * meter + h;
          const c = at(b);
          if (c && b < end - 1e-6) dyad(b, Math.min(d, end - b), c);
        }
    } else for (const c of harm) for (const [b, d] of grid(c, op === 1 ? 1 : 2)) dyad(b, d, c);
  } else {
    for (const c of harm) {
      if (op === 1) {
        const ts = tones(c.iv);
        // the root in the octave above the LH, so the arpeggio stays inside [lo, lo + 23]
        let base = nearest(c.root, last, lo, lo + 11);
        grid(c, 1).forEach(([b, d], i) => {
          if (i % 4 === 0 && i) base = nearest(c.root, last - 7, lo, lo + 11);
          const p = base + ts[i % 4];
          last = p;
          rh.push({ pitch: p, beat: b, dur: d, hand: 'R' });
        });
      } else grid(c, 2).forEach(([b, d], i) => one(b, d, c, (i % 2) as 0 | 1));
    }
  }
  // the source's LH as it is (its chord groups and sets), the RH written here
  const lhIds = new Set(lh.map((n) => n.chordId).filter((x): x is number => x !== undefined));
  const lhSets = (src.goal.chordSets ?? []).filter((c) => lhIds.has(c.chordId)).map((c) => {
    const held = [...new Set(lh.filter((n) => n.chordId === c.chordId).map((n) => mod12(n.pitch)))].sort((a, b) => a - b);
    return { ...c, required: held, allowed: held };
  });
  const goal = { ...src.goal, hands: true };
  for (const k of ['improv', 'phrase', 'playRest', 'rbr', 'ct', 'chordTonesOnBeats', 'free', 'freeComp', 'vl', 'pairVoicing'] as const) delete goal[k];
  const allSets = [...lhSets, ...sets];
  if (allSets.length) goal.chordSets = allSets;
  else delete goal.chordSets;
  const out: Drill = {
    ...src,
    spec: { ...src.spec, hands: 'RL', rung, ...(spec.rungOp ? { rungOp: spec.rungOp } : {}) },
    itemId: itemIdOf({ ...spec, hands: 'RL' }),
    title: { en: `${src.title.en} · ${RUNG_T[rung].en}`, he: `${src.title.he} · ${RUNG_T[rung].he}` },
    notes: [...lh.map((n) => ({ ...n })), ...rh].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch),
    goal,
  };
  delete out.along;
  delete out.freeAbove;
  return out;
}
