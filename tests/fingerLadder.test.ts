// SPEC-FINGERING F5: the fingering ladder — attempts per planner grid (R13-2, R14-4, R15-2, R16-1, R17-1 cases of G12 /
// G24), the recovery take (R14-1), the edge rules (G17, G20's ramp), and the 3-day simulation (G4, G22).
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { attemptTempi, blockPlan, capOf, day1Tempi, edgeAfterOk, edgeAfterSlip, effectiveNps, fingerAfter, openVisit, recoveryNps, tempoC, tempoS, visitPlan, type FgCtx, type FgResult, type FgTake, type FgVisitState } from '../src/engine/fingering/fingerLadder';
import { bpmOf, npsOf, within2 } from '../src/engine/fingering/marks';
import type { HandState } from '../src/engine/fingering/types';

const E8 = 2;
const KS = { kind: 'marks' as const, pers: [2, 3], itemPer: 2 };
const OC = { kind: 'integer' as const, itemPer: 2 };
const bpms = (xs: number[], per = 2) => xs.map((x) => Math.round(bpmOf(x, per) * 10) / 10);

describe('attempts on each planner grid (§9.2.3)', () => {
  it('old coach, target ♩113, nothing blocking: 113, then 111', () => {
    expect(bpms(attemptTempi(npsOf(113, E8), OC, []))).toEqual([113, 111]);
  });
  it('target ♩112, cap ♩108 (a clean ♩108 today): old coach and list runs 112 then 110; key session 112 and no attempt 2', () => {
    const block = [npsOf(108, E8)];
    expect(bpms(attemptTempi(npsOf(112, E8), OC, block))).toEqual([112, 110]);
    expect(bpms(attemptTempi(npsOf(112, E8), KS, block))).toEqual([112]);
  });
  it('key session, target eighths ♩100: 100, then eighths ♩96, never triplet ♩66 (item ♩99)', () => {
    expect(bpms(attemptTempi(npsOf(100, E8), KS, []))).toEqual([100, 96]);
  });
  it('target ♩110: key session 108 and no attempt 2 (104 is below 0.95 × target); old coach 110 then 108', () => {
    expect(bpms(attemptTempi(npsOf(110, E8), KS, []))).toEqual([108]);
    expect(bpms(attemptTempi(npsOf(110, E8), OC, []))).toEqual([110, 108]);
  });
  it('target ♩94: eighths ♩92, then triplet ♩60 is only 1.3 triplet ♩ below: k = 1', () => {
    expect(bpms(attemptTempi(npsOf(94, E8), KS, []))).toEqual([92]);
  });
  it('sixteenths (A-8), target ♩120 after ♩108: attempt 1 at ♩120, never ♩112; eighths target ♩120: 120 then 116', () => {
    expect(bpms(attemptTempi(npsOf(120, 4), { kind: 'marks', pers: [4], itemPer: 4 }, [npsOf(108, 4)]), 4)).toEqual([120, 116]);
    expect(bpms(attemptTempi(npsOf(120, E8), KS, [npsOf(108, E8)]))).toEqual([120, 116]);
  });
  it('a band fully blocked gives no attempt; an attempt never slides out of the band', () => {
    const all = [npsOf(112, E8), npsOf(108, E8)];
    expect(attemptTempi(npsOf(112, E8), KS, all)).toEqual([]);
    for (const t of [60, 88, 100, 113, 132]) for (const a of attemptTempi(npsOf(t, E8), OC, [])) expect(bpmOf(a, E8)).toBeGreaterThanOrEqual(0.95 * t - 1e-9);
  });
});

describe('the recovery take (§5.5, R14-1) and tempi', () => {
  it('the highest unplayed mark ≥ 2 ♩ below the lowest straight tempo and ≥ the comfort pulse, or none', () => {
    expect(bpmOf(recoveryNps(npsOf(96, E8), E8, [npsOf(96, E8)], npsOf(80, E8))!, E8)).toBe(92);
    expect(recoveryNps(npsOf(96, E8), E8, [], npsOf(96, E8))).toBeNull();
    // never triplet ♩66 under a played eighths ♩100 — the same note value is kept in a visit
    expect(bpmOf(recoveryNps(npsOf(100, E8), E8, [npsOf(100, E8), npsOf(96, E8)], npsOf(60, E8))!, E8)).toBe(92);
  });
  it('T_C = min(session, cap + 1 mark); T_S = min(session − 1 mark, cap); day 1: P0 two marks below E', () => {
    const c = { per: E8, comfort: npsOf(80, E8), session: npsOf(116, E8), cap: npsOf(104, E8) };
    expect(bpmOf(tempoC(c), E8)).toBe(108);
    expect(bpmOf(tempoS(c), E8)).toBe(104);
    expect(bpmOf(tempoC({ ...c, cap: undefined }), E8)).toBe(116);
    const d1 = day1Tempi({ ...c, edge: npsOf(100, E8) });
    expect(bpmOf(d1.p0, E8)).toBe(92);
    expect(bpmOf(d1.ceiling, E8)).toBe(100);
    expect(bpmOf(capOf(npsOf(96, E8), E8), E8)).toBe(100);
  });
  it('H10: C counts at its effective tempo (a P1 take well below its click), A counts nothing', () => {
    expect(effectiveNps({ s: 'C', nps: 4, beats: 16, pauseBeats: 4 })).toBeCloseTo(3.2, 6);
    expect(effectiveNps({ s: 'A', nps: 4 })).toBe(0);
    expect(effectiveNps({ s: 'G', nps: 5, ts: 4 })).toBe(4);
  });
});

describe('the edge (§9.4; G17, G20)', () => {
  const hs = (edge: number): HandState => ({ upd: '', declines: 0, confirms: [], edge: npsOf(edge, E8) });
  const ok = (h: HandState, t: number, day: string, passed: boolean, report = true, mic = false) => edgeAfterOk(h, { t: npsOf(t, E8), day, per: E8, passedCheck: passed, mic, report, now: day });
  it('one OK raises E by ≤ 1 mark, ≤ 2 when the take passes the §11.3 check; the day\'s total ≤ 2', () => {
    expect(bpmOf(ok(hs(96), 120, 'd1', false).edge!, E8)).toBe(100);
    const two = ok(hs(96), 120, 'd1', true);
    expect(bpmOf(two.edge!, E8)).toBe(104);
    expect(bpmOf(ok(two, 120, 'd1', true).edge!, E8)).toBe(104);
    expect(bpmOf(ok(two, 120, 'd2', true).edge!, E8)).toBe(112);
    // on a microphone always ≤ 1 mark a day
    expect(bpmOf(ok(hs(96), 120, 'd1', true, true, true).edge!, E8)).toBe(100);
    // never above the take's tempo
    expect(bpmOf(ok(hs(96), 100, 'd1', true).edge!, E8)).toBe(100);
  });
  it('G20: without answers, clean top takes that pass the check raise E one mark a day; failing takes nothing', () => {
    let h = hs(96);
    for (let d = 0; d < 5; d++) h = ok(ok(h, 132, `d${d}`, true, false), 132, `d${d}`, true, false);
    expect(bpmOf(h.edge!, E8)).toBe(116);
    expect(ok(hs(96), 132, 'x', false, false).edge).toBe(npsOf(96, E8));
  });
  it('slipped at t: E = min(E, one mark below t), floor the comfort pulse; lastSlipAt set', () => {
    const s = edgeAfterSlip(hs(112), { t: npsOf(108, E8), day: 'd', per: E8, comfort: npsOf(80, E8), now: 'now' });
    expect(bpmOf(s.edge!, E8)).toBe(104);
    expect(s.lastSlipAt).toBe('now');
    expect(bpmOf(edgeAfterSlip(hs(112), { t: npsOf(84, E8), day: 'd', per: E8, comfort: npsOf(84, E8), now: 'n' }).edge!, E8)).toBe(84);
  });
});

// ───────────────────────────── the 3-day simulation (G4, G22) ─────────────────────────────

/** A seeded player: clean below a personal edge, with misses above it; "almost" now and then. */
function player(seed: number, edgeBpm: number) {
  const rnd = mulberry32(seed);
  return (t: FgTake): FgResult => {
    const bpm = bpmOf(t.nps, E8);
    const pClean = t.s === 'A' ? 0.9 : bpm <= edgeBpm ? 0.85 : 0.35;
    const x = rnd();
    const verdict = x < pClean ? 'clean' : x < pClean + 0.08 ? 'almost' : 'not';
    const verifiable = t.s !== 'C' || !(t.rung === 3 && bpm > 200);
    return { verdict, verifiable, placed: verdict === 'clean' ? rnd() > 0.1 : false, ms: 22_000 };
  };
}

function runVisit(kind: FgVisitState['kind'], ctx: FgCtx, ceiling: number, plan: ReturnType<typeof blockPlan>, play: (t: FgTake) => FgResult) {
  const takes: { t: FgTake; r: FgResult }[] = [];
  let { state, next } = openVisit({ id: 'v', cellKey: 'c', kind, plan, ceiling, ctx });
  let guard = 0;
  while (next && guard++ < 60) {
    const r = play(next);
    takes.push({ t: next, r });
    const o = fingerAfter(state, r, ctx);
    state = o.state;
    next = o.next;
  }
  return { takes, state };
}

describe('the 3-day simulation (G4, G22)', () => {
  const ctx = (o: Partial<FgCtx> = {}): FgCtx => ({ per: E8, comfort: npsOf(80, E8), session: npsOf(116, E8), cap: npsOf(104, E8), edge: npsOf(100, E8), playedToday: [], blockingToday: [], startRung: 1, hand: 'L', ht: true, takeMs: () => 22_000, ...o });
  for (const seed of Array.from({ length: 40 }, (_, i) => i + 1))
    for (const mic of [false, true])
      it(`seed ${seed}${mic ? ' (mic)' : ''}: no repeated (structure, rung, tempo) but one "almost" hold; no straight tempo twice; budgets hold; clean straight takes climb one mark`, () => {
        const play = player(seed, 108);
        const days: { kind: FgVisitState['kind']; ctx: FgCtx; plan: ReturnType<typeof blockPlan>; ceiling: number }[] = [];
        const c1 = ctx({ mic, day1: day1Tempi(ctx()) });
        days.push({ kind: 'block', ctx: c1, plan: blockPlan({ hand: 'L', ht: true, mic }), ceiling: c1.day1!.ceiling });
        const att = { target: npsOf(120, E8), grid: KS };
        for (let d = 2; d <= 3; d++) {
          const c = ctx({ mic, startRung: d === 2 ? 2 : 3, attempts: att, blockingToday: [npsOf(104, E8)] });
          days.push({ kind: 'visit', ctx: c, plan: visitPlan({ hand: 'L', ht: true, visitNo: d - 2, planDue: false, attempts: true, mic }), ceiling: c.cap! });
        }
        const eff: number[] = [];
        for (const day of days) {
          const { takes, state } = runVisit(day.kind, day.ctx, day.ceiling, day.plan, play);
          // budgets (attempts inside them)
          if (day.kind === 'visit') {
            expect(takes.length).toBeLessThanOrEqual(7);
            expect(takes.reduce((a, x) => a + x.r.ms, 0)).toBeLessThanOrEqual(150_000 + 22_000);
          }
          // no (structure, rung, tempo) twice, except one "almost" hold right after it
          const seen = new Map<string, number>();
          takes.forEach(({ t }, k) => {
            const key = `${t.s}|${t.hand}|${t.rung ?? -1}|${t.nps.toFixed(3)}`;
            if (seen.has(key)) {
              const prev = takes[k - 1];
              expect(prev && `${prev.t.s}|${prev.t.hand}|${prev.t.rung ?? -1}|${prev.t.nps.toFixed(3)}` === key && prev.r.verdict === 'almost').toBe(true);
            }
            seen.set(key, k);
          });
          // no straight tempo twice in the visit (P0, the straight ladder, the attempts), but an "almost" hold
          // (per item: the hand-alone P0 and the HT P0 are different items, so different takes)
          for (const hand of ['L', 'R', 'RL']) {
          const straight = takes.filter((x) => (x.t.s === 'straight' || x.t.s === 'attempt') && (x.t.hand ?? 'RL') === hand);
          straight.forEach((x, k) => {
            const dup = straight.slice(0, k).some((y) => within2(Math.round(bpmOf(x.t.nps, E8)), E8, y.t.nps));
            if (dup) expect(straight[k - 1].r.verdict).toBe('almost');
          });
          }
          // never A or B on a microphone; never HT C on a microphone
          if (mic) expect(takes.some((x) => x.t.s === 'A' || x.t.s === 'B' || (x.t.s === 'C' && x.t.hand === 'RL'))).toBe(false);
          // plain straight takes never exceed the ceiling (the cap / E) — only attempts may
          for (const x of takes.filter((y) => y.t.s === 'straight')) expect(x.t.nps).toBeLessThanOrEqual(day.ceiling + 1e-9);
          // every take is set with known: true (R17-1)
          expect(takes.every((x) => x.t.known)).toBe(true);
          // each clean straight-ladder take below the ceiling is followed by one a mark faster (unless a recovery)
          const ladder = takes.filter((x) => x.t.s === 'straight' && x.t.rung === undefined);
          for (let k = 0; k + 1 < ladder.length; k++)
            if (ladder[k].r.verdict === 'clean' && ladder[k].t.nps < day.ceiling - 1e-9 && ladder[k + 1].t.nps < ladder[k].t.nps) throw new Error('a clean straight take was followed by a slower one');
          eff.push(Math.max(0, ...takes.filter((x) => x.t.s === 'C').map((x) => effectiveNps({ s: 'C', nps: x.t.nps, beats: 16, pauseBeats: x.t.rung === 1 ? 4 : x.t.rung === 2 ? 2 : 1 }))));
          expect(state.takes).toBe(takes.length);
        }
        // G22: the effective difficulty of the C work does not fall across the days (shorter rungs, at the item's tempo)
        // (visits without C work — the budget went to G and the attempts — say nothing about it)
        const withC = eff.filter((x) => x > 0);
        if (!mic && withC.length >= 2) expect(withC[withC.length - 1]).toBeGreaterThanOrEqual(withC[0] - 1e-9);
      });

  it('a clean attempt moves touch point 2 there and ends the window; a missed attempt is followed by attempt 2 only', () => {
    const c = ctx({ attempts: { target: npsOf(120, E8), grid: KS }, blockingToday: [npsOf(104, E8)] });
    let { state, next } = openVisit({ id: 'a', cellKey: 'c', kind: 'attempts', plan: ['attempts'], ceiling: c.cap!, ctx: c });
    expect(next?.s).toBe('attempt');
    expect(bpmOf(next!.nps, E8)).toBe(120);
    let o = fingerAfter(state, { verdict: 'not', ms: 20_000 }, c);
    expect(bpmOf(o.next!.nps, E8)).toBe(116);
    o = fingerAfter(o.state, { verdict: 'clean', ms: 20_000 }, c);
    expect(o.top).toBe(true);
    expect(o.end).toBe(true);
    void state;
  });
});
