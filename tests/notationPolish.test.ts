// Notation polish 2026-12-13, the shared staff renderers (ScoreView for pieces, NoteStaff + markLayer for drills):
// 1. an ornament sign never sits on another note (Applicatio bar 4: the left hand's mordent on D4 inside the right
//    hand's chord) — above as drawn when clear, the lower staff below its note, else nudged; a sign over the top of the
//    drawing gets room;
// 2. a mark colours the notehead only: every stem stays ink, a chord's and a single note's alike (as on the drills' staff);
// 3. a played-instead head and its sign get room before the next item (G♭ double thirds at 390 px);
// 4. a key name with its sign stays one LTR run in Hebrew ("G♭ מז׳ור", never "♭G").
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as VF from 'vexflow/bravura';
import { boxesHit, ghostLayout, placeSign, type Box } from '../src/engine/notation/signPlace';
import { sysScrollTop } from '../src/engine/piece/scoreCursor';
import { roomOf } from '../src/ui/vfRoom';
import { FSI, PDI, isoKeyNames, isoLatin } from '../src/engine/drills/isoLatin';

const src = (p: string) => readFileSync(p, 'utf-8');
const after = (b: Box, dy: number): Box => ({ ...b, y: b.y + dy });

describe('1. ornament signs clear of every head and stem', () => {
  // Applicatio bar 4 as drawn at 390 px (one bar a system, staff space 10; boxes measured from the drawing before the
  // fix): the LH D4 (stem up into the treble staff) with VexFlow's mordent over its stem tip, inside the RH F♯4 chord
  const sp = 10;
  const d4Head: Box = { x: 140, y: 195, w: 12, h: 10 };
  const d4Stem: Box = { x: 151, y: 160, w: 1.5, h: 40 };
  const rhChord: Box[] = [
    { x: 145, y: 135, w: 12, h: 10 }, // F♯4
    { x: 145, y: 125, w: 12, h: 10 }, // A4
    { x: 128, y: 128, w: 9, h: 22 }, // its ♯
    { x: 145, y: 140, w: 1.5, h: 35 }, // its stem down
    { x: 145, y: 172, w: 40, h: 5 }, // the beam
  ];
  const lowerStaff: Box[] = [
    { x: 175, y: 255, w: 12, h: 10 }, // the next LH note
  ];
  const mordent: Box = { x: 132, y: 138, w: 29.5, h: 15.8 };
  const obstacles = [d4Head, d4Stem, ...rhChord, ...lowerStaff];

  it('as drawn, the sign overlaps the right hand (the bug)', () => {
    expect(rhChord.some((b) => boxesHit(mordent, b))).toBe(true);
  });
  it('the lower staff: moved below its note, touching no notehead, stem, accidental or beam', () => {
    const p = placeSign({ sign: mordent, own: [d4Head, d4Stem], obstacles, lower: true, sp });
    expect(p.clear).toBe(true);
    expect(p.side).toBe('below');
    const at = after(mordent, p.dy);
    for (const b of obstacles) expect(boxesHit(at, b)).toBe(false);
    // just under the head, not far away (within two staff spaces of it)
    expect(at.y).toBeGreaterThanOrEqual(d4Head.y + d4Head.h);
    expect(at.y - (d4Head.y + d4Head.h)).toBeLessThan(2 * sp);
  });
  it('the upper staff: a sign that touches something is nudged up, away from the other staff', () => {
    const head: Box = { x: 100, y: 60, w: 12, h: 10 };
    const beam: Box = { x: 90, y: 40, w: 40, h: 5 };
    const sign: Box = { x: 95, y: 36, w: 20, h: 10 };
    const p = placeSign({ sign, own: [head], obstacles: [head, beam], lower: false, sp });
    expect(p.clear).toBe(true);
    expect(p.dy).toBeLessThan(0);
    for (const b of [head, beam]) expect(boxesHit(after(sign, p.dy), b)).toBe(false);
  });
  it('a sign that touches nothing stays where VexFlow drew it (above)', () => {
    const head: Box = { x: 100, y: 60, w: 12, h: 10 };
    const p = placeSign({ sign: { x: 95, y: 30, w: 20, h: 10 }, own: [head], obstacles: [head], lower: true, sp });
    expect(p).toEqual({ dy: 0, side: 'above', clear: true });
  });
  it('a lower-staff sign whose space below is taken too finds the nearest clear spot', () => {
    const head: Box = { x: 100, y: 60, w: 12, h: 10 };
    const sign: Box = { x: 95, y: 45, w: 20, h: 10 };
    const above: Box = { x: 80, y: 40, w: 50, h: 12 };
    const below: Box = { x: 80, y: 71, w: 50, h: 30 };
    const p = placeSign({ sign, own: [head], obstacles: [head, above, below], lower: true, sp });
    expect(p.clear).toBe(true);
    for (const b of [head, above, below]) expect(boxesHit(after(sign, p.dy), b)).toBe(false);
  });
  it('ScoreView places every drawn sign through it, and the follow scroll keeps a sign over the system in view', () => {
    const sv = src('src/ui/ScoreView.tsx');
    expect(sv).toMatch(/const top = svg \? placeSigns\(svg, ornSigns, geo\) : 0;/);
    expect(sv).toMatch(/svg\.setAttribute\('viewBox', `0 \$\{-top\} \$\{W\} \$\{H \+ top\}`\)/);
    expect(sv).toMatch(/placeSign\(\{ sign, own, obstacles: near, lower: s\.lower, sp \}\)/);
    const geo = { bars: [{ x0: 0, x1: 1, y0: 50, y1: 250, sys: 0 }], width: 300, height: 300, sysTop: [30] };
    expect(sysScrollTop(geo, 0, 50)).toBe(30);
    expect(sysScrollTop({ ...geo, sysTop: [] }, 0, 50)).toBe(50);
  });
});

describe('2. stems stay ink: the mark is on the notehead', () => {
  const css = src('src/path.css');
  const rules = css.split('\n').filter((l) => /^\.score-view .*\[data-(mark|live)=/.test(l));
  it('every mark rule colours the head glyph only (a chord head or a one-head note alike)', () => {
    expect(rules.length).toBeGreaterThanOrEqual(9);
    for (const r of rules) {
      const sel = r.slice(0, r.indexOf('{'));
      for (const part of sel.split(',')) expect(part.trim()).toMatch(/(> \.vf-notehead|\.vf-notehead\[data-(mark|live)='[a-z]+'\]) > path:first-of-type$/);
    }
    // the old rule painted every path of the note (its stem, flag, ledger lines and signs)
    expect(css).not.toMatch(/\[data-(mark|live)='[a-z]+'\] path[ ,{]/);
  });
});

describe('2b. "not played" reads apart from a played half note by shape, not colour alone', () => {
  it('the hollow ring of a written note not played is dashed on the score and in its legend, as on the drills staff', () => {
    const sv = src('src/ui/ScoreView.tsx');
    expect(sv).toMatch(/stroke="#d6337a" strokeWidth=\{1\.5\} strokeDasharray=\{`\$\{\(h\.sp \* 0\.3\)/);
    expect(sv).toMatch(/strokeDasharray=\{stroke \? '2\.2 1\.8' : undefined\}/);
    expect(src('src/feedback.css')).toMatch(/\.mk\.missed \.mk-head \{[^}]*stroke-dasharray/);
  });
});

describe('3. a played-instead head gets room before the next item', () => {
  const rx = 5.6;
  const head = (x: number): Box => ({ x: x - rx, y: -rx * 0.74, w: 2 * rx, h: 2 * rx * 0.74 });
  it('on the written line: its sign sits between the two heads, touching neither', () => {
    const g = ghostLayout(100, rx, true, true);
    expect(g.accX).not.toBeNull();
    const acc: Box = { x: g.accX! - (rx * 1.15) / 2, y: -6, w: rx * 1.15, h: 12 };
    expect(boxesHit(acc, head(100))).toBe(false);
    expect(boxesHit(acc, { ...head(g.gx), w: 2 * rx * 0.92, x: g.gx - rx * 0.92 })).toBe(false);
    expect(g.right).toBeCloseTo(g.gx + rx * 0.92 - 100, 6);
  });
  it('NoteStaff reserves that room (only where a review mark shows a played head) and the formatter keeps it', () => {
    const nv = src('src/ui/NoteViews.tsx');
    expect(nv).toMatch(/if \(r > 0\) s\.addModifier\(roomOf\(VF, r\), 0\);/);
    expect(nv).toMatch(/ghostRoom0\(rx, same\)/);
    const { gx, accX } = ghostLayout(0, rx, true, true);
    expect(src('src/ui/markLayer.ts')).toMatch(/const \{ gx, accX \} = ghostLayout\(s\.x, rx, same, !!s\.ghostAcc\);/);
    void gx;
    void accX;
    // VexFlow in node: two G♭-major thirds, the first with the room a played-instead head needs
    const lay = (room: number) => {
      const stave = new VF.Stave(0, 0, 400);
      const a = new VF.StaveNote({ keys: ['g/4', 'b/4'], duration: 'q' });
      const b = new VF.StaveNote({ keys: ['a/4', 'c/5'], duration: 'q' });
      if (room) a.addModifier(roomOf(VF, room), 0);
      const v = new VF.Voice({ num_beats: 2, beat_value: 4 }).addTickables([a, b]);
      const f = new VF.Formatter().joinVoices([v]);
      const min = f.preCalculateMinTotalWidth([v]);
      f.format([v], min);
      [a, b].forEach((n) => n.setStave(stave));
      return { min, gap: b.getNoteHeadBeginX() - a.getNoteHeadEndX() };
    };
    const room = rx * 4;
    const plain = lay(0);
    const kept = lay(room);
    expect(kept.min).toBeGreaterThanOrEqual(plain.min + room - 1);
    // at the tightest layout the next chord's heads start after the room
    expect(kept.gap).toBeGreaterThanOrEqual(room - 1);
  });
});

describe('4. a key name with its sign is one LTR run in Hebrew', () => {
  it('the G♭ double-thirds title (harmLadder writes it without isolates)', () => {
    expect(isoKeyNames('G♭ מז׳ור: בטרצות יחד, עולה ויורד')).toBe(`${FSI}G♭${PDI} מז׳ור: בטרצות יחד, עולה ויורד`);
  });
  it('whole runs at once, signs inside isolates left alone, runs without a sign untouched, English untouched', () => {
    expect(isoKeyNames('ב-E♭ A♭ ואז')).toBe(`ב-${FSI}E♭ A♭${PDI} ואז`);
    expect(isoKeyNames('B♭–E♭ בשורה')).toBe(`${FSI}B♭–E♭${PDI} בשורה`);
    expect(isoKeyNames('ii–V–I ב-C')).toBe('ii–V–I ב-C');
    expect(isoKeyNames(isoLatin('D♭ מז׳ור'))).toBe(isoLatin('D♭ מז׳ור'));
    expect(isoKeyNames('G♭ major')).toBe('G♭ major');
    expect(isoKeyNames(`F♯m מינור ב-⁦♩80⁩`)).toBe(`${FSI}F♯m${PDI} מינור ב-⁦♩80⁩`);
  });
  it('every Hebrew text shown through <BidiText> passes through it (the drill title, its subtitle parts)', () => {
    expect(src('src/ui/BidiText.tsx')).toMatch(/const text = isoListSeps\(isoKeyNames\(raw\)\);/);
  });
});
