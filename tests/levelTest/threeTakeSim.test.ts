// Owner 2026-12-25 (the three-take rule): one failed sub-area can take an area down, so a wrong "failed" is expensive. A failure that
// would lower its area is written only after three failed takes, at least two of them at the level it denies, on different exercises
// and keys; "Too hard" counts as a failed take but never as one of those two. The simulation runs the real piano test for players who
// have every sub-area up to their level and play a share of their takes clean, and counts the tests in which a sub-area they have came
// out failed and lowered its area. The target the owner approved: about one in a hundred, for under one extra take a test.
import { describe, expect, it, vi } from 'vitest';
import '../../src/engine/topics';
import { stepKeys, stepKeysAt, testEdges } from '../../src/engine/testUnits';
import { nextProbe, nextSitting, openLevelTest, recordTake, resultsOf, stopHere, type PassiveObs, type TestState } from '../../src/engine/levelTest/run';
import { areaOutcomes } from '../../src/engine/levelTest/result';
import type { Outcome, TestUnit } from '../../src/engine/levelTest/types';
import { levelTestUnitsOf } from '../../src/ui/levelTestUnits';
import { ctxOf as simCtx, makeLearner, outcomeOf, rng, trueLevel } from './simHarness';
import { fakeUnit } from './fakeCatalogue';
vi.setConfig({ testTimeout: 1_200_000 });

type Tracks = ('classical' | 'jazz')[];
const unitsOf = (tracks: Tracks) => levelTestUnitsOf({ ds: { instrument: 'piano', keyOrder: 'fifths-up' }, tracks, byMic: false, noJazz: !tracks.includes('jazz') } as never);
const ctxOf = (units: readonly TestUnit[], self: number | null) =>
  ({ units, edges: testEdges(units), known: () => null, knownArea: () => null, practice: () => null, selfLevel: self, cleanSteps: new Set(), use: { takes: {} }, keysOf: (id: string, at?: { level: number }) => (at ? stepKeysAt(id, at.level) : stepKeys(id)), secondsOf: () => 45 }) as never;

/** A player: the true level of each unit, and the outcome of a take at a level. */
interface Player {
  level: (u: TestUnit) => number;
  take: (u: TestUnit, L: number) => Outcome;
}
/** Every sub-area held up to `T`; a share `p` of the takes at or under it clean, the rest almost or missed; above it, rarely clean. */
const flat = (T: number, p: number, r: () => number, above = 0.05): Player => ({
  level: () => T,
  take: (_u, L) => (r() < (L <= T ? p : above) ? 'clean' : r() < 0.5 ? 'almost' : 'miss'),
});
/** The §8 learner of the test's own simulations (simHarness: a true level per unit around the area's, a logistic clean chance). */
const model = (units: readonly TestUnit[], base: number, r: () => number): Player => {
  const lr = makeLearner(units, base, r);
  return { level: (u) => trueLevel(u, lr.theta[u.key]), take: (u, L) => outcomeOf(lr.theta[u.key], L, r) };
};

function runTest(units: readonly TestUnit[], pl: Player, self: number | null, seed: string, lane: string) {
  const ctx = ctxOf(units, self);
  let st: TestState = openLevelTest({ kind: 'course' }, ctx, { seed, catalogue: 'sim' });
  let deny = 0;
  const um = new Map(units.map((u) => [u.key, u]));
  for (let i = 0; i < 2000; i++) {
    const s = nextProbe(st, ctx);
    st = s.state;
    if (s.kind === 'done') break;
    if (s.kind === 'sitting-end') {
      st = nextSitting(st);
      continue;
    }
    const u = um.get(s.probe.unit)!;
    if ((s.probe as { deny?: true }).deny) deny++;
    const o = pl.take(u, s.probe.level);
    const sev: Record<string, number> = {};
    for (const x of units) {
      const m = x.passiveFrom?.measure;
      if (!m) continue;
      const po = pl.take(x, s.probe.level);
      sev[m] = po === 'clean' || po === 'near' ? 0.8 : po === 'almost' ? 1.2 : 2;
    }
    const obs: PassiveObs = { notesClean: o === 'clean' || o === 'near', notes: 16, sev, dims: [] };
    st = recordTake(st, ctx, o, obs);
  }
  const res = resultsOf(st);
  const areas = areaOutcomes(units, res, [lane]);
  // a failure he does not deserve that lowered its area: "just starting" at a first level he has, or placed under a level he has
  const wrong = units.filter((u) => {
    const r = res[u.key];
    if (!r || (r.how !== 'just' && r.how !== 'passive-low')) return false;
    const denied = r.how === 'just' ? u.levels[0] : u.levels[u.levels.indexOf(r.level!) + 1];
    const a = areas.find((x) => x.area === u.area);
    return denied !== undefined && denied <= pl.level(u) && !!a?.open?.[lane];
  });
  return { takes: st.takes, deny, wrong: wrong.map((u) => u.key) };
}

const N = 100;
function profile(name: string, tracks: Tracks, make: (units: readonly TestUnit[], r: () => number) => Player, self: number | null) {
  const units = unitsOf(tracks);
  const lane = tracks[0];
  let wrongTests = 0;
  let takes = 0;
  let deny = 0;
  const bySub: Record<string, number> = {};
  for (let k = 0; k < N; k++) {
    const r = rng(1000 + k * 7919);
    const out = runTest(units, make(units, r), self, `sim-${k}`, lane);
    if (out.wrong.length) wrongTests++;
    for (const w of out.wrong) bySub[w] = (bySub[w] ?? 0) + 1;
    takes += out.takes;
    deny += out.deny;
  }
  // eslint-disable-next-line no-console
  console.log(`${name.padEnd(34)} wrong failures: ${wrongTests}/${N} · takes ${(takes / N).toFixed(1)} · extra (deny) takes ${(deny / N).toFixed(2)} · ${JSON.stringify(bySub)}`);
  return { wrongTests, takes: takes / N, deny: deny / N };
}

describe('the three-take rule on the real piano test', () => {
  it('a player who has his sub-areas is almost never failed in one that lowers an area, for under one extra take a test', () => {
    const rows = [
      profile('jazz, Level 6, 90 % clean', ['jazz'], (_u, r) => flat(6, 0.9, r), 6),
      profile('jazz, Level 6, 80 % clean', ['jazz'], (_u, r) => flat(6, 0.8, r), 6),
      profile('jazz, Level 3, 90 % clean', ['jazz'], (_u, r) => flat(3, 0.9, r), 3),
      profile('jazz, Level 3, 80 % clean', ['jazz'], (_u, r) => flat(3, 0.8, r), 3),
      profile('classical, Level 6, 90 % clean', ['classical'], (_u, r) => flat(6, 0.9, r), 6),
      profile('classical, Level 3, 90 % clean', ['classical'], (_u, r) => flat(3, 0.9, r), 3),
      profile('two tracks, Level 6, 90 % clean', ['jazz', 'classical'], (_u, r) => flat(6, 0.9, r), 6),
      profile('two tracks, Level 3, 90 % clean', ['jazz', 'classical'], (_u, r) => flat(3, 0.9, r), 3),
      profile('jazz, the test model, Level 6', ['jazz'], (u, r) => model(u, 6, r), 6),
      profile('jazz, the test model, Level 3', ['jazz'], (u, r) => model(u, 3, r), 3),
    ];
    const at90 = [rows[0], rows[2], rows[4], rows[5], rows[6], rows[7]];
    for (const x of at90) expect(x.wrongTests).toBeLessThanOrEqual(3);
    for (const x of rows) expect(x.deny).toBeLessThan(1);
  });
  it('a beginner, whose area is just starting anyway, pays no extra take', () => {
    expect(profile('jazz, beginner, nothing clean', ['jazz'], (_u, r) => flat(-1, 0, r, 0), null).deny).toBe(0);
    // (a Level 0 player: a sub-area that starts higher is not his, and its failure lowers nothing; a rare lucky take above can ask one)
    expect(profile('jazz, Level 0, 90 % clean', ['jazz'], (_u, r) => flat(0, 0.9, r), 0).deny).toBeLessThan(0.2);
  });
});

describe('the three-take rule, take by take (a fake area: one unit placed at Level 6, one that fails)', () => {
  const units = [fakeUnit('a', 'tech', 0), fakeUnit('b', 'tech', 1)];
  const drive = (answer: (unit: string, L: number, deny: boolean) => Outcome | 'hard', self: number | null = 6) => {
    const ctx = simCtx(units, [], { selfLevel: self });
    let st = openLevelTest({ kind: 'units', units: ['a', 'b'] }, ctx, { seed: 's', catalogue: 'c' });
    const probes: { unit: string; level: number; step: string; key: number | null; deny?: true }[] = [];
    for (let k = 0; k < 300; k++) {
      const nx = nextProbe(st, ctx);
      st = nx.state;
      if (nx.kind !== 'probe') break;
      const p = nx.probe;
      probes.push({ unit: p.unit, level: p.level, step: p.step, key: p.key, ...(p.deny ? { deny: true as const } : {}) });
      const a = answer(p.unit, p.level, !!p.deny);
      st = a === 'hard' ? recordTake(st, ctx, 'miss', undefined, undefined, { tooHard: true }) : recordTake(st, ctx, a);
    }
    return { res: resultsOf(st), probes: probes.filter((p) => p.unit === 'b') };
  };
  const placedA = (u: string, L: number) => (u === 'a' ? (L <= 6 ? 'clean' : 'miss') : null);
  it('a failure that lowers the area waits for two misses at the first level, each on another exercise or key, three in all', () => {
    const { res, probes } = drive((u, L) => placedA(u, L) ?? 'miss');
    expect(res.b).toMatchObject({ level: null, how: 'just' });
    const at0 = probes.filter((p) => p.level === 0);
    expect(at0.length).toBeGreaterThanOrEqual(2);
    // (each on another exercise or key: the fake level has two exercises)
    expect(new Set(at0.map((p) => `${p.step}|${p.key}`)).size).toBe(at0.length);
    expect(probes.length).toBeGreaterThanOrEqual(3);
    expect(probes.some((p) => p.deny)).toBe(true);
  });
  it('a clean extra take places the unit, and the area is not lowered', () => {
    const { res, probes } = drive((u, L, deny) => placedA(u, L) ?? (deny ? 'clean' : 'miss'));
    expect(res.b.how).not.toBe('just');
    expect(res.b.level).toBe(0);
    expect(probes.some((p) => p.deny)).toBe(true);
  });
  it('"Too hard" alone never writes a failure', () => {
    const { res } = drive((u, L) => placedA(u, L) ?? 'hard');
    expect(res.b.how).not.toBe('just');
    expect(res.b).toMatchObject({ level: null, how: 'notMeasured' });
  });
  it('a player who stops first is not yet checked: the unit has no result', () => {
    const ctx = simCtx(units, [], { selfLevel: 6 });
    let st = openLevelTest({ kind: 'units', units: ['a', 'b'] }, ctx, { seed: 's', catalogue: 'c' });
    for (let k = 0; k < 300; k++) {
      const nx = nextProbe(st, ctx);
      st = nx.state;
      if (nx.kind !== 'probe') break;
      if (nx.probe.deny) break;
      st = recordTake(st, ctx, nx.probe.unit === 'a' ? (nx.probe.level <= 6 ? 'clean' : 'miss') : 'miss');
    }
    expect(resultsOf(stopHere(st)).b).toBeUndefined();
  });
  it('a failure that lowers nothing is written as before: no extra take', () => {
    const { res, probes } = drive((u) => (u === 'a' ? 'miss' : 'miss'), null);
    expect(res.b).toMatchObject({ level: null, how: 'just' });
    expect(probes.some((p) => p.deny)).toBe(false);
  });
});
