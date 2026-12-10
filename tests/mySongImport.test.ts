// SPEC-MYSONG-IMPORT P2 (§2): My song's one import button sniffs the picked file (a score goes to the import page,
// audio stays in My song, a PDF or photo gets the export line), and the picked score survives a reload of the import
// page (never lose progress).
import { describe, expect, it, vi } from 'vitest';
import { fileKind } from '../src/ui/ownPieces';
import { clearPendingScore, pendingScore, setPendingScore } from '../src/ui/pendingScore';

class MemStorage {
  m = new Map<string, string>();
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => void this.m.set(k, String(v));
  removeItem = (k: string) => void this.m.delete(k);
  clear = () => this.m.clear();
}
(globalThis as { sessionStorage?: unknown }).sessionStorage = new MemStorage();

describe('one import button', () => {
  it('sniffs by name first, then by type', () => {
    for (const n of ['a.musicxml', 'B.XML', 'c.mxl', 'd.mid', 'e.MIDI']) expect(fileKind(n), n).toBe('score');
    for (const n of ['take.wav', 'memo.m4a', 'song.mp3', 'clip.webm']) expect(fileKind(n), n).toBe('audio');
    for (const n of ['scan.pdf', 'photo.JPG', 'page.heic', 'p.png']) expect(fileKind(n), n).toBe('pdf');
    expect(fileKind('7sense-2026-12-10.7sense-backup')).toBe('backup');
    // a phone that sends a type without a usable name
    expect(fileKind('blob', 'audio/midi')).toBe('score');
    expect(fileKind('blob', 'audio/mpeg')).toBe('audio');
    expect(fileKind('blob', 'image/jpeg')).toBe('pdf');
    expect(fileKind('notes.txt', 'text/plain')).toBe('unknown');
  });
});

describe('the picked score, handed to the import page', () => {
  it('is kept for a reload (sessionStorage) and cleared once started or left', async () => {
    const bytes = new Uint8Array(70_000).map((_, i) => i % 251);
    setPendingScore({ name: 'Étude.mxl', type: 'application/vnd.recordare.musicxml', bytes });
    // a reload: the module's memory is gone, sessionStorage is not
    vi.resetModules();
    const mod = await import('../src/ui/pendingScore');
    const back = mod.pendingScore()!;
    expect(back.name).toBe('Étude.mxl');
    expect([...back.bytes]).toEqual([...bytes]);
    mod.clearPendingScore();
    expect(mod.pendingScore()).toBeNull();
    clearPendingScore();
    expect(pendingScore()).toBeNull();
  });
});
