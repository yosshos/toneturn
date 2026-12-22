// The excerpt selection step wired into the reading items (docs/SPEC-SIGHT-READING-LADDER.md §1.3; owner 2026-12-12: no new
// written passages — excerpts of the public-domain library and of existing exercises, transposed to the item's key, never
// the learner's own pieces or a source already seen; the generator fills the gaps). Pure.
//
// The item stays what it is (measured like scales, measure/freshItemPass.ts): its id, spec (with the take's salt), start
// tempo and target never change — only the passage it shows. A salted graded reading take (`k-read`, a `kr-*` level)
// takes an excerpt (reading/ladder.ts `pickLadderExcerpt`) at its level, cut to the ladder stage nearest the length the
// item's own passage has (so the screen keeps its size), else keeps its own generated passage (the gap filler).

import type { Drill } from '../drills/types';
import { itemTargetBpm, seedItemTarget } from '../drills/plan';
import { pickLadderExcerpt, readingLevelOfKind, stageBars, type LadderIn, type Stage } from './ladder';

export { readingLevelOfKind };

/** The ladder stage whose length is the largest that fits in the item's own passage (a shorter passage: stage a). */
export function stageOfLength(level: number, bars: number): Stage {
  for (const s of ['c', 'b'] as const) if (bars >= stageBars(level, s)) return s;
  return 'a';
}

export type PassageSources = Pick<LadderIn, 'library' | 'exercises' | 'own' | 'seen'>;

/** The take's passage: an excerpt when one is left (its `source` id, to note as seen), else the item as generated. */
export function readingItemPassage(d: Drill, o: PassageSources): { source: string | null; drill: Drill } {
  const salt = d?.spec?.salt;
  if (!d || String(d.spec.family) !== 'k-read' || !salt) return { source: null, drill: d };
  const level = readingLevelOfKind(String(d.spec.kind));
  if (level === null) return { source: null, drill: d };
  const meter = d.meter || 4;
  const stage = stageOfLength(level, Math.round(d.beats / meter));
  // a one-hand item reads its hand's part of the excerpt (the item's hands are its identity): only sources with that part
  const hand = d.spec.hands === 'R' || d.spec.hands === 'L' ? d.spec.hands : null;
  const exercises = hand && o.exercises ? o.exercises.filter((x) => x.notes.some((n) => n.hand === hand)) : o.exercises;
  // the ladder's key is the key signature's major tonic: a minor item asks for its relative major, and for minor passages
  const minor = !!d.spec.minor;
  const key = (((d.spec.key + (minor ? 3 : 0)) % 12) + 12) % 12;
  const ex = pickLadderExcerpt({ level, stage, key, minor, salt, ...o, ...(exercises ? { exercises } : {}) });
  if (!ex) return { source: null, drill: d };
  const notes = hand ? ex.drill.notes.filter((n) => n.hand === hand) : ex.drill.notes;
  if (!notes.length) return { source: null, drill: d };
  // the passage from the excerpt; the item's identity, tempo ladder and target from the item
  const out: Drill = { ...ex.drill, notes, keySig: d.keySig /* the item's own spelling: G♭, not F♯ */, itemId: d.itemId, spec: d.spec, startBpm: d.startBpm, goal: { ...d.goal, marks: false, pedal: undefined } };
  if (d.title) out.title = d.title;
  seedItemTarget(out, itemTargetBpm(d));
  return { source: ex.source, drill: out };
}
