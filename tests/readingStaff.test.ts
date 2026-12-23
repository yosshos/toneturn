import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { familyById } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { hasTimeline, staffLines } from '../src/engine/drills/timeline';
import { drillPiece, drillQ } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import { takeMarks } from '../src/ui/TakeStaff';
import type { Drill, DrillSpec, NoteResult } from '../src/engine/drills/types';

// Staff part 3 (owner rule: one shared engine per concern): sight-reading is drawn by ScoreView, the one staff renderer,
// as pieces are — the reading items' written notes as a Piece (engine/notation/drillPiece), the take's marks by note index.
// Staff part 4: every keyboard take is on the same staff (TakeStaff), reading and technique alike.

const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
const readItems: Drill[] = (familyById('k-read')?.levels ?? []).flatMap((l) =>
  (l.specs as DrillSpec[]).slice(0, 1).flatMap((s) => {
    try {
      return [generate({ ...s, key: 3 } as DrillSpec)];
    } catch {
      return [];
    }
  }),
);

describe('sight-reading on the shared staff (staff part 3)', () => {
  it('every keyboard take — reading steps and technique drills alike — is drawn by TakeStaff on ScoreView', () => {
    expect(readItems.length).toBeGreaterThanOrEqual(12);
    const drills = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(drills).toMatch(/if \(!isGuitarDrill\(drill\)\) \{[\s\S]{0,1200}?<TakeStaff drill=\{drill\}/);
    expect(drills).not.toMatch(/readsOnScore|<ReadingStaff|<DrillStaff/);
  });

  it('each written note of every reading step is one piece note: same pitch, onset, length and hand, in a bar that holds it', () => {
    for (const d of readItems) {
      const { piece, noteOf } = drillPiece(d);
      const q = drillQ(d);
      expect(new Set(noteOf).size, d.itemId).toBe(d.notes.length);
      d.notes.forEach((n, i) => {
        const p = piece.notes[noteOf[i]];
        expect([p.midi, p.start, p.dur, p.hand], d.itemId).toEqual([n.pitch, r6(n.beat * q), r6(n.dur * q), n.hand]);
        const b = piece.bars[p.bar];
        expect(p.start >= b.start - 1e-6 && p.start < b.start + b.beats + 1e-6, `${d.itemId} note ${i}`).toBe(true);
      });
      // the shared layout draws it (no throw), bar for bar
      expect(layoutPiece(piece).length).toBe(piece.bars.length);
    }
  });

  it('mixed meters: the bars and signatures are the timeline\'s, as the drill staff wrote them', () => {
    const tl = readItems.filter((d) => hasTimeline(d));
    expect(tl.length, 'a reading step with mixed meters exists (kr-meter)').toBeGreaterThan(0);
    for (const d of tl) {
      const want = staffLines(d, Infinity).flatMap((l) => l.bars);
      const { piece } = drillPiece(d);
      expect(piece.bars.map((b) => [b.start, b.beats, b.sig.join('/')])).toEqual(want.map((b) => [r6(b.from), r6(b.len), b.cur]));
    }
  });

  it('a lead sheet: its chord symbols ride on the piece, each in its bar, over the onset it names', () => {
    const lead = readItems.filter((d) => d.chart?.length);
    for (const d of lead) {
      const { piece } = drillPiece(d);
      expect(piece.chords?.length, d.itemId).toBeGreaterThan(0);
      for (const c of piece.chords ?? []) {
        expect(c.bar).toBeLessThan(piece.bars.length);
        expect(c.at >= 0 && c.at < piece.bars[c.bar].beats + 1e-6).toBe(true);
      }
    }
  });

  it("a take's results become marks by piece note, and a wrong note's key is drawn beside it", () => {
    const d = readItems[0];
    const dp = drillPiece(d);
    const { noteOf } = dp;
    const rs: NoteResult[] = d.notes.slice(0, 4).map((n, i) => ({
      exp: n,
      ok: i !== 1 && i !== 2,
      played: i === 2 ? null : { pitch: i === 1 ? n.pitch + 2 : n.pitch, t: 0, vel: 80 },
      dev: i === 3 ? 140 : 0,
    })) as unknown as NoteResult[];
    const { marks, played } = takeMarks(d, dp, rs, 60);
    expect(marks.get(noteOf[0])).toBe('ok');
    expect(marks.get(noteOf[1])).toBe('wrong');
    expect(marks.get(noteOf[2])).toBe('missed');
    expect(['late', 'ok']).toContain(marks.get(noteOf[3]));
    expect(played.get(noteOf[1])).toEqual([d.notes[1].pitch + 2]);
    expect(played.size).toBe(1);
  });

  it('TakeStaff draws ScoreView only', () => {
    const rs = readFileSync('src/ui/TakeStaff.tsx', 'utf8');
    expect(rs).toMatch(/<ScoreView\b/);
    expect(rs).not.toMatch(/\bNoteStaff\b|<DrillStaff\b/);
    // the playhead is read every frame (cursorSource), the count-in cue and the marks' legend are there
    expect(rs).toMatch(/cursorSource=\{source\}/);
    expect(rs).toMatch(/cue=\{cue && !result\}/);
    expect(rs).toMatch(/<AlongLegend\b/);
  });

  it('hands-free: the free (read-through) stage moves on like the timed take — a fresh item goes on with another passage, no Play click', () => {
    const drills = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(drills).toMatch(/listTail\(queue\[i \+ 1\]\?\.title, isFreshCall\(drill\.spec\), !!queue\[i \+ 1\] \|\| drawsAnew\(drill, generate\)\)/);
    expect(drills).toMatch(/hfSchedule\(same \? RUN_LINES\.noRush\(ml\) : RUN_LINES\.comeBack\(stageTail\), false, stagePassage \?/);
    // no hands-free exit of a list run goes straight to the next item with a bare "we'll come back"
    expect(drills).not.toMatch(/hfSchedule\(RUN_LINES\.comeBack\(\), false, \(\) => go\(i \+ 1, true\)\)/);
  });
});
