// SPEC-PRACTICE-LOOP P3 calibration grid (§3.6.2–§3.6.4): τ0 {5,8,12} × p0 {.35,.45,.55} × s0 {.8,1.2,1.6} × η {.5,1,2},
// the cost = total minutes to the target (mostly-clean and clean learners, real library pieces, 20-minute sessions).
// Round 1 (81 points, 4 pieces × 2 seeds) then round 2 (the spec's point and the 6 nearest rivals, 8 pieces × 6 seeds):
// the spec's (8, .45, 1.2, 1) = 2208 min, the best (12, .35, 1.2, .5) and (5, .45, .8, 1) = 2131 (−3.5 %), under the
// 5 % gate, so the spec's values stay. On demand only (CHAL_GRID=1 for round 1; PTS="τ0,p0,s0,η;…" for round 2).
import { it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { chalTune } from '../src/engine/challenge';
// (the sweep's learner, imported only when the grid runs: the import registers the sweep's own tests, skipped by NOSTALL_LIB)
const ON = !!(process.env.CHAL_GRID || process.env.PTS);
if (ON) process.env.NOSTALL_LIB = '1';
const runLearner = ON ? (await import('./pieceNoStall.test')).runLearner : null!;

it.skipIf(!ON)('the challenge calibration grid', async () => {
  const ids = process.env.PTS ? ['behr-in-may', 'minuet-g-anh114', 'aria-anh-515', 'bach-chorale-001', 'beyer-101-38', 'bach-chorale-002', 'aria-warum-516', 'bach-gib-dich-zufrieden-510'] : ['behr-in-may', 'minuet-g-anh114', 'aria-anh-515', 'bach-chorale-001'];
  const ps = await Promise.all(ids.map(async (id) => { const item = libraryFor('piano').find((x) => x.id === id)!; const p = await loadLibraryPiece(item); return { id, p, target: libraryTarget(item, p) }; }));
  const MIN = 20;
  const cost = () => {
    let tot = 0;
    let miss = 0;
    for (const { id, p, target } of ps) for (const prof of ['mostly', 'clean'] as const) for (const seed of process.env.PTS ? [1, 2, 3, 4, 5, 6] : [1, 2]) {
      const r = runLearner(id, p, target, prof, seed * 7919 + id.length, { sessions: 14, stopAtReach: true, minutes: [MIN, MIN] });
      if (r.reachedAt === null) { miss++; tot += 14 * MIN; } else tot += (r.reachedAt - 1) * MIN + (r.reachedMin ?? MIN);
    }
    return { tot: Math.round(tot), miss };
  };
  const grid = (process.env.GRID ?? 'full') === 'full';
  const T = grid ? [5, 8, 12] : [8];
  const P = grid ? [0.35, 0.45, 0.55] : [0.45];
  const S = grid ? [0.8, 1.2, 1.6] : [1.2];
  const E = grid ? [0.5, 1, 2] : [1];
  if (process.env.PTS) { for (const pt of process.env.PTS.split(';')) { const [tau0, p0, s0, eta] = pt.split(',').map(Number); Object.assign(chalTune, { tau0, p0, s0, eta }); const c = cost(); console.log('G', tau0, p0, s0, eta, c.tot, c.miss); } return; }
  for (const tau0 of T) for (const p0 of P) for (const s0 of S) for (const eta of E) {
    Object.assign(chalTune, { tau0, p0, s0, eta });
    const c = cost();
    console.log('G', tau0, p0, s0, eta, c.tot, c.miss);
  }
}, 3_600_000);
