// The course's lick instrument (load speed 2: out of the old lick screen; lickShared.tsx re-exports it, so Today's teacher card and
// the item routes read it without loading the lick trainer).
import type { LickInstrument } from '../engine/licks';
import type { Settings } from '../storage/progress';
import { BOUNDARY_DEFAULTS, courseLick, lickStored } from '../engine/registry/owner';

/** The course's instrument (keys → piano, guitar, bass, voice); Jazz and Ear use the player's own instrument. */
export function lickInstrumentOf(s: Pick<Settings, 'activeCourse' | 'instrument'>): LickInstrument {
  return courseLick(s.activeCourse) ?? lickStored(s.instrument) ?? BOUNDARY_DEFAULTS.instrumentDefault;
}
