// spec-check §2 adversarial sims for the promotion round (owner decision 2026-12-20): the round is an exam, cold + random,
// offered the same session once ready; a fixed retry wait; the retry tests only the failed items. Real engine functions
// (promote, recordTries, closedRecords, roundPasses, composeColdRound, roundCountsNow, retryBasis), never a copy. Practice
// takes carry verdicts too (the kept items' expiry). ROUND_SIM_B=1 measures variant B (the retry waits until the failed
// items came back clean in practice) as a harness gate only.
// BEFORE (the rule up to 0.240: a later session than ready, the most rested items, a whole retry after 3·2^(k−1) sessions)
// was measured with this harness on the old engine; both sets of numbers are in SPEC-AREA-MEASURE §2.5 (owner 2026-12-20).
// Learner model: each take is clean with chance p, else almost (60 %) or not (40 %); one 40-minute session a day (20
// practice takes, 2 min apart, on 12 exercises × 4 keys), ready at tier 3 after the 10th take of day 0; 600 learners.
import { appendFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { composeColdRound, roundSeed, type ColdCand } from '../src/engine/areaRound';
import { closedRecords, promote, recordTries, retryBasis, roundCountsNow, roundPasses, roundTakesOf, type PromotionIn, type RoundRecord, type RoundTake } from '../src/engine/promotion';
import { COLD_GAP_MS, sessionsOf } from '../src/engine/measure/sessionsAdapter';
import type { Verdict } from '../src/engine/drills/types';

/** Sim-only variants for the owner's decision (none is an engine rule; the engine is the default, A):
 *  B  = the retry waits until every failed item came back clean in practice;
 *  C  = a gently growing wait: 2, 3, 4 sessions (cap 4) since the failed round, with the 20 h floor;
 *  CB = C and B;
 *  D  = fixed 2, and from the SECOND retry on (never the first) every failed item needs one clean COLD practice take since the round;
 *  Ap = default': a kept item counts only if it was played clean in practice since the round, else it is re-tested. */
const VARIANT = process.env.ROUND_SIM_VARIANT ?? (process.env.ROUND_SIM_B === '1' ? 'B' : 'A');
const H = 3600_000;
const MIN = 60_000;
const T = 3;
const EXS = 12;
const KEYS = 4;
const DAYS = 30;
const T0 = Date.UTC(2026, 0, 5);

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

interface Learner {
  /** Chance a take of this exercise is clean (on day `day`). */
  p(ex: number, day: number): number;
  /** The exercises the learner practises (default: all). */
  practises?: number[];
  /** Days with no practice (a returner's break). */
  away?: (day: number) => boolean;
}

interface Out {
  firstPass: boolean;
  rounds: number;
  hours: number | null;
}

function verdict(p: number, r: () => number): Verdict {
  if (r() < p) return 'clean';
  return r() < 0.6 ? 'almost' : 'not';
}

/** One learner, ready at tier T in the first session (after its 10th take), practising one 40-minute session a day. */
export function simulate(L: Learner, seed: number): Out {
  const sim = { seed };
  const r = rng(seed);
  const last = new Map<string, number>();
  const exLast = new Map<number, number>();
  const takes: number[] = [];
  const records: RoundRecord[] = [];
  // practice takes that were not clean (exercise → times): the kept items' expiry (retryBasis `missedSince`)
  const misses = new Map<string, number[]>();
  // practice takes that were clean (exercise → times): variant B's gate (measured here only, never in the engine)
  const cleans = new Map<string, number[]>();
  const missedSince = (id: string, since: number) => (misses.get(id) ?? []).some((at) => at > since);
  // practice takes that were clean and cold (the exercise not played in the last COLD_GAP): variant D's gate
  const coldCleans = new Map<string, number[]>();
  const since = (log: Map<string, number[]>, id: string, t: number) => (log.get(id) ?? []).some((at) => at > t);
  const passed = new Map(Array.from({ length: EXS }, (_, e) => [`ex${e}`, T] as [string, number]));
  let readyAt: number | null = null;
  let rounds = 0;
  let firstPass = false;
  const pin = (now: number): PromotionIn => {
    const sessions = sessionsOf(takes.map((at) => ({ at })));
    const recs = closedRecords(records, sessions, now);
    return { ready: readyAt === null ? 2 : T, hw: 2, readyAt: (t) => (t <= T && readyAt !== null ? readyAt : t <= 2 ? T0 : null), tries: (t, after) => recordTries(recs, t, after), sessions };
  };
  // the planner's cold rule (roundPlan.roundItems): the exercise in no key and the item not played in the last COLD_GAP
  const cands = (now: number): ColdCand[] => {
    const out: ColdCand[] = [];
    for (let e = 0; e < EXS; e++)
      for (let k = 0; k < KEYS; k++) {
        const l = last.get(`${e}:${k}`) ?? null;
        const xl = exLast.get(e) ?? null;
        if (xl !== null && now - xl < COLD_GAP_MS) continue;
        if (l !== null && now - l < COLD_GAP_MS) continue;
        out.push({ exerciseId: `ex${e}`, tier: T, key: k, last: l });
      }
    return out;
  };
  const tryRound = (now: number, sessStart: number, day: number): number => {
    const i = pin(now);
    if (!roundCountsNow(i, T, now)) return now;
    const sessions = sessionsOf(takes.map((at) => ({ at })));
    let basis = retryBasis(closedRecords(records, sessions, now), T, missedSince);
    if (basis) {
      const lastAt = records[records.length - 1].takes.at(-1)?.at ?? 0;
      const fails = records.filter((x) => x.status === 'failed').length;
      // C, CB: 2, 3, 4 completed sessions since the failed round (the engine already holds 2 and the 20 h floor)
      const done = sessions.filter((x) => x.start > lastAt && x.start < sessStart).length;
      if ((VARIANT === 'C' || VARIANT === 'CB') && done < Math.min(fails + 1, 4)) return now;
      if ((VARIANT === 'B' || VARIANT === 'CB') && !basis.failed.every((id) => since(cleans, id, lastAt))) return now;
      if (VARIANT === 'D' && fails >= 2 && !basis.failed.every((id) => since(coldCleans, id, lastAt))) return now;
      if (VARIANT === 'Ap') {
        const b = basis;
        const unplayed = b.kept.filter((x) => !since(cleans, x.exerciseId, lastAt));
        basis = { ...b, kept: b.kept.filter((x) => !unplayed.includes(x)), failed: [...b.failed, ...unplayed.map((x) => x.exerciseId)], keys: { ...b.keys, ...Object.fromEntries(unplayed.map((x) => [x.exerciseId, x.key])) } };
      }
    }
    const got = composeColdRound(cands(now), T, { passed, keyed: true, seed: roundSeed(`sim|${sim.seed}|${sessStart}`), ...(basis ? { kept: basis.kept, prefer: Object.fromEntries(basis.failed.map((x) => [x, basis.keys[x] ?? null])) } : {}) });
    if (!got) return now;
    rounds++;
    const id = `r${rounds}`;
    const ts: RoundTake[] = [];
    let at = now;
    for (const c of got.items) {
      at += 2 * MIN;
      const e = Number(c.exerciseId.slice(2));
      const v = verdict(L.p(e, day), r);
      ts.push({ exerciseId: c.exerciseId, key: c.key, verdict: v, tier: T, at });
      takes.push(at);
      last.set(`${e}:${c.key}`, at);
      exLast.set(e, at);
    }
    const ok = roundPasses('cold-takes', roundTakesOf({ kept: basis?.kept, takes: ts }));
    if (rounds === 1) firstPass = ok;
    records.push({ id, course: 'keys', area: 'technique', t: T, kind: 'cold-takes', deviceId: 'd', startedAt: now, status: ok ? 'passed' : 'failed', retry: !!basis, takes: ts, shown: true, items: got.items.map((c) => c.exerciseId), v: 1, ...(basis ? { kept: basis.kept } : {}) });
    return at;
  };
  const pool = L.practises ?? Array.from({ length: EXS }, (_, e) => e);
  for (let day = 0; day < DAYS; day++) {
    if (L.away?.(day)) continue;
    let now = T0 + day * 24 * H + 18 * H;
    const sessStart = now;
    // a round waiting from an earlier session is folded in as the session's first cold takes
    if (readyAt !== null) now = tryRound(now, sessStart, day);
    for (let n = 0; n < 20; n++) {
      now += 2 * MIN;
      const e = pool[Math.floor(r() * pool.length)];
      const k = Math.floor(r() * KEYS);
      const wasCold = (exLast.get(e) ?? -Infinity) <= now - COLD_GAP_MS;
      takes.push(now);
      last.set(`${e}:${k}`, now);
      exLast.set(e, now);
      const pv = verdict(L.p(e, day), r);
      const log = pv === 'clean' ? cleans : misses;
      log.set(`ex${e}`, [...(log.get(`ex${e}`) ?? []), now]);
      if (pv === 'clean' && wasCold) coldCleans.set(`ex${e}`, [...(coldCleans.get(`ex${e}`) ?? []), now]);
      if (day === 0 && n === 9) {
        readyAt = now;
        // the same session, once ready: offered at once when a cold round draws
        now = tryRound(now + MIN, sessStart, day);
      }
    }
    const lv = promote(pin(now + MIN)).level;
    if (lv !== null && lv >= T) return { firstPass, rounds, hours: (records[records.length - 1].takes.at(-1)!.at! - readyAt!) / H };
  }
  return { firstPass, rounds, hours: null };
}

function run(name: string, L: Learner, n = 600) {
  let first = 0;
  let within = 0;
  let rounds = 0;
  const hs: number[] = [];
  for (let s = 1; s <= n; s++) {
    const o = simulate(L, s * 7919);
    if (o.firstPass) first++;
    if (o.hours !== null) {
      within++;
      hs.push(o.hours);
      rounds += o.rounds;
    }
  }
  hs.sort((a, b) => a - b);
  const med = hs.length ? hs[Math.floor(hs.length / 2)] : null;
  const res = { name, firstPass: first / n, passIn30d: within / n, medianHours: med === null ? null : Math.round(med), roundsToPass: within ? +(rounds / within).toFixed(2) : null };
  console.log(JSON.stringify(res));
  // ROUND_SIM_OUT=<file>: the numbers for the spec (vitest hides a passing test's console)
  if (process.env.ROUND_SIM_OUT) appendFileSync(process.env.ROUND_SIM_OUT, JSON.stringify(res) + '\n');
  return res;
}

const flat = (p: number): Learner => ({ p: () => p });

describe('round exam sims (spec-check §2)', () => {
  it('lucky-sloppy, memoriser, returner, genuine', () => {
    const lucky3 = run('lucky p=0.3', flat(0.3));
    const lucky5 = run('lucky p=0.5', flat(0.5));
    run('lucky p=0.7', flat(0.7));
    const mem = run('memoriser (0.95 on 3 rehearsed, 0.35 else)', { p: (e) => (e < 3 ? 0.95 : 0.35), practises: [0, 1, 2] });
    const fresh35 = run('fresh-material control p=0.35', flat(0.35));
    run('returner (away days 1-21, p 0.9 -> 0.5 on return)', { p: (_, d) => (d === 0 ? 0.9 : 0.5), away: (d) => d >= 1 && d <= 21 });
    const strong = run('genuine strong p=0.9', flat(0.9));
    if (VARIANT !== 'A') return;
    expect(lucky3.firstPass).toBeLessThan(0.4);
    expect(lucky5.firstPass).toBeGreaterThan(0);
    expect(mem.firstPass).toBeLessThanOrEqual(fresh35.firstPass + 0.1);
    expect(strong.passIn30d).toBeGreaterThan(0.95);
    // default 2026-12-20 (kept for one retry, expiring on a practice miss): the lucky-sloppy player no longer piles up kept
    // takes into a near-certain level (as asked, 99 % within 30 days; this default 81 %, SPEC-AREA-MEASURE §2.5 table)
    expect(lucky3.passIn30d).toBeLessThan(0.9);
    // a genuine learner is not slowed by it
    expect(lucky5.medianHours ?? Infinity).toBeLessThanOrEqual(72);
    // a genuine strong learner is not slowed: the round comes the same session (median 0 h from ready; 24 h before)
    expect(strong.medianHours).toBeLessThanOrEqual(24);
  });
});
