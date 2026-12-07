// The piece coach's lasting state across the player's devices (owner 2026-12-07: the phone showed nothing of the Minuet
// practised on the computer). One server row per piece (toneturn_piece_state): its plan, staged flow, days, finished
// sessions and the open session; the score once, apart. A put carries `base`, the version this device last saw, and is
// refused when another device wrote since: the device pulls, joins (engine/piece/pieceMerge.ts) and puts again. What
// this device sends is always its copy joined with the last server copy it knows (the shadow), so a screen that saved an
// older copy over a pulled one never takes the other device's practice off the server. Signed-in players only.

import { supabase } from './cloud';
import { loadPieces, loadPieceSyncState, onPiecesSaved, savePieces, savePieceSyncState, type StoredPiece } from '../storage/pieceStore';
import { mergeStoredPiece, pieceState, pieceSyncKey, type PieceState } from '../engine/piece/pieceMerge';
import { stableJson } from '../storage/axisRows';
import type { Piece } from '../engine/piece/score';

export const PIECE_PUSH_MS = 8_000;
const BATCH = 50;
const PAGE = 100;

type Backend = (fn: string, args: Record<string, unknown>) => Promise<unknown>;
let backend: Backend | null = null;
/** Tests answer the RPCs instead of the server. */
export function setPieceBackend(b: Backend | null) {
  backend = b;
}
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  if (backend) return ((await backend(fn, args)) ?? null) as T | null;
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** The pieces and the sync's bookkeeping (tests pass memory copies). */
export interface PieceIO {
  load: () => Promise<StoredPiece[]>;
  save: (ps: StoredPiece[]) => Promise<void>;
  loadState: () => Promise<PieceSyncState | undefined>;
  saveState: (s: PieceSyncState) => Promise<void>;
}
export interface PieceSyncState {
  v: 1;
  /** Per account: the server version last seen per piece, the server copy (shadow), the score already there, the cursor. */
  by: Record<string, { seen: Record<string, string>; shadow: Record<string, PieceState>; scored: Record<string, true>; pulled: { at: string; key: string } | null }>;
}
const appIO: PieceIO = {
  load: loadPieces,
  save: savePieces,
  loadState: () => loadPieceSyncState<PieceSyncState>(),
  saveState: (s) => savePieceSyncState(s),
};
const acct = (st: PieceSyncState, uid: string) => (st.by[uid] ??= { seen: {}, shadow: {}, scored: {}, pulled: null });

interface PieceRow {
  piece_key: string;
  state: PieceState;
  score: Piece | null;
  updated_at: string;
}

/** Pull the pieces changed since the last pull: joined into this device's pieces (a piece new here gets its score). */
export async function pullPieces(uid: string, io: PieceIO = appIO): Promise<number> {
  const st: PieceSyncState = (await io.loadState()) ?? { v: 1, by: {} };
  const a = acct(st, uid);
  const got: PieceRow[] = [];
  for (let guard = 0; guard < 50; guard++) {
    const rows = (await rpc<PieceRow[]>('toneturn_piece_state_get', { p_since: a.pulled?.at ?? null, p_after: a.pulled?.key ?? null, p_limit: PAGE, p_keys: null })) ?? [];
    got.push(...rows);
    const last = rows[rows.length - 1];
    if (last) a.pulled = { at: last.updated_at, key: last.piece_key };
    if (rows.length < PAGE) break;
  }
  if (!got.length) {
    await io.saveState(st);
    return 0;
  }
  const ps = await io.load();
  const byKey = new Map(ps.map((sp) => [pieceSyncKey(sp), sp]));
  const missing = got.filter((r) => r.state && typeof r.state === 'object' && !byKey.has(r.piece_key)).map((r) => r.piece_key);
  const scores = new Map<string, Piece>();
  if (missing.length) {
    const rows = (await rpc<PieceRow[]>('toneturn_piece_state_get', { p_since: null, p_after: null, p_limit: 500, p_keys: missing })) ?? [];
    for (const r of rows) if (r.score) scores.set(r.piece_key, r.score);
  }
  let changed = 0;
  const next = [...ps];
  for (const r of got) {
    if (!r.state || typeof r.state !== 'object') continue;
    a.seen[r.piece_key] = r.updated_at;
    a.shadow[r.piece_key] = r.state;
    a.scored[r.piece_key] = true;
    const local = byKey.get(r.piece_key);
    if (local) {
      const m = mergeStoredPiece(local, { ...r.state, piece: local.piece, id: local.id } as StoredPiece);
      if (stableJson(pieceState(m)) !== stableJson(pieceState(local))) {
        next[next.indexOf(local)] = m;
        byKey.set(r.piece_key, m);
        changed++;
      }
    } else {
      const score = scores.get(r.piece_key);
      if (!score) continue; // the score never reached the server: the piece stays on its own device
      const sp = { ...r.state, piece: score } as StoredPiece;
      next.unshift(sp);
      byKey.set(r.piece_key, sp);
      changed++;
    }
  }
  await io.saveState(st);
  if (changed) await io.save(next);
  return changed;
}

/** Put the pieces whose copy holds anything the server copy lacks. A refused put pulls, joins and puts again (once). */
export async function pushPieces(uid: string, io: PieceIO = appIO, retry = true): Promise<{ ok: boolean; sent: number; refused: number }> {
  const st: PieceSyncState = (await io.loadState()) ?? { v: 1, by: {} };
  const a = acct(st, uid);
  const ps = await io.load();
  const out: { key: string; state: PieceState; score: Piece | null; base: string | null }[] = [];
  for (const sp of ps) {
    const key = pieceSyncKey(sp);
    const shadow = a.shadow[key];
    const mine = pieceState(sp);
    const joined = shadow ? mergeStoredPiece(mine, { ...shadow, id: sp.id }) : mine;
    if (shadow && stableJson(joined) === stableJson(shadow)) continue;
    out.push({ key, state: joined, score: a.scored[key] ? null : sp.piece, base: a.seen[key] ?? null });
  }
  let ok = true;
  let sent = 0;
  let refused = 0;
  for (let i = 0; i < out.length; i += BATCH) {
    const part = out.slice(i, i + BATCH);
    try {
      const rows = (await rpc<{ piece_key: string; updated_at: string }[]>('toneturn_piece_state_put', { p_items: part })) ?? [];
      const took = new Map(rows.map((r) => [r.piece_key, r.updated_at]));
      for (const x of part) {
        const at = took.get(x.key);
        if (at) {
          a.seen[x.key] = at;
          a.shadow[x.key] = x.state;
          a.scored[x.key] = true;
          sent++;
        } else refused++;
      }
    } catch {
      ok = false;
    }
  }
  await io.saveState(st);
  if (refused && retry) {
    await pullPieces(uid, io).catch(() => 0);
    const again = await pushPieces(uid, io, false);
    return { ok: ok && again.ok, sent: sent + again.sent, refused: again.refused };
  }
  return { ok, sent, refused };
}

/** The app's piece sync for a signed-in player: a put a few seconds after a save, at once when the page hides; a pull
 *  at start and on return to the foreground. */
export function installPieceSync(uid: string, io: PieceIO = appIO): { stop: () => void; pullNow: () => Promise<number> } {
  let t: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let chain: Promise<unknown> = Promise.resolve();
  const queue = <T,>(f: () => Promise<T>): Promise<T> => {
    const p = chain.then(f, f);
    chain = p.catch(() => undefined);
    return p;
  };
  const push = () => {
    if (t !== null) clearTimeout(t);
    t = null;
    if (!stopped) void queue(() => pushPieces(uid, io)).catch(() => undefined);
  };
  const pullNow = () => (stopped ? Promise.resolve(0) : queue(() => pullPieces(uid, io)).catch(() => 0));
  const off = onPiecesSaved(() => {
    if (t === null && !stopped) t = setTimeout(push, PIECE_PUSH_MS);
  });
  const onVis = () => {
    if (document.visibilityState === 'hidden') push();
    else void pullNow();
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  if (typeof window !== 'undefined') window.addEventListener('pagehide', push);
  void pullNow().then(push);
  return {
    stop: () => {
      stopped = true;
      off();
      if (t !== null) clearTimeout(t);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', push);
    },
    pullNow,
  };
}
