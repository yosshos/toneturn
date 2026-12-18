// Load speed 2: the mini-lessons (src/content/mini/*, ≈2.8 MB of text) load in their own chunk, started at boot
// (main.tsx) in parallel with the first render instead of being parsed before it. Today renders no lesson; every
// place that reads one goes through this module, whose exports have the same names and meaning as minilessons.ts /
// lessonKeys.ts once the chunk is in:
//  - lazy screens wait for it (lazyNamed), App re-renders when it arrives (useMiniLoaded), and a path step / exercise
//    opened in the first moments waits for it before its lesson gate (App.gate);
//  - before it arrives MINI_LESSONS reads as empty and lessonFor as "no lesson".
// The vitest setup (tests/setupMini.ts) loads it before every test file.
import { useSyncExternalStore } from 'react';
import type { MiniLesson } from './miniTypes';
import type { LessonRef } from './lessonKeys';

export type { LessonRef };

type Lessons = typeof import('./minilessons');
type Keys = typeof import('./lessonKeys');
interface Loaded {
  lessons: Lessons;
  keys: Keys;
}

let loaded: Loaded | null = null;
let pending: Promise<Loaded> | null = null;
const subs = new Set<() => void>();

/** Start (or join) loading the mini-lessons chunk. */
export function loadMini(): Promise<Loaded> {
  return (pending ??= Promise.all([import('./minilessons'), import('./lessonKeys')]).then(
    ([lessons, keys]) => {
      loaded = { lessons, keys };
      for (const f of [...subs]) f();
      return loaded;
    },
    (e) => {
      pending = null; // a failed fetch may be retried by the next caller
      throw e;
    },
  ));
}

/** The mini-lessons are in. */
export const miniLoaded = (): boolean => loaded !== null;

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
/** Re-render when the mini-lessons arrive (App, so every lesson lookup below it reads them). */
export function useMiniLoaded(): boolean {
  return useSyncExternalStore(subscribe, miniLoaded, miniLoaded);
}

/** A read-only live view of a record that is filled once the chunk is in (empty before). */
function liveRecord<V>(get: () => Record<string, V> | undefined): Record<string, V> {
  const target: Record<string, V> = {};
  return new Proxy(target, {
    get: (_t, k) => (typeof k === 'string' ? get()?.[k] : undefined),
    has: (_t, k) => typeof k === 'string' && !!get() && k in get()!,
    ownKeys: () => Object.keys(get() ?? {}),
    getOwnPropertyDescriptor: (_t, k) => {
      const r = get();
      if (typeof k !== 'string' || !r || !(k in r)) return undefined;
      return { value: r[k], writable: false, enumerable: true, configurable: true };
    },
    set: () => false,
    deleteProperty: () => false,
    defineProperty: () => false,
  });
}

/** minilessons.MINI_LESSONS (empty until the chunk is in). */
export const MINI_LESSONS: Record<string, MiniLesson> = liveRecord(() => loaded?.lessons.MINI_LESSONS);
/** lessonKeys.lessonFor (null until the chunk is in): the one lesson resolver (SPEC-LESSONS-PASS §2.1). */
export const lessonFor = (item: string, seen?: (lessonId: string) => boolean): LessonRef | null => loaded?.keys.lessonFor(item, seen) ?? null;
/** lessonKeys.teachesOf (empty until the chunk is in). */
export const teachesOf = (item: string): readonly string[] => loaded?.keys.teachesOf(item) ?? [];
/** lessonKeys.conceptLesson (null until the chunk is in). */
export const conceptLesson = (concept: string): LessonRef | null => loaded?.keys.conceptLesson(concept) ?? null;
