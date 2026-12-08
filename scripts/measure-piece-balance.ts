// Balanced piece practice — the simulation of .claude/docs-src/pedagogy/balanced-piece-practice.md §4 (results in its §6).
// Schedulers on the same synthetic learners and on the owner's minuet replay:
//   A      the real piece coach (src/engine/piece/coach.ts, spot practice included), driven through nextTask / recordRep;
//   B-doc  the BPS prototype (src/engine/measure/sim/pieceBps.ts) with the doc's §2.8 defaults;
//   B      BPS with the defaults the numbers chose (TUNED below);
//   C      B without zoom-outs (ablation).
// Usage: npm run measure-piece-balance                             (full, ~10 min)
//        npm run measure-piece-balance -- --quick                  (fewer seeds)
//        npm run measure-piece-balance -- --only=syn,len,rep,sens  (sections)
//        npm run measure-piece-balance -- --state=<minuet-state.json>  (the owner's stored piece state, for the replay)
import { readFileSync, existsSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import {
  agg, estimatorValidity, fitLog, LEARNER_DEFAULT, metricsOf, PieceLearner, PROFILES, resizePiece, runCell, runPolicy, shapeOf, takesPerDay,
  type ChunkMap, type LearnerParams, type LearnerProfile, type LogTake, type Metrics, type PieceShape, type Policy, type RunOpts,
} from '../src/engine/measure/sim/pieceSim';
import { Bps, BPS_DEFAULT, type BpsConfig } from '../src/engine/measure/sim/pieceBps';
import { mulberry32 } from '../src/engine/measure/sim/prng';

const quick = process.argv.includes('--quick');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice(7).split(',')) : null;
const want = (s: string) => !only || only.has(s);
const stateArg = process.argv.find((a) => a.startsWith('--state='));
const STATE = stateArg ? stateArg.slice(8) : 'C:/Users/user/AppData/Local/Temp/claude/s/098538753092/scratchpad/minuet-state.json';
const SEEDS = quick ? 6 : 40;
/** Horizon for the synthetic learners: six weeks of daily sessions (90 % of ♩140 is out of reach in two). */
const HORIZON = 42;
/** The replay: the doc's days 1–14. */
const DAYS = 14;
const line = (s = '') => console.log(s);
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '–');
const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '–');
const pc = (x: number) => (Number.isFinite(x) ? `${(100 * x).toFixed(0)} %` : '–');
const t0 = Date.now();

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const TARGET = 140;
const shape64 = shapeOf(minuet, TARGET);

/**
 * The chosen BPS defaults (doc §6): the doc's §2.8 values plus what the numbers changed — the new-material override
 * (open the next unit when fewer than two segments are left to rotate), climb takes aimed at p̂ 0.70 (not 0.80),
 * zoom-outs at p̂ 0.90 of the block's lower-quartile bar (not its weakest), in-session process noise 0.03² a take,
 * ρ fixed at its prior (the learned ρ is confounded by the safe zoom-outs), w 0.08, δ 0.08 (one step is inside the
 * per-bar estimate's noise), E_open ln 0.62 in context (= today's 70 % isolated × ρ 0.88), a new unit's prior at most
 * 0.10 under the level, a zoom-out after every 2nd short visit (not every one), at most 2 new units a session.
 */
const TUNED: Partial<BpsConfig> = { openWhenAlone: true, pClimb: 0.7, zoomQ: 0.25, qTake: 0.03 ** 2, rhoLearn: false, w: 0.08, entryBelowLevel: 0.1, delta: 0.08, eOpen: Math.log(0.62), zoomEveryVisits: 2, newMax: 2 };
const tunedArg = process.argv.find((x) => x.startsWith('--tuned='));
if (tunedArg) Object.assign(TUNED, JSON.parse(tunedArg.slice(8)) as Partial<BpsConfig>);
type Row = { name: string; pol: Policy; bps?: Partial<BpsConfig> };
const ROWS: Row[] = [
  { name: 'A (coach)', pol: 'A' },
  { name: 'B-doc', pol: 'B', bps: {} },
  { name: 'B', pol: 'B', bps: TUNED },
  { name: 'C (B, no zoom-outs)', pol: 'C', bps: TUNED },
];
const cell = (sh: PieceShape, prof: LearnerProfile, r: Row, n: number, o: RunOpts, lp: LearnerParams = LEARNER_DEFAULT) => runCell(sh, prof, r.pol, n, { ...o, bps: r.bps }, 20261208, lp);

type Col = { h: string; get: (m: Metrics[]) => string };
const ms = (k: keyof Metrics, fmt: (x: number) => string, sd = true): ((m: Metrics[]) => string) => (m) => {
  const a = agg(m.map((x) => x[k]));
  return sd ? `${fmt(a.mean)} ± ${fmt(a.sd)}` : fmt(a.mean);
};
const COLS: Col[] = [
  { h: 'even ≤ 6 wk', get: ms('reached', pc, false) },
  { h: 'even ≤ day 14', get: ms('reached14', pc, false) },
  { h: 'min to even', get: ms('minutes', (x) => x.toFixed(0)) },
  { h: 'sessions', get: ms('sessions', f1) },
  { h: 'known-mat.', get: ms('knownShare', pc, false) },
  { h: 'on mastered bars', get: ms('masteredShare', pc, false) },
  { h: 'longest spot run', get: ms('longestSpot', f1) },
  { h: 'zoom-outs/sess', get: ms('zoomsPerSession', f1, false) },
  { h: 'runs ≥ 8 bars/sess', get: ms('runsPerSession', f1, false) },
  { h: 'max miss streak', get: ms('maxMissStreak', f1, false) },
  { h: '3-miss/sess', get: ms('streaks3PerSession', f2, false) },
  { h: 'time < 70 %', get: ms('lowRateShare', pc, false) },
  { h: 'takes in 70–90 %', get: ms('bandShare', pc, false) },
  { h: 'clean', get: ms('cleanRate', pc, false) },
  { h: 'parts–whole gap', get: ms('partsWholeGap', pc, false) },
];
function table(rows: { name: string; m: Metrics[] }[], cols = COLS) {
  line(`| | ${cols.map((c) => c.h).join(' | ')} |`);
  line(`|---|${cols.map(() => '---').join('|')}|`);
  for (const r of rows) line(`| ${r.name} | ${cols.map((c) => c.get(r.m)).join(' | ')} |`);
  line();
}

// ---------------------------------------------------------------- 1. synthetic learners, the minuet (64 bars)
if (want('syn')) {
  for (const mins of [15, 25]) {
    const o: RunOpts = { days: HORIZON, sessionSec: mins * 60, stopAtMastery: true };
    line(`### Synthetic learners, the minuet (64 bars = 32 skills), ${mins}-min daily sessions, up to ${HORIZON} days, ${SEEDS} seeds (mean ± sd)`);
    line();
    const pooled = new Map<string, Metrics[]>();
    const rows: { name: string; m: Metrics[] }[] = [];
    for (const prof of PROFILES)
      for (const r of ROWS) {
        const m = cell(shape64, prof, r, SEEDS, o);
        rows.push({ name: `${prof.name} · ${r.name}`, m });
        pooled.set(r.name, [...(pooled.get(r.name) ?? []), ...m]);
      }
    line(`Pooled over the six profiles (${mins} min):`);
    line();
    table(ROWS.map((r) => ({ name: r.name, m: pooled.get(r.name)! })));
    line(`Per profile (${mins} min):`);
    line();
    table(rows);
  }
  // robustness: part practice transfers only partly to the whole
  const lp: LearnerParams = { ...LEARNER_DEFAULT, isoTransfer: 0.7 };
  const n = Math.max(4, SEEDS >> 1);
  line(`### Robustness: partial part-to-whole transfer (70 % of an isolated take's gain reaches the in-context skill), 25 min, ${n} seeds × 6 profiles`);
  line();
  table(ROWS.map((r) => ({ name: r.name, m: PROFILES.flatMap((prof) => cell(shape64, prof, r, n, { days: HORIZON, sessionSec: 25 * 60, stopAtMastery: true }, lp)) })));
}

// ---------------------------------------------------------------- 2. other lengths (32 and 96 bars)
if (want('len')) {
  for (const bars of [32, 96]) {
    const sh = shapeOf(resizePiece(minuet, bars), TARGET, false);
    const n = Math.max(4, SEEDS >> 1);
    line(`### ${bars}-bar piece (every bar its own skill), 25-min sessions, up to ${HORIZON} days, ${n} seeds × 6 profiles`);
    line();
    table(ROWS.map((r) => ({ name: r.name, m: PROFILES.flatMap((prof) => cell(sh, prof, r, n, { days: HORIZON, sessionSec: 25 * 60, stopAtMastery: true })) })));
  }
}

// ---------------------------------------------------------------- 3. the owner's minuet replay
if (want('rep')) {
  if (!existsSync(STATE)) line(`(replay skipped: no state file at ${STATE})`);
  else {
    const st = JSON.parse(readFileSync(STATE, 'utf8'));
    const plan = st.plan ?? st;
    const log = plan.log as LogTake[];
    const chunks: ChunkMap = Object.fromEntries((plan.chunks as { id: string; from: number; to: number }[]).map((c) => [c.id, [c.from, c.to]]));
    line(`### Replay: the owner's minuet log (${log.length} takes, ${log[0].at.slice(0, 10)} → ${log[log.length - 1].at.slice(0, 10)})`);
    line();
    const fit = fitLog(log, chunks, TARGET, shape64.skill);
    const sk = shape64.skill;
    const obs = fit.c0.filter((_, k) => fit.observed[k]);
    const pct = (u: number) => 100 * Math.exp(u);
    line(`Fit (max likelihood per skill — repeated bars share one; N(ln 0.55, 0.1²) prior per skill, N(0.15, 0.04²) on a, w ∈ {0.04, 0.06}; bursts at ♩140 left out): w = ${fit.w}, learning a = ${fit.a.toFixed(3)} × (1 − e^(−takes/30)), context gap g = ${fit.g.toFixed(3)} (isolated ≈ ${(100 * (Math.exp(fit.g) - 1)).toFixed(0)} % faster), log-lik ${fit.ll.toFixed(1)}.`);
    line(`Start (12-01) in-context clean tempo over the ${obs.length} observed skills: median ${pct([...obs].sort((a, b) => a - b)[obs.length >> 1]).toFixed(0)} % of ♩140, min ${pct(Math.min(...obs)).toFixed(0)} % (bar ${sk.indexOf(fit.c0.indexOf(Math.min(...obs)))}).`);
    const endObs = fit.cEnd.filter((_, k) => fit.observed[k]);
    const hardest = sk.map((k, b) => [fit.cEnd[k], b] as [number, number]).filter(([, b]) => fit.observed[sk[b]] && b < 48).sort((a, b) => a[0] - b[0]).slice(0, 6);
    line(`End of log (12-08) fitted: median ${pct([...endObs].sort((a, b) => a - b)[endObs.length >> 1]).toFixed(0)} %, weakest bars ${hardest.map(([c, b]) => `${b} (${pct(c).toFixed(0)} %)`).join(', ')}.`);
    line();
    // estimator validity and a w / ρ grid
    line('Estimator validity (each take predicted before its evidence): BPS per-bar estimate vs the current chunk-best model.');
    line();
    line('| model | w | ρ prior | joins in context | log-loss | AUC |');
    line('|---|---|---|---|---|---|');
    let bestV: { w: number; rho: number; jc: boolean; ll: number } | null = null;
    let baseV: { logLoss: number; auc: number } | null = null;
    for (const w of [0.03, 0.04, 0.06, 0.08])
      for (const rho of [0.85, 0.88, 0.92, 0.96])
        for (const jc of [true, false]) {
          const v = estimatorValidity(log, chunks, shape64.units, shape64.sections, TARGET, { ...TUNED, w, rho0: rho, joinCtx: jc });
          if (!bestV || v.bps.logLoss < bestV.ll) bestV = { w, rho, jc, ll: v.bps.logLoss };
          baseV = v.base;
          if ((w === 0.04 && rho === 0.92) || (w === 0.06 && rho === 0.88)) line(`| BPS | ${w} | ${rho} | ${jc ? 'yes' : 'no'} | ${v.bps.logLoss.toFixed(3)} | ${v.bps.auc.toFixed(3)} |`);
        }
    const vb = estimatorValidity(log, chunks, shape64.units, shape64.sections, TARGET, { ...TUNED, w: bestV!.w, rho0: bestV!.rho, joinCtx: bestV!.jc });
    line(`| BPS best of grid | ${bestV!.w} | ${bestV!.rho} | ${bestV!.jc ? 'yes' : 'no'} | ${vb.bps.logLoss.toFixed(3)} | ${vb.bps.auc.toFixed(3)} |`);
    line(`| current (chunk best) | 0.04 | – | – | ${baseV!.logLoss.toFixed(3)} | ${baseV!.auc.toFixed(3)} |`);
    line(`| always 0.64 (base rate) | – | – | – | ${(-(0.64 * Math.log(0.64) + 0.36 * Math.log(0.36))).toFixed(3)} | 0.500 |`);
    line();
    line('Calibration (deciles, best BPS grid point): predicted → observed clean share (n): ' + vb.bps.calib.map(([p, o, n]) => `${p.toFixed(2)}→${o.toFixed(2)} (${n})`).join(' · '));
    line();
    line('Calibration of the current model: ' + vb.base.calib.map(([p, o, n]) => `${p.toFixed(2)}→${o.toFixed(2)} (${n})`).join(' · '));
    line();

    // the fitted learner: c0 per skill, g, η calibrated so the baseline on his take counts lands at his fitted end state
    const tpd = takesPerDay(log);
    const mean = Math.round(log.length / tpd.length);
    const days14 = [...tpd, ...new Array(Math.max(0, DAYS - tpd.length)).fill(mean)];
    const unobs = obs.reduce((a, b) => a + b, 0) / obs.length;
    const c0 = fit.c0.map((c, k) => (fit.observed[k] ? c : unobs));
    const prof: LearnerProfile = { name: 'owner-fit', etaMul: 1, dMul: 1, sMul: 1, hard: 0 };
    const mkLearner = (seed: number, eta: number, c = c0) => new PieceLearner(shape64, mulberry32(seed), prof, { ...LEARNER_DEFAULT, eta, w: fit.w }, { c, g: new Array(shape64.nSkills).fill(fit.g), eta: new Array(shape64.nSkills).fill(eta) });
    const end48 = sk.slice(0, 48).map((k) => fit.cEnd[k]);
    const targetEnd = end48.reduce((a, b) => a + b, 0) / 48;
    let bestEta = 0.04;
    let bestErr = Infinity;
    for (const eta of [0.004, 0.008, 0.012, 0.016, 0.02, 0.025, 0.03, 0.04, 0.05, 0.065, 0.08]) {
      let s = 0;
      const n = quick ? 4 : 10;
      for (let i = 0; i < n; i++) {
        const r = runPolicy('A', shape64, mkLearner(1000 + i, eta), { days: tpd.length, takesPerDay: tpd });
        s += r.learner.barC().slice(0, 48).reduce((a, b) => a + b, 0) / 48;
      }
      const err = Math.abs(s / n - targetEnd);
      if (err < bestErr) {
        bestErr = err;
        bestEta = eta;
      }
    }
    line(`Fitted learner: η = ${bestEta} (A on his take counts reaches his fitted 12-08 mean over bars 0–47, ${pct(targetEnd).toFixed(0)} %, within ${(100 * bestErr).toFixed(1)} log-%). Takes a day: ${tpd.join(', ')}, then ${mean} a day to day ${DAYS}.`);
    line();
    line(`Days 1–${DAYS} on the fitted learner from the 12-01 state, his take counts, ${SEEDS} seeds:`);
    line();
    const rows: { name: string; m: Metrics[] }[] = [];
    const opened: Record<string, number[]> = {};
    for (const r0 of ROWS) {
      const m: Metrics[] = [];
      opened[r0.name] = [];
      for (let i = 0; i < SEEDS; i++) {
        const r = runPolicy(r0.pol, shape64, mkLearner(5000 + i, bestEta), { days: DAYS, takesPerDay: days14, stopAtMastery: true, bps: r0.bps });
        const mins = r.recs.reduce((a, x) => a + x.dur, 0) / 60;
        m.push(metricsOf(r, mins, DAYS));
        opened[r0.name].push(r.opened);
      }
      rows.push({ name: r0.name, m });
    }
    table(rows, [...COLS.slice(1, 4), ...COLS.slice(4), { h: 'min bar day 14', get: ms('endMinPct', (x) => `${x.toFixed(0)} %`, false) }]);
    line(`Bars opened by day ${DAYS} (of 64): ${ROWS.map((r) => `${r.name} ${agg(opened[r.name]).mean.toFixed(0)}`).join(' · ')}.`);
    line();

    // the 12-08 scenario: BPS fed his log through 12-07, c0–c11 open; its first takes on 12-08 with the fitted learner
    for (const [nm, cfg] of [['B', TUNED], ['B-doc', {}]] as [string, Partial<BpsConfig>][]) {
      const cut = log.filter((x) => x.at < '2026-12-08');
      const bps = new Bps(shape64.units, shape64.sections, TARGET, cfg);
      bps.opened = shape64.units.length;
      let day = -1;
      for (const x of cut) {
        const ch = chunks[x.chunk];
        if (!ch || x.tempo >= TARGET) continue;
        const d = Math.round((Date.parse(x.at.slice(0, 10)) - Date.parse(log[0].at.slice(0, 10))) / 86_400_000);
        if (d !== day) {
          bps.startSession(d, 1e9);
          day = d;
        }
        if (!x.clean && (x.bar === null || x.bar === undefined)) continue;
        const be: Record<number, number> = {};
        const bn: Record<number, number> = {};
        for (let b = ch[0]; b <= ch[1]; b++) bn[b] = 1;
        if (!x.clean && x.bar !== null && x.bar !== undefined) be[x.bar] = 1;
        bps.observe({ from: ch[0], to: ch[1], bpm: x.tempo, ctx: ch[1] - ch[0] + 1 > 4 || x.chunk.startsWith('s') }, { barErrors: be, barNotes: bn });
      }
      bps.opened = 12;
      bps.startSession(7, 20 * 60);
      // the learner as fitted for the end of 12-07 (bars 46–47 its weakest)
      const L = mkLearner(77, bestEta, fit.cEnd.map((c, k) => (fit.observed[k] ? c : unobs)));
      L.startDay(0);
      const seq: string[] = [];
      let el = 0;
      for (let i = 0; i < 16; i++) {
        const t = bps.next(20 * 60 - el);
        const o = L.play(t.from, t.to, t.bpm);
        bps.record(t, { ...o, dur: o.dur });
        el += o.dur;
        seq.push(`${t.from}–${t.to}${t.bpm === null ? ' untimed' : ` ♩${t.bpm}`}${t.zoom ? ' (zoom-out)' : ''} ${o.clean ? '✓' : '✗'}`);
      }
      const weakest = [...Array(48).keys()].sort((a, b) => bps.L(a) - bps.L(b)).slice(0, 4);
      line(`12-08 scenario, ${nm} (fed his log through 12-07; weakest bars by its estimate: ${weakest.join(', ')}): ${seq.join(' · ')}`);
      line();
    }
  }
}

// ---------------------------------------------------------------- 4. sensitivity (B), one parameter at a time
if (want('sens')) {
  const profs = PROFILES.filter((p) => ['slow', 'one-hard-spot', 'two-hard-spots', 'forgetful'].includes(p.name));
  const n = quick ? 4 : 16;
  const o: RunOpts = { days: HORIZON, sessionSec: 25 * 60, stopAtMastery: true };
  const run = (cfg: Partial<BpsConfig>, pol: Policy = 'B'): Metrics[] => profs.flatMap((prof) => runCell(shape64, prof, pol, n, { ...o, bps: cfg }));
  const SCOLS: Col[] = [COLS[0], COLS[2], COLS[4], COLS[6], COLS[7], COLS[9], COLS[11], COLS[12], COLS[13], COLS[14]];
  line(`### Sensitivity (B, one parameter at a time from the chosen defaults; slow + one-hard-spot + two-hard-spots + forgetful, ${n} seeds each, 25 min, up to ${HORIZON} days)`);
  line();
  const rows: { name: string; m: Metrics[] }[] = [
    { name: 'A (coach), for scale', m: profs.flatMap((prof) => runCell(shape64, prof, 'A', n, o)) },
    { name: 'B-doc (§2.8 as written)', m: run({}) },
    { name: '**B chosen**', m: run(TUNED) },
  ];
  const sweeps: [string, Partial<BpsConfig>[]][] = [
    ['visit cap k (takes)', [{ k: 3 }, { k: 4 }, { k: 6 }, { k: 8 }]],
    ['visit cap T_visit (s)', [{ tVisit: 60 }, { tVisit: 90 }, { tVisit: 180 }]],
    ['zoom-out after every n-th short visit', [{ zoomEveryVisits: 1 }, { zoomEveryVisits: 3 }]],
    ['prefix every n-th zoom-out', [{ prefixEvery: 2 }, { prefixEvery: 5 }]],
    ['Z_every (takes without a run)', [{ zEvery: 5 }, { zEvery: 12 }]],
    ['zoom-outs off (= C)', [{ zoom: false }]],
    ['balance δ', [{ delta: 0.04 }, { delta: 0.06 }, { delta: 0.12 }]],
    ['new-material override (open when alone)', [{ openWhenAlone: false }]],
    ['new units / session', [{ newMax: 1 }, { newMax: Infinity }]],
    ['E_open (log of share, in context; chosen ln 0.62)', [{ eOpen: Math.log(0.55) }, { eOpen: Math.log(0.7) }]],
    ['level cap above E_open', [{ capAbove: 0.2 }, { capAbove: Infinity }]],
    ['R_max', [{ rMax: 2 }, { rMax: 5 }]],
    ['p̂ climb', [{ pClimb: 0.6 }, { pClimb: 0.8 }]],
    ['zoom-out reference quantile', [{ zoomQ: 0 }, { zoomQ: 0.5 }]],
    ['process noise qTake (0.02², 0.04²; chosen 0.03²)', [{ qTake: 0.02 ** 2 }, { qTake: 0.04 ** 2 }]],
    ['ρ learned from ctx÷iso (doc)', [{ rhoLearn: true }]],
    ['w', [{ w: 0.04 }, { w: 0.06 }]],
    ['new unit prior fixed 55 %', [{ entryBelowLevel: Infinity }]],
    ['joins in context', [{ joinCtx: false }]],
  ];
  const fmt = (x: unknown) => (x === Infinity ? '∞' : typeof x === 'number' ? String(Math.round(x * 10000) / 10000) : String(x));
  for (const [name, cfgs] of sweeps) for (const c of cfgs) rows.push({ name: `${name}: ${Object.values(c).map(fmt).join(',')}`, m: run({ ...TUNED, ...c }) });
  table(rows, SCOLS);
}
line(`(BPS doc defaults: ${JSON.stringify({ ...BPS_DEFAULT, newMax: BPS_DEFAULT.newMax === Infinity ? 'inf' : BPS_DEFAULT.newMax })}; chosen: ${JSON.stringify(TUNED)}; learner: ${JSON.stringify(LEARNER_DEFAULT)})`);
line(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
