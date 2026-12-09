// The verified-label table (docs/SPEC-REPERTOIRE-READING.md §2.3 calibration set, §2.10, owner Q6). A library record's
// `level` is a hint until a row here checks it against a Henle level or a board syllabus listing (ABRSM / Trinity / RCM,
// with the listing year), or the owner gives it with a reason. Only rows here enter the piece-model fit
// (tests/pieceDifficulty.test.ts); hint records are its hold-out. A verified label counts fully; a hint is discounted by
// δ = 0.5 (piece/repState.ts DELTA).
//
// State on 2026-12-09: EMPTY. Every library `levelBasis` reads "from memory, unverified" or "common teaching order
// (hint)", and the repo holds no Henle or board listing; the research pass (Q6, the ~90 essentials first) fills this.
// Henle levels convert to app levels through `HENLE_TO_LEVEL`, built from the pieces in both sets once they exist (the
// secondary source's "Henle 1–6 ≈ UK grades 1–8" is not assumed).

import type { LevelSource } from '../../engine/library/schema';

export interface VerifiedLabel extends LevelSource {
  /** The app level 0–8 the source gives (a Henle level converted through HENLE_TO_LEVEL). */
  level: number;
  /** Henle only: the publisher's own level 1–9. */
  henle?: number;
}

/** Library id → its checked label. */
export const VERIFIED_LABELS: Readonly<Record<string, VerifiedLabel>> = {};

/** Henle level → app level, audited on the pieces in both sets (empty until labels exist: no conversion is assumed). */
export const HENLE_TO_LEVEL: Readonly<Record<number, number>> = {};

/** A library item's label: the checked one when it exists, else the record's hint level. */
export function labelOf(item: { id: string; level: number; levelSource?: LevelSource }): { level: number; verified: boolean; source: LevelSource['kind'] } {
  const v = VERIFIED_LABELS[item.id];
  if (v) return { level: v.level, verified: v.kind !== 'hint', source: v.kind };
  if (item.levelSource && item.levelSource.kind !== 'hint') return { level: item.level, verified: true, source: item.levelSource.kind };
  return { level: item.level, verified: false, source: 'hint' };
}
