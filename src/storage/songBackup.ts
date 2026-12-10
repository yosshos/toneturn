// SPEC-MYSONG-IMPORT §4.5 (P2): "Back up my songs". One file the learner keeps (`.7sense-backup`): a zip (stored, not
// compressed: scores and audio barely shrink) of a manifest (the imports' plans, the recordings' details), each
// import's score and the file as picked, and each recording's audio. Restoring it joins the plans (mergeStoredPiece)
// and adds what this device lacks; it never replaces a newer plan and never deletes. A local file only: the app never
// uploads it. Never lose progress: Safari may clear an uninstalled site's storage.

import type { Piece } from '../engine/piece/score';
import { mergeStoredPiece } from '../engine/piece/pieceMerge';
import { isImport, loadPieces, loadPieceTombs, savePieces, type StoredPiece } from './pieceStore';
import { scoreRecords, type ScoreOriginal } from './myScores';
import type { SongMeta, SongStore } from './mySongs';

export const BACKUP_EXT = '.7sense-backup';
const KIND = '7sense-backup';

// ───────────────────────────── a minimal zip (stored entries) ─────────────────────────────

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zip of stored (uncompressed) entries. Pure. */
export function zipStored(files: readonly { name: string; bytes: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.bytes);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true); // UTF-8 names
    h.setUint32(14, crc, true);
    h.setUint32(18, f.bytes.length, true);
    h.setUint32(22, f.bytes.length, true);
    h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, f.bytes);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, f.bytes.length, true);
    c.setUint32(24, f.bytes.length, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + f.bytes.length;
  }
  const cdSize = central.reduce((a, x) => a + x.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, x) => a + x.length, 0));
  let p = 0;
  for (const x of all) out.set(x, (p += x.length) - x.length);
  return out;
}

/** The stored entries of a zip (by the central directory). Throws on anything else (a compressed entry, a bad CRC). */
export function unzipStored(z: Uint8Array): Map<string, Uint8Array> {
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength);
  let e = z.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not-zip');
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const dec = new TextDecoder();
  const out = new Map<string, Uint8Array>();
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('not-zip');
    const method = v.getUint16(p + 10, true);
    const crc = v.getUint32(p + 16, true);
    const size = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true);
    const xl = v.getUint16(p + 30, true);
    const cl = v.getUint16(p + 32, true);
    const lo = v.getUint32(p + 42, true);
    const name = dec.decode(z.subarray(p + 46, p + 46 + nl));
    if (method !== 0) throw new Error('compressed');
    const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
    const bytes = z.slice(start, start + size);
    if (bytes.length !== size || crc32(bytes) !== crc) throw new Error('corrupt');
    out.set(name, bytes);
    p += 46 + nl + xl + cl;
  }
  return out;
}

// ───────────────────────────── the backup ─────────────────────────────

type PieceRow = Omit<StoredPiece, 'piece'>;
interface Manifest {
  kind: typeof KIND;
  v: 1;
  at: string;
  pieces: PieceRow[];
  recordings: SongMeta[];
}

/** The backup file's bytes: every import (plan, score, original) and every recording. */
export async function buildBackup(songs: SongStore, at = new Date().toISOString(), pieces?: StoredPiece[]): Promise<{ bytes: Uint8Array; pieces: number; recordings: number }> {
  const enc = new TextEncoder();
  const files: { name: string; bytes: Uint8Array }[] = [];
  const own = (pieces ?? (await loadPieces())).filter(isImport);
  const rows: PieceRow[] = [];
  for (const sp of own) {
    const { piece, ...row } = sp;
    rows.push(row);
    files.push({ name: `scores/${sp.id}.json`, bytes: enc.encode(JSON.stringify(piece)) });
    const o = await scoreRecords().getOriginal(sp.id).catch(() => undefined);
    if (o) files.push({ name: `originals/${sp.id}`, bytes: o.bytes }, { name: `originals/${sp.id}.json`, bytes: enc.encode(JSON.stringify({ name: o.name, type: o.type })) });
  }
  const metas = await songs.list();
  const recs: SongMeta[] = [];
  for (const m of metas) {
    const s = await songs.get(m.id);
    if (!s) continue;
    recs.push(m);
    files.push({ name: `recordings/${m.id}`, bytes: new Uint8Array(await s.blob.arrayBuffer()) });
  }
  const manifest: Manifest = { kind: KIND, v: 1, at, pieces: rows, recordings: recs };
  return { bytes: zipStored([{ name: 'manifest.json', bytes: enc.encode(JSON.stringify(manifest)) }, ...files]), pieces: rows.length, recordings: recs.length };
}

export interface RestoreResult {
  /** Imports added or joined. */
  pieces: number;
  /** Recordings added (one already here is left as it is). */
  recordings: number;
  /** Pieces deleted on purpose (a tombstone): not brought back. */
  skipped: number;
}

/** Restore a backup file: joins each import's plan with this device's copy, adds what is missing. Throws 'not-backup'. */
export async function restoreBackup(bytes: Uint8Array, songs: SongStore): Promise<RestoreResult> {
  let files: Map<string, Uint8Array>;
  try {
    files = unzipStored(bytes);
  } catch {
    throw new Error('not-backup');
  }
  const dec = new TextDecoder();
  const json = <T,>(name: string): T | null => {
    const b = files.get(name);
    if (!b) return null;
    try {
      return JSON.parse(dec.decode(b)) as T;
    } catch {
      return null;
    }
  };
  const m = json<Manifest>('manifest.json');
  if (!m || m.kind !== KIND || !Array.isArray(m.pieces) || !Array.isArray(m.recordings)) throw new Error('not-backup');
  const have = await loadPieces();
  const dead = new Set((await loadPieceTombs()).map((t) => `${t.id}\n${t.addedAt}`));
  const out: StoredPiece[] = [];
  let skipped = 0;
  for (const row of m.pieces) {
    const piece = json<Piece>(`scores/${row.id}.json`);
    if (!piece || !row.id || !row.plan) continue;
    if (dead.has(`${row.id}\n${row.addedAt}`)) {
      skipped++;
      continue;
    }
    const incoming: StoredPiece = { ...row, piece, origin: 'import' };
    const mine = have.find((x) => x.id === row.id);
    out.push(mine ? { ...mergeStoredPiece(mine, incoming), piece: mine.piece } : incoming);
    const ob = files.get(`originals/${row.id}`);
    const om = json<Pick<ScoreOriginal, 'name' | 'type'>>(`originals/${row.id}.json`);
    if (ob && om && !(await scoreRecords().getOriginal(row.id).catch(() => undefined))) await scoreRecords().putOriginal({ id: row.id, name: om.name, type: om.type, bytes: ob });
  }
  if (out.length) await savePieces(out);
  let recordings = 0;
  for (const meta of m.recordings) {
    const b = files.get(`recordings/${meta.id}`);
    if (!b || !meta.id || (await songs.get(meta.id))) continue;
    const r = await songs.put({ ...meta, blob: new Blob([b as Uint8Array<ArrayBuffer>], { type: meta.type }) });
    if (r.ok) recordings++;
  }
  return { pieces: out.length, recordings, skipped };
}

/** The backup's file name: `7sense-2026-12-10.7sense-backup`. */
export const backupName = (at: Date = new Date()) => `7sense-${at.toISOString().slice(0, 10)}${BACKUP_EXT}`;
