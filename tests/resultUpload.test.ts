import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGN_OUT_SCOPE, toRow, uploadResults } from '../src/cloud/cloud';
import { mergeResults, serverItems, serverSessionId, shortHash, uploadableBy } from '../src/storage/sync';
import { deviceOwner, markResultSaved, onResultSaved, resultTag, setResultAccount } from '../src/storage/resultsDirty';
import type { LessonResult } from '../src/storage/progress';

const res = (sessionId: string, lessonId = 'technique', completedAt = '2026-11-29T07:00:00.000Z'): LessonResult => ({
  sessionId, lessonId, lessonVersion: 1, firstTry: 3, total: 4, xp: 10, missed: [], items: [], completedAt,
});

/** A fake of the client's `from(table)` chain: a server holding `server` session ids, refusing rows `refuse` names. */
function fakeClient(server: string[], refuse: (row: { session_id: string; lesson_id: string }) => boolean = () => false) {
  const inserted: string[] = [];
  const upserts: number[] = [];
  const from = () => {
    const q = {
      select: () => q,
      gte: () => q,
      order: () => q,
      range: async (a: number, b: number) => ({ data: server.slice(a, b + 1).map((session_id) => ({ session_id })), error: null }),
      upsert: async (rows: { session_id: string; lesson_id: string }[]) => {
        upserts.push(rows.length);
        if (rows.some(refuse)) return { error: { message: 'violates check constraint' } };
        inserted.push(...rows.map((r) => r.session_id));
        return { error: null };
      },
    };
    return q;
  };
  return { client: { from } as never, inserted, upserts };
}

afterEach(() => vi.restoreAllMocks());

describe('results upload right after a session (upload only)', () => {
  it('sends only the results the server lacks, skipping ones from before the fresh start', async () => {
    const f = fakeClient(['tech-1']);
    const n = await uploadResults({ history: [res('tech-1'), res('tech-2'), res('old-1', 'technique', '2026-11-01T00:00:00.000Z')] }, 'me', f.client, null);
    expect(n).toBe(1);
    expect(f.inserted).toEqual(['tech-2']);
  });
  it('one refused row never blocks the rest (the owner case: tech: rows refused by the old CHECK)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const f = fakeClient([], (r) => r.lesson_id.startsWith('tech:'));
    const n = await uploadResults({ history: [res('a1', 'tech:k-sharm-41'), res('a2', 'technique')] }, 'me', f.client, null);
    expect(n).toBe(1);
    expect(f.inserted).toEqual(['a2']);
  });
  it('throws when the server refuses every row (the sync shows its error)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const f = fakeClient([], () => true);
    await expect(uploadResults({ history: [res('a1', 'tech:x')] }, 'me', f.client, null)).rejects.toBeTruthy();
  });
  it('nothing to send: no upsert at all', async () => {
    const f = fakeClient(['s1']);
    expect(await uploadResults({ history: [res('s1')] }, 'me', f.client, null)).toBe(0);
    expect(f.upserts).toEqual([]);
  });
  it('a saved result tells the listeners (the app schedules the upload)', () => {
    const f = vi.fn();
    const off = onResultSaved(f);
    markResultSaved();
    off();
    markResultSaved();
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('sign-out', () => {
  it('signs out this device only (a global sign-out silently signed the practice device out)', () => {
    expect(SIGN_OUT_SCOPE).toBe('local');
  });
});

describe("an account switch never uploads another person's results", () => {
  const mk = (id: string, uid?: string): LessonResult => ({ ...res(id), ...(uid ? { uid } : {}) });
  it('a tagged row goes only to the account that wrote it', () => {
    expect(uploadableBy({ uid: 'A' }, 'A', 'A')).toBe(true);
    expect(uploadableBy({ uid: 'A' }, 'B', 'A')).toBe(false);
  });
  it('an untagged row goes to the device owner, or to anyone while nobody claimed the device', () => {
    expect(uploadableBy({}, 'A', 'A')).toBe(true);
    expect(uploadableBy({}, 'B', 'A')).toBe(false);
    expect(uploadableBy({}, 'B', null)).toBe(true);
  });
  it("signed in as B on A's device: only B's rows go up", async () => {
    const f = fakeClient([]);
    await uploadResults({ history: [mk('a-1', 'A'), mk('old-untagged'), mk('b-1', 'B')] }, 'B', f.client, 'A');
    expect(f.inserted).toEqual(['b-1']);
    const g = fakeClient([]);
    await uploadResults({ history: [mk('a-1', 'A'), mk('old-untagged'), mk('b-1', 'B')] }, 'A', g.client, 'A');
    expect(g.inserted).toEqual(['a-1', 'old-untagged']);
  });
  it('the first account to sign in claims the device; new results carry the signed-in account', () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
    setResultAccount(null);
    expect(resultTag()).toEqual({});
    setResultAccount('A');
    expect(deviceOwner()).toBe('A');
    expect(resultTag()).toEqual({ uid: 'A' });
    setResultAccount('B');
    expect(deviceOwner()).toBe('A');
    expect(resultTag()).toEqual({ uid: 'B' });
    setResultAccount(null);
    expect(resultTag()).toEqual({ uid: 'A' }); // signed out: the device's owner
    vi.unstubAllGlobals();
  });
});

describe('at most 50 items per server row', () => {
  const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `q${i}`, skill: 'meter' as const, difficulty: 900, correct: true, tag: 't' }));
  it('keeps the first and last items', () => {
    const out = serverItems(items(72));
    expect(out).toHaveLength(50);
    expect(out[0].id).toBe('q0');
    expect(out[24].id).toBe('q24');
    expect(out[25].id).toBe('q47');
    expect(out[49].id).toBe('q71');
    expect(serverItems(items(12))).toHaveLength(12);
  });
  it('the row sent is capped; the local copy is not', () => {
    const r = { ...res('long-lesson'), items: items(72) };
    expect(toRow(r).items).toHaveLength(50);
    expect(r.items).toHaveLength(72);
  });
  it('on merge the fuller local copy keeps its items', () => {
    const local = { ...res('s'), items: items(72) };
    const remote = { ...res('s'), items: items(72).slice(0, 50) };
    expect(mergeResults([local], [remote])[0].items).toHaveLength(72);
    const fewer = { ...res('t'), items: items(3) };
    expect(mergeResults([fewer], [{ ...res('t'), items: items(5) }])[0].items).toHaveLength(5);
  });
});

describe('session ids over 64 characters', () => {
  const long = `unit-mastered-${'k-sharm-41-'.repeat(8)}1795850008345`;
  it('the server copy gets a stable, shortened id; short ids are unchanged', () => {
    expect(long.length).toBeGreaterThan(64);
    const id = serverSessionId(long);
    expect(id.length).toBeLessThanOrEqual(64);
    expect(serverSessionId(long)).toBe(id);
    expect(serverSessionId(long + 'x')).not.toBe(id);
    expect(serverSessionId('tech-1795850008345')).toBe('tech-1795850008345');
    expect(toRow(res(long)).session_id).toBe(id);
    expect(shortHash('abc')).toHaveLength(7);
  });
  it('a row already on the server under its short id is not sent again', async () => {
    const f = fakeClient([serverSessionId(long)]);
    expect(await uploadResults({ history: [res(long), res('new-1')] }, 'me', f.client, null)).toBe(1);
    expect(f.inserted).toEqual(['new-1']);
  });
});
