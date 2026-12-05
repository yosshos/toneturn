// React.lazy for named exports, plus idle prefetch (zoom-out D/E: the first paint loads Today only).
import { createElement, lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { loadMini } from '../content/miniStore';

type Loader<M> = () => Promise<M>;

const RELOAD_KEY = 'tt-chunk-reload';

/** A chunk that fails to load is retried once; if it still fails (a stale page after a deploy removed the old
 *  hashed files, without the service worker's copy) the page reloads once per session to pick up the new build.
 *  Any further failure reaches ScreenBoundary, which reports it and offers a way back. */
async function withRetry<M>(load: Loader<M>): Promise<M> {
  try {
    return await load();
  } catch {
    try {
      return await load();
    } catch (e) {
      let reloaded = false;
      try {
        reloaded = sessionStorage.getItem(RELOAD_KEY) === '1';
        if (!reloaded) sessionStorage.setItem(RELOAD_KEY, '1');
      } catch {
        reloaded = true; // no storage: never risk a reload loop
      }
      if (!reloaded && typeof location !== 'undefined') {
        location.reload();
        return new Promise<M>(() => {}); // the reload replaces the page
      }
      throw e;
    }
  }
}

/** `lazy(() => import('./X'))` for a named export, keeping the component's own props. */
export function lazyNamed<
  K extends string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  M extends { [P in K]: ComponentType<any> }>(load: Loader<M>, name: K): LazyExoticComponent<M[K]> {
  // load speed 2: a screen renders once the mini-lessons chunk is in too (its lessons, refreshers, "About" links)
  return lazy(() => Promise.all([withRetry(load), withRetry(loadMini)]).then(([m]) => ({ default: m[name] })));
}

/** lazyNamed for a part drawn over or inside a screen (a sheet, a card, a celebration): it waits in its own
 *  Suspense with nothing shown, so the screen around it never swaps to the skeleton. */
export function lazyInline<
  K extends string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  M extends { [P in K]: ComponentType<any> }>(load: Loader<M>, name: K): M[K] {
  const Lazy = lazyNamed(load, name);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Inline = (props: any) => createElement(Suspense, { fallback: null }, createElement(Lazy, props));
  Inline.displayName = `Inline(${name})`;
  return Inline as unknown as M[K];
}

/** Startup 2026-12-06 (measured: the main chunk runs ~5 s at 4x throttle, so a timer started at boot fired before the
 *  first screen): run `cb` once the first screen (a <main> inside #root) is in the DOM; at most `capMs` later anyway. */
export function afterFirstScreen(cb: () => void, capMs = 15000): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const root = document.getElementById('root');
  const has = () => !!root?.querySelector('main');
  if (!root || has()) {
    cb();
    return;
  }
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    mo.disconnect();
    cb();
  };
  const mo = new MutationObserver(() => {
    if (has()) fire();
  });
  mo.observe(root, { childList: true, subtree: true });
  window.setTimeout(fire, capMs);
}

/** Run `cb` once no long task (>50 ms) has been seen for `quietMs` (at most `capMs`); without the long-task API, after `quietMs`. */
export function whenQuiet(cb: () => void, quietMs = 1000, capMs = 10000): void {
  if (typeof window === 'undefined') return;
  let last = performance.now();
  let po: PerformanceObserver | null = null;
  try {
    po = new PerformanceObserver((l) => {
      for (const e of l.getEntries()) last = Math.max(last, e.startTime + e.duration);
    });
    po.observe({ type: 'longtask', buffered: false });
  } catch {
    po = null;
  }
  const t0 = performance.now();
  const check = () => {
    const now = performance.now();
    if (now - last >= quietMs || now - t0 >= capMs) {
      po?.disconnect();
      cb();
    } else window.setTimeout(check, 250);
  };
  window.setTimeout(check, quietMs);
}

/** Fetch (and parse) chunks once the first screen is up and the main thread is quiet, one at a time, each on idle. */
export function prefetchOnIdle(loaders: readonly Loader<unknown>[], startDelayMs = 1500): void {
  if (typeof window === 'undefined') return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const idle = (cb: () => void) =>
    typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 200);
  const queue = [...loaders];
  const next = () => {
    const load = queue.shift();
    if (!load) return;
    load()
      .catch(() => {})
      .finally(() => whenQuiet(() => idle(next), 300, 3000));
  };
  afterFirstScreen(() => window.setTimeout(() => whenQuiet(() => idle(next)), startDelayMs));
}
