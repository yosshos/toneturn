// Owner 2026-12-04 (the Minuet in G in the piece coach): "the cursor still jumps in an ugly way; in the no-tempo stage
// it is not in sync with what I play and lags behind". The cursor's place is pure (engine/piece/scoreCursor.ts): these
// check it on the real Minuet (repeats expanded, two staves, ties, chords) against a drawn-like geometry whose
// noteheads are not spaced by time.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { layoutPiece, type LayoutBar } from '../src/engine/piece/layout';
import { barAt, CARRY_MS, carriedBeat, cursorPos, followTop, scoreFitWidth, type ScoreGeometry } from '../src/engine/piece/scoreCursor';
import { waitGroups } from '../src/ui/WaitMode';

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
const minuet = parseMusicXml(src('src/content/library/minuet-g-anh114.musicxml'));

/** A geometry as ScoreView draws it: `perLine` bars a system; heads placed by event order (not by time), as VexFlow does. */
function geometry(bars: LayoutBar[], perLine: number): ScoreGeometry {
  const W = 900;
  const geo: ScoreGeometry = { bars: [], width: W, height: Math.ceil(bars.length / perLine) * 230 + 20 };
  bars.forEach((b, i) => {
    const sys = Math.floor(i / perLine);
    const k = i % perLine;
    const w = (W - 20) / perLine;
    const x = 10 + k * w;
    const noteX0 = x + (k === 0 ? 80 : 12);
    const ats = [...new Set([...b.hands.R, ...b.hands.L, ...(b.hands2?.R ?? []), ...(b.hands2?.L ?? [])].map((e) => e.at))].sort((p, q) => p - q);
    // uneven: each head a fixed step on from the last (a quarter and a sixteenth get the same room)
    const step = (x + w - 14 - noteX0) / Math.max(1, ats.length);
    const anchors = ats.map((at, j) => ({ at, x: (noteX0 + 6 + j * step) / W }));
    geo.bars.push({ x0: noteX0 / W, x1: (x + w) / W, y0: 10 + sys * 230, y1: 10 + sys * 230 + 200, sys, anchors });
  });
  return geo;
}

describe('the Minuet as the coach shows it', () => {
  const bars = layoutPiece(minuet);
  it('has its repeats played out, two staves and chords (the cases the cursor must handle)', () => {
    expect(minuet.bars.length).toBeGreaterThan(32);
    expect(minuet.notes.some((n) => n.hand === 'L')).toBe(true);
    expect(bars.every((b, i) => Math.abs(b.beats - minuet.bars[i].beats) < 1e-9)).toBe(true);
  });

  for (const perLine of [1, 2, 4]) {
    const geo = geometry(bars, perLine);
    it(`wait mode (${perLine} bar a line): the cursor stands on the notehead of each onset still to play`, () => {
      for (const [from, to] of [[0, 3], [4, 7], [8, 15], [16, minuet.bars.length - 1]]) {
        for (const hand of [undefined, 'R', 'L'] as const) {
          const t0 = minuet.bars[from].start;
          for (const g of waitGroups(minuet, from, to, hand)) {
            const beat = g.at + t0;
            const bar = barAt(minuet.bars, beat);
            const anchor = geo.bars[bar].anchors!.find((a) => Math.abs(a.at - (beat - minuet.bars[bar].start)) < 1e-6);
            expect(anchor, `bar ${bar + 1} onset ${beat}`).toBeTruthy();
            const c = cursorPos(geo, bars, beat)!;
            expect(c.left / 100).toBeCloseTo(anchor!.x, 9);
            expect(c.sys).toBe(geo.bars[bar].sys);
          }
        }
      }
    });

    it(`timed (${perLine} bar a line): a glide with no hop at a bar line, a clean start on a new system`, () => {
      const end = minuet.bars[minuet.bars.length - 1];
      const total = end.start + end.beats;
      let prev = cursorPos(geo, bars, 0)!;
      let maxStep = 0;
      for (let t = 1 / 64; t < total - 1e-9; t += 1 / 64) {
        const c = cursorPos(geo, bars, t)!;
        if (c.sys !== prev.sys) {
          // a new system: the cursor starts on that system's first bar's first head
          const bar = barAt(minuet.bars, t);
          expect(c.sys).toBe(prev.sys + 1);
          expect(c.left / 100).toBeLessThanOrEqual(geo.bars[bar].anchors![0].x + 1e-9);
        } else {
          // never backwards inside a system; small, even steps (a 64th of a beat)
          expect(c.left).toBeGreaterThanOrEqual(prev.left - 1e-9);
          maxStep = Math.max(maxStep, c.left - prev.left);
        }
        prev = c;
      }
      // the largest step across a 64th note: well under a notehead's room (it was a hop to the next head at each bar line)
      expect(maxStep).toBeLessThan(perLine === 1 ? 4 : 2.5);
    });
  }

  it('the last note of a bar glides on to the next bar’s first head on the same system (not to the bar line)', () => {
    const geo = geometry(bars, 4);
    const b0 = minuet.bars[0];
    const justBefore = cursorPos(geo, bars, b0.start + b0.beats - 1e-6)!;
    const downbeat = cursorPos(geo, bars, minuet.bars[1].start)!;
    expect(downbeat.left / 100).toBeCloseTo(geo.bars[1].anchors![0].x, 9);
    expect(Math.abs(justBefore.left - downbeat.left)).toBeLessThan(1e-3);
  });

  it('at a system break the bar runs to its end, then the next system starts on its first head', () => {
    const geo = geometry(bars, 2);
    const b1 = minuet.bars[1];
    const atEnd = cursorPos(geo, bars, b1.start + b1.beats - 1e-6)!;
    expect(atEnd.left / 100).toBeCloseTo(geo.bars[1].x1, 4);
    const next = cursorPos(geo, bars, minuet.bars[2].start)!;
    expect(next.sys).toBe(1);
    expect(next.left / 100).toBeCloseTo(geo.bars[2].anchors![0].x, 9);
  });
});

describe('a bar without heads drawn yet, a whole-bar note', () => {
  it('runs from the bar’s start to its end', () => {
    const geo: ScoreGeometry = { width: 100, height: 100, bars: [{ x0: 0.1, x1: 0.5, y0: 0, y1: 50, sys: 0 }] };
    expect(cursorPos(geo, [{ beats: 4 }], 0)!.left).toBeCloseTo(10);
    expect(cursorPos(geo, [{ beats: 4 }], 2)!.left).toBeCloseTo(30);
  });
});

describe('the timed take between two frames', () => {
  it('carries the beat by the time since the report, at most a frame or two', () => {
    const at = { beat: 3, t: 1000 };
    expect(carriedBeat(at, 1000, 60)).toBe(3);
    expect(carriedBeat(at, 1016, 60)).toBeCloseTo(3.016, 6);
    // a take that stopped reporting (the last note held): the cursor stays on it, it does not creep on
    expect(carriedBeat(at, 3000, 60)).toBeCloseTo(3 + CARRY_MS / 1000, 6);
    expect(CARRY_MS).toBeLessThanOrEqual(40);
    expect(carriedBeat(null, 3000, 60)).toBeNull();
  });
  it('the bar of a beat', () => {
    expect(barAt(minuet.bars, -1)).toBe(-1);
    expect(barAt(minuet.bars, 0)).toBe(0);
    expect(barAt(minuet.bars, minuet.bars[1].start)).toBe(1);
    expect(barAt(minuet.bars, 1e6)).toBe(minuet.bars.length - 1);
  });
});

describe('wiring', () => {
  it('wait mode moves the cursor through the score’s frame loop, not React state; marks are painted, not redrawn', () => {
    const p = src('src/ui/Pieces.tsx');
    expect(p).toMatch(/cursorSource=\{untimed && wait \? waitSource : cursorSource\}/);
    expect(p).toMatch(/waitBeat\.current = b === null \? null : b \+ fromStart\.current/);
    const sv = src('src/ui/ScoreView.tsx');
    // the drawing does not depend on the marks (a redraw per note played was the lag)
    // (the one staff renderer's display options — no time signature, grand, clef, the card look, labels — may redraw; marks never)
    const deps = /\}, \[piece, from, last, perLine, octaveClef, units, repeats([^\]]*)\]\);/.exec(sv);
    expect(deps).not.toBeNull();
    expect(deps![1]).not.toMatch(/mark|live|played/i);
    expect(sv).not.toMatch(/sn\.setStyle\(\{ fillStyle: MARK/);
    expect(sv).toMatch(/paint\(n, 'data-mark', marks\)/);
    // (2026-12-13: the notehead only — every stem stays ink, as on the drills' staff)
    expect(src('src/path.css')).toMatch(/\[data-mark='ok'\] > \.vf-notehead > path:first-of-type/);
  });
});

describe('two systems in view (owner 2026-12-04: the next line, both hands, read ahead)', () => {
  // the piece coach's drawing: 4 bars a line = 900 units wide, a grand staff system 200 high, 230 apart
  const grand = { widthU: 900, pitchU: 230, sysU: 200, systems: 3 };
  it('a low desktop box: narrowed until two whole grand-staff systems fit', () => {
    const w = scoreFitWidth({ ...grand, boxW: 820, availH: 390 })!;
    expect(w).toBeLessThan(820);
    expect((230 + 200 + 20) * (w / 900) + 8).toBeLessThanOrEqual(390 + 1);
  });
  it('never smaller than a 7 px staff gap', () => {
    const w = scoreFitWidth({ ...grand, boxW: 820, availH: 200 })!;
    expect((10 * w) / 900).toBeCloseTo(7, 0);
  });
  it('a box tall enough keeps the full width; one system has nothing to fit', () => {
    expect(scoreFitWidth({ ...grand, boxW: 600, availH: 600 })).toBeNull();
    expect(scoreFitWidth({ ...grand, systems: 1, boxW: 820, availH: 200 })).toBeNull();
  });
  it('a phone keeps 9 px heads: no shrinking unless both systems then fit (review B2)', () => {
    const phone = { widthU: 300, pitchU: 230, sysU: 200, systems: 8, minGapPx: 9, whole: true };
    // 390×844 (box 358 × 388): two systems would need a 7.5 px gap — the score keeps its size
    expect(scoreFitWidth({ ...phone, boxW: 358, availH: 388 })).toBeNull();
    // 360×740 and 320×640: the same
    expect(scoreFitWidth({ ...phone, boxW: 340, availH: 0.46 * 740 })).toBeNull();
    expect(scoreFitWidth({ ...phone, boxW: 300, availH: 0.46 * 640 })).toBeNull();
    // a tall phone box where both fit at 9 px or more: narrowed, never below 9 px
    const w = scoreFitWidth({ ...phone, boxW: 400, availH: 470 })!;
    expect((10 * w) / 300).toBeGreaterThanOrEqual(9);
    expect((230 + 200 + 20) * (w / 300) + 8).toBeLessThanOrEqual(470 + 1);
  });
  it('a phone box lower than one system: narrowed until the system being played fits whole, both staves (2026-12-09, 320x568)', () => {
    const phone = { widthU: 300, pitchU: 230, sysU: 200, systems: 8, minGapPx: 9, whole: true };
    const w = scoreFitWidth({ ...phone, boxW: 290, availH: 160 })!;
    expect(w).toBeLessThan(290);
    expect((200 + 20) * (w / 300) + 8).toBeLessThanOrEqual(160 + 1);
    // never below a 5 px staff gap
    expect((10 * scoreFitWidth({ ...phone, boxW: 290, availH: 60 })!) / 300).toBeCloseTo(5, 0);
  });
  it('wiring: only the piece coach asks for it, never the sung staff', () => {
    expect(src('src/ui/Pieces.tsx')).toMatch(/\n\s+fitNext\r?\n/);
    expect(src('src/ui/SungStaff.tsx')).not.toMatch(/fitNext/);
    expect(src('src/ui/ScoreView.tsx')).toMatch(/fitNext !== true \|\| sung\) return setFitW\(null\)/);
  });
});

// Owner 2026-12-23 (Czerny Op. 599 No. 89, bars 1-8 on two lines, both in view: at bar 5 the sheet slid 297 px).
describe('the sheet moves only for what is not in view (followTop)', () => {
  const geo = geometry(layoutPiece(minuet).slice(0, 32), 4);
  const LINE = 230;
  /** Scrolls while the cursor goes through these systems, the box holding `lines` whole lines. */
  const run = (order: number[], lastBar: number, lines: number, start = 2) => {
    const view = { top: start, h: lines * LINE, pxPerUnit: 1 };
    const max = geo.height - view.h;
    const moves: number[] = [];
    for (const sys of order) {
      const y = followTop(geo, sys, lastBar, view);
      if (y === null) continue;
      const top = Math.max(0, Math.min(max, y - 8));
      if (top !== view.top) moves.push(top);
      view.top = top;
    }
    return moves;
  };
  it('a two-line part in a two-line box: no movement, the first time, on the repeat and on a jump back', () => {
    expect(run([0, 1], 7, 2)).toEqual([]);
    expect(run([0, 1, 0, 1], 7, 2)).toEqual([]);
    // the part further down the piece: bars 17-24
    expect(run([4, 5, 4, 5], 23, 2, 4 * LINE + 2)).toEqual([]);
  });
  it("a wide take's box ends a hair above the next line (ScoreView: 8 px): its whole lines are in view all the same", () => {
    // as drawn on a 1371 px laptop: each line down to the next, 146 px a line on screen
    const P = 230;
    const k = 292 / P;
    const wide: ScoreGeometry = { ...geo, height: 8 * P, bars: geo.bars.map((b) => ({ ...b, y0: b.sys * P + 4, y1: b.sys * P + 4 + P - 6 })), fit: { above: 0, apart: 0, below: 0 } };
    const view = { top: 0, h: 2 * P * k - 8, pxPerUnit: k };
    expect(followTop(wide, 0, 7, view)).toBeNull();
    expect(followTop(wide, 1, 7, view)).toBeNull();
    expect(followTop(wide, 1, 11, view)).toBeCloseTo((P + 4) * k, 3);
  });
  it('a longer part follows a whole line at a time and stops when its last line is in view', () => {
    expect(run([0, 1, 2, 3], 15, 2)).toEqual([LINE + 2, 2 * LINE + 2]);
    expect(run([0, 1, 2, 3, 4, 5, 6, 7], 31, 3)).toHaveLength(5);
  });
  it('a jump back to a line out of view brings it back', () => {
    expect(run([0, 1, 2, 0], 15, 2).at(-1)).toBeLessThanOrEqual(2);
  });
  it('a one-line box goes line by line; a part inside one line never moves', () => {
    expect(run([0, 1, 2], 11, 1)).toEqual([LINE + 2, 2 * LINE + 2]);
    expect(run([0], 3, 1)).toEqual([]);
  });
});
