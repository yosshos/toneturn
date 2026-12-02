// SPEC-BADGES §2.3: the queue of `toneturn_badge_facts_put` writes. The store's writers call `queueFacts` after their
// section resolves, with the cache values they wrote; a sender (cloud/badgeFacts.ts, installed when signed in) sends
// them in one batch, retried. The queue need not survive a reload: the reconcile after each pull re-sends anything
// lost. Signed out there is no sender, so nothing leaves the device and the cache is the whole store.

import { isServerOnlyFact, type BadgeFact, type BadgeFacts } from '../engine/badgeFacts';

type Sender = (rows: BadgeFacts) => Promise<{ refused: string[] } | null>;

let pending: BadgeFacts = {};
let sender: Sender | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight: Promise<void> | null = null;
let failures = 0;

/** Queue the given cache values (server-only keys are never put). */
export function queueFacts(facts: BadgeFacts | undefined, keys: readonly string[]): void {
  if (!facts || !keys.length) return;
  let added = false;
  for (const k of keys) {
    const f: BadgeFact | undefined = facts[k];
    if (!f || isServerOnlyFact(k)) continue;
    pending[k] = f;
    added = true;
  }
  if (added) schedule(0);
}

/** The queued rows (tests). */
export const pendingFacts = (): BadgeFacts => ({ ...pending });

function schedule(ms: number): void {
  if (!sender || timer) return;
  timer = setTimeout(() => {
    timer = null;
    void flushFacts();
  }, ms);
}

/** Send what is queued now (one batch). A failure keeps the rows and retries with a growing delay. */
export async function flushFacts(): Promise<void> {
  if (inFlight) return inFlight;
  if (!sender || !Object.keys(pending).length) return;
  const batch = pending;
  pending = {};
  const s = sender;
  inFlight = (async () => {
    try {
      await s(batch);
      failures = 0;
    } catch {
      // keep the rows (a newer queued value of a key wins over the failed one)
      pending = { ...batch, ...pending };
      failures += 1;
      schedule(Math.min(300_000, 2000 * 2 ** Math.min(failures, 8)));
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** Install (signed in) or remove (signed out) the sender. */
export function setFactsSender(s: Sender | null): void {
  sender = s;
  if (!s) {
    if (timer) clearTimeout(timer);
    timer = null;
    return;
  }
  if (Object.keys(pending).length) schedule(0);
}

/** Sign-out / fresh start: drop the queue. */
export function clearFactsQueue(): void {
  pending = {};
  failures = 0;
}
