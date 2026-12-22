// Owner 2026-12-22 (the Clementi target ♩156 → ♩120): a library piece's plan is put on the current target on load. A change
// of target adds no take, so the sync's join of this device's copy with the server's was decided by text order and could
// keep the old target: the corrected plan never left the device. The server copy is read on this device's target first.
import { afterEach, describe, expect, it } from 'vitest';
import { pieceState } from '../src/engine/piece/pieceMerge';
import { pullPieces, pushPieces, setPieceBackend, type PieceIO, type PieceSyncState } from '../src/cloud/pieceSync';
import type { PlanState } from '../src/engine/piece/coach';
import type { Piece } from '../src/engine/piece/score';
import type { StoredPiece } from '../src/storage/pieceStore';

const plan = (target: number) =>
  ({ target, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 7, tempo: 100, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-20', fullRuns: [], done: false, log: [{ at: '2026-12-20T10:00:00Z', chunk: 'all', tempo: 113, acc: 1, clean: true }] }) as unknown as PlanState;
const piece = (target: number, o: Partial<StoredPiece> = {}): StoredPiece => ({ id: 'lib:clementi-36-1-i', libId: 'clementi-36-1-i', piece: { title: 'T', tempo: 100, bars: [], notes: [] } as unknown as Piece, plan: plan(target), addedAt: '2026-12-01T09:00:00.000Z', minutes: {}, ...o }) as StoredPiece;
const KEY = 'lib:clementi-36-1-i';

/** This device's copy and the server copy it last saw (the shadow). */
function device(local: StoredPiece, server: StoredPiece) {
  let st: PieceSyncState = { v: 1, by: { u: { seen: { [KEY]: 't1' }, shadow: { [KEY]: pieceState(server) }, scored: { [KEY]: true }, pulled: null } } };
  let ps = [local];
  const io: PieceIO = { load: async () => ps, save: async (x) => void (ps = x), loadState: async () => st, saveState: async (s) => void (st = s) };
  return { io, pieces: () => ps };
}
const puts: { state: StoredPiece }[] = [];
const serve = (rows: unknown[] = []) =>
  setPieceBackend(async (fn, args) => {
    if (fn === 'toneturn_piece_state_get') return rows;
    puts.push(...(args.p_items as { state: StoredPiece }[]));
    return (args.p_items as { key: string }[]).map((x) => ({ piece_key: x.key, updated_at: 't2', has_score: true }));
  });
afterEach(() => {
  setPieceBackend(null);
  puts.length = 0;
});

describe('a library piece retargeted on load reaches the server', () => {
  it('push: the corrected target is sent though no take was added', async () => {
    serve();
    const d = device(piece(120), piece(156));
    await pushPieces('u', d.io);
    expect(puts.map((p) => p.state.plan.target)).toEqual([120]);
  });
  it('pull: the stale server copy does not put the old target back', async () => {
    serve([{ piece_key: KEY, state: pieceState(piece(156)), score: null, updated_at: 't3', has_score: true }]);
    const d = device(piece(120), piece(156));
    await pullPieces('u', d.io);
    expect(d.pieces()[0].plan.target).toBe(120);
  });
  it("a teacher's assigned section keeps the join as it was (its target is not the library's)", async () => {
    serve();
    const assigned = { id: 'a', scoreId: 's', from: 0, to: 7 };
    const d = device(piece(120, { assigned }), piece(156, { assigned }));
    await pushPieces('u', d.io);
    expect(puts).toEqual([]);
  });
});
