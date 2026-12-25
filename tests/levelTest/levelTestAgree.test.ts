// Owner 2026-12-20 (area-level-min-rule; docs/SPEC-LEVEL-TEST-ADAPTIVE.md §4.1, §4.6): the level test never infers a
// sub-area from its siblings alone, starts at a known level only while it is fresh, and the area is its weakest unit.
import { describe, expect, it } from 'vitest';
import { areaOutcomes } from '../../src/engine/levelTest/result';
import { KNOWN_FRESH_DAYS, knownFresh, nextProbe, openLevelTest, recordTake, resultsOf, type TestState } from '../../src/engine/levelTest/run';
import type { Outcome } from '../../src/engine/levelTest/types';
import { fakeCatalogue } from './fakeCatalogue';
import { ctxOf } from './simHarness';

function drive(st0: TestState, ctx: ReturnType<typeof ctxOf>, answer: (unit: string, level: number) => Outcome, max = 500) {
  let st = st0;
  const probes: { unit: string; level: number }[] = [];
  for (let k = 0; k < max; k++) {
    const nx = nextProbe(st, ctx);
    st = nx.state;
    if (nx.kind !== 'probe') break;
    probes.push({ unit: nx.probe.unit, level: nx.probe.level });
    st = recordTake(st, ctx, answer(nx.probe.unit, nx.probe.level), { notesClean: true, notes: 16, sev: { timing: 0.8 } });
  }
  return { st, probes };
}
const clean4 = (_u: string, L: number): Outcome => (L <= 4 ? 'clean' : 'miss');

describe('sibling agreement needs the unit\'s own practice evidence (§4.6)', () => {
  const { units, edges } = fakeCatalogue();
  const scope = { kind: 'area', areas: ['tech'] } as const;
  it('with practice at that level: the sibling is placed by agreement and not probed', () => {
    const ctx = ctxOf(units, edges, { practice: () => 9 });
    const { st, probes } = drive(openLevelTest(scope, ctx, { seed: 's', catalogue: 'c' }), ctx, clean4);
    expect(resultsOf(st).fingers.how).toBe('agreed');
    expect(probes.some((p) => p.unit === 'fingers')).toBe(false);
  });
  it('with none: the sibling is probed, never inferred', () => {
    const ctx = ctxOf(units, edges);
    const { st, probes } = drive(openLevelTest(scope, ctx, { seed: 's', catalogue: 'c' }), ctx, clean4);
    expect(resultsOf(st).fingers.how).not.toBe('agreed');
    expect(probes.some((p) => p.unit === 'fingers')).toBe(true);
    for (const r of Object.values(resultsOf(st))) expect(r.how).not.toBe('agreed');
  });
  it('with practice BELOW the agreed level: probed too (the evidence does not match)', () => {
    const ctx = ctxOf(units, edges, { practice: (k) => (k === 'fingers' ? 1 : 9) });
    const { st, probes } = drive(openLevelTest(scope, ctx, { seed: 's', catalogue: 'c' }), ctx, clean4);
    expect(resultsOf(st).fingers.how).not.toBe('agreed');
    expect(probes.some((p) => p.unit === 'fingers')).toBe(true);
  });
  it('a probed sibling starts at its siblings\' level (the seed), not at the bottom', () => {
    const ctx = ctxOf(units, edges);
    const { probes } = drive(openLevelTest(scope, ctx, { seed: 's', catalogue: 'c' }), ctx, clean4);
    const first = probes.find((p) => p.unit === 'fingers')!;
    expect(first.level).toBeGreaterThanOrEqual(3);
  });
});

describe('the start: a fresh known level starts at it, a stale one a step below (§4.1)', () => {
  const { units, edges } = fakeCatalogue();
  const firstLevel = (fresh: boolean, known: number): number => {
    const ctx = ctxOf(units, edges, { known: (k) => (k === 'scales' ? known : null), fresh: () => fresh });
    const nx = nextProbe(openLevelTest({ kind: 'units', units: ['scales'] }, ctx, { seed: 's', catalogue: 'c' }), ctx);
    if (nx.kind !== 'probe') throw new Error('no probe');
    return nx.probe.level;
  };
  it('KNOWN_FRESH_DAYS is 28 and knownFresh counts the days since the last practice', () => {
    expect(KNOWN_FRESH_DAYS).toBe(28);
    const now = Date.UTC(2026, 11, 20);
    expect(knownFresh(now - 27 * 86_400_000, now)).toBe(true);
    expect(knownFresh(now - 29 * 86_400_000, now)).toBe(false);
    expect(knownFresh(null, now)).toBe(false);
  });
  it('fresh: the first probe is at the known level; stale (or no freshness read): one below', () => {
    const fresh = firstLevel(true, 5);
    const stale = firstLevel(false, 5);
    expect(fresh).toBeGreaterThan(stale);
    expect(fresh).toBe(5);
  });
});

describe('the area is its weakest placed unit (areaOutcomes)', () => {
  const { units } = fakeCatalogue();
  const tech = units.filter((u) => u.area === 'tech');
  it('the minimum over the placed units, not the median', () => {
    const lv = [6, 6, 2];
    const results = Object.fromEntries(tech.slice(0, 3).map((u, i) => [u.key, { level: lv[i], how: 'own' as const }]));
    const out = areaOutcomes(units, results, ['']).find((a) => a.area === 'tech')!;
    expect(out.level['']).toBeLessThanOrEqual(2);
  });
  it('a unit not placed (agreed, not reached) is outside it', () => {
    const results = {
      [tech[0].key]: { level: 6, how: 'own' as const },
      [tech[1].key]: { level: 1, how: 'agreed' as const },
      [tech[2].key]: { level: null, how: 'notReached' as const },
    };
    const out = areaOutcomes(units, results, ['']).find((a) => a.area === 'tech')!;
    expect(out.level['']).toBeGreaterThanOrEqual(5);
  });
  // owner 2026-12-25: a unit that failed at its own first level was outside too; it caps the area one below the level the area asks it from
  it('a unit just starting caps it one level below its own first level, and the level without it is kept beside', () => {
    const results = { [tech[0].key]: { level: 6, how: 'own' as const }, [tech[2].key]: { level: null, how: 'just' as const } };
    const out = areaOutcomes(units, results, ['']).find((a) => a.area === 'tech')!;
    expect(out.level['']).toBe(Math.max(0, Math.max(tech[2].levels[0], tech[2].first ?? tech[2].levels[0]) - 1));
    expect(out.open?.['']).toBeGreaterThanOrEqual(5);
  });
});
