// Between two takes of the piece coach (owner 2026-12-05). Pure: no React, no audio — the host injects how a line is
// spoken and what "the next take" means, so the order is unit-tested.
//
// After a take: ONE short line, said exactly once, then a short gap, then the next take starts by itself (its count-in;
// the wait stage just waits for the first note). The rest question holds everything until it is answered. Pause works in
// every phase — Toni's line, the gap, the rest question — and nothing starts while paused; Resume starts the next take
// (with its count-in). A take that is running is the host's to stop (it unmounts it while paused).

export type BetweenPhase = 'idle' | 'speaking' | 'gap' | 'rest' | 'paused';

/** Owner-blocking bug 2026-12-17: a line whose speech never settled (a stalled audio output) held the next take for ever.
 *  A line is cut off after this long at the least — or 1.5 x its estimated length, whichever is longer. */
export const SPEECH_CAP_MIN_MS = 8000;
/** A rough spoken length (ms) of lines: about 14 characters a second. */
export const estimateSpeechMs = (lines: readonly string[]): number => lines.join(' ').length * 70;

export interface BetweenDeps {
  /** Say these lines one after another; resolves when done or cancelled (the signal aborts). */
  speak(lines: string[], signal: AbortSignal): Promise<void>;
  /** Start the next take (the host applies the waiting task; a timed take counts in by itself). */
  go(): void;
  /** The least time from the take's end to the next count-in (the result stays on screen that long). */
  gapMs: number;
  /** The spoken length of these lines, in ms (the cap is 1.5 x this, 8 s at the least). */
  estimateMs?: (lines: string[]) => number;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
  onPhase?: (p: BetweenPhase) => void;
  /** A line was cut off at the cap (the host logs it). */
  onCut?: () => void;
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
export function speechWithCap(done: Promise<unknown>, ac: AbortController, lines: readonly string[], onCut?: () => void): Promise<void> {
  const cap = Math.max(SPEECH_CAP_MIN_MS, 1.5 * estimateSpeechMs(lines));
  return new Promise<void>((resolve) => {
    const t = setTimeout(() => {
      onCut?.();
      resolve();
      setTimeout(() => ac.abort(), 0);
    }, cap);
    untilAbort(done, ac.signal)
      .catch(() => {})
      .then(() => {
        clearTimeout(t);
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
    this.d.go();
  }

  /**
   * A take ended: say its line(s) once, then (after the gap) start the next take. `rest`: the line asks for a break —
   * nothing starts until continueRest() (or stop()).
   */
  after(lines: string[], o: { rest?: boolean } = {}): void {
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
      const left = Math.max(0, this.d.gapMs - (this.now() - t0));
      this.timer = setT(() => {
        this.timer = null;
        if (id === this.run && this.phase === 'gap') this.fire();
      }, left);
    };
    if (said.length) {
      // a speech that never settles must not hold the take: cut it off and go on
      const cap = Math.max(SPEECH_CAP_MIN_MS, 1.5 * (this.d.estimateMs ?? estimateSpeechMs)(said));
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
