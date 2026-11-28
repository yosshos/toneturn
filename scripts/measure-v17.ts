// SPEC-HOLISTIC-2 v17: the harness report on the v17 defaults, after the owner's decision of 2026-11-28 on the §17.4
// item-gain question (option 1):
// - rank certifies mastery of the tier's OWN exercises (cold passes on distinct days under V1 and the guard); transfer
//   to unseen exercises is not part of rank (measured in the reading / transfer areas and in current form);
// - the default guard = W1 (the design effect from the recency-weighted count, `weightedDeff`) at P >= 0.9, with the
//   design effect floored at 1 (v17); the v16 raw design effect at P >= 0.9 (RANK_GUARDED_RAW), the v15 P >= 0.8
//   (RANK_GUARDED_P80) and W1 at P >= 0.8 (RANK_GUARDED_W1_P80) stay selectable; confirmation probes and the other
//   structural candidates stay opt-in and are not adopted.
// Honesty metrics: PRIMARY = per learner, the final rank certified on cells the learner had not mastered (the
// recency-weighted mean probe-band p of the cells behind the guard record, with their own cell effects and item practice,
// at the rise that set the final rank, < 0.5); target <= 10 %. SECONDARY (reported, no target) = the same against a FRESH
// cell of the tier (transfer).
// Report: docs/MEASURE-V17-REPORT.txt, on the real catalogue rebuilt from the T7-T8 build (topRungs, the §1.5 areas, bass
// on 3 areas). Every number quoted in SPEC-HOLISTIC-2 v17 §1 / §9.1 / §17.4 comes from it.
// Usage: npm run measure-v17               (full precision)
//        npm run measure-v17 -- --quick    (fewer runs)
//        npm run measure-v17 -- --only=1,d (some sections: cat 1 1x 1r 1g 1b 1braw k d 2 3 4 4r 5 6)
import {
  climb, daysPerTier, rankableTiers, defaultCatalogue, gamingOneExercise, guardRepeatedTest, H10_ON, h10Overshoot, h10Study, PER_AREA_SUPPLY, placementRun, quantile, RANK_FIX, RANK_GUARDED_P80,
  RANK_GUARDED_RAW, RANK_GUARDED_W1_P80, repromotion, RHO_CELL, RHO_DAY, SHARED_SUPPLY, stationaryHonesty, STEADY_LEARNER, syntheticCatalogue, TIER_GUARD, TIER_GUARD_P80, TIER_GUARD_RAW,
  TIER_GUARD_W1_P80, updateRankHW, RANK_GUARDED, wrongDemotion, DEFAULT_LEARNER, DEFAULT_PLANNER, Learner, mulberry32, thetaForP,
  type DayPicker, type SimOptions, type SupplyOpts, type TierGuard, type AreaCatalogue, type StationaryReport,
} from '../src/engine/measure/sim';
import { perTierCounts, realCatalogues } from '../src/engine/measure/sim/realCatalogue';

const quick = process.argv.includes('--quick');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice(7).split(',')) : null;
const want = (s: string) => !only || only.has(s);
const N = (full: number) => (quick ? Math.max(8, Math.round(full / 5)) : full);
const SEED = 20261127;
const pct = (x: number) => `${(100 * x).toFixed(1)} %`;
const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '-');
const line = (s = '') => console.log(s);
const t0 = Date.now();
const real = [...realCatalogues('piano'), ...realCatalogues('guitar'), ...realCatalogues('bass')];
const ITEM_GAIN = { itemGain: 1.0, itemHalf: 6.7 }; // ≈ 0.3 logit per 10 takes early on, saturating at 1 logit
const RAW: Partial<SimOptions> = { rank: RANK_GUARDED_RAW };
const NAME_DEF = 'DEFAULT v17 (W1, P 0.9)';
const NAME_RAW = 'v16 (raw deff, P 0.9)';
const CONFIGS: { name: string; sim: Partial<SimOptions> }[] = [
  { name: NAME_DEF, sim: {} },
  { name: NAME_RAW, sim: RAW },
  { name: 'W1, P 0.8 (variant)', sim: { rank: RANK_GUARDED_W1_P80 } },
  { name: 'v15 (raw deff, P 0.8)', sim: { rank: RANK_GUARDED_P80 } },
  { name: 'ungated H8 (RANK_FIX)', sim: { rank: RANK_FIX } },
];
const keyless3 = syntheticCatalogue('keyless-3', [3, 3, 3, 3, 3, 3, 3], 0, false);
const keyless2 = syntheticCatalogue('keyless-2', [2, 2, 2, 2, 2, 2, 2], 0, false);
const keylessReal = syntheticCatalogue('keyless-real-ish (tempo)', [3, 4, 2, 3, 0, 2, 2], 0, true);
const oneKey = syntheticCatalogue('1-key-3', [3, 3, 3, 3, 3, 3, 3], 1, true);
const twoKey = syntheticCatalogue('2-key-2', [2, 2, 2, 2, 2, 2, 2], 2, true);
const fixedSyn: AreaCatalogue = { ...defaultCatalogue(), name: 'synthetic fixed-tempo', tempo: false };
const tgt = (x: number) => (x <= 0.1 ? ' PASS' : ' FAIL');
/** primary (rested cells, at the final rise) / rested, cell effects averaged / secondary (fresh cell) */
const honesty = (r: StationaryReport) => `${pct(r.finalBelowHalfRested)} | ${pct(r.finalBelowHalfRestedTier)} | ${pct(r.finalBelowHalfProbe)}`;

line(`# Measurement harness report, SPEC-HOLISTIC-2 v17 defaults${quick ? ' — QUICK' : ''}`);
line(`seed ${SEED}. Defaults: item pass V1 (+ a pending pair expires after 60 days); rank = H8 (>= 2 exercises, grouped tiers, keys = union) + tier guard G with W1 (bar ${TIER_GUARD.bar}, P >= ${TIER_GUARD.conf}, half-life ${TIER_GUARD.halfLife} checks, >= ${TIER_GUARD.minChecks} checks,`);
line(`    design effect from the recency-weighted count: m_d = Σw / days, m_c = Σw / cells, floored at 1; the guard reserve); warm-first skips always misses (H15); unplayed due checks misses only while the skip share over ${DEFAULT_PLANNER.skipWindowDays} days > ${DEFAULT_PLANNER.skipShareMax};`);
line('v17 (owner 2026-11-28, §17.4 item-gain question, option 1): rank certifies mastery of the tier\'s own exercises; transfer to unseen exercises is measured elsewhere (reading / transfer areas, current form).');
line('    Variants beside the default on the same seeds: v16 = raw-count design effect at P 0.9 (RANK_GUARDED_RAW); W1 at P 0.8 (RANK_GUARDED_W1_P80); v15 = raw at P 0.8 (RANK_GUARDED_P80); ungated H8 (RANK_FIX).');
line(`H10 in full (evidence readiness, content edge capped at the entered top, struggle step-down at probe-band p < ${H10_ON.struggleP} over ${H10_ON.struggleDays} days, lifts at >= ${H10_ON.recoverP}); current form rho_d ${RHO_DAY}, rho_c ${RHO_CELL};`);
line(`supply = ${SHARED_SUPPLY.sessionCap} slots per session shared by ${SHARED_SUPPLY.areas} areas + FSRS-review looks (<= ${SHARED_SUPPLY.reviewsPerSession} per session per area); N1 over all cells at placedTier. Learners: day SD 0.8, cell SD 0.7 (logit), beta 1.2 logit per tier, warm +0.8 logit.`);
line('HONESTY (v17): PRIMARY = per learner, the final (permanent) rank was certified on cells the learner had not mastered: the recency-weighted mean probe-band p of the cells behind the guard record at lo … t');
line('    (each cell\'s own cold p: its cell effect and its item practice included), at the rise that set the final rank, is < 0.5. Target <= 10 % (p 0.5 and 0.75, with and without item gain).');
line('    "rested, cell-averaged" = the same with the cells\' cell effects averaged out (tier p after each cell\'s practice). SECONDARY (reported, no target) = the final rank\'s tier at probe-band p < 0.5 on a FRESH cell (transfer).');
line('Probe band = 0.95 x target in tempo areas, the fixed tempo in fixed-tempo areas. Real catalogue: rebuilt from the T7-T8 build (topRungs, the §1.5 areas, bass on 3 areas); every real area is a tempo area in this build.');

if (want('cat')) {
  line('\n## C. The real catalogue (exercises per tier T0 … top, 12 keys each)');
  for (const c of real) line(`- ${c.name}${c.tempo ? '' : ' (fixed-tempo)'}: ${perTierCounts(c).join(' ')}`);
}

if (want('1')) {
  line('\n## 1. Stationary-learner honesty: rate 0, from scratch (placedTier 0, rank none), 365 days, 4 d/wk, synthetic catalogue (tempo area; 100 learners per row)');
  line('Start tier T2. PER LEARNER shares. Target (§9.1, v17): primary <= 10 % at p 0.5 and 0.75, with and without item gain.');
  line('| rule | item gain | tier p at T2 | final rank median / p90 | PRIMARY: rested cells p < 0.5 | rested, cell-averaged | SECONDARY: fresh cell p < 0.5 | median rested p | per rise: fresh cell |');
  line('|---|---|---|---|---|---|---|---|---|');
  for (const c of CONFIGS) {
    for (const [lp, gain] of [[{}, '0'], [ITEM_GAIN, '0.3 / 10 takes']] as const) {
      for (const p of [0.5, 0.75, 0.85]) {
        const r = stationaryHonesty(p, N(100), SEED + 1, { sim: c.sim, lp });
        const t = p <= 0.75 ? tgt(r.finalBelowHalfRested) : '';
        line(`| ${c.name} | ${gain} | ${p} | T${r.finalRankMedian} / T${+r.finalRankP90.toFixed(2)} | ${pct(r.finalBelowHalfRested)}${t} | ${pct(r.finalBelowHalfRestedTier)} | ${pct(r.finalBelowHalfProbe)} | ${f2(r.restedMedian)} | ${pct(r.risesBelowHalfProbe)} |`);
      }
    }
  }
  const L = { ...DEFAULT_LEARNER, rate: 0 };
  const lines: string[] = [];
  for (const p of [0.5, 0.75, 0.85]) {
    L.theta0 = thetaForP(p, 2, L);
    const lr = new Learner(L, mulberry32(1));
    lines.push(`p ${p}: ${[2, 3, 4].map((t) => `T${t} ${lr.trueTierP(t).toFixed(2)} / ${lr.trueTierP(t, 0, 0.95).toFixed(2)}`).join('; ')}`);
  }
  line(`\nThe learners' tiers, fresh-cell p at target / at 0.95 x target: ${lines.join(' | ')}.`);
}

if (want('1r')) {
  line('\n## 1r. Stationary-learner honesty on the 13 real areas (p 0.75 at each area\'s 2nd non-empty tier; 30 learners per area; 365 days, 4 d/wk)');
  line('Per learner: PRIMARY (rested cells) | rested, cell-averaged | SECONDARY (fresh cell). Pooled over the areas of an instrument and over all 13.');
  line('| rule | item gain | piano (5) | guitar (5) | bass (3) | all 13: primary | all 13: rested cell-averaged | all 13: fresh cell | worst area on the primary |');
  line('|---|---|---|---|---|---|---|---|---|');
  for (const c of CONFIGS.slice(0, 2)) {
    for (const [lp, gain] of [[{}, '0'], [ITEM_GAIN, '0.3 / 10 takes']] as const) {
      const acc: Record<string, { r: number; t: number; f: number; n: number }> = {};
      let worst = { name: '-', v: -1 };
      for (const cat of real) {
        const ts = [...new Set(cat.exercises.map((e) => e.tier))].sort((a, b) => a - b);
        const r = stationaryHonesty(0.75, N(30), SEED + 2, { sim: c.sim, cat, startTier: ts[Math.min(1, ts.length - 1)], lp });
        for (const k of [cat.name.split('/')[0], 'all']) {
          acc[k] ??= { r: 0, t: 0, f: 0, n: 0 };
          acc[k].r += r.finalBelowHalfRested; acc[k].t += r.finalBelowHalfRestedTier; acc[k].f += r.finalBelowHalfProbe; acc[k].n++;
        }
        if (r.finalBelowHalfRested > worst.v) worst = { name: cat.name, v: r.finalBelowHalfRested };
      }
      const s = (k: string) => `${pct(acc[k].r / acc[k].n)} / ${pct(acc[k].f / acc[k].n)}`;
      line(`| ${c.name} | ${gain} | ${s('piano')} | ${s('guitar')} | ${s('bass')} | ${pct(acc.all.r / acc.all.n)}${tgt(acc.all.r / acc.all.n)} | ${pct(acc.all.t / acc.all.n)} | ${pct(acc.all.f / acc.all.n)} | ${worst.name} ${pct(worst.v)} |`);
    }
  }
  line('(piano / guitar / bass columns: primary / secondary)');
}

if (want('1x')) {
  line('\n## 1x. The primary with item gain at a larger sample: 300 learners per row on new seeds (seed + 101), synthetic catalogue, same set-up as section 1');
  line('Per learner, PRIMARY = final rank rests on cells at rested p < 0.5; standard error = sqrt(p (1 - p) / n); the 95 % interval = ± 1.96 SE.');
  line('| rule | item gain | tier p at T2 | n | PRIMARY | SE | 95 % interval | secondary (fresh cell) |');
  line('|---|---|---|---|---|---|---|---|');
  const n = N(300);
  for (const p of [0.5, 0.75]) {
    const r = stationaryHonesty(p, n, SEED + 101, { lp: ITEM_GAIN });
    const se = Math.sqrt((r.finalBelowHalfRested * (1 - r.finalBelowHalfRested)) / n);
    line(`| ${NAME_DEF} | 0.3 / 10 takes | ${p} | ${n} | ${pct(r.finalBelowHalfRested)}${tgt(r.finalBelowHalfRested)} | ${pct(se)} | ${pct(Math.max(0, r.finalBelowHalfRested - 1.96 * se))} – ${pct(r.finalBelowHalfRested + 1.96 * se)} | ${pct(r.finalBelowHalfProbe)} |`);
  }
}

if (want('1g')) {
  line('\n## 1g. The guard as a repeated test: a stream of counting checks at a fixed true probe-band p (day / cell SD 0.8 / 0.7, 2 checks a day, a new cell every 6 checks), the guard tested after every check; 4000 streams per row');
  line('"single" = P(the guard passes at the one test after n checks); "ever" = P(it has passed at any test up to n) — what a high-water rank sees. Here the cells ARE the estimand (no item gain), so this is the primary metric\'s repeated-test component.');
  const ns = [12, 24, 48, 96];
  const guards: [string, TierGuard][] = [['W1 P 0.9 (v17 default)', TIER_GUARD], ['raw P 0.9 (v16)', TIER_GUARD_RAW], ['W1 P 0.8', TIER_GUARD_W1_P80], ['raw P 0.8 (v15)', TIER_GUARD_P80]];
  line(`| true p | guard | single at n = ${ns.join(' / ')} | ever by n = ${ns.join(' / ')} |`);
  line('|---|---|---|---|');
  for (const p of [0.3, 0.4, 0.45, 0.5, 0.6, 0.7]) {
    for (const [name, g] of guards) {
      const r = guardRepeatedTest(p, g, N(4000), SEED + 3, ns);
      line(`| ${p} | ${name} | ${r.single.map(pct).join(' / ')} | ${r.ever.map(pct).join(' / ')} |`);
    }
  }
}

/** Days per tier (per area and pooled), the longest median transition, and climbs (stalls) on the real areas. */
function realStudy(name: string, sim: Partial<SimOptions>, lp: Partial<typeof ITEM_GAIN>, gain: string) {
  const tierRuns = quick ? 8 : 20;
  const climbRuns = quick ? 8 : 20;
  const combos = [[0.75, 3], [0.75, 5], [0.85, 3], [0.85, 5]] as const;
  const pooled = combos.map(() => ({ all: [] as number[], reached: 0, n: 0 }));
  const perArea: string[] = [];
  let longest = { area: '-', from: null as number | null, to: 0, median: 0 };
  for (const cat of real) {
    const out: string[] = [];
    let areaLongest = { from: null as number | null, to: 0, median: 0 };
    combos.forEach(([pNext, dpw], i) => {
      const tt = daysPerTier(cat, pNext, dpw, tierRuns, SEED + 30, 240, lp, {}, 'V1', sim);
      const all = tt.flatMap((t) => t.days);
      pooled[i].all.push(...all);
      for (const t of tt) { pooled[i].reached += t.reached * t.days.length; pooled[i].n += t.days.length; }
      out.push(`${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
      if (i === 0) {
        for (const t of tt) if (t.median > areaLongest.median) areaLongest = { from: t.from, to: t.to, median: t.median };
      }
    });
    if (areaLongest.median > longest.median) longest = { area: cat.name, ...areaLongest };
    const c = climb(cat, climbRuns, SEED + 60, 365, { ...STEADY_LEARNER(), ...lp }, {}, 'V1', sim);
    const rp = (x: number | null) => (x === null ? 'none' : `T${x}`);
    perArea.push(`| ${cat.name} | ${out.join(' | ')} | ${rp(areaLongest.from)} → T${areaLongest.to}: ${areaLongest.median} | ${c.stalls} / ${climbRuns} | ${c.worstStall}${c.stalls ? ` (rank ${c.worstStallTier ?? 'none'})` : ''} | ${pct(c.reachedAll)} | ${pct(c.rankUpBelowHalf)} |`);
  }
  line(`\n### ${name}, item gain ${gain}`);
  line('Per area: days per tier median / p90 (fixed ability, true p at the next tier, from rank = placedTier = the tier below; 20 runs per transition), the longest median transition (p 0.75, 3 d/wk), climbs (steady learner, 20 per area, 365 days).');
  line('| area | p 0.75, 3 d/wk | p 0.75, 5 d/wk | p 0.85, 3 d/wk | p 0.85, 5 d/wk | longest median transition (days) | stalls >= 42 d | longest stall (days) | climbs reaching the top | rises at tier p < 0.5 |');
  line('|---|---|---|---|---|---|---|---|---|---|');
  for (const s of perArea) line(s);
  line(`| **pooled (13 areas)** | ${pooled.map((p) => `${quantile(p.all, 0.5)} / ${Math.round(quantile(p.all, 0.9))}${p.reached / p.n < 0.995 ? ` (${pct(p.reached / p.n)} within 240 d)` : ''}`).join(' | ')} | ${longest.area} ${longest.from === null ? 'none' : `T${longest.from}`} → T${longest.to}: ${longest.median} | | | | |`);
}

if (want('1b')) {
  line('\n## 1b. Improving learners, real catalogue (13 areas: piano 5, guitar 5, bass 3): days per tier, the longest median transition, stalls (target: no stall >= 42 days, every tier reached)');
  line('Climbs: steadily improving learner (cold p 0.6 at T0, +0.25 tiers per practice hour, 4 d/wk), 365 days from T0. Stall = >= 42 days at tier p >= 0.85 on the next tier without a rank rise.');
  realStudy(NAME_DEF, {}, {}, '0');
  realStudy(NAME_DEF, {}, ITEM_GAIN, '0.3 / 10 takes');
}
if (want('1braw')) {
  line('\n## 1b (variant). The same on the v16 guard (raw design effect, P 0.9), no item gain');
  realStudy(NAME_RAW, RAW, {}, '0');
}

if (want('k')) {
  line('\n## K. Areas without keys and exercises with few keys: rotation-only climbs, steadily improving learner, 365 days, 20 climbs per row (seed 4242)');
  line('| catalogue | rule | reach the top tier | reach T5 (median day) | stalls >= 42 d | longest stall | rises at tier p < 0.5 |');
  line('|---|---|---|---|---|---|---|');
  for (const cat of [keyless3, keyless2, keylessReal, oneKey, twoKey]) {
    for (const c of CONFIGS.slice(0, 4)) {
      const r = climb(cat, N(20), 4242, 365, STEADY_LEARNER(), {}, 'V1', c.sim);
      line(`| ${cat.name} | ${c.name} | ${pct(r.reachedAll)} | ${pct(r.reachedTarget)} (${r.medianDaysToTarget}) | ${r.stalls} / ${N(20)} | ${r.worstStall} | ${pct(r.rankUpBelowHalf)} |`);
    }
  }
  line('\nStationary learners in the keyless area (keyless-3, fixed-tempo; 60 learners): per learner PRIMARY (rested cells) | rested, cell-averaged | SECONDARY (fresh cell). In a keyless area every cell of the tier gets practised, so rested = the tier\'s whole material.');
  line('| rule | p 0.5: primary | rested, cell-averaged | secondary | p 0.75: primary | rested, cell-averaged | secondary | p 0.75 with item gain: primary | rested, cell-averaged | secondary |');
  line('|---|---|---|---|---|---|---|---|---|---|');
  for (const c of CONFIGS.slice(0, 4)) {
    const a = stationaryHonesty(0.5, N(60), SEED + 4, { cat: keyless3, sim: c.sim });
    const b = stationaryHonesty(0.75, N(60), SEED + 4, { cat: keyless3, sim: c.sim });
    const g = stationaryHonesty(0.75, N(60), SEED + 4, { cat: keyless3, sim: c.sim, lp: ITEM_GAIN });
    line(`| ${c.name} | ${honesty(a)} | ${honesty(b)} | ${honesty(g)} |`);
  }
  line('\nDays per tier in the keyless area (keyless-3; fixed ability, p 0.75 / 0.85 at the next tier, 3 d/wk, 30 runs per transition), median / p90:');
  for (const c of CONFIGS.slice(0, 2)) {
    const out: string[] = [];
    for (const pNext of [0.75, 0.85]) {
      const all = daysPerTier(keyless3, pNext, 3, N(30), SEED + 31, 240, {}, {}, 'V1', c.sim).flatMap((t) => (t.from === null ? [] : t.days));
      out.push(`p ${pNext}: ${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
    }
    line(`- ${c.name}: ${out.join('; ')}`);
  }
}

if (want('d')) {
  line('\n## D. Learners who choose the day for cold checks: stationary, synthetic catalogue, 60 learners per row');
  line('warmFirst = on every below-average day the learner warms each cell up first; warmFirst20 = only on the worst 20 % of days; senseSkip = on a bad day, warms up the first item, then leaves the area;');
  line('careless = honest, but warms up first on a random 20 % of days; quitter = honest, leaves the area after the first item on a random 20 % of days. Per learner: PRIMARY (rested cells) / SECONDARY (fresh cell).');
  line('| rule | learner | p 0.5: final rank median / p90; primary / secondary | p 0.75: final rank median / p90; primary / secondary | skipped due checks per learner |');
  line('|---|---|---|---|---|');
  const modes: (DayPicker | undefined)[] = [undefined, 'careless', 'quitter', 'warmFirst', 'warmFirst20', 'senseSkip'];
  const rules: [string, Partial<SimOptions>][] = [[NAME_DEF, {}], [NAME_RAW, RAW]];
  for (const [rn, sim] of rules) {
    for (const m of modes) {
      const s = [0.5, 0.75].map((p) => stationaryHonesty(p, N(60), SEED + 5, { sim: { ...sim, dayPicker: m } }));
      line(`| ${rn} | ${m ?? 'honest'} | T${s[0].finalRankMedian} / T${+s[0].finalRankP90.toFixed(2)}; ${pct(s[0].finalBelowHalfRested)} / ${pct(s[0].finalBelowHalfProbe)} | T${s[1].finalRankMedian} / T${+s[1].finalRankP90.toFixed(2)}; ${pct(s[1].finalBelowHalfRested)} / ${pct(s[1].finalBelowHalfProbe)} | ${s[1].skipsPerLearner.toFixed(0)} |`);
    }
  }
  line('\nCost to honest deviators in days per tier (fixed ability p 0.75 at the next tier, 3 d/wk, 13 real areas, 8 runs per transition): median / p90');
  for (const [rn, sim] of rules) {
    for (const m of [undefined, 'careless', 'quitter'] as (DayPicker | undefined)[]) {
      const all: number[] = [];
      for (const cat of real) for (const t of daysPerTier(cat, 0.75, 3, N(8), SEED + 32, 240, {}, {}, 'V1', { ...sim, dayPicker: m })) all.push(...t.days);
      line(`- ${rn}, ${m ?? 'honest'}: ${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
    }
  }
}

const SUPPLIES: { name: string; s: Partial<SupplyOpts> }[] = [
  { name: 'DEFAULT: 3 slots/session over 4 areas + FSRS reviews (<= 2/session/area)', s: SHARED_SUPPLY },
  { name: 'shared 3 over 4 areas, no reviews', s: { ...SHARED_SUPPLY, reviews: false } },
  { name: 'v13 harness: 2 slots/session for this area, no reviews', s: PER_AREA_SUPPLY },
];
const GRID = [0, 0.05, 0.08, 0.1, 0.15, 0.2, 0.3];

if (want('2')) {
  line('\n## 2. Look supply and current form (rank R = T3 placed, fixed ability; 60-day burn-in, 90-day window; 200 learners per row)');
  line('Wrong demotion = a slump while the truth >= 0.75 ("window" = mean fresh-cell p over the decision window\'s own looks; "tier t" = the tier left only; "cells" = the passed cells). Target < 5 %, judged on the window estimand.');
  line('| supply | rank rule | tier p at R | d/wk | looks / 90 d (share from reviews) | wrong demotion / 90 d (window; tier t; cells) | any slump | 80 % coverage vs tier: n_eff / naive |');
  line('|---|---|---|---|---|---|---|---|');
  const rows: [string, Partial<SupplyOpts>, string, Partial<SimOptions>][] = [
    ...SUPPLIES.map((sp) => [sp.name, sp.s, NAME_DEF, {}] as [string, Partial<SupplyOpts>, string, Partial<SimOptions>]),
    [SUPPLIES[0].name, SUPPLIES[0].s, NAME_RAW, RAW],
  ];
  for (const [name, s, rn, sim] of rows) {
    for (const p of [0.75, 0.85]) {
      for (const dpw of [3, 5]) {
        const r = wrongDemotion(p, N(200), SEED + 40, { dpw, sim: { ...sim, supply: s } });
        line(`| ${name} | ${rn} | ${p} | ${dpw} | ${r.looksPer90.toFixed(0)} (${pct(r.reviewShare)}) | ${pct(r.wrongRateWindow)}; ${pct(r.wrongRateTier)}; ${pct(r.wrongRate)} ${r.wrongRateWindow < 0.05 ? 'PASS' : 'FAIL'} | ${pct(r.anySlump)} | ${pct(r.tierCoverage)} / ${pct(r.naiveTierCoverage)} |`);
      }
    }
  }
  line('\nRe-promotion after a 4-week dip of −3 logits (tier p 0.85 at R = T3, 4 d/wk; 200 learners): (a) back at the pre-dip current form, (b) capped at the highest tier with p >= 0.6, (c) at the true tier (p >= 0.75); 120 = not back within 120 days.');
  line('| supply | rank rule | slumped in the dip | (a) back within 120 d; median / p90 | (b) | (c) |');
  line('|---|---|---|---|---|---|');
  for (const [rn, sim] of [[NAME_DEF, {}], [NAME_RAW, RAW]] as [string, Partial<SimOptions>][]) {
    const r = repromotion(N(200), SEED + 50, { sim: { ...sim, supply: SUPPLIES[0].s } });
    line(`| ${SUPPLIES[0].name} | ${rn} | ${pct(r.slumped)} | ${pct(r.recovered)}; ${r.medianDays} / ${+r.p90Days.toFixed(1)} | ${pct(r.recoveredHonest)}; ${r.medianDaysHonest} / ${+r.p90DaysHonest.toFixed(1)} | ${pct(r.recoveredTrue)}; ${r.medianDaysTrue} / ${+r.p90DaysTrue.toFixed(1)} |`);
  }
}

if (want('3')) {
  line('\n## 3. Calibration (estimand: tier p on fresh cells). Decisions use rho_c 0.20 (H12: cautious); the grid is evaluation only. 120 learners per cell, pooled over p 0.75 / 0.85 x 3 / 5 d/wk; v17 default rank.');
  line(`| estimand | naive (raw n) | ${GRID.map((g) => `rho_c ${g}`).join(' | ')} |`);
  line(`|---|---|${GRID.map(() => '---').join('|')}|`);
  const acc = GRID.map(() => ({ c: 0, t: 0 }));
  let nc = 0, nt = 0, k = 0, tb = 0, tr = 0;
  const per: string[] = [];
  for (const p of [0.75, 0.85]) {
    for (const dpw of [3, 5]) {
      const r = wrongDemotion(p, N(120), SEED + 60, { dpw, sim: { calibRhoC: GRID } });
      r.grid.forEach((g, i) => { acc[i].c += g.coverage; acc[i].t += g.tierCoverage; });
      nc += r.naiveCoverage; nt += r.naiveTierCoverage; tb += r.tierBias; tr += r.tierRmse; k++;
      per.push(`p ${p}, ${dpw} d/wk: ${pct(r.grid[GRID.indexOf(0.2)].tierCoverage)}`);
    }
  }
  line(`| tier (fresh cells) | ${pct(nt / k)} | ${acc.map((a) => pct(a.t / k)).join(' | ')} |`);
  line(`| window's own cells | ${pct(nc / k)} | ${acc.map((a) => pct(a.c / k)).join(' | ')} |`);
  line(`- Tier bias of the posterior mean ${(tb / k).toFixed(3)}, RMSE ${(tr / k).toFixed(3)}. Per cell at rho_c 0.20 (tier estimand; target >= 80 %): ${per.join('; ')}.`);
}

const H10_RULES: [string, Partial<SimOptions>][] = [[`H10 default, rank ${NAME_DEF}`, {}], [`H10 default, rank ${NAME_RAW}`, RAW]];
const h10Row = (cat: AreaCatalogue, name: string, sim: Partial<SimOptions>) => {
  const r = h10Study(name, N(60), SEED + 90, { h10: { ...H10_ON, tempo: cat.tempo }, cat, sim });
  const ok = cat.tempo ? r.flatSlope >= 0.7 : r.flatSlope >= 0.6 && Math.abs(r.meanLag) <= 0.5;
  return `| ${name} | ${r.flatSlope.toFixed(2)} ${ok ? 'PASS' : 'FAIL'} | ${r.flatWindows} | ${r.meanLag.toFixed(2)} | ${pct(r.targetFell)} | ${r.overCap} | ${r.medianDaysToTop} |`;
};

if (want('4')) {
  line('\n## 4. H10: offered challenge vs ability (targets per kind of area, H17)');
  line('Improving learners: tier p 0.6 at T0, +0.15 tiers per practice hour, 280 days, 60 learners. difficulty = content tier + ln(tempo) / ln(1.2). "flat-rank slope" = Σ Δ(offered difficulty) / Σ Δ min(θ, cap) over 4-week windows with rank flat and θ rising >= 0.1; cap = the +2 entry cap.');
  line('Targets (§9.1): tempo areas slope >= 0.7; fixed-tempo areas slope >= 0.6 with a mean lag min(θ, cap) − offer within ± 0.5 tier; no offer above the cap; no target fall in a non-exempt session.');
  for (const cat of [defaultCatalogue(), fixedSyn]) {
    line(`\n### ${cat.name} (${cat.tempo ? 'tempo' : 'fixed-tempo'})`);
    line('| rule | flat-rank slope | windows | mean lag | target fell (non-exempt) | days above the +2 cap | median days to top rank |');
    line('|---|---|---|---|---|---|---|');
    for (const [name, sim] of H10_RULES) line(h10Row(cat, name, sim));
  }
  line('\nPlateaued learners (rate 0, from scratch, tier p at T2 as given), last 90 of 365 days, 60 learners: where the planner aims. "hopeless" = practice days whose offered items have a fresh-cell probe-band p < 0.3. Target: offered probe-band p >= 0.35 and hopeless days <= 35 %.');
  line('| area | rule | tier p at T2 | rank | content edge | target | offered tier | offered p at its tempo | offered probe-band p | hopeless days | days offering at the +2 cap | days under a struggle step-down |');
  line('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const cat of [defaultCatalogue(), fixedSyn]) {
    for (const [name, sim] of H10_RULES) {
      for (const p of [0.5, 0.75]) {
        const r = h10Overshoot(p, N(60), SEED + 91, { cat, sim: { ...sim, h10: { ...H10_ON, tempo: cat.tempo } } });
        const ok = r.pProbe >= 0.35 && r.hopeless <= 0.35 ? ' PASS' : ' FAIL';
        line(`| ${cat.name} | ${name} | ${p} | ${r.rank.toFixed(2)} | ${r.contentEdge.toFixed(2)} | ${r.target.toFixed(2)} | ${r.tier.toFixed(2)} | ${r.pOffer.toFixed(2)} | ${r.pProbe.toFixed(2)}${ok} | ${pct(r.hopeless)} | ${pct(r.atCap)} | ${pct(r.struggleDays)} |`);
      }
    }
  }
}

if (want('4r')) {
  line('\n## 4r. H10 on the 13 real areas (every real area is a tempo area in the T7-T8 build, so the target is slope >= 0.7; no offer above the cap; no target fall)');
  line('SCORED (v17, coordinator 2026-11-28): "from the first tier" = tier p 0.6 at the area\'s first non-empty tier (+0.15 tiers per practice hour); an area that starts well above the learner opens only through placement or the jazz-opening rules (§1.7a).');
  line('Reported only: "from T0" = the section 4 set-up (tier p 0.6 at T0, placedTier 0), also in areas whose first tier is T3 or T5. The synthetic areas (section 4) keep starting at T0.');
  line('| area (first tier) | rule | start | flat-rank slope | windows | mean lag | target fell (non-exempt) | days above the +2 cap | median days to top rank |');
  line('|---|---|---|---|---|---|---|---|---|');
  for (const cat of real) {
    const first = rankableTiers(cat.exercises)[0];
    const lpFirst = { theta0: thetaForP(0.6, first, { ...STEADY_LEARNER(), rate: 0.15 }) };
    for (const [rn, sim, start, lp] of [[NAME_DEF, {}, 'from T0', {}], [NAME_RAW, RAW, 'from T0', {}], [NAME_DEF, {}, 'from the first tier', lpFirst]] as [string, Partial<SimOptions>, string, Partial<typeof lpFirst>][]) {
      const r = h10Study(cat.name, N(60), SEED + 90, { h10: { ...H10_ON, tempo: cat.tempo }, cat, sim, lp });
      const ok = r.flatSlope >= 0.7 && r.overCap === 0 && r.targetFell === 0;
      const mark = start === 'from the first tier' ? (ok ? ' PASS' : ' FAIL') : ' (reported)';
      line(`| ${cat.name} (T${first}) | ${rn} | ${start} | ${r.flatSlope.toFixed(2)}${mark} | ${r.flatWindows} | ${r.meanLag.toFixed(2)} | ${pct(r.targetFell)} | ${r.overCap} | ${r.medianDaysToTop} |`);
    }
  }
}

if (want('5')) {
  line('\n## 5. Placement, gaming, teacher targets and minor rules on the v17 defaults');
  const c0 = placementRun(0, true, N(200), SEED + 70);
  const c2 = placementRun(2, true, N(200), SEED + 70);
  const c3 = placementRun(3, true, N(200), SEED + 70);
  const ce = placementRun(3, true, N(200), SEED + 71, { trueAt: 2 });
  line(`- Tempo area: correctly placed corrected ${pct(c0.corrected)} ${c0.corrected === 0 ? 'PASS' : 'FAIL'}; +2 corrected ${pct(c2.corrected)} (median first drop day ${c2.medianFirstDrop}); +3 corrected ${pct(c3.corrected)}; placed on an empty tier (+3, true T2) corrected ${pct(ce.corrected)} (median day ${ce.medianFirstDrop}).`);
  const f0 = placementRun(0, false, N(300), SEED + 70, { rate: 0, fixedTempoSim: true });
  const fp2 = placementRun(2, false, N(300), SEED + 70, { rate: 0, fixedTempoSim: true });
  line(`- N1 in a fixed-tempo (harmony-like) area, all cells at placedTier: correctly placed corrected ${pct(f0.corrected)} ${f0.corrected === 0 ? 'PASS' : 'FAIL'}; +2 corrected ${pct(fp2.corrected)} (median first drop day ${fp2.medianFirstDrop}).`);
  const g = gamingOneExercise(N(50), SEED);
  line(`- Rank-gaming guard (one exercise, a new key every session, 180 days): ${g.every((r) => r === null) ? 'rank none in every run PASS' : 'FAIL'}.`);
  const s2 = syntheticCatalogue('x', [3, 3], 12);
  line(`- Guard minimum: three T0 passes and no counting checks → rank ${updateRankHW(s2.exercises, [0, 1, 2].map((i) => ({ exerciseId: `x:T0:${i}`, tier: 0, key: i, at: 0 })), 0, null, RANK_GUARDED, [])} (the guard needs >= ${TIER_GUARD.minChecks} checks).`);
}

if (want('6')) {
  line('\n## 6. Exercises per tier (catalogue rule): synthetic areas with k exercises at every tier T0-T6 (12 keys), days per tier on the v17 defaults');
  line('Fixed ability, tier p at the next tier as given, from rank = placedTier = the tier below; median / p90 days pooled over the 6 transitions (40 runs each).');
  line('| exercises per tier | p 0.75, 3 d/wk | p 0.75, 5 d/wk | p 0.85, 3 d/wk | p 0.85, 5 d/wk |');
  line('|---|---|---|---|---|');
  for (const k of [2, 3, 4, 6]) {
    const cat = syntheticCatalogue(`k${k}`, [k, k, k, k, k, k, k], 12);
    const out: string[] = [];
    for (const pNext of [0.75, 0.85]) {
      for (const dpw of [3, 5]) {
        const all = daysPerTier(cat, pNext, dpw, N(40), SEED + 80).flatMap((t) => (t.from === null ? [] : t.days));
        out.push(`${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
      }
    }
    line(`| ${k} | ${out.join(' | ')} |`);
  }
}

line(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
