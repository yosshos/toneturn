// Narration on or off ("talk" vs "read"), one switch for the whole app: the intake, lessons, games.
// Off: nothing is spoken; the text stays on screen and the flow pauses long enough to read it.

import { activeLocale } from '../i18n/translate';

const KEY = 'toneturn.talk';
const OLD_KEY = 'toneturn.intake.talk';

const listeners = new Set<(on: boolean) => void>();

/** A test browser (Playwright): never narrates, never downloads the voice model. */
export function automated(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.webdriver;
}

let cached: boolean | null = null;

/** Is the narrator speaking? Talking is the default; automated runs read unless they chose otherwise. */
export function talkOn(): boolean {
  if (cached !== null) return cached;
  let v: string | null = null;
  try {
    v = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
  } catch {
    /* private mode */
  }
  // 0.64 (owner): the narrator speaks by default again (a better voice is coming); the text types itself out with it.
  cached = v === '1' || v === '0' ? v === '1' : !automated() && !new URLSearchParams(location.search).has('sim');
  return cached;
}

export function setTalk(on: boolean) {
  cached = on;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
    localStorage.setItem(OLD_KEY, on ? '1' : '0');
  } catch {
    /* private mode */
  }
  listeners.forEach((l) => l(on));
}

export function onTalk(cb: (on: boolean) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** The least a take's result line stays on screen: it is read from the instrument, after the hands and the eyes come off the staff. */
export const RESULT_READ_MIN_MS = 2500;
const RESULT_READ_MAX_MS = 8000;

/** How long to leave a line on screen when it isn't spoken (automated runs don't wait). `result`: a take's result line (owner
 *  2026-12-23: "Passed." was gone in 0.2 s) — at least 2.5 s, longer for a longer line, in an automated run too (what is measured
 *  there is what the learner gets). */
export function readingMs(text: string, o: { result?: boolean } = {}): number {
  if (o.result) return Math.min(RESULT_READ_MAX_MS, Math.max(RESULT_READ_MIN_MS, 500 + text.length * 55));
  if (automated()) return 0;
  return Math.min(3200, 500 + text.length * 32);
}

/** 0.64 (owner): narration only in English (Kokoro voice); Hebrew is read — typed text with a soft pop per word. */
export function voiceOn(lang: 'he' | 'en'): boolean {
  return lang === 'en' && talkOn() && !activeLocale();
}
