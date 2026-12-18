// SPEC-LEVEL-TEST §6.1 gaps (2026-12-02): every k-switch level is placed by the piano test, and a step places its own
// level exactly (the run's clean steps → per-level placed records `ax:all:placedlv:*`), so the jazz-waltz step (k-comp-8)
// records the waltz as played clean without recording free comping (k-comp-7; it is placed hollow, below the waltz). Since SPEC-LEVEL-TEST-ADAPTIVE v0.4 the steps are the tested
// units' steps and the run is a UnitsRun (src/engine/levelTest/write.ts).
import { describe, expect, it } from 'vitest';
import { familyById } from '../src/engine/drills/plan';
import { techDifficulty, testedLevelIds, withLadderFacts } from '../src/engine/ladderFacts';
import { ownPlacedLevels } from '../src/engine/testPlacement';
import { unitStarts } from '../src/engine/testUnits';
import { contentTier } from '../src/engine/contentTier';

import type { UnitsRun } from '../src/engine/levelTest/write';
import { emptyProgress } from '../src/storage/progress';
import { daysOf } from '../src/storage/testRows';
import { levelTestRows, type LevelTestResult } from '../src/ui/levelTestWrite';
import { levelTestUnits, unitOfStep } from './levelTest/reach';

/** The family start a placement of `family`'s units at `level` implies (§6.1 unitStarts). */
const startAt = (family: string, level: number) => unitStarts('keys', { units: [{ level, families: [family], how: 'own' }] })[family as never] as number | undefined;

/** A finished test run in which the waltz unit was probed at the waltz step (clean or not). */
function waltzRun(clean: boolean): UnitsRun {
  const at = unitOfStep('piano', 'k-comp-8')!;
  return {
    kind: 'units',
    areas: [{ area: at.unit.area, t: at.level, steps: 1 }],
    units: [{ key: at.unit.key, sub: at.unit.sub, area: at.unit.area, level: clean ? at.level : null, how: 'own', probed: ['k-comp-8'], families: clean ? [...new Set(at.unit.steps.filter((s) => s.level <= at.level).map((s) => s.family))].sort() : [] }],
    clean: clean ? ['k-comp-8'] : [],
  };
}

describe('k-switch levels 1–7 are placed by the piano test', () => {
  it('every k-switch level is placed by some piano setup (a unit placement\'s family start, or the step\'s own record)', () => {
    const fam = familyById('k-switch')!;
    const placed = new Set<string>();
    for (const tracks of [['classical'], ['jazz'], ['classical', 'jazz']] as const)
      for (const u of levelTestUnits('piano', { tracks }))
        for (const s of u.steps) {
          if (s.family !== 'k-switch') continue;
          // a clean probe on the step writes its own level
          placed.add(s.id);
          for (const id of testedLevelIds(fam.levels, startAt('k-switch', s.level), techDifficulty)) placed.add(id);
        }
    expect(fam.levels.map((l) => l.id).filter((id) => !placed.has(id))).toEqual([]);
  });
});

describe('per-level placed records (the jazz waltz, k-comp-8)', () => {
  const fam = familyById('k-comp')!;
  it('the waltz is a step of a tested piano unit', () => {
    expect(unitOfStep('piano', 'k-comp-8')).not.toBeNull();
  });
  it('a placement below free comping\'s level places the patterns, never the waltz nor free comping', () => {
    const byStart = testedLevelIds(fam.levels, startAt('k-comp', contentTier('k-comp-7')! - 1), techDifficulty);
    expect(byStart.has('k-comp-6')).toBe(true);
    expect(byStart.has('k-comp-8')).toBe(false);
    expect(byStart.has('k-comp-7')).toBe(false);
  });
  it('a clean waltz step writes its own level; a missed one writes none', () => {
    expect(ownPlacedLevels([waltzRun(true)])).toEqual(['tech:k-comp-8']);
    expect(ownPlacedLevels([waltzRun(false)])).toEqual([]);
  });
  it('the write keeps the record and its mark day; the path places the waltz clean and free comping (a lower Level) hollow', () => {
    const r: LevelTestResult = { course: 'keys', starts: { 'k-comp': 7 }, runs: [waltzRun(true)], setup: { byMic: false }, lowerAreas: [], takes: 1, clean: 1 };
    const out = levelTestRows(emptyProgress(), r, {}, new Date('2026-12-02T10:00:00Z'), '2026-12-02');
    const lv = new Set(Object.keys(daysOf(out.axisRows, 'placedlv')));
    expect(lv.has('tech:k-comp-8')).toBe(true);
    expect(daysOf(out.axisRows, 'marks')['tech:k-comp-8']).toBe(20261202);
    const f = withLadderFacts({}, { families: ['k-comp'], items: {}, order: 'fifths-up' as never, start: out.starts, vocalPassed: [], at: '2026-12-02T10:00:00Z', placedLevels: lv });
    expect(f.placedBy?.['tech:k-comp-8']).toBe(true);
    // owner 2026-12-18: a step below a placed step is never New: free comping (a lower Level than the waltz) is placed hollow,
    // but never as a played-clean record (placedlv): it stays "Not yet checked" until a take confirms it
    expect(lv.has('tech:k-comp-7')).toBe(false);
    expect(f.placedBy?.['tech:k-comp-7']).toBe(true);
    expect(f.placedBy?.['tech:k-comp-6']).toBe(true);
  });
});
