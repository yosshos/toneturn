// SPEC-MYSONG-IMPORT P2 (§4.1, §4.5): an import's score lives in its own record (toneturn-myscores), not inside the
// piece list; pieces saved by an older build move there once, losing nothing; a delete takes the score, the original
// and the piece's local title entries with it.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { _resetScoreCache, _setStoredRows, _storedRows, deletePieces, loadPieces, savePieces, type StoredPiece } from '../src/storage/pieceStore';
import { _setScoreRecords, memoryScoreRecords, persistNoticeDue, requestPersist, type ScoreRecords } from '../src/storage/myScores';
import { pieceTitle, rememberPieceTitle } from '../src/storage/pieceTitles';
import { _resetSubjects, noteSubject, subjectsOf } from '../src/storage/sessionSubjects';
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

const piece = (title: string): Piece => ({ title, beats: 4, beatType: 4, fifths: 0, tempo: 90, bars: [{ number: '1', beats: 4, notes: [{ midi: 60, start: 0, dur: 1, hand: 'R' }] }] }) as unknown as Piece;
const plan = { log: [] } as unknown as StoredPiece['plan'];
const own = (id: string, title: string): StoredPiece => ({ id, piece: piece(title), plan, addedAt: '2026-12-01T10:00:00.000Z', minutes: {} });
const lib = (id: string): StoredPiece => ({ ...own(id, 'Minuet'), libId: 'bach-minuet' });

let rec: ScoreRecords;
beforeEach(async () => {
  rec = memoryScoreRecords();
  _setScoreRecords(rec);
  _resetScoreCache();
  _resetSubjects();
  (localStorage as unknown as MemStorage).clear();
  await _setStoredRows([]);
});

describe('per-score storage', () => {
  it('migrates a pre-P2 own upload: the score moves to its own record, the list keeps the plan, nothing is lost', async () => {
    const old = own('a1', 'My Tune');
    const minutes = { '2026-12-02': 12 };
    // as an older build stored it: the score inside the list, no origin
    await _setStoredRows([{ ...old, minutes }, lib('lib-1')]);
    const ps = await loadPieces();
    expect(ps.map((x) => x.id).sort()).toEqual(['a1', 'lib-1']);
    const a = ps.find((x) => x.id === 'a1')!;
    expect(a.piece.title).toBe('My Tune');
    expect(a.minutes).toEqual(minutes);
    expect(a.origin).toBe('import');
    const rows = await _storedRows();
    expect(rows.find((r) => r.id === 'a1')!.piece).toBeUndefined();
    expect(rows.find((r) => r.id === 'a1')!.origin).toBe('import');
    // a library piece keeps its score in the list (unchanged)
    expect(rows.find((r) => r.id === 'lib-1')!.piece).toBeDefined();
    expect((await rec.getScore('a1'))!.title).toBe('My Tune');
    // a fresh start of the app reads the same pieces back
    _resetScoreCache();
    expect((await loadPieces()).find((x) => x.id === 'a1')!.piece.title).toBe('My Tune');
  });

  it('a save after a take does not write the unchanged score again', async () => {
    await savePieces([own('a1', 'Tune')]);
    const spy = vi.spyOn(rec, 'putScore');
    const [a] = await loadPieces();
    await savePieces([{ ...a, minutes: { '2026-12-03': 5 } }]);
    expect(spy).not.toHaveBeenCalled();
    await savePieces([{ ...a, piece: piece('Tune (fixed)') }]);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('a row whose score is missing on this device is kept in the list, not dropped', async () => {
    await _setStoredRows([{ id: 'x', plan, addedAt: '2026-12-01T00:00:00.000Z', minutes: {}, origin: 'import' }]);
    expect(await loadPieces()).toEqual([]);
    await savePieces([own('b', 'Other')]);
    expect((await _storedRows()).map((r) => r.id).sort()).toEqual(['b', 'x']);
  });

  it('a teacher-assigned section stays in the list (not an import)', async () => {
    const t: StoredPiece = { ...own('t1', 'Assigned'), assigned: { id: 'as', scoreId: 's', from: 0, to: 3 } };
    await savePieces([t]);
    expect((await _storedRows())[0].piece).toBeDefined();
    expect((await loadPieces())[0].origin).toBeUndefined();
  });
});

describe('delete', () => {
  it('removes the score, the original and the local title entries', async () => {
    const a = own('a1', 'Blue Tune');
    await savePieces([a, own('a2', 'Other Tune')]);
    await rec.putOriginal({ id: 'a1', name: 'blue.musicxml', type: 'application/xml', bytes: new Uint8Array([1, 2]) });
    rememberPieceTitle('a1', { en: 'Blue Tune', he: 'Blue Tune' });
    rememberPieceTitle('a2', { en: 'Other Tune', he: 'Other Tune' });
    noteSubject('s1', { en: 'Blue Tune', he: 'Blue Tune' });
    noteSubject('s1', { en: 'Scales', he: 'סולמות' });
    noteSubject('s2', { en: 'Blue Tune', he: 'Blue Tune' });
    noteSubject('s3', { en: 'Other Tune', he: 'Other Tune' });
    await deletePieces([{ id: a.id, key: pieceSyncKey(a), addedAt: a.addedAt }]);
    expect((await loadPieces()).map((x) => x.id)).toEqual(['a2']);
    expect(await rec.getScore('a1')).toBeUndefined();
    expect(await rec.getOriginal('a1')).toBeUndefined();
    expect(pieceTitle('a1', 'en')).toBeUndefined();
    expect(pieceTitle('a2', 'en')).toBe('Other Tune');
    expect(subjectsOf('s1').map((x) => x.en)).toEqual(['Scales']);
    expect(subjectsOf('s2')).toEqual([]);
    expect(subjectsOf('s3').map((x) => x.en)).toEqual(['Other Tune']);
  });
});

describe('persistent storage', () => {
  it('asks once; a refusal makes the one-time notice due', async () => {
    expect(await requestPersist({ storage: { persisted: async () => true, persist: async () => false } })).toBe(true);
    expect(persistNoticeDue()).toBe(false);
    expect(await requestPersist({ storage: { persisted: async () => false, persist: async () => false } })).toBe(false);
    expect(persistNoticeDue()).toBe(true);
    expect(await requestPersist({})).toBeNull();
  });
});
