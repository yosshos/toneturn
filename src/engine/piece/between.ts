// Between two takes of the piece coach (owner 2026-12-05). Pure: no React, no audio — the host injects how a line is
// spoken and what "the next take" means, so the order is unit-tested.
//
// After a take: ONE short line, said exactly once, then a short gap, then the next take starts by itself (its count-in;
// the wait stage just waits for the first note). The rest question holds everything until it is answered. Pause works in
// every phase — Toni's line, the gap, the rest question — and nothing starts while paused; Resume starts the next take
// (with its count-in). A take that is running is the host's to stop (it unmounts it while paused).

import { CLIP_GENERATION_MAX_MS, type SpeechProgress } from '../../speech/speechProgress';

export type BetweenPhase = 'idle' | 'speaking' | 'gap' | 'rest' | 'paused';

/** Owner-blocking bug 2026-12-17: a line whose speech never settled (a stalled audio output) held the next take for ever.
 *  A line is cut off after this long at the least — or 1.5 x its estimated length, whichever is longer. */
export const SPEECH_CAP_MIN_MS = 8000;
/** A rough spoken length (ms) of lines: about 14 characters a second. */
export const estimateSpeechMs = (lines: readonly string[]): number => lines.join(' ').length * 70;
/** Owner 2026-12-17: a line whose speech has not STARTED this long after the request is stuck (a voice that never loads, an output
 *  that never opens): cancelled, the take goes on. A voice that starts late is not cut: the cap below counts from its start. */
export const SPEECH_NEVER_STARTED_MS = 3000;
/** An engine that is MAKING the line's audio (an on-device voice generates a whole clip before any of it plays) is not stuck:
 *  the line waits for the clip's own bound (CLIP_GENERATION_MAX_MS, after which the engine gives the line up and it is read) + this grace. */
export const SPEECH_WORKING_GRACE_MS = 1500;
/** The breath after a line that was spoken (or cut off): the next count-in never starts under or right on the end of Toni's
 *  line — the learner sees where to start first (owner 2026-12-18: silent line cut at 3 s, the next take began at once). */
export const LINE_BREATH_MS = 1200;
/** How long after a take's end the next take may start: the gap counts from the take's end, but never ends less than a breath
 *  after the line did (a cut line included); no line, no breath. Pure (tested): BetweenTakes and the drills' key-session loop use it. */
export const afterLineGapMs = (o: { gapMs: number; takeEndedAt: number; now: number; hadLine: boolean }): number =>
  Math.max(o.hadLine ? LINE_BREATH_MS : 0, o.gapMs - (o.now - o.takeEndedAt));
/** A result line on screen: asked for at `at`, painted at `shownAt` (the screen reports it; null until then), read in `ms`. */
export interface LineOnScreen {
  at: number;
  ms: number;
  shownAt: number | null;
}
/** A line the screen never reports as painted (a hidden tab) holds the next take this much longer than its reading time, no more. */
export const PAINT_WAIT_MS = 4000;
/** What is left of a result line's reading time (ms; 0 = read). Owner 2026-12-23 ("Passed." was seen for 0.2 s on a busy machine):
 *  it counts from the moment the line is PAINTED, not from the moment it was asked for. Pure (tested). */
export function readLeftMs(l: LineOnScreen | null | undefined, now: number): number {
  if (!l || l.ms <= 0) return 0;
  if (l.shownAt !== null) return Math.max(0, l.shownAt + l.ms - now);
  const gone = now - l.at;
  return gone < l.ms ? l.ms - gone : gone < l.ms + PAINT_WAIT_MS ? 50 : 0;
}
/** Resolves when a result line has had its reading time (or `signal` aborts: skipped, paused, left). */
export function untilRead(l: LineOnScreen, signal: AbortSignal, now: () => number = () => performance.now()): Promise<void> {
  return new Promise((resolve) => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const end = () => (t !== null && clearTimeout(t), signal.removeEventListener('abort', end), resolve());
    const step = () => {
      const left = readLeftMs(l, now());
      if (left <= 0) return end();
      t = setTimeout(step, left);
    };
    if (signal.aborted) return resolve();
    signal.addEventListener('abort', end, { once: true });
    step();
  });
}
/** Once started: the line may take this many times its estimate (and never less than SPEECH_CAP_MIN_MS) from its start. */
export const SPEECH_CAP_FACTOR = 2;
/** An engine that reports progress (a boundary, a part that ended): silence this long after the last sign means stuck. */
export const SPEECH_PROGRESS_GRACE_MS = 3000;
/** A line that reports its own length may run to that + this. */
export const SPEECH_LENGTH_GRACE_MS = 3000;
/** The backstop for a host whose speech already has the cap above: the same ceiling (max(30 s, 4 x estimate)). */
export const speechCeilingMs = (lines: readonly string[]): number => Math.max(30_000, 4 * estimateSpeechMs(lines));

/** When a line is cut: never started → SPEECH_NEVER_STARTED_MS after the request; started → from its start the longest of the
 *  cap (max(8 s, 2 x estimate)), its own reported length + a grace, and the last sign of life + a grace; never past the
 *  ceiling (max(30 s, 4 x estimate) from its start). An engine that reports it is making the clip (`working`) is waited for
 *  up to the clip's own bound + a grace, not cut at the never-started mark. A speaker that reports nothing (no `progress`) is judged from the request
 *  by the cap alone. Pure (tested). */
export function speechDeadline(o: { requestedAt: number; estimateMs: number; progress?: SpeechProgress | undefined }): number {
  const cap = Math.max(SPEECH_CAP_MIN_MS, SPEECH_CAP_FACTOR * o.estimateMs);
  const p = o.progress;
  if (!p) return o.requestedAt + cap;
  if (p.startedAt === null) {
    if (p.workingSince !== null) return Math.max(o.requestedAt + SPEECH_NEVER_STARTED_MS, p.workingSince + CLIP_GENERATION_MAX_MS + SPEECH_WORKING_GRACE_MS);
    return o.requestedAt + SPEECH_NEVER_STARTED_MS;
  }
  const ceiling = p.startedAt + Math.max(30_000, 4 * o.estimateMs);
  const wanted = Math.max(p.startedAt + cap, p.knownMs ? p.startedAt + p.knownMs + SPEECH_LENGTH_GRACE_MS : 0, p.lastAt + SPEECH_PROGRESS_GRACE_MS);
  return Math.min(wanted, ceiling);
}

export interface BetweenDeps {
  /** Say these lines one after another; resolves when done or cancelled (the signal aborts). */
  speak(lines: string[], signal: AbortSignal): Promise<void>;
  /** Start the next take (the host applies the waiting task; a timed take counts in by itself). */
  go(): void;
  /** The least time from the take's end to the next count-in (the result stays on screen that long). */
  gapMs: number;
  /** The spoken length of these lines, in ms (the cap is 1.5 x this, 8 s at the least). */
  estimateMs?: (lines: string[]) => number;
  /** The least this class waits on a line before cutting it itself (a backstop for a `speak` that has no cap of its own); the
   *  host whose `speak` already runs under speechWithCap (the piece coach) passes the ceiling so the helper's cut comes first. */
  capMs?: (lines: string[]) => number;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
  onPhase?: (p: BetweenPhase) => void;
  /** A line was cut off at the cap (the host logs it). */
  onCut?: () => void;
  /** Owner 2026-12-21 (a take ended in the middle and another began elsewhere): a take is running right now. The timer that would start
   *  the next take never starts one under it; a take ends only at its end bar, on Stop / Pause, or by a rule the screen shows. */
  busy?: () => boolean;
  /** `go` was held back because a take is running (the host logs it). */
  onHeld?: () => void;
}

/** `p`, or (when the signal aborts first) an early end: an abort settles a line at once, even when the speech under it
 *  never does (a stalled audio output), so what waits on the line (Toni "talking", a hold on the next take) is released. */
export function untilAbort<T>(p: Promise<T>, signal: AbortSignal): Promise<T | void> {
  const stopped = new Promise<void>((r) => (signal.aborted ? r() : signal.addEventListener('abort', () => r(), { once: true })));
  return Promise.race([p, stopped]);
}

/** A line's speech with the cap (ONE-ENGINE item 2): resolves when `done` settles, when `ac` aborts, or at the cap — a speech
 *  that never settles cannot hold what waits on it. At the cap the line is cut off (`ac` aborts just after the resolution, so
 *  the waiter sees a line that ended, not one that was stopped). */
export function speechWithCap(done: Promise<unknown>, ac: AbortController, lines: readonly string[], onCut?: () => void, progress?: SpeechProgress, now: () => number = () => Date.now()): Promise<void> {
  const estimateMs = estimateSpeechMs(lines);
  const requestedAt = now();
  return new Promise<void>((resolve) => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    // the deadline moves with the engine's reports (a late start, a clip's own length): re-read it when the timer fires
    const arm = () => {
      const left = speechDeadline({ requestedAt, estimateMs, progress }) - now();
      timer = setTimeout(() => {
        timer = null;
        if (speechDeadline({ requestedAt, estimateMs, progress }) - now() > 0) return arm();
        onCut?.();
        resolve();
        setTimeout(() => ac.abort(), 0);
      }, Math.max(0, left));
    };
    arm();
    untilAbort(done, ac.signal)
      .catch(() => {})
      .then(() => {
        if (timer !== null) clearTimeout(timer);
        timer = null;
        resolve();
      });
  });
}

export class BetweenTakes {
  phase: BetweenPhase = 'idle';
  private run = 0;
  private ac: AbortController | null = null;
  private timer: unknown = null;
  private capTimer: unknown = null;
  constructor(private readonly d: BetweenDeps) {}

  private set(p: BetweenPhase) {
    if (this.phase === p) return;
    this.phase = p;
    this.d.onPhase?.(p);
  }
  private now() {
    return this.d.now ? this.d.now() : typeof performance !== 'undefined' ? performance.now() : Date.now();
  }
  /** Stop what is pending (the line, the gap's timer); nothing that was pending fires afterwards. */
  private cancel() {
    this.run++;
    this.ac?.abort();
    this.ac = null;
    const clear = this.d.clearTimer ?? ((id) => clearTimeout(id as ReturnType<typeof setTimeout>));
    if (this.timer !== null) clear(this.timer);
    this.timer = null;
    if (this.capTimer !== null) clear(this.capTimer);
    this.capTimer = null;
  }
  private fire() {
    this.cancel();
    this.set('idle');
    if (this.d.busy?.()) {
      this.d.onHeld?.();
      return;
    }
    this.d.go();
  }

  /**
   * A take ended: say its line(s) once, then (after the gap) start the next take. `rest`: the line asks for a break —
   * nothing starts until continueRest() (or stop()).
   */
  after(lines: string[], o: { rest?: boolean; /** The result line on screen: the next take never starts before it was read. */ read?: LineOnScreen; /** The line is read: turn the screen to the next take, a breath before its count-in (the marks of a take with mistakes stay until then). */ turn?: () => void } = {}): void {
    this.cancel();
    const id = this.run;
    const t0 = this.now();
    this.set(o.rest ? 'rest' : 'speaking');
    const ac = new AbortController();
    this.ac = ac;
    const said = lines.filter((x) => !!x && !!x.trim());
    const setT = this.d.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    let over = false;
    // the line is over (said, or cut off at the cap): the gap, then the next take
    const lineOver = () => {
      if (over || id !== this.run) return;
      over = true;
      if (this.capTimer !== null) (this.d.clearTimer ?? ((x) => clearTimeout(x as ReturnType<typeof setTimeout>)))(this.capTimer);
      this.capTimer = null;
      // the line is over: nothing left to stop (a later cancel must not reach a line that already ended)
      if (this.ac === ac) this.ac = null;
      if (this.phase !== 'speaking') return;
      this.set('gap');
      let turn = o.turn;
      const wait = (left: number) => {
        this.timer = setT(() => {
          this.timer = null;
          if (id !== this.run || this.phase !== 'gap') return;
          // (painted later than asked for: the rest of its reading time)
          const more = readLeftMs(o.read, this.now());
          if (more > 0) return wait(more);
          if (turn) {
            turn();
            turn = undefined;
            return wait(LINE_BREATH_MS);
          }
          this.fire();
        }, left);
      };
      wait(Math.max(readLeftMs(o.read, this.now()), afterLineGapMs({ gapMs: this.d.gapMs, takeEndedAt: t0, now: this.now(), hadLine: said.length > 0 })));
    };
    if (said.length) {
      // a speech that never settles must not hold the take: cut it off and go on
      const cap = this.d.capMs ? this.d.capMs(said) : Math.max(SPEECH_CAP_MIN_MS, 1.5 * (this.d.estimateMs ?? estimateSpeechMs)(said));
      this.capTimer = setT(() => {
        this.capTimer = null;
        if (over || id !== this.run) return;
        ac.abort();
        this.d.onCut?.();
        lineOver();
      }, cap);
    }
    void (said.length ? this.d.speak(said, ac.signal) : Promise.resolve()).catch(() => {}).then(lineOver);
  }
  /** The rest question answered with Continue: the next task's brief (if any), then its take. */
  continueRest(brief?: string[]): void {
    if (this.phase !== 'rest') return;
    if (brief?.length) this.after(brief);
    else this.fire();
  }
  /** "Next": skip the rest of the line and the gap. */
  skip(): void {
    if (this.phase === 'speaking' || this.phase === 'gap') this.fire();
  }
  /** Pause now: the line stops, the gap's timer is dropped, nothing starts until resume(). */
  pause(): void {
    if (this.phase === 'paused') return;
    this.cancel();
    this.set('paused');
  }
  /** Resume: the next take starts (with its count-in). */
  resume(): void {
    if (this.phase !== 'paused') return;
    this.fire();
  }
  /** The session ends (the summary): nothing pending fires. */
  stop(): void {
    this.cancel();
    this.set('idle');
  }
}
