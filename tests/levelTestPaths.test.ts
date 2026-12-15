// Every verdict path through every section of every level test (SPEC-LEVEL-TEST): each step is offered on at least one
// path, and the placement can end on every tier the section covers. 0.146.0 put T7/T8 steps at the end of bass hands
// (11 steps, 4 takes) where no path reached them.
import { describe, expect, it } from 'vitest';
import { advance, recordTake, startState, strandsFor, type Strand, type StrandState, type Verdict } from '../src/engine/drills/levelTest';
import { techDifficulty } from '../src/engine/ladderFacts';
import { tierOfRating } from '../src/engine/drills/tiers';
import { STYLE_IDS } from '../src/engine/styles';
import { DEFAULT_RANGE } from '../src/engine/vocal';
import { voiceStrands } from '../src/engine/voiceLevelTest';

const VERDICTS: Verdict[] = ['clean', 'almost', 'not'];

/** Every path's offered steps and final placement (the hardest clean step, or an "almost" edge above it; −1: none). */
function paths(n: number): { offered: Set<number>; ends: Set<number> } {
  const offered = new Set<number>();
  const ends = new Set<number>();
  const walk = (s: StrandState) => {
    if (s.at < 0) {
      ends.add(s.edge !== null && s.edge > s.lo ? s.edge : s.lo);
      return;
    }
    offered.add(s.at);
    for (const v of VERDICTS) walk(advance(recordTake(s, v), n));
  };
  walk(startState(n));
  return { offered, ends };
}

const COURSE = { piano: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' } as const;
const CASES: [string, keyof typeof COURSE, Strand[]][] = (['piano', 'guitar', 'bass', 'drums'] as const).flatMap((inst) => [
  [inst, inst, strandsFor(inst, ['classical', 'jazz'])] as [string, keyof typeof COURSE, Strand[]],
  ...(inst === 'piano' ? [['piano mic', inst, strandsFor(inst, ['classical', 'jazz'], { mic: true })] as [string, keyof typeof COURSE, Strand[]]] : []),
  ...(inst === 'bass' ? [['bass upright', inst, strandsFor(inst, ['classical', 'jazz'], { upright: true })] as [string, keyof typeof COURSE, Strand[]]] : []),
  ...STYLE_IDS.map((st) => [`${inst} ${st}`, inst, strandsFor(inst, ['classical', 'jazz'], { style: st }).filter((x) => x.id === 'style')] as [string, keyof typeof COURSE, Strand[]]),
]);

describe('every step of every section is reachable, and every tier it covers can be the result', () => {
  for (const [name, inst, strands] of CASES)
    for (const st of strands)
      it(`${name} / ${st.id} (${st.rungs.length} steps)`, () => {
        const { offered, ends } = paths(st.rungs.length);
        const never = st.rungs.filter((_, i) => !offered.has(i)).map((r) => r.level);
        expect(never, 'never offered').toEqual([]);
        const tier = (i: number) => {
          const d = techDifficulty(st.rungs[i].level);
          return d === undefined ? null : tierOfRating(d, COURSE[inst]);
        };
        const want = new Set(st.rungs.map((_, i) => tier(i)).filter((t) => t !== null));
        const got = new Set([...ends].filter((i) => i >= 0).map(tier));
        expect([...want].filter((t) => !got.has(t)), 'tiers no result lands on').toEqual([]);
      });
  it('voice: every step offered and every step a possible result', () => {
    for (const st of voiceStrands(DEFAULT_RANGE)) {
      const { offered, ends } = paths(st.rungs.length);
      st.rungs.forEach((_, i) => {
        expect(offered.has(i), `${st.family} step ${i}`).toBe(true);
        expect(ends.has(i), `${st.family} result ${i}`).toBe(true);
      });
    }
  });
});
