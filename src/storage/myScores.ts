// SPEC-MYSONG-IMPORT §4.1 (P2): an imported score lives in its own record, not inside the piece list. The list
// (`toneturn-pieces`, key 'all') is rewritten after every take; with scores of up to 2.5 MB inside it, every take would
// rewrite them all. Here each score is one record keyed by the piece id, written once (and again only when it changes),
// beside the file as picked (`originals`: the backup's source, and "import a fixed file" later).
// Owner 2026-12-09 (answer 1): the score still syncs to the learner's own account (cloud/pieceSync.ts, owner-only);
// this is only where the device keeps it.

import type { Piece } from '../engine/piece/score';

/** The file as the learner picked it. */
export interface ScoreOriginal {
  id: string;
  name: string;
  type: string;
  bytes: Uint8Array;
}

export interface ScoreRecords {
  getScore(id: string): Promise<Piece | undefined>;
  putScore(id: string, p: Piece): Promise<void>;
  getOriginal(id: string): Promise<ScoreOriginal | undefined>;
  putOriginal(o: ScoreOriginal): Promise<void>;
  /** The score and the original of these pieces. */
  remove(ids: readonly string[]): Promise<void>;
}

const SCORES_DB = 'toneturn-myscores';
const STORES = ['scores', 'originals'] as const;
type StoreName = (typeof STORES)[number];

export function memoryScoreRecords(): ScoreRecords {
  const m: Record<StoreName, Map<string, unknown>> = { scores: new Map(), originals: new Map() };
  return {
    getScore: async (id) => structuredClone(m.scores.get(id)) as Piece | undefined,
    putScore: async (id, p) => void m.scores.set(id, structuredClone(p)),
    getOriginal: async (id) => structuredClone(m.originals.get(id)) as ScoreOriginal | undefined,
    putOriginal: async (o) => void m.originals.set(o.id, structuredClone(o)),
    remove: async (ids) => ids.forEach((id) => (m.scores.delete(id), m.originals.delete(id))),
  };
}

/** The device's database: a real version and onupgradeneeded (a later version adds stores without losing these). */
export function deviceScoreRecords(): ScoreRecords {
  let dbp: Promise<IDBDatabase> | null = null;
  const open = () =>
    (dbp ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(SCORES_DB, 1);
      req.onupgradeneeded = () => {
        for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  const run = async <T,>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const r = fn(db.transaction(store, mode).objectStore(store));
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  };
  return {
    getScore: (id) => run<Piece | undefined>('scores', 'readonly', (s) => s.get(id) as IDBRequest<Piece | undefined>),
    putScore: async (id, p) => void (await run('scores', 'readwrite', (s) => s.put(p, id))),
    getOriginal: (id) => run<ScoreOriginal | undefined>('originals', 'readonly', (s) => s.get(id) as IDBRequest<ScoreOriginal | undefined>),
    putOriginal: async (o) => void (await run('originals', 'readwrite', (s) => s.put(o, o.id))),
    remove: async (ids) => {
      if (!ids.length) return;
      const db = await open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([...STORES], 'readwrite');
        for (const id of ids) for (const st of STORES) tx.objectStore(st).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
  };
}

let records: ScoreRecords | null = null;
export const scoreRecords = (): ScoreRecords =>
  (records ??= (() => {
    try {
      return typeof indexedDB !== 'undefined' ? deviceScoreRecords() : memoryScoreRecords();
    } catch {
      return memoryScoreRecords();
    }
  })());
/** Tests: a fresh store. */
export const _setScoreRecords = (r: ScoreRecords | null): void => void (records = r);

// ───────────────────── persistent storage (§4.5: Safari may evict an uninstalled site's data) ─────────────────────

const PERSIST_KEY = 'toneturn-persist-notice';
/** Ask the browser to keep this site's data (on import). True when kept; false when refused (the one-time notice). */
export async function requestPersist(nav: { storage?: { persisted?: () => Promise<boolean>; persist?: () => Promise<boolean> } } | undefined = typeof navigator !== 'undefined' ? navigator : undefined): Promise<boolean | null> {
  const st = nav?.storage;
  if (!st?.persist) return null;
  try {
    if (st.persisted && (await st.persisted())) return true;
    const ok = await st.persist();
    if (!ok) {
      try {
        if (!localStorage.getItem(PERSIST_KEY)) localStorage.setItem(PERSIST_KEY, 'due');
      } catch {
        /* blocked storage: no notice */
      }
    }
    return ok;
  } catch {
    return null;
  }
}
/** The notice "install or back up" is due (persistence was refused and the notice not yet shown). */
export function persistNoticeDue(): boolean {
  try {
    return localStorage.getItem(PERSIST_KEY) === 'due';
  } catch {
    return false;
  }
}
/** Shown once: never again. */
export function persistNoticeShown(): void {
  try {
    localStorage.setItem(PERSIST_KEY, 'shown');
  } catch {
    /* ignore */
  }
}
