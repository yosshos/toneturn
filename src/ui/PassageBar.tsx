// The passage as a bar split into its measures — for a take with the score hidden (from memory). Owner 2026-12-03:
// "4 boxes the cursor passes over, but 8 bars to play — confusing; maybe a progress bar divided into measures". The
// boxes were the pulse (one per beat, restarting each bar); this shows the whole passage and where the take is in it.

import { useEffect, useRef } from 'react';
import { countNoun } from '../engine/plural';

export function PassageBar({ bars, source, lang }: {
  /** The passage's bars, in order: label (the bar's number) and length in quarter beats. */
  bars: readonly { label: string; beats: number }[];
  /** The take's beat from the passage's start, read every frame (null = not running). */
  source: () => number | null;
  lang: 'he' | 'en';
}) {
  const fill = useRef<HTMLDivElement>(null);
  const segs = useRef<HTMLDivElement>(null);
  const total = bars.reduce((a, b) => a + b.beats, 0) || 1;
  useEffect(() => {
    let raf = 0;
    let lastBar = -2;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const b = source();
      const f = fill.current;
      if (!f) return;
      f.style.width = b === null ? '0%' : `${Math.max(0, Math.min(1, b / total)) * 100}%`;
      // the bar being played, and the bars behind it
      let at = -1;
      if (b !== null) {
        let acc = 0;
        at = bars.length - 1;
        for (let i = 0; i < bars.length; i++) {
          if (b < acc + bars[i].beats) {
            at = i;
            break;
          }
          acc += bars[i].beats;
        }
      }
      if (at === lastBar) return;
      lastBar = at;
      segs.current?.querySelectorAll<HTMLElement>('[data-seg]').forEach((el, i) => {
        el.classList.toggle('done', at >= 0 && i < at);
        el.classList.toggle('now', i === at);
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [source, total, bars]);
  return (
    <div className="passage-bar" data-passage-bar={bars.length} role="img" aria-label={lang === 'he' ? `${countNoun(bars.length, 'תיבות', 'he')}` : `${countNoun(bars.length, 'bars', 'en')}`}>
      <div className="pb-track" dir="ltr">
        <div className="pb-fill" ref={fill} />
        <div className="pb-segs" ref={segs}>
          {bars.map((b, i) => (
            <div key={i} className="pb-seg" style={{ flexGrow: b.beats }} data-seg={i}>
              <span>{b.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
