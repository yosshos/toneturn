// SPEC-BADGES B0 writers: the set-once item dates (applyTake, earliest-date merge, backfill), the row aggregates
// (resultDays / resultAreas / firstRow / finePitch / My song share), the local-first badgeFacts writes with their
// `tier:` crossing keys, the lick stamp, the challenge answers, and the store's evidence ids and queued puts.
import { beforeEach, describe, expect, it } from 'vitest';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { applyTake, backfillItemDates, CLIMB_TIERS, withItemDates } from '../src/engine/drills/ladder';
import { mergeItem } from '../src/storage/drillMerge';
import { applyResult, emptyProgress, evenCvWrites, type LessonResult, type Progress } from '../src/storage/progress';
import { badgeRowCourse, rowAggregates, wilsonLower } from '../src/engine/badgeRows';
import { mergeBadgeFacts, withFact } from '../src/engine/badgeFacts';
import { localBadgeWrites, pitchMemoryBest } from '../src/engine/badgeLocal';
import { lickClosedQualifyingDate, lickItemIds, lickOfItem, stampLick } from '../src/engine/badgeLicks';
import { LICKS, lickTempos } from '../src/engine/licks';
import { challengeFor } from '../src/engine/ranks';
import { DOMAINS } from '../src/engine/rating';
import { factsToResend } from '../src/cloud/badgeFacts';
import { pendingFacts, clearFactsQueue } from '../src/storage/factsOutbox';
import { badgeEvidence } from '../src/storage/badgeEvidence';

const item = (o: Partial<ItemState> = {}): ItemState => ({
  itemId: 'scales:scale:0:RL:parallel:o2',
  family: 'scales' as ItemState['family'],
  key: 0,
  hands: 'RL',
  cleanBpm: 0,
  goalBpm: 80,
  streak: 0,
  fails: 0,
  ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 },
  takes: 0,
  last: '',
  history: [],
  targetBpm: 100,
  ...o,
});
const clean = (bpm: number): TakeMetrics => ({ verdict: 'clean', bpm, nps: 4, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;
const day = (d: number, h = 10) => new Date(Date.UTC(2026, 11, d, h)).toISOString();

describe('set-once item dates (applyTake)', () => {
  it('firstClean, closedAt on the closing take, channels[ch].at once', () => {
    let st = item();
    st = applyTake(st, clean(100), 100, day(1), undefined, { channel: 'page-sight' }).state;
    expect(st.firstClean).toEqual({ at: day(1), bpm: 100 });
    expect(st.channels?.['page-sight']?.at).toBe(day(1));
    expect(st.closedAt).toBeUndefined();
    // owner 2026-12-09: a session counts toward the spread only with ≥ 3 takes (measureSession.ts SESSION_MIN_TAKES),
    // so each of the 2 sessions has 3 takes (1 h apart: one session). The pass closes on the 2nd session's 3rd take; the
    // date is its qualifying date (closedQualifyingDate: the first take of the closing session, which counts once it has 3)
    st = applyTake(st, clean(100), 100, day(1, 11), undefined, { channel: 'page-sight' }).state;
    st = applyTake(st, clean(100), 100, day(1, 12), undefined, { channel: 'page-sight' }).state;
    st = applyTake(st, clean(100), 100, day(2), undefined, { channel: 'page-sight' }).state;
    st = applyTake(st, clean(100), 100, day(2, 11), undefined, { channel: 'page-sight' }).state;
    expect(st.closedAt).toBeUndefined();
    st = applyTake(st, clean(100), 100, day(2, 12), undefined, { channel: 'page-sight' }).state;
    expect(st.closedAt).toBe(day(2));
    expect(st.channels?.['page-sight']?.at).toBe(day(1));
    // a later target rise never moves or clears the date
    st = applyTake(st, clean(100), 100, day(3), undefined, { targetBpm: 140 }).state;
    expect(st.closedAt).toBe(day(2));
  });
  it('a test take writes no date', () => {
    const st = applyTake(item(), clean(100), 100, day(1), undefined, { channel: 'ear-fresh', test: true }).state;
    expect(st.firstClean).toBeUndefined();
    expect(st.channels?.['ear-fresh']?.at).toBeUndefined();
  });
  it('overAt and climbAt (≥ 14 days after the first clean)', () => {
    let st = item({ firstClean: { at: day(1), bpm: 70 }, closedAt: day(2), passLog: [{ at: day(1), bpm: 100 }, { at: day(1), bpm: 100 }, { at: day(2), bpm: 100 }], cleanBpm: 100 });
    st = withItemDates({ ...st, cleanBpm: 126 }, day(10), 126);
    expect(st.overAt).toBe(day(10));
    expect(st.climbAt ?? []).toEqual([]);
    st = withItemDates(st, day(16), 100);
    expect(st.climbAt).toEqual([day(16), null]);
    expect(CLIMB_TIERS).toEqual([1.4, 1.8]);
  });
});

describe('earliest-date merge and backfill', () => {
  it('mergeItem keeps the earliest date of each field, whatever the order', () => {
    const a = item({ takes: 5, firstClean: { at: day(3), bpm: 80 }, closedAt: day(5), channels: { 'ear-fresh': { n: 1, clean: 1, best: 80, at: day(4) } }, lickClosedAt: day(9) });
    const b = item({ takes: 2, firstClean: { at: day(2), bpm: 70 }, closedAt: day(6), channels: { 'ear-fresh': { n: 1, clean: 1, best: 80, at: day(3) } } });
    for (const m of [mergeItem(a, b), mergeItem(b, a)]) {
      expect(m.firstClean).toEqual({ at: day(2), bpm: 70 });
      expect(m.closedAt).toBe(day(5));
      expect(m.channels?.['ear-fresh']?.at).toBe(day(3));
      expect(m.lickClosedAt).toBe(day(9));
    }
  });
  it('two devices closing an item together stamp the qualifying take', () => {
    const a = item({ takes: 2, cleanBpm: 100, passLog: [{ at: day(1), bpm: 100 }, { at: day(1, 11), bpm: 100 }] });
    const b = item({ takes: 1, cleanBpm: 100, passLog: [{ at: day(4), bpm: 100 }] });
    expect(mergeItem(a, b).closedAt).toBe(day(4));
  });
  it('backfill dates from the pass log, else `last`', () => {
    const st = backfillItemDates(item({ takes: 4, last: day(9), cleanBpm: 100, history: [{ at: day(1), bpm: 90, cv: 0 }], passLog: [{ at: day(1), bpm: 100 }, { at: day(2), bpm: 100 }, { at: day(2, 12), bpm: 100 }], channels: { unaided: { n: 2, clean: 1, best: 90 } } }));
    expect(st.closedAt).toBe(day(2, 12));
    expect(st.firstClean).toEqual({ at: day(1), bpm: 90 });
    expect(st.channels?.unaided?.at).toBe(day(9));
  });
});

const row = (o: Partial<LessonResult>): LessonResult => ({ lessonId: 'topic', lessonVersion: 1, sessionId: 's1', completedAt: day(1), firstTry: 1, total: 1, xp: 5, missed: [], ...o });

describe('row aggregates (applyResult)', () => {
  it('resultDays per day and course; test, self, reward and games rows add nothing', () => {
    let p = emptyProgress();
    p = applyResult(p, row({ sessionId: 'tech-keys-1', lessonId: 'technique', durationMs: 600000 }), new Date(day(1)));
    p = applyResult(p, row({ sessionId: 'test-keys-c-2', lessonId: 'technique-test', durationMs: 900000 }), new Date(day(1)));
    p = applyResult(p, row({ sessionId: 'testxp-keys-20261201', lessonId: 'test-xp' }), new Date(day(1)));
    p = applyResult(p, row({ sessionId: 'game:x', lessonId: 'game-flight', durationMs: 300000 }), new Date(day(1)));
    const d = Object.values(p.resultDays ?? {});
    expect(d).toHaveLength(1);
    expect(d[0].ms).toBe(600000);
    expect(d[0].c?.keys).toBe(600000);
    expect(p.firstRow?.keys?.id).toBe('tech-keys-1');
  });
  it('resultAreas counts correct counted items by month and area', () => {
    const p = applyResult(emptyProgress(), row({ items: [{ id: 'a', skill: 'intervals', difficulty: 1000, correct: true, tag: 't' }, { id: 'b', skill: 'intervals', difficulty: 1000, correct: false, tag: 't' }] }), new Date(day(1)));
    const m = Object.values(p.resultAreas ?? {})[0];
    expect(Object.values(m).reduce((a, x) => a + (x ?? 0), 0)).toBe(1);
  });
  it('fine pitch: 19 / 20 over 2 days gives the level; 18 / 20 and 8 / 8 do not', () => {
    const fp = (right: number, n: number, days: number) => {
      let p = emptyProgress();
      for (let i = 0; i < n; i++) p = applyResult(p, row({ sessionId: `fp-${i}`, completedAt: day(1 + (i % days)), items: [{ id: `q${i}`, skill: 'pitch', difficulty: 1000, correct: i < right, tag: 'choice:fine-pitch:2:x' }] }), new Date());
      return p.finePitch?.['2'];
    };
    expect(wilsonLower(19, 20)).toBeGreaterThan(0.75);
    expect(fp(19, 20, 2)?.at).toBeTruthy();
    expect(fp(18, 20, 2)?.at).toBeUndefined();
    expect(fp(8, 8, 1)?.at).toBeUndefined();
  });
  it('My song share and the row course', () => {
    const p = applyResult(emptyProgress(), row({ lessonId: 'my-song-guitar', sessionId: 'ms1', firstTry: 9, total: 10 }), new Date(day(1)));
    expect(p.lessons['my-song-guitar'].share).toBeCloseTo(0.9);
    expect(badgeRowCourse({ sessionId: 'x', lessonId: 'vocal-tech' }, 'technique')).toBe('voice');
    expect(badgeRowCourse({ sessionId: 'tech-1700000000', lessonId: 'technique' }, 'technique')).toBeNull();
    expect(rowAggregates(emptyProgress(), row({ lessonId: 'log:practice', sessionId: 'log-1' }), 'self')).toEqual({});
  });
});

describe('badgeFacts local-first writes', () => {
  it('a rising max fact writes tier keys; a lower tier keeps its date', () => {
    let f = withFact(undefined, 'rushBpm', 105, day(1)).facts;
    expect(f?.['tier:T05#1']).toEqual({ v: 1, at: day(1) });
    f = withFact(f, 'rushBpm', 125, day(8)).facts;
    expect(f?.['tier:T05#1']?.at).toBe(day(1));
    expect(f?.['tier:T05#2']?.at).toBe(day(8));
    expect(withFact(f, 'rushBpm', 90, day(9)).facts).toBe(f);
  });
  it('the merge is commutative and keeps the earliest first', () => {
    const a = { 'vocal:1303': { v: 1, at: day(3) }, rushBpm: { v: 100, at: day(1) } };
    const b = { 'vocal:1303': { v: 1, at: day(2) }, rushBpm: { v: 120, at: day(5) }, bogus: { v: 1, at: day(1) } };
    expect(mergeBadgeFacts(a, b)).toEqual(mergeBadgeFacts(b, a));
    expect(mergeBadgeFacts(a, b)?.['vocal:1303'].at).toBe(day(2));
    expect(mergeBadgeFacts(a, b)?.bogus).toBeUndefined();
  });
  it('D05 evenness: clean piano RL at ≥ 95 % of the target, in percent', () => {
    const st = item({ last: day(1), passLog: [{ at: day(1), bpm: 96 }] });
    expect(evenCvWrites(st, { verdict: 'clean', hands: 'RL', cv: 0.031 })).toEqual([{ key: 'evenCvTarget', v: 3.1, at: day(1) }]);
    expect(evenCvWrites({ ...st, passLog: [{ at: day(1), bpm: 80 }] }, { verdict: 'clean', hands: 'RL', cv: 0.031 })).toEqual([]);
    expect(evenCvWrites({ ...st, family: 'd-rock' as ItemState['family'] }, { verdict: 'clean', hands: 'RL', cv: 0.031 })).toEqual([]);
  });
  it('Pitch Memory: the best median over 7 consecutive days', () => {
    const log = [40, 10, 12, 8, 9, 30, 11, 50].map((c, i) => ({ day: `2026-12-0${i + 1}`, cents: c }));
    expect(pitchMemoryBest(log)?.v).toBe(11);
    expect(pitchMemoryBest(log.slice(0, 6))).toBeNull();
  });
  it('challenge answers: fresh correct practice events in the month area only', () => {
    const at = day(5);
    const area = challengeFor(at.slice(0, 7)).area;
    const skill = DOMAINS.find((d) => d.id === area)!.skills[0];
    const other = DOMAINS.find((d) => d.id !== area)!.skills[0];
    const p0 = emptyProgress();
    const p1: Progress = { ...p0, ratingEvents: [
      { id: 'e1', skill, difficulty: 1000, correct: true, at },
      { id: 'e2', skill, difficulty: 1000, correct: true, at, test: true },
      { id: 'e3', skill: other, difficulty: 1000, correct: true, at },
      { id: 'e4', skill, difficulty: 1000, correct: false, at },
    ] };
    const w = localBadgeWrites(p0, p1, { chal: true, device: 'dev1', now: new Date(at), localDay: (d) => d.toISOString().slice(0, 10) });
    expect(w.writes).toEqual([{ key: `chal:${at.slice(0, 7)}:dev1`, v: 1, at: new Date(at).toISOString() }]);
    expect(w.evidence).toContain(`month:${at.slice(0, 7)}`);
  });
  it('the reconcile re-sends what beats the server, never server-only or refused keys', () => {
    const cache = { rushBpm: { v: 130, at: day(2) }, 'vocal:1303': { v: 1, at: day(1) }, league: { v: 5, at: day(1) }, steadySec: { v: 9, at: day(1) } };
    const server = { rushBpm: { v: 120, at: day(1) }, 'vocal:1303': { v: 1, at: day(1) } };
    expect(factsToResend(cache, server, new Set(['steadySec']), new Date(day(3)))).toEqual(['rushBpm']);
  });
});

describe('the lick stamp (D08)', () => {
  const l = LICKS.find((x) => !x.src)!;
  const t = lickTempos(l)[3];
  const ids = lickItemIds(l, 'guitar');
  const st = (id: string, ats: string[]): ItemState => item({ itemId: id, family: 'lick' as ItemState['family'], passLog: ats.map((at) => ({ at, bpm: t })), targetBpm: t });
  it('the index maps lick items only', () => {
    expect(lickOfItem(ids[0])?.l.id).toBe(l.id);
    expect(lickOfItem('k-bebop:x:0')).toBeUndefined();
  });
  it('3 keys on sessions ≥ 3 days apart close it, stamped on every item of the lick', () => {
    const items = { [ids[0]]: st(ids[0], [day(1)]), [ids[1]]: st(ids[1], [day(1)]), [ids[2]]: st(ids[2], [day(5)]) };
    expect(lickClosedQualifyingDate(l, 'guitar', items)).toBe(day(5));
    const s = stampLick(ids[2], items)!;
    expect(Object.keys(s).sort()).toEqual([ids[0], ids[1], ids[2]].sort());
    expect(Object.values(s).every((x) => x.lickClosedAt === day(5))).toBe(true);
  });
  it('three keys on one day do not', () => {
    const items = { [ids[0]]: st(ids[0], [day(1)]), [ids[1]]: st(ids[1], [day(1)]), [ids[2]]: st(ids[2], [day(1, 12)]) };
    expect(stampLick(ids[2], items)).toBeNull();
  });
});

describe('the store: evidence ids and queued puts', () => {
  beforeEach(() => clearFactsQueue());
  it('a drill take adds item: evidence; a Rush game queues rushBpm and its tier key', async () => {
    const { ProgressStore } = await import('../src/storage/progress');
    const { memoryKV } = await import('../src/storage/kv');
    const store = new ProgressStore(memoryKV());
    const st = applyTake(item(), clean(100), 100, day(1)).state;
    await store.recordDrill(st, [], 0, { verdict: 'clean', hands: 'RL', cv: 0.02 });
    expect(badgeEvidence().has(`item:${st.itemId}@${day(1)}`)).toBe(true);
    const p = await store.recordGame2('rudiment-rush', 10, undefined, { topBpm: 110 });
    expect(p.badgeFacts?.rushBpm?.v).toBe(110);
    expect(p.badgeFacts?.['tier:T05#1']).toBeTruthy();
    expect(Object.keys(pendingFacts())).toEqual(expect.arrayContaining(['rushBpm', 'tier:T05#1']));
    const c = await store.recordChorus('imp-3', 0.95, day(2));
    expect(c.badgeFacts?.['chorus:imp-3']).toEqual({ v: 1, at: day(2) });
    const pulled = await store.mergePulledFacts({ rushBpm: { v: 90, at: day(1) }, 'vocal:703': { v: 1, at: day(1) } });
    expect(pulled.badgeFacts?.rushBpm?.v).toBe(110);
    expect(pulled.badgeFacts?.['vocal:703']).toBeTruthy();
  });
});
