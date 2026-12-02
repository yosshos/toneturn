// The classical GUITAR library (owner 2026-12-02): the same piece coach as the piano library (piece/instrument.ts is
// the only guitar-specific code), graded by microphone against the score — Beta until a corpus of real recordings
// validates it. The candidate pieces, their rights records and the one download list for the owner's approval are in
// docs/GUITAR-CATALOGUE-2026-12-02.md. Nothing is listed until approved files are imported: each record then follows
// the piano library's rights rule (engine/library/schema.ts) with `instrument: 'guitar'` and, for a file written an
// octave above the sound, `soundingShift: -12`.

import type { LibraryMeta } from '../engine/library/schema';

export const GUITAR_META: LibraryMeta[] = [];
