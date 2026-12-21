// Owner 2026-12-21 (drills, accomp:alberti in C, 33 of 33 notes right, an "almost" card and "try again", no reason): when every
// note is right and ONE onset far off the beat decides the verdict, the one diagnosis line names what was measured, the bar,
// the beat and the way (early / late), against the grader's own limit (never a restated number) — and the note is marked
// early / late on the staff by the existing mark.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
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
const take = (d: Drill, bpm: number, at: number, ms: number) =>
  d.notes.map((n, i) => {
    const on = expTimeMs(d, n.beat, bpm) - 30 + (i % 5) * 2 + (i === at ? ms : 0);
    return { pitch: n.pitch, on, off: on + (n.dur * 60000) / bpm - 20, vel: 70 };
  });

describe('one far-off onset, every note right', () => {
  it('the line leads with the ms, the bar, the beat and the way, against the limit; the staff marks the note', () => {
    const d = alberti();
    const bpm = 88;
    const played = take(d, bpm, 14, -110);
    const m = analyzeTake(d, bpm, played);
    expect(m.accuracy).toBe(1);
    expect(m.verdict).toBe('almost');
    // (as the grader returns it: the one line, with the staff's first fault not yet read)
    const w = missWhy(m);
    expect(w.src).toBe('factor');
    expect(w.en).toMatch(/^One note \d+ ms early, bar 2 beat 4; aim under \d+ ms$/);
    expect(w.he).toMatch(/צליל אחד \d+ מ״ש מוקדם, תיבה 2 פעמה 4/);
    // the limit is the grader's own (2.5 x the timing SD limit), not a number of this test
    const lim = Number(/aim under (\d+) ms/.exec(w.en)![1]);
    expect(lim).toBe(Math.round(2.5 * m.sdLim!));
    // a notes-right count never leads
    expect(w.en).not.toMatch(/notes right|of 33/);
    // the note is marked early on the staff
    const win = markWin(m);
    expect(m.perNote.map((r) => markOf(r, win))).toContain('early');
    // the staff's spot line (the coach's "again") names the same bar and beat
    const line = spotLine(d, takeSpots(d, m, played, bpm).spots, bpm)!;
    expect(line.en).toMatch(/^Bar 2, beat 4 came \d+ ms early$/);
    expect(line.he).toMatch(/מוקדם ב־\d+ מ״ש/);
    // ...and with that line read (the screen's order) the diagnosis is it: where, how far, which way, in a line
    expect(missWhy({ ...m, mistake: line }).en).toBe(line.en);
  });
  it('a late one says late', () => {
    const d = alberti();
    const m = analyzeTake(d, 88, take(d, 88, 20, 120));
    expect(m.accuracy).toBe(1);
    expect(missWhy(m).en).toMatch(/^One note \d+ ms late, bar \d+ beat \d+; aim under \d+ ms$/);
  });
});
