// SPEC-MYSONG-IMPORT P2 (§4.5): "Back up my songs" round-trips every import (plan, score, original) and every
// recording; restoring joins the plans and never drops what this device has; a deleted piece stays deleted.
import { beforeEach, describe, expect, it } from 'vitest';
import { _resetScoreCache, _setStoredRows, deletePieces, loadPieces, savePieces, type StoredPiece } from '../src/storage/pieceStore';
import { _setScoreRecords, memoryScoreRecords, type ScoreRecords } from '../src/storage/myScores';
import { memorySongStore } from '../src/storage/mySongs';
import { buildBackup, crc32, restoreBackup, unzipStored, zipStored } from '../src/storage/songBackup';
import { pieceSyncKey } from '../src/engine/piece/pieceMerge';
import type { Piece } from '../src/engine/piece/score';

class MemStorage {
  m = new Map<string, string>();
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => void this.m.set(k, String(v));
  removeItem = (k: string) => void this.m.delete(k);
  clear = () => this.m.clear();
}
(globalThis as { localStorage?: unknown }).localStorage = new MemStorage();

const piece = (title: string): Piece => ({ title, beats: 4, beatType: 4, fifths: 0, tempo: 90, bars: [{ number: '1', beats: 4, notes: [{ midi: 64, start: 0, dur: 1, hand: 'R' }] }] }) as unknown as Piece;
const own = (id: string, title: string, minutes: Record<string, number> = {}): StoredPiece => ({ id, piece: piece(title), plan: { log: [] } as unknown as StoredPiece['plan'], addedAt: '2026-12-01T10:00:00.000Z', minutes });

let rec: ScoreRecords;
beforeEach(async () => {
  rec = memoryScoreRecords();
  _setScoreRecords(rec);
  _resetScoreCache();
  await _setStoredRows([]);
});

describe('zip', () => {
  it('round-trips stored entries and checks the CRC', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    const z = zipStored([{ name: 'a.txt', bytes: new Uint8Array([1, 2, 3]) }, { name: 'ש/b', bytes: new Uint8Array([]) }]);
    const m = unzipStored(z);
    expect([...m.keys()]).toEqual(['a.txt', 'ש/b']);
    expect([...m.get('a.txt')!]).toEqual([1, 2, 3]);
    const bad = z.slice();
    bad[30 + 5] ^= 0xff; // a payload byte of a.txt
    expect(() => unzipStored(bad)).toThrow();
  });
});

describe('backup', () => {
  it('restores imports, originals and recordings on an empty device', async () => {
    await savePieces([own('a1', 'Tune One', { '2026-12-02': 9 }), { ...own('lib', 'Minuet'), libId: 'bach-minuet' }]);
    await rec.putOriginal({ id: 'a1', name: 'tune.mxl', type: 'application/vnd.recordare.musicxml', bytes: new Uint8Array([9, 8, 7]) });
    const songs = memorySongStore();
    await songs.put({ id: 'r1', name: 'Band take', addedAt: '2026-12-03T00:00:00.000Z', duration: 3, size: 4, type: 'audio/wav', analysis: null, blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'audio/wav' }) });
    const b = await buildBackup(songs, '2026-12-10T00:00:00.000Z');
    expect(b.pieces).toBe(1); // the library piece is not "my song"
    expect(b.recordings).toBe(1);

    // a new device
    _setScoreRecords((rec = memoryScoreRecords()));
    _resetScoreCache();
    await _setStoredRows([]);
    const songs2 = memorySongStore();
    const r = await restoreBackup(b.bytes, songs2);
    expect(r).toEqual({ pieces: 1, recordings: 1, skipped: 0 });
    const [a] = await loadPieces();
    expect(a.piece.title).toBe('Tune One');
    expect(a.minutes).toEqual({ '2026-12-02': 9 });
    expect([...(await rec.getOriginal('a1'))!.bytes]).toEqual([9, 8, 7]);
    const s = await songs2.get('r1');
    expect(s!.name).toBe('Band take');
    expect([...new Uint8Array(await s!.blob.arrayBuffer())]).toEqual([1, 2, 3, 4]);
    // restoring twice adds nothing twice
    expect((await restoreBackup(b.bytes, songs2)).recordings).toBe(0);
    expect((await loadPieces()).length).toBe(1);
  });

  it('joins with the copy here (never loses the minutes practised since) and keeps a deleted piece deleted', async () => {
    await savePieces([own('a1', 'Tune', { '2026-12-02': 9 }), own('a2', 'Gone')]);
    const b = await buildBackup(memorySongStore());
    const [a1] = (await loadPieces()).filter((x) => x.id === 'a1');
    await savePieces([{ ...a1, minutes: { '2026-12-02': 9, '2026-12-05': 20 } }]);
    const a2 = (await loadPieces()).find((x) => x.id === 'a2')!;
    await deletePieces([{ id: a2.id, key: pieceSyncKey(a2), addedAt: a2.addedAt }]);
    const r = await restoreBackup(b.bytes, memorySongStore());
    expect(r.skipped).toBe(1);
    const ps = await loadPieces();
    expect(ps.map((x) => x.id)).toEqual(['a1']);
    expect(ps[0].minutes).toEqual({ '2026-12-02': 9, '2026-12-05': 20 });
  });

  it('refuses a file that is not a backup', async () => {
    await expect(restoreBackup(new Uint8Array([1, 2, 3]), memorySongStore())).rejects.toThrow('not-backup');
    const z = zipStored([{ name: 'manifest.json', bytes: new TextEncoder().encode('{"kind":"other"}') }]);
    await expect(restoreBackup(z, memorySongStore())).rejects.toThrow('not-backup');
  });
});
