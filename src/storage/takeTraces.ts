// Take traces on this device (SPEC-PRACTICE-INTELLIGENCE §2.4, P1 shadow mode): one compact record per judged take
// (engine/drills/tendency.ts), the newest MAX kept, for calibration and later the long-term model. Never synced (the
// long-term buckets will be); exportable as JSON for calibration sessions.

import type { TakeTrace } from '../engine/drills/tendency';
import type { DiagResult, DiagSite, Wv, WvN } from '../engine/diagnose';
import { indexedKV, memoryKV, type KV } from './kv';

/** The newest MAX traces, and none older than KEEP_DAYS (§2.4: 60–90 days on the device). */
const MAX = 3000;
const KEEP_DAYS = 90;
const kv: KV = (() => {
  try {
    return typeof indexedDB !== 'undefined' ? indexedKV('toneturn-traces', 'traces') : memoryKV();
  } catch {
    return memoryKV();
  }
})();
let cache: TakeTrace[] | null = null;
let chain: Promise<unknown> = Promise.resolve();

export async function loadTraces(): Promise<TakeTrace[]> {
  if (cache) return cache;
  cache = (await kv.get<TakeTrace[]>('list')) ?? [];
  return cache;
}

/** SPEC-FINGERING F1: only the newest NOTE_LOG_KEEP traces keep their per-note log (`nl`, ~1–2 KB each) on the device;
 *  the calibration upload sends each trace right after it is kept, long before its log is dropped. */
export const NOTE_LOG_KEEP = 500;

/** The list with the per-note log dropped from all but the newest `keep` traces (the list is oldest first). Pure. */
export function trimNoteLogs(list: TakeTrace[], keep = NOTE_LOG_KEEP): TakeTrace[] {
  const from = list.length - keep;
  if (from <= 0) return list;
  return list.map((t, i) => {
    if (i >= from || !t.nl) return t;
    const { nl: _dropped, ...rest } = t;
    return rest;
  });
}

/** Keep one take's trace (serialised; the oldest drop beyond MAX). */
export function recordTrace(t: TakeTrace | null): Promise<unknown> {
  if (!t) return chain;
  chain = chain
    .then(async () => {
      const cur = await loadTraces();
      const cutoff = new Date(Date.parse(t.at) - KEEP_DAYS * 86_400_000).toISOString();
      const next = trimNoteLogs([...cur.filter((x) => x.at >= cutoff), t]);
      cache = next.length > MAX ? next.slice(next.length - MAX) : next;
      await kv.set('list', cache);
    })
    .catch(() => {});
  return chain;
}

/** SPEC-FINGERING §3.4: change one kept trace (the slip mark's Undo removes its label). Serialised with the writes. */
export function patchTrace(at: string, id: string, fn: (t: TakeTrace) => TakeTrace): Promise<unknown> {
  chain = chain
    .then(async () => {
      const cur = await loadTraces();
      const k = cur.findIndex((t) => t.at === at && t.id === id);
      if (k < 0) return;
      cache = cur.map((t, i) => (i === k ? fn(t) : t));
      await kv.set('list', cache);
    })
    .catch(() => {});
  return chain;
}

/** All kept traces as a JSON text (calibration sessions; the owner's export), with the diagnosis traces. */
export async function exportTraces(): Promise<string> {
  return JSON.stringify({ v: 1, exported: new Date().toISOString(), traces: await loadTraces(), diag: await loadDiagTraces() });
}

// ───────────────────────────── SPEC-DIAGNOSTIC-FEEDBACK §8 ─────────────────────────────

/** v5: a take trace with the diagnosis on it (`wv` a gate pass, `wvN` a near miss); unchanged without one. Pure.
 *  SPEC-SCALE-SWITCHING §4.2: never lowers the version (a diagnosed v6 trace stays v6). */
export function withDiagTrace<T extends TakeTrace>(t: T, r: Pick<DiagResult, 'wv' | 'wvN'> | null | undefined): T {
  if (!r || (!r.wv && !r.wvN)) return t;
  return { ...t, v: Math.max(t.v, 5) as TakeTrace['v'], ...(r.wv ? { wv: r.wv } : {}), ...(r.wvN ? { wvN: r.wvN } : {}) };
}

/** §5.3: a void-class diagnosis (the pools leave it out once voids are live: ui/diagPolicy.ts poolable). */
export const voidClass = (t: Pick<TakeTrace, 'wv'> | null | undefined): boolean => t?.wv?.cls === 'void';

/** §8 / §5.3: the diagnosis record of a take with no take trace (a voice take; the level test, Licks, Encore, Pieces). */
export interface DiagTrace {
  /** 5; 6 = with the drawn line `vy` (SPEC-SCALE-SWITCHING §4.2). */
  v: 5 | 6;
  id: string;
  fam: string;
  at: string;
  src: 'midi' | 'mic';
  /** The call site. */
  site: DiagSite | 'voice';
  wv?: Wv;
  wvN?: WvN;
  /** v6: the drawn line the take played (items with a draw table), so the label review regenerates the take's own line. */
  vy?: number;
}

/** A diagnosis record (§8): v6 with `vy` when the take drew a line, else v5. Pure. */
export function diagTraceOf(o: { id: string; fam: string; at: string; src: 'midi' | 'mic'; site: DiagTrace['site']; vy?: number }, r: Pick<DiagResult, 'wv' | 'wvN'>): DiagTrace {
  return { v: o.vy !== undefined ? 6 : 5, id: o.id, fam: o.fam, at: o.at, src: o.src, site: o.site, ...(r.wv ? { wv: r.wv } : {}), ...(r.wvN ? { wvN: r.wvN } : {}), ...(o.vy !== undefined ? { vy: o.vy } : {}) };
}
const DIAG_MAX = 1000;
let diagCache: DiagTrace[] | null = null;
export async function loadDiagTraces(): Promise<DiagTrace[]> {
  if (diagCache) return diagCache;
  diagCache = (await kv.get<DiagTrace[]>('diag')) ?? [];
  return diagCache;
}
/** Keep one diagnosis record (serialised with the take traces; the oldest drop beyond DIAG_MAX and KEEP_DAYS). */
export function recordDiagTrace(t: DiagTrace | null): Promise<unknown> {
  if (!t || (!t.wv && !t.wvN)) return chain;
  chain = chain
    .then(async () => {
      const cur = await loadDiagTraces();
      const cutoff = new Date(Date.parse(t.at) - KEEP_DAYS * 86_400_000).toISOString();
      const next = [...cur.filter((x) => x.at >= cutoff), t];
      diagCache = next.length > DIAG_MAX ? next.slice(next.length - DIAG_MAX) : next;
      await kv.set('diag', diagCache);
    })
    .catch(() => {});
  return chain;
}
/** §9.3: the calibration label on a kept diagnosis record. */
export function labelDiagTrace(at: string, id: string, label: 'right' | 'wrong'): Promise<unknown> {
  chain = chain
    .then(async () => {
      const cur = await loadDiagTraces();
      diagCache = cur.map((t) => (t.at === at && t.id === id ? withLabel(t, label) : t));
      await kv.set('diag', diagCache);
    })
    .catch(() => {});
  return chain;
}
/** §9.3: the label written on whichever of `wv` / `wvN` the trace carries. Pure. */
export function withLabel<T extends { wv?: Wv; wvN?: WvN }>(t: T, label: 'right' | 'wrong'): T {
  return { ...t, ...(t.wv ? { wv: { ...t.wv, label } } : {}), ...(t.wvN ? { wvN: { ...t.wvN, label } } : {}) };
}

/** Tests / the fresh start. */
export async function clearTraces(): Promise<void> {
  cache = [];
  diagCache = [];
  await kv.set('list', []);
  await kv.set('diag', []);
}
