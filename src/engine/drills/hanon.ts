// Hanon, The Virtuoso Pianist, Part I in Drills (owner 2026-12-18; docs/SPEC-TECHNIQUE.md §4.10). Hanon is a Drills
// exercise, not a library piece: Nos. 1–20 are steps of the fingers family (fingers-2 / 6 in C and all keys, fingers-15
// to 18 in all 12 keys), and the 20 library entries (hanon-vp-01 … 20) are gone. Pure data + small helpers.
//
// The tempo is Hanon's own: "M.M. ♩ = 60 to 108" in 16ths over each exercise. One ladder by tier (content tier = Level):
// ♩60 at the first tier where Hanon is played as printed (16ths, Level 2), +8 a tier, ♩108 only at the top tier (8).
// A Hanon step's target is the ladder at its own tier, and its speed-credit rungs (topLadder.ts PIANO_SPEED_CREDIT)
// carry the same ladder above it — so ♩108 is asked only at Level 8.

/** Hanon's ladder, ♩ in 16ths by tier (2 … 8). */
export const HANON_TIER_BPM: Readonly<Record<number, number>> = { 2: 60, 3: 68, 4: 76, 5: 84, 6: 92, 7: 100, 8: 108 };
/** The first tier of the ladder (Hanon as printed, 16ths) and the top tier. */
export const HANON_FIRST_TIER = 2;
export const HANON_TOP_TIER = 8;
/** The ladder's ♩ at a tier (below the first tier: the first tier's ♩60; above 8: ♩108). */
export const hanonTierBpm = (tier: number): number => HANON_TIER_BPM[Math.min(HANON_TOP_TIER, Math.max(HANON_FIRST_TIER, Math.round(tier)))];

/** A Hanon spec as printed: the Part I kinds in 16ths (fingers-2's 8th-note preparation is not on the ladder). */
export const isHanonSpec = (sp: { kind?: unknown; perBeat?: number }): boolean => String(sp.kind ?? '').startsWith('hanon') && sp.perBeat === 4;
/** A fingers level whose every spec is Hanon as printed (fingers-6, 15–18). */
export const isHanonLevel = (fam: string, l: { specs: readonly { kind?: unknown; perBeat?: number }[] }): boolean => fam === 'fingers' && l.specs.length > 0 && l.specs.every(isHanonSpec);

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
