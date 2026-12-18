// What a staff or memory take shows (docs/SPEC-EAR-AND-READING.md §2; SPEC-PRESENTATION-MODES §1.2). The take's MODE
// (staff, chord name, keyboard diagram, by ear, from memory) is chosen by the one picker (presentationMode.ts pickMode
// through drills/takeMode.ts); the weekly channel mix that used to draw ear / memory takes is gone (PM8). What stays
// here is the display gate inside the staff mode: full notation, or the rhythm only for an item closed in this key
// (owner 2026-12-14: never above the tempo it closed at), and `none` = the memory mode's view. Pure.

/** The notation a take shows: the staff in full, its rhythm only (a staff take of a known item), or nothing (memory). */
export type Fade = 'full' | 'rhythm' | 'none';
export type Strong = 'ear' | 'page';

/** The player's strong channel from the profile (ties and unknowns: the page, the app's default). */
export const strongOf = (p: { ear: number | null; reading: number | null }): Strong => ((p.ear ?? 0) > (p.reading ?? 0) + 0.05 ? 'ear' : 'page');
