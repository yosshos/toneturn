// Take traces on this device (SPEC-PRACTICE-INTELLIGENCE §2.4, P1 shadow mode): one compact record per judged take
// (engine/drills/tendency.ts), the newest MAX kept, for calibration and later the long-term model; exportable as JSON for
// calibration sessions (a calibration account uploads them: cloud/calibUpload.ts). Also the queue of per-take detail
// rows waiting for the server (engine/takeDetail.ts).

import type { TakeTrace } from '../engine/drills/tendency';
import type { DiagResult, DiagSite, Wv, WvN } from '../engine/diagnose';
import type { TakeDetail } from '../engine/takeDetail';
import type { StopRecord } from '../engine/takes/stopped';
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
/** One step of the serialised writes may take at most this long (2026-12-13): a device write that never answers must not
 *  hold every later take, the upload queue and the upload's own bookkeeping behind it for the page's life. */
export const STEP_MS = 15_000;
/** Run `f` after the writes before it, never longer than STEP_MS; never rejects (the cache keeps what it changed). */
function step(f: () => Promise<void>): Promise<unknown> {
  chain = chain
    .then(() => {
      const h: { t?: ReturnType<typeof setTimeout> } = {};
      return Promise.race([f(), new Promise<void>((res) => (h.t = setTimeout(res, STEP_MS)))]).finally(() => clearTimeout(h.t));
    })
    .catch(() => {});
  return chain;
}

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
  return step(async () => {
    const cur = await loadTraces();
    const cutoff = new Date(Date.parse(t.at) - KEEP_DAYS * 86_400_000).toISOString();
    const next = trimNoteLogs([...cur.filter((x) => x.at >= cutoff), t]);
    cache = next.length > MAX ? next.slice(next.length - MAX) : next;
    await kv.set('list', cache);
  });
}

/** SPEC-FINGERING §3.4: change one kept trace (the slip mark's Undo removes its label). Serialised with the writes. */
export function patchTrace(at: string, id: string, fn: (t: TakeTrace) => TakeTrace): Promise<unknown> {
  return step(async () => {
    const cur = await loadTraces();
    const k = cur.findIndex((t) => t.at === at && t.id === id);
    if (k < 0) return;
    cache = cur.map((t, i) => (i === k ? fn(t) : t));
    await kv.set('list', cache);
  });
}

/** All kept traces as a JSON text (calibration sessions; the owner's export), with the diagnosis traces. */
export async function exportTraces(): Promise<string> {
  return JSON.stringify({ v: 1, exported: new Date().toISOString(), traces: await loadTraces(), diag: await loadDiagTraces(), stops: await loadStops() });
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
  return step(async () => {
    const cur = await loadDiagTraces();
    const cutoff = new Date(Date.parse(t.at) - KEEP_DAYS * 86_400_000).toISOString();
    const next = [...cur.filter((x) => x.at >= cutoff), t];
    diagCache = next.length > DIAG_MAX ? next.slice(next.length - DIAG_MAX) : next;
    await kv.set('diag', diagCache);
  });
}
/** §9.3: the calibration label on a kept diagnosis record. */
export function labelDiagTrace(at: string, id: string, label: 'right' | 'wrong'): Promise<unknown> {
  return step(async () => {
    const cur = await loadDiagTraces();
    diagCache = cur.map((t) => (t.at === at && t.id === id ? withLabel(t, label) : t));
    await kv.set('diag', diagCache);
  });
}
/** §9.3: the label written on whichever of `wv` / `wvN` the trace carries. Pure. */
export function withLabel<T extends { wv?: Wv; wvN?: WvN }>(t: T, label: 'right' | 'wrong'): T {
  return { ...t, ...(t.wv ? { wv: { ...t.wv, label } } : {}), ...(t.wvN ? { wvN: { ...t.wvN, label } } : {}) };
}

// ───────────────────────────── stopped takes (docs/SPEC-STOPPED-TAKES.md rule 1) ─────────────────────────────
// A list of their own: nothing that reads takes reads it, so a stopped take can never pass for a full one. A calibration
// account's also go up (the trace of kind `stopped`, the detail row with `d.st`).

/** The newest stopped takes kept (with their notes: up to ~8 KB each). */
export const STOPS_MAX = 500;
let stopCache: StopRecord[] | null = null;
export async function loadStops(): Promise<StopRecord[]> {
  if (stopCache) return stopCache;
  stopCache = (await kv.get<StopRecord[]>('stops')) ?? [];
  return stopCache;
}
/** Keep one stopped take (serialised with the take traces; the oldest drop beyond STOPS_MAX and KEEP_DAYS). */
export function recordStop(t: StopRecord): Promise<unknown> {
  return step(async () => {
    const cutoff = new Date(Date.parse(t.at) - KEEP_DAYS * 86_400_000).toISOString();
    stopCache = [...(await loadStops()).filter((x) => x.at >= cutoff), t].slice(-STOPS_MAX);
    await kv.set('stops', stopCache);
  });
}

// ───────────────────────────── per-take detail: the upload queue (engine/takeDetail.ts) ─────────────────────────────
// Unlike the traces (kept here for the timing model), a detail row is only waiting for the server: it leaves the queue
// once the server took it (cloud/calibUpload.ts syncTakeDetails). Offline / signed out it waits, bounded.

/** The most rows waiting (the oldest drop first) and the oldest kept (the server keeps 180 days too). */
export const DETAIL_QUEUE_MAX = 1500;
export const DETAIL_KEEP_DAYS = 180;
let detailCache: TakeDetail[] | null = null;
/** A detail row's key on the device and on the server: kind, item and time. */
export const detailKey = (t: Pick<TakeDetail, 'k' | 'id' | 'at'>): string => `${t.k}|${t.id}|${t.at}`;

export async function pendingDetails(): Promise<TakeDetail[]> {
  if (detailCache) return detailCache;
  detailCache = (await kv.get<TakeDetail[]>('detail')) ?? [];
  return detailCache;
}

/** The queue with one more row: no repeat key, none older than the keep window, at most `max` (oldest drop). Pure. */
export function withQueued(cur: readonly TakeDetail[], t: TakeDetail, max = DETAIL_QUEUE_MAX, keepDays = DETAIL_KEEP_DAYS): TakeDetail[] {
  const cutoff = new Date(Date.parse(t.at) - keepDays * 86_400_000).toISOString();
  const k = detailKey(t);
  const next = [...cur.filter((x) => x.at >= cutoff && detailKey(x) !== k), t];
  return next.length > max ? next.slice(next.length - max) : next;
}

/** Queue one take's detail (serialised with the trace writes; never throws). */
export function queueDetail(t: TakeDetail | null): Promise<unknown> {
  if (!t) return chain;
  return step(async () => {
    detailCache = withQueued(await pendingDetails(), t);
    await kv.set('detail', detailCache);
  });
}

/** The server took these rows: they leave the queue. */
export function dropDetails(keys: ReadonlySet<string>): Promise<unknown> {
  if (!keys.size) return chain;
  return step(async () => {
    detailCache = (await pendingDetails()).filter((x) => !keys.has(detailKey(x)));
    await kv.set('detail', detailCache);
  });
}

/** Tests / the fresh start. */
export async function clearTraces(): Promise<void> {
  cache = [];
  diagCache = [];
  detailCache = [];
  stopCache = [];
  await kv.set('stops', []);
  await kv.set('list', []);
  await kv.set('diag', []);
  await kv.set('detail', []);
}
