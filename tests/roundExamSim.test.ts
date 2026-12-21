// spec-check §2 adversarial sims for the promotion round (owner decisions 2026-12-20 and 2026-12-21): the round is an exam,
// cold + random, offered the same session once ready; the retry wait grows 2, 3, 4 sessions (retryWait, RETRY_SESSIONS_FIRST
// / RETRY_SESSIONS_MAX); the retry tests only the failed items, and a clean take is kept only once the item was played
// clean in practice since the round (default', retryBasis + RetryPractice). Real engine functions (promote, recordTries,
// closedRecords, roundPasses, composeColdRound, roundCountsNow, retryBasis), never a copy; the retry composed as the
// planner composes it (roundPlan.ts roundItems: kept + prefer only when the basis re-tests). Practice takes carry verdicts.
// BEFORE (the rule up to 0.240: a later session than ready, the most rested items, a whole retry after 3·2^(k−1) sessions)
// was measured with this harness on the old engine; both sets of numbers are in SPEC-AREA-MEASURE §2.5 (owner 2026-12-20).
// Learner model: each take is clean with chance p, else almost (60 %) or not (40 %); one 40-minute session a day (20
// practice takes, 2 min apart, on 12 exercises × 4 keys), ready at tier 3 after the 10th take of day 0; 600 learners.
import { appendFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { composeColdRound, roundSeed, type ColdCand } from '../src/engine/areaRound';
import { closedRecords, promote, recordTries, retryBasis, retryWait, RETRY_SESSIONS_FIRST, RETRY_SESSIONS_MAX, roundCountsNow, roundPasses, roundTakesOf, type PromotionIn, type RetryPractice, type RoundRecord, type RoundTake } from '../src/engine/promotion';
import { COLD_GAP_MS, sessionsOf } from '../src/engine/measure/sessionsAdapter';
import type { Verdict } from '../src/engine/drills/types';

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
  // practice takes by verdict (exercise → times): what keeps a clean round take (retryBasis `RetryPractice`)
  const misses = new Map<string, number[]>();
  const cleans = new Map<string, number[]>();
  const since = (log: Map<string, number[]>, id: string, t: number) => (log.get(id) ?? []).some((at) => at > t);
  const practice: RetryPractice = { cleanSince: (id, t) => since(cleans, id, t), missedSince: (id, t) => since(misses, id, t) };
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
    const b = retryBasis(closedRecords(records, sessions, now), T, practice);
    const basis = b && b.retest ? b : null;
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
      takes.push(now);
      last.set(`${e}:${k}`, now);
      exLast.set(e, now);
      const pv = verdict(L.p(e, day), r);
      const log = pv === 'clean' ? cleans : misses;
      log.set(`ex${e}`, [...(log.get(`ex${e}`) ?? []), now]);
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
    const mem = run('memorizer (0.95 on 3 rehearsed, 0.35 else)', { p: (e) => (e < 3 ? 0.95 : 0.35), practises: [0, 1, 2] });
    const fresh35 = run('fresh-material control p=0.35', flat(0.35));
    run('returner (away days 1-21, p 0.9 -> 0.5 on return)', { p: (_, d) => (d === 0 ? 0.9 : 0.5), away: (d) => d >= 1 && d <= 21 });
    const strong = run('genuine strong p=0.9', flat(0.9));
    expect(lucky3.firstPass).toBeLessThan(0.4);
    expect(lucky5.firstPass).toBeGreaterThan(0);
    expect(mem.firstPass).toBeLessThanOrEqual(fresh35.firstPass + 0.1);
    expect(strong.passIn30d).toBeGreaterThan(0.95);
    // owner 2026-12-21 (C + default'): the wait grows 2, 3, 4 sessions and a clean take is kept only once played clean in
    // practice: the lucky-sloppy player reaches the level within 30 days about 2 times in 3 (66 %; fixed wait as asked
    // 99 %, the 2026-12-20 default 81 %, before 0.241 45 %: SPEC-AREA-MEASURE §2.5 table)
    expect([1, 2, 3, 4, 5].map(retryWait)).toEqual([RETRY_SESSIONS_FIRST, RETRY_SESSIONS_FIRST + 1, RETRY_SESSIONS_MAX, RETRY_SESSIONS_MAX, RETRY_SESSIONS_MAX]);
    expect(lucky3.passIn30d).toBeLessThan(0.75);
    // the memoriser gains no more than he did under the fixed wait (within 0.15 of the fresh-material control over a month)
    expect(mem.passIn30d).toBeLessThanOrEqual(fresh35.passIn30d + 0.15);
    // a genuine learner is not slowed by it
    expect(lucky5.medianHours ?? Infinity).toBeLessThanOrEqual(72);
    // a genuine strong learner is not slowed: the round comes the same session (median 0 h from ready; 24 h before)
    expect(strong.medianHours).toBeLessThanOrEqual(24);
  });
});
