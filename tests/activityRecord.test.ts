// Principle sweep (owner 2026-12-07: "I practised the Minuet on the piece coach on my computer; on my phone Progress
// showed nothing of today"). ONE practice-activity record per session, every kind of practice, two devices sharing one
// mock backend that applies the server's rules (supabase/migrations/20270111000000_toneturn_practice_activity.sql):
//   - device A plays one take and never ends the session → within the push delay the backend holds the record, time > 0;
//   - device B comes back to the foreground → Overview, Activity, Diary and Over time show today's minutes, the session
//     and the streak day; games give minutes and never tick the Path;
//   - the piece coach: takes without Back, a closed tab, a stale session summed up again, plan / flow on a second device;
//   - a repeated or older upload only grows a record; return to the foreground pulls (rows included, App wiring).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityStore, activityStore } from '../src/storage/activity';
import { installActivitySync, pushActivity, pullActivity, setActivityBackend, PUSH_MS, type ActivityRow } from '../src/cloud/activitySync';
import { activityDays, mergeRecord, mergeRecords, newRecord, pieceSessionId, practiceHistory, recordKind, type ActivityRecord } from '../src/engine/activity';
import { maxByDay, resultArea, resultMinutesByDay, resultMsByDay, withResultMinutes } from '../src/engine/resultMinutes';
import { techSessionId } from '../src/engine/sessionIds';
import { emptyLedger } from '../src/engine/practiceTime';
import { learnerWeek } from '../src/engine/progressTime';
import { emptyProgress, streakDays, type LessonResult, type Progress } from '../src/storage/progress';
import { withActivity } from '../src/ui/WithActivity';
import { ActivityView, HistoryView } from '../src/ui/Stats';
import { mergeStoredPiece, pieceState, pieceSyncKey } from '../src/engine/piece/pieceMerge';
import { pullPieces, pushPieces, setPieceBackend, type PieceIO, type PieceSyncState } from '../src/cloud/pieceSync';
import type { StoredPiece } from '../src/storage/pieceStore';
import { orphanRow } from '../src/storage/openRun';

const pad = (n: number) => String(n).padStart(2, '0');
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// ------------------------------------------------------------------------------------------------ the mock backend

/** The server's rules, in memory: the activity put joins by the larger value per field; the piece put needs `base`. */
function mockBackend() {
  const act = new Map<string, ActivityRow & { updated_at: string }>();
  const pieces = new Map<string, { piece_key: string; state: unknown; score: unknown; updated_at: string }>();
  let clock = Date.parse('2026-12-07T00:00:00Z');
  const stamp = () => new Date(++clock).toISOString();
  const calls: string[] = [];
  const fn = async (name: string, args: Record<string, unknown>): Promise<unknown> => {
    calls.push(name);
    if (name === 'toneturn_activity_put') {
      const out: { id: string; updated_at: string }[] = [];
      for (const e of args.p_rows as ActivityRow[]) {
        if (!e || typeof e.id !== 'string' || e.id.length < 4 || e.id.length > 64 || !e.lesson_id) continue;
        const cur = act.get(e.id);
        const n = { ...e, row_ids: [...new Set(e.row_ids ?? [])].sort(), clean: Math.min(e.clean, e.takes) };
        if (!cur) {
          act.set(e.id, { ...n, updated_at: stamp() });
        } else {
          const takes = Math.max(cur.takes, n.takes);
          const next = {
            ...cur,
            course: cur.course ?? n.course,
            started_at: cur.started_at <= n.started_at ? cur.started_at : n.started_at,
            last_at: cur.last_at >= n.last_at ? cur.last_at : n.last_at,
            duration_ms: Math.max(cur.duration_ms, n.duration_ms),
            takes,
            clean: Math.min(takes, Math.max(cur.clean, n.clean)),
            row_ids: [...new Set([...cur.row_ids, ...n.row_ids])].sort().slice(0, 50),
            final: cur.final || n.final,
          };
          if (JSON.stringify({ ...next, updated_at: '' }) !== JSON.stringify({ ...cur, updated_at: '' })) act.set(e.id, { ...next, updated_at: stamp() });
        }
        out.push({ id: e.id, updated_at: act.get(e.id)!.updated_at });
      }
      return out;
    }
    if (name === 'toneturn_activity_get') {
      const since = args.p_since as string | null;
      const after = args.p_after as string | null;
      return [...act.values()]
        .filter((r) => !since || r.updated_at > since || (after !== null && r.updated_at === since && r.id > after))
        .sort((a, b) => a.updated_at.localeCompare(b.updated_at) || a.id.localeCompare(b.id))
        .slice(0, (args.p_limit as number) ?? 500)
        .map((r) => structuredClone(r));
    }
    if (name === 'toneturn_piece_state_put') {
      const out: { piece_key: string; updated_at: string }[] = [];
      for (const x of args.p_items as { key: string; state: unknown; score: unknown; base: string | null }[]) {
        const cur = pieces.get(x.key);
        if (cur && !(x.base && cur.updated_at <= x.base)) continue;
        const row = { piece_key: x.key, state: structuredClone(x.state), score: x.score ? structuredClone(x.score) : (cur?.score ?? null), updated_at: stamp() };
        pieces.set(x.key, row);
        out.push({ piece_key: x.key, updated_at: row.updated_at });
      }
      return out;
    }
    if (name === 'toneturn_piece_state_get') {
      const keys = args.p_keys as string[] | null;
      const since = args.p_since as string | null;
      const after = args.p_after as string | null;
      return [...pieces.values()]
        .filter((r) => (keys ? keys.includes(r.piece_key) : !since || r.updated_at > since || (after !== null && r.updated_at === since && r.piece_key > after)))
        .sort((a, b) => a.updated_at.localeCompare(b.updated_at) || a.piece_key.localeCompare(b.piece_key))
        .map((r) => ({ ...structuredClone(r), score: keys ? structuredClone(r.score) : null }));
    }
    throw new Error(`unknown rpc ${name}`);
  };
  return { fn, act, pieces, calls };
}

/** A memory Storage (one device's localStorage). */
const memStore = () => {
  const m = new Map<string, string>();
  const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  return () => s;
};
const device = () => {
  const d = new ActivityStore(memStore());
  d.live = true;
  return d;
};

/** A fake page (visibility events, pagehide) for the sync's listeners. */
function fakePage() {
  const g = globalThis as unknown as { document?: unknown; window?: unknown };
  const prev = { document: g.document, window: g.window };
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' as 'visible' | 'hidden' });
  const win = new EventTarget();
  g.document = doc;
  g.window = win;
  return {
    hide: () => {
      doc.visibilityState = 'hidden';
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    show: () => {
      doc.visibilityState = 'visible';
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    close: () => win.dispatchEvent(new Event('pagehide')),
    restore: () => {
      g.document = prev.document;
      g.window = prev.window;
    },
  };
}

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

// ------------------------------------------------------------------------------------------------ every kind

// A fixed local noon (every block runs on fake timers set to it): takes up to ~20 min before NOW stay on TODAY, so the
// sweep never splits across midnight (it failed when run just after 00:00).
const NOW = (() => { const d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); })();
const TODAY = dayOf(new Date(NOW).toISOString());

/** One take of each kind of practice on device A, the session never ended. */
type Kind = { kind: string; play: (a: ActivityStore) => string; measured: boolean; games?: boolean };
const tech = (label: string, ago: number): Kind['play'] => (a) => {
  const id = techSessionId('keys', NOW - ago);
  a.noteClock('technique', 'keys', 20_000, NOW - ago - 1000); // the first take's time, before the take binds the run
  a.bind({ id, lessonId: label, course: 'keys' }, NOW - ago);
  a.noteTake(true, NOW - ago);
  return id;
};
const clock = (kind: Parameters<ActivityStore['noteClock']>[0], course: string, ago: number): Kind['play'] => (a) => {
  // an Ear answer, a game round…: the clock's measured time (a session counts as a day from its first minute)
  a.noteClock(kind, course, 75_000, NOW - ago);
  return a.records().at(-1)!.id;
};
const KINDS: Kind[] = [
  { kind: 'drills by key', play: tech('technique', 60_000), measured: true },
  { kind: 'drills by topic', play: tech('technique', 120_000), measured: true },
  { kind: "today's plan", play: tech('technique-assign', 180_000), measured: true },
  { kind: 'licks', play: tech('licks', 240_000), measured: true },
  { kind: 'Encore', play: tech('encore', 300_000), measured: true },
  {
    kind: 'piece coach',
    play: (a) => {
      const start = new Date(NOW - 400_000).toISOString();
      const id = pieceSessionId('keys', start);
      a.noteSession({ id, lessonId: 'log:piece', course: 'keys', startedAt: start, lastAt: NOW - 390_000, durationMs: 9_000, takes: 1, clean: 0 });
      return id;
    },
    measured: true,
  },
  { kind: 'Improvise', play: clock('improv', 'keys', 500_000), measured: true },
  { kind: 'Ear lesson', play: clock('lesson', 'ear', 600_000), measured: true },
  { kind: 'game', play: clock('game', 'ear', 700_000), measured: true, games: true },
  { kind: 'voice', play: clock('vocal', 'voice', 800_000), measured: true },
  { kind: 'songs', play: clock('song', 'keys', 900_000), measured: true },
  { kind: 'level test', play: clock('test', 'keys', 1_000_000), measured: false },
  {
    kind: 'practice log',
    play: (a) => {
      const at = new Date(NOW - 1_100_000).toISOString();
      a.linkRow({ sessionId: 'log-abc12345', lessonId: 'log:practice', completedAt: at, durationMs: 20 * 60_000, total: 20, firstTry: 0 });
      return 'log-abc12345';
    },
    measured: true,
  },
];

describe('one practice-activity record per session, every kind, two devices', () => {
  let page: ReturnType<typeof fakePage>;
  const g = globalThis as { localStorage?: unknown };
  let prevLs: unknown;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    page = fakePage();
    // the session list under "All courses" (owner Q32), as the progress sweep reads it
    prevLs = g.localStorage;
    g.localStorage = { getItem: (k: string) => (k === 'toneturn.activityScope' ? 'all' : null), setItem: () => {}, removeItem: () => {} };
  });
  afterEach(() => {
    vi.useRealTimers();
    page.restore();
    setActivityBackend(null);
    activityStore.reset();
    activityStore.live = false;
    g.localStorage = prevLs;
  });

  for (const k of KINDS) {
    it(`${k.kind}: one take on A (no session end) reaches B's Overview, Activity, Diary, Over time and streak`, async () => {
      const be = mockBackend();
      setActivityBackend(be.fn);
      const a = device();
      const syncA = installActivitySync('u1', { store: a });
      await flush();
      const id = k.play(a);
      // within the push delay, never waiting for the session to end
      expect(be.act.has(id)).toBe(false);
      await vi.advanceTimersByTimeAsync(PUSH_MS);
      const srv = be.act.get(id);
      expect(srv, 'the backend holds the record').toBeTruthy();
      if (k.kind !== 'level test') expect(srv!.duration_ms).toBeGreaterThan(0);
      // device B (the app's own store: the streak reads it) comes back to the foreground
      activityStore.reset();
      activityStore.live = true;
      const pulled: string[] = [];
      const syncB = installActivitySync('u1', { onPulled: (_n, why) => pulled.push(why) });
      await flush();
      page.hide();
      page.show();
      await flush();
      expect(pulled).toContain('foreground');
      expect(activityStore.get(id)).toBeTruthy();
      // B's screens read the progress with the records laid over (App: WithActivity)
      const p = withActivity(emptyProgress());
      const h = p.history;
      const entry = h.find((r) => r.sessionId === id)!;
      expect(entry, 'the session is in the history').toBeTruthy();
      const rows = renderToStaticMarkup(createElement(HistoryView, { lang: 'en', progress: { history: h, statsDays: {} } as never, t: {} as never }));
      expect(rows).toContain('class="ps-hrow"');
      if (k.measured) {
        expect(resultArea(entry)).not.toBeNull();
        // the day totals (resultMsByDay), the one week source of Overview, Time and the diary (learnerWeek, design pass),
        // Over time (resultMinutes)
        expect(maxByDay({}, resultMsByDay(h, dayOf))[TODAY] ?? 0).toBeGreaterThan(0);
        expect(learnerWeek(emptyLedger(TODAY), h, TODAY, { uiLang: 'en' }).ms).toBeGreaterThan(0);
        const over = withResultMinutes({}, resultMinutesByDay(h, dayOf));
        expect(over[TODAY]?.practised).toBe(true);
        const html = renderToStaticMarkup(createElement(ActivityView, { lang: 'en', progress: { history: h, statsDays: {} } as never, t: {} as never }));
        expect(html).not.toContain('not measured yet');
      } else expect(resultArea(entry)).toBeNull();
      // the streak day, on B, before any row arrived (a self-reported log is a self day: it keeps the streak only beside
      // a measured day that week, owner 2026-12-01 — the same cap as its row)
      if (k.kind === 'practice log') {
        expect(activityDays(activityStore.records(), dayOf).self.has(TODAY)).toBe(true);
        activityStore.mergePulled([{ ...newRecord('tech-keys-1796460000000', 'technique', 'keys', NOW - 86_400_000), takes: 1, clean: 1 }]);
      }
      expect(streakDays(emptyProgress()).has(TODAY)).toBe(true);
      if (k.games) {
        // games give minutes, and never tick the Path: the record is no row, no XP, nothing applied
        expect(recordKind({ id, lessonId: entry.lessonId })).toBe('games');
        expect(entry.xp).toBe(0);
        expect(p.applied).toEqual([]);
        expect(p.xp).toBe(0);
      }
      syncA.stop();
      syncB.stop();
    });
  }

  it('the record and the row its session writes are one session (never counted twice)', () => {
    const recs: ActivityRecord[] = [{ ...newRecord(techSessionId('keys', NOW - 60_000), 'technique', 'keys', NOW - 600_000), lastAt: new Date(NOW - 60_000).toISOString(), durationMs: 9 * 60_000, takes: 12, clean: 8 }];
    const row = { sessionId: recs[0].id, lessonId: 'technique', lessonVersion: 1, completedAt: new Date(NOW - 50_000).toISOString(), firstTry: 8, total: 12, xp: 40, missed: [], items: [], durationMs: 7 * 60_000 } as LessonResult;
    const h = practiceHistory([row], recs);
    expect(h.filter((r) => r.sessionId === row.sessionId)).toHaveLength(1);
    expect(resultMsByDay(h, dayOf)[TODAY]).toBe(9 * 60_000); // the larger of the two, not 16 minutes
    // a generic session lists its rows: the time they lack is added once, on them
    const ear: ActivityRecord = { ...newRecord('ear-ear-1796460000000', 'review', 'ear', NOW - 300_000), lastAt: new Date(NOW - 10_000).toISOString(), durationMs: 5 * 60_000, takes: 0, clean: 0, rows: ['mx5s1n2c'] };
    const lesson = { ...row, sessionId: 'mx5s1n2c', lessonId: 'intervals', durationMs: 3 * 60_000 } as LessonResult;
    const h2 = practiceHistory([lesson], [ear]);
    expect(h2).toHaveLength(1);
    expect(resultMsByDay(h2, dayOf)[TODAY]).toBe(5 * 60_000);
  });

  it('linkRow: a technique row finalises its own record; an Ear row joins its generic session', () => {
    const a = device();
    const id = techSessionId('keys', NOW - 100_000);
    a.bind({ id, lessonId: 'technique', course: 'keys' }, NOW - 100_000);
    a.noteTake(true, NOW - 90_000);
    a.linkRow({ sessionId: id, lessonId: 'technique', completedAt: new Date(NOW - 80_000).toISOString(), durationMs: 60_000 });
    expect(a.get(id)!.final).toBe(true);
    a.noteClock('lesson', 'ear', 90_000, NOW - 30_000);
    const ear = a.records().find((r) => r.id.startsWith('ear-'))!;
    a.linkRow({ sessionId: 'mx5s1n2c', lessonId: 'intervals', completedAt: new Date(NOW - 20_000).toISOString(), durationMs: 80_000, course: 'ear' });
    expect(a.get(ear.id)!.rows).toEqual(['mx5s1n2c']);
    expect(a.records().filter((r) => r.id === 'mx5s1n2c')).toHaveLength(0);
    // a reward row never makes a record
    const n = a.records().length;
    a.linkRow({ sessionId: 'bonus-abc-mi9xk2a1', lessonId: 'momentum-bonus', completedAt: new Date(NOW).toISOString() });
    expect(a.records()).toHaveLength(n);
  });

  it('a recovered run (closed app) writes its row under the record\'s id; a rest after an earlier recovery never duplicates it', () => {
    const run = { v: 1 as const, id: '1796460000000', sid: techSessionId('keys', 1796460000500), label: 'technique', course: 'keys', takes: 6, clean: 4, xp: 30, lastAt: 1796460090000 };
    expect(orphanRow(run, 60_000).sessionId).toBe(run.sid);
    expect(orphanRow(run, 60_000, { takes: 2, clean: 1, xp: 10 }).sessionId).not.toBe(run.sid);
  });

  it('a repeated, older or reordered upload only grows a record (device, server, both)', async () => {
    const be = mockBackend();
    const base = newRecord('piece-keys-1796460000000', 'log:piece', 'keys', 1796460000000);
    const steps: ActivityRecord[] = [1, 2, 3, 4, 5].map((n) => ({ ...base, lastAt: new Date(1796460000000 + n * 60_000).toISOString(), durationMs: n * 50_000, takes: n, clean: n - 1 }));
    for (const order of [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0], [2, 4, 0, 4, 1, 3, 3]]) {
      be.act.clear();
      let last = 0;
      for (const i of order) {
        await be.fn('toneturn_activity_put', { p_rows: [{ id: steps[i].id, lesson_id: 'log:piece', course: 'keys', started_at: steps[i].startedAt, last_at: steps[i].lastAt, duration_ms: steps[i].durationMs, takes: steps[i].takes, clean: steps[i].clean, row_ids: [], final: false }] });
        const d = be.act.get(base.id)!.duration_ms;
        expect(d).toBeGreaterThanOrEqual(last);
        last = d;
      }
      expect(be.act.get(base.id)!.duration_ms).toBe(250_000);
      expect(be.act.get(base.id)!.takes).toBe(5);
    }
    // the client's join is the same rule: commutative, idempotent, never smaller than either side
    for (const x of steps) for (const y of steps) {
      expect(mergeRecord(x, y)).toEqual(mergeRecord(y, x));
      expect(mergeRecord(x, mergeRecord(x, y))).toEqual(mergeRecord(x, y));
      expect(mergeRecord(x, y).durationMs).toBe(Math.max(x.durationMs, y.durationMs));
    }
    expect(mergeRecords(steps, [...steps].reverse())).toHaveLength(1);
    // a device's push of an older copy after a pull never shrinks its own copy either
    const a = device();
    a.mergePulled([steps[4]]);
    a.noteSession({ ...steps[1], startedAt: steps[1].startedAt, lastAt: steps[1].lastAt });
    expect(a.get(base.id)!.durationMs).toBe(250_000);
  });

  it('push / pull directly: settled once held, pulled by cursor, never twice', async () => {
    const be = mockBackend();
    const a = device();
    const b = device();
    a.noteClock('game', 'ear', 30_000, NOW);
    expect((await pushActivity(a, be.fn)).sent).toBe(1);
    expect(a.dirty().records).toHaveLength(0);
    expect(await pullActivity('u1', b, be.fn)).toBe(1);
    expect(await pullActivity('u1', b, be.fn)).toBe(0); // the cursor: nothing new
    a.noteClock('game', 'ear', 30_000, NOW + 5_000);
    await pushActivity(a, be.fn);
    expect(await pullActivity('u1', b, be.fn)).toBe(1);
    expect(b.records()[0].durationMs).toBe(60_000);
  });
});

// ------------------------------------------------------------------------------------------------ the piece coach

describe('the piece coach: takes reach the other device without Back; plan and flow travel', () => {
  let page: ReturnType<typeof fakePage>;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    page = fakePage();
  });
  afterEach(() => {
    vi.useRealTimers();
    page.restore();
    setActivityBackend(null);
    setPieceBackend(null);
  });

  it('takes without Back → the record grows on the backend; a closed tab sends at once', async () => {
    const be = mockBackend();
    setActivityBackend(be.fn);
    const a = device();
    const sync = installActivitySync('u1', { store: a });
    await flush();
    const start = new Date(NOW - 120_000).toISOString();
    const id = pieceSessionId('keys', start);
    for (let n = 1; n <= 3; n++) a.noteSession({ id, lessonId: 'log:piece', course: 'keys', startedAt: start, lastAt: NOW - 120_000 + n * 20_000, durationMs: n * 18_000, takes: n, clean: n - 1 });
    await vi.advanceTimersByTimeAsync(PUSH_MS);
    expect(be.act.get(id)!.takes).toBe(3);
    // one more take, then the tab is closed before the push delay: pagehide sends it
    a.noteSession({ id, lessonId: 'log:piece', course: 'keys', startedAt: start, lastAt: NOW, durationMs: 80_000, takes: 4, clean: 3 });
    page.close();
    await flush();
    expect(be.act.get(id)!.takes).toBe(4);
    expect(be.act.get(id)!.duration_ms).toBe(80_000);
    sync.stop();
  });

  it('a stale session summed up again (another opening, another device) is one session', () => {
    const start = new Date(NOW - 3600_000).toISOString();
    const id = pieceSessionId('keys', start);
    const rec: ActivityRecord = { ...newRecord(id, 'log:piece', 'keys', Date.parse(start)), lastAt: new Date(NOW - 3000_000).toISOString(), durationMs: 9 * 60_000, takes: 14, clean: 9 };
    // the row Back wrote on A, and the same session summed up on B's next opening: the same id (App onMinutes)
    const row = { sessionId: id, lessonId: 'log:piece', lessonVersion: 1, completedAt: rec.lastAt, firstTry: 0, total: 9, xp: 18, missed: [], items: [], durationMs: 9 * 60_000 } as LessonResult;
    const both = [row, { ...row }].filter((r, i, xs) => xs.findIndex((y) => y.sessionId === r.sessionId) === i);
    const h = practiceHistory(both, [rec, rec]);
    expect(h.filter((r) => r.sessionId === id)).toHaveLength(1);
    expect(resultMsByDay(h, dayOf)[dayOf(rec.lastAt)]).toBe(9 * 60_000);
    // a session closed on one device is never reopened by a copy from the other
    const sess = { id: 's-1', startedAt: start, activeMs: 540_000, start: {} as never, takes: [{ at: rec.lastAt } as never] };
    const open = piece({ session: sess });
    const closed = piece({ closed: ['s-1'], sessions: [{ day: dayOf(rec.lastAt), minutes: 9, takes: 14, clean: 9, newBars: 2, playable: 0.4, sid: 's-1' }] });
    const m = mergeStoredPiece(open, closed);
    expect(m.session).toBeUndefined();
    expect(mergeStoredPiece(closed, { ...closed }).sessions).toHaveLength(1);
  });

  it('plan, flow, days and the open session round-trip to a second device; a stale put is refused, joined, put again', async () => {
    const be = mockBackend();
    setPieceBackend(be.fn);
    const A = memIO([piece({ plan: plan(3), flow: { v: 1, met: true, timing: 'strict', marked: [], chunks: { c1: { stage: 'ladder' } as never }, memory: {} }, days: { [TODAY]: { ms: 300_000, clean: 4 } }, session: { id: 's-9', startedAt: new Date(NOW - 60_000).toISOString(), activeMs: 50_000, start: {} as never, takes: [{ at: new Date(NOW).toISOString() } as never] } })]);
    const B = memIO([]);
    expect((await pushPieces('u1', A.io)).sent).toBe(1);
    expect(await pullPieces('u1', B.io)).toBe(1);
    const got = B.pieces()[0];
    expect(pieceSyncKey(got)).toBe('lib:minuet-g');
    expect(got.plan.totalUps).toBe(3);
    expect(got.flow?.chunks.c1).toBeTruthy();
    expect(got.days?.[TODAY]?.ms).toBe(300_000);
    expect(got.session?.id).toBe('s-9'); // the session carries on on B
    expect(got.piece).toBeTruthy(); // the score came along once
    // B plays on (a step further); A, not having pulled, writes an older copy: refused, joined, put again
    B.set([{ ...got, plan: plan(5), days: { [TODAY]: { ms: 420_000, clean: 6 } } }]);
    await pushPieces('u1', B.io);
    A.set([{ ...A.pieces()[0], days: { ...A.pieces()[0].days, '2026-12-06': { ms: 60_000, clean: 1 } } }]);
    const r = await pushPieces('u1', A.io);
    expect(r.refused).toBe(0);
    const srv = be.pieces.get('lib:minuet-g')!.state as StoredPiece;
    expect(srv.plan.totalUps).toBe(5); // B's step kept
    expect(srv.days?.['2026-12-06']).toBeTruthy(); // A's day kept
    expect(srv.days?.[TODAY]?.ms).toBe(420_000);
    // A screen saving the copy it loaded never takes B's practice off the server (the shadow join)
    await pullPieces('u1', A.io);
    A.set([{ ...A.pieces()[0], plan: plan(3), days: { [TODAY]: { ms: 300_000, clean: 4 } } }]);
    await pushPieces('u1', A.io);
    expect((be.pieces.get('lib:minuet-g')!.state as StoredPiece).plan.totalUps).toBe(5);
    expect(pieceState(B.pieces()[0])).not.toHaveProperty('piece');
  });
});

// ------------------------------------------------------------------------------------------------ the wiring

describe('sync wiring: return to the foreground pulls (rows included)', () => {
  it('a foreground return pulls the records with no time-away gate; the app then syncs rows and drill items', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const page = fakePage();
    try {
      const be = mockBackend();
      setActivityBackend(be.fn);
      const whys: string[] = [];
      const s = installActivitySync('u1', { store: device(), onPulled: (_n, why) => whys.push(why) });
      await flush();
      be.calls.length = 0;
      page.hide();
      page.show(); // seconds later, not five minutes
      await flush();
      expect(be.calls).toContain('toneturn_activity_get');
      expect(whys).toContain('foreground');
      s.stop();
    } finally {
      vi.useRealTimers();
      page.restore();
      setActivityBackend(null);
    }
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    const block = app.slice(app.indexOf('const a = installActivitySync(uid'), app.indexOf('actSync.current = a;'));
    expect(block).toContain('runSync()'); // rows + drill items + badge facts on every foreground pull
    expect(app).toMatch(/route === 'skills' \|\| route === 'diary'\) void actSync\.current\?\.pullNow/); // Progress opens → pull
    expect(app).toContain('installPieceSync(uid)');
    // the piece coach's row and its record share the session id (booked once, whichever opening closes it)
    expect(app).toContain('pieceSessionId(s.activeCourse, sessionStart)');
    const pieces = readFileSync('src/ui/Pieces.tsx', 'utf8');
    expect(pieces).toContain('activityStore.noteSession({ id: pieceSessionId(');
  });
});

// ------------------------------------------------------------------------------------------------ helpers

function plan(ups: number) {
  return { target: 80, backward: false, chunks: [], order: [], cursor: 'c1', upsInRow: 0, repsOnCursor: 0, totalUps: ups, loop: null, burst: null, warm: [], day: TODAY, fullRuns: [], done: false, log: Array.from({ length: ups }, (_, i) => ({ at: new Date(NOW - 100_000 + i * 1000 + ups * 10_000).toISOString(), chunk: 'c1', tempo: 60 + i, acc: 1, clean: true })) } as unknown as StoredPiece['plan'];
}
function piece(over: Partial<StoredPiece> = {}): StoredPiece {
  return { id: 'lib-minuet-g', libId: 'minuet-g', piece: { title: 'Minuet', bars: [], notes: [] } as never, plan: plan(1), addedAt: '2026-12-01T10:00:00.000Z', minutes: {}, ...over };
}
function memIO(initial: StoredPiece[]): { io: PieceIO; pieces: () => StoredPiece[]; set: (ps: StoredPiece[]) => void } {
  let ps = structuredClone(initial);
  let st: PieceSyncState | undefined;
  return {
    io: {
      load: async () => structuredClone(ps),
      save: async (x) => void (ps = structuredClone(x)),
      loadState: async () => (st ? structuredClone(st) : undefined),
      saveState: async (x) => void (st = structuredClone(x)),
    },
    pieces: () => ps,
    set: (x) => void (ps = structuredClone(x)),
  };
}
// keep the type import used
export type _P = Progress;
