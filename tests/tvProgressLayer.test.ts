// SPEC-TEACHER-VIEW v32.4 §4.2: one update function, the locked sync merge, PROGRESS_FIELD_CLASS, open take XP, the
// keep-until-confirmed trim, refusals, and `test` rows. Runs on a real ProgressStore over a memory KV.
const mem: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem[k] ?? null,
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};

import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyResult, emptyProgress, HISTORY_KEEP, localDay, mergeSyncedPure, PROGRESS_FIELD_CLASS, ProgressStore, streakDays, trimHistory, type LessonResult, type Progress,
} from '../src/storage/progress';
import { mergeResults, rebuildProgress } from '../src/storage/sync';
import { memoryKV } from '../src/storage/kv';
import { isConstraintError, uploadResults, _sendResults } from '../src/cloud/cloud';
import { _addPending, _resetPractice, onMeasuredDay } from '../src/storage/practice';
import type { ItemState } from '../src/engine/drills/types';

const T0 = Date.parse('2026-11-26T08:00:00.000Z');
const at = (i: number) => new Date(T0 + i * 60_000).toISOString();
const row = (id: string, i: number, o: Partial<LessonResult> = {}): LessonResult => ({ lessonId: 'intervals', lessonVersion: 1, sessionId: id, completedAt: at(i), firstTry: 3, total: 4, xp: 5, missed: [], items: [], ...o });
const item = (itemId: string): ItemState => ({ itemId, family: 'scales', key: 0, takes: 1, cleanBpm: 60, goalBpm: 80, stages: [], history: [], last: at(0) }) as unknown as ItemState;

/** What runSync hands to mergeSynced: syncProgress's outcome over a server holding `server` (pure stand-in). */
function syncOutcome(local: Progress, server: LessonResult[]) {
  const mine = local.history.filter((r) => r.completedAt >= '2026-11-24T18:45:00Z');
  const rows = mergeResults(mine, server);
  const up = mine.filter((r) => !server.some((s) => s.sessionId === r.sessionId));
  server.push(...up.map((r) => ({ ...r, xpCounted: undefined, course: undefined, uid: undefined })));
  return { rows, merged: rebuildProgress(rows, local), serverIds: server.map((r) => r.sessionId), refused: [] as string[] };
}
const sumXp = (rs: LessonResult[]) => rs.reduce((a, r) => a + r.xp, 0);

let store: ProgressStore;
beforeEach(() => {
  for (const k of Object.keys(mem)) delete mem[k];
  _resetPractice();
  store = new ProgressStore(memoryKV());
});

describe('updateProgress (round 8 R3)', () => {
  it('tv-practice-day-chain-keeps-result: recordCompletion → bookResult → onMeasuredDay → markPracticeDay keeps the result', async () => {
    const off = onMeasuredDay(() => void store.markPracticeDay());
    _addPending(6 * 60_000, 'lesson');
    const r = row('s-chain', 0, { completedAt: new Date().toISOString() });
    await store.recordCompletion(r);
    const p = await store.updateProgress((q) => q); // queues behind the listener's section
    off();
    expect(p.history.map((h) => h.sessionId)).toContain('s-chain');
    expect(p.xp).toBe(5);
    expect(p.applied).toContain('complete:s-chain');
    expect(streakDays(p).has(localDay(new Date()))).toBe(true);
  });
  it('tv-award-after-sync-keeps-result: an award write right after a sync, with a result in flight — all survive', async () => {
    const server: LessonResult[] = [row('srv-1', 1)];
    const outcome = syncOutcome(await store.loadProgress(), server);
    const a = store.recordCompletion(row('live-1', 2));
    const b = store.mergeSynced(outcome);
    const c = store.updateProgress((p) => ({ ...p, awards: { ...(p.awards ?? {}), test: { tier: 1, at: at(3) } } as never }));
    await Promise.all([a, b, c]);
    const p = await store.loadProgress();
    expect(p.history.map((h) => h.sessionId).sort()).toEqual(['live-1', 'srv-1']);
    expect(p.xp).toBe(10);
    expect((p.awards as Record<string, unknown>).test).toBeTruthy();
  });
  it('tv-results-upload-no-lost-write: a result recorded during an in-flight sync survives the merge', async () => {
    await store.recordCompletion(row('a', 1));
    const server: LessonResult[] = [row('b', 2)];
    const outcome = syncOutcome(await store.loadProgress(), server); // the sync read local before…
    await store.recordCompletion(row('c', 3)); // …this result
    const p = await store.mergeSynced(outcome);
    expect(p.history.map((h) => h.sessionId)).toEqual(['a', 'b', 'c']);
    expect(p.xp).toBe(15);
  });
});

describe('mergeSynced (round 9 R1)', () => {
  it('tv-merge-synced-over-100: 150 server rows plus an in-flight technique row (xpCounted): xp = Σ of all 151', async () => {
    const server = Array.from({ length: 150 }, (_, i) => row(`srv-${i}`, i));
    const before = await store.loadProgress();
    const outcome = syncOutcome(before, server);
    for (let i = 0; i < 3; i++) await store.recordDrill(item('k-1'), [], 10);
    await store.recordCompletion(row('tech-keys-1', 200, { lessonId: 'technique', xp: 30, xpCounted: true }));
    const p = await store.mergeSynced(outcome);
    expect(p.xp).toBe(sumXp(server) + 30);
    expect(p.openTakeXp ?? 0).toBe(0);
    // the 100-row window over 150 confirmed server rows plus the unconfirmed technique row
    expect(p.history).toHaveLength(HISTORY_KEEP);
    expect(p.history.at(-1)!.sessionId).toBe('tech-keys-1');
  });
  it('tv-merge-synced-idempotent: two syncs with no new rows leave the whole progress byte-equal', async () => {
    const server = [row('s1', 1), row('s2', 2, { items: [{ id: 's2:q1', skill: 'intervals', difficulty: 900, correct: true, tag: 'iv' }] as never })];
    await store.recordCompletion(row('local-1', 3));
    await store.recordBonusXp('gift:1', 40);
    const p1 = await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    const p2 = await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    expect(JSON.stringify(p2)).toBe(JSON.stringify(p1));
    expect(p2.xp).toBe(15 + 40);
  });
  it('tv-merge-synced-other-device: B\'s rows reach A\'s aggregates, a second sync changes nothing, and the streak keeps B\'s days past 100 newer rows', async () => {
    const day1 = '2026-11-26T08:00:00.000Z';
    const day2 = '2026-11-27T08:00:00.000Z';
    const server = [row('b1', 0, { completedAt: day1 }), row('b2', 0, { completedAt: day2 }), row('b3', 0, { completedAt: '2026-11-27T09:00:00.000Z', firstTry: 4 })];
    const p1 = await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    const p2 = await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    expect(p2.counts).toEqual(p1.counts);
    // the same sessions and XP per day (mergeStatsDays only normalizes the shape on its first two-sided merge)
    const brief = (s: Progress['statsDays']) => Object.fromEntries(Object.entries(s ?? {}).map(([d, v]) => [d, [v.sessions, v.xp, v.items]]));
    expect(brief(p2.statsDays)).toEqual(brief(p1.statsDays));
    const p2b = await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    expect(JSON.stringify(p2b)).toBe(JSON.stringify(p2));
    expect(p2.records).toEqual(p1.records);
    expect(p2.badges).toEqual(p1.badges);
    expect(p1.counts?.lessons).toBe(3);
    expect(p1.stats?.days).toEqual(expect.arrayContaining([localDay(new Date(day1)), localDay(new Date(day2))]));
    for (let i = 0; i < 100; i++) await store.recordCompletion(row(`a-${i}`, 3000 + i));
    await store.noteSettled(Array.from({ length: 100 }, (_, i) => `a-${i}`));
    const p3 = await store.updateProgress((q) => ({ ...q }));
    expect(p3.history.some((h) => h.sessionId.startsWith('b'))).toBe(false);
    expect(streakDays(p3).has(localDay(new Date(day1)))).toBe(true);
    expect(streakDays(p3).has(localDay(new Date(day2)))).toBe(true);
  });
  it('tv-merge-synced-open-session: take XP with no row yet and a granted bonus survive two syncs', async () => {
    for (let i = 0; i < 3; i++) await store.recordDrill(item('k-2'), [], 10);
    await store.recordBonusXp('ded:g1:to', 50);
    const server = [row('s1', 1)];
    await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    const p = await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    expect(p.openTakeXp).toBe(30);
    expect(p.granted).toEqual({ 'ded:g1:to': 50 });
    expect(p.xp).toBe(5 + 30 + 50);
  });
  it('tv-open-take-xp-reload: an orphaned session\'s take XP stays in openTakeXp and counts once; a later row subtracts only its own', async () => {
    for (let i = 0; i < 3; i++) await store.recordDrill(item('k-3'), [], 10); // orphaned (page reload, no row)
    for (let i = 0; i < 2; i++) await store.recordDrill(item('k-4'), [], 10);
    await store.recordCompletion(row('tech-keys-2', 50, { lessonId: 'technique', xp: 20, xpCounted: true }));
    let p = await store.loadProgress();
    expect(p.openTakeXp).toBe(30);
    expect(p.xp).toBe(50);
    p = await store.mergeSynced(syncOutcome(p, []));
    expect(p.xp).toBe(50);
  });
  it('tv-open-take-xp-rep-drill: a repertoire item practised as drills, then two syncs: the take XP counts once', async () => {
    for (let i = 0; i < 4; i++) await store.recordDrill(item('k-5'), [], 10);
    await store.recordCompletion(row('rep-1764000000000', 60, { lessonId: 'rep-keys-autumn', xp: 40, xpCounted: true }));
    const server: LessonResult[] = [];
    await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    const p = await store.mergeSynced(syncOutcome(await store.loadProgress(), server));
    expect(p.xp).toBe(40);
    expect(p.openTakeXp ?? 0).toBe(0);
  });
  it('tv-licks-onused-xp-once: Licks onUsed XP rises with openTakeXp and the session row takes it out again', async () => {
    await store.recordTakeXp(6);
    await store.recordCompletion(row('tech-keys-3', 70, { lessonId: 'licks', xp: 6, xpCounted: true }));
    const p = await store.mergeSynced(syncOutcome(await store.loadProgress(), []));
    expect(p.xp).toBe(6);
  });
  it('tv-progress-field-map: every Progress field has a class (runtime check over the interface source)', () => {
    const src = readFileSync(new URL('../src/storage/progress.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const body = src.slice(src.indexOf('export interface Progress {'), src.indexOf('\n}\n', src.indexOf('export interface Progress {')));
    const fields = [...body.matchAll(/^ {2}([a-zA-Z]+)\??:/gm)].map((m) => m[1]);
    expect(fields.length).toBeGreaterThan(40);
    expect(Object.keys(PROGRESS_FIELD_CLASS).sort()).toEqual([...new Set(fields)].sort());
    expect(new Set(Object.values(PROGRESS_FIELD_CLASS))).toEqual(new Set(['replace', 'merge', 'rebuilt']));
  });
  it('mergeSyncedPure takes the device-local copies from the fresh read (3a)', () => {
    const reRead: Progress = { ...emptyProgress(), daily: { '2026-11-26': { points: 3, text: 'x' } }, bests: { flight: 9 }, openTakeXp: 7 };
    const out = mergeSyncedPure(reRead, { rows: [], merged: emptyProgress() });
    expect(out.daily).toEqual(reRead.daily);
    expect(out.bests).toEqual({ flight: 9 });
    expect(out.xp).toBe(7);
  });
});

describe('the keep-until-confirmed trim', () => {
  const many = (n: number, prefix = 'r') => Array.from({ length: n }, (_, i) => row(`${prefix}-${i}`, i));
  it('tv-history-keeps-unuploaded: 150 rows signed out stay with their XP; after sign-in every row uploads', async () => {
    for (const r of many(150)) await store.recordCompletion(r);
    let p = await store.loadProgress();
    expect(p.history).toHaveLength(150);
    expect(p.xp).toBe(750);
    const server: LessonResult[] = [];
    p = await store.mergeSynced(syncOutcome(p, server));
    expect(server).toHaveLength(150);
    expect(p.xp).toBe(750);
    expect(p.history).toHaveLength(HISTORY_KEEP);
  });
  it('tv-history-unconfirmed-cap: 600 unconfirmed rows → the oldest 100 drop', () => {
    const p = { ...emptyProgress(), history: many(600) };
    const t = trimHistory(p, new Set(), new Set());
    expect(t.history).toHaveLength(500);
    expect(t.history[0].sessionId).toBe('r-100');
  });
  it('tv-history-refused-trims: a refused row is settled and leaves at the normal trim', () => {
    const rows = many(130);
    const p = { ...emptyProgress(), history: rows };
    const kept = trimHistory(p, new Set(rows.slice(0, 20).map((r) => r.sessionId)), new Set(rows.slice(20, 30).map((r) => r.sessionId)));
    expect(kept.history).toHaveLength(HISTORY_KEEP);
    expect(kept.history[0].sessionId).toBe('r-30');
    expect(trimHistory({ ...emptyProgress(), history: many(90) }, new Set(), new Set()).history).toHaveLength(90);
  });
  it('confirmations are pruned to the ids still in history', async () => {
    for (const r of many(3)) await store.recordCompletion(r);
    await store.noteSettled(['r-0', 'r-1', 'gone'], ['r-2']);
    expect([...(await store.refusedIds())]).toEqual(['r-2']);
    await store.noteSettled(['r-2']);
    expect([...(await store.refusedIds())]).toEqual([]);
  });
});

describe('refusals (constraint violations only)', () => {
  function fake(errs: Record<string, { code?: string; message: string }>) {
    const from = () => {
      const q = {
        select: () => q,
        gte: () => q,
        order: () => q,
        range: async () => ({ data: [], error: null }),
        upsert: async (rows: { session_id: string }[]) => {
          const bad = rows.map((r) => errs[r.session_id]).find(Boolean);
          return { error: bad ?? null };
        },
      };
      return q;
    };
    return { from } as never;
  }
  it('tv-refused-is-constraint-only: a network error mid-retry marks nothing refused', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(isConstraintError({ code: '23514' })).toBe(true);
    expect(isConstraintError({ code: '22P02' })).toBe(true);
    expect(isConstraintError({ code: 'PGRST301' })).toBe(false);
    expect(isConstraintError({})).toBe(false);
    const settled: [string[], string[]][] = [];
    const n = await uploadResults({ history: [row('ok', 1), row('chk', 2), row('net', 3)] }, 'me', fake({ chk: { code: '23514', message: 'check' }, net: { message: 'Failed to fetch' } }), null, (c, r) => settled.push([c, r]));
    expect(n).toBe(1);
    expect(settled).toEqual([[['ok'], ['chk']]]);
  });
  it('tv-sync-refused-row-not-blocking: refused-only rows never throw in the sync (the download and rebuild run)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const out = await _sendResults(fake({ chk: { code: '23514', message: 'check' } }), [row('chk', 1)], false);
    expect(out).toEqual({ sent: [], refused: ['chk'], failed: [] });
    await expect(_sendResults(fake({ net: { message: 'offline' } }), [row('net', 1)], false)).rejects.toBeTruthy();
  });
});

describe('level-test rows (A-PM-3 steps 0, 0b, 5)', () => {
  const placement = (id: string, i: number, course?: LessonResult['course']): LessonResult =>
    row(id, i, { lessonId: 'placement', xp: 0, ...(course ? { course } : {}), items: [{ id: `${id}:place:intervals`, skill: 'intervals', difficulty: 1100, correct: true, tag: 'place:intervals', set: 1100 }] as never });
  it('tv-placement-not-practice: its answers\' XP (owner 2026-12-18), no stats; a streak day (owner 2026-12-01); the lesson, applied and set events stay (test: true)', () => {
    const p = applyResult(emptyProgress(), { ...placement('test-ear-c-1764000000000', 0), xp: 40 }, new Date(at(0)));
    expect(p.xp).toBe(40);
    expect(streakDays(p).size).toBe(1);
    expect(p.stats?.goodSessions).toBe(0);
    expect(p.statsDays).toBeUndefined();
    expect(p.snapshots).toBeUndefined();
    expect(p.lessons.placement.completions).toBe(1);
    expect(p.applied).toContain('complete:test-ear-c-1764000000000');
    expect(p.ratingEvents?.[0]).toMatchObject({ set: 1100, test: true });
    expect(p.testsDone).toEqual({ ear: true });

  });
  it('tv-test-complete-survives-sync / tv-test-abandoned-survives-sync / tv-test-tested-on-other-device', () => {
    const rows = [row('test-keys-c-1764000000000', 1, { lessonId: 'technique-test', xp: 0 }), row('test-guitar-a-1764000000001', 2, { lessonId: 'technique-test', xp: 0 })];
    // a second device rebuilds from server rows (no local course)
    const p = rebuildProgress(rows);
    expect(p.testsDone).toEqual({ keys: true });
    expect(p.testsAt?.keys).toBe(rows[0].completedAt);
  });
  it('tv-test-legacy-placement-counts: an unparsed placement row counts for Ear whatever its course, also on a second device', () => {
    const local = applyResult(emptyProgress(), placement('m1-abc', 0, 'keys'), new Date(at(0)));
    expect(local.testsDone).toEqual({ ear: true });
    expect(rebuildProgress([{ ...placement('m1-abc', 0), course: undefined }]).testsDone).toEqual({ ear: true });
    // an unparsed technique-test row uses its local course (legacy only)
    expect(applyResult(emptyProgress(), row('x-1', 0, { lessonId: 'technique-test', course: 'bass' }), new Date(at(0))).testsDone).toEqual({ bass: true });
  });
  it('tv-tests-done-past-100-rows: the level test stays known after 150 newer rows are trimmed', async () => {
    await store.recordCompletion(row('test-drums-c-1764000000000', 0, { lessonId: 'technique-test', xp: 0 }));
    for (let i = 0; i < 150; i++) await store.recordCompletion(row(`n-${i}`, 10 + i));
    await store.noteSettled(['test-drums-c-1764000000000', ...Array.from({ length: 150 }, (_, i) => `n-${i}`)]);
    const p = await store.updateProgress((q) => ({ ...q }));
    expect(p.history.some((h) => h.lessonId === 'technique-test')).toBe(false);
    expect(p.testsDone).toEqual({ drums: true });
  });
  it('a piece-coach row counts for the streak; games, practice-log rows count (owner 2026-12-01); reward rows never do', () => {
    let p = emptyProgress();
    p = applyResult(p, row('piece-1', 0, { lessonId: 'log:piece', completedAt: '2026-11-26T09:00:00.000Z' }), new Date());
    p = applyResult(p, row('log-1', 0, { lessonId: 'log:other', completedAt: '2026-11-27T09:00:00.000Z' }), new Date());
    p = applyResult(p, row('game:x', 0, { lessonId: 'game-rush-scale', completedAt: '2026-11-28T09:00:00.000Z', firstTry: 0 }), new Date());
    p = applyResult(p, row('bonus-1', 0, { lessonId: 'momentum-bonus', completedAt: '2026-11-29T09:00:00.000Z' }), new Date());
    const d = streakDays(p);
    expect(d.has(localDay(new Date('2026-11-26T09:00:00.000Z')))).toBe(true);
    expect(d.has(localDay(new Date('2026-11-27T09:00:00.000Z')))).toBe(true);
    expect(d.has(localDay(new Date('2026-11-28T09:00:00.000Z')))).toBe(true);
    expect(d.has(localDay(new Date('2026-11-29T09:00:00.000Z')))).toBe(false);
  });
});

describe('BADGES D18: the level-test award', () => {
  it('a finished test pays 20 XP once per course per 30 days, through its own test-xp row', async () => {
    const { testXpRow } = await import('../src/storage/progress');
    const t = (id: string, iso: string, total = 3): LessonResult => ({ lessonId: 'technique-test', lessonVersion: 1, sessionId: id, completedAt: iso, firstTry: 2, total, xp: 0, missed: [] });
    const r1 = t('test-keys-c-1764000000000', '2026-11-01T10:00:00.000Z');
    const award = testXpRow(emptyProgress(), r1)!;
    expect(award).toMatchObject({ lessonId: 'test-xp', xp: 20, total: 1, course: 'keys' });
    let p = applyResult(applyResult(emptyProgress(), r1, new Date()), award, new Date());
    expect(p.xp).toBe(20);
    expect(testXpRow(p, t('test-keys-c-1765000000000', '2026-11-20T10:00:00.000Z'))).toBeNull();
    expect(testXpRow(p, t('test-keys-c-1767000000000', '2026-12-05T10:00:00.000Z'))).not.toBeNull();
    expect(testXpRow(p, t('test-guitar-c-1765000000000', '2026-11-20T10:00:00.000Z'))?.course).toBe('guitar');
    expect(testXpRow(emptyProgress(), t('test-keys-a-1764000000000', '2026-11-01T10:00:00.000Z'))).toBeNull();
    expect(testXpRow(emptyProgress(), t('test-keys-c-1764000000000', '2026-11-01T10:00:00.000Z', 0))).toBeNull();
  });
});
