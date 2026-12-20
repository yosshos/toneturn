// A weak spot revisited ("We'll come back to it") and missed: the key's next visit in the rotation, the same session, is
// never above the missed take (the no-stall rule I4). The revisit take is no 'main' take, so the spiral's slot of that spot
// never saw the miss and its return opened above it (♩41 missed, the key's next visit ♩42; a key-axis exercise ♩43 → ♩46).
// The sweep's own seeds do not reach this path; these three runs (struggling learner, sessions replayed) do.
import { describe, expect, it } from 'vitest';
import { check, runCoach } from './noStall/drills';
import { spiralMissed, spiralStart, returnBpm, slotReturnBpm } from '../src/engine/drills/spiral';

describe('a missed revisit caps the next visit of that spot (I4)', () => {
  const cases: { mod: 'topic' | 'workout'; seed: number; o: { sessions: number; fam?: string } }[] = [
    { mod: 'topic', seed: 20332494, o: { sessions: 4, fam: 'arpeggios' } }, // C arpeggio ♩41 missed on the revisit, back at ♩42
    { mod: 'topic', seed: 20261223, o: { sessions: 4, fam: 'arpeggios' } }, // the minor arpeggio ♩38, back at ♩42
    { mod: 'workout', seed: 20261223, o: { sessions: 4 } }, // the key axis: an exercise ♩43, back at ♩46
  ];
  for (const { mod, seed, o } of cases)
    it(`${mod} ${o.fam ?? ''} seed ${seed}`, () => {
      const r = runCoach(mod, 'struggling', seed, o);
      expect(check(r.rows, mod, 'struggling').filter((v) => v.inv === 'I4')).toEqual([]);
    });

  it('spiralMissed: the slot leaves no higher than the drop, marked missed; the return is under it', () => {
    const s0 = spiralStart('topic', ['0', '7'], () => true, 2);
    const s = spiralMissed(s0, '0', 41, 1);
    const x = s.slots.find((y) => y.id === '0')!;
    expect(x.at).toBe(41);
    expect(x.missed).toBe(true);
    expect(slotReturnBpm(x)).toBeLessThan(41);
    // a slot that already left lower stays there
    const low = spiralMissed(spiralMissed(s0, '0', 36, 1), '0', 41, 1);
    expect(low.slots.find((y) => y.id === '0')!.at).toBe(36);
    expect(returnBpm(41)).toBeLessThan(41);
    // an unknown slot is a no-op
    expect(spiralMissed(s0, '99', 40, 1).slots).toEqual(s0.slots);
  });
});
