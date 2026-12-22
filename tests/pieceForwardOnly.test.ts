// Owner 2026-12-21 (SPEC-PIECE, Repeats): the score is written out in PLAYING order, so across a repeat the take and the
// cursor only ever move forward — never back to the start of the repeat in the middle of a take. Swept over every piano
// library piece with a jump: the take's notes, the bar the cursor is in, and the cursor's place on the drawing (four bars
// a system, a notehead per onset), with the repeats and, on a full run, without them.
import { describe, expect, it, vi } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { repeatJumps, withoutRepeats } from '../src/engine/piece/repeats';
import { barAt, cursorPos, type ScoreGeometry } from '../src/engine/piece/scoreCursor';
import { chunkDrill } from '../src/engine/piece/toDrill';
import type { Piece } from '../src/engine/piece/score';
vi.setConfig({ testTimeout: 300_000 });

const PER_LINE = 4;
function drawn(p: Piece): ScoreGeometry {
  return {
    width: 1,
    height: 100 * Math.ceil(p.bars.length / PER_LINE),
    bars: p.bars.map((b, i) => {
      const x0 = (i % PER_LINE) / PER_LINE;
      const sys = Math.floor(i / PER_LINE);
      const ats = [...new Set(p.notes.map((n) => n.start - b.start).filter((at) => at > -1e-6 && at < b.beats - 1e-6))].sort((a, z) => a - z);
      return { x0, x1: x0 + 1 / PER_LINE, y0: sys * 100, y1: sys * 100 + 80, sys, anchors: ats.map((at) => ({ at, x: x0 + (0.9 * at) / b.beats / PER_LINE + 0.01 })) };
    }),
  };
}

/** Every step backwards of one take over bars from..to, as the screen follows it (Pieces.tsx: take beat + the passage's start). */
function backwards(p: Piece, from: number, to: number): string[] {
  const bad: string[] = [];
  const drill = chunkDrill(p, 'fw', from, to, 80);
  const geo = drawn(p);
  const start = p.bars[from].start;
  for (let i = 1; i < drill.notes.length; i++) if (drill.notes[i].beat < drill.notes[i - 1].beat - 1e-6) bad.push(`take note ${i} of ${from}-${to} is earlier than the one before`);
  let bar = -1;
  let sys = -1;
  let left = -1;
  for (let b = 0; b < drill.beats - 1e-6; b += 0.125) {
    const k = barAt(p.bars, start + b);
    const c = cursorPos(geo, p.bars, start + b)!;
    if (k < bar || k < from || k > to) bad.push(`bar ${k} after ${bar} at beat ${b} of ${from}-${to}`);
    if (c.sys < sys || (c.sys === sys && c.left < left - 1e-6)) bad.push(`cursor back at beat ${b} of ${from}-${to}: system ${c.sys} x ${c.left} after system ${sys} x ${left}`);
    [bar, sys, left] = [k, c.sys, c.left];
  }
  return bad;
}

describe('across a written-out repeat the take and the cursor only move forward', () => {
  it('every piano library piece with a jump: each passage over a jump, and the full run with and without the repeats', async () => {
    const bad: string[] = [];
    let jumps = 0;
    for (const item of libraryFor('piano')) {
      const p = await loadLibraryPiece(item);
      const backs = repeatJumps(p).filter((j) => j.back);
      if (!backs.length) continue;
      const n = p.bars.length;
      const found: string[] = [];
      for (const j of repeatJumps(p)) {
        jumps++;
        found.push(...backwards(p, Math.max(0, j.at - 1), Math.min(n - 1, j.at + 2)));
      }
      found.push(...backwards(p, 0, n - 1));
      const nr = withoutRepeats(p);
      if (nr) found.push(...backwards(nr.piece, 0, nr.piece.bars.length - 1));
      bad.push(...found.slice(0, 3).map((x) => `${item.id}: ${x}`));
    }
    expect(jumps).toBeGreaterThan(20);
    expect(bad.slice(0, 20)).toEqual([]);
  });
});
