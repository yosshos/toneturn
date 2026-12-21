import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { families } from '../src/engine/drills/plan';
import { keysRhythmFamily } from '../src/engine/drills/keysRhythm';
import { alongOf, oneHandOf } from '../src/engine/drills/otherHand';
import { drillPiece, drillQ } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

// One staff renderer, part 2: the parity gate for moving the drill take's staff (DrillStaff → NoteStaff, src/ui/DrillTake.tsx)
// to ScoreView. Two halves:
//  1. content parity, computed on real catalogue items: what DrillStaff writes (its notes, their onsets per hand, the
//     other hand grey, triplets) is what ScoreView gets through engine/notation/drillPiece + the shared layout;
//  2. the take features, one by one: the ones ScoreView already has (checked in its source), and the ones it does not
//     have yet (it.todo) — the move waits until this list is empty (never a half-wired drill screen).

const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
const SCALE = { family: 'scales', kind: 'scale', hands: 'R', key: 0, scale: 'major', octaves: 1, tempo: 60 } as unknown as DrillSpec;
const oneHand = generate(SCALE);
const together = generate({ ...oneHand.spec, hands: 'RL' } as DrillSpec);
const allSpecs = (fs: { levels: { specs: readonly unknown[] }[] }[]): DrillSpec[] => fs.flatMap((f) => f.levels.flatMap((l) => l.specs as DrillSpec[]));
const find = (specs: DrillSpec[], ok: (d: Drill) => boolean): Drill => {
  for (const s of specs) {
    try {
      const d = generate({ ...s, key: 0 } as DrillSpec);
      if (ok(d)) return d;
    } catch {
      /* a spec that needs more context: skip */
    }
  }
  throw new Error('no catalogue item fits');
};
const offGrid = (x: number) => Math.abs(x * 4 - Math.round(x * 4)) > 1e-3;
const triplets = find(allSpecs([keysRhythmFamily()]), (d) => d.notes.some((n) => offGrid(n.beat * drillQ(d))) && !d.ornaments?.length);
const voicing = find(allSpecs(families('piano')), (d) => d.spec.kind === 'voicing' && d.notes.some((n) => n.chordId !== undefined) && !d.ornaments?.length);

/** The onsets (quarter beats) a hand's heads are drawn at — per DrillStaff: one item per onset of the hand. */
const drillOnsets = (d: Drill, hand: string, withAlong = false) => {
  const q = drillQ(d);
  const xs = d.notes.filter((n) => n.hand === hand).map((n) => r6(n.beat * q));
  const asked = oneHandOf(d);
  if (withAlong && asked && asked !== hand) xs.push(...alongOf(d).map((a) => r6(a.beat * q)));
  return [...new Set(xs)].sort((a, b) => a - b);
};
/** The onsets ScoreView draws a hand's new heads at (the shared layout: events with notes, not tied continuations). */
const scoreOnsets = (d: Drill, hand: 'R' | 'L') => {
  const { piece } = drillPiece(d);
  const out = new Set<number>();
  layoutPiece(piece).forEach((b, i) => {
    for (const evs of [b.hands[hand], b.hands2?.[hand] ?? []]) for (const e of evs) if (e.midis.length && !e.cont) out.add(r6(piece.bars[i].start + e.at));
  });
  return [...out].sort((a, b) => a - b);
};

describe('drill staff parity: content (DrillStaff today vs the ScoreView path)', () => {
  it('the catalogue items the parity runs on exist (one hand, hands together, triplets, a voicing)', () => {
    expect(oneHandOf(oneHand)).toBe('R');
    expect(together.notes.some((n) => n.hand === 'L')).toBe(true);
    expect(triplets.notes.length).toBeGreaterThan(0);
    expect(voicing.notes.length).toBeGreaterThan(0);
  });

  for (const [name, d] of [['one hand', oneHand], ['hands together', together], ['triplets', triplets], ['voicing', voicing]] as const) {
    it(`${name}: each graded note is one piece note (marks and live marks by index carry over), same pitch, onset, length, hand`, () => {
      const { piece, noteOf } = drillPiece(d);
      const q = drillQ(d);
      expect(noteOf).toHaveLength(d.notes.length);
      d.notes.forEach((n, i) => {
        const p = piece.notes[noteOf[i]];
        expect([p.midi, p.start, p.dur, p.hand]).toEqual([n.pitch, r6(n.beat * q), r6(n.dur * q), n.hand]);
      });
      expect(new Set(noteOf).size).toBe(noteOf.length);
    });

    it(`${name}: every hand's heads are drawn at the onsets DrillStaff draws them (the other hand included)`, () => {
      for (const h of ['R', 'L'] as const) expect(scoreOnsets(d, h), h).toEqual(drillOnsets(d, h, true));
    });
  }

  it('the other hand of a one-hand step: in the piece as the grey hand, never a graded note', () => {
    const { piece, noteOf, greyHand } = drillPiece(oneHand);
    expect(greyHand).toBe('L');
    const along = alongOf(oneHand);
    expect(along.length).toBeGreaterThan(0);
    const grey = piece.notes.map((n, i) => [n, i] as const).filter(([n]) => n.hand === 'L');
    expect(grey).toHaveLength(along.length);
    expect(grey.every(([, i]) => !noteOf.includes(i))).toBe(true);
    // hands together: no grey hand
    expect(drillPiece(together).greyHand).toBeNull();
  });

  it('triplets are written as tuplets (3:2), never rounded to the 16th grid', () => {
    const { piece } = drillPiece(triplets);
    const lay = layoutPiece(piece);
    const q = drillQ(triplets);
    for (const n of triplets.notes.filter((x) => offGrid(x.beat * q))) {
      const at = r6(n.beat * q);
      const bi = lay.findIndex((_, i) => at >= piece.bars[i].start - 1e-6 && at < piece.bars[i].start + piece.bars[i].beats - 1e-6);
      const evs = [...lay[bi].hands.R, ...lay[bi].hands.L, ...(lay[bi].hands2?.R ?? []), ...(lay[bi].hands2?.L ?? [])];
      const e = evs.find((x) => Math.abs(piece.bars[bi].start + x.at - at) < 1e-4 && x.midis.includes(n.pitch));
      expect(e, `note at ${at}`).toBeDefined();
      expect(e!.tup?.n, `note at ${at}`).toBeGreaterThan(2);
    }
  });

  it('a voicing: the chord notes of one onset are one drawn chord (one event, all its heads)', () => {
    const { piece } = drillPiece(voicing);
    const lay = layoutPiece(piece);
    const q = drillQ(voicing);
    const byOnset = new Map<string, number[]>();
    for (const n of voicing.notes) {
      const k = `${n.hand}${r6(n.beat * q)}`;
      byOnset.set(k, [...(byOnset.get(k) ?? []), n.pitch]);
    }
    for (const [k, ps] of byOnset) {
      if (ps.length < 2) continue;
      const hand = k[0] as 'R' | 'L';
      const at = Number(k.slice(1));
      const bi = piece.bars.findIndex((b) => at >= b.start - 1e-6 && at < b.start + b.beats - 1e-6);
      const evs = [...lay[bi].hands[hand], ...(lay[bi].hands2?.[hand] ?? [])].filter((e) => Math.abs(piece.bars[bi].start + e.at - at) < 1e-4 && !e.cont);
      const heads = new Set(evs.flatMap((e) => e.midis));
      for (const p of ps) expect(heads.has(p), `${k} ${p}`).toBe(true);
    }
  });
});

describe('drill staff parity: the take features (what ScoreView has, what the move still needs)', () => {
  const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
  const has: [string, RegExp][] = [
    ['live ok / early / late / wrong marks painted on the drawn notes (no redraw)', /paint\(n, 'data-live', live\)/],
    ['the take\'s result marks, per head of a chord', /data-hi/],
    ['not played: the hollow dashed head', /data-missed-head/],
    ['the key played instead, beside the written note (ghosts)', /data-played-head/],
    ['the other hand of a one-hand step, grey', /greyHand/],
    ['two voices on a staff', /markVoice2/],
    ['grace notes', /graceGroup/],
    ['ornament signs, placed clear', /placeSigns/],
    ['the arpeggio sign', /ARPEGGIO_DIRECTIONLESS/],
    ['performance marks and their legend', /PerfLegend/],
    ['real tuplets (3:2, 5:4, 5:3, 7:4)', /new VF\.Tuplet\(/],
    ['the percussion line of a rhythm-only view', /addClef\('percussion'\)/],
    ['labels under the heads (fingering, the note played)', /opts\.labels\?\.get/],
    ['the playhead by the real onsets against the drawn box', /cursorPos\(geo, bars, b\)/],
    ['hands together: both hands in one system, bar lines aligned by construction (the width sync)', /StaveConnector\.type\.SINGLE_RIGHT/],
    ['the count-in cue: the first heads pulse (cue; staff part 3, sight-reading)', /setAttribute\('data-cue', '1'\)/],
    ['a lead sheet\'s chord symbols over the top staff, each over its onset (chordRow; staff part 3)', /opts\.chordRow && hand === 'R'/],
    ['mixed meters: the timeline\'s bars and signatures (drillPiece via staffLines; staff part 3)', /addTimeSignature/],
  ];
  for (const [what, re] of has) it(`ScoreView has: ${what}`, () => expect(sv).toMatch(re));

  // Not in ScoreView yet: each is drawn by NoteStaff today (src/ui/NoteViews.tsx); the drill take stays on NoteStaff until
  // every line below is a passing check above.
  it.todo('timing ticks (devs + win: the tick\'s length off the click), and the last take\'s ticks faded under them (prior)');
  it.todo('the preview lights the sounding heads in their hand\'s tone (lit, SPEC-PLAYBACK-VISUAL)');
  it.todo('extras: a small ✕ above the staff where a note not in the score was played');
  it.todo('the chord row\'s now-chord and role dots (StaffChord; the symbols over their onsets are done: chordRow)');
  it.todo('touch marks under the heads (MEASUREMENT-AUDIT)');
  it.todo('faded look-ahead lines while a take runs (ahead); the paged review window is done for reading (ReadingStaff: useLineWindow over ScoreView from / to)');
  it.todo('the drill\'s fit: one screen at 320 / 390 (usePhoneFit) and the wide-screen fit (useStaffRoom, fitBars)');
  it.todo('a drill\'s own spelling per note (ExpNote.spell) and the bass written an octave up (bass / tenor clef for the upright)');
  it.todo('the grey other hand\'s legend under the take (otherHand legend) read from ScoreView');
});
