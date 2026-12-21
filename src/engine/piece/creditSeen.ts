// Owner 2026-12-21: the take that credits a piece already told the learner what it counts at and why (ui/PieceCredit); the
// end-of-session level-up then names the piece and the level without the same reason again. This visit's record, by the stored
// piece id and the time of the credit (the pass record's `at`). Memory only: a reload tells again, which is harmless.

const told = new Set<string>();
const key = (pieceId: string, at: string) => `${pieceId}|${at}`;

export const markCreditTold = (pieceId: string, at: string | null): void => {
  if (at) told.add(key(pieceId, at));
};
export const creditTold = (pieceId: string, at: string): boolean => told.has(key(pieceId, at));
/** Tests only. */
export const clearCreditTold = (): void => told.clear();
