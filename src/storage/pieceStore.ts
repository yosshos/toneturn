// The learner's pieces on this device (SPEC-PIECE): the IndexedDB store and the small reads Today needs (the review
// count and the current library piece). Kept apart from ui/Pieces.tsx (startup 2026-12-06) so the first screen reads
// them without fetching the piece coach, its score view and the classical library; Pieces.tsx re-exports these.
import type { Piece } from '../engine/piece/score';
import { reviewDue, type PlanState } from '../engine/piece/coach';
import { learnedNow } from '../engine/piece/continue';
import { onLibraryTarget } from '../engine/piece/libraryTarget';
import type { FlowState } from '../engine/piece/stages';
import type { PieceInstrumentId } from '../engine/piece/instrument';
import type { DayCredit, PieceSession, SessionStat } from '../engine/piece/summary';
import { indexedKV, memoryKV, type KV } from './kv';
import { scoreRecords } from './myScores';
import { forgetPieceTitle } from './pieceTitles';
import { forgetSubject } from './sessionSubjects';
import { hanonNoOf } from '../engine/drills/hanon';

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
  /** SPEC-MYSONG-IMPORT §4.1: the learner's own import (a score from their device). Its `piece` is kept in its own
   *  record (storage/myScores.ts), never inside the list. Set on save for every piece with no `libId` and no `assigned`. */
  origin?: 'import';
  /** Owner 2026-12-20: taken off "In progress" (My pieces' ×) at this time (ISO); progress kept, back once practised. */
  hiddenAt?: string;
}

/** A piece as the list keeps it: an import without its score (hydrated on load). */
type StoredRow = Omit<StoredPiece, 'piece'> & { piece?: Piece };
/** The learner's own import (not a library piece, not a teacher's assigned section). */
export const isImport = (sp: Pick<StoredPiece, 'libId' | 'assigned' | 'origin'>): boolean => sp.origin === 'import' || (!sp.libId && !sp.assigned);
/** The scores read or written this session, by piece id: a save writes a score again only when it changed. */
const scoreCache = new Map<string, Piece>();
/** Tests: forget the cache (a fresh app start). */
export const _resetScoreCache = (): void => scoreCache.clear();
/** Tests: the list as stored (imports without their scores). */
export const _storedRows = async (): Promise<StoredRow[]> => (await kv.get<StoredRow[]>('all')) ?? [];
/** Tests: the list as an older build stored it. */
export const _setStoredRows = (rows: unknown[]): Promise<void> => kv.set('all', rows);

/** The list row of a piece: an import's score goes to its own record first (written before the list drops it, so a
 *  crash in between leaves the score in both places, never in none). */
async function toRow(sp: StoredPiece | StoredRow): Promise<StoredRow> {
  if (!isImport(sp)) return sp;
  const { piece, ...rest } = sp;
  if (piece && scoreCache.get(sp.id) !== piece) {
    await scoreRecords().putScore(sp.id, piece);
    scoreCache.set(sp.id, piece);
  }
  return { ...rest, origin: 'import' };
}
/** A row with its score (from the cache or the score record); null when the score is not on this device. */
async function hydrate(r: StoredRow): Promise<StoredPiece | null> {
  if (r.piece) return r as StoredPiece;
  const piece = scoreCache.get(r.id) ?? (await scoreRecords().getScore(r.id));
  if (!piece) return null;
  scoreCache.set(r.id, piece);
  return { ...r, piece };
}

const kv: KV = (() => {
  try {
    return typeof indexedDB !== 'undefined' ? indexedKV('toneturn-pieces', 'pieces') : memoryKV();
  } catch {
    return memoryKV();
  }
})();
/** A stored row of a library piece that left the library (owner 2026-12-18: Hanon Part I moved to Drills, storage/
 *  hanonMove.ts): kept on the device and the server as it is, never shown, never written again. */
const retired = (r: Pick<StoredRow, 'libId'>): boolean => !!r.libId && hanonNoOf(r.libId) !== null;
/** The retired rows as stored (their takes are credited to Drills: storage/hanonMove.ts). */
export const retiredPieceRows = async (): Promise<StoredRow[]> => ((await kv.get<StoredRow[]>('all')) ?? []).filter(retired);
/** The pieces, imports with their scores. An own upload saved before P2 (its score inside the list) moves its score to
 *  its own record here, once; a row whose score is not on this device is left in the list (never dropped) but not shown.
 *  A retired library piece (Hanon) stays in the list, not shown. */
export async function loadPieces(): Promise<StoredPiece[]> {
  // a save still on its way is part of the list (owner 2026-12-23: an étude learned at its target; the level write at the end
  // screen read the list from before that take, so its level waited for the next session)
  await saving;
  const rows = (await kv.get<StoredRow[]>('all')) ?? [];
  let moved = false;
  const out: StoredPiece[] = [];
  for (const r of rows) {
    if (retired(r)) continue;
    if (isImport(r) && (r.piece || r.origin !== 'import')) moved = true;
    const sp = await hydrate(r);
    if (sp) out.push(isImport(sp) ? { ...sp, origin: 'import' } : sp);
  }
  if (moved) await kv.set('all', await Promise.all(rows.map(toRow)));
  // owner 2026-12-22: a library piece's plan on the library's current target (libraryTarget.ts onLibraryTarget; the record
  // is read only when a library piece is stored), then owner 2026-12-15: a plan whose log already holds the one clean whole
  // run is stored learned now (continue.ts learnedNow). Both are stored, so the sync sends them on.
  const lib = out.some((sp) => sp.libId && !sp.assigned) ? await import('../content/classicalLibrary') : null;
  const onRead = (sp: StoredPiece): StoredPiece => {
    let plan = sp.plan;
    try {
      if (lib && sp.libId) plan = onLibraryTarget(sp, lib.libraryItem(sp.libId));
    } catch {
      // never lose the list over one row: the stored plan as it is
    }
    return { ...sp, plan: learnedNow({ ...sp, plan }) };
  };
  const promoted = out.map(onRead).filter((sp, i) => sp.plan !== out[i].plan);
  if (promoted.length) {
    await savePieces(promoted);
    for (const sp of promoted) out[out.findIndex((x) => x.id === sp.id)] = sp;
  }
  return out;
}
/** Owner 2026-12-20: take a piece off My pieces' "In progress" (its ×). Nothing of its progress changes; the piece is back
 *  there once it is practised after `at` (engine/piece/continue.ts hiddenNow). */
export async function hideFromInProgress(id: string, at = new Date().toISOString()): Promise<void> {
  const sp = (await loadPieces()).find((x) => x.id === id);
  if (sp) await savePieces([{ ...sp, hiddenAt: at }]);
}
/** Learned pieces whose spaced review run is due on `day` (SPEC-PIECE §2.10; the workout adds a piece-review block). */
export const piecesDue = (ps: StoredPiece[], day: string) => ps.filter((sp) => reviewDue(sp.plan, day));
let saving: Promise<void> = Promise.resolve();
/** One save after another, in order; a load waits for them. */
export const savePieces = (ps: StoredPiece[]): Promise<void> => {
  const run = saving.then(() => saveNow(ps));
  saving = run.catch(() => undefined);
  return run;
};
const saveNow = async (ps: StoredPiece[]): Promise<void> => {
  // a piece is never removed by a save: a screen holding the list it loaded never drops a piece the sync brought in
  // meanwhile (owner 2026-12-07). Only deletePieces removes one, and its tombstone keeps a stale screen's copy out.
  const rows = await Promise.all(ps.map(toRow));
  const have = (await kv.get<StoredRow[]>('all')) ?? [];
  const tombs = await loadPieceTombs();
  const ids = new Set(ps.map((x) => x.id));
  const kept = have.filter((x) => !ids.has(x.id));
  await kv.set('all', withoutDead([...rows, ...kept], tombs));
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
export function withoutDead<P extends Pick<StoredPiece, 'id' | 'addedAt'>>(ps: P[], tombs: readonly PieceTomb[]): P[] {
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
  const have = (await kv.get<StoredRow[]>('all')) ?? [];
  const left = withoutDead(have, tombs);
  const dead = have.filter((x) => !left.includes(x));
  await kv.set('all', left);
  // P2: the deleted copies' scores and originals, and their local title entries (the badge title, the session names)
  const titles = await Promise.all(dead.map(async (r) => (await hydrate(r))?.piece.title));
  const ids = dead.filter((r) => !left.some((x) => x.id === r.id)).map((r) => r.id);
  for (const id of ids) scoreCache.delete(id);
  await scoreRecords().remove(ids).catch(() => undefined);
  const still = new Set(left.map((r) => r.piece?.title ?? scoreCache.get(r.id)?.title).filter(Boolean));
  for (const r of dead) if (!left.some((x) => x.id === r.id)) forgetPieceTitle(r.libId ?? r.id);
  for (const t of titles) if (t && !still.has(t)) forgetSubject(t);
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
