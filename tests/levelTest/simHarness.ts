// The §8 simulated learner (SPEC-LEVEL-TEST-ADAPTIVE v0.4): a true level per unit (area level + N(0, 0.6), area =
// learner + N(0, 0.8)), a clean chance per probe P(clean | θ, L) = 1 / (1 + exp(−A·(θ − L + 0.5))), near-clean and almost
// from the same latent margin. Drives the real engine (run.ts) over the real or a fake registry.

import { nextProbe, openLevelTest, recordTake, nextSitting, resultsOf, type TestCtx, type TestState, type PassiveObs } from '../../src/engine/levelTest/run';
import type { Outcome, Scope, StepEdge, TestUnit, UseData } from '../../src/engine/levelTest/types';

export const A = 2.5;

export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
export function gauss(r: () => number): number {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}
const logistic = (r: () => number): number => {
  const u = Math.min(1 - 1e-9, Math.max(1e-9, r()));
  return Math.log(u / (1 - u));
};

/** One outcome for a learner at θ probed at level L (the latent margin decides clean / near / almost / miss). */
export function outcomeOf(theta: number, L: number, r: () => number): Outcome {
  const z = A * (theta - L + 0.5) + logistic(r);
  return z > 0.5 ? 'clean' : z > 0 ? 'near' : z > -1 ? 'almost' : 'miss';
}

export interface Learner {
  theta: Record<string, number>;
}

export function makeLearner(units: readonly TestUnit[], base: number, r: () => number): Learner {
  const areas = new Map<string, number>();
  const theta: Record<string, number> = {};
  for (const u of units) {
    if (!areas.has(u.area)) areas.set(u.area, base + 0.8 * gauss(r));
    theta[u.key] = areas.get(u.area)! + 0.6 * gauss(r);
  }
  return { theta };
}

/** The true level of a unit for the gate: the nearest whole level to θ (θ = L is level L, clean ≈ 78 % at L's probe;
 *  θ = 2.99 is level 3, not 2), snapped into the unit's V; below V[0] = just starting = V[0] − 1. */
export function trueLevel(u: TestUnit, theta: number): number {
  const L = Math.round(theta);
  let best = (u.levels[0] ?? 0) - 1;
  for (const x of u.levels) if (x <= L) best = x;
  return best;
}
/** A placed result on the same scale (just starting = V[0] − 1). */
export const placedLevel = (u: TestUnit, level: number | null): number => level ?? (u.levels[0] ?? 0) - 1;

export function ctxOf(units: readonly TestUnit[], edges: readonly StepEdge[] = [], o: Partial<TestCtx> = {}): TestCtx {
  const use: UseData = o.use ?? { takes: {} };
  return {
    units,
    edges,
    known: () => null,
    knownArea: () => null,
    selfLevel: null,
    cleanSteps: new Set(),
    use,
    keysOf: () => [0, 7, 5, 2, 10, 3, 8, 1, 6, 11, 4, 9],
    secondsOf: () => 30,
    ...o,
  };
}

export interface SimRun {
  st: TestState;
  takes: number;
  probes: { unit: string; level: number; anchor: string; step: string; confirm?: boolean; /** SPEC-PRESENTATION-MODES: the one re-probe of a missed chord-symbol take, written out on the staff (same step and key by design). */ reprobe?: boolean; key: number | null }[];
  sittings: number;
}

/** Run a whole test for a learner (every sitting continued at once). */
export function simulate(ctx: TestCtx, lr: Learner, scope: Scope, r: () => number, o: { passiveTheta?: Record<string, number>; seed?: string } = {}): SimRun {
  let st = openLevelTest(scope, ctx, { seed: o.seed ?? 's', catalogue: 'c' });
  const probes: SimRun['probes'] = [];
  let sittings = 1;
  for (let guard = 0; guard < 2000; guard++) {
    const nx = nextProbe(st, ctx);
    st = nx.state;
    if (nx.kind === 'done') break;
    if (nx.kind === 'sitting-end') {
      st = nextSitting(st);
      sittings++;
      continue;
    }
    const p = nx.probe;
    probes.push({ unit: p.unit, level: p.level, anchor: p.anchor, step: p.step, key: p.key, ...(p.confirm ? { confirm: true } : {}), ...(p.reprobe ? { reprobe: true } : {}) });
    const th = lr.theta[p.unit];
    const out = outcomeOf(th, p.level, r);
    const sev: Record<string, number> = {};
    for (const u of ctx.units) {
      const m = u.passiveFrom?.measure;
      if (!m) continue;
      const pt = o.passiveTheta?.[u.key] ?? lr.theta[u.key];
      const po = outcomeOf(pt, p.level, r);
      sev[m] = po === 'clean' || po === 'near' ? 0.8 : po === 'almost' ? 1.2 : 2;
    }
    const obs: PassiveObs = { notesClean: out !== 'miss', notes: 16, sev, dims: [] };
    st = recordTake(st, ctx, out, obs);
  }
  return { st, takes: st.takes, probes, sittings };
}

export { resultsOf };
