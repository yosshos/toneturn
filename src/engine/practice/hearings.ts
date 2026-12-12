// The hearings allowance of a by-ear take (docs/AUDIT-BY-EAR.md §4.2, §4.5, §6.1 Q4; owner 2026-12-12). Pure.
//
//   • Extra hearings ("Hear again", "Slower") always stay available.
//   • A take that used more hearings than its stage allows is recorded as practice (never a measuring take). No new
//     pass threshold: the frozen pass rule is untouched, only what counts as a measuring take.
//   • The count is the take's own call plus every hearing before it (storage/freshCall.ts `consumeFreshCall`).
//   • The learner sees the allowance before and after pressing "Hear again" (`hearingLine`), in a caption under the
//     button, never inside it (text-fits-buttons).
// One stage per item for now (the a / b / c stage rows are the reading-ladder build, SPEC-SIGHT-READING-LADDER R1 / R8):
// the allowance is the level's maximum H.

import { contentTier } from '../contentTier';
import { familyById } from '../drills/plan';
import type { DrillSpec, FamilyId } from '../drills/types';

/** H per level (L0–L8), `melodic` and `harmonic` (AUDIT-BY-EAR §4.4: 3 at L0–L1, 2 above; L7–L8 count per chunk). */
export const HEARINGS_BY_LEVEL: readonly number[] = [3, 3, 2, 2, 2, 2, 2, 2, 2];
/** H per transposition level L1–L8 (AUDIT-BY-EAR §4.4 `transpose`: 3 at L1–L2, 2 above). Index = level − 1. */
export const TRANSPOSE_HEARINGS: readonly number[] = [3, 3, 2, 2, 2, 2, 2, 2];

const LEVEL_OF_KIND = new Map<string, string | null>();
/** The level id of a by-ear kind (the family's first level holding a spec of that kind). */
function levelOfKind(family: string, kind: string): string | null {
  const tag = `${family}|${kind}`;
  if (LEVEL_OF_KIND.has(tag)) return LEVEL_OF_KIND.get(tag)!;
  const lv = familyById(family as FamilyId)?.levels.find((l) => l.specs.some((s) => s.kind === kind));
  LEVEL_OF_KIND.set(tag, lv?.id ?? null);
  return lv?.id ?? null;
}

/** The by-ear families whose takes have a hearings allowance (a call heard, then answered). */
const EAR_FAMS = new Set(['k-ear', 'k-phrase']);

/** The hearings a measuring take of this item may use (the take's own call included); null = no allowance (not by ear). */
export function hearingAllowance(s: Pick<DrillSpec, 'family' | 'kind' | 'option' | 'ear'>): number | null {
  if (!EAR_FAMS.has(String(s.family)) || s.ear) return null;
  if (s.kind === 'transpose-k') return TRANSPOSE_HEARINGS[Math.max(1, Math.min(8, s.option || 1)) - 1];
  const id = levelOfKind(String(s.family), s.kind);
  const t = id ? contentTier(id) : null;
  return HEARINGS_BY_LEVEL[Math.max(0, Math.min(8, t ?? 0))];
}

/** Over the allowance: the take is practice, not measuring. */
export const overHearings = (hearings: number | undefined, allowance: number | null): boolean => allowance !== null && (hearings ?? 1) > allowance;

type T2 = { en: string; he: string };
/**
 * The caption under "Hear again" (AUDIT-BY-EAR §6.1 Q4, the two lines). `replays` = hearings already used before the take
 * (the take's own call is reserved, so extra hearings left = allowance − 1 − replays). Before the allowance is used: how
 * many are left (or that the next one makes the take practice); after: the calm line, once.
 */
export function hearingLine(allowance: number, replays: number): { line: T2; practice: boolean } {
  const left = allowance - 1 - replays;
  if (left < 0) return { line: { en: "This take counts as practice. That's fine.", he: 'הטייק הזה נספר כתרגול. זה בסדר.' }, practice: true };
  if (left === 0) return { line: { en: 'Another hearing makes this a practice take', he: 'השמעה נוספת תהפוך את הטייק לתרגול' }, practice: false };
  if (left === 1) return { line: { en: '1 hearing left for a scored take', he: 'נשארה השמעה אחת לטייק נמדד' }, practice: false };
  return { line: { en: `${left} hearings left for a scored take`, he: `נשארו ${left} השמעות לטייק נמדד` }, practice: false };
}
