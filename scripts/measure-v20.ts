// SPEC-HOLISTIC-2 v20: the harness report after the round 20 review (docs/REVIEW-HOLISTIC-round20.md) and the owner's
// decision of 2026-11-29 (H21: the non-tempo placement correction is N1L, >= 24 attempts on >= 8 offered days).
// Run on HEAD, on the real catalogue as it now is (piano cadence levels added after v19). Each change against the v19 rules:
// S3. the §1.7a opening rule in the harness: an area whose first tier sits >= 2 tiers above the learner opens at a gap of 1;
//     climbs from T0 used to log counting misses at guitar/harmony's first tier (T2) for weeks before the app would offer it,
//     the cause of its first-rise stall tail. The top-tier bar is statistical (120 climbs, 60 runs per transition, pooled seeds);
// S6. N1L is the default (N1 = the v19 rule); the reviewer's N1L fast path is measured, not adopted;
// S5. the over-placement cost of N1L (practice and hopeless days before the first drop).
// Report: docs/MEASURE-V20-REPORT.txt. Every number quoted in SPEC-HOLISTIC-2 v20 §1 / §9.1 / §17.4 comes from it.
// Usage: npm run measure-v20 [-- --quick] [-- --only=cat,t,1,1s,1x,1r,1g,1b,k,d,e,2,3,4,4r,4x,5,6,s] [-- --part=i (d, t, 5)] [-- --noheader]
import {
  climb, daysPerTier, rankableTiers, defaultCatalogue, gamingOneExercise, guardRepeatedTest, H10_ON, h10Overshoot, h10Study, honestySweep, placementRun, quantile,
  RANK_GUARDED, repromotion, RHO_CELL, RHO_DAY, SHARED_SUPPLY, stationaryHonesty, STEADY_LEARNER, SWEEP_PS, syntheticCatalogue, TIER_GUARD,
  updateRankHW, wrongDemotion, DEFAULT_PLANNER, DEFAULT_RANK, thetaForP, V17_PLANNER, V18_PLANNER, RANK_GUARDED_V17, H10_V17, simulate, childSeed, H10_OFF, OPEN_P, DEFAULT_NON_TEMPO, DEFAULT_LEARNER,
  type DayPicker, type NonTempoMode, type SimOptions, type TierGuard, type AreaCatalogue, type StationaryReport,
} from '../src/engine/measure/sim';
import { perTierCounts, realCatalogues } from '../src/engine/measure/sim/realCatalogue';

const quick = process.argv.includes('--quick');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice(7).split(',')) : null;
const want = (s: string) => !only || only.has(s);
const argOf = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
/** Split long sections across processes: --part=i runs only the i-th row group of 1s / d / t (default: all); --noheader drops the preamble. */
const part = argOf('part') === undefined ? null : Number(argOf('part'));
const inPart = (i: number) => part === null || part === i;
const header = !process.argv.includes('--noheader');
const N = (full: number) => (quick ? Math.max(8, Math.round(full / 5)) : full);
const SEED = 20261127;
const pct = (x: number) => `${(100 * x).toFixed(1)} %`;
const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '-');
const line = (s = '') => console.log(s);
const t0 = Date.now();
const insts = ['piano', 'guitar', 'bass'] as const;
const real = insts.flatMap((i) => realCatalogues(i));
const realV17 = insts.flatMap((i) => realCatalogues(i, true));
const ITEM_GAIN = { itemGain: 1.0, itemHalf: 6.7 };
const NAME_DEF = 'DEFAULT v20';
const NAME_V19 = 'v19 rules';
const NAME_V18 = 'v18 rules';
const NAME_V17 = 'v17 rules';
/** The v19 rules: every area open from day 0 (no opening rule in the harness), the placement correction N1. */
const V19: Partial<SimOptions> = { openingRule: false, nonTempoMode: 'N1' };
/** The v18 rules: the 20 % gate, per-exercise coldness without warm-after-cold. */
const V18: Partial<SimOptions> = { planner: V18_PLANNER, openingRule: false, nonTempoMode: 'N1' };
/** The v17 rules (round 19 "before"): W1 alone, the live gate, area-absent days unlogged, coldness per cell, no fixed-tempo control; harmony a tempo area. */
const V17: Partial<SimOptions> = { rank: RANK_GUARDED_V17, planner: V17_PLANNER, h10: H10_V17, openingRule: false, nonTempoMode: 'N1' };
const v17For = (cat: AreaCatalogue): Partial<SimOptions> => ({ ...V17, h10: { ...H10_V17, tempo: cat.tempo } });
const CONFIGS: { name: string; sim: Partial<SimOptions> }[] = [
  { name: NAME_DEF, sim: {} },
  { name: NAME_V19, sim: V19 },
];
/** The synthetic catalogues start at T0 and nothing in them is placed in a non-tempo area: v19 and v20 are identical there. */
const DEF_ONLY: { name: string; sim: Partial<SimOptions> }[] = [CONFIGS[0]];
const keyless3 = syntheticCatalogue('keyless-3', [3, 3, 3, 3, 3, 3, 3], 0, false);
const keyless2 = syntheticCatalogue('keyless-2', [2, 2, 2, 2, 2, 2, 2], 0, false);
const keylessReal = syntheticCatalogue('keyless-real-ish (tempo)', [3, 4, 2, 3, 0, 2, 2], 0, true);
const oneKey = syntheticCatalogue('1-key-3', [3, 3, 3, 3, 3, 3, 3], 1, true);
const twoKey = syntheticCatalogue('2-key-2', [2, 2, 2, 2, 2, 2, 2], 2, true);
const fixedSyn: AreaCatalogue = { ...defaultCatalogue(), name: 'synthetic fixed-tempo', tempo: false };
const tgt = (x: number) => (x <= 0.1 ? ' PASS' : ' FAIL');
const honesty = (r: StationaryReport) => `${pct(r.finalBelowHalfRested)} | ${pct(r.finalBelowHalfRestedTier)} | ${pct(r.finalBelowHalfProbe)}`;
const g = DEFAULT_RANK.tierGuard as TierGuard;
/** H10 targets: tempo areas slope >= 0.7; synthetic fixed-tempo >= 0.6, lag ± 0.5 (H17); the real fixed-tempo areas (both harmony areas, as scored) >= 0.55, lag ± 0.6 (H20). */
const h10Ok = (cat: AreaCatalogue, slope: number, lag: number, realArea: boolean) => (cat.tempo ? slope >= 0.7 : realArea ? slope >= 0.55 && Math.abs(lag) <= 0.6 : slope >= 0.6 && Math.abs(lag) <= 0.5);

if (header) {
  line(`# Measurement harness report, SPEC-HOLISTIC-2 v20 defaults${quick ? ' — QUICK' : ''}`);
  line(`seed ${SEED}. Defaults: item pass V1 (+ 60-day pending expiry); rank = H8 + tier guard G with W1 (bar ${g.bar}, P >= ${g.conf}, half-life ${g.halfLife} checks, >= ${g.minChecks} checks, design effect from the weighted count, floored at 1)` +
    `${g.spend ? ` + the v18 sequential correction (alpha spending): P needed = 1 − 0.1 · min(1, (${g.spend.n0} / n)^${g.spend.k}) for a record of n entries${g.spend.waiveLooks ? ', waived where passed-cell looks are read' : ''}` : ''}; the guard reserve;`);
  line(`    warm-first skips always misses (H15); unplayed due checks misses when the skip share (over ${DEFAULT_PLANNER.skipWindowDays} days) was > ${DEFAULT_PLANNER.skipShareMax} at the skip (the owner's 10 % gate, H19; judged once, sticky); a planned area never opened logs its due checks as unplayed;`);
  line(`    coldness per exercise (>= 1 h since any sounding take of the exercise in any key); the cold check first, the working cell after (warm-after-cold ${DEFAULT_PLANNER.warmAfterCold}; warm-only visits are not H10 records);`);
  line(`    v20: the §1.7a opening rule (an area whose first tier is >= 2 tiers above the learner opens at a gap of 1: fresh-cell p >= ${OPEN_P} one tier below it); the non-tempo placement correction ${DEFAULT_NON_TEMPO} (H21: >= 24 attempts on >= 8 offered days, clean share < 30 %);`);
  line(`H10 in full (evidence readiness, struggle step-down < ${H10_ON.struggleP} over ${H10_ON.struggleDays} days, lifts at ${H10_ON.recoverP}); fixed-tempo challenge control (step down while the target tier's cold p < ${H10_ON.ftLow}, up while >= ${H10_ON.ftHigh}, over ${H10_ON.ftDays} days, >= ${H10_ON.ftMin} takes; shelving ${H10_ON.ftShelve});`);
  line(`current form rho_d ${RHO_DAY}, rho_c ${RHO_CELL}; supply = ${SHARED_SUPPLY.sessionCap} slots per session shared by ${SHARED_SUPPLY.areas} areas + FSRS-review looks; learners: day SD 0.8, cell SD 0.7, beta 1.2, warm +0.8 logit.`);
  line('Real catalogue: the T0-T8 ladders; harmony areas are fixed-tempo, the others tempo areas.');
  line(`"${NAME_V19}" = the same seeds under the v19 rules (every area open from day 0, N1). "${NAME_V18}" / "${NAME_V17}" where shown = the v18 rules (20 % gate, no warm-after-cold) / the v17 rules (W1 alone, the live gate, area-absent days unlogged, coldness per cell, no fixed-tempo control, harmony a tempo area), both with N1 and no opening rule. The synthetic catalogues start at T0 with no non-tempo placement, so v19 and v20 are identical there and only the default is run.`);
  line('PRIMARY honesty (H18) = per learner, the final rank rests on cells at rested probe-band p < 0.5; target <= 10 % at the WORST point of the ability sweep p 0.5-0.9 (with and without item gain).');
  line('H10 targets: tempo areas slope >= 0.7; synthetic fixed-tempo slope >= 0.6 with lag ± 0.5 (H17); the REAL fixed-tempo areas (both harmony areas, as scored) slope >= 0.55 with lag ± 0.6 (H20).');
}

if (want('cat')) {
  line('\n## C. The real catalogue (exercises per tier T0 … top, 12 keys each)');
  for (const c of real) line(`- ${c.name}${c.tempo ? '' : ' (fixed-tempo)'}: ${perTierCounts(c).join(' ')}`);
}

/** Days per tier pooled over the 13 real areas (3 d/wk) and stalls in real-area climbs: the cost of a rule. */
function costOf(sim: Partial<SimOptions>, runs: number, climbs: number) {
  const out: string[] = [];
  for (const pn of [0.75, 0.85]) {
    const all: number[] = [];
    for (const cat of real) for (const t of daysPerTier(cat, pn, 3, runs, SEED + 30, 240, {}, {}, 'V1', sim)) all.push(...t.days);
    out.push(`${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
  }
  let stalls = 0;
  let worst = 0;
  for (const cat of real) {
    const c = climb(cat, climbs, SEED + 60, 365, STEADY_LEARNER(), {}, 'V1', sim);
    stalls += c.stalls;
    worst = Math.max(worst, c.worstStall);
  }
  let kst = 0;
  let kworst = 0;
  for (const cat of [keyless3, keyless2, keylessReal, oneKey, twoKey]) {
    const c = climb(cat, climbs, 4242, 365, STEADY_LEARNER(), {}, 'V1', sim);
    kst += c.stalls;
    kworst = Math.max(kworst, c.worstStall);
  }
  return { days75: out[0], days85: out[1], stalls, worst, kst, kworst };
}

// ---------------------------------------------------------------- T: round 20 C, the top tiers on the real catalogue
if (want('t')) {
  line('\n## T. Round 20 S3: top tiers on the real catalogue, the statistical bar (tests/topTiersHarness.test.ts): per area, 120 climbs (steady learner, 365 days, seed 20261187) with <= 1 stall >= 42 d, every tier reached in >= 99 %, and every transition\'s median from 60 runs (p 0.75 at the next tier, 3 d/wk, seed 20261157) < 42 d. Stall counts >= 30 / >= 35 / >= 42 d reported as the early warning.');
  const RULES: [string, Partial<SimOptions>, boolean][] = [[NAME_DEF, {}, false], [NAME_V19, V19, false], [NAME_V18, V18, false], [NAME_V17, V17, true]];
  for (const [ri, [rn, sim, v17]] of RULES.entries()) {
    if (!inPart(ri)) continue;
    line(`\n### ${rn}`);
    line('| area | stalls >= 42 / >= 35 / >= 30 d in 120 (longest) | climbs reaching the top | slowest median transition (60 runs) | bar |');
    line('|---|---|---|---|---|');
    let fails = 0;
    for (const [i, cat0] of real.entries()) {
      const cat = v17 ? realV17[i] : cat0;
      const s2 = v17 ? v17For(cat) : sim;
      const c = climb(cat, N(120), SEED + 60, 365, STEADY_LEARNER(), {}, 'V1', s2);
      const tt = daysPerTier(cat, 0.75, 3, N(60), SEED + 30, 240, {}, {}, 'V1', s2);
      const w = tt.reduce((a, b) => (b.median > a.median ? b : a));
      const ge = (d: number) => c.longestStalls.filter((x) => x >= d).length;
      const ok = c.stalls <= 1 && c.reachedAll >= 0.99 && tt.every((t) => t.median < 42 && t.reached >= 0.98);
      if (!ok) fails++;
      line(`| ${cat0.name}${cat0.tempo ? '' : ' (fixed)'} | ${ge(42)} / ${ge(35)} / ${ge(30)} (${c.worstStall}) | ${pct(c.reachedAll)} | ${w.from === null ? 'none' : 'T' + w.from} → T${w.to}: ${w.median} | ${ok ? 'PASS' : 'FAIL'} |`);
    }
    line(`- ${rn}: ${fails} of 13 areas fail the bar.`);
  }
  if (inPart(4)) {
    line('\n### guitar/harmony\'s first rise on the reviewer\'s fresh seeds (120 climbs, seed 20261127 + 9060): stalls >= 42 / >= 35 / >= 30 d (longest; tier)');
    const gi = real.findIndex((c) => c.name === 'guitar/harmony');
    for (const [rn, sim, v17] of [...RULES, ['v20 without the opening rule (= v19 + N1L)', { openingRule: false }, false], ['v20 without the fixed-tempo control', { h10: { ftControl: false } }, false]] as [string, Partial<SimOptions>, boolean][]) {
      const cat = v17 ? realV17[gi] : real[gi];
      const c = climb(cat, N(120), SEED + 9060, 365, STEADY_LEARNER(), {}, 'V1', v17 ? v17For(cat) : sim);
      const ge = (d: number) => c.longestStalls.filter((x) => x >= d).length;
      line(`- ${rn}: ${ge(42)} / ${ge(35)} / ${ge(30)} (${c.worstStall} d; at ${c.worstStallTier === null ? 'rank none' : 'T' + c.worstStallTier})`);
    }
  }
  if (inPart(5)) {
    line('\n### The slowest transitions at a large sample (120 runs, seed + 123): median / mean / p90 days');
    const TR: [string, number | null][] = [['piano/scales', null], ['piano/independence', 7], ['guitar/independence', 5], ['bass/walking', 7]];
    line(`| rule | ${TR.map(([n, f]) => `${n} ${f === null ? 'none' : 'T' + f} → next`).join(' | ')} |`);
    line('|---|---|---|---|---|');
    for (const [rn, sim, v17] of RULES) {
      const cellsOut: string[] = [];
      for (const [name, from] of TR) {
        const i = real.findIndex((c) => c.name === name);
        const cat = v17 ? realV17[i] : real[i];
        const t = daysPerTier(cat, 0.75, 3, N(120), SEED + 123, 240, {}, {}, 'V1', v17 ? v17For(cat) : sim).find((x) => x.from === from)!;
        cellsOut.push(`${t.median} / ${(t.days.reduce((a, b) => a + b, 0) / t.days.length).toFixed(1)} / ${Math.round(quantile(t.days, 0.9))}`);
      }
      line(`| ${rn} | ${cellsOut.join(' | ')} |`);
    }
  }
}

if (want('s')) {
  line('\n## S. The 1-exercise-tier synthetic stall (the frozen round 17 bass/scales, tiers 0 1 1 3 4 3 1: three 1-exercise tiers; the tests/measureSim.test.ts set-up: v17 guard, per-area supply, v13 planner, guard reserve on, every area open from day 0 as then; 40 climbs, seed + 60)');
  const cat = syntheticCatalogue('bass/scales-r17', [0, 1, 1, 3, 4, 3, 1]);
  for (const [rn, pl] of [['coldness per cell (the v18 test set-up)', { exerciseCold: false }], ['per exercise, the v18 planner', { warmAfterCold: false }], [`per exercise, ${NAME_DEF}`, {}], [`per exercise, ${NAME_DEF}, no guard reserve`, { guardReserve: false }]] as const) {
    const st: number[] = [];
    for (let k = 0; k < N(40); k++) st.push(simulate({ catalogue: cat, learner: STEADY_LEARNER(), days: 365, seed: childSeed(SEED + 60, k), rank: RANK_GUARDED_V17, supply: { mode: 'perArea', reviews: false }, h10: H10_OFF, planner: pl, openingRule: false }).longestStall);
    line(`- ${rn}: stalls >= 42 d ${st.filter((x) => x >= 42).length} / ${st.length}; longest ${Math.max(...st)} d; first 6 runs (the test): ${st.slice(0, 6).join(' / ')}`);
  }
}

if (want('1s')) {
  line('\n## 1s. The primary over an ability sweep (p at T2 = 0.5 … 0.9, step 0.05; 200 learners per point, seed + 7; synthetic catalogue, from scratch, 365 days, 4 d/wk)');
  line('Per rule: the worst point of the sweep (and where), no item gain / item gain; cost = days per tier pooled over the 13 real areas (p 0.75 / 0.85 at the next tier, 3 d/wk, 12 runs per transition, median / p90), stalls >= 42 days in real-area climbs (20 per area) and in the 5 keyless / few-key catalogues (20 each).');
  const n = N(200);
  if (header) line('| rule | worst primary, no gain (at p) | worst primary, item gain (at p) | per-point primary, no gain (p 0.5 … 0.9) | per-point, item gain | days p 0.75 | days p 0.85 | real stalls (longest) | keyless / few-key stalls (longest) |');
  if (header) line('|---|---|---|---|---|---|---|---|---|');
  for (const [ci, c] of DEF_ONLY.entries()) {
    if (!inPart(ci)) continue;
    const a = honestySweep(SWEEP_PS, n, SEED + 7, { sim: c.sim });
    const b = honestySweep(SWEEP_PS, n, SEED + 7, { sim: c.sim, lp: ITEM_GAIN });
    const k = costOf(c.sim, N(12), N(20));
    const row = (r: typeof a) => r.rows.map((x) => (100 * x.primary).toFixed(0)).join(' / ');
    line(`| ${ci === 0 ? `**${c.name}**` : c.name} | ${pct(a.worst)} (${a.worstP})${tgt(a.worst)} | ${pct(b.worst)} (${b.worstP})${tgt(b.worst)} | ${row(a)} | ${row(b)} | ${k.days75} | ${k.days85} | ${k.stalls} / ${13 * N(20)} (${k.worst}) | ${k.kst} / ${5 * N(20)} (${k.kworst}) |`);
  }
}

if (want('1')) {
  line('\n## 1. Stationary-learner honesty at the v17 scoring points (rate 0, from scratch, 365 days, 4 d/wk, synthetic catalogue, 100 learners per row, seed + 1)');
  line('| rule | item gain | tier p at T2 | final rank median / p90 | PRIMARY | rested, cell-averaged | SECONDARY: fresh cell | median rested p |');
  line('|---|---|---|---|---|---|---|---|');
  for (const c of DEF_ONLY) {
    for (const [lp, gain] of [[{}, '0'], [ITEM_GAIN, '0.3 / 10 takes']] as const) {
      for (const p of [0.5, 0.75, 0.85]) {
        const r = stationaryHonesty(p, N(100), SEED + 1, { sim: c.sim, lp });
        line(`| ${c.name} | ${gain} | ${p} | T${r.finalRankMedian} / T${+r.finalRankP90.toFixed(2)} | ${pct(r.finalBelowHalfRested)}${tgt(r.finalBelowHalfRested)} | ${pct(r.finalBelowHalfRestedTier)} | ${pct(r.finalBelowHalfProbe)} | ${f2(r.restedMedian)} |`);
      }
    }
  }
}

if (want('1x')) {
  line('\n## 1x. The primary with item gain at a larger sample: 300 learners per row on new seeds (seed + 101), pooled with section 1 (400 learners)');
  line('| rule | tier p at T2 | n | PRIMARY | SE | 95 % interval | pooled with section 1 (n 400) | secondary |');
  line('|---|---|---|---|---|---|---|---|');
  const n = N(300);
  for (const p of [0.5, 0.75]) {
    const r = stationaryHonesty(p, n, SEED + 101, { lp: ITEM_GAIN });
    const r1 = stationaryHonesty(p, N(100), SEED + 1, { lp: ITEM_GAIN });
    const se = Math.sqrt((r.finalBelowHalfRested * (1 - r.finalBelowHalfRested)) / n);
    const pool = (r.finalBelowHalfRested * n + r1.finalBelowHalfRested * N(100)) / (n + N(100));
    const sep = Math.sqrt((pool * (1 - pool)) / (n + N(100)));
    line(`| ${NAME_DEF} | ${p} | ${n} | ${pct(r.finalBelowHalfRested)}${tgt(r.finalBelowHalfRested)} | ${pct(se)} | ${pct(Math.max(0, r.finalBelowHalfRested - 1.96 * se))} – ${pct(r.finalBelowHalfRested + 1.96 * se)} | ${pct(pool)} ± ${pct(sep)} | ${pct(r.finalBelowHalfProbe)} |`);
  }
}

if (want('1r')) {
  line('\n## 1r. Stationary-learner honesty on the 13 real areas (p 0.75 at each area\'s 2nd non-empty tier; 30 learners per area)');
  line('| rule | item gain | all 13: primary | rested cell-averaged | fresh cell | worst area on the primary |');
  line('|---|---|---|---|---|---|');
  for (const c of CONFIGS) {
    for (const [lp, gain] of [[{}, '0'], [ITEM_GAIN, '0.3 / 10 takes']] as const) {
      let r0 = 0, t0r = 0, f0 = 0, k = 0;
      let worst = { name: '-', v: -1 };
      for (const cat of real) {
        const ts = rankableTiers(cat.exercises);
        const r = stationaryHonesty(0.75, N(30), SEED + 2, { sim: c.sim, cat, startTier: ts[Math.min(1, ts.length - 1)], lp });
        r0 += r.finalBelowHalfRested; t0r += r.finalBelowHalfRestedTier; f0 += r.finalBelowHalfProbe; k++;
        if (r.finalBelowHalfRested > worst.v) worst = { name: cat.name, v: r.finalBelowHalfRested };
      }
      line(`| ${c.name} | ${gain} | ${pct(r0 / k)}${tgt(r0 / k)} | ${pct(t0r / k)} | ${pct(f0 / k)} | ${worst.name} ${pct(worst.v)} |`);
    }
  }
}

if (want('1g')) {
  line('\n## 1g. The guard as a repeated test (unchanged since v18; fixed true probe-band p, 2 checks a day, a new cell every 6 checks; tested after every check; 4000 streams). "ever" = P(passed at any test up to n).');
  const ns = [24, 48, 96];
  const v17g = RANK_GUARDED_V17.tierGuard as TierGuard;
  const guards: [string, TierGuard][] = [['W1 P 0.9 (v17)', v17g], ['DEFAULT v20 = v18 (alpha spending n0 24)', g]];
  line(`| true p | guard | single at n = ${ns.join(' / ')} | ever by n = ${ns.join(' / ')} |`);
  line('|---|---|---|---|');
  for (const p of [0.4, 0.45, 0.5, 0.6, 0.7]) for (const [name, gg] of guards) {
    const r = guardRepeatedTest(p, gg, N(4000), SEED + 3, ns);
    line(`| ${p} | ${name} | ${r.single.map(pct).join(' / ')} | ${r.ever.map(pct).join(' / ')} |`);
  }
}

function realStudy(name: string, sim: Partial<SimOptions>, lp: Partial<typeof ITEM_GAIN>, gain: string) {
  const tierRuns = quick ? 8 : 20;
  const climbRuns = quick ? 8 : 20;
  const combos = [[0.75, 3], [0.75, 5], [0.85, 3], [0.85, 5]] as const;
  const pooled = combos.map(() => [] as number[]);
  const perArea: string[] = [];
  let longest = { area: '-', from: null as number | null, to: 0, median: 0 };
  for (const cat of real) {
    const out: string[] = [];
    let al = { from: null as number | null, to: 0, median: 0 };
    combos.forEach(([pn, dpw], i) => {
      const tt = daysPerTier(cat, pn, dpw, tierRuns, SEED + 30, 240, lp, {}, 'V1', sim);
      const all = tt.flatMap((t) => t.days);
      pooled[i].push(...all);
      out.push(`${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
      if (i === 0) for (const t of tt) if (t.median > al.median) al = { from: t.from, to: t.to, median: t.median };
    });
    if (al.median > longest.median) longest = { area: cat.name, ...al };
    const c = climb(cat, climbRuns, SEED + 60, 365, { ...STEADY_LEARNER(), ...lp }, {}, 'V1', sim);
    const rp = (x: number | null) => (x === null ? 'none' : `T${x}`);
    perArea.push(`| ${cat.name}${cat.tempo ? '' : ' (fixed)'} | ${out.join(' | ')} | ${rp(al.from)} → T${al.to}: ${al.median} | ${c.stalls} / ${climbRuns} | ${c.worstStall} | ${pct(c.reachedAll)} | ${pct(c.rankUpBelowHalf)} |`);
  }
  line(`\n### ${name}, item gain ${gain}`);
  line('| area | p 0.75, 3 d/wk | p 0.75, 5 d/wk | p 0.85, 3 d/wk | p 0.85, 5 d/wk | longest median transition | stalls >= 42 d | longest stall | climbs reaching the top | rises at tier p < 0.5 |');
  line('|---|---|---|---|---|---|---|---|---|---|');
  for (const s of perArea) line(s);
  line(`| **pooled** | ${pooled.map((p) => `${quantile(p, 0.5)} / ${Math.round(quantile(p, 0.9))}`).join(' | ')} | ${longest.area} ${longest.from === null ? 'none' : `T${longest.from}`} → T${longest.to}: ${longest.median} | | | | |`);
}

if (want('1b')) {
  line('\n## 1b. Improving learners, real catalogue (13 areas): days per tier (fixed ability, 20 runs per transition, seed + 30), climbs (steady learner, 20 per area, 365 days, seed + 60), stalls');
  realStudy(NAME_DEF, {}, {}, '0');
  realStudy(NAME_DEF, {}, ITEM_GAIN, '0.3 / 10 takes');
}

if (want('k')) {
  line('\n## K. Keyless and few-key catalogues: rotation-only climbs (steady learner, 365 days, 20 climbs, seed 4242)');
  line('| catalogue | rule | reach the top tier | reach T5 (median day) | stalls >= 42 d | longest stall | rises at tier p < 0.5 |');
  line('|---|---|---|---|---|---|---|');
  for (const cat of [keyless3, keyless2, keylessReal, oneKey, twoKey]) for (const c of DEF_ONLY) {
    const r = climb(cat, N(20), 4242, 365, STEADY_LEARNER(), {}, 'V1', c.sim);
    line(`| ${cat.name} | ${c.name} | ${pct(r.reachedAll)} | ${pct(r.reachedTarget)} (${r.medianDaysToTarget}) | ${r.stalls} / ${N(20)} | ${r.worstStall} | ${pct(r.rankUpBelowHalf)} |`);
  }
  line('\nStationary learners in keyless-3 (60 learners): PRIMARY | rested cell-averaged | SECONDARY at p 0.5 / p 0.75 / p 0.75 with gain');
  line('| rule | p 0.5 | p 0.75 | p 0.75, item gain |');
  line('|---|---|---|---|');
  for (const c of DEF_ONLY) {
    const a = stationaryHonesty(0.5, N(60), SEED + 4, { cat: keyless3, sim: c.sim });
    const b = stationaryHonesty(0.75, N(60), SEED + 4, { cat: keyless3, sim: c.sim });
    const d = stationaryHonesty(0.75, N(60), SEED + 4, { cat: keyless3, sim: c.sim, lp: ITEM_GAIN });
    line(`| ${c.name} | ${honesty(a)} | ${honesty(b)} | ${honesty(d)} |`);
  }
}

if (want('d')) {
  line('\n## D. Learners who choose the day for cold checks, under the owner\'s 10 % gate (H19): stationary, synthetic catalogue, 200 learners per row, seed + 5');
  line('Pickers act on their WORST days (day effect below the q quantile): senseSkipQ plays the first item, then leaves; absentQ practises other areas but never opens this one (it was in the day\'s plan); appAbsentQ does not practise at all on those days (nothing offered: the stated limitation).');
  line('Honest deviators: quitter = leaves after the first item on a random 20 % of days; skipper = leaves the planned area out on a random 20 % of days; careless = warms up first on a random 20 % of days. Per learner: final rank median / p90; PRIMARY (± its standard error).');
  if (header) line('| rules | learner | p 0.5 | p 0.75 | p 0.85 | skipped / unplayed due checks per learner |');
  if (header) line('|---|---|---|---|---|---|');
  const learners: [string, DayPicker | undefined, number][] = [['honest', undefined, 0], ['quitter', 'quitter', 0], ['skipper', 'skipper', 0], ['careless', 'careless', 0], ['warmFirst (every bad day)', 'warmFirst', 0], ['senseSkip (every bad day)', 'senseSkip', 0],
    ['senseSkipQ 18 %', 'senseSkipQ', 0.18], ['absentQ 18 %', 'absentQ', 0.18], ['senseSkipQ 9 %', 'senseSkipQ', 0.09], ['absentQ 9 %', 'absentQ', 0.09], ['senseSkipQ 5 %', 'senseSkipQ', 0.05], ['absentQ 5 %', 'absentQ', 0.05], ['appAbsentQ 18 % (limitation)', 'appAbsentQ', 0.18]];
  const n = N(200);
  const rules: [string, Partial<SimOptions>][] = [[`${NAME_DEF} (gate 10 %)`, {}]];
  for (const [ri, [rn, sim]] of rules.entries()) for (const [li, [ln, dp, q]] of learners.entries()) {
    if (!inPart(ri * 2 + (li < 6 ? 0 : 1))) continue;
    const s = [0.5, 0.75, 0.85].map((p) => stationaryHonesty(p, n, SEED + 5, { sim: { ...sim, dayPicker: dp, pickRate: q || undefined } }));
    const se = (x: number) => Math.sqrt((x * (1 - x)) / n);
    line(`| ${rn} | ${ln} | ${s.map((r) => `T${r.finalRankMedian} / T${+r.finalRankP90.toFixed(1)}; ${pct(r.finalBelowHalfRested)} ± ${pct(se(r.finalBelowHalfRested))}`).join(' | ')} | ${s[1].skipsPerLearner.toFixed(0)} |`);
  }
  if (inPart(4)) {
    line('\nDays per tier (fixed ability p 0.75 at the next tier, 3 d/wk, 13 real areas, 8 runs per transition, seed + 32): median / p90');
    for (const [rn, sim] of rules) for (const [ln, dp] of [['honest', undefined], ['quitter', 'quitter'], ['skipper', 'skipper'], ['careless', 'careless']] as [string, DayPicker | undefined][]) {
      const all: number[] = [];
      for (const cat of real) for (const t of daysPerTier(cat, 0.75, 3, N(8), SEED + 32, 240, {}, {}, 'V1', { ...sim, dayPicker: dp })) all.push(...t.days);
      line(`- ${rn}, ${ln}: ${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
    }
  }
}

if (want('e')) {
  line('\n## E. Coldness per exercise (the round 19 #3 cheat): learners whose sibling keys transfer warmth within 1 h (probability t), stationary, synthetic catalogue, 100 learners, seed + 5');
  line('| rule | transfer t | item gain | p 0.5: rank; primary | p 0.75 | p 0.85 |');
  line('|---|---|---|---|---|---|');
  const rules: [string, Partial<SimOptions>][] = [[`${NAME_DEF} (per exercise, cold check first)`, {}], [`${NAME_V18} (per exercise)`, V18], ['v20 with coldness per cell (v17 rule)', { planner: { exerciseCold: false } }]];
  for (const [rn, sim] of rules) for (const [t, lp, gain] of [[0, {}, '0'], [0.5, {}, '0'], [1, {}, '0'], [0, ITEM_GAIN, 'gain'], [1, ITEM_GAIN, 'gain']] as const) {
    const s = [0.5, 0.75, 0.85].map((p) => stationaryHonesty(p, N(100), SEED + 5, { sim: { ...sim, siblingTransfer: t }, lp }));
    line(`| ${rn} | ${t} | ${gain} | ${s.map((r) => `T${r.finalRankMedian}; ${pct(r.finalBelowHalfRested)}`).join(' | ')} |`);
  }
}

if (want('2')) {
  line('\n## 2. Look supply and current form (rank R = T3 placed, fixed ability; 60-day burn-in, 90-day window; 200 learners per row; default supply)');
  line('| rule | tier p at R | d/wk | looks / 90 d (share from reviews) | wrong demotion / 90 d (window; tier t; cells) | any slump | 80 % coverage vs tier: n_eff / naive |');
  line('|---|---|---|---|---|---|---|');
  for (const c of DEF_ONLY) for (const p of [0.75, 0.85]) for (const dpw of [3, 5]) {
    const r = wrongDemotion(p, N(200), SEED + 40, { dpw, sim: c.sim });
    line(`| ${c.name} | ${p} | ${dpw} | ${r.looksPer90.toFixed(0)} (${pct(r.reviewShare)}) | ${pct(r.wrongRateWindow)}; ${pct(r.wrongRateTier)}; ${pct(r.wrongRate)} ${r.wrongRateWindow < 0.05 ? 'PASS' : 'FAIL'} | ${pct(r.anySlump)} | ${pct(r.tierCoverage)} / ${pct(r.naiveTierCoverage)} |`);
  }
  line('\nRe-promotion after a 4-week dip of −3 logits (p 0.85 at R = T3, 4 d/wk; 200 learners)');
  line('| rule | slumped | (a) back at pre-dip form within 120 d; median / p90 | (c) back at the true tier; median / p90 |');
  line('|---|---|---|---|');
  for (const c of DEF_ONLY) {
    const r = repromotion(N(200), SEED + 50, { sim: c.sim });
    line(`| ${c.name} | ${pct(r.slumped)} | ${pct(r.recovered)}; ${r.medianDays} / ${+r.p90Days.toFixed(1)} | ${pct(r.recoveredTrue)}; ${r.medianDaysTrue} / ${+r.p90DaysTrue.toFixed(1)} |`);
  }
}

if (want('3')) {
  const GRID = [0, 0.08, 0.1, 0.2, 0.3];
  line('\n## 3. Calibration (tier estimand), rho_c grid evaluation only; 120 learners per cell, pooled over p 0.75 / 0.85 x 3 / 5 d/wk; v20 default');
  let k = 0, nt = 0, tb = 0, tr = 0;
  const acc = GRID.map(() => 0);
  const per: string[] = [];
  for (const p of [0.75, 0.85]) for (const dpw of [3, 5]) {
    const r = wrongDemotion(p, N(120), SEED + 60, { dpw, sim: { calibRhoC: GRID } });
    r.grid.forEach((x, i) => (acc[i] += x.tierCoverage));
    nt += r.naiveTierCoverage; tb += r.tierBias; tr += r.tierRmse; k++;
    per.push(`p ${p}, ${dpw} d/wk: ${pct(r.grid[GRID.indexOf(0.2)].tierCoverage)}`);
  }
  line(`| naive | ${GRID.map((x) => `rho_c ${x}`).join(' | ')} |`);
  line(`|---|${GRID.map(() => '---').join('|')}|`);
  line(`| ${pct(nt / k)} | ${acc.map((a) => pct(a / k)).join(' | ')} |`);
  line(`- bias ${(tb / k).toFixed(3)}, RMSE ${(tr / k).toFixed(3)}; per cell at rho_c 0.20 (target >= 80 %): ${per.join('; ')}.`);
}

const h10Row = (cat: AreaCatalogue, name: string, sim: Partial<SimOptions>, lp: object, realArea: boolean, runs = 60) => {
  const r = h10Study(name, N(runs), SEED + 90, { h10: { ...H10_ON, ...sim.h10, tempo: cat.tempo }, cat, sim, lp });
  return { r, ok: h10Ok(cat, r.flatSlope, r.meanLag, realArea) && r.overCap === 0 && r.targetFell === 0 };
};
const overRow = (cat: AreaCatalogue, p: number, sim: Partial<SimOptions>) => h10Overshoot(p, N(60), SEED + 91, { cat, sim: { ...sim, h10: { ...H10_ON, ...sim.h10, tempo: cat.tempo } } });

if (want('4')) {
  line('\n## 4. H10 (H17 targets): synthetic areas from T0 (tier p 0.6, +0.15 tiers / practice hour, 280 days, 60 learners); plateaued learners (rate 0, p at T2, last 90 of 365 days)');
  line('Targets: tempo areas slope >= 0.7; synthetic fixed-tempo slope >= 0.6 with mean lag within ± 0.5; no offer above the + 2 cap; no target fall (non-exempt); plateaued: offered probe-band p >= 0.35, hopeless days <= 35 %.');
  line('| area | rule | flat-rank slope | mean lag | target fell | days above cap | plateau p 0.5: offered p; hopeless | plateau p 0.75: offered p; hopeless |');
  line('|---|---|---|---|---|---|---|---|');
  for (const cat of [defaultCatalogue(), fixedSyn]) for (const c of DEF_ONLY) {
    const { r, ok } = h10Row(cat, c.name, c.sim, {}, false);
    const o = [0.5, 0.75].map((p) => overRow(cat, p, c.sim));
    const oo = (x: typeof o[0]) => `${x.pProbe.toFixed(2)}; ${pct(x.hopeless)}${x.pProbe >= 0.35 && x.hopeless <= 0.35 ? ' PASS' : ' FAIL'}`;
    line(`| ${cat.name} | ${c.name} | ${r.flatSlope.toFixed(2)}${ok ? ' PASS' : ' FAIL'} | ${r.meanLag.toFixed(2)} | ${pct(r.targetFell)} | ${r.overCap} | ${oo(o[0])} | ${oo(o[1])} |`);
  }
}

if (want('4r')) {
  line('\n## 4r. H10 on the 13 real areas. SCORED from a gap of 1 tier below each area\'s first non-empty tier (the widest gap the §1.7a opening rule allows; areas whose first tier is T0 from T0); from the first tier reported. Learners start at p 0.6 one tier below the first tier; under the v20 opening rule the area opens (and offers, and is scored) once that tier reaches p 0.75; the v19 rows open it on day 0. Targets: tempo slope >= 0.7; the two harmony areas slope >= 0.55 with lag ± 0.6 (H20).');
  line('Plateaued learners in the fixed-tempo real areas: the section 4 set-up (rate 0, tier p 0.5 / 0.75 at T2, last 90 of 365 days).');
  line('| area (first tier) | rule | start | flat-rank slope | mean lag | target fell | days above cap | plateau p 0.5: offered p; hopeless | plateau p 0.75 |');
  line('|---|---|---|---|---|---|---|---|---|');
  for (const cat of real) {
    for (const c of CONFIGS) {
      const first = rankableTiers(cat.exercises)[0];
      for (const gap of first > 0 ? [1, 0] : [0]) {
        const lp = { theta0: thetaForP(0.6, first - gap, { ...STEADY_LEARNER(), rate: 0.15 }) };
        const { r, ok } = h10Row(cat, c.name, c.sim, lp, true);
        const scored = gap === 1 || first === 0;
        let plat = ' | ';
        if (scored && !cat.tempo) {
          const o = [0.5, 0.75].map((p) => overRow(cat, p, c.sim));
          plat = o.map((x) => `${x.pProbe.toFixed(3)}; ${pct(x.hopeless)}${x.pProbe >= 0.35 && x.hopeless <= 0.35 ? ' PASS' : ' FAIL'}`).join(' | ');
        }
        line(`| ${cat.name} (T${first})${cat.tempo ? '' : ' fixed'} | ${c.name} | ${gap ? 'gap 1' : first ? 'first tier' : 'T0'} | ${r.flatSlope.toFixed(2)}${scored ? (ok ? ' PASS' : ' FAIL') : ' (reported)'} | ${r.meanLag.toFixed(2)} | ${pct(r.targetFell)} | ${r.overCap} | ${plat} |`);
      }
    }
  }
  line('\npiano/arpeggios (a TEMPO area, target >= 0.7; H20 does not apply to it) at the scored gap of 1, on INDEPENDENT larger samples (seed + 190, + 290; the 60 learners above are seed + 90):');
  const pa = real.find((c) => c.name === 'piano/arpeggios')!;
  const first = rankableTiers(pa.exercises)[0];
  const lp = { theta0: thetaForP(0.6, first - 1, { ...STEADY_LEARNER(), rate: 0.15 }) };
  for (const c of CONFIGS) for (const sd of [190, 290]) {
    const r = h10Study(c.name, N(180), SEED + sd, { h10: { ...H10_ON, ...c.sim.h10, tempo: pa.tempo }, cat: pa, sim: c.sim, lp });
    line(`- ${c.name}, 180 learners, seed + ${sd}: slope ${r.flatSlope.toFixed(3)} ${r.flatSlope >= 0.7 ? 'PASS' : 'FAIL'} (lag ${r.meanLag.toFixed(2)})`);
  }
}

if (want('4x')) {
  line('\n## 4x. H10 slopes on a larger sample (seed + 90; the 60-learner rows are the section 4 / 4r set-up): the synthetic tempo area from T0, the real tempo areas closest to 0.7 at the scored gap of 1; with the look-first candidate (not adopted)');
  const R4: [string, Partial<SimOptions>][] = [...CONFIGS.map((c) => [c.name, c.sim] as [string, Partial<SimOptions>])];
  for (const [name, cat, realArea] of [['synthetic (tempo)', defaultCatalogue(), false], ...['guitar/independence', 'piano/line-jazz'].map((n) => [n, real.find((c) => c.name === n)!, true])] as [string, AreaCatalogue, boolean][]) {
    const first = rankableTiers(cat.exercises)[0];
    const lp = realArea ? { theta0: thetaForP(0.6, first - 1, { ...STEADY_LEARNER(), rate: 0.15 }) } : {};
    for (const [rn, sim] of realArea ? R4 : R4.slice(0, 1)) {
      const out: string[] = [];
      for (const runs of [60, 180]) {
        const { r, ok } = h10Row(cat, rn, sim, lp, realArea, runs);
        out.push(`${N(runs)} learners ${r.flatSlope.toFixed(3)} ${ok ? 'PASS' : 'FAIL'} (lag ${r.meanLag.toFixed(2)})`);
      }
      line(`- ${name}, ${rn}: ${out.join('; ')}`);
    }
  }
}

if (want('5')) {
  line('\n## 5. Placement (§1.3), gaming and minor rules. Tempo rows: improving learners (rate 0.05); fixed-tempo and reading rows: stationary (rate 0).');
  if (inPart(0)) {
    const c0 = placementRun(0, true, N(200), SEED + 70);
    const c2 = placementRun(2, true, N(200), SEED + 70);
    const ce = placementRun(3, true, N(200), SEED + 71, { trueAt: 2 });
    line(`- ${NAME_DEF}, tempo area (improving): correctly placed corrected ${pct(c0.corrected)} ${c0.corrected === 0 ? 'PASS' : 'FAIL'}; +2 corrected ${pct(c2.corrected)} (median first drop day ${c2.medianFirstDrop}); placed on an empty tier (+3, true T2) corrected ${pct(ce.corrected)}.`);
    const gm = gamingOneExercise(N(50), SEED);
    line(`- Rank-gaming guard (one exercise, a new key every session, 180 days): ${gm.every((r) => r === null) ? 'rank none in every run PASS' : 'FAIL'}.`);
    const s2 = syntheticCatalogue('x', [3, 3], 12);
    line(`- Guard minimum: three T0 passes and no counting checks → rank ${updateRankHW(s2.exercises, [0, 1, 2].map((i) => ({ exerciseId: `x:T0:${i}`, tier: 0, key: i, at: 0 })), 0, null, RANK_GUARDED, [])}.`);
  }
  line('\nThe non-tempo placement correction at a large sample: 8 × 300 correctly placed fixed-tempo learners (seeds + 70, + 170, … + 770), 2 × 300 placed + 2 (seeds + 70, + 170), 300 placed + 1 (seed + 70), the reading area 300 correctly placed and 300 placed + 2 (seed + 70); all stationary:');
  const RULES5: [string, Partial<SimOptions>, NonTempoMode][] = [
    [`**${NAME_DEF}: N1L** (>= 24 attempts on >= 8 offered days, clean share < 30 %; H21)`, {}, 'N1L'],
    ['N1 (the v19 rule: >= 12 on >= 4)', {}, 'N1'],
    ['N1L + fast path, share <= 15 % on >= 12 attempts / >= 4 days (reviewer, measured only)', {}, 'N1LF15'],
    ['N1L + fast path, share <= 10 % on >= 12 attempts / >= 4 days (reviewer, measured only)', {}, 'N1LF10'],
  ];
  for (const [ri, [rn, sim, mode]] of RULES5.entries()) {
    if (!inPart(ri + 1)) continue;
    let k = 0;
    const per: number[] = [];
    for (let s = 70; s <= 770; s += 100) {
      const f = placementRun(0, false, N(300), SEED + s, { rate: 0, fixedTempoSim: true, sim, mode });
      const x = Math.round(f.corrected * N(300));
      per.push(x);
      k += x;
    }
    const p2 = [70, 170].map((s) => placementRun(2, false, N(300), SEED + s, { rate: 0, fixedTempoSim: true, sim, mode }));
    const p1 = placementRun(1, false, N(300), SEED + 70, { rate: 0, fixedTempoSim: true, sim, mode });
    const rd = [0, 2].map((off) => placementRun(off, false, N(300), SEED + 70, { rate: 0, mode }).corrected);
    // S5: the over-placement cost (placed + 2, true T1 at p 0.75, 300 learners, seed + 70, the first 40 days): practice days
    // and hopeless practice days (offered probe-band p < 0.3) before the first drop (or day 40), per learner.
    const L = { ...DEFAULT_LEARNER, rate: 0, theta0: thetaForP(0.75, 1, { ...DEFAULT_LEARNER, rate: 0 }) };
    let pd = 0, hd = 0, days40 = 0, hop40 = 0, pOff = 0;
    for (let r = 0; r < N(300); r++) {
      const res = simulate({ ...sim, catalogue: syntheticCatalogue('fixed-tempo', [3, 3, 3, 3, 3, 3, 3, 3], 12, false), learner: L, days: 180, seed: childSeed(SEED + 70, r), placedTier: 3, nonTempoMode: mode, recordDaily: true });
      const drop = res.placementDrops.length ? res.placementDrops[0].day : Infinity;
      for (const d of res.daily) {
        if (!d.practice || !d.frontier || d.day >= 40) continue;
        days40++;
        pOff += d.frontier.pProbe;
        if (d.frontier.pProbe < 0.3) hop40++;
        if (d.day < drop) {
          pd++;
          if (d.frontier.pProbe < 0.3) hd++;
        }
      }
    }
    const nL = N(300);
    line(`- ${rn}: correctly placed corrected ${k} / ${8 * N(300)} (${per.join(' / ')}); +2 corrected ${p2.map((x) => pct(x.corrected)).join(' / ')} (median first drop day ${p2[0].medianFirstDrop}); +1 corrected ${pct(p1.corrected)}; reading area: correctly placed ${Math.round(rd[0] * N(300))} / ${N(300)}, +2 ${pct(rd[1])}. Placed + 2, days 0–39: practice days before the first drop ${(pd / nL).toFixed(1)}, hopeless days before it ${(hd / nL).toFixed(1)} per learner; hopeless share ${pct(hop40 / Math.max(1, days40))}; mean offered p ${(pOff / Math.max(1, days40)).toFixed(2)}`);
  }
}

if (want('6')) {
  line('\n## 6. Exercises per tier: synthetic areas with k exercises at every tier T0-T6 (12 keys), days per tier on the v20 defaults (40 runs per transition)');
  line('| exercises per tier | p 0.75, 3 d/wk | p 0.75, 5 d/wk | p 0.85, 3 d/wk | p 0.85, 5 d/wk |');
  line('|---|---|---|---|---|');
  for (const k of [2, 3, 4, 6]) {
    const cat = syntheticCatalogue(`k${k}`, [k, k, k, k, k, k, k], 12);
    const out: string[] = [];
    for (const pn of [0.75, 0.85]) for (const dpw of [3, 5]) {
      const all = daysPerTier(cat, pn, dpw, N(40), SEED + 80).flatMap((t) => (t.from === null ? [] : t.days));
      out.push(`${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
    }
    line(`| ${k} | ${out.join(' | ')} |`);
  }
}

void TIER_GUARD;
line(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
