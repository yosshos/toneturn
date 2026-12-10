// The learner's pieces on this device (SPEC-PIECE): the IndexedDB store and the small reads Today needs (the review
// count and the current library piece). Kept apart from ui/Pieces.tsx (startup 2026-12-06) so the first screen reads
// them without fetching the piece coach, its score view and the classical library; Pieces.tsx re-exports these.
import type { Piece } from '../engine/piece/score';
import { reviewDue, type PlanState } from '../engine/piece/coach';
import type { FlowState } from '../engine/piece/stages';
import type { PieceInstrumentId } from '../engine/piece/instrument';
import type { DayCredit, PieceSession, SessionStat } from '../engine/piece/summary';
import { indexedKV, memoryKV, type KV } from './kv';

export interface StoredPiece {
  id: string;
  piece: Piece;
  plan: PlanState;
  addedAt: string;
  /** Practice minutes per local day. */
  minutes: Record<string, number>;
  /** The staged flow (piece/stages.ts); absent on a piece added before it (built from the plan on open). */
  flow?: FlowState;
  /** A classical-library item (content/classicalLibrary.ts): its id. */
  libId?: string;
  /** The instrument whose adapter grades and draws it (piece/instrument.ts); absent = piano. */
  instrument?: PieceInstrumentId;
  /** SPEC-SESSION-SUMMARY §6: the open session, saved after every take (a reload within 30 minutes carries on). */
  session?: PieceSession;
  /** Finished sessions (the last 30), for the learner's own pace on this piece. */
  sessions?: SessionStat[];
  /** §9: active ms and clean takes per local day (fixed at take time), for the day streak on this piece. */
  days?: Record<string, DayCredit>;
  /** The longest day run written as the P06 badge fact. */
  bestRun?: number;
  /** The week (Monday) the coach last said "Tomorrow, even 10 minutes" on this piece. */
  nudgedOn?: string;
  /** Owner 2026-12-07: ids of sessions already closed (Back, or summed up on opening) on any device — a synced copy never
   *  reopens one. The last 40. */
  closed?: string[];
  /** Owner 2026-12-07: a section of a teacher's score, assigned (ui/teacherPieces.ts): the assignment, the score and the
   *  section's written bar indices in it. */
  assigned?: { id: string; scoreId: string; from: number; to: number; className?: string };
}

const kv: KV = (() => {
  try {
    return typeof indexedDB !== 'undefined' ? indexedKV('toneturn-pieces', 'pieces') : memoryKV();
  } catch {
    return memoryKV();
  }
})();
export const loadPieces = async () => (await kv.get<StoredPiece[]>('all')) ?? [];
/** Learned pieces whose spaced review run is due on `day` (SPEC-PIECE §2.10; the workout adds a piece-review block). */
export const piecesDue = (ps: StoredPiece[], day: string) => ps.filter((sp) => reviewDue(sp.plan, day));
export const savePieces = async (ps: StoredPiece[]) => {
  // a piece is never removed by a save: a screen holding the list it loaded never drops a piece the sync brought in
  // meanwhile (owner 2026-12-07). Only deletePieces removes one, and its tombstone keeps a stale screen's copy out.
  const have = (await kv.get<StoredPiece[]>('all')) ?? [];
  const tombs = await loadPieceTombs();
  const ids = new Set(ps.map((x) => x.id));
  const kept = have.filter((x) => !ids.has(x.id));
  await kv.set('all', withoutDead([...ps, ...kept], tombs));
  savedListeners.forEach((l) => l());
};

/** SPEC-MYSONG-IMPORT P1: a deleted piece. `addedAt` names the one copy that was deleted (a library piece opened again
 *  later is a new copy with a new addedAt, under the same id); `key` is its sync key; `sent` once the server has the
 *  tombstone too. The last TOMBS_KEPT are kept. */
export interface PieceTomb {
  id: string;
  key: string;
  addedAt: string;
  at: string;
  sent?: boolean;
}
export const TOMBS_KEPT = 300;
export const loadPieceTombs = async () => (await kv.get<PieceTomb[]>('deleted')) ?? [];
/** The pieces left once the deleted copies are taken out. Pure. */
export function withoutDead(ps: StoredPiece[], tombs: readonly PieceTomb[]): StoredPiece[] {
  if (!tombs.length) return ps;
  const dead = new Set(tombs.map((t) => `${t.id}\n${t.addedAt}`));
  return ps.filter((x) => !dead.has(`${x.id}\n${x.addedAt}`));
}
/** Delete pieces on this device (the score, the plan, the sessions): a tombstone each, sent to the server by the sync
 *  (`sent` = the server already has it: a delete the pull brought in). Repertoire passes already recorded stay
 *  (SPEC-REPERTOIRE-READING D7). */
export async function deletePieces(gone: readonly Omit<PieceTomb, 'at'>[], at = new Date().toISOString()): Promise<void> {
  if (!gone.length) return;
  const tombs = [...(await loadPieceTombs()), ...gone.map((g) => ({ ...g, at }))].slice(-TOMBS_KEPT);
  await kv.set('deleted', tombs);
  const have = (await kv.get<StoredPiece[]>('all')) ?? [];
  await kv.set('all', withoutDead(have, tombs));
  savedListeners.forEach((l) => l());
}
/** The sync: these tombstones reached the server. */
export async function markPieceTombsSent(keys: readonly string[]): Promise<void> {
  if (!keys.length) return;
  const ks = new Set(keys);
  await kv.set('deleted', (await loadPieceTombs()).map((t) => (ks.has(t.key) ? { ...t, sent: true } : t)));
}
/** Owner 2026-12-07: the pieces sync across devices (cloud/pieceSync.ts): it hears every save. */
const savedListeners = new Set<() => void>();
export function onPiecesSaved(cb: () => void): () => void {
  savedListeners.add(cb);
  return () => void savedListeners.delete(cb);
}
/** The sync's bookkeeping beside the pieces (the server copy last seen per piece, its version, the score sent). */
export const loadPieceSyncState = async <T,>() => kv.get<T>('sync');
export const savePieceSyncState = <T,>(v: T) => kv.set('sync', v);

/** The learner's current library piece: the one practised most recently and not yet learned. */
export function currentLibraryPiece(ps: StoredPiece[]): StoredPiece | null {
  const open = ps.filter((sp) => sp.libId && !sp.plan.done);
  const last = (sp: StoredPiece) => sp.plan.log[sp.plan.log.length - 1]?.at ?? sp.addedAt;
  return open.sort((a, b) => last(b).localeCompare(last(a)))[0] ?? null;
}
