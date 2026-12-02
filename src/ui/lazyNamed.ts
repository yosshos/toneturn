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

/** Fetch (and parse) chunks once the page is idle, one at a time so the first screen keeps the main thread. */
export function prefetchOnIdle(loaders: readonly Loader<unknown>[], startDelayMs = 4000): void {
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
      .finally(() => idle(next));
  };
  window.setTimeout(() => idle(next), startDelayMs);
}
