// SPEC-EAR-SUNG-CHORD §3.2.4: the sung staff's "drawn" signal, latched. The staff can report before the host starts
// waiting (VexFlow cached: drawn a microtask after the question renders), so the last ready id is kept; a wait for that
// id returns at once ('latched', no sleep). Otherwise the wait races the signal against a sleep (1.5 s by default) on
// the host's own clock (the controller's Clock, or abortableSleep in Vocal). An id of another question never resolves
// a wait. Aborting the signal rejects the wait and drops its registration.

import { Cancelled } from './adapters';

export type StaffWait = 'latched' | 'signal' | 'timeout';

export const STAFF_WAIT_MS = 1500;

export interface StaffLatch {
  /** Stores id as the last ready id and resolves every pending wait(id). */
  signal(id: string): void;
  wait(id: string, abort: AbortSignal, sleep: (ms: number, s: AbortSignal) => Promise<void>, ms?: number): Promise<StaffWait>;
}

export function createStaffLatch(): StaffLatch {
  let last: string | null = null;
  const pending = new Map<string, Set<() => void>>();
  return {
    signal(id) {
      last = id;
      const set = pending.get(id);
      if (!set) return;
      pending.delete(id);
      for (const resolve of set) resolve();
    },
    wait(id, abort, sleep, ms = STAFF_WAIT_MS) {
      if (last === id) return Promise.resolve('latched');
      last = null; // another question's signal is stale from here on
      if (abort.aborted) return Promise.reject(new Cancelled());
      // the sleep is stopped when the signal wins, and when the host aborts
      const inner = new AbortController();
      const onAbort = () => inner.abort();
      abort.addEventListener('abort', onAbort, { once: true });
      let fire!: () => void;
      const signalled = new Promise<StaffWait>((r) => (fire = () => r('signal')));
      const set = pending.get(id) ?? new Set<() => void>();
      set.add(fire);
      pending.set(id, set);
      const cleanup = () => {
        abort.removeEventListener('abort', onAbort);
        set.delete(fire);
        if (!set.size && pending.get(id) === set) pending.delete(id);
      };
      const slept = sleep(ms, inner.signal).then((): StaffWait => 'timeout');
      return Promise.race([signalled, slept]).then(
        (how) => {
          cleanup();
          if (how === 'signal') inner.abort();
          return how;
        },
        (e: unknown) => {
          cleanup();
          throw e;
        },
      );
    },
  };
}

/** A setTimeout that rejects (Cancelled) when the signal aborts: Vocal's sleep (it has no Clock). */
export function abortableSleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Cancelled());
    const onAbort = () => {
      clearTimeout(t);
      reject(new Cancelled());
    };
    const t = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}
