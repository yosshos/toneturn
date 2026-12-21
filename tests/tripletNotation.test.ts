import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { subDrill, type StageInfo } from '../src/engine/drills/stages';
import { canTrip } from '../src/engine/drills/keyCoach';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { hasQuarters } from '../src/engine/drills/rubato';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece, type LayoutEv } from '../src/engine/piece/layout';
import type { Drill, ExpNote } from '../src/engine/drills/types';

// Owner 2026-12-05: advanced-2's right hand (3:2) was drawn as plain 8ths — three 8ths a beat, so a bar line came mid-
// system in one hand only; a scan found the same in 2775 places (triplets, 32nds, 5:4 / 7:4, a chord with a graced note
// beside it). Every subdivision is now written exactly (staff part 4: the take's staff is the shared one — drillPiece → the
// piece layout's tuplets, 3 in the time of 2 and n:m — drawn by ScoreView), so the written values add up to where each
// beat really starts and both hands meet at each bar line.
// Notation only: `at` (the cursor, the grading) is the note's own beat, as before.

const onGrid = (x: number, step: number) => Math.abs(x / step - Math.round(x / step)) < 1e-3;

/** The drill's bars as the shared staff writes them (drillPiece → layoutPiece → ScoreView). */
const barsOf = (d: Drill) => {
  const { piece } = drillPiece(d);
  return layoutPiece(piece).map((b) => ({ b, start: piece.bars[b.index].start }));
};
/** One event's time on the page: its written value, a tuplet's n in the time of m. */
const timeOf = (e: LayoutEv) => e.dur * (e.tup ? e.tup.m / e.tup.n : 1);
/** Every voice of every bar: hand, voice, the bar's start and its events. */
const voicesOf = (d: Drill) =>
  barsOf(d).flatMap(({ b, start }) =>
    (['R', 'L'] as const).flatMap((h) => [
      { h, v: 1, b, start, evs: b.hands[h] },
      { h, v: 2, b, start, evs: b.hands2?.[h] ?? [] },
    ]).filter((x) => x.evs.length),
  );

/** Where the written values put each event (per voice, from the bar's start) vs where it really starts, and the bar
 *  filled exactly. `beatsOnly`: the events on a beat (a lone swung pair, ⅔ + ⅓, is written as two 8ths inside its beat). */
function misplaced(d: Drill, beatsOnly: boolean): string | null {
  const qk = d.pulse === 8 ? 0.5 : 1;
  for (const { h, v, b, start, evs } of voicesOf(d)) {
    let at = 0;
    for (const e of evs) {
      if ((!beatsOnly || onGrid(start + e.at, qk)) && Math.abs(at - e.at) > 1e-3) return `${d.itemId} ${h}${v} bar ${b.index + 1}: the event at ${e.at.toFixed(3)} is written at ${at.toFixed(3)}`;
      at += timeOf(e);
    }
    if (Math.abs(at - b.beats) > 1e-3) return `${d.itemId} ${h}${v} bar ${b.index + 1}: the values add up to ${at.toFixed(3)} of ${b.beats}`;
  }
  return null;
}
/** A made-up one-hand drill of these notes in 4/4, C major. */
const drillOf = (notes: ExpNote[]): Drill => ({ itemId: 't', notes, meter: 4, pulse: 4, keySig: 'C', spec: { family: 'scales', kind: 'scale' } }) as unknown as Drill;

/** A speed stage at the top tier (the widest canTrip: the named cross-rhythm variant included). */
const SPEED = { kind: 'speed', sub: true, tier: 8 } as StageInfo;

/** The note values the key session can play this item at (keyCoach playOf / canTrip): its own, quarters / 8ths / 16ths
 *  below it, and triplets for an even two-a-beat line (never a dotted figure, see below). */
function sessionVariants(d: Drill): Drill[] {
  const own = notesPerBeat(d);
  const pers = [
    ...(canTrip(d, SPEED) ? [3] : []),
    ...(hasQuarters(d) ? [4, 2, 1].filter((p) => p < own - 0.01 && Math.abs(own / p - Math.round(own / p)) < 0.01) : []),
  ];
  return pers.map((p) => subDrill(d, p));
}

const levelDrills = (id: string): Drill[] => {
  const l = catalog().flatMap((f) => f.levels).find((x) => x.id === id)!;
  return l.specs.map((tpl) => generate({ ...tpl, key: 0, tempo: 80 }));
};

// A note held in from the line before up to a triplet beat that opens a third into it: the held note's tied pieces already
// cover the beat's first third, so no rest is written there as well (k-tex-20 in triplets wrote 21.000 as a tie and a rest).
describe('a note carried into a triplet beat is not followed by a rest of the same length', () => {
  it('the carried pieces fill the lead; the line adds up', () => {
    const nt = (beat: number, dur: number, pitch: number) => ({ pitch, beat, dur, hand: 'R' }) as ExpNote;
    const held = nt(18 + 2 / 3, 8 / 3, 79);
    const xs = [nt(21 + 1 / 3, 1 / 3, 81), nt(21 + 2 / 3, 1 / 3, 79), nt(22, 4 / 3, 76), nt(23 + 1 / 3, 2 / 3, 79)];
    const bar = voicesOf(drillOf([held, ...xs])).find((x) => x.b.index === 5)!;
    let at = 0;
    for (const e of bar.evs) {
      expect(e.at, `event at ${e.at}`).toBeCloseTo(at, 2);
      at += timeOf(e);
    }
    expect(at).toBeCloseTo(4, 2);
  });
});

describe('every subdivision is written exactly: both hands meet at each beat and bar line (owner 2026-12-05)', () => {
  it('advanced-2 (3:2, 4:3) and the swapped / moving-figure polyrhythms: every value adds up, the triplets marked', () => {
    for (const id of ['advanced-2', 'advanced-6', 'advanced-7', 'advanced-11']) {
      const ds = levelDrills(id);
      expect(ds.length).toBeGreaterThan(0);
      for (const d of ds) {
        expect(misplaced(d, false), id).toBeNull();
        const evs = voicesOf(d).flatMap((x) => x.evs.map((e) => ({ e, q: x.start + e.at })));
        const trip = evs.filter(({ e, q }) => e.midis.length && !e.cont && !onGrid(q, 0.25));
        expect(trip.length, `${id} has triplet notes`).toBeGreaterThan(0);
        expect(trip.every(({ e }) => e.tup !== undefined)).toBe(true);
      }
    }
  });

  it('the trill at 8 a beat, sextuplets (6 a beat), the 16th triplet on the beat, 5:4 / 5:3 / 7:4', () => {
    for (const id of ['fingers-11', 'k-harrisline-25', 'k-rhythm-6'])
      for (const d of levelDrills(id)) expect(misplaced(d, false), id).toBeNull();
    const cross = levelDrills('k-rhythm-6').flatMap((d) => voicesOf(d).flatMap((x) => x.evs)).filter((e) => e.tup && e.tup.n !== 3);
    expect(new Set(cross.map((e) => `${e.tup!.n}:${e.tup!.m}`))).toEqual(new Set(['5:4', '5:3', '7:4']));
  });

  it('every level item in every course, as written and at every note value the key session plays it: on the beats', () => {
    const bad: string[] = [];
    let n = 0;
    for (const f of catalog())
      for (const l of f.levels)
        for (const tpl of l.specs) {
          let d: Drill;
          try {
            d = generate({ ...tpl, key: 0, tempo: 80 });
          } catch {
            continue;
          }
          if (!d.notes?.length) continue;
          for (const v of [d, ...sessionVariants(d)]) {
            n++;
            const m = misplaced(v, true);
            if (m) bad.push(`${l.id}: ${m}`);
          }
        }
    expect(n).toBeGreaterThan(1000);
    expect(bad).toEqual([]);
  }, 240_000); // the whole catalog, both layouts: ~20 s alone, slower beside other files

  it('a dotted or reverse-dotted figure never goes into the triplet stage (coordinator 2026-12-05); even 8ths still do', () => {
    // Stretched by ⅔ a dotted 8th + 16th became ½ + ⅙ — three pairs to two beats, across the beat. canTrip now needs even
    // 8ths; these items keep their own rhythm (their speed stage climbs in their own note value, playOf).
    const ds = levelDrills('scales-11');
    const dotted = ds.filter((x) => /dotted/.test(x.itemId));
    expect(dotted.length).toBeGreaterThanOrEqual(2);
    for (const d of dotted) {
      expect(canTrip(d, SPEED), d.itemId).toBe(false);
      expect(sessionVariants(d).some((v) => v.notes.some((n) => onGrid(n.beat, 1 / 3) && !onGrid(n.beat, 0.25))), d.itemId).toBe(false);
    }
    const even = generate({ family: 'scales', kind: 'scale', hands: 'R', octaves: 2, key: 0, tempo: 80 } as Drill['spec']);
    expect(canTrip(even, SPEED)).toBe(true);
  });

  it('a lone swung pair (⅔ + ⅓) stays two 8ths, as swing is written; beside a triplet beat it joins the triplets', () => {
    const n = (beat: number, dur: number): ExpNote => ({ pitch: 60, beat, dur, hand: 'R' }) as ExpNote;
    const run = (xs: ExpNote[]) => voicesOf(drillOf(xs))[0].evs;
    const lone = run([n(0, 1), n(1, 2 / 3), n(5 / 3, 1 / 3), n(2, 2)]);
    expect(lone.filter((x) => x.tup !== undefined)).toEqual([]);
    expect(lone.map((x) => x.dur)).toEqual([1, 0.5, 0.5, 2]);
    const beside = run([n(0, 1 / 3), n(1 / 3, 1 / 3), n(2 / 3, 1 / 3), n(1, 2 / 3), n(5 / 3, 1 / 3), n(2, 2)]);
    expect(beside.slice(0, 5).every((x) => x.tup !== undefined)).toBe(true);
    // the cursor's places are the notes' own beats
    expect(beside.map((x) => +x.at.toFixed(3))).toEqual([0, 0.333, 0.667, 1, 1.667, 2]);
  });

  it('rests and ties beside a triplet beat and a swung beat fill the bar exactly (review 2026-12-05)', () => {
    const n = (beat: number, dur: number): ExpNote => ({ pitch: 60, beat, dur, hand: 'R' }) as ExpNote;
    const trip = [n(0, 1 / 3), n(1 / 3, 1 / 3)];
    const cases: ExpNote[][] = [
      [...trip, n(2 / 3, 1 / 3), n(2, 2 / 3), n(8 / 3, 1 / 3)], // a triplet beat, a rest, a swung pair, a rest to the bar line
      [n(0, 2 / 3), n(2 / 3, 1 / 3), n(2, 1 / 3)], // a swung pair then a rest (it came out 3½ beats)
      [...trip, n(2 / 3, 2), n(3, 1)], // a triplet's last note tied over a beat into a later triplet beat
      [...trip, n(2 / 3, 1 / 3), n(1, 2 / 3), n(3, 1)], // a triplet beat, a ⅔ note and its ⅓ rest, a plain rest
    ];
    for (const xs of cases) {
      const items = voicesOf(drillOf(xs))[0].evs;
      const label = xs.map((x) => `${+x.beat.toFixed(3)}/${+x.dur.toFixed(3)}`).join(' ');
      expect(items.reduce((s, x) => s + timeOf(x), 0), label).toBeCloseTo(4, 6);
      let at = 0;
      for (const x of items) {
        if (onGrid(x.at, 1)) expect(at, `${label}: the event at ${x.at}`).toBeCloseTo(x.at, 6);
        at += timeOf(x);
      }
    }
  });

  it('a chord with a graced note of its own at the same time is one head group (the graced note leads), not a stray 16th', () => {
    const xs = [{ pitch: 62, beat: 0, dur: 4, hand: 'R', chordId: 1 }, { pitch: 64, beat: 0, dur: 4, hand: 'R', graces: [{ pitch: 63, slash: true }] }, { pitch: 70, beat: 0, dur: 4, hand: 'R', chordId: 1 }] as ExpNote[];
    const items = voicesOf(drillOf(xs))[0].evs;
    expect(items.length).toBe(1);
    expect(items[0].dur).toBe(4);
    expect(items[0].midis).toEqual([62, 64, 70]);
    expect(items[0].graces?.map((g) => g.pitch)).toEqual([63]);
  });
});
