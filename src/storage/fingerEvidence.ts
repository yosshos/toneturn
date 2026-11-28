// SPEC-FINGERING §2.3 (F1b): the fingering evidence store on this device (IndexedDB, separate from the trace list and
// its per-note log trim): per cell, hand and crossing group, the eligible takes' rows (engine/fingering/evidence.ts).
// Never synced in v1; the flag RESULT lives in the synced fingering store (F7). Also the drum evidence stream (§12.3).

import type { TakeTrace } from '../engine/drills/tendency';
import { addTrace, type EvidenceStore } from '../engine/fingering/evidence';
import { addDrumRows, drumRows, type DrumEvidence } from '../engine/fingering/drums';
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

/** §12.3: the drum evidence stream (orchestrated takes' wrong-pad strokes per cell and site); same retention. */
let drumCache: DrumEvidence | null = null;
export async function loadDrumEvidence(): Promise<DrumEvidence> {
  if (drumCache) return drumCache;
  drumCache = (await kv.get<DrumEvidence>('drum')) ?? {};
  return drumCache;
}
/** Add an orchestrated take's rows (a no-op for a plain take). `wrong` = the slipped strokes' indices. */
export function recordDrumEvidence(t: TakeTrace | null, wrong: number[] = []): Promise<unknown> {
  if (!t || t.vr !== 'O' || !t.cell) return chain;
  chain = chain
    .then(async () => {
      const rows = drumRows(t, wrong);
      if (!rows.length) return;
      drumCache = addDrumRows(await loadDrumEvidence(), t.cell!, rows);
      await kv.set('drum', drumCache);
    })
    .catch(() => {});
  return chain;
}

/** Tests / the fresh start. */
export async function clearEvidence(): Promise<void> {
  cache = {};
  drumCache = {};
  await kv.set('store', {});
  await kv.set('drum', {});
}
