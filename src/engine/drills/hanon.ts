// Hanon, The Virtuoso Pianist, Part I in Drills (owner 2026-12-18; docs/SPEC-TECHNIQUE.md §4.10). Hanon is a Drills
// exercise, not a library piece: Nos. 1–20 are steps of the fingers family (fingers-2 / 6 in C and all keys, fingers-15
// to 18 in all 12 keys), and the 20 library entries (hanon-vp-01 … 20) are gone. Pure data + small helpers.
//
// The tempo is the shared one (2026-12-18): a Hanon step's target is its level's speed on the one
// notes-a-second ladder every technique step reads (tierBounds.ts PIANO_GRADE_NPS through gradeSpeeds.ts), in the step's
// own note value — no Hanon table beside it. Hanon's "M.M. ♩ = 60 to 108" (16ths) only frames it: ♩60 in 16ths is 4.0
// notes a second, the Level 5 speed (fingers-17, Nos. 11–15, targets exactly that); below Level 5 the steps target less.

/** One Drills step a library Hanon number moved to: the level, its spec's kind and option (played in C, the library
 *  score's key), and the factor from the piece's ♩ (16ths) to the step's ♩ (2 = the step plays the same notes in 8ths). */
export interface HanonStep {
  levelId: string;
  kind: 'hanon' | 'hanon-1';
  option?: number;
  bpmFactor: 1 | 2;
}

/** The retired library id of Hanon No. `no` (1–20). */
export const hanonLibId = (no: number): string => `hanon-vp-${String(no).padStart(2, '0')}`;
/** The Part I number of a retired library id, or null. */
export function hanonNoOf(libId: string): number | null {
  const m = /^hanon-vp-(\d{2})$/.exec(libId);
  const no = m ? Number(m[1]) : NaN;
  return no >= 1 && no <= 20 ? no : null;
}

/** The Drills level of Part I No. `no` (2–20): fingers-15 Nos. 2–5, 16 Nos. 6–10, 17 Nos. 11–15, 18 Nos. 16–20. */
const levelOfNo = (no: number): string => (no <= 5 ? 'fingers-15' : no <= 10 ? 'fingers-16' : no <= 15 ? 'fingers-17' : 'fingers-18');

/** The Drills steps a retired library Hanon id maps to (empty for any other id). No. 1: fingers-6 (16ths, as printed)
 *  and fingers-2 (the same notes in 8ths, at twice the ♩); Nos. 2–20: their fingers-15 … 18 step. */
export function hanonStepsOf(libId: string): HanonStep[] {
  const no = hanonNoOf(libId);
  if (no === null) return [];
  if (no === 1)
    return [
      { levelId: 'fingers-6', kind: 'hanon-1', bpmFactor: 1 },
      { levelId: 'fingers-2', kind: 'hanon-1', bpmFactor: 2 },
    ];
  return [{ levelId: levelOfNo(no), kind: 'hanon', option: no, bpmFactor: 1 }];
}
