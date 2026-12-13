// The take upload never stalls (owner 2026-12-13: his takes stopped reaching the server and nothing said so).
// Takes, then a failed request, then later takes: everything goes up (back-off retry). A request that never answers
// times out instead of wedging the queue for the page's life. No session: the session is refreshed and the queue stays
// whole until it is. A 401: refresh and the same batch again. One row the server refuses never holds the others back.
// The queue is flushed when the page hides and every few minutes while rows wait. Failures go to the error log as
// kind 'upload', without personal data. The piece sync retries a failed put with the same back-off.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const reported: { kind: string; message: string }[] = [];
vi.mock('../src/cloud/errlog', () => ({
  reportError: (e: unknown, kind: string) => reported.push({ kind, message: e instanceof Error ? e.message : String(e) }),
}));

import { detailRow, detailRetryState, installTakeUpload, noteTakeDetail, resetDetailUpload, setDetailBackend, syncTakeDetails, DETAIL_SEND_MS, type DetailBackend } from '../src/cloud/calibUpload';
import { BACKOFF_MS, backoffMs, FLUSH_EVERY_MS, isAuthError, isRowError, UPLOAD_TIMEOUT_MS, uploadLine } from '../src/cloud/uploadGuard';
import { clearTraces, detailKey, pendingDetails, queueDetail } from '../src/storage/takeTraces';
import { installPieceSync, setPieceBackend, type PieceIO, type PieceSyncState } from '../src/cloud/pieceSync';
import type { StoredPiece } from '../src/storage/pieceStore';
import type { TakeDetail } from '../src/engine/takeDetail';
import { KINDS } from '../supabase/functions/_shared/errScrub';

const at = (i: number) => new Date(Date.UTC(2026, 11, 13, 10, 0, i)).toISOString();
const take = (i: number, id = 'lib:bach-applicatio-994'): TakeDetail => ({ k: 'piece', id, at: at(i), verdict: 'clean', tempo: 60, acc: 0.95, d: { stage: 'probe', bars: [0, 3] } });

type Row = ReturnType<typeof detailRow>;
/** A fake server: `plan` answers each insert in turn ('ok' | 'fail' | 'hang' | '401' | a status for a row error);
 *  past the plan every insert succeeds. Rows refused for themselves: those whose item id is in `bad`. */
function server(o: { plan?: string[]; session?: (boolean | null)[]; refresh?: boolean[]; bad?: string[] } = {}) {
  const stored = new Map<string, Row>();
  const plan = [...(o.plan ?? [])];
  const session = [...(o.session ?? [])];
  const refresh = [...(o.refresh ?? [])];
  const calls = { insert: 0, refresh: 0, allowed: 0 };
  const b: DetailBackend = {
    allowed: async () => {
      calls.allowed++;
      return session.length ? (session.shift() as boolean | null) : true;
    },
    insert: async (rows) => {
      calls.insert++;
      const step = plan.shift() ?? 'ok';
      if (step === 'fail') throw Object.assign(new Error('Failed to fetch'), { name: 'TypeError' });
      if (step === 'hang') return new Promise<void>(() => {});
      if (step === '401') throw Object.assign(new Error('JWT expired'), { status: 401, code: 'PGRST301' });
      if (o.bad && rows.some((r) => o.bad!.includes(r.item_id))) throw Object.assign(new Error('insert refused'), { status: 400, code: '23514' });
      for (const r of rows) stored.set(`${r.kind}|${r.item_id}|${r.at}`, r);
    },
    refresh: async () => {
      calls.refresh++;
      return refresh.length ? (refresh.shift() as boolean) : true;
    },
  };
  return { b, stored, calls };
}

beforeEach(async () => {
  vi.useFakeTimers();
  reported.length = 0;
  resetDetailUpload();
  await clearTraces();
});
afterEach(async () => {
  resetDetailUpload();
  setDetailBackend(null);
  setPieceBackend(null);
  vi.useRealTimers();
  await clearTraces();
});

describe('takes, a failed request, later takes: everything uploads', () => {
  it('a failed batch is retried with back-off and the later takes go with it', async () => {
    const s = server({ plan: ['ok', 'fail', 'fail'] });
    setDetailBackend(s.b);
    // three takes: sent 8 s later
    for (let i = 0; i < 3; i++) noteTakeDetail(take(i));
    await vi.advanceTimersByTimeAsync(DETAIL_SEND_MS + 10);
    expect(s.stored.size).toBe(3);
    // two more takes: the request fails (offline) — the rows stay and a retry waits
    for (let i = 3; i < 5; i++) noteTakeDetail(take(i));
    await vi.advanceTimersByTimeAsync(DETAIL_SEND_MS + 10);
    expect(s.stored.size).toBe(3);
    expect((await pendingDetails()).length).toBe(2);
    expect(detailRetryState()).toEqual({ waiting: true, fails: 1 });
    // a take while the retry waits: its 8 s send fails again; the waiting retry is kept (one timer, never two)
    noteTakeDetail(take(5));
    await vi.advanceTimersByTimeAsync(DETAIL_SEND_MS + 10);
    // the retry after the back-off: all three go up
    await vi.advanceTimersByTimeAsync(BACKOFF_MS[1] + 10);
    expect(s.stored.size).toBe(6);
    expect(await pendingDetails()).toEqual([]);
    expect(detailRetryState()).toEqual({ waiting: false, fails: 0 });
    // the failures were reported, kind 'upload', no row data
    expect(reported.length).toBeGreaterThanOrEqual(1);
    expect(reported.every((r) => r.kind === 'upload' && r.message.startsWith('upload take_details insert: TypeError'))).toBe(true);
    expect(reported.some((r) => /applicatio|2026-12-13|probe/.test(r.message))).toBe(false);
  });

  it('a request that never answers times out: the queue is not wedged', async () => {
    const s = server({ plan: ['hang'] });
    setDetailBackend(s.b);
    await queueDetail(take(1));
    const first = syncTakeDetails();
    await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS + 10);
    expect(await first).toBe(0);
    expect((await pendingDetails()).length).toBe(1);
    expect(reported[0]?.message).toMatch(/^upload take_details insert: UploadTimeout/);
    // the next round (the retry after 15 s) sends it
    await queueDetail(take(2));
    await vi.advanceTimersByTimeAsync(BACKOFF_MS[0] + 10);
    expect(s.stored.size).toBe(2);
    expect(await pendingDetails()).toEqual([]);
  });

  it('a round is never shared with a stuck one: a fresh call after the time-out runs', async () => {
    const s = server({ plan: ['hang', 'ok'] });
    setDetailBackend(s.b);
    await queueDetail(take(1));
    const a = syncTakeDetails();
    await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS + 10);
    await a;
    resetDetailUpload(); // no retry: the caller's own call must work
    expect(await syncTakeDetails()).toBe(1);
  });
});

describe('session', () => {
  it('no session: refreshed, then sent', async () => {
    const s = server({ session: [null, true] });
    setDetailBackend(s.b);
    await queueDetail(take(1));
    expect(await syncTakeDetails()).toBe(1);
    expect(s.calls.refresh).toBe(1);
  });

  it('the refresh fails: the queue stays whole and the round is retried until it works', async () => {
    const s = server({ session: [null, null, true], refresh: [false, true] });
    setDetailBackend(s.b);
    for (let i = 0; i < 4; i++) await queueDetail(take(i));
    expect(await syncTakeDetails()).toBe(0);
    expect((await pendingDetails()).map(detailKey)).toEqual([0, 1, 2, 3].map((i) => detailKey(take(i))));
    expect(detailRetryState().waiting).toBe(true);
    // the retry: no session again, this refresh works
    await vi.advanceTimersByTimeAsync(BACKOFF_MS[0] + 10);
    expect(s.stored.size).toBe(4);
    expect(await pendingDetails()).toEqual([]);
  });

  it('a 401 on the insert: refresh and the same batch again', async () => {
    const s = server({ plan: ['401'] });
    setDetailBackend(s.b);
    await queueDetail(take(1));
    expect(await syncTakeDetails()).toBe(1);
    expect(s.calls.refresh).toBe(1);
    expect(s.calls.insert).toBe(2);
  });
});

describe('a row the server refuses', () => {
  it('is split out: the others go up, it leaves the queue and is reported', async () => {
    const s = server({ bad: ['poison'] });
    setDetailBackend(s.b);
    for (let i = 0; i < 6; i++) await queueDetail(take(i, i === 2 ? 'poison' : 'pc'));
    expect(await syncTakeDetails()).toBe(6);
    expect(s.stored.size).toBe(5);
    expect(await pendingDetails()).toEqual([]);
    expect(reported.map((r) => r.message)).toEqual(['upload take_details row refused: Error status=400 code=23514']);
  });
});

describe('flushes', () => {
  function fakePage() {
    const doc = new EventTarget() as EventTarget & { visibilityState: string };
    doc.visibilityState = 'visible';
    const win = new EventTarget();
    vi.stubGlobal('document', doc);
    vi.stubGlobal('window', win);
    return { doc, win };
  }
  afterEach(() => vi.unstubAllGlobals());

  it('the page hides: the queue goes at once', async () => {
    const { doc } = fakePage();
    const s = server();
    setDetailBackend(s.b);
    const stop = installTakeUpload();
    await vi.advanceTimersByTimeAsync(0);
    await queueDetail(take(1));
    doc.visibilityState = 'hidden';
    doc.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(s.stored.size).toBe(1);
    stop();
  });

  it('every few minutes while rows wait (none waiting: no request)', async () => {
    fakePage();
    const s = server();
    setDetailBackend(s.b);
    const stop = installTakeUpload();
    await vi.advanceTimersByTimeAsync(FLUSH_EVERY_MS + 10);
    expect(s.calls.allowed).toBe(0);
    await queueDetail(take(1));
    await vi.advanceTimersByTimeAsync(FLUSH_EVERY_MS + 10);
    expect(s.stored.size).toBe(1);
    stop();
  });

  it('the connection comes back', async () => {
    const { win } = fakePage();
    const s = server();
    setDetailBackend(s.b);
    const stop = installTakeUpload();
    await queueDetail(take(1));
    win.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(s.stored.size).toBe(1);
    stop();
  });
});

describe('piece state', () => {
  it('a failed put is retried with back-off', async () => {
    const sp = { id: 'p1', libId: 'bach-applicatio-994', addedAt: at(0), minutes: {}, piece: { title: 'x' }, plan: { log: [{ at: at(1) }] } } as unknown as StoredPiece;
    let st: PieceSyncState | undefined;
    const io: PieceIO = { load: async () => [structuredClone(sp)], save: async () => {}, loadState: async () => st, saveState: async (x) => void (st = structuredClone(x)) };
    let puts = 0;
    setPieceBackend(async (fn) => {
      if (fn === 'toneturn_piece_state_get') return [];
      puts++;
      if (puts === 1) throw Object.assign(new Error('offline'), { name: 'TypeError' });
      return [{ piece_key: 'lib:bach-applicatio-994', updated_at: at(9), has_score: true }];
    });
    const sync = installPieceSync('u', io);
    await vi.advanceTimersByTimeAsync(10);
    expect(puts).toBe(1);
    expect(reported.map((r) => r.message)).toEqual(['upload piece_state put: TypeError']);
    await vi.advanceTimersByTimeAsync(BACKOFF_MS[0] + 10);
    expect(puts).toBe(2);
    expect(st?.by.u.seen['lib:bach-applicatio-994']).toBe(at(9));
    sync.stop();
  });
});

describe('the pieces', () => {
  it('back-off: 15 s, 30 s, 1 min, 2 min, then every 5 min', () => {
    expect([1, 2, 3, 4, 5, 9].map(backoffMs)).toEqual([15_000, 30_000, 60_000, 120_000, 300_000, 300_000]);
  });
  it('auth and row errors', () => {
    expect(isAuthError({ status: 401 })).toBe(true);
    expect(isAuthError({ code: 'PGRST303' })).toBe(true);
    expect(isAuthError(new Error('signed out'))).toBe(true);
    expect(isAuthError({ status: 500 })).toBe(false);
    expect(isRowError({ status: 400, code: '23514' })).toBe(true);
    expect(isRowError({ code: '22P02' })).toBe(true);
    expect(isRowError({ status: 401 })).toBe(false);
    expect(isRowError(new TypeError('Failed to fetch'))).toBe(false);
  });
  it('the log line names the queue, the step, the status and the code only', () => {
    expect(uploadLine('take_details', 'insert', Object.assign(new Error('value "secret@x.com" violates'), { status: 400, code: '23514' }))).toBe('upload take_details insert: Error status=400 code=23514');
  });
  it("the error log keeps the kind 'upload' (client, edge function and the migration)", () => {
    expect(KINDS).toContain('upload');
    const sql = readFileSync('supabase/migrations/20270115000000_toneturn_errlog_upload.sql', 'utf8');
    expect(sql).toMatch(/check \(kind in \('error', 'rejection', 'boundary', 'manual', 'upload'\)\)/);
    expect(sql).toMatch(/in \('error', 'rejection', 'boundary', 'manual', 'upload'\) then r->>'kind'/);
  });
  it('App wires the flushes (not a lone online listener)', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/return installTakeUpload\(\);/);
  });
});
