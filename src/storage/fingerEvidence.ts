// SPEC-FINGERING §2.3 (F1b): the fingering evidence store on this device (IndexedDB, separate from the trace list and
// its per-note log trim): per cell, hand and crossing group, the eligible takes' rows (engine/fingering/evidence.ts).
// Never synced in v1; the flag RESULT lives in the synced fingering store (F7). Also the drum evidence stream (§12.3).

import type { TakeTrace } from '../engine/drills/tendency';
import { addTrace, type EvidenceStore } from '../engine/fingering/evidence';
import { indexedKV, memoryKV, type KV } from './kv';

const kv: KV = (() => {
  try {
    return typeof indexedDB !== 'undefined' ? indexedKV('toneturn-fingering', 'evidence') : memoryKV();
  } catch {
    return memoryKV();
  }
})();
let cache: EvidenceStore | null = null;
let chain: Promise<unknown> = Promise.resolve();

export async function loadEvidence(): Promise<EvidenceStore> {
  if (cache) return cache;
  cache = (await kv.get<EvidenceStore>('store')) ?? {};
  return cache;
}

/** The store as loaded so far (null before the first load): the shadow step reads it synchronously. */
export const evidenceNow = (): EvidenceStore | null => cache;

/** Add one take's rows (serialised; a no-op for a take that is not evidence). */
export function recordFingerEvidence(t: TakeTrace | null): Promise<unknown> {
  if (!t) return chain;
  chain = chain
    .then(async () => {
      const cur = await loadEvidence();
      const next = addTrace(cur, t);
      if (next === cur) return;
      cache = next;
      await kv.set('store', cache);
    })
    .catch(() => {});
  return chain;
}

/** Tests / the fresh start. */
export async function clearEvidence(): Promise<void> {
  cache = {};
  await kv.set('store', {});
}
