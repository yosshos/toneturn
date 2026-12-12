// The sub-area gate seen from a rung (SPEC-PRACTICE-BY-SUBAREA v2 §3.3, chunk B3), for the canon wiring tests: a step
// opens when its level ≤ the gate + 1 (the stretch), the next level with content past an empty one; the spine, the
// later rungs (mode views) and a jazz rung outside a jazz focus open at the gate itself. With no gates given (the tests'
// openKeyRungs calls) every sub-area's gate is the tier, so a rung of home level L is present from `gateFloor` (L − 1,
// or lower only across levels its sub-area has no content in) and absent the tier below it.
import { expect } from 'vitest';
import { contentLevelsOf, GATE_STRETCH, subWindow } from '../../src/engine/practice/subGate';
import { STEP_SUB, type PianoSubId } from '../../src/engine/subAreas';

type RungLike = { id: string; block?: string; mode?: string; jazz?: boolean };

/** The lowest tier (no gates: every sub-area at the tier) at which a rung of home level `home` is open. */
export function gateFloor(r: RungLike, home: number): number {
  const sub = STEP_SUB[r.id] as PianoSubId | undefined;
  if (!sub || r.block === 'R' || r.block === 'S' || r.mode || r.jazz) return home;
  for (let t = 0; t <= home; t++) {
    const w = subWindow(sub, t);
    if (w && w.hi >= home) return t;
  }
  return home;
}

/** The floor is the stretch, or lower only across empty levels of the sub-area (red team #15). */
export function floorIsStretch(r: RungLike, home: number): boolean {
  const lo = gateFloor(r, home);
  if (lo >= home - GATE_STRETCH) return true;
  const sub = STEP_SUB[r.id] as PianoSubId;
  const levels = contentLevelsOf(sub);
  for (let l = lo + GATE_STRETCH; l < home; l++) if (levels.includes(l)) return false;
  return true;
}

type At<G extends string> = (root: number, g: G, t: number, rid: string) => { rung: RungLike }[];

/**
 * "Present from its home tier, absent below" under the sub-area gate: present at the home tier and from the gate's reach
 * (`gateFloor`), absent the tier below the reach; the reach is the stretch (one level) or lower only across empty levels.
 */
export function expectGateFloor<G extends string>(at: At<G>, g: G, home: number, rid: string): void {
  const here = at(0, g, home, rid);
  expect(here.length, `${rid} ${g} T${home}`).toBe(1);
  const lo = gateFloor(here[0].rung, home);
  expect(floorIsStretch(here[0].rung, home), `${rid} ${g}: opens at T${lo}, more than the stretch below T${home}`).toBe(true);
  expect(at(0, g, lo, rid).length, `${rid} ${g} T${lo} (the gate's reach)`).toBe(1);
  if (lo > 0) expect(at(0, g, lo - 1, rid).length, `${rid} ${g} below T${lo}`).toBe(0);
}
