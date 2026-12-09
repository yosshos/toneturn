// The Sight-reading secondary pool (docs/SPEC-REPERTOIRE-READING.md §3.1 sources 2–3, §4.1; P5): first-contact takes
// that are not a reading level's item — a library excerpt read at sight (a reading family's item of kind `lib`,
// library/excerpts.ts) and a piece's first read after "Read it first" (plan.reads, read through the one take read model,
// takes/read.ts `pieceReadTakes`). They rank as one more exercise per tier (`<prefix>pool-<t>`, readingRank.ts). Pure.

import type { CourseId } from '../courses';
import { pieceReadTakes } from '../takes/read';
import type { StoredPiece } from '../../storage/pieceStore';
import type { ReadingAttempt } from './readingRank';
import { localDayOf } from '../localDay';

/** The pool's exercise id (under the area's record prefix, one per tier: `read:pool-3`). */
export const POOL_ID = 'pool';
/** A library excerpt's item kind (library/excerpts.ts): `<reading family>:lib:0:<hands>:<libId>:<from>-<to>`. */
export const LIB_KIND = 'lib';

/** A pool attempt: a piece's first read or a library excerpt. */
export const isPoolAttempt = (a: Pick<ReadingAttempt, 'family' | 'itemId'>): boolean => a.family === 'piece' || a.itemId.split(':')[1] === LIB_KIND;

/** The course's piece first reads as fresh attempts (one per passage, its credited R; keyless). */
export function pieceReadAttempts(course: CourseId, pieces: readonly Pick<StoredPiece, 'id' | 'libId' | 'instrument' | 'plan'>[]): ReadingAttempt[] {
  return pieceReadTakes(pieces)
    .filter((t) => t.course === course && t.R !== undefined)
    .map((t) => {
      const id = `piece:${t.itemId}:${t.part}`;
      return { itemId: id, pattern: id, family: 'piece', key: 0, at: t.at, day: localDayOf(t.at), clean: t.verdict === 'clean', bpm: 0, R: t.R };
    });
}
