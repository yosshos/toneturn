// The count-in's start (owner 2026-12-13: "several times, mostly at the start of a session and after Pause → Resume, the
// count-in disappears or isn't taken into account — I start on time after a one-bar count-in and bar 1 shows as not
// played"). Two things went wrong on a take that begins after a silence (a session's first take, a take after Resume):
//   1. the output timestamp the take's zero is computed from (piano.heardAt: getOutputTimestamp) can be a stale one — the
//      one from before the silence / the resume, when the context's clock stood still or the output stream restarted.
//      Carried on from it, the take's zero landed far from the moment beat 0 is heard, and every note of bar 1 fell out
//      of its window;
//   2. a wireless output (his laptop → Bluetooth → the ES920) sleeps after a silence and wakes on the first sound: the
//      count-in clicks were the first sound, so they were cut or late.
// Fix (the one take path, DrillTake, used by pieces, drills and licks): after a silence the output is woken first (a
// near-silent keep-alive for WAKE_LEAD_S, then the count-in), and a stale output timestamp is never used. Pure helpers.

/** Silence longer than this (ms) and the next take wakes the output first. */
export const WAKE_IDLE_MS = 8000;
/** The keep-alive before the count-in after a silence (s): long enough for a wireless link to wake. */
export const WAKE_LEAD_S = 0.45;
/** An output timestamp whose carry-on disagrees with the context's clock by more than this (s) is stale. */
export const STALE_TS_S = 0.25;

export interface ClockLike {
  currentTime: number;
  state: string;
  baseLatency?: number;
  outputLatency?: number;
}
export interface OutTs {
  contextTime?: number;
  performanceTime?: number;
}

/** The output timestamp is fresh: the context runs, it has a time, and carrying it on to `nowPerf` agrees with the clock. */
export function freshTs(ctx: ClockLike, ts: OutTs | undefined | null, nowPerf: number): ts is Required<OutTs> {
  if (ctx.state !== 'running' || !ts || ts.contextTime === undefined || ts.performanceTime === undefined) return false;
  if (!(ts.performanceTime > 0) || !(ts.contextTime > 0)) return false;
  const carried = ts.contextTime + (nowPerf - ts.performanceTime) / 1000;
  // (the output plays behind currentTime by its buffer: carried ≤ currentTime, never far under it)
  const lag = ctx.currentTime - carried;
  return lag > -STALE_TS_S && lag < STALE_TS_S + (ctx.baseLatency ?? 0) + (ctx.outputLatency ?? 0);
}

/** performance.now() time at which audio scheduled for context time `t` is heard (a stale timestamp: the latencies). */
export function heardAtOf(ctx: ClockLike, ts: OutTs | undefined | null, nowPerf: number, t: number): number {
  if (freshTs(ctx, ts, nowPerf)) return ts.performanceTime + (t - ts.contextTime) * 1000;
  const lat = (ctx.baseLatency ?? 0) + (ctx.outputLatency ?? 0);
  return nowPerf + (t - ctx.currentTime + lat) * 1000;
}

/** The keep-alive the next take needs before its count-in (s): after a silence (or never a sound yet), WAKE_LEAD_S. */
export function wakeLead(nowPerf: number, lastSoundPerf: number | null): number {
  return lastSoundPerf === null || nowPerf - lastSoundPerf > WAKE_IDLE_MS ? WAKE_LEAD_S : 0;
}

/** A stage that waits for notes (the piece coach's wait pass) or a take that is about to count in: the audio is unlocked and
 *  the output woken when the stage mounts, not at the first note (owner-blocking bug 2026-12-17: a resumed piece never
 *  opened the sound, so Toni and the click stayed silent). Never throws; unlock itself never waits for ever. */
export async function armOutput(p: { unlock(): Promise<void>; wakeOutput(): Promise<void> }): Promise<void> {
  try {
    await p.unlock();
    await p.wakeOutput();
  } catch {
    /* the next tap opens the sound (SoundBlocked) */
  }
}

/** A note that ended the host's speech asks the held take to start on it; the ask lives this long (ms) — a hold that lifts later is another moment. */
export const START_ASK_MS = 1500;
/** The ask's state: the last counter seen and when it changed (0 = none pending). */
export interface StartAsk {
  n: number;
  at: number;
}
/** One look at the ask (mutates `a`): true = start the take now (the counter moved, the hold lifted, within START_ASK_MS). */
export function startAskDue(a: StartAsk, startOn: number, noteStarts: boolean, now: number): boolean {
  if (startOn !== a.n) {
    a.n = startOn;
    a.at = now;
  }
  if (!a.at) return false;
  if (now - a.at > START_ASK_MS) {
    a.at = 0;
    return false;
  }
  if (!noteStarts) return false;
  a.at = 0;
  return true;
}

/** What lets a note on the keyboard start a take that is ready (DrillTake). Pure. */
export interface NoteStartState {
  ready: boolean;
  /** the host holds the take (Toni's line, the gap, a pause) */
  held: boolean;
  /** the take starts BY ITSELF (a flowing take counts in on its own) */
  autoGo: boolean;
  /** the last take heard no input at all and was not counted: it will not start by itself again (once per mount) */
  silent: boolean;
  /** anything else that blocks the start: a brief page, a missing keyboard, a timing check, a drum or piano question, theory help, an untimed item */
  blocked: boolean;
}
/**
 * A note starts the take unless the take starts by itself. After a SILENT take it does not: the by-itself start fired once for
 * this take and never fires again, so "autoGo" there means "nothing will ever start it" (owner 2026-12-17: hands on the keys, no
 * count-in, notes never registered) — the note is the start, as the screen's own line ("check the connection and try again") says.
 */
export function noteStartsTake(s: NoteStartState): boolean {
  return s.ready && !s.held && !s.blocked && (!s.autoGo || s.silent);
}

