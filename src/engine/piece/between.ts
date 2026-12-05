// Between two takes of the piece coach (owner 2026-12-05). Pure: no React, no audio — the host injects how a line is
// spoken and what "the next take" means, so the order is unit-tested.
//
// After a take: ONE short line, said exactly once, then a short gap, then the next take starts by itself (its count-in;
// the wait stage just waits for the first note). The rest question holds everything until it is answered. Pause works in
// every phase — Toni's line, the gap, the rest question — and nothing starts while paused; Resume starts the next take
// (with its count-in). A take that is running is the host's to stop (it unmounts it while paused).

export type BetweenPhase = 'idle' | 'speaking' | 'gap' | 'rest' | 'paused';

export interface BetweenDeps {
  /** Say these lines one after another; resolves when done or cancelled (the signal aborts). */
  speak(lines: string[], signal: AbortSignal): Promise<void>;
  /** Start the next take (the host applies the waiting task; a timed take counts in by itself). */
  go(): void;
  /** The least time from the take's end to the next count-in (the result stays on screen that long). */
  gapMs: number;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
  onPhase?: (p: BetweenPhase) => void;
}

export class BetweenTakes {
  phase: BetweenPhase = 'idle';
  private run = 0;
  private ac: AbortController | null = null;
  private timer: unknown = null;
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
    if (this.timer !== null) (this.d.clearTimer ?? ((id) => clearTimeout(id as ReturnType<typeof setTimeout>)))(this.timer);
    this.timer = null;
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
    void (said.length ? this.d.speak(said, ac.signal) : Promise.resolve())
      .catch(() => {})
      .then(() => {
        if (id !== this.run) return;
        // the line is over: nothing left to stop (a later cancel must not reach a line that already ended)
        if (this.ac === ac) this.ac = null;
        if (this.phase !== 'speaking') return;
        this.set('gap');
        const left = Math.max(0, this.d.gapMs - (this.now() - t0));
        this.timer = (this.d.setTimer ?? ((fn, ms) => setTimeout(fn, ms)))(() => {
          this.timer = null;
          if (id === this.run && this.phase === 'gap') this.fire();
        }, left);
      });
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
