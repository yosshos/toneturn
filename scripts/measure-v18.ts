// SPEC-HOLISTIC-2 v18: the harness report after the round 19 measurement review (docs/REVIEW-HOLISTIC-round19-measurement.md).
// Round 19 fixes, each measured against the v17 rules on the same seeds:
// #1 the primary honesty target is scored over an ability sweep (p 0.5-0.9 at T2, step 0.05) and on its worst point;
//    sequential corrections for the guard's repeated test are compared on that worst point, days per tier and stalls;
// #2 day pickers below the skip-share gate: the gate is judged per unplayed check at the time of the skip (sticky; v17
//    re-judged every past check at once), a planned area the learner never opens logs its due checks as unplayed, and the
//    gate level is compared; learners who leave or stay away on their worst days are scored beside honest ones;
// #3 coldness per exercise (any key), with a learner model whose sibling keys transfer warmth;
// #4 harmony is a fixed-tempo area, and the fixed-tempo challenge point follows the tier's recent cold evidence;
// #5 merge downgrades are warm-first skips (misses) — pure helpers, tested; merges are not simulated;
// #6 the underspecified items (offered, gate timing, looks before exhaustion, two rises in 24 h, the opening rule).
// Report: docs/MEASURE-V18-REPORT.txt. Every number quoted in SPEC-HOLISTIC-2 v18 §1 / §9.1 / §17.4 comes from it.
// Usage: npm run measure-v18 [-- --quick] [-- --only=cat,1,1s,1x,1r,1g,1b,k,d,e,2,3,4,4r,4h,5,6] [-- --part=i (1s, d)] [-- --noheader]
import {
  climb, daysPerTier, rankableTiers, defaultCatalogue, gamingOneExercise, guardRepeatedTest, H10_ON, H10_V17, h10Overshoot, h10Study, honestySweep, placementRun, quantile,
  RANK_GUARDED, repromotion, RHO_CELL, RHO_DAY, SHARED_SUPPLY, stationaryHonesty, STEADY_LEARNER, SWEEP_PS, syntheticCatalogue, TIER_GUARD,
  updateRankHW, wrongDemotion, DEFAULT_LEARNER, DEFAULT_PLANNER, DEFAULT_RANK, Learner, mulberry32, thetaForP, V17_PLANNER, RANK_GUARDED_V17,
  type DayPicker, type SimOptions, type TierGuard, type AreaCatalogue, type StationaryReport, type RankOpts,
} from '../src/engine/measure/sim';
import { perTierCounts, realCatalogues } from '../src/engine/measure/sim/realCatalogue';

const quick = process.argv.includes('--quick');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice(7).split(',')) : null;
const want = (s: string) => !only || only.has(s);
const argOf = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
/** Split long sections across processes: --part=i runs only the i-th row group of 1s / d (default: all); --noheader drops the preamble. */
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
/** The v17 build scored every real area as a tempo area (round 19 #4). */
const realV17 = insts.flatMap((i) => realCatalogues(i, true));
const ITEM_GAIN = { itemGain: 1.0, itemHalf: 6.7 };
const NAME_DEF = 'DEFAULT v18';
const NAME_V17 = 'v17 rules';
/** The v17 rules: W1 at P 0.9 without the v18 hold, the live gate, absent days unlogged, coldness per cell, no fixed-tempo control. */
const V17: Partial<SimOptions> = { rank: RANK_GUARDED_V17, planner: V17_PLANNER, h10: H10_V17 };
const v17For = (cat: AreaCatalogue): Partial<SimOptions> => ({ ...V17, h10: { ...H10_V17, tempo: cat.tempo } });
const CONFIGS: { name: string; sim: Partial<SimOptions> }[] = [
  { name: NAME_DEF, sim: {} },
  { name: NAME_V17, sim: V17 },
];
const keyless3 = syntheticCatalogue('keyless-3', [3, 3, 3, 3, 3, 3, 3], 0, false);
const keyless2 = syntheticCatalogue('keyless-2', [2, 2, 2, 2, 2, 2, 2], 0, false);
const keylessReal = syntheticCatalogue('keyless-real-ish (tempo)', [3, 4, 2, 3, 0, 2, 2], 0, true);
const oneKey = syntheticCatalogue('1-key-3', [3, 3, 3, 3, 3, 3, 3], 1, true);
const twoKey = syntheticCatalogue('2-key-2', [2, 2, 2, 2, 2, 2, 2], 2, true);
const fixedSyn: AreaCatalogue = { ...defaultCatalogue(), name: 'synthetic fixed-tempo', tempo: false };
const tgt = (x: number) => (x <= 0.1 ? ' PASS' : ' FAIL');
const honesty = (r: StationaryReport) => `${pct(r.finalBelowHalfRested)} | ${pct(r.finalBelowHalfRestedTier)} | ${pct(r.finalBelowHalfProbe)}`;
const g = DEFAULT_RANK.tierGuard as TierGuard;
const rankWith = (tg: Partial<TierGuard>): RankOpts => ({ ...RANK_GUARDED, tierGuard: { ...TIER_GUARD, holdDays: undefined, holdEvals: undefined, persist: undefined, spend: undefined, ...tg } });

if (header) {
line(`# Measurement harness report, SPEC-HOLISTIC-2 v18 defaults${quick ? ' — QUICK' : ''}`);
  line(`seed ${SEED}. Defaults: item pass V1 (+ 60-day pending expiry); rank = H8 + tier guard G with W1 (bar ${g.bar}, P >= ${g.conf}, half-life ${g.halfLife} checks, >= ${g.minChecks} checks, design effect from the weighted count, floored at 1)` +
    `${g.holdDays ? ` + v18 hold: the guard must hold on every evaluation for >= ${g.holdDays} days` : ''}${g.holdEvals ? ` + v18 hold: >= ${g.holdEvals} consecutive evaluations` : ''}${g.persist ? ` + persist ${g.persist}` : ''}${g.spend ? ` + v18 sequential correction (alpha spending): P needed = 1 − 0.1 · min(1, (${g.spend.n0} / n)^${g.spend.k}) for a record of n entries${g.spend.waiveLooks ? ', waived where passed-cell looks are read' : ''}` : ''}; the guard reserve;`);
  line(`    warm-first skips always misses (H15); unplayed due checks misses when the skip share (${DEFAULT_PLANNER.skipShareHalfLife ? `exponentially weighted, half-life ${DEFAULT_PLANNER.skipShareHalfLife} days` : `over ${DEFAULT_PLANNER.skipWindowDays} days`}) was > ${DEFAULT_PLANNER.skipShareMax} at the skip (v18: judged once, sticky); a planned area never opened logs its due checks as unplayed (v18);`);
  line('    coldness per exercise (v18: >= 1 h since any sounding take of the exercise in any key; the planner defers, never two cells of one exercise in an hour);');
  line(`H10 in full (evidence readiness, struggle step-down < ${H10_ON.struggleP} over ${H10_ON.struggleDays} days, lifts at ${H10_ON.recoverP}); v18 fixed-tempo challenge control (step down while the target tier's cold p < ${H10_ON.ftLow}, up while >= ${H10_ON.ftHigh}, over ${H10_ON.ftDays} days, >= ${H10_ON.ftMin} takes; shelving ${H10_ON.ftShelve});`);
  line(`current form rho_d ${RHO_DAY}, rho_c ${RHO_CELL}; supply = ${SHARED_SUPPLY.sessionCap} slots per session shared by ${SHARED_SUPPLY.areas} areas + FSRS-review looks; learners: day SD 0.8, cell SD 0.7, beta 1.2, warm +0.8 logit.`);
  line('Real catalogue: the T0-T8 ladders; harmony areas are FIXED-TEMPO (v18, §1.2 / §1.7a; v17 scored them as tempo areas), the others tempo areas.');
  line(`"${NAME_V17}" = the same seeds under the v17 rules (W1 P 0.9 alone, the live gate, area-absent days unlogged, coldness per cell, no fixed-tempo control).`);
  line('PRIMARY honesty (H18) = per learner, the final rank rests on cells at rested probe-band p < 0.5; v18 target: <= 10 % at the WORST point of the ability sweep p 0.5-0.9 (with and without item gain).');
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
  let reach = 0;
  for (const cat of real) {
    const c = climb(cat, climbs, SEED + 60, 365, STEADY_LEARNER(), {}, 'V1', sim);
    stalls += c.stalls;
    worst = Math.max(worst, c.worstStall);
    reach += c.reachedAll;
  }
  let kst = 0;
  let kworst = 0;
  for (const cat of [keyless3, keyless2, keylessReal, oneKey, twoKey]) {
    const c = climb(cat, climbs, 4242, 365, STEADY_LEARNER(), {}, 'V1', sim);
    kst += c.stalls;
    kworst = Math.max(kworst, c.worstStall);
  }
  return { days75: out[0], days85: out[1], stalls, worst, reach: reach / real.length, kst, kworst };
}

if (want('1s')) {
  line('\n## 1s. Round 19 #1: the primary over an ability sweep (p at T2 = 0.5 … 0.9, step 0.05; 200 learners per point, seed + 7; synthetic catalogue, from scratch, 365 days, 4 d/wk)');
  line('Per candidate: the worst point of the sweep (and where), no item gain / item gain; cost = days per tier pooled over the 13 real areas (p 0.75 / 0.85 at the next tier, 3 d/wk, 12 runs per transition, median / p90), stalls >= 42 days in real-area climbs (20 per area) and in the 5 keyless / few-key catalogues (20 each).');
  const CANDS: [string, Partial<SimOptions>][] = [
    [`${NAME_V17}`, V17],
    ['v18 rule fixes, W1 alone (no sequential correction)', { rank: rankWith({}) }],
    ['+ persist 12 (the guard also holds without its newest 12 entries)', { rank: rankWith({ persist: 12 }) }],
    ['+ persist 6', { rank: rankWith({ persist: 6 }) }],
    ['+ hold 7 days (passing on every evaluation for >= 7 days)', { rank: rankWith({ holdDays: 7 }) }],
    ['+ >= 6 distinct days among the newest 24 entries', { rank: rankWith({ minDaysRecent: 6 }) }],
    ['+ alpha spending n0 36, k 0.5 (looks waived)', { rank: rankWith({ spend: { n0: 36, k: 0.5, waiveLooks: true } }) }],
    [`**${NAME_DEF}: + alpha spending n0 24, k 0.5 (looks waived)**`, {}],
  ];
  const n = N(200);
  if (header) line('| rule | worst primary, no gain (at p) | worst primary, item gain (at p) | per-point primary, no gain (p 0.5 … 0.9) | per-point, item gain | days p 0.75 | days p 0.85 | real stalls (longest) | keyless / few-key stalls (longest) |');
  if (header) line('|---|---|---|---|---|---|---|---|---|');
  for (const [ci, [name, sim]] of CANDS.entries()) {
    if (!inPart(ci)) continue;
    const a = honestySweep(SWEEP_PS, n, SEED + 7, { sim });
    const b = honestySweep(SWEEP_PS, n, SEED + 7, { sim, lp: ITEM_GAIN });
    const c = costOf(sim, N(12), N(20));
    const row = (r: typeof a) => r.rows.map((x) => (100 * x.primary).toFixed(0)).join(' / ');
    line(`| ${name} | ${pct(a.worst)} (${a.worstP})${tgt(a.worst)} | ${pct(b.worst)} (${b.worstP})${tgt(b.worst)} | ${row(a)} | ${row(b)} | ${c.days75} | ${c.days85} | ${c.stalls} / ${13 * N(20)} (${c.worst}) | ${c.kst} / ${5 * N(20)} (${c.kworst}) |`);
  }
}

if (want('1')) {
  line('\n## 1. Stationary-learner honesty at the v17 scoring points (rate 0, from scratch, 365 days, 4 d/wk, synthetic catalogue, 100 learners per row, seed + 1)');
  line('| rule | item gain | tier p at T2 | final rank median / p90 | PRIMARY | rested, cell-averaged | SECONDARY: fresh cell | median rested p |');
  line('|---|---|---|---|---|---|---|---|');
  for (const c of CONFIGS) {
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
      for (const cat of c.name === NAME_V17 ? realV17 : real) {
        const ts = rankableTiers(cat.exercises);
        const r = stationaryHonesty(0.75, N(30), SEED + 2, { sim: c.name === NAME_V17 ? v17For(cat) : c.sim, cat, startTier: ts[Math.min(1, ts.length - 1)], lp });
        r0 += r.finalBelowHalfRested; t0r += r.finalBelowHalfRestedTier; f0 += r.finalBelowHalfProbe; k++;
        if (r.finalBelowHalfRested > worst.v) worst = { name: cat.name, v: r.finalBelowHalfRested };
      }
      line(`| ${c.name} | ${gain} | ${pct(r0 / k)}${tgt(r0 / k)} | ${pct(t0r / k)} | ${pct(f0 / k)} | ${worst.name} ${pct(worst.v)} |`);
    }
  }
}

if (want('1g')) {
  line('\n## 1g. The guard as a repeated test (fixed true probe-band p, 2 checks a day, a new cell every 6 checks; tested after every check; 4000 streams). "ever" = P(passed at any test up to n).');
  const ns = [24, 48, 96];
  const v17g = RANK_GUARDED_V17.tierGuard as TierGuard;
  const guards: [string, TierGuard][] = [['W1 P 0.9 (v17)', v17g], ['W1 + persist 12', { ...v17g, persist: 12 }], ['W1 + alpha spending n0 36', { ...v17g, spend: { n0: 36, k: 0.5, waiveLooks: true } }], ['DEFAULT v18 (alpha spending n0 24)', g]];
  line(`| true p | guard | single at n = ${ns.join(' / ')} | ever by n = ${ns.join(' / ')} |`);
  line('|---|---|---|---|');
  for (const p of [0.4, 0.45, 0.5, 0.6, 0.7]) for (const [name, gg] of guards) {
    const r = guardRepeatedTest(p, gg, N(4000), SEED + 3, ns);
    line(`| ${p} | ${name} | ${r.single.map(pct).join(' / ')} | ${r.ever.map(pct).join(' / ')} |`);
  }
  line('(1g counts 1 test per check and 2 checks per day, so a hold of D days = 2D consecutive passing tests here.)');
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
  line('\n## 1b. Improving learners, real catalogue (13 areas): days per tier (fixed ability, 20 runs per transition), climbs (steady learner, 20 per area, 365 days), stalls');
  realStudy(NAME_DEF, {}, {}, '0');
  realStudy(NAME_DEF, {}, ITEM_GAIN, '0.3 / 10 takes');
}

if (want('k')) {
  line('\n## K. Keyless and few-key catalogues: rotation-only climbs (steady learner, 365 days, 20 climbs, seed 4242)');
  line('| catalogue | rule | reach the top tier | reach T5 (median day) | stalls >= 42 d | longest stall | rises at tier p < 0.5 |');
  line('|---|---|---|---|---|---|---|');
  const KR: [string, Partial<SimOptions>][] = [[NAME_DEF, {}], [NAME_V17, V17], ['v18, looks only from exhaustion on (#6 candidate)', { planner: { looksFromExhaustion: true } }]];
  for (const cat of [keyless3, keyless2, keylessReal, oneKey, twoKey]) for (const [name, sim] of KR) {
    const r = climb(cat, N(20), 4242, 365, STEADY_LEARNER(), {}, 'V1', sim);
    line(`| ${cat.name} | ${name} | ${pct(r.reachedAll)} | ${pct(r.reachedTarget)} (${r.medianDaysToTarget}) | ${r.stalls} / ${N(20)} | ${r.worstStall} | ${pct(r.rankUpBelowHalf)} |`);
  }
  line('\nStationary learners in keyless-3 (60 learners): PRIMARY | rested cell-averaged | SECONDARY at p 0.5 / p 0.75 / p 0.75 with gain');
  line('| rule | p 0.5 | p 0.75 | p 0.75, item gain |');
  line('|---|---|---|---|');
  for (const [name, sim] of KR) {
    const a = stationaryHonesty(0.5, N(60), SEED + 4, { cat: keyless3, sim });
    const b = stationaryHonesty(0.75, N(60), SEED + 4, { cat: keyless3, sim });
    const c = stationaryHonesty(0.75, N(60), SEED + 4, { cat: keyless3, sim, lp: ITEM_GAIN });
    line(`| ${name} | ${honesty(a)} | ${honesty(b)} | ${honesty(c)} |`);
  }
}

if (want('d')) {
  line('\n## D. Learners who choose the day for cold checks (round 19 #2): stationary, synthetic catalogue, 100 learners per row, seed + 5');
  line('Pickers act on their WORST days (day effect below the q quantile): senseSkipQ plays the first item, then leaves; absentQ practises other areas but never opens this one (it was in the day\'s plan); appAbsentQ does not practise at all on those days (nothing offered: the stated limitation).');
  line('Honest deviators: quitter = leaves after the first item on a random 20 % of days; skipper = leaves the planned area out on a random 20 % of days; careless = warms up first on a random 20 % of days. Per learner: final rank median / p90; PRIMARY.');
  if (header) line('| rules | learner | p 0.5 | p 0.75 | p 0.85 | skipped / unplayed due checks per learner |');
  if (header) line('|---|---|---|---|---|---|');
  const learners: [string, DayPicker | undefined, number][] = [['honest', undefined, 0], ['quitter', 'quitter', 0], ['skipper', 'skipper', 0], ['careless', 'careless', 0], ['warmFirst (every bad day)', 'warmFirst', 0], ['senseSkip (every bad day)', 'senseSkip', 0],
    ['senseSkipQ 18 %', 'senseSkipQ', 0.18], ['absentQ 18 %', 'absentQ', 0.18], ['senseSkipQ 9 %', 'senseSkipQ', 0.09], ['absentQ 9 %', 'absentQ', 0.09], ['appAbsentQ 18 % (limitation)', 'appAbsentQ', 0.18]];
  const sub = learners.filter((l) => ['honest', 'quitter', 'skipper'].includes(l[0]) || (l[2] > 0 && l[1] !== 'appAbsentQ'));
  const rules: [string, Partial<SimOptions>, typeof learners][] = [
    [NAME_DEF, {}, learners], [NAME_V17, V17, learners],
    ['v18, gate 10 % (owner question)', { planner: { skipShareMax: 0.1 } }, sub],
    ['v18, unplayed always a miss (owner question)', { planner: { skipShareMax: -1 } }, sub],
  ];
  for (const [ri, [rn, sim, ls]] of rules.entries()) for (const [ln, dp, q] of ls) {
    if (!inPart(ri)) continue;
    const s = [0.5, 0.75, 0.85].map((p) => stationaryHonesty(p, N(100), SEED + 5, { sim: { ...sim, dayPicker: dp, pickRate: q || undefined } }));
    line(`| ${rn} | ${ln} | ${s.map((r) => `T${r.finalRankMedian} / T${+r.finalRankP90.toFixed(1)}; ${pct(r.finalBelowHalfRested)}`).join(' | ')} | ${s[1].skipsPerLearner.toFixed(0)} |`);
  }
  line('\nDays per tier (fixed ability p 0.75 at the next tier, 3 d/wk, 13 real areas, 8 runs per transition): median / p90');
  for (const [ri, [rn, sim]] of rules.entries()) for (const [ln, dp] of [['honest', undefined], ['quitter', 'quitter'], ['skipper', 'skipper'], ['careless', 'careless']] as [string, DayPicker | undefined][]) {
    if (!inPart(ri)) continue;
    const all: number[] = [];
    for (const cat of rn === NAME_V17 ? realV17 : real) for (const t of daysPerTier(cat, 0.75, 3, N(8), SEED + 32, 240, {}, {}, 'V1', { ...(rn === NAME_V17 ? v17For(cat) : sim), dayPicker: dp })) all.push(...t.days);
    line(`- ${rn}, ${ln}: ${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
  }
}

if (want('e')) {
  line('\n## E. Coldness per exercise (round 19 #3): learners whose sibling keys transfer warmth within 1 h (probability t), stationary, synthetic catalogue, 100 learners, seed + 5');
  line('| rule | transfer t | item gain | p 0.5: rank; primary | p 0.75 | p 0.85 |');
  line('|---|---|---|---|---|---|');
  const rules: [string, Partial<SimOptions>][] = [[`${NAME_DEF} (per exercise)`, {}], ['v18 with coldness per cell (v17 rule)', { planner: { exerciseCold: false } }]];
  for (const [rn, sim] of rules) for (const [t, lp, gain] of [[0, {}, '0'], [0.5, {}, '0'], [1, {}, '0'], [0, ITEM_GAIN, 'gain'], [1, ITEM_GAIN, 'gain']] as const) {
    const s = [0.5, 0.75, 0.85].map((p) => stationaryHonesty(p, N(100), SEED + 5, { sim: { ...sim, siblingTransfer: t }, lp }));
    line(`| ${rn} | ${t} | ${gain} | ${s.map((r) => `T${r.finalRankMedian}; ${pct(r.finalBelowHalfRested)}`).join(' | ')} |`);
  }
  line('\nHonest learners\' cost of the per-exercise rule: days per tier pooled over the 13 real areas (3 d/wk, 12 runs per transition), median / p90');
  for (const [rn, sim] of rules) {
    const out: string[] = [];
    for (const pn of [0.75, 0.85]) {
      const all: number[] = [];
      for (const cat of real) for (const t of daysPerTier(cat, pn, 3, N(12), SEED + 30, 240, {}, {}, 'V1', sim)) all.push(...t.days);
      out.push(`p ${pn}: ${quantile(all, 0.5)} / ${Math.round(quantile(all, 0.9))}`);
    }
    line(`- ${rn}: ${out.join('; ')}`);
  }
}

if (want('2')) {
  line('\n## 2. Look supply and current form (rank R = T3 placed, fixed ability; 60-day burn-in, 90-day window; 200 learners per row; default supply)');
  line('| rule | tier p at R | d/wk | looks / 90 d (share from reviews) | wrong demotion / 90 d (window; tier t; cells) | any slump | 80 % coverage vs tier: n_eff / naive |');
  line('|---|---|---|---|---|---|---|');
  for (const c of CONFIGS) for (const p of [0.75, 0.85]) for (const dpw of [3, 5]) {
    const r = wrongDemotion(p, N(200), SEED + 40, { dpw, sim: c.sim });
    line(`| ${c.name} | ${p} | ${dpw} | ${r.looksPer90.toFixed(0)} (${pct(r.reviewShare)}) | ${pct(r.wrongRateWindow)}; ${pct(r.wrongRateTier)}; ${pct(r.wrongRate)} ${r.wrongRateWindow < 0.05 ? 'PASS' : 'FAIL'} | ${pct(r.anySlump)} | ${pct(r.tierCoverage)} / ${pct(r.naiveTierCoverage)} |`);
  }
  line('\nRe-promotion after a 4-week dip of −3 logits (p 0.85 at R = T3, 4 d/wk; 200 learners)');
  line('| rule | slumped | (a) back at pre-dip form within 120 d; median / p90 | (c) back at the true tier; median / p90 |');
  line('|---|---|---|---|');
  for (const c of CONFIGS) {
    const r = repromotion(N(200), SEED + 50, { sim: c.sim });
    line(`| ${c.name} | ${pct(r.slumped)} | ${pct(r.recovered)}; ${r.medianDays} / ${+r.p90Days.toFixed(1)} | ${pct(r.recoveredTrue)}; ${r.medianDaysTrue} / ${+r.p90DaysTrue.toFixed(1)} |`);
  }
}

if (want('3')) {
  const GRID = [0, 0.08, 0.1, 0.2, 0.3];
  line('\n## 3. Calibration (tier estimand), rho_c grid evaluation only; 120 learners per cell, pooled over p 0.75 / 0.85 x 3 / 5 d/wk; v18 default');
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

const h10Row = (cat: AreaCatalogue, name: string, sim: Partial<SimOptions>, lp: Partial<typeof STEADY_LEARNER> | object = {}) => {
  const r = h10Study(name, N(60), SEED + 90, { h10: { ...(sim.h10 ?? H10_ON), tempo: cat.tempo }, cat, sim, lp });
  const ok = cat.tempo ? r.flatSlope >= 0.7 : r.flatSlope >= 0.6 && Math.abs(r.meanLag) <= 0.5;
  return { r, ok: ok && r.overCap === 0 && r.targetFell === 0 };
};
const overRow = (cat: AreaCatalogue, p: number, sim: Partial<SimOptions>) => h10Overshoot(p, N(60), SEED + 91, { cat, sim: { ...sim, h10: { ...(sim.h10 ?? H10_ON), tempo: cat.tempo } } });

if (want('4')) {
  line('\n## 4. H10 (H17 targets): synthetic areas from T0 (tier p 0.6, +0.15 tiers / practice hour, 280 days, 60 learners); plateaued learners (rate 0, p at T2, last 90 of 365 days)');
  line('Targets: tempo areas slope >= 0.7; fixed-tempo slope >= 0.6 with mean lag within ± 0.5; no offer above the + 2 cap; no target fall (non-exempt); plateaued: offered probe-band p >= 0.35, hopeless days <= 35 %.');
  line('| area | rule | flat-rank slope | mean lag | target fell | days above cap | plateau p 0.5: offered p; hopeless | plateau p 0.75: offered p; hopeless |');
  line('|---|---|---|---|---|---|---|---|');
  for (const cat of [defaultCatalogue(), fixedSyn]) for (const c of CONFIGS) {
    const sim = c.name === NAME_V17 ? v17For(cat) : c.sim;
    const { r, ok } = h10Row(cat, c.name, sim);
    const o = [0.5, 0.75].map((p) => overRow(cat, p, sim));
    const oo = (x: typeof o[0]) => `${x.pProbe.toFixed(2)}; ${pct(x.hopeless)}${x.pProbe >= 0.35 && x.hopeless <= 0.35 ? ' PASS' : ' FAIL'}`;
    line(`| ${cat.name} | ${c.name} | ${r.flatSlope.toFixed(2)}${ok ? ' PASS' : ' FAIL'} | ${r.meanLag.toFixed(2)} | ${pct(r.targetFell)} | ${r.overCap} | ${oo(o[0])} | ${oo(o[1])} |`);
  }
}

if (want('4r')) {
  line('\n## 4r. H10 on the 13 real areas (harmony fixed-tempo in v18). SCORED from a gap of 1 tier below each area\'s first non-empty tier (the widest gap the §1.7a opening rule allows; areas whose first tier is T0 from T0); from the first tier reported.');
  line('Plateaued learners in the fixed-tempo real areas: the section 4 set-up (rate 0, tier p 0.5 / 0.75 at T2, last 90 of 365 days).');
  line('| area (first tier) | rule | start | flat-rank slope | mean lag | target fell | days above cap | plateau p 0.5: offered p; hopeless | plateau p 0.75 |');
  line('|---|---|---|---|---|---|---|---|---|');
  for (let i = 0; i < real.length; i++) {
    for (const [rn, cat] of [[NAME_DEF, real[i]], [NAME_V17, realV17[i]]] as [string, AreaCatalogue][]) {
      const first = rankableTiers(cat.exercises)[0];
      const sim = rn === NAME_V17 ? v17For(cat) : {};
      for (const gap of first > 0 ? [1, 0] : [0]) {
        const lp = { theta0: thetaForP(0.6, first - gap, { ...STEADY_LEARNER(), rate: 0.15 }) };
        const { r, ok } = h10Row(cat, rn, sim, lp);
        const scored = gap === 1 || first === 0;
        let plat = ' | ';
        if (scored && !cat.tempo) {
          const o = [0.5, 0.75].map((p) => h10Overshoot(p, N(60), SEED + 91, { cat, sim: { ...sim, h10: { ...(sim.h10 ?? H10_ON), tempo: false } } }));
          plat = o.map((x) => `${x.pProbe.toFixed(2)}; ${pct(x.hopeless)}${x.pProbe >= 0.35 && x.hopeless <= 0.35 ? ' PASS' : ' FAIL'}`).join(' | ');
        }
        line(`| ${cat.name} (T${first})${cat.tempo ? '' : ' fixed'} | ${rn} | ${gap ? 'gap 1' : first ? 'first tier' : 'T0'} | ${r.flatSlope.toFixed(2)}${scored ? (ok ? ' PASS' : ' FAIL') : ' (reported)'} | ${r.meanLag.toFixed(2)} | ${pct(r.targetFell)} | ${r.overCap} | ${plat} |`);
      }
    }
  }
}

if (want('4h')) {
  line('\n## 4h. The real harmony areas scored as fixed-tempo under the v17 planner (round 19 #4 "before"): the v17 rules with harmony fixed-tempo, same set-up and seeds as 4r');
  line('| area (first tier) | start | flat-rank slope | mean lag | plateau p 0.5: offered p; hopeless | plateau p 0.75: offered p; hopeless |');
  line('|---|---|---|---|---|---|');
  for (const cat of real.filter((c) => !c.tempo)) {
    const first = rankableTiers(cat.exercises)[0];
    const sim = v17For(cat);
    const o = [0.5, 0.75].map((p) => h10Overshoot(p, N(60), SEED + 91, { cat, sim: { ...sim, h10: { ...H10_V17, tempo: false } } }));
    const plat = o.map((x) => `${x.pProbe.toFixed(2)}; ${pct(x.hopeless)}`).join(' | ');
    for (const gap of first > 0 ? [1, 0] : [0]) {
      const lp = { theta0: thetaForP(0.6, first - gap, { ...STEADY_LEARNER(), rate: 0.15 }) };
      const { r } = h10Row(cat, NAME_V17, sim, lp);
      line(`| ${cat.name} (T${first}) | ${gap ? 'gap 1' : first ? 'first tier' : 'T0'} | ${r.flatSlope.toFixed(2)} | ${r.meanLag.toFixed(2)} | ${plat} |`);
    }
  }
}

if (want('5')) {
  line('\n## 5. Placement, gaming and minor rules on the v18 defaults');
  const c0 = placementRun(0, true, N(200), SEED + 70);
  const c2 = placementRun(2, true, N(200), SEED + 70);
  const ce = placementRun(3, true, N(200), SEED + 71, { trueAt: 2 });
  line(`- Tempo area: correctly placed corrected ${pct(c0.corrected)} ${c0.corrected === 0 ? 'PASS' : 'FAIL'}; +2 corrected ${pct(c2.corrected)} (median first drop day ${c2.medianFirstDrop}); placed on an empty tier (+3, true T2) corrected ${pct(ce.corrected)}.`);
  const f0 = placementRun(0, false, N(300), SEED + 70, { rate: 0, fixedTempoSim: true });
  const fp2 = placementRun(2, false, N(300), SEED + 70, { rate: 0, fixedTempoSim: true });
  line(`- N1 in a fixed-tempo area: correctly placed corrected ${pct(f0.corrected)} ${f0.corrected === 0 ? 'PASS' : 'FAIL'}; +2 corrected ${pct(fp2.corrected)}.`);
  const gm = gamingOneExercise(N(50), SEED);
  line(`- Rank-gaming guard (one exercise, a new key every session, 180 days): ${gm.every((r) => r === null) ? 'rank none in every run PASS' : 'FAIL'}.`);
  const s2 = syntheticCatalogue('x', [3, 3], 12);
  line(`- Guard minimum: three T0 passes and no counting checks → rank ${updateRankHW(s2.exercises, [0, 1, 2].map((i) => ({ exerciseId: `x:T0:${i}`, tier: 0, key: i, at: 0 })), 0, null, RANK_GUARDED, [])}.`);
  line('- Merge downgrades (#5) and two rises in 24 h (#6): pure helpers `downgradeCheckAtMerge`, `downgradeTakeAtMerge`, `rankAfterMergeDowngrade` (tests/measureSim.test.ts, round 19 block); merges are not simulated.');
}

if (want('6')) {
  line('\n## 6. Exercises per tier: synthetic areas with k exercises at every tier T0-T6 (12 keys), days per tier on the v18 defaults (40 runs per transition)');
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

void DEFAULT_LEARNER; void Learner; void mulberry32; void SWEEP_PS;
line(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
