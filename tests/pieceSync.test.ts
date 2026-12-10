// SPEC-MYSONG-IMPORT P1 (owner 2026-12-09: an own score is the player's private locker, synced owner-only): the piece
// sync's delete (device + server tombstones), the pull-loss fix (a row whose score is missing waits, a library score
// comes from the bundle, a row without a score is never counted as sent), and the device store's tombstones. The fake
// server below follows migration 20270114000000 (put: base check, `revive` on a tombstone, has_score; get: has_score,
// deleted_at; delete: a tombstone). Owner-only access itself is proven on the database (RLS dry run, see the report)
// and by tests/safetyFloor.test.ts (the restrictive guards in the migrations).
import { afterEach, describe, expect, it } from 'vitest';
import { pullPieces, pushPieces, setPieceBackend, type PieceIO, type PieceSyncState } from '../src/cloud/pieceSync';
import { pieceSyncKey } from '../src/engine/piece/pieceMerge';
import { deletePieces, loadPieces, loadPieceTombs, savePieces, withoutDead, type PieceTomb, type StoredPiece } from '../src/storage/pieceStore';
import type { Piece } from '../src/engine/piece/score';

interface Row {
  piece_key: string;
  state: Record<string, unknown>;
  score: unknown;
  updated_at: string;
  deleted_at: string | null;
}
function server(opts: { maxScore?: number } = {}) {
  const rows = new Map<string, Row>();
  let t = Date.parse('2026-12-10T08:00:00Z');
  const stamp = () => new Date((t += 1000)).toISOString();
  const calls: string[] = [];
  const size = (x: unknown) => JSON.stringify(x).length;
  const fn = async (name: string, a: Record<string, unknown>): Promise<unknown> => {
    calls.push(name);
    if (name === 'toneturn_piece_state_put') {
      const out: { piece_key: string; updated_at: string; has_score: boolean }[] = [];
      for (const x of a.p_items as { key: string; state: Record<string, unknown>; score: unknown; base: string | null; revive?: boolean }[]) {
        const cur = rows.get(x.key);
        if (cur && (!x.base || cur.updated_at > x.base)) continue;
        if (cur?.deleted_at && !x.revive) continue;
        const sc = x.score && (!opts.maxScore || size(x.score) <= opts.maxScore) ? structuredClone(x.score) : null;
        const row: Row = { piece_key: x.key, state: structuredClone(x.state), score: sc ?? cur?.score ?? null, updated_at: stamp(), deleted_at: null };
        rows.set(x.key, row);
        out.push({ piece_key: x.key, updated_at: row.updated_at, has_score: row.score !== null });
      }
      return out;
    }
    if (name === 'toneturn_piece_state_get') {
      const keys = a.p_keys as string[] | null;
      const since = a.p_since as string | null;
      const after = a.p_after as string | null;
      return [...rows.values()]
        .filter((r) => (keys ? keys.includes(r.piece_key) : !since || r.updated_at > since || (after !== null && r.updated_at === since && r.piece_key > after)))
        .sort((x, y) => (x.updated_at < y.updated_at ? -1 : x.updated_at > y.updated_at ? 1 : x.piece_key < y.piece_key ? -1 : 1))
        .map((r) => ({ ...structuredClone(r), score: keys?.includes(r.piece_key) ? structuredClone(r.score) : null, has_score: r.score !== null }));
    }
    if (name === 'toneturn_piece_state_delete') {
      const out: { piece_key: string; updated_at: string }[] = [];
      for (const k of a.p_keys as string[]) {
        const cur = rows.get(k);
        if (!cur) continue;
        const at = stamp();
        rows.set(k, { piece_key: k, state: { deleted: true }, score: null, updated_at: at, deleted_at: at });
        out.push({ piece_key: k, updated_at: at });
      }
      return out;
    }
    throw new Error(`unexpected ${name}`);
  };
  return { fn, rows, calls };
}

/** A device: its pieces, its tombstones and its sync state, with the store's rules (a save never brings a deleted copy back). */
function device(initial: StoredPiece[], libScore?: (id: string) => Promise<Piece | null>) {
  let ps = structuredClone(initial);
  let tombs: PieceTomb[] = [];
  let st: PieceSyncState | undefined;
  const io: PieceIO = {
    load: async () => structuredClone(ps),
    save: async (x) => void (ps = withoutDead(structuredClone(x), tombs)),
    loadState: async () => (st ? structuredClone(st) : undefined),
    saveState: async (x) => void (st = structuredClone(x)),
    tombs: async () => structuredClone(tombs),
    remove: async (gone) => {
      tombs = [...tombs, ...gone.map((g) => ({ ...g, at: '2026-12-10T09:00:00Z' }))];
      ps = withoutDead(ps, tombs);
    },
    tombsSent: async (keys) => void (tombs = tombs.map((t) => (keys.includes(t.key) ? { ...t, sent: true } : t))),
    ...(libScore ? { libScore } : {}),
  };
  return {
    io,
    pieces: () => ps,
    tombs: () => tombs,
    state: () => st,
    set: (x: StoredPiece[]) => void (ps = withoutDead(structuredClone(x), tombs)),
    /** The Delete button: storage/pieceStore deletePieces. */
    del: (sp: StoredPiece) => io.remove!([{ id: sp.id, key: pieceSyncKey(sp), addedAt: sp.addedAt }]),
  };
}

const plan = (ups: number) => ({ target: 80, backward: false, chunks: [], order: [], cursor: 'c1', upsInRow: 0, repsOnCursor: 0, totalUps: ups, loop: null, burst: null, warm: [], day: '2026-12-10', fullRuns: [], done: false, log: Array.from({ length: ups }, (_, i) => ({ at: `2026-12-10T07:0${i}:00.000Z`, chunk: 'c1', tempo: 60 + i, acc: 1, clean: true })) }) as unknown as StoredPiece['plan'];
const score = (title: string) => ({ title, bars: [{ beats: 3 }], notes: [{ midi: 67, start: 0, dur: 1, hand: 'R' }] }) as unknown as Piece;
const own = (over: Partial<StoredPiece> = {}): StoredPiece => ({ id: 'u-1', piece: score('My tune'), plan: plan(2), addedAt: '2026-12-09T10:00:00.000Z', minutes: {}, ...over });
const lib = (over: Partial<StoredPiece> = {}): StoredPiece => ({ id: 'lib:minuet-g', libId: 'minuet-g', piece: score('Minuet'), plan: plan(1), addedAt: '2026-12-01T10:00:00.000Z', minutes: {}, ...over });

afterEach(() => setPieceBackend(null));

describe('pull loss: a piece whose score is not on the server is never lost', () => {
  it('a row without a score waits, and is fetched on a later pull although the row did not change', async () => {
    const be = server();
    setPieceBackend(be.fn);
    // the server holds the state but not the score (an old client counted a pulled row as "score sent")
    be.rows.set('own:u-1', { piece_key: 'own:u-1', state: { ...own(), piece: undefined }, score: null, updated_at: '2026-12-10T07:30:00.000Z', deleted_at: null });
    const B = device([]);
    expect(await pullPieces('me', B.io)).toBe(0);
    expect(B.state()!.by.me.waiting).toEqual({ 'own:u-1': true });
    // the score arrives without the row's version moving on (the cursor is already past it)
    be.rows.get('own:u-1')!.score = score('My tune');
    expect(await pullPieces('me', B.io)).toBe(1);
    expect(B.pieces()[0].piece.title).toBe('My tune');
    expect(B.state()!.by.me.waiting).toEqual({});
  });

  it('a row without a score is not counted as sent: the device that has the score sends it again', async () => {
    const be = server();
    setPieceBackend(be.fn);
    const A = device([own()]);
    // A learnt of the row from a pull (has_score false): before, that marked the score as sent for good
    be.rows.set('own:u-1', { piece_key: 'own:u-1', state: { ...own(), piece: undefined }, score: null, updated_at: '2026-12-10T07:30:00.000Z', deleted_at: null });
    await pullPieces('me', A.io);
    expect(A.state()!.by.me.scored['own:u-1']).toBeUndefined();
    await pushPieces('me', A.io);
    expect(be.rows.get('own:u-1')!.score).toBeTruthy();
    expect(A.state()!.by.me.scored['own:u-1']).toBe(true);
    // and then not again
    be.calls.length = 0;
    await pushPieces('me', A.io);
    expect(be.calls).not.toContain('toneturn_piece_state_put');
  });

  it('a library row without a score takes the score from the bundle', async () => {
    const be = server();
    setPieceBackend(be.fn);
    be.rows.set('lib:minuet-g', { piece_key: 'lib:minuet-g', state: { ...lib(), piece: undefined }, score: null, updated_at: '2026-12-10T07:30:00.000Z', deleted_at: null });
    const asked: string[] = [];
    const B = device([], async (id) => (asked.push(id), score('Minuet (bundle)')));
    expect(await pullPieces('me', B.io)).toBe(1);
    expect(asked).toEqual(['minuet-g']);
    expect(B.pieces()[0].piece.title).toBe('Minuet (bundle)');
    expect(B.pieces()[0].plan.totalUps).toBe(1);
  });

  it('a score the server will not keep (too large) is sent once, not on every push', async () => {
    const be = server({ maxScore: 10 });
    setPieceBackend(be.fn);
    const A = device([own()]);
    await pushPieces('me', A.io);
    expect(be.rows.get('own:u-1')!.score).toBeNull();
    expect(A.state()!.by.me.big).toEqual({ 'own:u-1': true });
    be.calls.length = 0;
    await pushPieces('me', A.io);
    expect(be.calls).not.toContain('toneturn_piece_state_put');
  });
});

describe('delete a piece: on this device and on the server, never back from a stale copy', () => {
  it('A deletes: the server keeps a tombstone (no state, no score); B loses the piece on its pull', async () => {
    const be = server();
    setPieceBackend(be.fn);
    const A = device([own()]);
    const B = device([]);
    await pushPieces('me', A.io);
    await pullPieces('me', B.io);
    expect(B.pieces()).toHaveLength(1);
    await A.del(A.pieces()[0]);
    expect(A.pieces()).toHaveLength(0);
    await pushPieces('me', A.io);
    const row = be.rows.get('own:u-1')!;
    expect(row.deleted_at).toBeTruthy();
    expect(row.score).toBeNull();
    expect(row.state).toEqual({ deleted: true });
    expect(A.tombs()[0].sent).toBe(true);
    expect(await pullPieces('me', B.io)).toBe(1);
    expect(B.pieces()).toHaveLength(0);
    expect(B.tombs()).toMatchObject([{ id: 'u-1', key: 'own:u-1', sent: true }]);
  });

  it('a stale device that never pulled the delete: its put is refused, it pulls, and the piece goes there too', async () => {
    const be = server();
    setPieceBackend(be.fn);
    const A = device([own()]);
    const B = device([]);
    await pushPieces('me', A.io);
    await pullPieces('me', B.io);
    await A.del(A.pieces()[0]);
    await pushPieces('me', A.io);
    // B practises on its copy and pushes before it pulls
    B.set([{ ...B.pieces()[0], plan: plan(5) }]);
    const r = await pushPieces('me', B.io);
    expect(r.sent).toBe(0);
    expect(be.rows.get('own:u-1')!.deleted_at).toBeTruthy();
    expect(B.pieces()).toHaveLength(0);
    // a stale screen on B saving the list it loaded never brings it back
    await B.io.save([own({ plan: plan(5) })]);
    expect(B.pieces()).toHaveLength(0);
  });

  it('a delete made offline goes out on the next push; the pull meanwhile does not bring the piece back', async () => {
    const be = server();
    setPieceBackend(be.fn);
    const A = device([own()]);
    await pushPieces('me', A.io);
    await A.del(A.pieces()[0]);
    await pullPieces('me', A.io);
    expect(A.pieces()).toHaveLength(0);
    await pushPieces('me', A.io);
    expect(be.rows.get('own:u-1')!.deleted_at).toBeTruthy();
  });

  it('a library piece opened again after its delete comes back fresh (revive), also on the other device', async () => {
    const be = server();
    setPieceBackend(be.fn);
    const A = device([lib({ plan: plan(4) })]);
    const B = device([]);
    await pushPieces('me', A.io);
    await pullPieces('me', B.io);
    await A.del(A.pieces()[0]);
    await pushPieces('me', A.io);
    await pullPieces('me', B.io);
    expect(B.pieces()).toHaveLength(0);
    // opened again on A: a new copy (same id, new addedAt), from the start
    A.set([lib({ plan: plan(0), addedAt: '2026-12-10T10:00:00.000Z' })]);
    expect(A.pieces()).toHaveLength(1);
    const r = await pushPieces('me', A.io);
    expect(r.sent).toBe(1);
    expect(be.rows.get('lib:minuet-g')!.deleted_at).toBeNull();
    expect((be.rows.get('lib:minuet-g')!.state as unknown as StoredPiece).plan.totalUps).toBe(0); // the deleted practice does not return
    expect(await pullPieces('me', B.io)).toBe(1);
    expect(B.pieces()[0].addedAt).toBe('2026-12-10T10:00:00.000Z');
  });
});

describe('the device store (storage/pieceStore.ts): tombstones', () => {
  it('deletePieces removes the piece, and a save of a stale list never brings that copy back; a new copy of the id stays', async () => {
    const a = own({ id: 'store-1', addedAt: '2026-12-09T10:00:00.000Z' });
    const b = own({ id: 'store-2', addedAt: '2026-12-09T11:00:00.000Z' });
    await savePieces([a, b]);
    const stale = await loadPieces();
    await deletePieces([{ id: a.id, key: pieceSyncKey(a), addedAt: a.addedAt }]);
    expect((await loadPieces()).map((x) => x.id)).not.toContain('store-1');
    await savePieces(stale);
    expect((await loadPieces()).map((x) => x.id)).not.toContain('store-1');
    expect((await loadPieces()).map((x) => x.id)).toContain('store-2');
    expect((await loadPieceTombs()).find((t) => t.id === 'store-1')).toMatchObject({ key: 'own:store-1' });
    // the same id added again (a library piece opened again) is a new copy: kept
    await savePieces([{ ...a, addedAt: '2026-12-10T12:00:00.000Z' }]);
    expect((await loadPieces()).map((x) => x.id)).toContain('store-1');
  });
});
