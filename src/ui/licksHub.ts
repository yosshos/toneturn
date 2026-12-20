// The Encore tile's two sections and where the old Licks addresses land (owner 2026-12-19: licks are not a module — they
// are Drills › Improvisation › Vocabulary content, so the Licks route is gone). Encore (IA 2026-12-07: what the Licks tile
// became) keeps its two homes: My phrases' capture (#/encore) and the challenges gallery (#/challenges); Encore's deeper
// screens keep their addresses (#/encore/plan/…, #/challenges/p/…). The ear steps (the graded transcription coach) live
// at #/ear-steps (practiceRoutes.ts).

export type EncoreSection = 'mine' | 'challenges';
export const ENCORE_SECTIONS: EncoreSection[] = ['mine', 'challenges'];

/** The address of an Encore section (without the leading '#'). */
export const encoreHash = (s: EncoreSection): string => (s === 'mine' ? '/encore' : '/challenges');

const pathOf = (hash: string) => hash.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');

/** The Encore section a hash opens (#/challenges → the challenges, everything else → My phrases' home). */
export const encoreSectionOf = (hash: string): EncoreSection => (pathOf(hash) === 'challenges' ? 'challenges' : 'mine');

/**
 * An old Licks address → its new place, or null when the hash is not one: the library (#/licks) → Drills, opened on
 * Improvisation › Vocabulary (`vocab`); My phrases (#/licks/mine) → Encore; the challenges → #/challenges; the ear steps
 * (#/licks/transcribe) → #/ear-steps. Rewritten in place, so Back never lands on the old address.
 */
export function legacyLicksHash(hash: string): { hash: string; vocab?: true } | null {
  const p = pathOf(hash);
  if (p === 'licks' || p.startsWith('licks/library')) return { hash: '/drills', vocab: true };
  if (p === 'licks/mine') return { hash: '/encore' };
  if (p === 'licks/challenges') return { hash: '/challenges' };
  if (p === 'licks/transcribe') return { hash: '/ear-steps' };
  if (p.startsWith('licks/')) return { hash: '/drills', vocab: true };
  return null;
}

/** An old #/licks address opened Vocabulary: the next Drills screen opens on it (read once). */
let pendingVocab = false;
export const notePendingVocab = (): void => void (pendingVocab = true);
export function takePendingVocab(): boolean {
  const v = pendingVocab;
  pendingVocab = false;
  return v;
}
