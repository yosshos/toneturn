// SPEC-PRACTICE-LOOP §3.6 (v1.2, owner 2026-12-10: all 13 questions approved): the adaptive challenge's pure policy —
// the spec's worked numbers reproduced, the monotone sweep (I23), the follow-up's bounds (I19), the size against the
// evidence (I22), the hazard's shape (I17, I18) and the episode log.
import { afterEach, describe, expect, it } from 'vitest';
import {
  CHAL_CAP,
  CHAL_GAP,
  CHAL_TAU0,
  chalClose,
  chalCountStart,
  chalDeltaE,
  chalDue,
  chalEvidenceOf,
  chalGrade,
  chalHazard,
  chalMaterial,
  chalMem,
  chalMemSet,
  chalOpen,
  chalSize,
  chalSlope0,
  chalTau,
  chalWhyNot,
  softMin,
  type ChalInst,
} from '../src/engine/challenge';

/** A take of `n` bars of 10 notes with `errs` wrong notes per bar. */
function take(errs: number[], clean = false) {
  const unitNotes: Record<number, number> = {};
  const unitErrors: Record<number, number> = {};
  errs.forEach((e, b) => {
    unitNotes[b] = 10;
    if (e) unitErrors[b] = e;
  });
  const e = errs.reduce((a, x) => a + x, 0) / (errs.length * 10);
  return { clean, acc: 1 - e, timingOk: true, unitErrors, unitNotes };
}

afterEach(() => chalMemSet(null));

describe('§3.6.3 the size: the spec\'s worked numbers', () => {
  it('the Minuet\'s whole run: base ♩91 → challenge ♩107 (+18 %); Δ_E +20 %, Δ_M +25 %', () => {
    const T = 140;
    const s = chalSize({ base: 91, target: T, mu: Math.log(107 / T), sigma: 0.09, nps: (1.5 * 91) / 60, lam: 2 });
    expect(s.dE).toBeCloseTo(0.181, 2);
    expect(s.dM).toBeCloseTo(0.225, 2);
    expect(s.d).toBeCloseTo(0.166, 2);
    expect(s.bpm).toBe(107);
  });
  it('the Minuet at ♩107 missed with 5 % wrong, spread: a follow-up at ♩103 ± 1 (s = 1.16 at ν_eff 2.84)', () => {
    const T = 140;
    const sz = chalSize({ base: 91, target: T, mu: Math.log(107 / T), sigma: 0.09, nps: (1.5 * 91) / 60, lam: 2 });
    const ep = chalOpen(sz, { module: 'piece', mat: 'minuet', area: 'keys', base: 91, target: T, lam: 2 });
    expect(ep.s).toBeCloseTo(1.16, 2);
    const g = chalGrade(ep, take([1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0]));
    expect(g.g).toBe('near');
    expect(g.done).toBe(false);
    expect(Math.abs(g.next! - 103)).toBeLessThanOrEqual(1);
    // (unrounded: 140·e^(ln(107.4/140) − 0.05/1.16) = ♩102.9; from the played ♩107 it is ♩102.5)
    expect(g.next!).toBeGreaterThan(91);
    expect(g.next!).toBeLessThan(107);
  });
  it('In May\'s run: base ♩80 → ♩91 (+13 %): the evidence decides on slow, simple material', () => {
    const T = 96;
    const s = chalSize({ base: 80, target: T, mu: Math.log(89 / T), sigma: 0.076, nps: 1.33, lam: 0.54 });
    expect(s.dE).toBeCloseTo(0.125, 2);
    expect(s.dM).toBeCloseTo(0.307, 2);
    expect(s.bpm).toBe(91);
  });
  it('the table: the same evidence (+24.4 %) on six materials', () => {
    const ub = 0;
    const dE = chalDeltaE(0.2, 0.08, ub, 0.45);
    expect(Math.exp(dE) - 1).toBeCloseTo(0.244, 2);
    const rows: [number, number, ChalInst, number][] = [
      [1.0, 0, 'piano', 0.229],
      [1.5, 0.5, 'piano', 0.229],
      [2.3, 2, 'piano', 0.204],
      [6, 1, 'piano', 0.116],
      [6, 1, 'guitar', 0.098],
      [6, 5, 'piano', 0.095],
    ];
    for (const [nps, lam, inst, want] of rows) {
      const { dM } = chalMaterial(nps, lam, inst);
      expect(Math.exp(softMin(dE, dM)) - 1).toBeCloseTo(want, 2);
    }
  });
});

describe('§3.6.4 grading: the owner\'s example', () => {
  it('+24 % with 10 % spread errors → +14.1 %; then 4 % wrong → +7.9 % (s from the two points: 0.72)', () => {
    const T = 100;
    const ep = chalOpen({ bpm: 124, u: Math.log(1.24), dE: 0.3, dM: Math.log(1.24), d: Math.log(1.24), pc: 0.45, nuEff: 3 }, { module: 'piece', mat: 'x', area: 'keys', base: 100, target: T, lam: 0 });
    expect(ep.s).toBeCloseTo(1.2, 6);
    const g1 = chalGrade(ep, take([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]));
    expect(g1.g).toBe('near');
    expect(Math.exp(g1.ep.uc) - 1).toBeCloseTo(0.141, 3);
    const g2 = chalGrade(g1.ep, take([1, 0, 1, 0, 1, 0, 1, 0, 0, 0]));
    expect(g2.g).toBe('near');
    expect(g2.ep.s).toBeCloseTo(0.72, 2);
    expect(Math.exp(g2.ep.uc) - 1).toBeCloseTo(0.079, 3);
    // N = 2: the third grade ends the episode whatever it is
    const g3 = chalGrade(g2.ep, take([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
    expect(g3.done).toBe(true);
  });
  it('the same miss on other material: +11.6 % at 1.5 nps (s 0.95), +17.3 % at 6 nps (s 1.79)', () => {
    for (const [nu, want] of [[1.5, 0.116], [6, 0.173]] as const) {
      const ep = chalOpen({ bpm: 124, u: Math.log(1.24), dE: 0.3, dM: 0.3, d: 0.215, pc: 0.45, nuEff: nu }, { module: 'piece', mat: 'x', area: 'keys', base: 100, target: 100, lam: 0 });
      const g = chalGrade(ep, take([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]));
      expect(Math.exp(g.ep.uc) - 1).toBeCloseTo(want, 2);
    }
    expect(chalSlope0(1.5)).toBeCloseTo(0.95, 2);
    expect(chalSlope0(6)).toBeCloseTo(1.79, 2);
  });
  it('the outcomes: big (stopped, acc < 0.5, edge at the base), localized (L ≥ 0.6, N_w ≤ 0.35), slower-not-better, timing only', () => {
    const ep = chalOpen({ bpm: 124, u: Math.log(1.24), dE: 0.3, dM: 0.3, d: 0.215, pc: 0.45, nuEff: 3 }, { module: 'piece', mat: 'x', area: 'keys', base: 100, target: 100, lam: 0 });
    expect(chalGrade(ep, { ...take([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), stopped: true }).g).toBe('big');
    expect(chalGrade(ep, take([6, 6, 6, 6, 6, 6, 6, 6, 6, 6])).g).toBe('big');
    // 25 % wrong: the edge is at the base (0.215 − 0.25/1.2 < one step)
    expect(chalGrade(ep, take([3, 2, 3, 2, 3, 2, 3, 2, 3, 2])).big).toBe(true);
    const loc = chalGrade(ep, take([0, 0, 0, 4, 4, 0, 0, 0, 0, 1]));
    expect(loc.g).toBe('local');
    expect(loc.win).toEqual([3, 4]);
    expect(loc.big).toBe(false);
    const g1 = chalGrade(ep, take([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]));
    expect(chalGrade(g1.ep, take([2, 1, 1, 1, 1, 1, 1, 1, 1, 1])).g).toBe('slower');
    const tm = chalGrade(ep, { clean: false, acc: 1, timingOk: false });
    expect(tm.g).toBe('timing');
    expect(Math.exp(tm.ep.uc)).toBeCloseTo(Math.exp(Math.log(1.24) / 2), 3);
    // notes only (an uncalibrated output, a flexible piece): a timing-only failure sets no ceiling, is no big miss
    const no = chalGrade(ep, { clean: false, acc: 1, timingOk: false, notesOnly: true });
    expect(no.done).toBe(true);
    expect(no.ceil).toBeUndefined();
    expect(no.big).toBe(false);
    // a microphone's false wrong notes: 3 % subtracted before grading
    const mic = chalGrade(ep, { ...take([1, 0, 1, 0, 1, 0, 0, 0, 0, 0]), mic: true });
    expect(mic.g === 'clean' || mic.ep.probes[0].e).toBe(0);
  });
  it('I19: every follow-up sits strictly between the base + one step and the try before − one step, falling, at most 2', () => {
    for (const e1 of [0.02, 0.05, 0.08, 0.12, 0.15])
      for (const e2 of [0, 0.01, 0.03, 0.06])
        for (const nu of [1, 3, 6, 9]) {
          const ep = chalOpen({ bpm: 130, u: Math.log(1.3), dE: 0.3, dM: 0.3, d: 0.26, pc: 0.45, nuEff: nu }, { module: 'piece', mat: 'x', area: 'keys', base: 100, target: 100, lam: 0 });
          const spread = (e: number) => take(Array.from({ length: 10 }, () => Math.round(e * 10 * 10) / 10));
          let g = chalGrade(ep, spread(e1));
          let prev = 130;
          let n = 0;
          while (!g.done && g.next) {
            n++;
            expect(g.next).toBeGreaterThanOrEqual(104);
            expect(g.next).toBeLessThanOrEqual(Math.round(prev / 1.04) + 1);
            expect(g.next).toBeLessThan(prev);
            prev = g.next;
            g = chalGrade(g.ep, spread(e2 / n));
          }
          expect(n).toBeLessThanOrEqual(2);
        }
  });
});

describe('I23 / I22: the size follows the evidence and shrinks with speed, complexity and a slower instrument', () => {
  it('never rises with ν (0.5–12), λ (0–8) or a slower instrument; never above Δ_E nor Δ_M', () => {
    const bad: string[] = [];
    for (const dEv of [0.05, 0.12, 0.2, 0.3])
      for (const inst of ['piano', 'guitar', 'bass'] as ChalInst[]) {
        let prevNu = Infinity;
        for (let nu = 0.5; nu <= 12; nu += 0.25) {
          let prevLam = Infinity;
          for (let lam = 0; lam <= 8; lam += 0.5) {
            const { dM } = chalMaterial(nu, lam, inst);
            const d = softMin(dEv, dM);
            if (d > dEv + 1e-12 || d > dM + 1e-12) bad.push(`above a jump at ν ${nu} λ ${lam}`);
            if (d > prevLam + 1e-12) bad.push(`rose with λ at ν ${nu} λ ${lam} ${inst}`);
            prevLam = d;
          }
          const d0 = softMin(dEv, chalMaterial(nu, 2, inst).dM);
          if (d0 > prevNu + 1e-12) bad.push(`rose with ν at ${nu} ${inst}`);
          prevNu = d0;
        }
      }
    for (let nu = 0.5; nu <= 12; nu += 0.5) {
      const p = softMin(0.2, chalMaterial(nu, 2, 'piano').dM);
      const g = softMin(0.2, chalMaterial(nu, 2, 'guitar').dM);
      const b = softMin(0.2, chalMaterial(nu, 2, 'bass').dM);
      if (g > p + 1e-12 || b > g + 1e-12) bad.push(`a slower instrument got more at ν ${nu}`);
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('real items: the Minuet, In May, a T7 scale (8 nps), a level-5 drill', () => {
    const minuet = chalSize({ base: 91, target: 140, mu: Math.log(107 / 140), sigma: 0.09, nps: 2.28, lam: 2 });
    const may = chalSize({ base: 80, target: 96, mu: Math.log(89 / 96), sigma: 0.076, nps: 1.33, lam: 0.54 });
    const t7 = chalSize({ base: 120, target: 140, mu: Math.log(135 / 140), sigma: 0.08, nps: 8, lam: 1 });
    const l5 = chalSize({ base: 100, target: 120, mu: Math.log(115 / 120), sigma: 0.08, nps: 4, lam: 5 });
    for (const s of [minuet, may, t7, l5]) expect(s.d).toBeLessThanOrEqual(Math.min(s.dE, s.dM) + 1e-12);
    expect(t7.dM).toBeLessThan(minuet.dM);
  });
  it('I22: never falls as σ, the pace or β rise; never reaches a fresh ceiling; none under base + 2 steps; ≤ 120 % of the target', () => {
    const base = { base: 90, target: 120, mu: Math.log(100 / 120), sigma: 0.08, nps: 3, lam: 2 };
    let prev = -Infinity;
    for (const sigma of [0.02, 0.05, 0.08, 0.12, 0.2]) {
      const s = chalSize({ ...base, sigma });
      expect(s.u).toBeGreaterThanOrEqual(prev - 1e-12);
      prev = s.u;
    }
    prev = -Infinity;
    for (const pace of [0.67, 0.8, 1, 1.15, 1.28]) {
      const s = chalSize({ ...base, pace });
      expect(s.u).toBeGreaterThanOrEqual(prev - 1e-12);
      prev = s.u;
    }
    prev = -Infinity;
    for (const beta of [-0.15, -0.05, 0, 0.05, 0.15]) {
      const s = chalSize({ ...base, beta });
      expect(s.u).toBeGreaterThanOrEqual(prev - 1e-12);
      prev = s.u;
    }
    const free = chalSize(base);
    const ce = chalSize({ ...base, ceil: { m: free.bpm - 1, e: 92 } });
    expect(ce.bpm === 0 || ce.bpm < free.bpm - 1).toBe(true);
    // at the base: nothing harder than the climb
    expect(chalSize({ ...base, mu: Math.log(90 / 120) - 0.1 }).bpm).toBe(0);
    // the cap
    const hi = chalSize({ ...base, base: 135, mu: Math.log(170 / 120), sigma: 0.2 });
    expect(hi.bpm).toBeLessThanOrEqual(Math.round(120 * CHAL_CAP));
    // a module's cap (Encore's goal, a teacher's tempo)
    expect(chalSize({ ...base, cap: 100 }).bpm).toBeLessThanOrEqual(100);
  });
});

describe('§3.6.2 how often: the hazard', () => {
  it('τ from the clean rate, the streak, the pace, the run lag and a plateau; none in a slump', () => {
    expect(chalTau({ r10: 0.9, streak: 4 })).toBeCloseTo(CHAL_TAU0, 6);
    expect(chalTau({ r10: 0.6, streak: 4 })).toBe(Infinity);
    expect(chalTau({ r10: 0.75, streak: 4 })).toBeCloseTo(CHAL_TAU0 * 2, 6);
    expect(chalTau({ r10: 0.9, streak: 2 })).toBeCloseTo(CHAL_TAU0 * 2, 6);
    expect(chalTau({ r10: 0.9, streak: 4, pace: 1.28 })).toBeLessThan(CHAL_TAU0);
    // the Minuet's run after 11:20: g_lag = 1 + ln(100/91)/0.04 ≈ 3.4
    expect(CHAL_TAU0 / chalTau({ r10: 1, streak: 4, lag: Math.log(100 / 91), runStep: 0.04 })).toBeCloseTo(3.36, 1);
    expect(chalTau({ r10: 0.9, streak: 4, stuck: true })).toBeCloseTo(CHAL_TAU0 / 2, 6);
    expect(chalHazard(8, 8)).toBeCloseTo(1 - Math.exp(-1), 6);
    expect(chalHazard(5, Infinity)).toBe(0);
  });
  it('I11: a whole run that lags the spots has the strictly higher hazard, the more the further behind', () => {
    for (const t of [1, 3, 6, 10]) {
      const none = chalHazard(t, chalTau({ r10: 1, streak: 4 }));
      const some = chalHazard(t, chalTau({ r10: 1, streak: 4, lag: Math.log(100 / 95), runStep: 0.04 }));
      const far = chalHazard(t, chalTau({ r10: 1, streak: 4, lag: Math.log(100 / 85), runStep: 0.04 }));
      expect(some).toBeGreaterThan(none);
      expect(far).toBeGreaterThan(some);
    }
    // no lag (or a run ahead of the spots): the same hazard as a span's
    expect(chalTau({ r10: 1, streak: 4, lag: 0, runStep: 0.04 })).toBeCloseTo(chalTau({ r10: 1, streak: 4 }), 9);
    expect(chalTau({ r10: 1, streak: 4, lag: -0.05, runStep: 0.04 })).toBeCloseTo(chalTau({ r10: 1, streak: 4 }), 9);
  });
  /** A clean learner's session: a take every `sec` seconds, every take eligible but for the gap. */
  function episodes(minutes: number, pace = 1, r = 1, seed = 1, stuck = false, sec = 30): number {
    const ch = chalCountStart();
    const t0 = Date.UTC(2026, 11, 10 + seed, 8);
    let n = 0;
    let tidy = 0;
    const recent: boolean[] = [];
    let state = seed * 9301 + 49297;
    const rnd = () => ((state = (state * 9301 + 49297) % 233280), state / 233280);
    for (let k = 0; (k * sec) / 60 < minutes; k++) {
      const clean = rnd() < r;
      recent.push(clean);
      tidy = clean ? tidy + 1 : 0;
      const now = t0 + k * sec * 1000;
      if (clean && chalDue(ch, { module: 'topic', tidy, takes: k, fails: 0, seed: t0, startedAt: t0, now, minutes: minutes + 0.01, recent, pace, stuck })) {
        n++;
        tidy = 0;
      }
    }
    return n;
  }
  const mean = (f: (s: number) => number) => {
    let a = 0;
    for (let s = 1; s <= 40; s++) a += f(s);
    return a / 40;
  };
  it('I17: more episodes when it goes well — rising with session length and pace; a clean hour has ≥ 3', () => {
    const m15 = mean((s) => episodes(15, 1, 1, s));
    const m30 = mean((s) => episodes(30, 1, 1, s));
    const m60 = mean((s) => episodes(60, 1, 1, s));
    expect(m15).toBeLessThan(m30);
    expect(m30).toBeLessThan(m60);
    expect(m60).toBeGreaterThanOrEqual(3);
    expect(mean((s) => episodes(60, 1.28, 1, s))).toBeGreaterThan(mean((s) => episodes(60, 0.67, 1, s)));
    // a plateau gets more (g_stuck)
    expect(mean((s) => episodes(60, 1, 0.9, s, true))).toBeGreaterThan(mean((s) => episodes(60, 1, 0.9, s, false)));
    // I10: a clean 15-minute session has one
    for (let s = 1; s <= 40; s++) expect(episodes(15, 1, 1, s)).toBeGreaterThanOrEqual(1);
  });
  it('I18: none in a slump (under 60 % of the last 10 clean), with a streak under 2, or after 2 big misses on the span', () => {
    // a 45 % learner: only in the stretches where the last 10 reach 60 % — far fewer than a clean one
    expect(mean((s) => episodes(60, 1, 0.45, s))).toBeLessThan(mean((s) => episodes(60, 1, 1, s)) / 3);
    const ch = chalCountStart();
    const o = { module: 'topic' as const, takes: 20, seed: 1, startedAt: 0, now: 20 * 60_000, minutes: 60 };
    expect(chalDue(ch, { ...o, tidy: 1, fails: 0 })).toBe(false);
    expect(chalDue(ch, { ...o, tidy: 5, fails: 2 })).toBe(false);
    expect(chalDue(ch, { ...o, tidy: 5, fails: 0, recent: [true, false, false, true, false, false, true, false, true, false] })).toBe(false);
  });
  it('I21 / I24: the gap of CHAL_GAP takes, none in the last 5 minutes, none before the cold take, a teacher\'s switch, one gap across modules', () => {
    const ch = chalCountStart();
    const o = { module: 'topic' as const, tidy: 5, fails: 0, seed: 1, startedAt: 0, minutes: 60 };
    // the guarantee: t ≥ 1.5 τ with no episode yet
    expect(chalDue(ch, { ...o, takes: 30, now: 13 * 60_000 })).toBe(true);
    expect(chalDue(ch, { ...o, takes: 30 + CHAL_GAP - 1, now: 40 * 60_000 })).toBe(false);
    expect(chalDue(chalCountStart(), { ...o, takes: 30, now: 56 * 60_000 })).toBe(false);
    expect(chalDue(chalCountStart(), { ...o, takes: 30, now: 20 * 60_000, coldPending: true })).toBe(false);
    expect(chalDue(chalCountStart(), { ...o, takes: 30, now: 20 * 60_000, teacherOff: true })).toBe(false);
    // the same lick just challenged in Encore: By key waits
    chalMem.gap = { 'lick:x': { at: 1000, mod: 'list' } };
    expect(chalDue(chalCountStart(), { ...o, module: 'keySession', takes: 30, now: 20 * 60_000, mat: 'lick:x', wall: 1000 + 60_000 })).toBe(false);
    expect(chalDue(chalCountStart(), { ...o, module: 'keySession', takes: 30, now: 20 * 60_000, mat: 'lick:x', wall: 1000 + 4 * 60_000 })).toBe(true);
  });
  it('I21b: a short run (a workout block) is closed only in its last third, so the daily workout can offer a challenge', () => {
    const o = { module: 'workout' as const, tidy: 5, fails: 0, seed: 1, startedAt: 0, takes: 30 };
    // a 6-minute block: minute 3 is open to the draw, minute 5 is its tail (a flat 5 minutes would close the whole block)
    chalDue(chalCountStart(), { ...o, minutes: 6, now: 3 * 60_000 });
    expect(chalWhyNot).not.toBe('tail');
    expect(chalDue(chalCountStart(), { ...o, minutes: 6, now: 5 * 60_000 })).toBe(false);
    expect(chalWhyNot).toBe('tail');
    // a run of 15 minutes or more keeps the 5-minute tail
    chalDue(chalCountStart(), { ...o, minutes: 20, now: 14 * 60_000 });
    expect(chalWhyNot).not.toBe('tail');
    expect(chalDue(chalCountStart(), { ...o, minutes: 20, now: 16 * 60_000 })).toBe(false);
    expect(chalWhyNot).toBe('tail');
  });
  it('deterministic: the same session replays the same episodes', () => {
    expect(episodes(45, 1, 0.9, 7)).toBe(episodes(45, 1, 0.9, 7));
  });
});

describe('β and the episode log (§3.6.4, §3.6.7)', () => {
  it('β moves toward beating the prediction and is bounded; every episode is logged with what the calibration needs', () => {
    const ep = chalOpen({ bpm: 120, u: Math.log(1.2), dE: 0.2, dM: 0.25, d: 0.18, pc: 0.45, nuEff: 3 }, { module: 'topic', mat: 'scale:C', area: 'keys', base: 100, target: 100, lam: 1, click: 'all', src: 'midi' });
    for (let k = 0; k < 10; k++) {
      const g = chalGrade(ep, { clean: true, acc: 1 });
      chalClose(g.ep, g, k);
    }
    expect(chalMem.beta.keys.b).toBeCloseTo(0.15, 6);
    const e = chalMem.log[chalMem.log.length - 1];
    expect(e).toMatchObject({ mod: 'topic', mat: 'scale:C', area: 'keys', base: 100, bpm: 120, pc: 0.45, out: 'clean', y: 1, click: 'all', src: 'midi' });
    expect(e.probes[0]).toMatchObject({ bpm: 120, g: 'clean' });
    const g = chalGrade(ep, take([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]));
    const g2 = chalGrade(g.ep, take([0, 0, 1, 0, 0, 0, 0, 0, 0, 0]));
    const g3 = chalGrade(g2.ep, take([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], true));
    chalClose(g3.ep, g3, 99);
    const l = chalMem.log[chalMem.log.length - 1];
    expect(l.probes.length).toBe(3);
    expect(l.s).toBeGreaterThan(0);
    expect(l.out).toBe('clean');
    expect(l.y).toBeGreaterThan(0);
    expect(l.y).toBeLessThan(1);
  });
  it('the drills\' evidence adapter replays stored takes through the shared estimator', () => {
    const day = 86_400_000;
    const takes = [80, 84, 88, 92, 96].map((bpm, i) => ({ bpm, clean: true, at: i * 60_000 }));
    const e = chalEvidenceOf(takes, 120, 10 * 60_000);
    expect(e.mu).toBeGreaterThan(Math.log(90 / 120));
    const withMiss = chalEvidenceOf([...takes, { bpm: 104, clean: false, at: 6 * 60_000 }], 120, 10 * 60_000);
    expect(withMiss.mu).toBeLessThan(e.mu);
    const later = chalEvidenceOf(takes, 120, 30 * day);
    expect(later.mu).toBeLessThan(e.mu);
    expect(later.sigma).toBeGreaterThan(e.sigma);
  });
});
