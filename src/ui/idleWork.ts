// Drills perf (cold open, 2026-12-04): work run between frames in small slices, so a long build (generating the drills
// of every played level, the key matrix's shape) never holds the main thread for long. Each slice runs steps until its
// budget is spent (a step itself is small: one generated drill, one matrix cell), then yields to the browser. Not on
// the browser (tests, node): the steps run at once, in order.

export type Step = () => void;
export interface IdleJob {
  cancel: () => void;
}

type IdleWin = { requestIdleCallback?: (f: (d: { timeRemaining: () => number }) => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };

/** A slice's budget (ms): well under a frame, so input and paint stay smooth. */
export const SLICE_MS = 8;

/**
 * Run `steps` in slices between frames; `onDone` after the last. `steps` may be an iterator that yields steps lazily
 * (a step may queue more by being a generator's next item). `urgent`: slices on a timer rather than idle callbacks (the
 * screen is waiting on the result), still yielding after each budget.
 */
export function runSliced(steps: Iterable<Step>, onDone?: () => void, opts: { urgent?: boolean; sliceMs?: number } = {}): IdleJob {
  const it = steps[Symbol.iterator]();
  let cancelled = false;
  const w = (typeof window !== 'undefined' ? window : undefined) as (Window & IdleWin) | undefined;
  if (!w) {
    for (let r = it.next(); !r.done; r = it.next()) r.value();
    onDone?.();
    return { cancel: () => {} };
  }
  const budget = opts.sliceMs ?? SLICE_MS;
  let handle: number | null = null;
  let viaIdle = false;
  const slice = () => {
    handle = null;
    if (cancelled) return;
    const end = performance.now() + budget;
    do {
      const r = it.next();
      if (r.done) {
        onDone?.();
        return;
      }
      r.value();
    } while (performance.now() < end && !cancelled);
    if (!cancelled) schedule();
  };
  const schedule = () => {
    viaIdle = !opts.urgent && !!w.requestIdleCallback;
    handle = viaIdle ? w.requestIdleCallback!(slice, { timeout: 500 }) : window.setTimeout(slice, 0);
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
