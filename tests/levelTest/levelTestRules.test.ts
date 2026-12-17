// SPEC-LEVEL-TEST-ADAPTIVE rules closed 2026-12-18: §5.4 order (areas with no placed level first; flagged re-test areas
// first), §3.5 the least practised step of the level (never the most drilled one), owner decision 2 (XP per take, the
// line is their sum; the bonus only on a whole-course test, once per 30 days).
import { describe, expect, it } from 'vitest';
import { openLevelTest, recordTake, nextProbe, takeXp } from '../../src/engine/levelTest/run';
import { pickStep } from '../../src/engine/levelTest/probe';
import { fakeUnit } from './fakeCatalogue';
import { ctxOf } from './simHarness';
import { emptyProgress, testBonusDue, testXpRow } from '../../src/storage/progress';

const units = [fakeUnit('scales', 'technique', 0), fakeUnit('chords', 'harmony', 1), fakeUnit('reading', 'readingx', 2)];

describe('§5.4 order inside the cap', () => {
  it('a first test keeps the registry (hierarchical) order', () => {
    const st = openLevelTest({ kind: 'course' }, ctxOf(units), { seed: 's', catalogue: '1' });
    expect(st.queue).toEqual(['scales', 'chords', 'reading']);
  });
  it('areas with no placed level come before placed ones', () => {
    const ctx = ctxOf(units, [], { knownArea: (a) => (a === 'technique' ? 3 : null) });
    expect(openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: '1' }).queue).toEqual(['chords', 'reading', 'scales']);
  });
  it('a re-test: the flagged areas first', () => {
    const ctx = ctxOf(units, [], { knownArea: () => 2, retest: (a) => a === 'harmony' });
    expect(openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: '1' }).queue[0]).toBe('chords');
  });
});

describe('§3.5 the probe is the least practised step of its level', () => {
  const steps = [0, 1, 2].map((i) => ({ id: `s${i}`, level: 3, family: 'f', load: i }));
  it('with no record: the band middle', () => {
    expect(pickStep(steps, { takes: {} })!.id).toBe('s1');
  });
  it('the most drilled step is never picked while a less practised one is there', () => {
    const takes: Record<string, number> = { s0: 2, s1: 40, s2: 0 };
    expect(pickStep(steps, { takes: {}, stepTakesOf: (id) => takes[id] })!.id).toBe('s2');
  });
  it('the engine asks it: the first probe of a unit goes by stepTakesOf', () => {
    const base = fakeUnit('scales', 'technique', 0, { families: ['f'] });
    const u = fakeUnit('scales', 'technique', 0, { families: ['f'], extra: base.levels.map((L) => ({ id: `f-x-${L}`, level: L, family: 'f', load: 1 })) });
    const first = (use: Parameters<typeof ctxOf>[2]) => {
      const ctx = ctxOf([u], [], use);
      const s = nextProbe(openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: '1' }), ctx);
      return s.kind === 'probe' ? s.probe.step : null;
    };
    const p0 = first({})!;
    expect(p0).toBeTruthy();
    const p1 = first({ use: { takes: {}, stepTakesOf: (id) => (id === p0 ? 50 : 0) } });
    expect(p1).not.toBe(p0);
  });
});

describe('owner decision 2: XP', () => {
  it('a test take earns the practice take XP (4 / 2 / 1) and the state sums it', () => {
    expect([takeXp('clean'), takeXp('near'), takeXp('almost'), takeXp('miss')]).toEqual([4, 4, 2, 1]);
    const ctx = ctxOf(units);
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: '1' });
    st = nextProbe(st, ctx).state;
    st = recordTake(st, ctx, 'clean');
    st = nextProbe(st, ctx).state;
    st = recordTake(st, ctx, 'almost');
    expect(st.xp).toBe(6);
  });
  it('the bonus once per 30 days per course', () => {
    const p = emptyProgress();
    expect(testBonusDue(p, 'keys', '2026-12-18T10:00:00Z')).toBe(true);
    const paid = { ...p, lastTestXpAt: { keys: '2026-12-01T10:00:00Z' } };
    expect(testBonusDue(paid, 'keys', '2026-12-18T10:00:00Z')).toBe(false);
    expect(testBonusDue(paid, 'keys', '2027-01-02T10:00:00Z')).toBe(true);
    expect(testXpRow).toBeTypeOf('function');
  });
});
