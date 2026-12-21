// docs/SPEC-PROGRESS-MODEL.md v12.18 §3, §3A.4 (phase E engine): readiness, the SPRT round, grouping, placed-only,
// coverage, round records and their merge (G5-th, G8-i, Ear-MAP-2 `ear-map-2-improv`, the R6 case, pm-ear-trial-*).
import { describe, expect, it } from 'vitest';
import {
  abandonRound, ageRound, answerRound, asSeenBy, coldRuleOk, contentReport, coveragePicks, earAreaLevel, earLevelOf, earReadiness,
  eligibleSet, isPlacedOnly, isRetryAt, itemFloorOk, markCold, mergeEarTrials, mergeRound, mergeRounds, newRound, readinessThreshold, resumeRound,
  roundOffer, roundTiers, roundView, seededCap, sprtBounds, sprtDecide, sprtStep, workingTier, compactRounds, retainTrials,
  type EarArea, type EarRound, type EarTierEntry, type EarTrial,
} from '../src/engine/earLevel';
import { retryWait } from '../src/engine/promotion';
import { courseLevel } from '../src/engine/progressModel';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { EAR_TIER_FIXTURE as T } from './pmEarTierFixture';

const H = 3_600_000;
const D = 24 * H;
const T0 = Date.UTC(2026, 11, 1, 9);
const utcDay = (ts: number) => new Date(ts).toISOString().slice(0, 10);

let seq = 0;
const trial = (area: EarArea, t: number, ex: string, ts: number, s: number, k = 4, extra: Partial<EarTrial> = {}): EarTrial => ({ id: `d:${seq++}`, area, t, ex, k, s, v: 1, aided: false, twoChoice: false, inRound: true, roundAnswer: false, cold: true, ch: 'lesson', ts, deviceId: 'd', ...extra });

/** Per exercise, `days` days × `perDay` trials (one sitting each), `correct` of every `perDay` right. */
function practise(area: EarArea, t: number, exs: string[], o: { days: number; perDay: number; correct: (dayIdx: number, i: number) => boolean; start?: number }): EarTrial[] {
  const out: EarTrial[] = [];
  for (const ex of exs) for (let d = 0; d < o.days; d++) for (let i = 0; i < o.perDay; i++) out.push(trial(area, t, ex, (o.start ?? T0) + d * D + i * 60_000, o.correct(d, i) ? 1 : 0));
  return markCold(out);
}

describe('§3.4 content, grouping and placed-only', () => {
  it('E(t) excludes written dictation; |E| per tier as the §3.4 table', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => eligibleSet(T, 'pitch', t).length)).toEqual([3, 4, 1, 3, 1, 1, 3, 0, 3]);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((t) => eligibleSet(T, 'harmony', t).length)).toEqual([1, 1, 2, 2, 3, 4, 4, 6]);
  });
  it('Melody T7 has no content: after Level 6 the working tier is T8 (m7); a placed area works at its placed tier', () => {
    expect(roundTiers(T, 'pitch')).toEqual([0, 1, 2, 3, 4, 5, 6, 8]);
    expect(workingTier(T, 'pitch', 6, null)).toBe(8);
    expect(workingTier(T, 'pitch', null, null)).toBe(0);
    expect(workingTier(T, 'pitch', 1, 4)).toBe(4);
    expect(workingTier(T, 'pitch', 8, null)).toBeNull(); // top of the content
    expect(workingTier(T, 'reading', null, null)).toBe(4); // first content tier, never a T0 that does not exist
  });
  it('ear-map-2-improv: Improvisation is placed-only (a warning, not an error), outside N, never offered a round', () => {
    const rep = contentReport(T);
    expect(rep.errors).toEqual([]);
    expect(rep.placedOnly).toEqual(['improv']);
    expect(rep.gaps).toContainEqual({ area: 'pitch', tier: 2, eligible: 1 });
    expect(isPlacedOnly(T, 'improv', null, 2)).toBe(true);
    expect(isPlacedOnly(T, 'improv', null, null)).toBe(true);
    const row = earAreaLevel({ table: T, area: 'improv', placed: 2, trials: [], rounds: [], me: 'A', now: T0 });
    expect(row.row.status).toBe('placed-only');
    expect(row.row.counted).toBe(false);
    expect(row.row.level).toBeNull();
    expect(roundOffer({ table: T, area: 'improv', level: null, placed: 2, trials: [], rounds: [], me: 'A', now: T0, today: '2026-12-01', warmth: [], dueToday: () => false, inEarSession: true }).reason).toBe('placed-only');
  });
  it('pm-course-placed-only: the Ear course majority leaves the placed-only area out', () => {
    const areas = [3, 3, 3, 2, 2].map((l, i) => ({ area: ['pitch', 'harmony', 'rhythm', 'reading', 'theory'][i], status: 'ranked' as const, level: l }));
    expect(courseLevel([...areas, { area: 'improv', status: 'placed-only', level: null }], { l: 3, nLast: 5 }, { practised: true }).counted).toBe(5);
  });
});

describe('§3.2a trials: cold, merge, retention (pm-ear-trial-*)', () => {
  it('first 5 per exercise per 8 hours are cold, re-evaluated over the merged order of two devices', () => {
    const a = [0, 1, 2, 3].map((i) => trial('pitch', 0, 'octave:1', T0 + i * 1000, 1, 4, { id: `A${i}`, deviceId: 'A', cold: true }));
    const b = [0, 1, 2, 3].map((i) => trial('pitch', 0, 'octave:1', T0 + 500 + i * 1000, 1, 4, { id: `B${i}`, deviceId: 'B', cold: true }));
    const m = mergeEarTrials(a, b);
    expect(m.filter((x) => x.cold)).toHaveLength(5);
    expect(mergeEarTrials(m, a)).toEqual(m);
    const later = markCold([...m, trial('pitch', 0, 'octave:1', T0 + 9 * H, 1)]);
    expect(later[later.length - 1].cold).toBe(true);
  });
  it('the trial type carries every readiness field; retention keeps everything since the boundary plus 400 per exercise', () => {
    const x = trial('pitch', 0, 'octave:1', T0, 1);
    for (const f of ['id', 'area', 't', 'ex', 'k', 's', 'v', 'aided', 'twoChoice', 'inRound', 'roundAnswer', 'cold', 'ch', 'ts', 'deviceId']) expect(x).toHaveProperty(f);
    const many = Array.from({ length: 450 }, (_, i) => trial('pitch', 0, 'octave:1', T0 + i * H, 1));
    expect(retainTrials(many, null)).toHaveLength(400);
    expect(retainTrials(many, T0 + 10 * H)).toHaveLength(439);
  });
  it('pm-ear-trial-survives-event-cap: readiness reads only the trial store (instrument events cannot evict it)', () => {
    const ex = eligibleSet(T, 'harmony', 4);
    const tr = practise('harmony', 4, ex, { days: 4, perDay: 5, correct: () => true });
    const r1 = earReadiness({ table: T, area: 'harmony', t: 4, trials: tr, now: T0 + 10 * D, dayOf: utcDay });
    expect(r1.statReady).toBe(true);
  });
});

describe('§3.2 readiness (G5-th)', () => {
  it('thresholds: 0.9 for |E| ≤ 4, 0.8 for |E| ≥ 5', () => {
    expect(readinessThreshold(4)).toBe(0.9);
    expect(readinessThreshold(5)).toBe(0.8);
  });
  it('|E| = 4 at P ≈ 0.85 is not ready; |E| = 5 at P ≈ 0.85 is ready', () => {
    const mk = (n: number): EarTierEntry[] => Array.from({ length: n }, (_, i) => ({ area: 'harmony', topic: `x${i}`, level: 1, tier: 5, inRound: true }));
    for (const n of [4, 5]) {
      const table = mk(n);
      let hit = false;
      // sweep accuracy patterns until P(q ≥ 0.7) lands in [0.8, 0.9)
      for (let c = 10; c >= 5 && !hit; c--)
        for (let days = 3; days <= 6 && !hit; days++)
          for (let perDay = 2; perDay <= 5 && !hit; perDay++) {
            const tr = practise('harmony', 5, table.map((e) => `${e.topic}:1`), { days, perDay, correct: (d, i) => (d * perDay + i) % 10 < c });
            const r = earReadiness({ table, area: 'harmony', t: 5, trials: tr, now: T0 + 9 * D, dayOf: utcDay });
            if (r.prob >= 0.8 && r.prob < 0.9 && r.n >= 20 && r.days >= 3 && r.records.every((x) => x.usable)) {
              hit = true;
              expect(r.ready).toBe(n >= 5);
            }
          }
      expect(hit, `found a P ≈ 0.85 fixture for |E| = ${n}`).toBe(true);
    }
  });
  it('an exercise never practised keeps the tier unready (no chosen subset)', () => {
    const ex = eligibleSet(T, 'harmony', 5);
    const tr = practise('harmony', 5, ex.slice(0, 3), { days: 4, perDay: 5, correct: () => true });
    const r = earReadiness({ table: T, area: 'harmony', t: 5, trials: tr, now: T0 + 9 * D, dayOf: utcDay });
    expect(r.statReady).toBe(false);
    expect(r.uncovered).toEqual([ex[3]]);
  });
  it('aided (hinted), two-choice, out-of-round and round answers never count (R-hint, m9)', () => {
    const ex = eligibleSet(T, 'pitch', 0);
    const flags: Partial<EarTrial>[] = [{ aided: true }, { twoChoice: true }, { inRound: false }, { roundAnswer: true }];
    for (const f of flags) {
      const tr = practise('pitch', 0, ex, { days: 4, perDay: 5, correct: () => true }).map((x) => ({ ...x, ...f }));
      expect(earReadiness({ table: T, area: 'pitch', t: 0, trials: tr, now: T0 + 9 * D, dayOf: utcDay }).statReady).toBe(false);
    }
  });
  it('the R6 case: readiness never creates a level', () => {
    const ex = eligibleSet(T, 'pitch', 0);
    const tr = practise('pitch', 0, ex, { days: 4, perDay: 5, correct: () => true });
    const a = earAreaLevel({ table: T, area: 'pitch', placed: null, trials: tr, rounds: [], me: 'A', now: T0 + 9 * D, dayOf: utcDay });
    expect(a.row.level).toBeNull();
    expect(a.state).toBe('ready');
    expect(a.row.status).toBe('ear-ready');
    expect(a.row.provisional).toBe(false);
  });
});

describe('§3.3 the SPRT (G8-i)', () => {
  it('reproduces the simulated rates per k (± 2 points)', () => {
    const rng = mulberry32(20261201);
    const run = (k: number, q: number) => {
      const g = 1 / k;
      const pc = g + (1 - g) * q;
      let llr = 0;
      for (let n = 1; n <= 30; n++) {
        llr += sprtStep(k, rng() < pc);
        const d = sprtDecide(llr, n, false);
        if (d) return d === 'pass';
      }
      return false;
    };
    const rate = (k: number, q: number, N = 20000) => {
      let p = 0;
      for (let i = 0; i < N; i++) if (run(k, q)) p++;
      return (100 * p) / N;
    };
    expect(Math.abs(rate(4, 0.5) - 4.7)).toBeLessThan(2);
    expect(Math.abs(rate(4, 0.75) - 69.4)).toBeLessThan(2);
    expect(Math.abs(rate(3, 0.75) - 62.9)).toBeLessThan(2);
    expect(Math.abs(rate(5, 0.5) - 5.6)).toBeLessThan(2);
  });
  it('no decision before 10 items; a retry at item 30 with LLR = 0.6 · ln((1 − β)/α) fails, the same LLR passes a first round', () => {
    expect(sprtDecide(99, 9, false)).toBeNull();
    const retryLlr = 0.6 * sprtBounds(true).pass;
    expect(sprtDecide(retryLlr, 30, true)).toBe('fail');
    expect(sprtDecide(retryLlr, 30, false)).toBe('pass');
    expect(sprtBounds(false).alpha).toBe(0.05);
    expect(sprtBounds(true).alpha).toBe(0.005);
  });
  it('a round decides as answers come; round answers carry the decision', () => {
    let r = newRound({ area: 'pitch', t: 0, deviceId: 'A', startedAt: T0, localDay: '2026-12-01', retry: false });
    for (let i = 0; i < 30 && r.status === 'open'; i++) r = answerRound(r, { k: 4, correct: true }, T0 + i);
    expect(r.status).toBe('passed');
    expect(r.answered).toBeGreaterThanOrEqual(10);
    expect(earLevelOf([r], 'pitch')).toBe(0);
  });
});

describe('§3.3 abandonment, resume, the 7-day close, cooldown, retries (G8-i)', () => {
  const open = (o: Partial<EarRound> = {}): EarRound => ({ ...newRound({ area: 'harmony', t: 3, deviceId: 'A', startedAt: T0, localDay: '2026-12-01', retry: false }), ...o });
  it('left at item 4 → abandoned; resumed then left again → failed; left at ≥ 5 while losing → failed', () => {
    const a = abandonRound(open({ answered: 4, llr: -0.5 }), T0 + 1);
    expect(a.status).toBe('abandoned');
    const res = resumeRound(a, 'A')!;
    expect(res.resumed).toBe(true);
    expect(abandonRound(res, T0 + 2).status).toBe('failed');
    expect(abandonRound(open({ answered: 5, llr: -0.1 }), T0).status).toBe('failed');
  });
  it('device-bound resume: B cannot resume A’s round and sees it as closed (k + 1, cooldown starts)', () => {
    const a = abandonRound(open({ answered: 4 }), T0 + 1);
    expect(resumeRound(a, 'B')).toBeNull();
    expect(asSeenBy([a], 'B')[0].status).toBe('closed');
    const v = roundView([a], 'harmony', 3, 'B', undefined, [], T0 + 2);
    expect(v.k).toBe(1);
    expect(v.retryIn).toBe(retryWait(1));
    expect(v.waiting).toBe(true);
    expect(roundView([a], 'harmony', 3, 'A').k).toBe(0);
  });
  it('the 7-day close counts offerable days only (5 item-blocked days do not age it); LLR ≥ 0 is not a freshness fail', () => {
    let r = abandonRound(open({ answered: 5, llr: 1.2 }), T0);
    for (let i = 0; i < 5; i++) r = ageRound(r, false, T0 + i * D);
    expect(r.offerableDays).toBe(0);
    for (let i = 0; i < 7; i++) r = ageRound(r, true, T0 + i * D);
    expect(r.status).toBe('closed');
    const v = roundView([r], 'harmony', 3, 'A');
    expect(v.k).toBe(1);
    expect(v.freshFrom).toBeNull();
  });
  // owner 2026-12-18: the shared retry wait, in practice sessions (cold = a new session ≥ 2 h later), not calendar days
  const sess = (start: number, n = 3) => ({ id: `s${start}`, start, end: start + (n >= 3 ? 10 : 1) * 60_000, n });
  it('the shared growing retry wait: retryWait(k) qualifying sessions after the k-th failed one (owner 2026-12-21)', () => {
    const f1 = open({ status: 'failed', closedAt: T0, id: 'f1' });
    const f2 = open({ status: 'failed', closedAt: T0 + 10 * D, id: 'f2', startedAt: T0 + 10 * D });
    expect(roundView([f1, f2], 'harmony', 3, 'A', undefined, [], T0 + 11 * D).retryIn).toBe(retryWait(2));
    expect(retryWait(2)).toBe(3);
    expect(roundView([f1], 'harmony', 3, 'A', undefined, [], T0 + 11 * D).retryIn).toBe(retryWait(1));
  });
  it('Later is the next session: sessions, not days, count down the wait; tiny sessions and the current one do not', () => {
    const f = open({ status: 'failed', closedAt: T0 + 5 * 60_000, id: 'f' });
    const failed = sess(T0 - 60_000);
    // ten days with no practice: still retryWait(1) sessions to go
    expect(roundView([f], 'harmony', 3, 'A', undefined, [failed], T0 + 10 * D).retryIn).toBe(retryWait(1));
    // two qualifying sessions 2 h+ apart the same day clear it (after the 20 h floor)
    const three = [failed, sess(T0 + 3 * H), sess(T0 + 6 * H)];
    const v = roundView([f], 'harmony', 3, 'A', undefined, three, T0 + 21 * H);
    expect(v.retryIn).toBe(0);
    expect(v.waiting).toBe(false);
    // inside the floor it still waits
    expect(roundView([f], 'harmony', 3, 'A', undefined, three, T0 + 10 * H).waiting).toBe(true);
    // the session still running is not counted; a one-take session never counts
    expect(roundView([f], 'harmony', 3, 'A', undefined, [failed, sess(T0 + 3 * H), sess(T0 + 21 * H)], T0 + 21 * H + 11 * 60_000).retryIn).toBe(1);
    expect(roundView([f], 'harmony', 3, 'A', undefined, [failed, sess(T0 + 3 * H, 1), sess(T0 + 6 * H)], T0 + 21 * H).retryIn).toBe(1);
  });
  it('retry: within 365 days of a fail in the area, reset only by a pass at a tier ≥ the failed tier', () => {
    const f = open({ status: 'failed', closedAt: T0 });
    expect(isRetryAt([f], 'harmony', T0 + 10 * D)).toBe(true);
    expect(isRetryAt([f], 'harmony', T0 + 366 * D)).toBe(false);
    const low = open({ id: 'p2', t: 2, status: 'passed', closedAt: T0 + D });
    expect(isRetryAt([f, low], 'harmony', T0 + 10 * D)).toBe(true);
    const hi = open({ id: 'p3', t: 3, status: 'passed', closedAt: T0 + D });
    expect(isRetryAt([f, hi], 'harmony', T0 + 10 * D)).toBe(false);
  });
  it('merge per id: passed > failed > closed; flags or-ed; a shown pass is absorbing', () => {
    const base = open();
    expect(mergeRound({ ...base, status: 'passed', llr: 3 }, { ...base, status: 'failed', llr: -3 }).status).toBe('passed');
    expect(mergeRound({ ...base, status: 'closed', llr: 1 }, { ...base, status: 'failed', llr: -2 })).toMatchObject({ status: 'failed', llr: -2 });
    expect(mergeRound({ ...base, status: 'passed', shown: true }, { ...base, status: 'open', warm: true, retry: true })).toMatchObject({ status: 'passed', warm: false, retry: false, shown: true });
  });
  it('across devices: a round inside another device’s warm window is warm unless its pass was shown (G8-i a)', () => {
    const b = open({ id: 'B1', deviceId: 'B', startedAt: T0 + H, status: 'passed', closedAt: T0 + 2 * H });
    const warm = [{ area: 'harmony' as const, at: T0, localDay: '2026-12-01', deviceId: 'A' }];
    expect(mergeRounds([], [b], warm)[0].warm).toBe(true);
    expect(earLevelOf(mergeRounds([], [b], warm), 'harmony')).toBeNull();
    const shown = { ...b, shown: true };
    expect(mergeRounds([], [shown], warm)[0].warm).toBe(false);
    expect(earLevelOf(mergeRounds([], [shown], warm), 'harmony')).toBe(3);
  });
  it('G8-i-c: A fails on day 1 offline, B starts a first round on day 3: a retry if not shown, stands if shown as a pass', () => {
    const a = open({ id: 'A1', status: 'failed', closedAt: T0 });
    const b = open({ id: 'B1', deviceId: 'B', startedAt: T0 + 2 * D, localDay: '2026-12-03', status: 'open' });
    expect(mergeRounds([a], [b]).find((r) => r.id === 'B1')!.retry).toBe(true);
    const bShown = { ...b, status: 'passed' as const, shown: true, closedAt: T0 + 2 * D + 1 };
    const m = mergeRounds([a], [bShown]).find((r) => r.id === 'B1')!;
    expect(m.retry).toBe(false);
    expect(m.status).toBe('passed');
  });
  it('compaction keeps what the cooldown and the retry window need', () => {
    const old = open({ status: 'failed', closedAt: T0 });
    const { rounds, summaries } = compactRounds([old], T0 + 400 * D);
    expect(rounds).toEqual([]);
    expect(summaries[0]).toMatchObject({ k: 1, lastFailAt: T0 });
    expect(roundView([], 'harmony', 3, 'A', summaries[0]).k).toBe(1);
  });
});

describe('§3.3 the offer and §3A.4 the seeded cap', () => {
  const ex0 = eligibleSet(T, 'pitch', 0);
  const ready0 = practise('pitch', 0, ex0, { days: 4, perDay: 5, correct: () => true });
  const base = { table: T, area: 'pitch' as const, level: null, placed: null, trials: ready0, rounds: [] as EarRound[], me: 'A', now: T0 + 9 * D, today: '2026-12-10', warmth: [], dueToday: () => false, inEarSession: true, dayOf: utcDay };
  it('offered when ready, cold, inside an Ear session, and the item floor holds', () => {
    expect(roundOffer(base)).toMatchObject({ kind: 'new', t: 0, retry: false, minutes: 3 });
    expect(roundOffer({ ...base, inEarSession: false }).reason).toBe('not-ear-session');
    expect(roundOffer({ ...base, warmth: [{ area: 'pitch', at: base.now - 2 * H, localDay: '2026-12-10', deviceId: 'A' }] }).reason).toBe('warm');
    expect(roundOffer({ ...base, warmth: [{ area: 'harmony', at: base.now - 2 * H, localDay: '2026-12-10', deviceId: 'A' }] }).kind).toBe('new');
    expect(roundOffer({ ...base, dueToday: (e) => e !== ex0[0] }).reason).toBe('item-floor');
  });
  it('after a fail: the shared retry wait in sessions, then fresh readiness (only trials newer than the round count), and the next round is a retry', () => {
    const f = { ...newRound({ area: 'pitch', t: 0, deviceId: 'A', startedAt: T0 + 5 * D, localDay: 'x', retry: false }), status: 'failed' as const, closedAt: T0 + 5 * D, llr: -2 };
    expect(roundOffer({ ...base, rounds: [f] }).reason).toBe('not-ready'); // old trials no longer count
    // owner 2026-12-21: a second fail waits retryWait(2) = 3 sessions (no doubling): four practice sessions after it clear it
    const f0 = { ...f, id: 'f0', startedAt: T0 + D, closedAt: T0 + D };
    const fresh = practise('pitch', 0, ex0, { days: 4, perDay: 5, correct: () => true, start: T0 + 6 * D });
    expect(roundOffer({ ...base, rounds: [f0, f], trials: fresh, now: T0 + 11 * D })).toMatchObject({ kind: 'new', retry: true });
    // one failed round: the sessions after it clear the wait (sessions, not days)
    const o = roundOffer({ ...base, rounds: [f], trials: fresh, now: T0 + 12 * D, today: '2026-12-13' });
    expect(o).toMatchObject({ kind: 'new', retry: true, minutes: 4.5 });
    const more = practise('pitch', 0, ex0, { days: 7, perDay: 5, correct: () => true, start: T0 + 6 * D });
    expect(roundOffer({ ...base, rounds: [f0, f], trials: more, now: T0 + 14 * D, today: '2026-12-15' })).toMatchObject({ kind: 'new', retry: true });
  });
  it('a resume of this device’s abandoned round comes first', () => {
    const a = abandonRound({ ...newRound({ area: 'pitch', t: 0, deviceId: 'A', startedAt: T0, localDay: 'x', retry: false }), answered: 3 }, T0);
    expect(roundOffer({ ...base, rounds: [a] }).kind).toBe('resume');
  });
  it('seeded cap: t ≤ related shown level + 1, Level 1 without one', () => {
    expect(seededCap(null)).toBe(1);
    expect(seededCap(2)).toBe(3);
    const ex3 = eligibleSet(T, 'pitch', 3);
    const tr3 = practise('pitch', 3, ex3, { days: 4, perDay: 5, correct: () => true });
    const all = [...ready0, ...tr3];
    expect(roundOffer({ ...base, trials: all }).t).toBe(3); // the highest ready tier
    expect(roundOffer({ ...base, trials: all, seed: { relatedLevel: null, from: 'piano' } }).t).toBe(0);
    expect(roundOffer({ ...base, trials: all, seed: { relatedLevel: 2, from: 'piano' } }).t).toBe(3);
  });
  it('cold rule: evidence earlier the same local day blocks; 9 h before on the previous day does not', () => {
    expect(coldRuleOk([{ area: 'rhythm', at: T0 - 9 * H, localDay: '2026-11-30', deviceId: 'A' }], 'rhythm', T0, '2026-12-01')).toBe(true);
    expect(coldRuleOk([{ area: 'rhythm', at: T0 - 9 * H, localDay: '2026-12-01', deviceId: 'A' }], 'rhythm', T0, '2026-12-01')).toBe(false);
    expect(itemFloorOk(['a'], () => false)).toBe(true);
    expect(itemFloorOk(['a', 'b', 'c'], (e) => e !== 'a')).toBe(false);
  });
});

describe('A-DA-COV coverage: least-covered-first on the working tier', () => {
  it('ascending weighted n_e, cycling a small tier; nothing when not open, ready, or above the working tier', () => {
    const ex = eligibleSet(T, 'harmony', 5);
    const tr = practise('harmony', 5, [ex[0], ex[1]], { days: 1, perDay: 3, correct: () => true });
    const picks = coveragePicks({ table: T, area: 'harmony', level: 4, placed: null, trials: tr, now: T0, open: true, rand: mulberry32(1), dayOf: utcDay });
    expect(picks).toHaveLength(5);
    expect(new Set(picks.slice(0, 2))).toEqual(new Set([ex[2], ex[3]]));
    expect(picks.every((p) => ex.includes(p))).toBe(true);
    expect(coveragePicks({ table: T, area: 'harmony', level: 4, placed: null, trials: tr, now: T0, open: false })).toEqual([]);
    const ready = practise('pitch', 0, eligibleSet(T, 'pitch', 0), { days: 4, perDay: 5, correct: () => true });
    expect(coveragePicks({ table: T, area: 'pitch', level: null, placed: null, trials: ready, now: T0 + 9 * D, open: true, dayOf: utcDay })).toEqual([]);
    expect(coveragePicks({ table: T, area: 'improv', level: null, placed: 1, trials: [], now: T0, open: true })).toEqual([]);
  });
});
