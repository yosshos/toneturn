// AUDIT-UNIFY step 7: gather every take store for the one read model (engine/takes/read.ts). Loading stays where it is
// (each store's own loader); this only calls them. The pieces are the device's copy joined with the synced server copy
// the piece sync last saw (cloud/pieceSync.ts keeps it per account as the shadow): the sync's own join,
// engine/piece/pieceMerge.ts mergeStoredPiece, and a piece known only from the server reads from its synced state (no
// score on this device, so no level). Nothing is written.

import type { Progress } from './progress';
import { loadPieces, loadPieceSyncState, type StoredPiece } from './pieceStore';
import { deviceSongStore, type SongMeta } from './mySongs';
import { mergeStoredPiece, pieceSyncKey, type PieceState } from '../engine/piece/pieceMerge';
import type { TakeStores } from '../engine/takes/read';

/** The piece sync's bookkeeping, as far as the join reads it (cloud/pieceSync.ts PieceSyncState). */
export interface PieceShadows {
  by?: Record<string, { shadow?: Record<string, PieceState> }>;
}

/** The device's pieces joined with one account's synced copies (the sync's join rules). Pure. */
export function joinSyncedPieces(local: readonly StoredPiece[], sync: PieceShadows | null | undefined, uid: string | null | undefined): (StoredPiece | PieceState)[] {
  const shadow = (uid && sync?.by?.[uid]?.shadow) || {};
  const seen = new Set<string>();
  const out: (StoredPiece | PieceState)[] = local.map((sp) => {
    const key = pieceSyncKey(sp);
    seen.add(key);
    const s = shadow[key];
    return s ? mergeStoredPiece(sp, { ...s, piece: sp.piece, id: sp.id } as StoredPiece) : sp;
  });
  for (const [key, s] of Object.entries(shadow)) if (!seen.has(key) && s && typeof s === 'object' && s.plan) out.push(s);
  return out;
}

export interface TakeStoreIO {
  progress: () => Promise<Pick<Progress, 'drillItems' | 'gameKeys' | 'vocal' | 'history'> | null>;
  pieces?: () => Promise<StoredPiece[]>;
  pieceSync?: () => Promise<PieceShadows | undefined>;
  songs?: () => Promise<SongMeta[]>;
  /** The signed-in account (its synced piece copies); none = the device's pieces only. */
  uid?: string | null;
}

const soft = async <T,>(f: (() => Promise<T>) | undefined, none: T): Promise<T> => {
  try {
    return f ? await f() : none;
  } catch {
    return none;
  }
};

/** Every take store, loaded by its own loader (a store that fails reads as empty). */
export async function loadTakeStores(io: TakeStoreIO): Promise<TakeStores> {
  const [progress, local, sync, songs] = await Promise.all([
    soft(io.progress, null),
    soft(io.pieces ?? loadPieces, [] as StoredPiece[]),
    soft(io.pieceSync ?? (() => loadPieceSyncState<PieceShadows>()), undefined),
    soft(io.songs ?? (() => deviceSongStore().list()), [] as SongMeta[]),
  ]);
  return { progress, pieces: joinSyncedPieces(local, sync, io.uid), songs };
}
