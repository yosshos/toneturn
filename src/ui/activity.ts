// The player's inputs for active time (SPEC-WORKOUT W3, engine/activeTime.ts): taps, keys and MIDI notes, noted on
// this device once the app starts. The workout books active time from them — a block (Improvise, a game, a lesson)
// left open while the player walks away stops counting after 15 seconds.

import { InputLog } from '../engine/activeTime';
import { midi } from '../speech/midi';
import { onInput } from '../engine/inputCheck';

const log = new InputLog();
let installed = false;

/** Note an input from elsewhere (a sung note, a take's end). */
export const noteActivity = (t = Date.now()) => log.note(t);

/**
 * W3 with the microphone: a note heard by the pitch / onset detection (a sung note, an acoustic guitar or bass, the
 * mic while improvising, a knock) is an input too — mic-only practice counts as active time. The capture plumbing
 * reports clear frames on the input bus (engine/inputCheck.notifyInput); this books them (idempotent).
 */
let micWired = false;
export function wireMicActivity(): void {
  if (micWired) return;
  micWired = true;
  onInput((_at, src) => {
    if (src === 'mic') log.note(Date.now());
  });
}

/** Start listening (idempotent). */
export function installActivity(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  wireMicActivity();
  const on = () => log.note(Date.now());
  window.addEventListener('pointerdown', on, { passive: true, capture: true });
  window.addEventListener('keydown', on, { capture: true }); // typing-ok: not a shortcut (activity / wake)
  window.addEventListener('wheel', on, { passive: true, capture: true });
  try {
    midi.onNote((_n, down) => {
      if (down) log.note(Date.now());
    });
  } catch {
    /* no MIDI */
  }
}

/**
 * The run's Pause (the hands-free bar, the coach's, a suggested rest): the block's active time stops at once, not 15 s later
 * (walk 2026-12-20: a 20 s pause was booked as 15 s). Idempotent; `resumeActivity` ends it.
 */
export const pauseActivity = (t = Date.now()) => log.pause(t);
export const resumeActivity = (t = Date.now()) => log.resume(t);
export const activityPaused = (): boolean => log.isPaused;

/** Active ms since `from` (W3: gaps over 15 s count as 15 s, a pause counts none). */
export const activeSince = (from: number, now = Date.now()) => log.activeSince(from, now);

/** The latest input (a tap, a key, a MIDI note, a note heard by the microphone); null: none yet. */
export const lastInputAt = (): number | null => log.lastAt();

/**
 * A take in progress (a recorded take, the band playing a chorus): the workout's "time is up" waits for it to end
 * (SPEC-WORKOUT §5 — never cut a take). `holdTake()` marks one; the returned function releases it.
 */
let holds = 0;
export function holdTake(): () => void {
  holds++;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    holds = Math.max(0, holds - 1);
    noteActivity();
  };
}
export const takeBusy = (): boolean => holds > 0;

/**
 * The workout's block clock for a screen that runs by itself (the hands-free list: a fresh reading item draws another passage
 * after every take). The workout runner owns the block's time (App: liveBlock / liveTimeUp); the shared hands-free loop asks
 * `blockOver()` before it starts a take, and when the block's time is up it starts none and calls `expireBlock()`, which hands
 * over to the next block. No clock registered (practice outside a workout): never over. `within`: over by then too — a take whose
 * line ends after the block's time is the block's last one, and its line says only how it went (played run 2026-12-23).
 */
interface BlockClock {
  over: (within?: number) => boolean;
  expire: () => void;
}
let blockClock: BlockClock | null = null;
/** From a take's end to the count-in after it (measured 3.6–5.7 s): a block with less than this left has no next take. */
export const BLOCK_LAST_MS = 5000;
export function setBlockClock(c: BlockClock | null): () => void {
  blockClock = c;
  return () => {
    if (blockClock === c) blockClock = null;
  };
}
export const blockOver = (within = 0): boolean => !!blockClock?.over(within);
export const expireBlock = (): void => blockClock?.expire();

/**
 * A practice screen is open (a lesson / game / duel, the drill take screen): background work (idleWork.ts) waits, so
 * timing, the playhead and the microphone never compete with it. `holdPracticeScreen()` marks one; the returned
 * function releases it.
 */
let screens = 0;
export function holdPracticeScreen(): () => void {
  screens++;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    screens = Math.max(0, screens - 1);
  };
}
/** A take in progress or a practice screen open: no background work now. */
export const practiceBusy = (): boolean => holds > 0 || screens > 0;
