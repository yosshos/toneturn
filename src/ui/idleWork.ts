// Drills perf (cold open, 2026-12-04): work run between frames in small slices, so a long build (generating the drills
// of every played level, the key matrix's shape) never holds the main thread for long. Each slice runs steps until its
// budget is spent (a step itself is small: one generated drill, one matrix cell), then yields to the browser. Not on
// the browser (tests, node): the steps run at once, in order.
//
// Review 1 (S1, S3): no slice while a take / practice screen is on (activity.practiceBusy) or the page is hidden; an
// idle callback's own deadline is kept; without requestIdleCallback (Safari / iOS) the slices are spaced by a timer gap;
// a step that throws is logged and skipped, so the job always reaches its end (onDone). Review 2 (SF2): each distinct
// error is reported (errlog) as well; off the browser (tests) it is thrown, so a bug fails the test. A job whose result
// needs every step (the tier, the line licks) checks that its steps all ran before it keeps anything.

import { practiceBusy } from './activity';
import { reportError } from '../cloud/errlog';

/** Log and report a background error once per distinct message (a page session). */
const seen = new Set<string>();
export function reportBackgroundError(where: string, e: unknown): void {
  const msg = `${where}: ${e instanceof Error ? e.message : String(e)}`;
  if (seen.has(msg)) return;
  seen.add(msg);
  console.error(`[${where}]`, e);
  reportError(e, 'manual');
}

export type Step = () => void;
export interface IdleJob {
  cancel: () => void;
}

type Deadline = { timeRemaining: () => number; didTimeout?: boolean };
type IdleWin = { requestIdleCallback?: (f: (d: Deadline) => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };

/** A slice's budget (ms): well under a frame, so input and paint stay smooth. */
export const SLICE_MS = 8;
/** The gap between timer slices when the browser has no idle callback (Safari / iOS): about a third of the time busy. */
export const TIMER_GAP_MS = 24;
/** The gap between the slices of an urgent job (the screen waits on it): input and paint still get in between. */
export const URGENT_GAP_MS = 4;
/** The wait before looking again while a take is on or the page is hidden. */
export const BUSY_WAIT_MS = 400;

/**
 * Run `steps` in slices between frames; `onDone` after the last. `steps` may be an iterator that yields steps lazily
 * (a step may queue more by being a generator's next item). `urgent`: slices on a timer rather than idle callbacks (the
 * screen is waiting on the result), still yielding after each budget.
 */
export function runSliced(steps: Iterable<Step>, onDone?: () => void, opts: { urgent?: boolean; sliceMs?: number } = {}): IdleJob {
  const it = steps[Symbol.iterator]();
  let cancelled = false;
  /** One step (its generator body included); false at the end. A throwing step is reported and skipped. */
  const runOne = (): boolean => {
    try {
      const r = it.next();
      if (r.done) return false;
      r.value();
    } catch (e) {
      reportBackgroundError('idleWork', e);
    }
    return true;
  };
  const w = (typeof window !== 'undefined' ? window : undefined) as (Window & IdleWin) | undefined;
  if (!w) {
    // off the browser (tests, node): at once, and a throwing step throws
    for (let r = it.next(); !r.done; r = it.next()) r.value();
    onDone?.();
    return { cancel: () => {} };
  }
  const budget = opts.sliceMs ?? SLICE_MS;
  let handle: number | null = null;
  let viaIdle = false;
  const finish = () => {
    if (!cancelled) onDone?.();
  };
  const slice = (d?: Deadline) => {
    handle = null;
    if (cancelled) return;
    if (practiceBusy() || (typeof document !== 'undefined' && document.hidden)) return void schedule(BUSY_WAIT_MS);
    // an idle callback's own deadline (never past the budget); a timed-out one gets a short slice, a timer slice its budget
    const left = d ? d.timeRemaining() : budget;
    if (d && left <= 0 && !d.didTimeout) return void schedule();
    const end = performance.now() + (d ? (left > 0 ? Math.min(budget, left) : Math.min(budget, 4)) : budget);
    do {
      if (!runOne()) return void finish();
    } while (performance.now() < end && !cancelled);
    if (!cancelled) schedule();
  };
  const schedule = (wait?: number) => {
    viaIdle = wait === undefined && !opts.urgent && !!w.requestIdleCallback;
    handle = viaIdle ? w.requestIdleCallback!(slice, { timeout: 1000 }) : window.setTimeout(() => slice(), wait ?? (opts.urgent ? URGENT_GAP_MS : TIMER_GAP_MS));
  };
  schedule();
  return {
    cancel: () => {
      cancelled = true;
      if (handle === null) return;
      if (viaIdle && w.cancelIdleCallback) w.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    },
  };
}
