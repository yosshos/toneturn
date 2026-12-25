// Owner 2026-12-03 ("check the wrong-note marks again"; "green on the notes it passed"): a right note off the beat is
// early / late (orange / purple), never the wrong-note pink; the live marks reach the score while the take runs and the
// cursor glides every frame; from memory, the passage shows as a bar split into its measures.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { markOf, scoreTake } from '../src/engine/piece/scoreMarks';
import type { Piece } from '../src/engine/piece/score';
import type { NoteResult } from '../src/engine/drills/types';

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
const nr = (o: Partial<NoteResult> & { pitch?: number }): NoteResult => ({
  exp: { pitch: 67, beat: 0, dur: 1 } as NoteResult['exp'],
  played: o.pitch === undefined ? null : ({ pitch: o.pitch, on: 0, off: null, vel: 80 } as NoteResult['played']),
  dev: o.dev ?? null,
  ok: o.ok ?? false,
});

describe('a note mark says what happened', () => {
  it('right on time is ok', () => expect(markOf(nr({ pitch: 67, dev: 5, ok: true }))).toBe('ok'));
  it('the right note early / late is early / late, not wrong', () => {
    expect(markOf(nr({ pitch: 67, dev: -90 }))).toBe('early');
    expect(markOf(nr({ pitch: 67, dev: 120 }))).toBe('late');
  });
  it('the written note not played (another pitch instead, or nothing) is missed: drawn hollow', () => {
    expect(markOf(nr({ pitch: 66, dev: 0 }))).toBe('missed');
    expect(markOf(nr({}))).toBe('missed');
  });
});

describe('the note played instead / beside (owner: A written, A flat played = A hollow, A flat red; both played = both red)', () => {
  const piece = { bars: [{ start: 0, beats: 3 }], notes: [{ midi: 69, start: 0 }, { midi: 71, start: 1 }] } as unknown as Piece;
  const res = (exp: number, beat: number, o: Partial<NoteResult> & { pitch?: number }): NoteResult => ({ ...nr(o), exp: { pitch: exp, beat, dur: 1 } as NoteResult['exp'] });
  it('A flat instead of A: A hollow, A flat drawn beside it', () => {
    const t = scoreTake(piece, 0, [res(69, 0, { pitch: 68, dev: 0 }), res(71, 1, { pitch: 71, dev: 0, ok: true })]);
    expect(t.marks.get(0)).toBe('missed');
    expect(t.played.get(0)).toEqual([68]);
    expect(t.marks.get(1)).toBe('ok');
  });
  it('A and A flat together: A red (filled), A flat beside it', () => {
    const t = scoreTake(piece, 0, [res(69, 0, { pitch: 69, dev: 0, ok: true }), res(71, 1, { pitch: 71, dev: 0, ok: true })], [{ pitch: 68, beat: 0.02 }]);
    expect(t.marks.get(0)).toBe('wrong');
    expect(t.played.get(0)).toEqual([68]);
    expect(t.marks.get(1)).toBe('ok');
  });
});

describe('wiring', () => {
  it('the coach marks with scoreMarks, live during the take, the cursor read every frame, a passage bar from memory', () => {
    const p = src('src/ui/Pieces.tsx');
    expect(p).toMatch(/scoreTake\(p, from, m\.perNote, m\.extras, untimed\)/);
    expect(p).toMatch(/scoreTake\(p, task\.from, l\.perNote, l\.extras\)/);
    expect(p).toMatch(/setPlayedLive\(/);
    expect(src('src/ui/ScoreView.tsx')).toMatch(/data-played-head/);
    expect(p).toMatch(/cursorSource=\{/);
    expect(p).toMatch(/<PassageBar /);
    const sv = src('src/ui/ScoreView.tsx');
    expect(sv).toMatch(/setAttribute\('data-ni'/);
    expect(sv).toMatch(/requestAnimationFrame\(tick\)/);
  });
});
