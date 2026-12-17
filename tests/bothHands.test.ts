// Both hands on a one-hand step (owner 2026-12-18, engine/drills/bothHands.ts): a part item (DrillSpec.part) played with
// both hands on a keyboard that hears both is graded on both — the asked hand as ever, the other hand through its own part
// item, the two together through the source item. Both clean: one line, the step's other items passed by the same take.
// Otherwise the line names the hand that missed and sends back to the asked hand alone.
import { describe, expect, it } from 'vitest';
import { families } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { bothHandsLine, bothHandsOf, otherHandHeard, otherPartOf, takeSiblings, togetherOf } from '../src/engine/drills/bothHands';
import { missWhy } from '../src/engine/diagnose/missWhy';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 } as never;
const spec = ((): DrillSpec => {
  for (const f of families('piano'))
    for (const l of f.levels)
      for (const sp of l.specs) {
        const s = { ...sp, key: 0 } as DrillSpec;
        if (!s.part) continue;
        try {
          const src = generate({ ...s, part: undefined, hands: 'RL' });
          if (src.notes.some((n) => n.hand === 'R') && src.notes.some((n) => n.hand === 'L') && src.notes.length >= 6) return s;
        } catch {
          /* next */
        }
      }
  throw new Error('no part spec');
})();
const part = generate(spec);
const BPM = 60;

/** A take that plays every note of `d` on time (those of `skip` left out, those of `wrong` a semitone off). */
const play = (d: Drill, o: { skip?: (n: Drill['notes'][number], i: number) => boolean; wrong?: (n: Drill['notes'][number], i: number) => boolean } = {}): PlayedNote[] =>
  d.notes.flatMap((n, i) => (o.skip?.(n, i) ? [] : [{ pitch: o.wrong?.(n, i) ? n.pitch + 1 : n.pitch, on: expTimeMs(d, n.beat, BPM), off: expTimeMs(d, n.beat + Math.min(n.dur, 0.5), BPM), vel: 80 }]));

const together = togetherOf(part)!;
const other = otherPartOf(part)!;
const asked = spec.part!;

describe('bothHands', () => {
  it('the part item, its other hand and its source are three items of one source', () => {
    expect(part.spec.part).toBe(asked);
    expect(other.spec.part).toBe(asked === 'R' ? 'L' : 'R');
    expect(together.spec.part).toBeUndefined();
    expect(new Set([part.itemId, other.itemId, together.itemId]).size).toBe(3);
  });

  it('a take of the asked hand only is graded as before (no both-hands result)', () => {
    const played = play(part);
    expect(otherHandHeard(part, BPM, played)).toBe(false);
    expect(bothHandsOf(part, BPM, played, CAL, {}, analyzeTake(part, BPM, played, CAL))).toBeNull();
  });

  it('both hands played, both clean: one short line, and the other items are graded for the same take', () => {
    const played = play(together);
    expect(otherHandHeard(part, BPM, played)).toBe(true);
    const m = analyzeTake(part, BPM, played, CAL);
    const b = bothHandsOf(part, BPM, played, CAL, {}, m)!;
    expect(b).not.toBeNull();
    expect(b.clean).toBe(true);
    expect(b.line.en).toBe('Both hands clean — moving on.');
    expect(b.line.he).toBe('שתי הידיים נקיות — ממשיכים.');
    const sib = takeSiblings(b.id);
    expect(sib.map((s) => s.drill.itemId).sort()).toEqual([other.itemId, together.itemId].sort());
    expect(sib.every((s) => s.m.verdict === 'clean')).toBe(true);
  });

  it('the other hand missed: the line names it and sends back to the asked hand alone', () => {
    const otherHand = asked === 'R' ? 'L' : 'R';
    const played = play(together, { wrong: (n, i) => n.hand === otherHand && i % 2 === 0 });
    const m = analyzeTake(part, BPM, played, CAL);
    const b = bothHandsOf(part, BPM, played, CAL, {}, m)!;
    expect(b.clean).toBe(false);
    expect(b.misses[otherHand]).toBeGreaterThan(0);
    const hand = otherHand === 'L' ? 'Left hand' : 'Right hand';
    const alone = asked === 'R' ? 'right hand alone' : 'left hand alone';
    expect(b.line.en).toMatch(new RegExp(`^${hand} had \\d+ (miss|misses) — now ${alone}$`));
    // the one diagnosis (missWhy) says the same, with what was measured and its target
    const why = missWhy({ ...m, verdict: 'not', both: b });
    expect(why.src).toBe('hands');
    expect(why.en).toBe(b.line.en);
    expect(why.aim).not.toBeNull();
  });

  it('the line: counts never show a zero, Hebrew names the hand, the reverse case', () => {
    expect(bothHandsLine({ asked: 'R', clean: false, misses: { R: 0, L: 2 } }, 'en')).toBe('Left hand had 2 misses — now right hand alone');
    expect(bothHandsLine({ asked: 'L', clean: false, misses: { R: 1, L: 0 } }, 'en')).toBe('Right hand had 1 miss — now left hand alone');
    expect(bothHandsLine({ asked: 'R', clean: false, misses: { R: 3, L: 2 } }, 'en')).toBe('Right hand 3 misses, left hand 2 misses — now right hand alone');
    expect(bothHandsLine({ asked: 'R', clean: false, misses: { R: 0, L: 2 } }, 'he')).toMatch(/יד שמאל.*2 פספוסים.*יד ימין לבד/);
    for (const m of [{ R: 0, L: 2 }, { R: 1, L: 1 }]) expect(bothHandsLine({ asked: 'R', clean: false, misses: m }, 'en')).not.toMatch(/\b0\b/);
  });
});
