// SPEC-VARIATION-LOAD L1 / L2: the load model from priors (§4.4 table), the owner's ♩120 → ♩56 example, the count cap by
// the WEAKEST credited area (owner default Q3, now final), the start band 35–75 % never above the plain tempo (Q4), the
// one-new rule, the slow floor. Constants are read from load.ts, never hardcoded.
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { comboLoad, comboRoom, comboRoomWhy, comboRho, comboStart, COMBO_START, GAMMA_PRIOR, isMastered, kCap, K_TABLE, learnLoad, loadIn, RHO_FLOOR, RHO_MASTERED, RHO_PRIOR, rhoOthers, slowFloor, slowNext, SLOW_MAX_IBI, verdictWeight } from '../src/engine/drills/load';
import { exprMark, OWNER_DEFAULTS, type ExprValue } from '../src/engine/drills/expr';
import type { ItemState } from '../src/engine/drills/types';

const d = generate({ family: 'scales', kind: 'scale', key: 2, hands: 'RL', scale: 'major', octaves: 2 });
const V = (axis: ExprValue['axis'], value: string, from?: ExprValue['from']): ExprValue => ({ axis, value, ...(from ? { from } : {}) });
const stac = V('artic', 'staccato');
const cresc = V('loud-shape', 'cresc', 'p');
const pp = V('loud', 'p');
const acc = V('accent', 'every-2');

describe('load model (priors)', () => {
  it('the count cap follows the research table by the weakest area', () => {
    expect(OWNER_DEFAULTS.kBy).toBe('weakest');
    expect(K_TABLE.length).toBeGreaterThan(3);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((w) => kCap(w))).toEqual([1, 1, 1, 2, 3, 3, 3, 3, 4]);
    expect([0, 3, 6, 8].map((w) => kCap(w, true))).toEqual([1, 2, 3, 3]);
  });
  it('§4.4: new + mastered values on a base at target — 1, 2, 3 fit the budget, 4 does not on priors', () => {
    const mastered = new Set([exprMark(stac), exprMark(pp), exprMark(acc)]);
    const i = loadIn(d, { W: { dynamics: 8, articulation: 8, balance: 8, pulse: 8, subdivision: 8 }, mastered, cleanNps: 4, targetNps: 4 });
    const newV = V('loud-shape', 'dim', 'f');
    // a frontier value (gap 0) costs −ln 0.75 only when W equals its opening; here W 8 ≥ open + 3: the 0.92 prior
    const fresh = loadIn(d, { W: { dynamics: 7, articulation: 8 }, mastered, cleanNps: 4, targetNps: 4 });
    expect(comboRho([newV], fresh)).toBeCloseTo(RHO_PRIOR[0], 5);
    const B = -Math.log(RHO_FLOOR);
    expect(comboLoad([newV], fresh)).toBeLessThan(B);
    expect(comboLoad([newV, stac], fresh)).toBeCloseTo(-Math.log(RHO_PRIOR[0]) - Math.log(RHO_MASTERED) - Math.log(GAMMA_PRIOR), 5);
    expect(comboLoad([newV, stac], fresh)).toBeLessThan(B);
    expect(comboLoad([newV, stac, acc], fresh)).toBeLessThan(B);
    expect(comboLoad([newV, stac, acc, V('swing', 'triplet')], fresh)).toBeGreaterThan(B);
    void i;
  });
  it('the owner example: D major 2 octaves HT ♩120; mastered crescendo (ρ 0.90 learned) + a new staccato value → ♩56', () => {
    const toLeg = V('artic', 'portato');
    const est = { lnRho: { [exprMark(cresc)]: Math.log(0.9) } };
    const i = loadIn(d, { W: { dynamics: 6, articulation: 5 }, mastered: new Set([exprMark(cresc)]), cleanNps: 4, targetNps: 4, est });
    // portato opens at L5 (gap 0: ρ 0.75) — the spec's to-legato is held until its mark is drawn; same cost row
    expect(comboRho([cresc, toLeg], i)).toBeCloseTo(0.9 * 0.75 * GAMMA_PRIOR, 3);
    const s = comboStart([cresc, toLeg], i, 120);
    expect(s).toEqual({ bpm: 56 });
    expect(COMBO_START).toBe(0.8);
  });
  it('the start stays inside 35–75 % of the plain tempo and never above it', () => {
    const i = loadIn(d, { W: { dynamics: 8, articulation: 8 }, mastered: new Set([exprMark(pp)]), cleanNps: 4, targetNps: 4 });
    for (const base of [60, 96, 120, 176]) {
      const s = comboStart([pp], i, base) as { bpm: number };
      expect(s.bpm).toBeLessThanOrEqual(base);
      expect(s.bpm).toBeGreaterThanOrEqual(Math.floor(OWNER_DEFAULTS.startBand[0] * base) - 2);
      expect(s.bpm).toBeLessThanOrEqual(Math.ceil(OWNER_DEFAULTS.startBand[1] * base) + 2);
    }
    // first contact with a pulse-free value: one untimed take
    expect(comboStart([stac], i, 120, { firstContact: true, freeOk: true })).toEqual({ untimed: true });
    // the expected tempo under the musical floor: not offered on this base
    expect(comboStart([stac], i, 40, { floorBpm: 40 })).toBeNull();
  });
  it('one new value per take; the weakest area caps the count (independence)', () => {
    // strong Touch, weak Time: a Touch-only stack may hold 3; a take with a Time axis holds 1
    const i = loadIn(d, { W: { dynamics: 6, articulation: 6, subdivision: 1, pulse: 1 }, mastered: new Set([exprMark(stac), exprMark(pp)]), cleanNps: 4, targetNps: 4 });
    expect(comboRoom([stac], acc, i)).toBe(true);
    expect(comboRoomWhy([stac], V('swing', 'triplet'), i)).toBe('k');
    const two = new Set<string>();
    const j = loadIn(d, { W: { dynamics: 6, articulation: 6 }, mastered: two, cleanNps: 4, targetNps: 4 });
    expect(comboRoomWhy([stac], acc, j)).toBe('one-new');
    // hard material (base at 70 % of target) leaves room for one value only
    const hard = loadIn(d, { W: { dynamics: 6, articulation: 6 }, mastered: new Set([exprMark(stac)]), cleanNps: 2.8, targetNps: 4 });
    expect(comboRoomWhy([V('loud-shape', 'dim', 'f')], stac, hard)).toBe('budget');
  });
  it('mastered = clean at ≥ 0.95 × the ceiling in 2 sessions ≥ 2 h apart', () => {
    const st = (ats: string[]): ItemState => ({ history: ats.map((at) => ({ at, bpm: 116, cv: 0 })) }) as unknown as ItemState;
    expect(isMastered(st(['2026-12-10T10:00:00Z', '2026-12-10T10:30:00Z']), 120)).toBe(false);
    expect(isMastered(st(['2026-12-10T10:00:00Z', '2026-12-10T13:00:00Z']), 120)).toBe(true);
    expect(isMastered(st(['2026-12-10T10:00:00Z', '2026-12-10T13:00:00Z']), 130)).toBe(false);
  });
  it('§6A.4 weights: met alone 1, met under load 2 − ρ, missed under load ρ (the rest is the residual)', () => {
    expect(verdictWeight(true, 0, 1)).toEqual({ ok: 1, n: 1, residual: 0 });
    expect(verdictWeight(true, 1, 0.8).ok).toBeCloseTo(1.2);
    expect(verdictWeight(false, 1, 0.8)).toEqual({ ok: 0, n: 0.8, residual: expect.closeTo(0.2) });
    const i = loadIn(d, { W: { dynamics: 4, articulation: 4 }, mastered: new Set(), cleanNps: 4, targetNps: 4 });
    expect(rhoOthers([cresc], cresc, i)).toBe(1);
    expect(rhoOthers([stac, cresc], cresc, i)).toBeLessThan(1);
  });
  it('learned estimates shrink to the prior and γ̂ stays in its clamp; a censored reading never lowers', () => {
    const prior = () => 0.75;
    const e = learnLoad([{ S: [stac], rho: 0.5 }, { S: [stac], rho: 0.5 }, { S: [stac], rho: 0.99, censored: true }], prior);
    expect(Math.exp(e.lnRho![exprMark(stac)])).toBeGreaterThan(0.5);
    expect(Math.exp(e.lnRho![exprMark(stac)])).toBeLessThan(0.75);
    const g = learnLoad([{ S: [stac, cresc], rho: 0.05 }], prior);
    expect(Math.exp(g.lnGamma!)).toBeGreaterThanOrEqual(0.6 - 1e-9);
  });
});

describe('the slow side (VL §9.3, RESEARCH-SLOW-TEMPO)', () => {
  it('floors ♩60 → ♩50 → ♩40 (♩36 ballads at 7–8), none below Time · pulse 3, never a beat over 1.7 s', () => {
    expect([0, 2, 3, 4, 5, 6, 7, 8].map((w) => slowFloor(w))).toEqual([null, null, 60, 50, 50, 40, 40, 40]);
    expect(slowFloor(7, true)).toBe(36);
    expect(60 / (slowFloor(8, true) ?? 60)).toBeLessThanOrEqual(SLOW_MAX_IBI);
    expect(slowNext(null, 3)).toBe(72);
    expect(slowNext(60, 3)).toBeNull();
    expect(slowNext(60, 4)).toBe(56);
  });
});
