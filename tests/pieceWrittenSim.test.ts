// Written bars in the simulation (owner 2026-12-09): the built scheduler on the Minuet (A ×2, B ×2: 64 played bars, 32
// written) with the written-bar map off (before) and on (after), six learner types × 8 seeds. Minutes to even mastery
// drop on a piece with repeats; a piece with no repeats is untouched. Set PIECE_SIM_PRINT=1 for the table.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { BPS_TUNED } from '../src/engine/piece/bps';
import { metricsOf, PieceLearner, PROFILES, resizePiece, runPolicy, shapeOf } from '../src/engine/measure/sim/pieceSim';
import { mulberry32 } from '../src/engine/measure/sim/prng';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const seeds = Array.from({ length: 8 }, (_, i) => (20261209 + 7919 * (i + 1)) >>> 0);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const HORIZON = 42;

function run(sh: ReturnType<typeof shapeOf>, prof: (typeof PROFILES)[number], seed: number, written: boolean) {
  const learner = new PieceLearner(sh, mulberry32(seed), prof);
  const r = runPolicy('B', sh, learner, { days: HORIZON, sessionSec: 25 * 60, stopAtMastery: true, bps: { ...BPS_TUNED, writtenBars: written } });
  return metricsOf(r, HORIZON * 25, HORIZON);
}

describe('written bars in the simulation', () => {
  it('the Minuet (repeats): minutes to even mastery drop (pooled, and for most learner types)', { timeout: 600_000 }, () => {
    const sh = shapeOf(minuet, 140);
    const rows = PROFILES.map((p) => {
      const b = seeds.map((s) => run(sh, p, s, false));
      const a = seeds.map((s) => run(sh, p, s, true));
      return { name: p.name, before: mean(b.map((m) => m.minutes)), after: mean(a.map((m) => m.minutes)), reachB: mean(b.map((m) => m.reached)), reachA: mean(a.map((m) => m.reached)) };
    });
    if (process.env.PIECE_SIM_PRINT) for (const r of rows) console.log(`${r.name.padEnd(15)} minutes ${r.before.toFixed(0)} → ${r.after.toFixed(0)}  reached ${r.reachB.toFixed(2)} → ${r.reachA.toFixed(2)}`);
    expect(mean(rows.map((r) => r.after))).toBeLessThan(mean(rows.map((r) => r.before)));
    // 2026-12-09 (8 seeds): pooled 471 → 443 minutes; five of six types faster. The two-hard-spots type is mixed (570 → 614,
    // one seed of 48 runs short of even mastery in 42 days): a hard spot in a repeated section had two segments, each with
    // its own visit cap a session (3 visits, 35 % of the session) — the copy doubled its practice; now it has one.
    // 2026-12-10 (SPEC-PRACTICE-LOOP P1–P2: identity by notes, the whole run's ladder carried across openings), 8 seeds:
    // fast 288 → 264, slow 488 → 475, forgetful 350 → 347, context-weak 385 → 341; the two hard-spot types tie within the
    // seeds' spread (517 → 531, 523 → 532; at 24 seeds 471 → 479 and 521 → 511). Pooled still faster (422 → 415; 24 seeds
    // 421 → 406). Four of six types faster, none far slower.
    expect(rows.filter((r) => r.after < r.before).length).toBeGreaterThanOrEqual(4);
    for (const r of rows) expect(r.after, r.name).toBeLessThan(r.before * 1.05);
    expect(mean(rows.map((r) => r.reachA))).toBeGreaterThanOrEqual(mean(rows.map((r) => r.reachB)) - 0.03);
  });

  it('a piece with no repeats is untouched', { timeout: 300_000 }, () => {
    const sh = shapeOf(resizePiece(minuet, 32), 140, false);
    for (const s of seeds.slice(0, 2)) expect(run(sh, PROFILES[0], s, true).minutes).toBe(run(sh, PROFILES[0], s, false).minutes);
  });
});
