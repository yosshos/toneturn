// The Sight-reading secondary pool (docs/SPEC-REPERTOIRE-READING.md §3.1 sources 2–3, §4.1; P5): first-contact takes
// that are not a reading level's item — a library excerpt read at sight (a reading family's item of kind `lib`,
// library/excerpts.ts) and a piece's first read after "Read it first" (plan.reads, read through the one take read model,
// takes/read.ts `pieceReadTakes`). They rank as one more exercise per tier (`<prefix>pool-<t>`, readingRank.ts). Pure.

import type { CourseId } from '../courses';
import { pieceReadTakes } from '../takes/read';
import { pieceSyncKey } from '../piece/pieceMerge';
import type { StoredPiece } from '../../storage/pieceStore';
import type { ReadingAttempt } from './readingRank';
import { localDayOf } from '../localDay';

/** The pool's exercise id (under the area's record prefix, one per tier: `read:pool-3`). */
export const POOL_ID = 'pool';
/** A library excerpt's item kind (library/excerpts.ts): `<reading family>:lib:0:<hands>:<libId>:<from>-<to>`. */
export const LIB_KIND = 'lib';

/** A pool attempt: a piece's first read or a library excerpt. */
export const isPoolAttempt = (a: Pick<ReadingAttempt, 'family' | 'itemId'>): boolean => a.family === 'piece' || a.itemId.split(':')[1] === LIB_KIND;

/** A library excerpt attempt's piece and bars (`…:lib:0:<hands>:<libId>:<from>-<to>`), else null. */
export function excerptBarsOf(itemId: string): { libId: string; from: number; to: number } | null {
  const p = itemId.split(':');
  if (p[1] !== LIB_KIND || p.length < 6) return null;
  const [from, to] = p[5].split('-').map(Number);
  return Number.isFinite(from) && Number.isFinite(to) ? { libId: p[4], from, to } : null;
}

/** The course's piece first reads as fresh attempts (one per passage, its credited R; keyless). §3.5: bars already read
 *  as a library excerpt (`before`: the item attempts) are not fresh again in the piece. */
export function pieceReadAttempts(course: CourseId, pieces: readonly Pick<StoredPiece, 'id' | 'libId' | 'instrument' | 'plan'>[], before: readonly Pick<ReadingAttempt, 'itemId' | 'at'>[] = []): ReadingAttempt[] {
  const seen = before.map((a) => ({ ...excerptBarsOf(a.itemId), at: a.at })).filter((x): x is { libId: string; from: number; to: number; at: string } => !!x.libId);
  const byKey = new Map(pieces.map((sp) => [pieceSyncKey(sp), sp.libId]));
  return pieceReadTakes(pieces)
    .filter((t) => t.course === course && t.R !== undefined)
    .filter((t) => {
      const lib = byKey.get(t.itemId);
      const [from, to] = (t.part ?? '').split('-').map(Number);
      return !lib || !seen.some((s) => s.libId === lib && s.at < t.at && s.from <= to && s.to >= from);
    })
    .map((t) => {
      const id = `piece:${t.itemId}:${t.part}`;
      return { itemId: id, pattern: id, family: 'piece', key: 0, at: t.at, day: localDayOf(t.at), clean: t.verdict === 'clean', bpm: 0, R: t.R };
    });
}
