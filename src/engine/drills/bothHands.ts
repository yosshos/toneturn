// Both hands on a one-hand step (owner 2026-12-18). A step asks one hand (DrillSpec.part 'R' | 'L'; the other hand's notes
// ride as Drill.along and are not graded). A learner whose keyboard hears BOTH hands — who played the other hand too — is
// graded on both: the asked hand through the part item as ever, the other hand through its own part item, and the two
// together through the source (hands together) item, all with the one scorer (analyzeTake). Both clean: one short line, and
// the other-hand and hands-together items of the step are passed by the same take (the pass writers are the take's own,
// applyDrillTake; `handCovers` already reads a hands-together pass as covering each hand). Otherwise the line names the
// hand that missed and sends back to the asked hand alone. Pure; MIDI takes only (a microphone cannot tell the hands apart).

import { analyzeTake, alongOff } from './analyze';
import { generate } from './generate';
import { bothFrom, bothHandsLine, OPP, type BothHandsResult, type Hand } from './bothHandsCore';
import { oneHandOf, withOtherHand } from './otherHand';
import type { Drill, DrillCalibration, PlayedNote, TakeMetrics } from './types';

export { bothHandsLine };
/** The drills' take: the shared result plus this take's id (`takeSiblings(id)`: the sibling items, graded, for the pass writers). The metrics stay light (they are stored and compared). */
export interface BothHands extends BothHandsResult {
  id: string;
}

export interface Sibling {
  drill: Drill;
  m: TakeMetrics;
  hand: Hand | 'RL';
}
const SIBS = new Map<string, Sibling[]>();
let seq = 0;
/** The sibling items of a both-hands take, graded (kept for the last few takes only). */
export const takeSiblings = (id: string): readonly Sibling[] => (PASSES.get(id) === false ? [] : (SIBS.get(id) ?? []));
/** The other hand's graded part item of a both-hands take: what the grey staff marks (owner 2026-12-19: the same marks as the asked hand). */
export const takeOtherHand = (id: string): Sibling | null => SIBS.get(id)?.find((s) => s.hand !== 'RL') ?? null;
/** A take's siblings are passes to write only for a part item (its sibling items are the step's own); a plain one-hand item (a scale in one hand) is graded on both, its siblings are no catalogue items. */
const PASSES = new Map<string, boolean>();

/** The hand a one-hand step asks: a part ('L' / 'R'), or a plain one-hand keyboard item (otherHand.ts). The LH-plus-top-voice part ('L+top', SPEC-LH-FOUNDATIONS) and a piece's chunk (the piece coach's own judge: waitBoth) are none: null. */
const oneHand = (drill: Drill): Hand | null => (drill.spec.family === 'custom' ? null : oneHandOf(drill));

/** The other hand's part item of a part drill (null when the drill is no part item). */
export function otherPartOf(drill: Drill): Drill | null {
  const part = oneHand(drill);
  return part ? generate({ ...drill.spec, part: OPP[part], hands: OPP[part] }) : null;
}
/** The hands-together source item of a part drill. */
export function togetherOf(drill: Drill): Drill | null {
  return oneHand(drill) ? generate({ ...drill.spec, part: undefined, hands: 'RL' }) : null;
}

const missCount = (m: TakeMetrics): number => {
  const bad = (m.perNote ?? []).filter((n) => !n.ok).length + (m.extras?.length ?? 0);
  return Math.max(bad, m.verdict === 'clean' ? 0 : 1);
};

/** Was the other hand played too? Played notes the part filter dropped as the other hand's: at least half of its written notes (and two). */
export function otherHandHeard(drill0: Drill, bpm: number, played: readonly PlayedNote[]): boolean {
  const drill = withOtherHand(drill0);
  const along = drill.along?.length ?? 0;
  if (!oneHand(drill) || !along) return false;
  const kept = new Set(alongOff(drill, bpm, [...played]));
  const dropped = played.filter((p) => !kept.has(p)).length;
  return dropped >= Math.max(2, Math.ceil(along / 2));
}

/**
 * Grade a part-item take as both hands when the keyboard heard both; null otherwise (not a part item, a microphone take,
 * the other hand not played).
 */
export function bothHandsOf(drill0: Drill, bpm: number, played: PlayedNote[], cal: DrillCalibration | undefined, opts: Parameters<typeof analyzeTake>[4], asked: TakeMetrics): BothHands | null {
  const drill = withOtherHand(drill0);
  const part = oneHand(drill);
  if (!part || opts?.mic || !otherHandHeard(drill, bpm, played)) return null;
  const other = otherPartOf(drill);
  const together = togetherOf(drill);
  if (!other || !together) return null;
  const mOther = analyzeTake(other, bpm, played, cal, opts);
  const mTogether = analyzeTake(together, bpm, played, cal, opts);
  const base = bothFrom({ asked: part, askedClean: asked.verdict === 'clean', askedMisses: missCount(asked), otherClean: mOther.verdict === 'clean', otherMisses: missCount(mOther), togetherClean: mTogether.verdict === 'clean' });
  const id = `bh${++seq}`;
  PASSES.set(id, !!drill.spec.part);
  SIBS.set(id, [
    { drill: other, m: mOther, hand: OPP[part] },
    { drill: together, m: mTogether, hand: 'RL' },
  ]);
  if (SIBS.size > 8) {
    const old = SIBS.keys().next().value as string;
    SIBS.delete(old);
    PASSES.delete(old);
  }
  return { ...base, id };
}
