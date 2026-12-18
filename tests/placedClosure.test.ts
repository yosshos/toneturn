// Owner 2026-12-18 (Drills, Scales, after a level test): step 3 (minor scales, Level 1) showed "New" between Placed and
// Not-yet-checked steps. Cause: a test places by the start's number and by path difficulty (testedLevelIds), and the
// minor scales' difficulty score is above the placed ones, so the step was left out although harder-rated steps and
// steps of a higher Level were placed. The rule: no step of a lower Level than a placed step of its family is New.
// The sweep runs over every family of every instrument (piano, guitar, bass, drums) and every start. (The voice ladders
// place by a start in their own order and by exact records, tested in voice2Starts: unchanged.)
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { contentTier } from '../src/engine/contentTier';
import { techDifficulty, testedLevelIds, withLadderFacts } from '../src/engine/ladderFacts';
import { closeBelowPlaced } from '../src/engine/placedClosure';
import { subOf } from '../src/engine/subAreas';
import type { PathFacts } from '../src/engine/path';
import { closeTechIds } from '../src/ui/levelTestWrite';

const INSTS = ['piano', 'guitar', 'bass', 'drums'] as const;
const maxTier = (ids: Iterable<string>): number => Math.max(-Infinity, ...[...ids].map((id) => contentTier(id) ?? -Infinity));
/** The steps below the highest placed one's Level in their own ladder (the family's sub-area: the improv stages hold lines
 *  and vocabulary, two ladders; a lines stage proves no vocabulary stage, improvStages B9 / B12) that are not in the set:
 *  what the learner would see as "New". */
const holes = (levelIds: readonly string[], placed: ReadonlySet<string>): string[] => {
  const ladder = (id: string) => subOf(id) ?? '';
  const top = (l: string) => maxTier([...placed].filter((id) => levelIds.includes(id) && ladder(id) === l));
  return levelIds.filter((id) => !placed.has(id) && (contentTier(id) ?? Infinity) < top(ladder(id)));
};

describe('closeBelowPlaced', () => {
  it('places every item of a lower rank than the highest placed one; equal and higher ranks stay as they are', () => {
    const rank = (x: string) => ({ a: 0, b: 1, c: 2, d: 2, e: 3, z: null })[x] ?? null;
    const out = closeBelowPlaced(['a', 'b', 'c', 'd', 'e', 'z'], new Set(['d']), rank);
    expect([...out].sort()).toEqual(['a', 'b', 'd']);
    expect([...closeBelowPlaced(['a', 'b'], new Set(), rank)]).toEqual([]);
    expect([...closeBelowPlaced(['a', 'b'], new Set(['x']), rank)]).toEqual(['x']);
  });
  it('closes within a ladder only: a placed step of one ladder places no step of another', () => {
    const rank = (x: string) => Number(x.slice(1));
    const ladder = (x: string) => x[0];
    const out = closeBelowPlaced(['l1', 'l2', 'l5', 'v1', 'v2', 'v3'], new Set(['l5', 'v2']), rank, ladder);
    expect([...out].sort()).toEqual(['l1', 'l2', 'l5', 'v1', 'v2']);
  });
});

describe('after a placement no step below a placed step is New', () => {
  it('the cause: placing by number and difficulty alone leaves holes (some family, some start)', () => {
    let found = 0;
    for (const inst of INSTS)
      for (const f of families(inst))
        for (let start = 2; start <= f.levels.length + 1; start++) {
          const raw = testedLevelIds(f.levels, start, techDifficulty, { closed: false });
          if (holes(f.levels.map((l) => l.id), raw).length) found++;
        }
    expect(found).toBeGreaterThan(0);
  });

  for (const inst of INSTS)
    it(`${inst}: every family, every start (testedLevelIds)`, () => {
      const bad: string[] = [];
      for (const f of families(inst))
        for (let start = 1; start <= f.levels.length + 1; start++) {
          const ids = f.levels.map((l) => l.id);
          const h = holes(ids, testedLevelIds(f.levels, start, techDifficulty));
          if (h.length) bad.push(`${f.id} start ${start}: ${h.join(',')}`);
        }
      expect(bad).toEqual([]);
    });

  for (const inst of INSTS)
    it(`${inst}: a level the test played clean places every step of a lower Level in its family (ladder facts)`, () => {
      const bad: string[] = [];
      for (const f of families(inst))
        for (const lv of f.levels) {
          const facts = withLadderFacts({} as PathFacts, { families: [f.id], items: {}, order: 'fifths-up', start: {}, vocalPassed: [], at: '2026-12-18', placedLevels: new Set([`tech:${lv.id}`]) });
          const placed = new Set(Object.keys(facts.placedBy ?? {}).map((x) => x.slice(5)));
          const h = holes(f.levels.map((l) => l.id), placed);
          if (h.length) bad.push(`${f.id} / ${lv.id}: ${h.join(',')}`);
        }
      expect(bad).toEqual([]);
    });

  it('the marks a test writes (closeTechIds) carry the same closure, other ids untouched', () => {
    const f = families('piano').find((x) => x.id === 'scales')!;
    const top = f.levels.reduce((a, l) => ((contentTier(l.id) ?? 0) > (contentTier(a.id) ?? 0) ? l : a));
    const out = new Set(closeTechIds([`tech:${top.id}`, 'vocal:3']));
    expect(out.has('vocal:3')).toBe(true);
    expect(holes(f.levels.map((l) => l.id), new Set([...out].filter((x) => x.startsWith('tech:')).map((x) => x.slice(5))))).toEqual([]);
    expect(out.size).toBeGreaterThan(2);
  });
});
