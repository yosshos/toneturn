// The figures that load a hand most (docs/SPEC-HAND-LOAD.md §5.2; owner 2026-12-24), by exercise kind. Two lists, one place:
//  - STEP: octaves, tremolo and held fingers climb by smaller tempo steps from the start (the owner's decision of 2026-12-24: only
//    these three). tempo/step.ts reads it.
//  - LOAD: those and double notes, repeated chords and 10ths weigh more in the silent load measure (handLoad.ts). Pure.

/** Octaves (solid, broken, rotating), tremolo, fingers held while others move. */
const STEP: ReadonlySet<string> = new Set(['advanced:octaves', 'k-keyx:kx-boct', 'fingers:rotation', 'fingers:tremolo', 'fingers:held', 'k-indep:ind-hold', 'k-indep:ind-voices', 'k-indep:ind-all']);
const LOAD: ReadonlySet<string> = new Set([...STEP, 'advanced:double-notes', 'fingers:rep-chords', 'k-sharm:hl-10', 'k-lh:lh-walk10', 'k-gig:gg-b10']);

/** The exercise kind of an item id (`family:kind:key:hands…`). */
const kindOfId = (id: string): string => id.split(':').slice(0, 2).join(':');
export const smallStepId = (id: string | undefined): boolean => !!id && STEP.has(kindOfId(id));
export const loadRiskId = (id: string | undefined): boolean => !!id && LOAD.has(kindOfId(id));
export const SMALL_STEP_KINDS: readonly string[] = [...STEP];
