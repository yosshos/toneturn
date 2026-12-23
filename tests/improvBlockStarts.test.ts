// Owner 2026-12-23 (a played run: the workout's 3-minute improvisation block opened "The improvisation ladder" stage list and no
// take started for over two minutes). A workout block on a course whose improvisation lives in Drills (the piano) is a coach
// run like the drills blocks: the stage family's coach, at the level the offer gate allows, as long as the block, with the
// first take ready — never the family's page.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { coachStart, coachTake } from '../src/engine/drills/coach';
import { familyById } from '../src/engine/drills/plan';
import { improvBlockTarget, type BlockTarget } from '../src/engine/workout2';
import type { FamilyId } from '../src/engine/drills/types';

const order = 'fifths-up' as const;

describe("a workout's improvisation block on the piano opens its coach run (owner 2026-12-23)", () => {
  it('the improvisation block is the stage family run through the offer gate; the other modes are not', () => {
    const t = improvBlockTarget({ kind: 'improv', mode: 'improv' } satisfies BlockTarget);
    expect(t).toEqual({ kind: 'family', family: 'k-istage', axis: 'improv', gate: true });
    expect(improvBlockTarget({ kind: 'improv' })).toEqual(t);
    expect(improvBlockTarget({ kind: 'improv', mode: 'repertoire' })).toBeNull();
    expect(improvBlockTarget({ kind: 'improv', mode: 'grooves' })).toBeNull();
  });

  it('the run opens ready: the coach has a first take on the stage family, at the lowest level for a new learner, for the block\'s minutes', () => {
    const fam = familyById('k-istage' as FamilyId)!;
    const c = coachStart(fam, {}, order, Date.UTC(2026, 11, 23, 9, 0, 0), { noProbe: true, block: true, gate: 'piano', minutes: 3 });
    expect(c.minutes).toBe(3);
    const t = coachTake(fam, c, {}, order, () => true);
    expect(t.drill.spec.family).toBe('k-istage');
    const lowest = Math.min(...fam.levels.map((l) => l.level));
    expect(t.level.level, `level ${t.level.id}`).toBeLessThanOrEqual(lowest + 1);
  });
});

describe('the screen routes it (App.tsx openBlock → runTargetBlock → Drills block coach)', () => {
  const read = (p: string) => readFileSync(new URL(`../src/ui/${p}`, import.meta.url), 'utf8');
  it('openBlock starts the block\'s coach run before it ever opens the family page; the gate reaches the coach', () => {
    const app = read('App.tsx');
    const i = app.indexOf('const openBlock = ');
    const branch = app.slice(i, app.indexOf("return go(mode === 'repertoire'", i));
    expect(branch.indexOf('runTargetBlock({ ...b, target: improvBlockTarget(b.target)! })')).toBeGreaterThan(0);
    expect(branch).not.toMatch(/&& improvInDrills\(s\.activeCourse\)\) return openImprovDrills\(\);/);
    expect(app).toMatch(/coachable\(f, ds\.keyOrder\) \|\| tg\.gate/);
    expect(read('Drills.tsx')).toMatch(/view\.block \? !!view\.block\.gate : !view\.ladder && !view\.today\) && ds\.instrument !== 'drums' \? \{ gate:/);
  });
});
