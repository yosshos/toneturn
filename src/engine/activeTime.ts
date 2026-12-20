// Active time (SPEC-WORKOUT W3): the clock runs while the player is doing something — from a prompt to the answer,
// playing, tapping — and stops after 15 seconds with no input ("paused"). The workout books this time, not the wall
// clock: a block left open on a screen while the player walks away does not fill up. Pure.

/** The clock stops after this long with no input (W3). */
export const IDLE_MS = 15_000;

/**
 * Active milliseconds between `from` and `to`, given the times of the player's inputs: every gap between two
 * consecutive moments (the start, each input, the end) counts up to `idle`. With no input at all only the first
 * `idle` ms count (the player looked at the screen and left).
 */
export function activeSpan(inputs: readonly number[], from: number, to: number, idle = IDLE_MS, paused: readonly PausedSpan[] = []): number {
  if (to <= from) return 0;
  const pts = inputs.filter((t) => t > from && t < to).sort((a, b) => a - b);
  let last = from;
  let sum = 0;
  for (const t of [...pts, to]) {
    const a = last;
    const b = last + Math.min(idle, t - last);
    // the counted stretch of this gap, less what the player had paused (a pause is not activity, the grace included)
    let len = b - a;
    for (const [p0, p1] of paused) len -= Math.max(0, Math.min(b, p1) - Math.max(a, p0));
    sum += Math.max(0, len);
    last = t;
  }
  return sum;
}
/** A pause: from its start to its end (Infinity while it is still on). */
export type PausedSpan = readonly [from: number, to: number];

/** A take's own time is capped here (a take left running counts no further). */
export const TAKE_CAP_MS = 10 * 60_000;
/** The setup in the item between two takes is capped here (W3 already stops the clock after 15 s with no input). */
export const SETUP_CAP_MS = 2 * 60_000;
/**
 * SPEC-DAILY-WORKOUT §2: a take's measured active time — the take itself from the first expected note to the stop
 * (the count-in excluded), plus the setup time in the item since the previous take (active time only, the count-in
 * taken out). Without a measured start (an untimed take, the synthesized e2e take) the model's length stands in.
 */
/** SPEC-XP §1.2: the play part alone (from the first expected note to the stop; the model length without a measured
 *  start). XP reads only this part; the setup counts for minutes, never for XP. */
export const takePlayMs = (o: { model: number; firstNoteAt: number | null; stopAt: number }): number => (o.firstNoteAt !== null && o.stopAt > o.firstNoteAt ? Math.min(TAKE_CAP_MS, o.stopAt - o.firstNoteAt) : o.model);
export function takeActiveMs(o: { model: number; firstNoteAt: number | null; stopAt: number; setupMs?: number; countInMs?: number }): number {
  const play = takePlayMs(o);
  const setup = Math.min(SETUP_CAP_MS, Math.max(0, (o.setupMs ?? 0) - (o.countInMs ?? 0)));
  return Math.max(1, Math.round(play + setup));
}

/** A small store of input times (newest last), at most one per `minGap` ms and at most `max` kept. */
export class InputLog {
  private ts: number[] = [];
  private paused: [number, number][] = [];
  constructor(
    private readonly max = 4000,
    private readonly minGap = 200,
  ) {}
  note(t: number): void {
    const last = this.ts[this.ts.length - 1];
    if (last !== undefined && t - last < this.minGap) return;
    this.ts.push(t);
    if (this.ts.length > this.max) this.ts.splice(0, this.ts.length - this.max);
  }
  /** The player paused (the run's Pause, a suggested rest): no active time counts until `resume`, the 15 s grace included. */
  pause(t: number): void {
    if (this.paused.length && this.paused[this.paused.length - 1][1] === Infinity) return;
    this.paused.push([t, Infinity]);
    if (this.paused.length > 400) this.paused.splice(0, this.paused.length - 400);
  }
  resume(t: number): void {
    const last = this.paused[this.paused.length - 1];
    if (last && last[1] === Infinity) last[1] = Math.max(last[0], t);
  }
  get isPaused(): boolean {
    const last = this.paused[this.paused.length - 1];
    return !!last && last[1] === Infinity;
  }
  /** Active ms since `from` (to `now`) by the W3 rule, pauses taken out. */
  activeSince(from: number, now: number, idle = IDLE_MS): number {
    return activeSpan(this.ts, from, now, idle, this.paused);
  }
  /** The latest input time (null: none yet). */
  lastAt(): number | null {
    return this.ts.length ? this.ts[this.ts.length - 1] : null;
  }
}
