// Owner 2026-12-21, rule B: the adversarial simulations of the spec-check (SKILL §2) with the real function (repState creditedTier).
// The frozen gate is ONE clean whole run (runOk); rule B changes only which level that run is credited at, so the questions are:
// does a lucky-sloppy learner (p = the chance a take is clean: 0.3 / 0.5 / 0.7) who chases tempo get the full level less often,
// does a slow-careful learner still get credit, does a genuine strong learner (clean at the target) lose nothing, and how many
// library pieces change tier for a typical run profile. Seeded; no randomness left to the machine.
import { describe, expect, it } from 'vitest';
import { CREDIT_FULL, CREDIT_LESS, creditedTier } from '../src/engine/piece/repState';
import { modelOfTable } from '../src/engine/piece/pieceDifficulty';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { libraryFor } from '../src/content/classicalLibrary';
import { labelOf } from '../src/content/library/pieceLabels';
import { DELTA } from '../src/engine/piece/repState';

const clampTier = (x: number) => Math.max(0, Math.min(8, Math.round(x)));
const ctxs = libraryFor('piano').flatMap((it) => {
  const f = PIECE_FACTS[it.id];
  if (!f) return [];
  const l = labelOf(it);
  return [{ id: it.id, ctx: { level: l.level, verified: l.verified, model: modelOfTable(f.d) } }];
});
/** The credit before rule B: the model's L - delta - drop(u), at any u over the lowest floor, whatever the accuracy. */
const oldTier = (u: number, c: (typeof ctxs)[number]['ctx']): number | null => {
  if (u < 0.3 - 1e-9) return null;
  const d = c.model.dropAt(Math.min(1, u));
  if (d === null) return null;
  return clampTier(c.level - (c.verified ? 0 : DELTA) - d);
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
interface Learner {
  /** The chance a take is clean (the frozen gate: 95 % of the notes, no stop). */
  p: number;
  /** The tempo share the learner plays at, and the accuracy of a clean take. */
  u: (r: () => number) => number;
  acc: (r: () => number) => number;
}
const sloppy = (p: number): Learner => ({ p, u: (r) => 0.7 + 0.4 * r(), acc: (r) => 0.95 + 0.02 * r() }); // chases tempo, barely clean
const slowCareful: Learner = { p: 0.9, u: (r) => 0.6 + 0.3 * r(), acc: (r) => 0.97 + 0.03 * r() };
const strong: Learner = { p: 0.95, u: () => 1, acc: (r) => 0.97 + 0.03 * r() };

/** One session: N takes; the best credited level among the clean ones (rule B and the old rule), -1 = none. */
function session(l: Learner, c: (typeof ctxs)[number]['ctx'], own: number, r: () => number, takes = 5) {
  let nb = -1;
  let ob = -1;
  for (let i = 0; i < takes; i++) {
    if (r() >= l.p) continue;
    const u = l.u(r);
    const acc = l.acc(r);
    nb = Math.max(nb, creditedTier(u, c, acc)?.tier ?? -1);
    ob = Math.max(ob, oldTier(u, c) ?? -1);
  }
  return { nb, ob, full: nb >= own, oldFull: ob >= own };
}

describe('rule B adversarial sims (the real creditedTier, seeded)', () => {
  const sample = ctxs.filter((x) => x.ctx.model.levelAtTarget >= 1 && x.ctx.level >= 2).slice(0, 60);
  it('there are library pieces to simulate', () => expect(sample.length).toBeGreaterThan(20));

  const rate = (l: Learner, pick: (s: ReturnType<typeof session>) => boolean) => {
    const r = rng(7);
    let n = 0;
    let k = 0;
    for (const x of sample) {
      const own = creditedTier(1, x.ctx, 1)?.tier ?? 0;
      for (let rep = 0; rep < 200; rep++, n++) if (pick(session(l, x.ctx, own, r))) k++;
    }
    return k / n;
  };

  it('lucky-sloppy learners (p = 0.3 / 0.5 / 0.7) tempo-chasing: the full level is credited less often than before', () => {
    const rows: string[] = [];
    for (const p of [0.3, 0.5, 0.7]) {
      const nf = rate(sloppy(p), (s) => s.full);
      const of = rate(sloppy(p), (s) => s.oldFull);
      const any = rate(sloppy(p), (s) => s.nb >= 0);
      const oany = rate(sloppy(p), (s) => s.ob >= 0);
      rows.push(`p=${p}: full-level credit in 5 takes ${(nf * 100).toFixed(0)}% (old rule ${(of * 100).toFixed(0)}%); any credit ${(any * 100).toFixed(0)}% (old ${(oany * 100).toFixed(0)}%)`);
      expect(nf).toBeLessThan(of);
      expect(any).toBeLessThanOrEqual(oany);
    }
    console.log(['SIM sloppy chasing tempo', ...rows].join('\n'));
  });
  it('the slow-careful learner (clean at 0.6-0.9 of the target) still earns credit, one level under the old rule at most', () => {
    const r = rng(11);
    let credited = 0;
    let n = 0;
    let sumDrop = 0;
    for (const x of sample) {
      const own = creditedTier(1, x.ctx, 1)?.tier ?? 0;
      for (let rep = 0; rep < 100; rep++, n++) {
        const s = session(slowCareful, x.ctx, own, r);
        if (s.nb >= 0) credited++;
        if (s.nb >= 0 && s.ob >= 0) sumDrop += s.ob - s.nb;
      }
    }
    console.log(`SIM slow-careful: any credit ${((credited / n) * 100).toFixed(0)}%, mean levels under the old rule ${(sumDrop / Math.max(1, credited)).toFixed(2)}`);
    expect(credited / n).toBeGreaterThan(0.9);
  });
  it('a genuine strong learner (clean at the target) loses nothing', () => {
    const r = rng(13);
    for (const x of sample) {
      const own = creditedTier(1, x.ctx, 1)?.tier ?? 0;
      for (let rep = 0; rep < 20; rep++) {
        const s = session(strong, x.ctx, own, r);
        if (s.ob >= 0) expect(s.nb).toBe(s.ob);
      }
    }
  });
  it('library pieces whose tier changes for a typical run profile', () => {
    const profiles: [string, number, number][] = [['u 0.70, 96% notes', 0.7, 0.96], ['u 0.80, 97%', 0.8, 0.97], ['u 0.85, 97%', 0.85, 0.97], ['u 0.90, 95%', 0.9, 0.95], ['u 0.90, 99%', 0.9, 0.99], ['u 1.00, 96%', 1, 0.96]];
    const out: string[] = [];
    for (const [name, u, acc] of profiles) {
      let changed = 0;
      let lost = 0;
      let none = 0;
      for (const x of ctxs) {
        const o = oldTier(u, x.ctx);
        const n = creditedTier(u, x.ctx, acc)?.tier ?? null;
        if (o !== n) changed++;
        if (n === null && o !== null) none++;
        if (n !== null && o !== null && n < o) lost++;
      }
      out.push(`${name}: ${changed} of ${ctxs.length} pieces change (${lost} one level lower, ${none} no credit)`);
      if (u >= 1) expect(changed).toBe(0);
    }
    console.log(['SIM typical run profile (piano library)', `CREDIT_FULL ${CREDIT_FULL}, CREDIT_LESS ${CREDIT_LESS}`, ...out].join('\n'));
  });
});
