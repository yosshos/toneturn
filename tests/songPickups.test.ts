// A hostile first-year beginner's review, 2026-12-24 (item 8): a song that starts with a rest lost it, so its pickup stood on
// beat 1 and the whole tune ran early against its bars (and a tune in three was ruled in four). The pickup is a bar of its own
// now. Checked here against the public-domain tunes: the first strong beat of each, and every bar of every song.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { SONGBOOK, songChords, songNotes, songStart, type SongDef } from '../src/content/songbook';
import { songDrill } from '../src/engine/drills/songDrills';
import { clickPlan, timeMapOf } from '../src/engine/drills/timeline';
import { drillPiece } from '../src/engine/notation/drillPiece';

const song = (id: string): SongDef => SONGBOOK.find((s) => s.id === id)!;
/** The published tune: meter, the beats of its pickup, the pickup's degrees and the first notes from the first downbeat. */
const TUNES: Record<string, { meter: number; up: number; pickup: number[]; from: number[] }> = {
  // "A-| maz- - ing grace"
  amazing: { meter: 3, up: 1, pickup: [5], from: [1, 3, 1, 3, 2, 1, 6, 5] },
  // "A-| las my love"
  greensleeves: { meter: 3, up: 1, pickup: [1], from: [3, 4, 5, 6, 5, 4, 2, 7] },
  // "Oh when the | saints"
  saints: { meter: 4, up: 3, pickup: [1, 3, 4], from: [5, 1, 3, 4, 5] },
  // "Mich-ael | row the boat"
  'michael-row': { meter: 4, up: 2, pickup: [1, 3], from: [5, 3, 5, 6, 5] },
  // "In a | cav-ern"
  clementine: { meter: 3, up: 1, pickup: [1, 1], from: [1, 5, 3, 3, 3, 1] },
  // "We | wish you a"
  'we-wish': { meter: 3, up: 1, pickup: [5], from: [1, 1, 2, 1, 7, 6, 6, 6] },
  // two sixteenths before the bar (3/8, two bars to the 6/8 bar)
  'fur-elise': { meter: 3, up: 0.5, pickup: [5, 4], from: [5, 4, 5, 2, 4, 3, 1] },
  // two eighths before the jig's bar
  washerwoman: { meter: 3, up: 1, pickup: [5, 4], from: [3, 1, 1, 5, 1, 1] },
};

describe('a song keeps its pickup', () => {
  for (const [id, t] of Object.entries(TUNES))
    it(id, () => {
      const s = song(id);
      const d = songDrill(s, 'melody', 'piano');
      const tm = timeMapOf(d, 60);
      const down = tm.bars[1].start;
      expect(d.meter).toBe(t.meter);
      expect(tm.bars[0].meter.pickup).toBe(true);
      expect(down - d.notes[0].beat).toBeCloseTo(t.up, 6);
      const deg = songNotes(s).filter((n) => n.semi !== null).map((n) => n.degree);
      const before = d.notes.filter((n) => n.beat < down - 1e-6).length;
      expect(deg.slice(0, before)).toEqual(t.pickup);
      expect(deg.slice(before, before + t.from.length)).toEqual(t.from);
      // the count-in ends on the pickup, so the count's 1 and the tune's 1 fall together
      const cp = clickPlan(d, 60);
      expect(cp.clicks.some((c) => c.accent && Math.abs(c.t - cp.at(down)) < 1e-6)).toBe(true);
    });

  it('every song, every part: each note and chord in its own bar, at its own place', () => {
    for (const s of SONGBOOK) {
      const start = songStart(s);
      const bar = s.compound ? 3 : s.meter;
      const notes = songNotes(s).filter((n) => n.semi !== null);
      for (const part of ['melody', 'both'] as const) {
        const d = songDrill(s, part, 'piano');
        const rh = d.notes.filter((n) => n.hand !== 'L');
        expect(rh.map((n) => Math.round((n.beat + start) * 1000)), `${s.id} ${part}`).toEqual(notes.map((n) => Math.round(n.at * 1000)));
        const { piece } = drillPiece(d);
        // the tune's own bar lines fall on the drill's
        const lines = new Set(piece.bars.map((b) => Math.round((b.start + start) * 1000)));
        for (let b = 1; b * s.meter < notes[notes.length - 1].at; b++) if (!s.compound || s.meter >= 3) expect(lines.has(Math.round(b * s.meter * 1000)), `${s.id}: bar ${b + 1}`).toBe(true);
        expect(piece.bars.slice(1, -1).every((b) => Math.abs(b.beats - bar) < 1e-6), s.id).toBe(true);
        // the chord names stand where the song has them
        const cs = songChords(s);
        for (const c of piece.chords ?? []) {
          const at = piece.bars[c.bar].start + c.at + start;
          expect(cs.some((x) => Math.abs(Math.max(x.at, start) - at) < 1e-6), `${s.id}: ${c.sym} at ${at}`).toBe(true);
        }
      }
    }
  });

  it('stored passes stay: the same item, the same pitches in the same order', () => {
    for (const s of SONGBOOK) {
      const d = songDrill(s, 'melody', 'piano');
      expect(d.itemId).toBe(`custom:${`song-${s.id}-melody-piano`.slice(0, 40)}:${s.key}:R`);
      expect(d.notes.map((n) => n.pitch - d.notes[0].pitch)).toEqual(songNotes(s).filter((n) => n.semi !== null).map((n, _i, xs) => n.semi! - xs[0].semi!));
    }
  });
});
