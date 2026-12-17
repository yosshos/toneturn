// Owner 2026-12-18: several exercises started too slow (thumb under at 48 BPM). The first timed tempo of a fresh item reads
// the tempo arc's comfortable floor by note density (tempoArc.ts arcComfortStart) — one function; the pass rules and the
// targets are untouched (startBpm only decides where the learner begins).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { familyById, specDrills } from '../src/engine/drills/plan';
import { targetBpmOf } from '../src/engine/drills/targetTempo';
import { startBpm } from '../src/engine/drills/achievement';
import { arcComfortStart } from '../src/engine/drills/tempoArc';
import { newItem } from '../src/engine/drills/ladder';

const drillOf = (fam: string, level: string, kind: string) => {
  const l = familyById(fam as never)!.levels.find((x) => x.id === level)!;
  const i = l.specs.findIndex((s) => s.kind === kind);
  return { l, d: specDrills(l, i, 'fifths-up')[0] };
};

describe('the comfortable first tempo', () => {
  it('thumb under (quarters, level 3): the start is no longer the too-slow 48, and stays at or under 0.8 x the target', () => {
    const { l, d } = drillOf('k-first', 'k-first-3', 'thumb-under');
    const tgt = targetBpmOf(l, d);
    expect(d.startBpm).toBe(48);
    const s = startBpm({}, d, tgt);
    expect(s).toBeGreaterThan(48);
    expect(s).toBeLessThanOrEqual(Math.round(0.8 * tgt));
  });

  it('density, not ♩: a half-note chord item at ♩40 is raised; a 16th-note item at ♩40 is left alone', () => {
    const slow = drillOf('k-sharm', 'k-sharm-32', 'sf-minor');
    expect(slow.d.startBpm).toBe(40);
    expect(startBpm({}, slow.d, targetBpmOf(slow.l, slow.d))).toBeGreaterThan(55);
    const dense = drillOf('fingers', 'fingers-8', 'thumb-under');
    const sixteenths = specDrills(dense.l, 0, 'fifths-up').find((x) => x.startBpm === 40) ?? dense.d;
    expect(startBpm({}, sixteenths, targetBpmOf(dense.l, sixteenths))).toBe(Math.max(30, Math.round(sixteenths.startBpm)));
  });

  it('never raises past the cap, never lowers, never reads the targets; a goal lowered by misses and a reached tempo stay', () => {
    const { l, d } = drillOf('k-first', 'k-first-3', 'thumb-under');
    const tgt = targetBpmOf(l, d);
    expect(arcComfortStart(d, tgt)).toBeLessThanOrEqual(Math.round(0.8 * tgt));
    expect(targetBpmOf(l, d)).toBe(tgt);
    const missed = { ...newItem(d), goalBpm: 40, takes: 3 };
    expect(startBpm({ [d.itemId]: missed }, d, tgt)).toBe(40);
    const climbed = { ...newItem(d), goalBpm: 60, takes: 5 };
    expect(startBpm({ [d.itemId]: climbed }, d, tgt)).toBe(60);
    const fresh = { ...newItem(d), takes: 1 };
    expect(startBpm({ [d.itemId]: fresh }, d, tgt)).toBe(startBpm({}, d, tgt));
  });
});
