// SPEC-PRACTICE-CAPTURE §3 / §4 / §8: the practice capture's own database, 'toneturn-capture' — kept apart from My
// recordings (its budget, its fresh-start rules) so "delete all" is one deleteDatabase. Sessions, takes (the record
// without audio), PCM chunks keyed [takeId, seq] (5 s of 16-bit mono each), meta. Also: usage, the cap, the export
// (a store-only zip built file by file, part by part — never the whole archive in memory). On this device only: no
// network of any kind here (tests/practiceCapture.test.ts reads this file to check).

import { ZipStream } from '../engine/zip';
import { capPlan, CAPTURE_CAP, roomBytes, sessionAlign, wavHeader, type Anchor } from '../speech/practiceCaptureMath';

export const CAPTURE_DB = 'toneturn-capture';

export interface CaptureDevice {
  micId: string;
  micLabel: string;
  midiDevice: string;
  sampleRate: number;
}

export interface CaptureSession {
  id: string;
  startedAt: string;
  /** Date.now() of the last take's end (the 20-minute rule). */
  lastAt: number;
  device: CaptureDevice;
  takes: string[];
  /** PCM bytes of its takes (frames × 2). */
  bytes: number;
  align?: { lagMs: number | null; mad: number | null; n: number; aligned: boolean };
}

export type BlankKind = 'click' | 'band' | 'live' | 'toni' | 'speech';

export interface CaptureMidiEvent {
  perf: number;
  raw: [number, number, number];
  /** The note after Settings → octave (note on / off only). */
  note?: number;
}

export interface CaptureScore {
  screen: 'drill' | 'wait' | 'rubato';
  kind: string;
  itemId?: string;
  pieceId?: string;
  libId?: string;
  stage?: string;
  pre?: string;
  hand?: 'R' | 'L';
  from?: number;
  to?: number;
  bpm?: number;
  key?: string;
  zeroPerf?: number;
  latencyMs: number;
  outcome?: { acc?: number; verdict?: string; stops?: number };
}

export type CaptureEnded = 'done' | 'aborted' | 'hidden' | 'lost-midi';

export interface CaptureTake {
  id: string;
  sessionId: string;
  startedAt: string;
  durationMs: number;
  audio: {
    sr: number;
    frames: number;
    chunks: number;
    /** performance.now() ms of sample 0, by the anchors. */
    frame0Perf: number;
    /** The context frame of sample 0. */
    frame0: number;
    anchors: Anchor[];
    baseLatency: number;
    outputLatency: number;
    trackLatency?: number;
    /** [frame from sample 0, frames lost]. */
    gaps: [number, number][];
  };
  midi: { device: string; octave: number; pedalInvert: boolean; events: CaptureMidiEvent[] };
  score: CaptureScore;
  device: { micId: string; micLabel: string; sampleRate: number; headphones: boolean; audioOutput: string | null; midiSound: boolean; ua: string };
  blanks: { kind: BlankKind; from: number; to: number }[];
  /** The app's output envelope, 20 Hz from appOutRmsStart (perf ms): byte = round(255 · min(1, √rms)). */
  appOutRms?: Uint8Array;
  appOutRmsStart?: number;
  align?: { lagMs: number; peakRatio: number; nOn: number; aligned?: boolean };
  ended: CaptureEnded;
}

export type PutResult = { ok: true } | { ok: false; reason: 'quota' | 'error' };

export interface CaptureStore {
  sessions(): Promise<CaptureSession[]>;
  putSession(s: CaptureSession): Promise<PutResult>;
  takes(): Promise<CaptureTake[]>;
  take(id: string): Promise<CaptureTake | null>;
  putTake(t: CaptureTake): Promise<PutResult>;
  putPcm(takeId: string, seq: number, data: ArrayBuffer): Promise<PutResult>;
  pcm(takeId: string, seq: number): Promise<ArrayBuffer | null>;
  deleteTake(id: string): Promise<void>;
  deleteSession(id: string): Promise<void>;
  /** Everything, the database itself (idb: deleteDatabase). */
  deleteAll(): Promise<void>;
}

// ───────────────────────────── memory (tests) ─────────────────────────────

/** In-memory store with an optional byte quota on PCM (as memoryRecordingStore). */
export function memoryCaptureStore(quota = Infinity): CaptureStore {
  const sessions = new Map<string, CaptureSession>();
  const takes = new Map<string, CaptureTake>();
  const pcm = new Map<string, ArrayBuffer>();
  const k = (t: string, s: number) => `${t}\u0000${s}`;
  const used = () => [...pcm.values()].reduce((a, b) => a + b.byteLength, 0);
  const clone = <T,>(x: T): T => structuredClone(x);
  return {
    sessions: async () => [...sessions.values()].map(clone),
    putSession: async (s) => (sessions.set(s.id, clone(s)), { ok: true }),
    takes: async () => [...takes.values()].map(clone),
    take: async (id) => (takes.has(id) ? clone(takes.get(id)!) : null),
    putTake: async (t) => (takes.set(t.id, clone(t)), { ok: true }),
    putPcm: async (t, s, d) => {
      if (used() - (pcm.get(k(t, s))?.byteLength ?? 0) + d.byteLength > quota) return { ok: false, reason: 'quota' };
      pcm.set(k(t, s), d.slice(0));
      return { ok: true };
    },
    pcm: async (t, s) => pcm.get(k(t, s))?.slice(0) ?? null,
    deleteTake: async (id) => {
      takes.delete(id);
      for (const key of [...pcm.keys()]) if (key.startsWith(`${id}\u0000`)) pcm.delete(key);
    },
    deleteSession: async (id) => {
      for (const t of [...takes.values()]) if (t.sessionId === id) {
        takes.delete(t.id);
        for (const key of [...pcm.keys()]) if (key.startsWith(`${t.id}\u0000`)) pcm.delete(key);
      }
      sessions.delete(id);
    },
    deleteAll: async () => {
      sessions.clear();
      takes.clear();
      pcm.clear();
    },
  };
}

// ───────────────────────────── IndexedDB ─────────────────────────────

const isQuota = (e: unknown) => {
  const n = (e as { name?: string } | null)?.name ?? '';
  return n === 'QuotaExceededError' || n === 'NS_ERROR_DOM_QUOTA_REACHED';
};

export function indexedCaptureStore(dbName = CAPTURE_DB): CaptureStore {
  let dbp: Promise<IDBDatabase | null> | null = null;
  const open = () =>
    (dbp ??= new Promise((resolve) => {
      try {
        const req = indexedDB.open(dbName, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('takes')) db.createObjectStore('takes', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('pcm')) db.createObjectStore('pcm', { keyPath: ['takeId', 'seq'] });
          if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
        };
        req.onsuccess = () => {
          const db = req.result;
          // another tab deleting the database: let it go
          db.onversionchange = () => {
            db.close();
            dbp = null;
          };
          resolve(db);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    }));
  const run = <T,>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<{ ok: true; v: T | undefined } | { ok: false; reason: 'quota' | 'error' }> =>
    open().then(
      (db) =>
        new Promise((resolve) => {
          if (!db) return resolve({ ok: false, reason: 'error' });
          let v: T | undefined;
          try {
            const tx = db.transaction(store, mode);
            const r = fn(tx.objectStore(store));
            if (r) r.onsuccess = () => (v = r.result);
            tx.oncomplete = () => resolve({ ok: true, v });
            tx.onerror = () => resolve({ ok: false, reason: isQuota(tx.error) ? 'quota' : 'error' });
            tx.onabort = () => resolve({ ok: false, reason: isQuota(tx.error) ? 'quota' : 'error' });
          } catch (e) {
            resolve({ ok: false, reason: isQuota(e) ? 'quota' : 'error' });
          }
        }),
    );
  const put = async (store: string, v: unknown): Promise<PutResult> => {
    const r = await run(store, 'readwrite', (s) => s.put(v));
    return r.ok ? { ok: true } : r;
  };
  const all = async <T,>(store: string): Promise<T[]> => {
    const r = await run<T[]>(store, 'readonly', (s) => s.getAll() as IDBRequest<T[]>);
    return r.ok ? (r.v ?? []) : [];
  };
  const pcmRange = (takeId: string) => IDBKeyRange.bound([takeId, 0], [takeId, Number.MAX_SAFE_INTEGER]);
  return {
    sessions: () => all<CaptureSession>('sessions'),
    putSession: (s) => put('sessions', s),
    takes: () => all<CaptureTake>('takes'),
    take: async (id) => {
      const r = await run<CaptureTake>('takes', 'readonly', (s) => s.get(id) as IDBRequest<CaptureTake>);
      return r.ok ? (r.v ?? null) : null;
    },
    putTake: (t) => put('takes', t),
    putPcm: (takeId, seq, data) => put('pcm', { takeId, seq, data }),
    pcm: async (takeId, seq) => {
      const r = await run<{ data: ArrayBuffer }>('pcm', 'readonly', (s) => s.get([takeId, seq]) as IDBRequest<{ data: ArrayBuffer }>);
      return r.ok ? (r.v?.data ?? null) : null;
    },
    deleteTake: async (id) => {
      await run('pcm', 'readwrite', (s) => void s.delete(pcmRange(id)));
      await run('takes', 'readwrite', (s) => void s.delete(id));
    },
    deleteSession: async (id) => {
      const ts = (await all<CaptureTake>('takes')).filter((t) => t.sessionId === id);
      for (const t of ts) {
        await run('pcm', 'readwrite', (s) => void s.delete(pcmRange(t.id)));
        await run('takes', 'readwrite', (s) => void s.delete(t.id));
      }
      await run('sessions', 'readwrite', (s) => void s.delete(id));
    },
    deleteAll: async () => {
      const db = await (dbp ?? Promise.resolve(null));
      db?.close();
      dbp = null;
      await new Promise<void>((res) => {
        try {
          const r = indexedDB.deleteDatabase(dbName);
          r.onsuccess = r.onerror = r.onblocked = () => res();
        } catch {
          res();
        }
        setTimeout(res, 2000);
      });
    },
  };
}

// ───────────────────────────── usage, the cap ─────────────────────────────

export interface CaptureUsage {
  bytes: number;
  hours: number;
  sessions: number;
  takes: number;
}

/** Usage by the takes' frame counts (frames × 2 bytes) — the blobs are never scanned. */
export async function captureUsage(store: CaptureStore): Promise<CaptureUsage> {
  const [ss, ts] = await Promise.all([store.sessions(), store.takes()]);
  let bytes = 0;
  let sec = 0;
  for (const t of ts) {
    bytes += t.audio.frames * 2;
    sec += t.audio.sr ? t.audio.frames / t.audio.sr : 0;
  }
  return { bytes, hours: sec / 3600, sessions: ss.length, takes: ts.length };
}

/** Before a take: delete whole sessions, oldest first, until half an hour fits under the cap (never the open one). */
export async function makeRoom(store: CaptureStore, openId: string | null, sr: number, cap = CAPTURE_CAP): Promise<string[]> {
  const [ss, ts] = await Promise.all([store.sessions(), store.takes()]);
  const bytesOf = new Map<string, number>();
  for (const t of ts) bytesOf.set(t.sessionId, (bytesOf.get(t.sessionId) ?? 0) + t.audio.frames * 2);
  const plan = capPlan(
    ss.map((s) => ({ id: s.id, startedAt: s.startedAt, bytes: bytesOf.get(s.id) ?? 0 })),
    openId,
    cap,
    roomBytes(sr),
  );
  for (const id of plan) await store.deleteSession(id);
  return plan;
}

/** The session's alignment from its takes (§2 c). */
export function sessionAlignOf(takes: readonly CaptureTake[]): CaptureSession['align'] {
  return sessionAlign(takes.filter((t) => t.align?.aligned).map((t) => t.align!.lagMs));
}

// ───────────────────────────── export (§8) ─────────────────────────────

export const EXPORT_FORMAT = 'toneturn-practice-capture';
const pad = (n: number) => String(n).padStart(2, '0');
export const exportName = (d: Date) => `practice-capture-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.zip`;

/** A take's JSON for the harness: no audio; MIDI events and blanks also in seconds from sample 0 of its WAV. */
export function takeJson(t: CaptureTake): Record<string, unknown> {
  const s0 = t.audio.frame0Perf;
  const sec = (perf: number) => Math.round(((perf - s0) / 1000) * 1e6) / 1e6;
  const { appOutRms, appOutRmsStart, ...rest } = t;
  return {
    ...rest,
    midi: { ...t.midi, events: t.midi.events.map((e) => ({ ...e, t: sec(e.perf) })) },
    blanks: t.blanks.map((b) => ({ kind: b.kind, from: sec(b.from), to: sec(b.to), fromPerf: b.from, toPerf: b.to })),
    ...(appOutRms ? { appOutRms: { hz: 20, t0: sec(appOutRmsStart ?? s0), startPerf: appOutRmsStart ?? s0, scale: 'byte = 255 * min(1, sqrt(rms))', values: Array.from(appOutRms) } } : {}),
  };
}

/**
 * The zip: manifest.json, then per session session.json and each take's WAV + JSON. Takes are read chunk by chunk
 * from the store (one 5 s chunk in memory at a time); `only` limits it to some sessions.
 */
export async function buildExport(store: CaptureStore, o: { app: string; now?: Date; only?: readonly string[] } = { app: '' }): Promise<{ name: string; blob: Blob; takes: number }> {
  const now = o.now ?? new Date();
  const [ss0, ts] = await Promise.all([store.sessions(), store.takes()]);
  const ss = ss0.filter((s) => !o.only || o.only.includes(s.id)).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const z = new ZipStream();
  const enc = new TextEncoder();
  const json = (v: unknown) => enc.encode(JSON.stringify(v, null, 1));
  const byS = new Map<string, CaptureTake[]>();
  for (const t of ts) byS.set(t.sessionId, [...(byS.get(t.sessionId) ?? []), t]);
  let n = 0;
  const manifest = { format: EXPORT_FORMAT, version: 1, app: o.app, exportedAt: now.toISOString(), sessions: [] as { id: string; startedAt: string; takes: number; aligned: boolean }[] };
  for (const s of ss) {
    const takes = (byS.get(s.id) ?? []).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    const align = sessionAlignOf(takes);
    manifest.sessions.push({ id: s.id, startedAt: s.startedAt, takes: takes.length, aligned: !!align?.aligned });
    z.file(`sessions/${s.id}/session.json`, json({ id: s.id, startedAt: s.startedAt, device: s.device, align, takes: takes.map((t) => t.id) }));
    for (const t of takes) {
      z.begin(`sessions/${s.id}/${t.id}.wav`, new Date(t.startedAt));
      z.write(wavHeader(t.audio.sr, t.audio.frames));
      let left = t.audio.frames * 2;
      for (let seq = 0; seq < t.audio.chunks && left > 0; seq++) {
        const b = await store.pcm(t.id, seq);
        if (!b) continue;
        const u = new Uint8Array(b, 0, Math.min(b.byteLength, left));
        left -= u.length;
        z.write(u);
      }
      // a missing chunk (deleted mid-export, a failed write): silence keeps the header's length true
      while (left > 0) {
        const fill = new Uint8Array(Math.min(left, 1 << 20));
        left -= fill.length;
        z.write(fill);
      }
      z.end();
      z.file(`sessions/${s.id}/${t.id}.json`, json(takeJson(t)));
      n++;
    }
  }
  z.file('manifest.json', json(manifest));
  return { name: exportName(now), blob: z.finish(), takes: n };
}
