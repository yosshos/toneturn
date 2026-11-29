// SPEC-DIAGNOSTIC-FEEDBACK §3.4 worked cases (diag-owner-case): e, D and the margins are computed from the generators,
// never assumed; the test asserts the gates and the case, not the spec's figures.

import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { diagnose } from '../src/engine/diagnose';
import { firstFail, GATE, PRIOR } from '../src/engine/diagnose/gate';
import { align, candidates, contentHash, expClusters, playedClusters } from '../src/engine/diagnose/notes';
import { precise, verdictOf } from './diagGen';

const sc = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', ...o }) as DrillSpec;

/** The numbers of one worked case, from the generators. */
function numbers(I: DrillSpec, C: DrillSpec, prev: DrillSpec | null, rotationKey: number | null = null) {
  const Id = generate(I);
  const Cd = generate(C);
  const p = precise(Cd, 80);
  const P = playedClusters(p).cl;
  const E = expClusters(Id);
  const e = align(E, expClusters(Cd)).D;
  const dI = align(E, P).D;
  const cs = candidates(I, Id, { prevSpec: prev, rotationKey, playedPcs: p.map((x) => x.pitch) });
  const ranked = cs.map((c) => ({ c, D: align(c.clusters, P).D, rank: align(c.clusters, P).D + c.prior })).sort((a, b) => a.rank - b.rank);
  return { Id, Cd, p, e, dI, ranked, m: verdictOf(Id, 80, p) };
}

describe('diag-owner-case', () => {
  it('A-5 → A-6: contrary played for parallel (A major, 2 octaves, HT) is motion, void', () => {
    const A6 = sc({ octaves: 2 });
    const A5 = sc({ octaves: 2, motion: 'contrary' });
    const n = numbers(A6, A5, A5);
    expect(n.m.verdict).toBe('not');
    const best = n.ranked[0];
    // A-5's spec and A-6's motion sibling have the same content hash: one slot, the motion case, the previous item's prior
    expect(contentHash(generate(A5))).toBe(best.c.hash);
    expect(best.c.case).toBe('motion');
    expect(best.c.prev).toBe(true);
    const other = n.ranked.find((r) => r.c.hash !== best.c.hash)!;
    const g = { verdict: n.m.verdict, dI: n.dI, dC: best.D, e: n.e, coverage: align(best.c.clusters, playedClusters(n.p).cl).coverage, rankC: best.rank, rankOther: other.rank, notes: n.p.length, detectable: true } as const;
    // G2, G3, G5 from the computed numbers
    expect(best.D).toBeLessThanOrEqual(Math.min(GATE.G2_ABS, GATE.G2_E * n.e));
    expect(n.dI).toBeGreaterThanOrEqual(GATE.G3_E * n.e);
    expect(n.dI - best.D).toBeGreaterThanOrEqual(GATE.G3_GAP * n.e);
    expect(other.rank - best.rank).toBeGreaterThanOrEqual(Math.max(GATE.G5_ABS, GATE.G5_E * n.e));
    expect(best.rank).toBeCloseTo(best.D + PRIOR.previous, 9);
    expect(firstFail(g)).toBe('none');
    expect(n.e).toBeGreaterThanOrEqual(GATE.G9);
    const r = diagnose({ capMs: Infinity, site: 'drill', drill: n.Id, played: n.p, verdict: n.m.verdict, src: 'midi', clickBpm: 80, timed: true, prevSpec: A5 });
    expect(r.diag?.case).toBe('motion');
    expect(r.diag?.cls).toBe('void');
    expect(r.diag?.line.en).toBe('You played contrary motion. This one is parallel.');
    expect(r.diag?.to).toBe(generate(A5).itemId);
  });

  it('A-2 → A-3: the left hand alone for hands together (1 octave) is hands-missing, void', () => {
    const A3 = sc({ octaves: 1 });
    const A2 = sc({ octaves: 1, hands: 'L' });
    const n = numbers(A3, A2, A2);
    expect(n.m.verdict).toBe('not');
    const best = n.ranked[0];
    expect(best.c.case).toBe('hands-missing');
    // the runner-up is the right hand alone (its notes share the pitch classes an octave apart)
    const runner = n.ranked.find((r) => r.c.hash !== best.c.hash)!;
    expect(runner.c.spec?.hands).toBe('R');
    expect(runner.rank - best.rank).toBeGreaterThanOrEqual(Math.max(GATE.G5_ABS, GATE.G5_E * n.e));
    const r = diagnose({ capMs: Infinity, site: 'drill', drill: n.Id, played: n.p, verdict: n.m.verdict, src: 'midi', clickBpm: 80, timed: true, prevSpec: A2 });
    expect(r.diag?.case).toBe('hands-missing');
    expect(r.diag?.cls).toBe('void');
    expect(r.diag?.line.en).toBe('The right hand is missing. This one is both hands.');
  });

  it('key rotation: the previous key (D major) played for A major is key, void', () => {
    const I = sc({ octaves: 2 });
    const D = sc({ octaves: 2, key: 2 });
    const n = numbers(I, D, null, 2);
    expect(n.m.verdict).toBe('not');
    expect(n.ranked[0].c.case).toBe('key');
    expect(n.e).toBeGreaterThan(GATE.G9);
    const r = diagnose({ capMs: Infinity, site: 'drill', drill: n.Id, played: n.p, verdict: n.m.verdict, src: 'midi', clickBpm: 80, timed: true, rotationKey: 2 });
    expect(r.diag?.case).toBe('key');
    expect(r.diag?.cls).toBe('void');
    expect(r.diag?.line.en).toBe('You played D major. This one is A major.');
    // the same transposition with neither the previous item's key nor the rotation key is graded + line (S5)
    const g = diagnose({ capMs: Infinity, site: 'drill', drill: n.Id, played: n.p, verdict: n.m.verdict, src: 'midi', clickBpm: 80, timed: true });
    expect(g.diag?.case).toBe('key');
    expect(g.diag?.cls).toBe('graded');
  });
});
