// SPEC-DIAGNOSTIC-FEEDBACK §6.1 (Phase 1b): the diagnosis line in place of "Not yet", and "Show me" / "Listen first".
// Show me plays what was played, then the intended version with the score's playhead (A/B on MIDI); on the mic the
// intended version only. Never offered where hearing the model would spoil a measured channel (noHear, the level test,
// a cold read): the caller passes no `onShow` there. Every Show me sets the looked mark (the caller's `onLooked`).
import { useEffect, useRef, useState } from 'react';
import type { Line } from '../engine/diagnose/lines';
import type { Drill, PlayedNote } from '../engine/drills/types';
import { takeEvents } from './diagEndReview';
import { playDrill } from './HearDrill';
import { piano } from './services';
import { Icon } from './icons';
import { glueTempo } from '../engine/drills/isoLatin';

type Lang = 'en' | 'he';

/** "Show me": A (your take) then B (this task), or B alone on the mic. Resolves when done or aborted. */
export async function showMe(o: { played: readonly PlayedNote[] | null; drill: Drill; bpm: number; signal: AbortSignal; onBeat?: (b: number) => void; onPart?: (p: 'a' | 'b' | null) => void }): Promise<void> {
  try {
    await piano.unlock();
    if (o.played?.length) {
      o.onPart?.('a');
      const { events, length } = takeEvents(o.played);
      await piano.play(events, length, o.signal);
      if (o.signal.aborted) return;
      await new Promise((r) => window.setTimeout(r, 400));
    }
    if (o.signal.aborted) return;
    o.onPart?.('b');
    await playDrill(o.drill, o.bpm, o.signal, o.onBeat);
  } catch {
    /* aborted or no sound */
  } finally {
    o.onPart?.(null);
    o.onBeat?.(-1);
  }
}

/** The line (and its Show me) — one row; the label says which take is sounding. */
export function DiagLine({ line, lang, onShow, ab, listenFirst = false, bare = false }: { line: Line; lang: Lang; /** Only the button (the coach bar already shows the line). */ bare?: boolean; /** Absent: Show me is not offered. */ onShow?: (signal: AbortSignal, onPart: (p: 'a' | 'b' | null) => void) => Promise<void>; /** A/B (MIDI) or the intended version only (mic). */ ab?: boolean; /** R7: past the day's voids the button reads "Listen first". */ listenFirst?: boolean }) {
  const [part, setPart] = useState<'a' | 'b' | null>(null);
  const ac = useRef<AbortController | null>(null);
  useEffect(() => () => ac.current?.abort(), []);
  const label = listenFirst ? (lang === 'he' ? 'קודם להקשיב' : 'Listen first') : lang === 'he' ? 'הראו לי' : 'Show me';
  const playing = part === 'a' ? (lang === 'he' ? 'מה שניגנתם' : 'What you played') : part === 'b' ? (lang === 'he' ? 'התרגיל' : 'This one') : null;
  return (
    <p className={bare ? 'diag-line bare' : 'diag-line'} data-diag-line={bare ? 'bare' : '1'} role="status">
      {!bare && <span className="diag-text">{glueTempo(line[lang])}</span>}
      {onShow && (
        <button
          type="button"
          className="btn small ghost diag-show"
          data-diag-show={ab ? 'ab' : 'b'}
          onClick={() => {
            if (part) {
              ac.current?.abort();
              return;
            }
            const a = new AbortController();
            ac.current = a;
            void onShow(a.signal, setPart);
          }}
        >
          <Icon k={part ? 'stop' : 'play'} size={14} /> {playing ?? label}
        </button>
      )}
    </p>
  );
}
