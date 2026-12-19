// Notes shown the way the player chose (Settings → Show notes as): keyboard, staff, guitar tab or any mix.

import type { NoteView } from '../engine/aids';
import type { PitchClass } from '../engine/pitch';
import type { Settings } from '../storage/progress';
import { KeysPad } from './Instrument';
import { GuitarView } from './NoteViews';
import { LineScore } from './ScoreView';
import { noteViewsOf } from './noteViewPref';

export function NotesView({ midis, keyPc, settings, chord = false, durs, clef, now, tabShift = 0 }: { midis: number[]; keyPc: PitchClass | null; settings: Settings; chord?: boolean; durs?: number[]; clef?: 'treble' | 'bass' | 'alto' | 'tenor'; /** The due note of a running take (−1 none): lit on the staff. */ now?: number; /** Semitones added to the notes on the neck only (written guitar pitch sounds an octave lower). */ tabShift?: number }) {
  const views: NoteView[] = noteViewsOf(settings);
  if (!midis.length) return <div className="notes-view empty" aria-hidden="true" />;
  const lo = Math.min(...midis);
  const hi = Math.max(...midis);
  // A keyboard window around the notes (C to C), at least two octaves.
  const low = Math.max(36, 12 * Math.floor((lo - 2) / 12));
  const high = Math.max(low + 24, 12 * Math.ceil((hi + 2) / 12));
  return (
    <div className="notes-view">
      {views.includes('keyboard') && <KeysPad look="strip" lo={low} hi={high} aid={{ notes: midis }} />}
      {views.includes('staff') && <LineScore line={{ notes: midis, chord, keyPc, durs, clef }} now={now} />}
      {views.includes('tab') && <GuitarView notes={tabShift ? midis.map((m) => m + tabShift) : midis} chord={chord} leftHanded={settings.leftHanded} />}
    </div>
  );
}
