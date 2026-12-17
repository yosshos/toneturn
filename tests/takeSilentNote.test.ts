// Owner 2026-12-17 (Czerny 599/21): hands on the keys, no count-in, "notes never registered". One real way in, found by the
// real-browser repro: a flowing take (the piece coach's autoGo) that ends SILENT (no input arrived: not graded, not counted, the
// screen says "check the connection and try again") returns to ready. The by-itself start fires once per mount, and a note was
// not allowed to start a take that "starts by itself" - so nothing could start it but the Play button. A note is the start there.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { noteStartsTake, type NoteStartState } from '../src/audio/takeStart';

const base: NoteStartState = { ready: true, held: false, autoGo: false, silent: false, blocked: false };

describe('noteStartsTake', () => {
  it('a ready, free take starts on a note', () => expect(noteStartsTake(base)).toBe(true));
  it('a take that starts by itself does not take the note (the count-in is coming)', () => expect(noteStartsTake({ ...base, autoGo: true })).toBe(false));
  it('after a silent take the note starts it, though the take is a flowing one', () => expect(noteStartsTake({ ...base, autoGo: true, silent: true })).toBe(true));
  it.each([
    ['not ready (counting in or playing)', { ready: false }],
    ['held by the host (Toni, the gap, a pause)', { held: true }],
    ['blocked (brief page, missing keyboard, timing check, question, untimed item)', { blocked: true }],
  ])('never when %s, silent or not', (_n, o) => {
    expect(noteStartsTake({ ...base, ...o })).toBe(false);
    expect(noteStartsTake({ ...base, ...o, autoGo: true, silent: true })).toBe(false);
  });
  it('DrillTake asks this one function', () => {
    const src = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(src).toContain('const noteStarts = noteStartsTake({');
    expect(src).toContain('silent, blocked:');
  });
});
