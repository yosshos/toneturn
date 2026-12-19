// A rhythm lesson's one-line rhythm, drawn by the one staff renderer (ScoreView through LineScore, owner rule: one shared
// engine per concern) on its percussion staff — real triplets and cross-rhythm brackets from the shared layout, the
// playhead by the notes' real onsets. Spec G.9: readable at phone width, high contrast, a text alternative.

import { useEffect, useMemo, useState } from 'react';
import { CELLS, type Rhythm } from '../engine/rhythm';
import { rhythmLine, rhythmNoteStarts } from '../engine/notation/rhythmLine';
import { LineScore } from './ScoreView';
import { glidePos } from './NoteViews';

/** The due note of a running read (index into rhythmNoteStarts, −1 before / none), from the response start. */
export function useRhythmNow(rhythm: Rhythm, bpm: number, startPerf: number | null | undefined, live: boolean): number {
  const [now, setNow] = useState(-1);
  useEffect(() => {
    if (!live || !startPerf) {
      setNow(-1);
      return;
    }
    // Swung eighths sound on the triplet's last third (they are written straight): the line follows the sound.
    const starts = rhythmNoteStarts(rhythm).map((x) => (rhythm.swing && Math.abs((x % 1) - 0.5) < 1e-6 ? x + 1 / 6 : x));
    const total = rhythm.cells.reduce((a, c) => a + CELLS[c].beats, 0);
    const id = window.setInterval(() => {
      const b = ((performance.now() - startPerf) / 1000) * (bpm / 60);
      // Fractional: the playhead glides through each note in its own time (glidePos).
      setNow(b < total + 0.25 ? glidePos(starts, total, b) : -1);
    }, 30);
    return () => window.clearInterval(id);
  }, [rhythm, bpm, startPerf, live]);
  return now;
}

/** Drawing units a note (fewer: bigger heads on the same width): a cell alone, a compact line, a full line. */
const SPACING = { bare: 30, compact: 34, full: 40 } as const;

/**
 * The rhythm on a percussion staff: `compact` drops the clef (a lane row, an answer card), `bare` draws a cell alone (no
 * clef, time signature or bar lines: a cell button). `now` = the due note of a running read (fractional; −1 none).
 */
export function RhythmScore({ rhythm, label, compact = false, bare = false, now = -1 }: { rhythm: Rhythm; label: string; compact?: boolean; bare?: boolean; /** The due note of a running read (−1 none): the playhead. */ now?: number }) {
  const key = `${rhythm.meter ?? ''}|${rhythm.swing ? 'sw' : ''}|${rhythm.cells.join('.')}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key is the rhythm's content
  const line = useMemo(() => rhythmLine(rhythm, label), [key, label]);
  const look = bare ? 'bare' : compact ? 'compact' : 'full';
  return (
    <div className={`rhythm-staff${compact ? ' compact' : ''}${bare ? ' bare' : ''}`} role="img" aria-label={label} data-rhythm-staff={look}>
      {rhythm.swing && !bare && <span className="swing-mark">Swing ♫ = ♩♪³</span>}
      <LineScore line={line} perc={look} timeSig={!bare} now={now} spacing={SPACING[look]} />
    </div>
  );
}

/** A rhythm staff whose due note lights as a take runs (one per drum lane: each lane has its own rhythm). */
export function LiveRhythmScore({ bpm, startPerf, live, ...rest }: Omit<Parameters<typeof RhythmScore>[0], 'now'> & { bpm: number; startPerf: number | null | undefined; live: boolean }) {
  const now = useRhythmNow(rest.rhythm, bpm, startPerf, live);
  return <RhythmScore {...rest} now={now} />;
}
