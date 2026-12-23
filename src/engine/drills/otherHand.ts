// The other hand of a one-hand step (owner 2026-12-19, SPEC-LH-FOUNDATIONS Q6 for every module): wherever a step asks ONE hand,
// the other hand's notes are known — drawn greyed on their own staff (visual only: never sounded in a take, owner 2026-12-20), and left out of the
// asked hand's grade (a note played in them is no extra). One rule for every module (the shared take renderer and
// scorer read it; no family has its own):
//  * a part item (DrillSpec.part 'L' | 'R', part.ts) and a piece's hand-separate passage (piece/toDrill.ts) carry the other hand
//    as `Drill.along`;
//  * any other one-hand keyboard item (a scale, an arpeggio, Hanon, a five-finger figure: DrillSpec.hands 'R' | 'L') derives it
//    from its hands-together source item (the same spec with hands 'RL', the one generator) — only when that source's notes
//    for the asked hand are exactly the item's own, so the grey hand is the one the item is the part of.
// Pure; the derived source is kept per item (a few at a time).

import { generate } from './generate';
import { isDrumDrill, isGuitarDrill } from './events';
import { OPP, type Hand } from './bothHandsCore';
import type { Drill } from './types';

/** One note of the other hand (Drill.along). */
export type AlongNote = NonNullable<Drill['along']>[number];

/** Can the item's other hand be derived from its hands-together source? (written keyboard items; not ear, free, sung, neck or drum items) */
function derivable(d: Drill): boolean {
  const s = d.spec;
  if (s.family === 'custom' || s.part || s.rung) return false;
  if (isGuitarDrill(d) || isDrumDrill(d) || d.sung || d.listen || d.phrase || d.freeAbove !== undefined) return false;
  const g = d.goal;
  if (g.improv || g.free || g.freeComp || g.vl || g.prog) return false;
  return d.notes.length > 0 && d.notes.every((n) => n.hand === s.hands);
}

/** The hand a step asks alone (null: both hands, or no other hand to show). */
export function oneHandOf(d: Drill): Hand | null {
  const s = d.spec;
  if (s.part === 'L' || s.part === 'R') return s.part;
  if (s.hands !== 'R' && s.hands !== 'L') return null;
  if (d.along?.length) return s.hands;
  return derivable(d) ? s.hands : null;
}

const SRC = new Map<string, Drill | null>();
/** The hands-together source of a one-hand item (kept per item). */
function sourceOf(d: Drill): Drill | null {
  let src = SRC.get(d.itemId);
  if (src === undefined) {
    try {
      src = generate({ ...d.spec, part: undefined, hands: 'RL' });
    } catch {
      src = null;
    }
    SRC.set(d.itemId, src);
    if (SRC.size > 48) SRC.delete(SRC.keys().next().value as string);
  }
  return src;
}

const at = (n: { beat: number; pitch: number }): string => `${n.beat}:${n.pitch}`;

/** The other hand's notes of a one-hand step: `Drill.along` as the item carries it, else derived from its hands-together source. */
export function alongOf(d: Drill): readonly AlongNote[] {
  if (d.along) return d.along;
  const hand = oneHandOf(d);
  if (!hand) return [];
  const src = sourceOf(d);
  if (!src) return [];
  const mine = src.notes.filter((n) => n.hand === hand);
  if (mine.length !== d.notes.length) return [];
  const own = new Set(mine.map(at));
  if (!d.notes.every((n) => own.has(at(n)))) return [];
  return src.notes.filter((n) => n.hand !== hand).map((n) => ({ beat: n.beat, pitch: n.pitch, dur: n.dur, ...(n.spell ? { spell: n.spell } : {}) }));
}

/** The hand drawn grey for a one-hand step (the other hand of the asked one), null when there is no other hand to show.
 *  The one rule the take screen and the piece coach both read (never a hand test of their own). */
export function alongHandOf(d: Drill): Hand | null {
  const asked = oneHandOf(d);
  return asked && alongOf(d).length > 0 ? OPP[asked] : null;
}

const WITH = new WeakMap<Drill, Drill>();
/** The item with its other hand attached as `along` (the scorer drops what is played in it; the staff draws it grey; it is never sounded). The item itself when it has none. */
export function withOtherHand(d: Drill): Drill {
  if (d.along) return d;
  let w = WITH.get(d);
  if (w === undefined) {
    const a = alongOf(d);
    w = a.length ? { ...d, along: a.map((x) => ({ ...x })) } : d;
    WITH.set(d, w);
  }
  return w;
}
