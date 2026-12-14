// Owner 2026-12-13 (memory improv-constraint-variety; AUDIT-IMPROV-FINAL §7 item 6): improvisation uses the general tempo
// engine with no target-tempo ceiling (ladder.ts applyTake noCeiling); every other item stops at its target as before.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { applyTake, newItem, noCeiling } from '../src/engine/drills/ladder';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { stageKeyLevel } from '../src/engine/drills/keyIndex';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { STAGES } from '../src/engine/improv/stageLadder';

const P = families('piano');
const order = 'fifths-up' as const;
const T0 = Date.parse('2026-12-01T09:00:00');
const idx = (code: string) => STAGES.findIndex((s) => s.code === code);
const clean = (d: Drill, bpm: number): TakeMetrics => ({ verdict: 'clean', bpm, nps: 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 0.3 * thresholds(bandOfBpm(d, bpm)).sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 }) as unknown as TakeMetrics;
/** Six clean takes at the goal, the goal starting at the item's target: the goal after them. */
function climb(d: Drill): { goal: number; target: number } {
  const tg = itemTargetBpm(d);
  let s: ItemState = { ...newItem(d), goalBpm: tg, targetBpm: tg, cleanBpm: tg };
  for (let k = 0; k < 6; k++) s = applyTake(s, clean(d, s.goalBpm), s.goalBpm, new Date(T0 + k * 60_000).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: tg }).state;
  return { goal: s.goalBpm, target: tg };
}

describe('tempo: improvisation has no target ceiling; other items stop at their target', () => {
  it('a clean run at an improvisation stage target keeps raising the goal', () => {
    for (const code of ['2a', '4c', '7a']) {
      const d = specDrills(stageKeyLevel(P, idx(code), 0, false)!, 0, order)[0];
      expect(noCeiling(d.itemId)).toBe(true);
      const r = climb(d);
      expect(r.goal, code).toBeGreaterThan(r.target);
    }
  });
  it('a scale item stays at its level tempo (the ceiling is untouched outside improvisation)', () => {
    const d = specDrills(P.find((f) => f.id === 'scales')!.levels[3], 0, order)[0];
    expect(noCeiling(d.itemId)).toBe(false);
    const r = climb(d);
    expect(r.goal).toBe(r.target);
  });
});
