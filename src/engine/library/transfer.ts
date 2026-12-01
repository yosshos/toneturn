// Études as transfer (RESEARCH-CLASSICAL-PIECES §6, owner 2026-12-01): a real étude is an item of the technique family
// it trains (schema.ts TAG_FAMILY). A clean full run of the étude at its target tempo is evidence that the family's
// skill carries over to music the learner did not drill in twelve keys — a transfer form of that family. It is shown with
// the family in Drills → Technique and handed to the progress model as a record; by itself it never adds rank (rank is
// the tier's own exercises, SPEC-SKILL-MAP D3). Pure.

import type { FamilyId } from '../drills/types';
import type { LibraryItem } from './schema';

export interface EtudeTransfer {
  family: FamilyId;
  etude: string;
  /** Days with a clean full run at the target tempo (the coach's full runs). */
  days: string[];
  /** The étude is learned (two clean full runs on different days). */
  learned: boolean;
}

export interface StoredLike {
  libId?: string;
  plan: { fullRuns: string[]; done: boolean };
}

/** The transfer records of the learner's études, by family. */
export function etudeTransfers(stored: StoredLike[], library: LibraryItem[]): EtudeTransfer[] {
  const out: EtudeTransfer[] = [];
  for (const sp of stored) {
    const it = sp.libId ? library.find((x) => x.id === sp.libId) : undefined;
    if (!it || it.type !== 'etude' || !it.etudeFamily || !sp.plan.fullRuns.length) continue;
    out.push({ family: it.etudeFamily, etude: it.id, days: [...sp.plan.fullRuns].sort(), learned: sp.plan.done });
  }
  return out;
}

/** One family's transfer: the études with a clean run at tempo (a family counts as transferred with one). */
export const transferOf = (xs: EtudeTransfer[], family: string): EtudeTransfer[] => xs.filter((x) => x.family === family);
