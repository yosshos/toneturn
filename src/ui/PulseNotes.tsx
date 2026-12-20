// "When do I sing / play this?" — a shared now-cue for every response that is measured in time:
// a count-in, the click through the take, and the notes lighting up one by one on the grid.
import { useEffect, useRef, useState } from 'react';
import type { NoteEvent } from '../engine/lesson';
import { clickRun } from '../engine/drills/timeline';
import { glidePos } from '../engine/playhead';
import { CountInTag, countInBarAt, countInBarsOf, docLangOf } from './CountInTag';
import { NoteName } from './SingLane';

/** The grid of one timed response: when each note is due (s from the first beat) and the click spacing. */
export interface Pulse {
  beat: number;
  onsets: number[];
  /** Beats of count-in before the first note. */
  countIn: number;
  /** The whole response, s from the first beat (the click runs a beat past it). */
  length: number;
}

/** The running clock of a pulse: performance.now() of the first beat. */
export interface PulseClock {
  pulse: Pulse;
  zero: number;
}

const CLICK_KEY = 'toneturn.click.v1';
export const loadClick = (): boolean => {
  try {
    return localStorage.getItem(CLICK_KEY) !== '0';
  } catch {
    return true;
  }
};
export const saveClick = (on: boolean) => {
  try {
    localStorage.setItem(CLICK_KEY, on ? '1' : '0');
  } catch {
    /* private mode */
  }
};

/** Count-in clicks (accent on the first) and, when `through`, the click under the whole response. `sung` (SPEC-SUNG-TIME
 *  §4.2, §4.4): the mic is open for singing — every click is the pitchless 'tick' at full volume (Perform keeps its own). */
export function pulseClicks(p: Pulse, through: boolean, meter = 4, sung = false): { events: NoteEvent[]; length: number } {
  const lead = p.countIn * p.beat;
  // the one click engine (timeline.ts clickRun): a slow beat also sounds its half-beat
  const events = clickRun({ beat: p.beat, perBar: meter, countIn: p.countIn, ...(through ? { through: Math.ceil(p.length / p.beat) + 1 } : {}), voice: sung ? 'tick' : 'click', count: sung ? [1, 0.8] : [0.8, 0.8], take: sung ? [1, 0.8] : [0.6, 0.42] });
  return { events, length: lead + (through ? (Math.ceil(p.length / p.beat) + 1) * p.beat : 0) + 0.1 };
}

/** Which note is due at `t` (s from the first beat): -1 before the first, onsets.length after the last. */
export function dueIndex(onsets: number[], t: number, lastLen: number): number {
  if (t < -0.04) return -1;
  let k = -1;
  for (let i = 0; i < onsets.length; i++) if (onsets[i] <= t + 0.04) k = i;
  return k === onsets.length - 1 && t > onsets[k] + lastLen ? onsets.length : k;
}

/** Live position on a running pulse: count-in beats left, the due note, and whether a beat just fell. */
/** `glide`: the fractional place for a staff playhead (glidePos, steps of 0.04 so the screen redraws ~20 times a note). */
export function usePulseNow(clock: PulseClock | null): { countLeft: number; now: number; beatOn: boolean; glide: number } {
  const [s, setS] = useState({ countLeft: 0, now: -1, beatOn: false, glide: -1 });
  const raf = useRef(0);
  useEffect(() => {
    if (!clock) {
      setS({ countLeft: 0, now: -1, beatOn: false, glide: -1 });
      return;
    }
    const { pulse: p, zero } = clock;
    const lastLen = p.onsets.length > 1 ? p.onsets[p.onsets.length - 1] - p.onsets[p.onsets.length - 2] : p.beat;
    const loop = () => {
      const t = (performance.now() - zero) / 1000;
      const countLeft = t < 0 ? Math.min(p.countIn, Math.ceil(-t / p.beat - 0.001)) : 0;
      const ph = (((t / p.beat) % 1) + 1) % 1;
      const now = dueIndex(p.onsets, t, lastLen);
      const g = now < 0 ? -1 : glidePos(p.onsets, p.length, t);
      const next = { countLeft, now, beatOn: t > -p.countIn * p.beat && t < p.length + p.beat && ph < 0.18, glide: g < 0 ? -1 : Math.floor(g / 0.04) * 0.04 };
      setS((o) => (o.countLeft === next.countLeft && o.now === next.now && o.beatOn === next.beatOn && o.glide === next.glide ? o : next));
      if (t < p.length + 2 * p.beat) raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [clock]);
  return s;
}

/**
 * THE count-in display (owner 2026-12-20): the words (CountInTag) and the beat's number in the pulse's beat circle, for every
 * place that counts a take in without a pulse row (the lesson's drum lanes and tap pad, the groove trainer). `left` = counted
 * beats still to come (4, 3, 2, 1), `total` = the count-in's beats (countInBeats), `meter` = counted beats a bar.
 */
export function CountInBeat({ left, total, meter = 4, lang = docLangOf() }: { left: number; total: number; meter?: number; lang?: 'he' | 'en' }) {
  if (left <= 0) return null;
  const t = Math.max(total, left);
  const bars = countInBarsOf(t, meter);
  return (
    <span className="pulse-notes ci-beat" dir="ltr" data-count-in-beat={left} aria-live="assertive">
      <CountInTag bars={bars} lang={lang} at={countInBarAt(t - left, meter, bars)} />
      <span className="pn-beat on count" key={`c${left}`} aria-hidden="true">
        {left}
      </span>
    </span>
  );
}

/**
 * The notes of a timed response in a row; the due one lights up, the next one is outlined.
 * `labels` null = the notes are part of the task (sung from memory or by ear): dots instead of names.
 */
export function PulseNotes({ clock, labels, count, beatOnly = false, meter = 4, lang = docLangOf() }: { clock: PulseClock | null; labels: string[] | null; count: number; beatOnly?: boolean; /** Counted beats a bar (the count-in tag's bars). */ meter?: number; lang?: 'he' | 'en' }) {
  const { countLeft, now, beatOn } = usePulseNow(clock);
  // owner 2026-12-14: the count-in said in words while it runs (CountInTag); a demo's pulse (countIn 0) has none
  const ci = clock?.pulse.countIn ?? 0;
  const ciBars = countInBarsOf(ci, meter);
  return (
    <div className="pulse-notes" dir="ltr" data-running={clock ? '1' : undefined}>
      {ci > 0 && countLeft > 0 && <CountInTag bars={ciBars} lang={lang} at={countInBarAt(ci - countLeft, meter, ciBars)} />}
      <span className={`pn-beat${beatOn ? ' on' : ''}${countLeft ? ' count' : ''}`} aria-hidden="true">
        {countLeft || ''}
      </span>
      {!beatOnly && (
        <span className="pn-row">
          {Array.from({ length: count }, (_, k) => (
            <span key={k} className={`pn-chip${labels ? '' : ' dot'}${k === now ? ' now' : k < now ? ' done' : clock && k === now + 1 ? ' next' : ''}`}>
              {labels ? <NoteName label={labels[k]} /> : ''}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
