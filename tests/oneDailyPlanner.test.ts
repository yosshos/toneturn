// Owner rule "one shared engine per concern" (2026-12-20): Today has one daily planner, src/ui/dailyPlan.ts daPlan over
// src/engine/dailyAllocation.ts, for every course. This guard keeps a second planner from coming back:
//   - engine/workout.ts (planWorkout, the spec-S planner) is gone and nothing imports it;
//   - every course is a daily-plan course (DA_COURSES);
//   - the classic planner (workout2.suggestWorkout) is called from App.tsx only, and only on the three paths not moved
//     yet (Settings "Classic", a saved default, the error fallback): a ratchet that may only shrink to zero;
//   - no other source file defines a day-plan builder (a function named suggest*Workout / plan*Workout / plan*Day / *DailyPlan).
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DA_COURSES, daSupported } from '../src/engine/dailyAllocation';
import { COURSE_IDS } from '../src/engine/courses';

const SRC = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.(ts|tsx)$/.test(f) ? [join(d, f)] : []));
const all = files(SRC).map((p) => ({ p: p.replace(/\\/g, '/').replace(/^.*\/src\//, 'src/'), s: readFileSync(p, 'utf8') }));

describe('one daily planner', () => {
  it('the spec-S planner (engine/workout.ts planWorkout) is gone and nothing imports it', () => {
    expect(existsSync(join(SRC, 'engine/workout.ts'))).toBe(false);
    for (const f of all) {
      expect(f.s, f.p).not.toMatch(/from ['"][./]*(engine\/)?workout['"]/);
      expect(f.s, f.p).not.toMatch(/\bplanWorkout\b/);
    }
  });
  it('every course plans in the daily plan', () => {
    for (const c of COURSE_IDS) expect(daSupported(c), c).toBe(true);
    expect([...DA_COURSES].sort()).toEqual([...COURSE_IDS].sort());
  });
  it('the classic planner is called only from App.tsx, at most once (ratchet: Classic / saved default / error fallback)', () => {
    const calls = all.flatMap((f) => [...f.s.matchAll(/\bsuggestWorkout\(/g)].map(() => f.p)).filter((p) => p !== 'src/engine/workout2.ts');
    expect(calls).toEqual(['src/ui/App.tsx']);
  });
  it('no other day-plan builder is defined in the app', () => {
    const builder = /export function (suggest\w*Workout|plan\w*Workout|plan\w*Day|\w*DailyPlan)\s*\(/g;
    const found = all.flatMap((f) => [...f.s.matchAll(builder)].map((m) => `${f.p}:${m[1]}`));
    expect(found.sort()).toEqual(['src/engine/workout2.ts:suggestWorkout']);
  });
});
