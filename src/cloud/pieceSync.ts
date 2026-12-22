// The piece coach's lasting state across the player's devices (owner 2026-12-07: the phone showed nothing of the Minuet
// practised on the computer). One server row per piece (toneturn_piece_state): its plan, staged flow, days, finished
// sessions and the open session; the score once, apart. A put carries `base`, the version this device last saw, and is
// refused when another device wrote since: the device pulls, joins (engine/piece/pieceMerge.ts) and puts again. What
// this device sends is always its copy joined with the last server copy it knows (the shadow), so a screen that saved an
// older copy over a pulled one never takes the other device's practice off the server. Signed-in players only.
//
// SPEC-MYSONG-IMPORT P1 (owner 2026-12-09): an own score is the player's private locker, synced to their own account
// only (RLS: owner-only, restrictive guard, migration 20270114000000). A deleted piece leaves a tombstone on the device
// (storage/pieceStore.ts) and on the server (toneturn_piece_state_delete), so it never comes back from a stale screen,
// another device's push or the pull; a piece added again is put with `revive`. A row whose score this device lacks
// waits (`waiting`) and is asked for again on every pull: it is never skipped for good while the cursor moves on.

import { supabase } from './cloud';
import { deletePieces, loadPieces, loadPieceSyncState, loadPieceTombs, markPieceTombsSent, onPiecesSaved, savePieces, savePieceSyncState, type PieceTomb, type StoredPiece } from '../storage/pieceStore';
import { mergeStoredPiece, pieceState, pieceSyncKey, type PieceState } from '../engine/piece/pieceMerge';
import { stableJson } from '../storage/axisRows';
import type { Piece } from '../engine/piece/score';
import { retarget } from '../engine/piece/coach';
import { backoffMs, isAuthError, refreshNow, reportUpload, UPLOAD_TIMEOUT_MS, withTimeout } from './uploadGuard';

export const PIECE_PUSH_MS = 8_000;
const BATCH = 50;
const PAGE = 100;

type Backend = (fn: string, args: Record<string, unknown>) => Promise<unknown>;
let backend: Backend | null = null;
/** Tests answer the RPCs instead of the server. */
export function setPieceBackend(b: Backend | null) {
  backend = b;
}
/** One RPC: a time limit (a request that never answers no longer wedges the sync's queue), and a 401 / expired token
 *  refreshes the session and asks once more (2026-12-13). Throws on failure. */
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  if (backend) return ((await withTimeout(backend(fn, args), UPLOAD_TIMEOUT_MS, fn)) ?? null) as T | null;
  const sb = supabase();
  if (!sb) return null;
  const call = () => withTimeout(Promise.resolve(sb.rpc(fn, args)), UPLOAD_TIMEOUT_MS, fn);
  let r = await call();
  if (r.error && (r.status === 401 || isAuthError(r.error)) && (await refreshNow())) r = await call();
  if (r.error) throw Object.assign(new Error(`${fn} failed`), { status: r.status, code: r.error.code });
  return r.data as T;
}

/** The pieces and the sync's bookkeeping (tests pass memory copies). */
export interface PieceIO {
  load: () => Promise<StoredPiece[]>;
  save: (ps: StoredPiece[]) => Promise<void>;
  loadState: () => Promise<PieceSyncState | undefined>;
  saveState: (s: PieceSyncState) => Promise<void>;
  /** The device's tombstones (absent: none). */
  tombs?: () => Promise<PieceTomb[]>;
  /** Delete pieces here (a delete another device made). */
  remove?: (gone: Omit<PieceTomb, 'at'>[]) => Promise<void>;
  /** These tombstones reached the server. */
  tombsSent?: (keys: string[]) => Promise<void>;
  /** A library piece's score from the app's own bundle (a row whose score is not on the server). */
  libScore?: (libId: string) => Promise<Piece | null>;
}
export interface PieceSyncState {
  v: 1;
  /** Per account: the server version last seen per piece, the server copy (shadow), the score already there, the cursor. */
  by: Record<string, Acct>;
}
interface Acct {
  seen: Record<string, string>;
  shadow: Record<string, PieceState>;
  scored: Record<string, true>;
  pulled: { at: string; key: string } | null;
  /** Rows whose score this device lacks: asked for again on every pull. */
  waiting?: Record<string, true>;
  /** Tombstones seen (key -> deleted_at): a piece with that key here afterwards was added again (put with revive). */
  dead?: Record<string, string>;
  /** Scores the server would not keep (too large): not sent again. */
  big?: Record<string, true>;
}
const appIO: PieceIO = {
  load: loadPieces,
  save: savePieces,
  loadState: () => loadPieceSyncState<PieceSyncState>(),
  saveState: (s) => savePieceSyncState(s),
  tombs: loadPieceTombs,
  remove: (gone) => deletePieces(gone),
  tombsSent: markPieceTombsSent,
  libScore: async (libId) => {
    const lib = await import('../content/classicalLibrary');
    const it = lib.libraryItem(libId);
    const he = typeof document !== 'undefined' && document.documentElement.lang === 'he';
    return it ? lib.loadLibraryPiece(it, he ? 'he' : 'en').catch(() => null) : null;
  },
};
/** The server's copy read on this device's target before the join (owner 2026-12-22): a library piece's plan is put on the
 *  library's current target on load (pieceStore loadPieces), a change that adds no take, so the join's tie (text order)
 *  could keep the old target and the correction never left the device. An assigned section keeps its teacher's. */
const onMyTarget = <S extends PieceState>(mine: PieceState, theirs: S): S => (mine.libId && !mine.assigned && theirs.plan && mine.plan ? { ...theirs, plan: retarget(theirs.plan, mine.plan.target) } : theirs);

const acct = (st: PieceSyncState, uid: string) => (st.by[uid] ??= { seen: {}, shadow: {}, scored: {}, pulled: null });

interface PieceRow {
  piece_key: string;
  state: PieceState;
  score: Piece | null;
  updated_at: string;
  /** The server holds the score (absent: a server before 20270114000000). */
  has_score?: boolean;
  /** A tombstone: the piece was deleted. */
  deleted_at?: string | null;
}

/** Pull the pieces changed since the last pull: joined into this device's pieces (a piece new here gets its score; one
 *  whose score is nowhere yet waits and is asked for again next time; a deleted one goes here too). */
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
  const waiting = Object.keys(a.waiting ?? {});
  if (!got.length && !waiting.length) {
    await io.saveState(st);
    return 0;
  }
  const ps = await io.load();
  const byKey = new Map(ps.map((sp) => [pieceSyncKey(sp), sp]));
  const pendingDel = new Set(((await io.tombs?.()) ?? []).filter((t) => !t.sent).map((t) => t.key));
  const live = (r: PieceRow) => !!r.state && typeof r.state === 'object' && !r.deleted_at;
  const gotKeys = new Set(got.map((r) => r.piece_key));
  const missing = [...new Set([...got.filter((r) => live(r) && !byKey.has(r.piece_key) && !pendingDel.has(r.piece_key)).map((r) => r.piece_key), ...waiting.filter((k) => !byKey.has(k))])];
  const scores = new Map<string, Piece>();
  if (missing.length) {
    const rows = (await rpc<PieceRow[]>('toneturn_piece_state_get', { p_since: null, p_after: null, p_limit: 500, p_keys: missing })) ?? [];
    for (const r of rows) {
      if (r.score) scores.set(r.piece_key, r.score);
      // a waiting row that did not change since: joined below like a pulled one
      if (!gotKeys.has(r.piece_key)) got.push(r);
    }
  }
  // a waiting key whose row is gone from the server, or whose piece this device has now: no longer waiting
  for (const k of waiting) if (byKey.has(k) || !got.some((r) => r.piece_key === k)) delete a.waiting![k];
  let changed = 0;
  let next = [...ps];
  const gone: Omit<PieceTomb, 'at'>[] = [];
  for (const r of got) {
    if (!r.state || typeof r.state !== 'object') continue;
    const key = r.piece_key;
    a.seen[key] = r.updated_at;
    if (r.deleted_at) {
      // deleted on another device (or here, already known): the piece goes from this device, once
      delete a.shadow[key];
      delete a.scored[key];
      if (a.waiting) delete a.waiting[key];
      if (!a.dead?.[key]) {
        (a.dead ??= {})[key] = r.deleted_at;
        const local = byKey.get(key);
        if (local && local.addedAt <= r.deleted_at) {
          gone.push({ id: local.id, key, addedAt: local.addedAt, sent: true });
          next = next.filter((x) => x !== local);
          byKey.delete(key);
          changed++;
        }
      }
      continue;
    }
    if (pendingDel.has(key)) continue; // this device's delete goes out on the next push
    if (a.dead) delete a.dead[key]; // added again on another device
    a.shadow[key] = r.state;
    if (r.has_score !== false) a.scored[key] = true;
    else delete a.scored[key];
    const local = byKey.get(key);
    if (local) {
      const m = mergeStoredPiece(local, { ...onMyTarget(local, r.state), piece: local.piece, id: local.id } as StoredPiece);
      if (stableJson(pieceState(m)) !== stableJson(pieceState(local))) {
        next[next.indexOf(local)] = m;
        byKey.set(key, m);
        changed++;
      }
    } else {
      let score = scores.get(key) ?? null;
      if (!score && key.startsWith('lib:') && io.libScore) score = await io.libScore(key.slice(4)).catch(() => null);
      if (!score) {
        // the score is not on the server yet (the device that has it sends it): asked for again on the next pull
        (a.waiting ??= {})[key] = true;
        continue;
      }
      if (a.waiting) delete a.waiting[key];
      const sp = { ...r.state, piece: score } as StoredPiece;
      next.unshift(sp);
      byKey.set(key, sp);
      changed++;
    }
  }
  await io.saveState(st);
  if (gone.length) await io.remove?.(gone);
  if (changed) await io.save(next);
  return changed;
}

/** Put the pieces whose copy holds anything the server copy lacks. A refused put pulls, joins and puts again (once). */
export async function pushPieces(uid: string, io: PieceIO = appIO, retry = true): Promise<{ ok: boolean; sent: number; refused: number }> {
  const st: PieceSyncState = (await io.loadState()) ?? { v: 1, by: {} };
  const a = acct(st, uid);
  let ok = true;
  // this device's deletes first: the server keeps a tombstone, the other devices learn of it on their pull
  const delKeys = [...new Set(((await io.tombs?.()) ?? []).filter((t) => !t.sent).map((t) => t.key))];
  const stillPending = new Set<string>();
  for (let i = 0; i < delKeys.length; i += 200) {
    const part = delKeys.slice(i, i + 200);
    try {
      const rows = (await rpc<{ piece_key: string; updated_at: string }[]>('toneturn_piece_state_delete', { p_keys: part })) ?? [];
      for (const r of rows) {
        a.seen[r.piece_key] = r.updated_at;
        (a.dead ??= {})[r.piece_key] = r.updated_at;
      }
      for (const k of part) {
        delete a.shadow[k];
        delete a.scored[k];
        if (a.waiting) delete a.waiting[k];
      }
      // a key the server never had (a piece never synced) has nothing to delete there
      await io.tombsSent?.(part);
    } catch (e) {
      reportUpload('piece_state', 'delete', e);
      ok = false;
      part.forEach((k) => stillPending.add(k));
    }
  }
  const ps = await io.load();
  const out: { key: string; state: PieceState; score: Piece | null; base: string | null; revive?: true }[] = [];
  for (const sp of ps) {
    const key = pieceSyncKey(sp);
    if (stillPending.has(key)) continue;
    const shadow = a.shadow[key];
    const mine = pieceState(sp);
    const joined = shadow ? mergeStoredPiece(mine, { ...onMyTarget(mine, shadow), id: sp.id }) : mine;
    // the score goes until the server says it holds it (a pulled row without it no longer counts as sent)
    const needScore = !a.scored[key] && !a.big?.[key];
    if (shadow && stableJson(joined) === stableJson(shadow) && !needScore) continue;
    out.push({ key, state: joined, score: needScore ? sp.piece : null, base: a.seen[key] ?? null, ...(a.dead?.[key] ? { revive: true as const } : {}) });
  }
  let sent = 0;
  let refused = 0;
  for (let i = 0; i < out.length; i += BATCH) {
    const part = out.slice(i, i + BATCH);
    try {
      const rows = (await rpc<{ piece_key: string; updated_at: string; has_score?: boolean }[]>('toneturn_piece_state_put', { p_items: part })) ?? [];
      const took = new Map(rows.map((r) => [r.piece_key, r]));
      for (const x of part) {
        const r = took.get(x.key);
        if (r) {
          a.seen[x.key] = r.updated_at;
          a.shadow[x.key] = x.state;
          if (r.has_score !== false) a.scored[x.key] = true;
          else if (x.score) (a.big ??= {})[x.key] = true; // sent and not kept: too large for the server
          if (a.dead) delete a.dead[x.key];
          sent++;
        } else refused++;
      }
    } catch (e) {
      reportUpload('piece_state', 'put', e);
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
  // a failed put is tried again after the back-off (15 s … 5 min; 2026-12-13: a failure used to wait for the next save
  // or the next time the page was hidden)
  let fails = 0;
  let retry: ReturnType<typeof setTimeout> | null = null;
  const push = () => {
    if (t !== null) clearTimeout(t);
    t = null;
    if (retry !== null) clearTimeout(retry);
    retry = null;
    if (stopped) return;
    void queue(() => pushPieces(uid, io))
      .then((r) => r.ok, () => false)
      .then((ok) => {
        if (ok) fails = 0;
        else if (!stopped && retry === null) retry = setTimeout(push, backoffMs(++fails));
      });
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
      if (retry !== null) clearTimeout(retry);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', push);
    },
    pullNow,
  };
}
