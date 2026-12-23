// Owner 2026-12-21 (drills, accomp:alberti in C, 33 of 33 notes right, an "almost" card and "try again", no reason): a take that a
// note far off the beat kept from clean says which note, which way and where, and the note is marked on the staff.
// Since 2026-12-23 (SPEC-TAKE-VERDICT, owner) a note at the wrong moment is one error of the take: one in 33 is inside the 95 % and
// the take is clean; two are not. The old measure "One note 110 ms early" is gone with that decision.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { takeWords } from '../src/engine/resultWords';
import { markOf, markWin } from '../src/engine/noteMarks';
import { takeSpots, spotLine } from '../src/engine/drills/takeSpots';
import type { Drill } from '../src/engine/drills/types';

beforeEach(() => setGradeTier(3));
function alberti(): Drill {
  for (const f of catalog()) for (const l of f.levels) for (const s of l.specs) {
    const d = generate({ ...s, key: 0 } as never);
    if (String(d.itemId).startsWith('accomp:alberti:0')) return d;
  }
  throw new Error('no alberti drill');
}
const take = (d: Drill, bpm: number, at: readonly number[], ms: number) =>
  d.notes.map((n, i) => {
    const on = expTimeMs(d, n.beat, bpm) - 30 + (i % 5) * 2 + (at.includes(i) ? ms : 0);
    return { pitch: n.pitch, on, off: on + (n.dur * 60000) / bpm - 20, vel: 70 };
  });

describe('a note far off the beat, every key right', () => {
  const marks = (m: ReturnType<typeof analyzeTake>, way: 'early' | 'late') => m.perNote.flatMap((r, i) => (markOf(r, markWin(m)) === way ? [i] : []));
  it('one in 33 is inside the 95 %: clean, and still marked on the staff', () => {
    const d = alberti();
    const played = take(d, 88, [14], -110);
    const m = analyzeTake(d, 88, played);
    expect([d.notes.length, m.errors!.n, m.errors!.list[0].kind, m.verdict]).toEqual([33, 1, 'time', 'clean']);
    expect(marks(m, 'early')).toEqual([14]);
    expect(spotLine(d, takeSpots(d, m, played, 88).spots, 88)!.en).toMatch(/^Bar 2, beat 4 came \d+ ms early$/);
  });
  it('two are not: "almost", and the line says how many, how many are allowed, which note, which way and where', () => {
    const d = alberti();
    const played = take(d, 88, [14, 20], -110);
    const m = analyzeTake(d, 88, played);
    expect(m.verdict).toBe('almost');
    const w = missWhy(m);
    expect(w.src).toBe('notes');
    expect(w.en).toMatch(/^2 errors, 1 allowed: [A-G][♭♯]? early, bar 2$/);
    expect(w.he).toMatch(/^2 טעויות, מותרת אחת: .* מוקדם, תיבה 2$/);
    // (never the count of right notes, which says nothing about why)
    expect(w.en).not.toMatch(/notes right|of 33/);
    expect(marks(m, 'early')).toEqual([14, 20]);
    expect(takeWords(m).line!.en).toMatch(/^Start with bar 2: [A-G][♭♯]? early$/);
    expect(spotLine(d, takeSpots(d, m, played, 88).spots, 88)!.he).toMatch(/מוקדם ב־\d+ מ״ש/);
  });
  it('late ones say late', () => {
    const d = alberti();
    const m = analyzeTake(d, 88, take(d, 88, [14, 20], 120));
    expect(m.verdict).toBe('almost');
    expect(missWhy(m).en).toMatch(/^2 errors, 1 allowed: [A-G][♭♯]? late, bar 2$/);
    expect(marks(m, 'late')).toEqual([14, 20]);
  });
});
