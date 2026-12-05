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
export const savePieces = (ps: StoredPiece[]) => kv.set('all', ps);

/** The learner's current library piece: the one practised most recently and not yet learned. */
export function currentLibraryPiece(ps: StoredPiece[]): StoredPiece | null {
  const open = ps.filter((sp) => sp.libId && !sp.plan.done);
  const last = (sp: StoredPiece) => sp.plan.log[sp.plan.log.length - 1]?.at ?? sp.addedAt;
  return open.sort((a, b) => last(b).localeCompare(last(a)))[0] ?? null;
}
