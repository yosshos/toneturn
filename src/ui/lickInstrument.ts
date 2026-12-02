// The course's lick instrument (load speed 2: out of LickTrainer.tsx, which re-exports it, so Today's teacher card and
// the item routes read it without loading the lick trainer).
import type { LickInstrument } from '../engine/licks';
import type { Settings } from '../storage/progress';

/** The course's instrument (keys → piano, guitar, bass, voice); Jazz and Ear use the player's own instrument. */
export function lickInstrumentOf(s: Pick<Settings, 'activeCourse' | 'instrument'>): LickInstrument {
  const c = s.activeCourse;
  if (c === 'keys') return 'piano';
  if (c === 'guitar' || c === 'bass' || c === 'voice') return c;
  return s.instrument === 'guitar' ? 'guitar' : s.instrument === 'bass' ? 'bass' : s.instrument === 'voice' ? 'voice' : 'piano';
}
