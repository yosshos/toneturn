// SKILLS-FIX ֲ§1.6 / ֲ§1.7 (chunk K4): the announced round record is the only try. rf-record-only, rf-quit-losing,
// rf-eligible-oracle, rf-verdict, plus the record row merge and the ladder's rid / verdict stamps.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { Drill, ItemState, TakeMetrics, Verdict } from '../src/engine/drills/types';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { familyById, levelDrills } from '../src/engine/drills/plan';
import { warmNext, WARM_MAX, WARM_MAX_ROUND } from '../src/engine/tempo/warm';
import {
  closedRecords,
  mergeRoundRecords,
  promote,
  recordTries,
  retryBasis,
  retryWait,
  roundCountsNow,
  roundPasses,
  roundStatus,
  RETRY_FLOOR_H,
  type PromotionIn,
  type RoundRecord,
  type RetryPractice,
  type RoundTake,
  type RoundTry,
} from '../src/engine/promotion';
import { COLD_GAP_MS, sessionsOf, type Session } from '../src/engine/measure/sessionsAdapter';
import { courseAreas } from '../src/engine/progressView';
import { axisReaders, cleanAxisRow, mergeAxisRows, roundRecordRow, roundRecordRowId } from '../src/storage/axisRows';
import { PIANO_ITEMS, PIANO_ROUNDS, roundStore } from './pmFixtures';

const H = 3600_000;
const T0 = Date.UTC(2026, 10, 1, 10);
const D = (d: number, h = 0) => T0 + d * 24 * H + h * H;

function rec(takes: { v: Verdict; at: number; tier?: number; ex?: string }[], status: RoundRecord['status'] = 'open', t = 2, kind: RoundRecord['kind'] = 'cold-takes'): RoundRecord {
  const startedAt = takes.length ? Math.min(...takes.map((x) => x.at)) : D(0);
  return {
    id: `dev:keys:technique:${startedAt.toString(36)}`, course: 'keys', area: 'technique', t, kind, deviceId: 'dev', startedAt, status, retry: false, shown: false, v: 1,
    takes: takes.map((x, i) => ({ exerciseId: x.ex ?? `ex${i}`, key: i, tier: x.tier ?? t, at: x.at, verdict: x.v })),
  };
}
/** Sessions of one take each at these times (ג‰¥ 3 takes so each qualifies). */
const sessAt = (...ats: number[]): Session[] => sessionsOf(ats.flatMap((a) => [{ at: a }, { at: a + 60_000 }, { at: a + 120_000 }]));

describe('rf-verdict (ֲ§1.7): ג‰¥ 2 clean and none not', () => {
  it('two clean and one almost passes; two clean and one not fails; one clean fails', () => {
    const t = (v: Verdict) => ({ verdict: v });
    expect(roundPasses('cold-takes', [t('clean'), t('almost'), t('clean')])).toBe(true);
    expect(roundPasses('cold-takes', [t('clean'), t('not'), t('clean')])).toBe(false);
    expect(roundPasses('cold-takes', [t('clean'), t('almost'), t('almost')])).toBe(false);
    expect(roundPasses('cold-takes', [t('clean'), t('clean')])).toBe(false);
    // unseen-blocks (§3.4): the same rule, a failed card being the take's not
    expect(roundPasses('unseen-blocks', [t('clean'), t('almost'), t('clean')])).toBe(true);
    expect(roundPasses('unseen-blocks', [t('clean'), t('not'), t('clean')])).toBe(false);
  });
  it('a passed-status record whose takes do not pass the rule gives a failing try', () => {
    const r = rec([{ v: 'clean', at: D(2) }, { v: 'not', at: D(2, 0.1) }, { v: 'clean', at: D(2, 0.2) }], 'passed');
    expect(recordTries([r], 2, D(1))).toEqual([{ at: D(2, 0.2), pass: false, t: 2 }]);
  });
  it('the ladder writes the verdict on every new cold / checks entry and the round id only on a round take', () => {
    const lv = familyById('scales')!.levels[3];
    const d: Drill = levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
    const m = (v: Verdict) => ({ verdict: v, bpm: d.startBpm, nps: 4, accuracy: v === 'clean' ? 1 : 0.8, wrong: 0, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;
    const iso = (ms: number) => new Date(ms).toISOString();
    let st: ItemState = newItem(d);
    st = applyTake(st, m('clean'), d.startBpm, iso(D(0)), DEFAULT_DRILL_SETTINGS, { coldOk: true }).state;
    expect(st.cold?.at(-1)).toMatchObject({ v: 'clean' });
    expect(st.cold?.at(-1)?.rid).toBeUndefined();
    st = applyTake(st, m('almost'), d.startBpm, iso(D(1)), DEFAULT_DRILL_SETTINGS, { coldOk: true, round: 'rid-1' }).state;
    expect(st.cold?.at(-1)).toMatchObject({ v: 'almost', rid: 'rid-1', clean: false });
    // a non-round take of the same item later that session writes no entry with the round id
    st = applyTake(st, m('clean'), d.startBpm, iso(D(1, 0.1)), DEFAULT_DRILL_SETTINGS, { coldOk: true }).state;
    expect(st.cold?.filter((c) => c.rid === 'rid-1')).toHaveLength(1);
  });
  it('a round item warm-up is never redone (M5); an ordinary missed warm-up is', () => {
    const miss = { verdict: 'not', bpm: 80, nps: 4, accuracy: 0.5, wrong: 3, missing: 0, timingMean: 0, timingSD: 5 } as unknown as TakeMetrics;
    expect(warmNext({ bpm: 80, max: WARM_MAX_ROUND }, 1, miss, { npb: 4 })).toBe('handBack');
    expect(warmNext({ bpm: 80, max: WARM_MAX }, 1, miss, { npb: 4 })).toMatchObject({ bpm: expect.any(Number) });
  });
});

describe('rf-record-only (B1, Q2): only an announced record is a try', () => {
  it('PIANO_ITEMS cold takes with no record: no try, Level 0 and Level 2 waiting; the same takes inside a record: promoted', () => {
    const none = courseAreas('keys', { items: PIANO_ITEMS }).find((a) => a.area === 'technique')!;
    expect(none.level).toBe(0);
    expect(none.round).toMatchObject({ tier: 2, retryIn: null });
    const withRec = courseAreas('keys', { items: PIANO_ITEMS, axis: roundStore(PIANO_ROUNDS) }).find((a) => a.area === 'technique')!;
    expect(withRec.level).toBe(2);
    expect(withRec.round).toBeUndefined();
  });
  it('a record of another area or course is no try here', () => {
    const other = PIANO_ROUNDS.map((r) => ({ ...r, area: 'harmony' }));
    expect(courseAreas('keys', { items: PIANO_ITEMS, axis: roundStore(other) }).find((a) => a.area === 'technique')!.level).toBe(0);
  });
  it('open, abandoned and closed records give no try; passed and failed ones one each', () => {
    const ok = [{ v: 'clean' as const, at: D(2) }, { v: 'clean' as const, at: D(2, 0.1) }, { v: 'clean' as const, at: D(2, 0.2) }];
    for (const s of ['open', 'abandoned', 'closed'] as const) expect(recordTries([rec(ok, s)], 2, D(1))).toEqual([]);
    expect(recordTries([rec(ok, 'passed')], 2, D(1))).toEqual([{ at: D(2, 0.2), pass: true, t: 2 }]);
    expect(recordTries([rec(ok, 'passed')], 3, D(1))).toEqual([]);
  });
});

describe('rf-quit-losing (B2, m19): an open record of an ended session closes on read', () => {
  const s = sessAt(D(1), D(2), D(4));
  it('one almost ג†’ failed; one not ג†’ failed; only clean takes ג†’ abandoned; a session still running stays open', () => {
    expect(roundStatus(rec([{ v: 'almost', at: D(2) }]), s, D(4))).toBe('failed');
    expect(roundStatus(rec([{ v: 'not', at: D(2) }]), s, D(4))).toBe('failed');
    expect(roundStatus(rec([{ v: 'clean', at: D(2) }, { v: 'clean', at: D(2, 0.1) }]), s, D(4))).toBe('abandoned');
    expect(roundStatus(rec([{ v: 'almost', at: D(2) }]), sessAt(D(1), D(2)), D(2, 0.5))).toBe('open');
    // `now` past the gap alone ends it (no later take yet)
    expect(roundStatus(rec([{ v: 'almost', at: D(2) }]), sessAt(D(1), D(2)), D(2) + COLD_GAP_MS)).toBe('failed');
    // all the round's takes in, the end never written: the takes decide
    const full = [{ v: 'clean' as const, at: D(2) }, { v: 'almost' as const, at: D(2, 0.1) }, { v: 'clean' as const, at: D(2, 0.2) }];
    expect(roundStatus(rec(full), s, D(4))).toBe('passed');
    // a final status never changes
    expect(roundStatus(rec([{ v: 'clean', at: D(2) }], 'failed'), s, D(4))).toBe('failed');
  });
  it('app killed after take 1 (one almost): a failed try at t, and the retry waits retryWait(1) sessions', () => {
    const sessions = sessAt(D(1), D(3), D(4), D(5));
    const recs = closedRecords([rec([{ v: 'almost', at: D(3) }])], sessions, D(5, 1));
    expect(recs[0].status).toBe('failed');
    const i: PromotionIn = { ready: 2, hw: 0, readyAt: (t) => (t <= 2 ? D(1) : null), tries: (t, after) => recordTries(recs, t, after), sessions };
    const r = promote(i);
    expect(r.level).toBe(0);
    expect(r.waiting).toBe(2);
    expect(r.retryIn).toBe(retryWait(1) - 2);
    // only clean takes, then left: abandoned, no try, no wait
    const ab = closedRecords([rec([{ v: 'clean', at: D(3) }])], sessions, D(5, 1));
    expect(promote({ ...i, tries: (t, after) => recordTries(ab, t, after) }).retryIn).toBeNull();
  });
  it('two devices announce a round in one session: the earlier counts, the other reads closed', () => {
    const sessions = sessAt(D(1), D(3));
    const a = rec([{ v: 'clean', at: D(3) }, { v: 'clean', at: D(3, 0.1) }, { v: 'clean', at: D(3, 0.2) }], 'passed');
    const b = { ...rec([{ v: 'not', at: D(3, 0.05) }], 'failed'), id: 'other', deviceId: 'other' };
    const out = closedRecords([b, a], sessions, D(4));
    expect(out.find((r) => r.id === a.id)!.status).toBe('passed');
    expect(out.find((r) => r.id === 'other')!.status).toBe('closed');
  });
});

describe('rf-rid-match (B3): the try lands in the session of its takes', () => {
  it('a round take that is the first take of a later session: the try is in that session, never the previous one', () => {
    const sessions = sessAt(D(1), D(2));
    const recs = [rec([{ v: 'clean', at: D(2) }, { v: 'clean', at: D(2, 0.01) }, { v: 'clean', at: D(2, 0.02) }], 'passed')];
    // ready in session 0 (D1): the try in session 1 counts
    expect(promote({ ready: 2, hw: 0, readyAt: () => D(1), tries: (t, after) => recordTries(recs, t, after), sessions }).level).toBe(2);
    // owner 2026-12-20: ready earlier in the round's own session counts (the items are cold by the draw) ...
    expect(promote({ ready: 2, hw: 0, readyAt: () => D(2) - 60_000, tries: (t, after) => recordTries(recs, t, after), sessions: sessAt(D(2) - 60_000) }).level).toBe(2);
    // ... a round that began before the tier was ready is no check of it
    expect(promote({ ready: 2, hw: 0, readyAt: () => D(2) + 30_000, tries: (t, after) => recordTries(recs, t, after), sessions }).level).toBe(0);
  });
});

/** A small deterministic PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('rf-eligible-oracle (B4): roundCountsNow ג‡” a passing try now promotes tier t', () => {
  it('1000 random states ֳ— now', () => {
    let trues = 0;
    let falses = 0;
    const reasons = new Set<string>();
    for (let n = 0; n < 1000; n++) {
      const r = rng(n + 1);
      const pick = (k: number) => Math.floor(r() * k);
      // sessions: 2ג€“9, 5ג€“40 h apart, some not qualifying (one take)
      const ats: { at: number }[] = [];
      let at = D(0);
      const nS = 2 + pick(8);
      for (let s = 0; s < nS; s++) {
        at += (5 + pick(36)) * H;
        const takes = r() < 0.25 ? 1 : 3;
        for (let k = 0; k < takes; k++) ats.push({ at: at + k * 60_000 });
      }
      const sessions = sessionsOf(ats);
      const ready = 1 + pick(4);
      const hw = r() < 0.3 ? pick(ready + 1) : r() < 0.5 ? 0 : null;
      const readyS = new Map<number, number>();
      for (let t = 1; t <= ready; t++) readyS.set(t, sessions[Math.min(sessions.length - 1, pick(Math.max(1, sessions.length - 1)))].start + 1);
      // monotone: a higher tier is never ready earlier than a lower one
      for (let t = 2; t <= ready; t++) readyS.set(t, Math.max(readyS.get(t)!, readyS.get(t - 1)!));
      const tries: RoundTry[] = [];
      const nT = pick(5);
      for (let k = 0; k < nT; k++) {
        const s = sessions[pick(sessions.length)];
        tries.push({ at: s.end, pass: r() < 0.2, t: 1 + pick(ready + 1) });
      }
      tries.sort((a, b) => a.at - b.at);
      const freshSalt = pick(1000);
      const fresh = (t: number, from: number, to: number) => (Math.floor(from / H) + Math.floor(to / H) + t + freshSalt) % 3 !== 0;
      const last = sessions[sessions.length - 1];
      const nowKind = pick(3);
      const now = nowKind === 0 ? last.end + 30 * 60_000 : nowKind === 1 ? last.end + COLD_GAP_MS + pick(30) * H : last.end + (RETRY_FLOOR_H + pick(60)) * H;
      const t = 1 + pick(ready + 1);
      const base: PromotionIn = {
        ready,
        hw,
        readyAt: (x) => readyS.get(x) ?? null,
        tries: (x, after) => tries.filter((y) => (y.t ?? x) >= x && y.at > after),
        sessions,
        fresh,
      };
      const newSess = now - last.end >= COLD_GAP_MS;
      const plus: PromotionIn = {
        ...base,
        sessions: newSess ? [...sessions, { id: new Date(now).toISOString(), start: now, end: now, n: 3 }] : sessions,
        tries: (x, after) => [...tries, { at: now, pass: true, t }].filter((y) => (y.t ?? x) >= x && y.at > after).sort((a, b) => a.at - b.at),
      };
      const without = promote(base).level;
      const withTry = promote(plus).level;
      const oracle = (without === null || without < t) && withTry !== null && withTry >= t;
      const got = roundCountsNow(base, t, now);
      if (got !== oracle) throw new Error(`state ${n}: roundCountsNow ${got}, oracle ${oracle} (t ${t}, ready ${ready}, hw ${hw}, without ${without}, with ${withTry})`);
      if (got) trues++;
      else falses++;
      if (got) reasons.add('counts');
      else if (without !== null && without >= t) reasons.add('already');
      else if (tries.some((y) => !y.pass)) reasons.add('retry');
      else reasons.add('ready-session');
    }
    // the sample covers both sides and every reason
    expect(trues).toBeGreaterThan(50);
    expect(falses).toBeGreaterThan(50);
    expect([...reasons].sort()).toEqual(['already', 'counts', 'ready-session', 'retry']);
  });
});

describe('the round record row (ֲ§1.6 storage)', () => {
  it('union by id; status passed > failed > closed > abandoned > open; takes unioned by (exercise, at)', () => {
    const a = rec([{ v: 'clean', at: D(2) }], 'open');
    const b = { ...a, status: 'abandoned' as const, takes: [...a.takes, { exerciseId: 'ex9', key: 3, tier: 2, at: D(2, 0.1), verdict: 'almost' as const }] };
    const c = { ...a, status: 'failed' as const };
    const m1 = mergeRoundRecords([a], [b, c]);
    const m2 = mergeRoundRecords([c, b], [a]);
    expect(m1).toEqual(m2);
    expect(m1).toHaveLength(1);
    expect(m1[0].status).toBe('failed');
    expect(m1[0].takes).toHaveLength(2);
    expect(mergeRoundRecords(m1, m1)).toEqual(m1);
  });
  it('the row merges, survives a server round trip and reads back through axisReaders', () => {
    const r1 = rec([{ v: 'clean', at: D(2) }], 'open');
    const rows = mergeAxisRows(roundRecordRow('keys', 'technique', [r1]), roundRecordRow('keys', 'technique', [{ ...r1, status: 'failed' }]))!;
    const id = roundRecordRowId('keys', 'technique');
    expect(id).toBe('ax:keys:log:round:technique');
    expect(cleanAxisRow(JSON.parse(JSON.stringify(rows[id])))).toEqual(rows[id]);
    expect(axisReaders(rows).roundRecords!('keys', 'technique').map((r) => r.status)).toEqual(['failed']);
    expect(axisReaders(rows).roundRecords!('keys', 'harmony')).toEqual([]);
  });
});

describe('retry basis (owner 2026-12-20; owner 2026-12-21 default\'): kept for one retry, only once played clean in practice since the round', () => {
  const H = 3_600_000;
  const t0 = Date.UTC(2026, 0, 5, 18);
  const take = (id: string, v: Verdict, at: number): RoundTake => ({ exerciseId: id, key: 0, verdict: v, tier: 3, at });
  const rec = (id: string, at: number, vs: [string, Verdict][], kept?: RoundTake[]): RoundRecord =>
    ({ id, course: 'keys', area: 'technique', t: 3, kind: 'cold-takes', deviceId: 'd', startedAt: at, status: 'failed', retry: !!kept, shown: true, v: 1, items: vs.map(([x]) => x), takes: vs.map(([x, v], i) => take(x, v, at + (i + 1) * 60_000)), ...(kept ? { kept } : {}) }) as RoundRecord;
  // the learner's practice after the round: clean / missed takes of an item at these times
  const practice = (clean: Record<string, number[]>, missed: Record<string, number[]> = {}): RetryPractice => ({
    cleanSince: (id, since) => (clean[id] ?? []).some((at) => at > since),
    missedSince: (id, since) => (missed[id] ?? []).some((at) => at > since),
  });
  const later = t0 + 30 * H;
  it('a first failed round keeps its clean takes once each was played clean in practice since, and names the missed ones', () => {
    const b = retryBasis([rec('r1', t0, [['a', 'clean'], ['b', 'not'], ['c', 'clean']])], 3, practice({ a: [later], c: [later] }))!;
    expect(b.retest).toBe(true);
    expect(b.kept.map((x) => x.exerciseId)).toEqual(['a', 'c']);
    expect(b.failed).toEqual(['b']);
    expect(b.pending).toEqual([]);
  });
  it("default': a clean take not played clean in practice since the round is re-tested (pending until it is)", () => {
    const r1 = rec('r1', t0, [['a', 'clean'], ['b', 'not'], ['c', 'clean']]);
    const b = retryBasis([r1], 3, practice({ c: [later] }))!;
    expect(b.kept.map((x) => x.exerciseId)).toEqual(['c']);
    expect(b.failed).toEqual(['a', 'b']);
    expect(b.pending).toEqual(['a']);
    expect(b.keys).toEqual({ a: 0, b: 0 });
    // nothing practised clean since: nothing kept, the retry re-tests the whole failed round's items
    const none = retryBasis([r1], 3, practice({}))!;
    expect(none.retest).toBe(true);
    expect(none.kept).toEqual([]);
    expect(none.failed).toEqual(['a', 'b', 'c']);
    // a clean practice take BEFORE the round's end does not confirm it
    expect(retryBasis([r1], 3, practice({ a: [t0], c: [t0] }))!.kept).toEqual([]);
  });
  it('a failed retry keeps nothing: the next round is a whole fresh one (the misses still named for the planner)', () => {
    const r1 = rec('r1', t0, [['a', 'clean'], ['b', 'not'], ['c', 'clean']]);
    const r2 = rec('r2', t0 + 50 * H, [['d', 'almost']], r1.takes.filter((x) => x.verdict === 'clean'));
    const b = retryBasis([r1, r2], 3, practice({ a: [later], c: [later], d: [later] }))!;
    expect(b.retest).toBe(false);
    expect(b.kept).toEqual([]);
    expect(b.failed).toEqual(['d']);
    // a retry that kept nothing (nothing confirmed in practice) is a retry too: its failure is followed by a whole round
    const r3 = rec('r3', t0 + 50 * H, [['a', 'clean'], ['b', 'almost'], ['c', 'not']], []);
    expect(retryBasis([r1, r3], 3, practice({ a: [later + 50 * H] }))!.retest).toBe(false);
  });
  it('a kept item whose practice after the round missed is no longer kept', () => {
    const r1 = rec('r1', t0, [['a', 'clean'], ['b', 'not'], ['c', 'clean']]);
    const end = r1.takes.at(-1)!.at!;
    const b = retryBasis([r1], 3, practice({ a: [later], c: [later] }, { a: [later + H] }))!;
    expect(b.kept.map((x) => x.exerciseId)).toEqual(['c']);
    expect(b.failed).toEqual(['a', 'b']);
    // a practice miss before the round's end does not count against it
    expect(retryBasis([r1], 3, practice({ a: [later], c: [later] }, { a: [end - 1] }))!.kept.map((x) => x.exerciseId)).toEqual(['a', 'c']);
  });
});
