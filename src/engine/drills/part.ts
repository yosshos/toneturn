// The part filter (docs/SPEC-LH-FOUNDATIONS.md §3, D4): one hand's part of an existing two-hand item, the one mechanism
// every LH-alone step of a two-hand texture uses (no "LH version" generator per module). Applied once, in generate(),
// after the source item's whole pipeline (voice leading, dedupe): keep that hand's notes; keep each chord set's pitch
// classes the kept notes hold (the part's written notes are the demand); the other hand's notes ride as `along` (not graded, a played-along note leaves the take:
// analyze.ts alongOff, the hands-separate mechanism of the piece coach). The id differs from the source by its hands and
// `:p<hand>` (generate.ts itemIdOf), so a part item never shares a pass with its source.

import type { Drill, DrillGoal, DrillSpec, ExpNote } from './types';
import { itemIdOf } from './generate';

const pc = (n: number): number => ((n % 12) + 12) % 12;

/** Goal fields that grade the two hands together (a voicing, a comping plan, an improvised RH): off in a part item. */
const BOTH_HANDS_GOALS: (keyof DrillGoal)[] = ['vl', 'pairVoicing', 'freeComp', 'improv', 'phrase', 'playRest', 'rbr', 'ct', 'chordTonesOnBeats', 'free', 'prog', 'handArt'];

const HAND_T = { L: { en: 'LH alone', he: 'יד שמאל לבד' }, R: { en: 'RH alone', he: 'יד ימין לבד' } } as const;

export function partOf(src: Drill, spec: DrillSpec): Drill {
  const part = spec.part!;
  const kept = src.notes.filter((n) => n.hand === part);
  const other = src.notes.filter((n) => n.hand !== part);
  // a chord group keeps its id only where two or more of its notes stay in the part
  const size = new Map<number, number>();
  for (const n of kept) if (n.chordId !== undefined) size.set(n.chordId, (size.get(n.chordId) ?? 0) + 1);
  const notes: ExpNote[] = kept.map((n) => {
    if (n.chordId === undefined || (size.get(n.chordId) ?? 0) >= 2) return { ...n };
    const { chordId: _c, ...rest } = n;
    void _c;
    return rest;
  });
  const goal: DrillGoal = { ...src.goal, hands: false };
  for (const k of BOTH_HANDS_GOALS) delete goal[k];
  if (src.goal.chordSets) {
    const sets = src.goal.chordSets
      .filter((c) => (size.get(c.chordId) ?? 0) >= 2)
      .map((c) => {
        // SPEC-LH-FOUNDATIONS §6.1: a part item is `written`: the part's own notes are the demand (a source set may name
        // only the guide tones, or tones the other hand held)
        const held = [...new Set(kept.filter((n) => n.chordId === c.chordId).map((n) => pc(n.pitch)))].sort((a, b) => a - b);
        return { ...c, required: held, allowed: held };
      });
    if (sets.length) goal.chordSets = sets;
    else delete goal.chordSets;
  }
  const outSpec: DrillSpec = { ...src.spec, hands: part, part };
  const end = notes.length ? Math.max(...notes.map((n) => n.beat + n.dur)) : src.beats;
  return {
    ...src,
    spec: outSpec,
    itemId: itemIdOf({ ...spec, hands: part, part }),
    title: { en: `${src.title.en} · ${HAND_T[part].en}`, he: `${src.title.he} · ${HAND_T[part].he}` },
    notes,
    beats: Math.max(src.beats, end),
    goal,
    along: other.map((n) => ({ beat: n.beat, pitch: n.pitch })),
  };
}
