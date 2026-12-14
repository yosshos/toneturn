// The one source of key-name spelling (a leaf module, no imports). Owner 2026-12-14: the six-flat key is G♭, never F♯, in
// every key label (a page title, a grid tile, a drill title, a map). Minor keys keep their usual names (C♯m, F♯m, G♯m, E♭m,
// B♭m). A chord symbol or a note name inside a piece is spelled by its own context, not here; enharmonic grading
// (sameSounds: B♯ = C, F♯ = G♭) is untouched.

/** Major key names by pitch class (tonic only): flats, so the six-flat key reads G♭. */
export const MAJOR_KEY_NAMES: readonly string[] = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
/** Minor key names by pitch class (tonic only, no "m"). */
export const MINOR_KEY_NAMES: readonly string[] = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
/**
 * Note names with no key context (a place on the keyboard, a note in a sentence): the black key at pitch class 6 is F♯, as
 * it always was. G♭ is the NAME OF A KEY (MAJOR_KEY_NAMES), never a note's default spelling. A note inside a piece or a
 * chart is spelled by its key's signature (sharp keys: F♯; the six-flat key itself: G♭), not by either table.
 */
export const NOTE_NAMES: readonly string[] = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const NOTE_NAMES_HE: readonly string[] = ['דו', 'רה♭', 'רה', 'מי♭', 'מי', 'פה', 'פה♯', 'סול', 'לה♭', 'לה', 'סי♭', 'סי'];
/** The same major keys in Hebrew solfège (for sentences that name a key in Hebrew letters-of-the-scale). */
export const MAJOR_KEY_NAMES_HE: readonly string[] = ['דו', 'רה♭', 'רה', 'מי♭', 'מי', 'פה', 'סול♭', 'סול', 'לה♭', 'לה', 'סי♭', 'סי'];

const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
/** A key's tonic name: "G♭" (major) or "F♯" (minor). */
export const keyTonicName = (pc: number, minor = false): string => (minor ? MINOR_KEY_NAMES : MAJOR_KEY_NAMES)[mod12(pc)];
/** A key's short label: "G♭" / "F♯m". */
export const keyShortName = (pc: number, minor = false): string => keyTonicName(pc, minor) + (minor ? 'm' : '');
