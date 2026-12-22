// "Play a note to continue" (owner 2026-11-21): hands stay on the instrument between steps too. Where the app waits for a
// press to go on (an exercise's brief page, the step's result, the next card), a note on the MIDI keyboard or any key of
// the computer keyboard does the same. Armed after a moment, so the last note of a take never skips a page.
import { useEffect, useRef } from 'react';
import { midi } from '../speech/midi';
import { isTypingTarget } from './typingTarget';
import { Button } from './kit';

/** Keys that never count (focus moves, modifiers, closing). */
const IGNORED = new Set(['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph', 'ContextMenu', 'F5', 'F12']);
/** Wait this long before a note counts. */
export const ANY_NOTE_ARM_MS = 700;

/** The MIDI note that fired (a computer key fires with none): a free take that starts on it keeps it as its first note. */
export interface FiringNote {
  pitch: number;
  /** performance.now() time of the note-on (the event's own stamp) */
  at: number;
  vel: number;
  ch: number;
}

/** While `on`, the first played note (or key) calls `fire` once. */
export function useAnyNote(on: boolean, fire: (note?: FiringNote) => void, armMs = ANY_NOTE_ARM_MS, opts: { keys?: boolean; /** SPEC-FINGERING §8.3: notes this returns true for never count (report zones) */ skip?: (note: number) => boolean } = {}): void {
  const keys = opts.keys !== false;
  const ref = useRef(fire);
  ref.current = fire;
  const skipRef = useRef(opts.skip);
  skipRef.current = opts.skip;
  useEffect(() => {
    if (!on) return;
    let armed = false;
    let done = false;
    const t = window.setTimeout(() => (armed = true), armMs);
    const go = (note?: FiringNote) => {
      if (!armed || done) return;
      done = true;
      ref.current(note);
    };
    const offMidi = midi.onNote((m, isOn, at, vel, ch = 0) => void (isOn && !skipRef.current?.(m) && go({ pitch: m, at, vel, ch })), { tag: 'any-note' });
    const key = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || IGNORED.has(e.key)) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      // Enter / Space on a focused button activate that button — leave them to it.
      if ((e.key === 'Enter' || e.key === ' ') && el?.closest?.('button, a, [role="button"]')) return;
      if (!armed || done) return;
      e.preventDefault();
      go();
    };
    if (keys) window.addEventListener('keydown', key);
    return () => {
      window.clearTimeout(t);
      offMidi();
      window.removeEventListener('keydown', key);
    };
  }, [on, armMs, keys]);
}

// ── A result that waits for the learner (owner report 2026-12-22: in the level test the result of a take was gone in two
// seconds) ── the result stays until the learner goes on: any key or the pedal on the instrument, or the Next button (Space /
// Enter). The tail of the take never counts: every key and the pedal up first, then GO_ON_QUIET_MS with nothing played.

/** Nothing held and nothing played for this long before a key means "go on". */
export const GO_ON_QUIET_MS = 1200;

/** Is this press "go on" or still the take's tail? Pure: fed with the presses and releases and their times (ms). */
export class GoOnGate {
  private since: number | null;
  constructor(at: number, held: boolean) {
    this.since = held ? null : at;
  }
  /** A key or the pedal goes down: true = go on. A press inside the quiet time belongs to the tail and starts it again. */
  press(at: number): boolean {
    if (this.since !== null && at - this.since >= GO_ON_QUIET_MS) return true;
    this.since = null;
    return false;
  }
  /** A key or the pedal comes up; `held`: something is still down. */
  release(at: number, held: boolean): void {
    this.since = held ? null : at;
  }
}

/** While `on`, the learner's "go on" calls `fire` once. `instrument`: a played note counts (an instrument on MIDI); by
 *  microphone a sung or played note never does: the pedal, Space / Enter and the button only. */
export function useGoOn(on: boolean, fire: () => void, instrument: boolean): void {
  const ref = useRef(fire);
  ref.current = fire;
  useEffect(() => {
    if (!on) return;
    const held = () => midi.heldNotes().length > 0 || midi.sustainDown;
    const t0 = performance.now();
    const gate = new GoOnGate(t0, held());
    let done = false;
    let pedal = midi.sustainDown;
    const go = () => {
      if (done) return;
      done = true;
      ref.current();
    };
    const down = (at: number, counts: boolean) => {
      if (gate.press(at) && counts) go();
      // (a kit sends no real note-off: a hit is over as it lands)
      else if (midi.opts.drums) gate.release(at, false);
    };
    const offNote = midi.onNote((_m, isOn, at) => (isOn ? down(at, instrument) : gate.release(at, held())), { tag: 'go-on' });
    const offCc = midi.onCC((cc, _v, at) => {
      if (cc !== 64 || midi.sustainDown === pedal) return;
      pedal = midi.sustainDown;
      if (pedal) down(at, true);
      else gate.release(at, held());
    });
    const key = (e: KeyboardEvent) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e)) return;
      if ((e.target as HTMLElement | null)?.closest?.('button, a, input, textarea, select, [role="button"], [contenteditable="true"]')) return;
      if (performance.now() - t0 < ANY_NOTE_ARM_MS) return;
      e.preventDefault();
      go();
    };
    window.addEventListener('keydown', key);
    return () => {
      offNote();
      offCc();
      window.removeEventListener('keydown', key);
    };
  }, [on, instrument]);
}

const GO_ON_TX = {
  next: { en: 'Next', he: 'הבא' },
  keys: { en: 'Go on: any key, the pedal or the button', he: 'להמשך: כל קליד, הדוושה או הכפתור' },
  strings: { en: 'Go on: any note or the button', he: 'להמשך: כל צליל או הכפתור' },
  drums: { en: 'Go on: any pad or the button', he: 'להמשך: כל פד או הכפתור' },
  mic: { en: 'Take your time, then tap the button', he: 'קחו את הזמן, ואז הקישו על הכפתור' },
} as const;
/** How the waiting result goes on, in one line, with its Next button (the listener is its own: one place, one rule). */
export function GoOnBar({ lang, input, onGo }: { lang: 'he' | 'en'; /** What the learner plays on; 'mic' = heard by the microphone. */ input: 'keys' | 'strings' | 'drums' | 'mic'; onGo: () => void }) {
  useGoOn(true, onGo, input !== 'mic');
  return (
    <div className="go-on" data-go-on={input}>
      <span>{GO_ON_TX[input][lang]}</span>
      <Button size="md" variant="primary" onClick={onGo} data-go-on-next="1">
        {GO_ON_TX.next[lang]}
      </Button>
    </div>
  );
}

/** The small hint under the button. */
export function AnyNoteHint({ lang, className = '' }: { lang: 'he' | 'en'; className?: string }) {
  return (
    <p className={`any-note-hint ${className}`} data-any-note="1">
      {lang === 'he' ? 'או נגנו צליל כלשהו / הקישו על מקש' : 'or play any note / press any key'}
    </p>
  );
}
