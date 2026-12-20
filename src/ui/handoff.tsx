// The one block-to-block hand-over of the running workout (owner 2026-12-20: "a continuous workout"). Whatever ends a
// block — a lesson's recap, the between-blocks screen, a screen of its own — the next block is announced the same way:
// a visible countdown (HANDOFF_S seconds) with "Go now" and "Stay", Toni's line "Next: <area> — <sub-area>" (the
// app's one speech engine, speakTake; the line is on the screen too), and the next block starts by itself when the
// count reaches 0. Touching the screen pauses it (the between-blocks screen's old rule); Stay stops it for good.
// Also here: the workout strip (block name + time left) for the screens a block hands the player to.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { speakTake } from '../speech/takeSpeech';
import { tts } from './services';
import { Icon } from './icons';

export type HandoffLang = 'en' | 'he';
/** The countdown before the next block starts on its own (the owner asked for 3-5 s). */
export const HANDOFF_S = 5;
/** On a lesson's recap the summary stays up this long before the countdown starts. */
export const HANDOFF_HOLD_MS = 2500;

const HX = {
  en: { next: 'Next:', go: 'Go now', stay: 'Stay here', staying: 'Waiting for you', in: 'in', s: 's', left: 'min left', over: 'Time is up', finishing: 'finishing this take', block: 'Block' },
  he: { next: 'הבא:', go: 'להמשיך עכשיו', stay: 'להישאר כאן', staying: 'מחכים לכם', in: 'בעוד', s: 'שנ׳', left: 'דק׳ נשארו', over: 'הזמן נגמר', finishing: 'מסיימים את הטייק', block: 'בלוק' },
} as const;

/** Toni's line, exactly as shown: "Next: Ear — Intervals" (the sub-area when there is one). Pure. */
export function handoffLine(lang: HandoffLang, area: string, sub?: string | null): string {
  return `${HX[lang].next} ${area}${sub ? ` — ${sub}` : ''}`;
}

/**
 * Toni says it through the app's one speech call (speakTake: the same engine and the same talk switch as every line of
 * Toni; a line that is not wanted is simply read). Cut at once when `signal` aborts.
 */
export function sayHandoff(line: string, lang: HandoffLang, signal: AbortSignal): Promise<void> {
  return speakTake(tts, lang, signal, { next: [line] }, { quick: true }).done.catch(() => {});
}

export interface HandoffProps {
  lang: HandoffLang;
  /** The next block's area name and (when it has one) its sub-area. */
  area: string;
  sub?: string | null;
  /** The countdown; 0 hands over at once (the host decides). */
  seconds?: number;
  /** The summary above stays this long before the count starts. */
  holdMs?: number;
  /** The host paused it (a touch on the screen). */
  paused?: boolean;
  /** Minutes left in the workout, for the small line. */
  minutesLeft?: number;
  /** The small word above the name (default "Next:"), and what Toni says (default the "Next: area — sub-area" line). */
  kicker?: string;
  line?: string;
  /** The Go button (default "Go now"; `false`: the screen's own button does it and the bar only counts and offers Stay). */
  goLabel?: string | false;
  /** The Stay button's words (default "Stay here"). */
  stayLabel?: string;
  /** The name on one line, no list (the mistakes round: "Let's go over what you missed"). */
  plain?: boolean;
  onGo: () => void;
  onStay?: () => void;
}

/** The hand-over bar: ring with the count, "Next: area — sub-area", Go now, Stay here. */
export function Handoff({ lang, area, sub, seconds = HANDOFF_S, holdMs = 0, paused = false, minutesLeft, onGo, onStay, kicker, line, goLabel, stayLabel, plain }: HandoffProps) {
  const tx = HX[lang];
  const [left, setLeft] = useState(seconds);
  const [started, setStarted] = useState(holdMs <= 0);
  const [stayed, setStayed] = useState(false);
  const fired = useRef(false);
  const halted = paused || stayed;
  useEffect(() => {
    if (started) return;
    const id = window.setTimeout(() => setStarted(true), holdMs);
    return () => window.clearTimeout(id);
  }, [started, holdMs]);
  useEffect(() => {
    if (!started || halted) return;
    if (left <= 0) {
      if (!fired.current) {
        fired.current = true;
        onGo();
      }
      return;
    }
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [started, halted, left]); // eslint-disable-line react-hooks/exhaustive-deps
  // Toni's line, once when the count starts; cut when it is halted or the bar leaves
  useEffect(() => {
    if (!started || halted) return;
    const ac = new AbortController();
    void sayHandoff(line ?? handoffLine(lang, area, sub), lang, ac.signal);
    return () => ac.abort();
  }, [started, halted]); // eslint-disable-line react-hooks/exhaustive-deps
  const C = 2 * Math.PI * 15;
  const shown = started ? left : seconds;
  const state = !started ? 'hold' : stayed ? 'stayed' : paused ? 'paused' : String(left);
  return (
    <div className={`wk-handoff ${halted ? 'halted' : ''}`} role="status" aria-live="polite" data-handoff={state} data-countdown={halted ? 'paused' : state}>
      {!halted ? (
        <span className="wk-handoff-ring" aria-hidden="true">
          <svg viewBox="0 0 36 36" width="40" height="40">
            <circle cx="18" cy="18" r="15" className="trk" />
            <circle cx="18" cy="18" r="15" className="arc" style={{ strokeDasharray: C, strokeDashoffset: started ? C * (1 - shown / seconds) : 0 }} />
          </svg>
          <b dir="ltr">{shown}</b>
        </span>
      ) : (
        <span className="wk-handoff-ring still" aria-hidden="true">
          <Icon k="pause" size={18} />
        </span>
      )}
      <span className="wk-handoff-text" data-handoff-line="1">
        <small>{halted ? tx.staying : (kicker ?? tx.next)}</small>
        <span className="wk-handoff-name" dir={plain ? 'auto' : undefined}>
          {plain ? area : <bdi dir="auto">{area}</bdi>}
          {sub && (
            <>
              {' — '}
              <bdi dir="auto">{sub}</bdi>
            </>
          )}
        </span>
        {minutesLeft !== undefined && !halted && (
          <small className="wk-handoff-left">
            <bdi dir="ltr">{minutesLeft}</bdi> {tx.left}
          </small>
        )}
      </span>
      <span className="wk-handoff-acts">
        {goLabel !== false && (
          <button
            type="button"
            className="btn small primary"
            onClick={() => {
              fired.current = true;
              onGo();
            }}
            data-handoff-go="1"
          >
            {goLabel ?? tx.go}
          </button>
        )}
        {!halted && (
          <button
            type="button"
            className="btn small ghost"
            onClick={() => {
              setStayed(true);
              onStay?.();
            }}
            data-handoff-stay="1"
          >
            {stayLabel ?? tx.stay}
          </button>
        )}
      </span>
    </div>
  );
}

/** The minutes:seconds of a time in ms (a bare ceiling at 0). */
export const clock = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * The workout strip on a screen the block handed the player to (the improvisation studio, the piece coach …): the block's
 * name and the time left in it. At 0 it says the time is up and the take in progress is finishing — the hand-over
 * follows by itself once the take and its feedback are done (App: liveTimeUp), never cutting one.
 */
export function WorkoutStrip({ lang, name, leftMs, plannedMs, children }: { lang: HandoffLang; name: string; leftMs: () => number; plannedMs: number; children?: ReactNode }) {
  const tx = HX[lang];
  const read = useRef(leftMs);
  read.current = leftMs;
  const [ms, setMs] = useState(() => leftMs());
  useEffect(() => {
    const id = window.setInterval(() => setMs(read.current()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const over = ms <= 0;
  const frac = plannedMs > 0 ? Math.max(0, Math.min(1, 1 - ms / plannedMs)) : 1;
  return (
    <div className={`wk-strip ${over ? 'over' : ''}`} role="timer" data-wk-strip={over ? 'over' : 'on'} style={{ ['--used' as string]: `${frac * 100}%` }}>
      <span className="wk-strip-name">
        <bdi dir="auto">{name}</bdi>
      </span>
      <span className="wk-strip-time" dir="ltr">
        {over ? <span className="wk-strip-over">{tx.over}</span> : clock(ms)}
      </span>
      {over && <small className="wk-strip-note">{tx.finishing}</small>}
      {children}
    </div>
  );
}
