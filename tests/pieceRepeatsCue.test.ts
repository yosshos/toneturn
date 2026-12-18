// Owner 2026-12-05 (the Minuet in G, "play to bar 21": a repeat in the middle, nothing told him to go back). The piece is
// played out in performance order; the labels name the jump, the score cues it, and the grader expects the repeat.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { hasJump, jumpsIn, passOf, repeatJumps, repeatLabel, repeatStyleFor, segmentsOf } from '../src/engine/piece/repeats';
import { barLabel, chunkDrill } from '../src/engine/piece/toDrill';
import { clickPlan } from '../src/engine/drills/timeline';
import { countInCell } from '../src/ui/PocketMeter';
import { ordEn } from '../src/engine/piece/repeats';
import { repeatBarlines, repeatCueAt } from '../src/engine/piece/repeats';
import { barAt as cursorBar } from '../src/engine/piece/scoreCursor';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
/** A stored piece from before 0.165: no written index, no signs (only the printed numbers). */
const old: Piece = { ...minuet, bars: minuet.bars.map(({ w: _w, rep: _r, ...b }) => b) };

describe('repeats in the played-out Minuet', () => {
  it('64 bars in playing order: two jumps back (after bar 16, after bar 32)', () => {
    expect(minuet.bars).toHaveLength(64);
    for (const p of [minuet, old]) {
      const js = repeatJumps(p);
      expect(js.map((j) => [j.at, j.back, j.toNumber])).toEqual([
        [15, true, '1'],
        [47, true, '17'],
      ]);
      expect(passOf(p, 0)).toBe(1);
      expect(passOf(p, 16)).toBe(2);
      expect(passOf(p, 32)).toBe(1);
      expect(passOf(p, 48)).toBe(2);
    }
  });
  it('the signs written on the bars are kept (start of each half, end of each half)', () => {
    expect(minuet.bars[0].rep?.start).toBe(true);
    expect(minuet.bars[15].rep?.end).toBe(true);
    expect(minuet.bars[32].rep?.start).toBe(true);
  });
  it('a passage across the repeat is named in playing order; a later pass says so — never "bars 13–5"', () => {
    for (const p of [minuet, old]) {
      expect(barLabel(p, 12, 20, 'en')).toBe('bars 13–16, then back to 1–5');
      expect(barLabel(p, 12, 20, 'he')).toBe('תיבות 13–16, ואז חזרה ל־1–5');
      expect(barLabel(p, 16, 19, 'en')).toBe('bars 1–4, 2nd time');
      expect(barLabel(p, 16, 16, 'en')).toBe('bar 1, 2nd time');
      expect(barLabel(p, 0, 3, 'en')).toBe('bars 1–4');
      expect(barLabel(p, 0, 63, 'en')).toBe('bars 1–16, then back to 1–32, then back to 17–32');
      expect(hasJump(p, 12, 15)).toBe(false); // the jump after the passage's last bar is not inside it
      expect(jumpsIn(p, 12, 16)).toHaveLength(1);
      expect(segmentsOf(p, 12, 20)).toEqual([
        { from: 12, to: 15, back: false },
        { from: 16, to: 20, back: true },
      ]);
    }
    expect(repeatLabel(minuet, 0, 3, 'en')).toBeNull();
  });
  it('the grader expects the repeat: a take of bars 13–16 → 1–5 has bar 1’s music after bar 16, not bar 17’s', () => {
    const d = chunkDrill(minuet, 'lib:minuet-g-anh114', 12, 20, 80);
    const b16end = minuet.bars[16].start - minuet.bars[12].start;
    const after = d.notes.filter((n) => n.beat >= b16end - 1e-6 && n.beat < b16end + minuet.bars[16].beats - 1e-6).map((n) => n.pitch).sort();
    const bar1 = minuet.notes.filter((n) => n.bar === 0).map((n) => n.midi).sort();
    const bar17 = minuet.notes.filter((n) => n.bar === 32).map((n) => n.midi).sort();
    expect(after).toEqual(bar1);
    expect(after).not.toEqual(bar17);
  });
  it('policy: words (no signs) at levels 0–2, the written signs from level 3 (and for uploaded scores)', () => {
    expect(repeatStyleFor(0)).toBe('words');
    expect(repeatStyleFor(2)).toBe('words');
    expect(repeatStyleFor(3)).toBe('signs');
    expect(repeatStyleFor(undefined)).toBe('signs');
  });
  it('a piece with no repeats has no jumps and plain labels', () => {
    const plain: Piece = { ...minuet, bars: minuet.bars.slice(0, 16), notes: minuet.notes.filter((n) => n.bar < 16) };
    expect(repeatJumps(plain)).toHaveLength(0);
    expect(barLabel(plain, 0, 15, 'en')).toBe('bars 1–16');
  });
});

describe('the count-in countdown (PocketMeter)', () => {
  const lefts = (meter: number, ci: number) => Array.from({ length: ci }, (_, i) => countInCell(i, meter, ci).left);
  it('one bar, two bars, and before a pickup the short last bar ends on 1', () => {
    expect([1, 2, 3, 4, 11].map(ordEn)).toEqual(['1st', '2nd', '3rd', '4th', '11th']);
    expect(lefts(4, 4)).toEqual([4, 3, 2, 1]);
    expect(lefts(3, 6)).toEqual([3, 2, 1, 3, 2, 1]);
    expect(lefts(3, 5)).toEqual([3, 2, 1, 2, 1]);
    expect(lefts(4, 7)).toEqual([4, 3, 2, 1, 3, 2, 1]);
    expect(countInCell(4, 3, 5).counted).toBe(2);
    expect(countInCell(-1, 3, 3)).toEqual({ counted: 0, left: 1 });
  });
});

describe('the count-in: two bars of 3/4, the same at every tempo (owner 2026-12-18)', () => {
  const d = chunkDrill(minuet, 'lib:minuet-g-anh114', 0, 3, 80);
  it('two bars (at least 4 beats) at ♩ = 40, 59, 60 and 80 alike', () => {
    // the click engine owns the rule (timeline.ts countInBarsFor): whole bars, at least 4 counted beats, whatever the tempo
    for (const bpm of [40, 59, 60, 61, 80, 120]) expect(clickPlan(d, bpm).countIn, `♩${bpm}`).toBe(6);
    const slow = clickPlan(d, 50);
    expect(slow.countIn).toBe(6);
    // the take starts after both bars; every count-in click is heard, a bar's first click accented
    expect(slow.responseAt).toBeCloseTo((6 * 60) / 50, 6);
    expect(slow.clicks.slice(0, 6).map((c) => [c.accent, c.silent])).toEqual([
      [true, false],
      [false, false],
      [false, false],
      [true, false],
      [false, false],
      [false, false],
    ]);
    // the clicks after the count-in are the same at another tempo's take
    const fast = clickPlan(d, 80);
    expect(slow.clicks.slice(6).map((c) => c.silent)).toEqual(fast.clicks.slice(6).map((c) => c.silent));
  });
});

// Owner 2026-12-07 (the Minuet at level 1, take 07:17: stopped at bar 1 the second time): no repeat sign was drawn
// (signs were for levels 3+ only) and nothing lit before the jump but a small tag. Now: the written signs at every
// level, and a bar ahead of the jump the cue speaks in words and the bar played next is lit.
describe('the repeat is drawn and cued at every level', () => {
  it('the written barlines: start and end of each half on the first time through (old stored pieces: from the jumps)', () => {
    for (const p of [minuet, old]) {
      const s = repeatBarlines(p);
      expect(s.map((x, k) => (x.begin ? k : -1)).filter((k) => k >= 0)).toEqual([0, 32]);
      expect(s.map((x, k) => (x.end ? k : -1)).filter((k) => k >= 0)).toEqual([15, 47]);
    }
  });
  it('the score draws the signs whatever the level (the style only words the marker)', () => {
    const src = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(src).not.toMatch(/repeats === 'signs' \? from/);
    expect(src).toMatch(/repeats \? from : null/);
    expect(src).toMatch(/repeatCueAt\(piece, activeBar\)/);
  });
  it('a bar ahead of the jump: the cue in words and the bar played next — the take timeline goes there after bar 16', () => {
    expect(repeatCueAt(minuet, 13)).toBeNull();
    for (const at of [14, 15]) {
      const c = repeatCueAt(minuet, at)!;
      expect(c.target).toBe(16);
      expect(c.words.en).toBe('↩ back to bar 1, 2nd time');
      expect(c.words.he).toBe('↩ חזרה לתיבה 1, פעם שנייה');
    }
    expect(repeatCueAt(minuet, 16)).toBeNull();
    expect(repeatCueAt(minuet, 46)!.target).toBe(48);
    expect(repeatCueAt(minuet, 46)!.words.en).toBe('↩ back to bar 17, 2nd time');
    // the take's timeline and the cursor follow the playing order: the beat after bar 16 is in the cued bar (printed 1)
    const d = chunkDrill(minuet, 'lib:minuet-g-anh114', 12, 20, 80);
    const beat = minuet.bars[16].start - minuet.bars[12].start + 0.5;
    const bar = cursorBar(minuet.bars, beat + minuet.bars[12].start);
    expect(bar).toBe(repeatCueAt(minuet, 15)!.target);
    expect(minuet.bars[bar].number).toBe('1');
    expect(d.notes.some((n) => Math.abs(n.beat - (minuet.bars[16].start - minuet.bars[12].start)) < 1e-6)).toBe(true);
  });
});
