// SPEC-BADGES §2.3: `toneturn_badge_facts` across the player's devices. Puts go only through the RPC
// `toneturn_badge_facts_put(p jsonb)` (the table is select-only for its owner), which returns the refused keys
// (`prefix` | `server-only` | `cap`, all permanent: marked on this device and never retried). After each sync the pull
// pages the owner's rows (dated ≥ PROGRESS_CUTOFF), the store folds them into the cache by the key rules (never a
// replace), and the reconcile re-sends every cache key whose local value beats the server's — except server-only,
// pruned and refused keys. Signed out: nothing runs.

import { supabase } from './cloud';
import { factBeats, factRule, factsSince, isServerOnlyFact, prunedChal, type BadgeFact, type BadgeFacts } from '../engine/badgeFacts';
import { PROGRESS_CUTOFF } from '../storage/progress';
import type { Progress } from '../storage/progress';
import { queueFacts, setFactsSender } from '../storage/factsOutbox';

const PAGE = 500;
const refusedKey = (userId: string) => `toneturn.factsRefused:${userId}`;

type Backend = (fn: 'put' | 'pull', args: Record<string, unknown>) => Promise<unknown>;
let backend: Backend | null = null;
/** Tests answer instead of the server. */
export function setBadgeFactsBackend(b: Backend | null): void {
  backend = b;
}

/** The keys this device marked refused for this account (device-local, kept across reloads). */
export function refusedFacts(userId: string): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(refusedKey(userId)) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}
function markRefused(userId: string, keys: readonly string[]): void {
  if (!keys.length) return;
  const cur = refusedFacts(userId);
  for (const k of keys) cur.add(k);
  try {
    localStorage.setItem(refusedKey(userId), JSON.stringify([...cur].slice(-500)));
  } catch {
    /* ignore */
  }
}
/** Sign-out and the client fresh start forget the refused set. */
export function clearRefusedFacts(userId: string): void {
  try {
    localStorage.removeItem(refusedKey(userId));
  } catch {
    /* ignore */
  }
}

async function putRows(rows: BadgeFacts): Promise<{ refused: string[] }> {
  const p = Object.entries(rows).map(([key, f]) => ({ key, v: f.v, at: f.at }));
  if (!p.length) return { refused: [] };
  let data: unknown;
  if (backend) data = await backend('put', { p });
  else {
    const sb = supabase();
    if (!sb) throw new Error('offline');
    const r = await sb.rpc('toneturn_badge_facts_put', { p });
    if (r.error) throw new Error(r.error.message);
    data = r.data;
  }
  const refused = ((data as { refused?: { key: string }[] } | null)?.refused ?? []).map((x) => x.key).filter((k) => typeof k === 'string');
  return { refused };
}

/** Signed in: install the queue's sender for this account (refusals are marked permanent). Signed out: remove it. */
export function installFactsSender(userId: string | null): void {
  if (!userId) return setFactsSender(null);
  setFactsSender(async (rows) => {
    const skip = refusedFacts(userId);
    const send = Object.fromEntries(Object.entries(rows).filter(([k]) => !skip.has(k) && !isServerOnlyFact(k) && factRule(k)));
    const r = await putRows(send);
    markRefused(userId, r.refused);
    return r;
  });
}

/** The owner's server rows, paged, dated at or after the fresh-start cutoff. */
export async function pullBadgeFacts(): Promise<BadgeFacts | null> {
  const out: BadgeFacts = {};
  for (let from = 0; ; from += PAGE) {
    let page: { key: string; v: number; at: string }[];
    if (backend) page = ((await backend('pull', { from, to: from + PAGE - 1 })) ?? []) as typeof page;
    else {
      const sb = supabase();
      if (!sb) return null;
      const { data, error } = await sb.from('toneturn_badge_facts').select('key,v,at').order('key').range(from, from + PAGE - 1);
      if (error) throw error;
      page = (data ?? []) as typeof page;
    }
    for (const r of page) if (factRule(r.key)) out[r.key] = { v: Number(r.v), at: new Date(r.at).toISOString() };
    if (page.length < PAGE) break;
  }
  return factsSince(out, PROGRESS_CUTOFF);
}

/** The reconcile (pure): the cache keys to re-send — those beating the server's value, minus server-only, pruned and
 *  refused keys. */
export function factsToResend(cache: BadgeFacts | undefined, server: BadgeFacts, refused: ReadonlySet<string>, now: Date): string[] {
  const out: string[] = [];
  for (const [k, f] of Object.entries(cache ?? {})) {
    if (isServerOnlyFact(k) || refused.has(k) || prunedChal(k, cache ?? {}, now)) continue;
    if (factBeats(k, f as BadgeFact, server[k])) out.push(k);
  }
  return out;
}

/**
 * After `syncProgress` / `mergeSynced` (App runSync, signed in): pull, fold into the cache through the store's locked
 * merge (`merge`, which must use `mergeBadgeFacts` and prune), then queue the reconcile. Returns the merged progress or
 * null (offline / signed out). The caller's evaluation after it is `'sync'` (never a card).
 */
export async function syncBadgeFacts(userId: string | null, merge: (server: BadgeFacts) => Promise<Progress>, now = new Date()): Promise<Progress | null> {
  if (!userId) return null;
  installFactsSender(userId);
  const server = await pullBadgeFacts();
  if (!server) return null;
  const p = await merge(server);
  const keys = factsToResend(p.badgeFacts, server, refusedFacts(userId), now);
  queueFacts(p.badgeFacts, keys);
  return p;
}
