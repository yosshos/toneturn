import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { hasTimeline } from '../src/engine/drills/timeline';
import { subDrill } from '../src/engine/drills/stages';
import { lineItems, type StaffItem } from '../src/engine/staffItems';
import type { Drill, ExpNote } from '../src/engine/drills/types';

// Owner 2026-12-05: advanced-2's right hand (3:2) was drawn as plain 8ths — three 8ths a beat, so a bar line came mid-
// system in one hand only. Triplets are now written 3 in the time of 2 (staffItems `tup`, NoteStaff's "3"), so every
// written value adds up to where the next note really starts and both hands meet at each bar line. Notation only: `at`
// (the cursor, the grading) is the note's own beat, as before.

const firstOfChord = (ns: ExpNote[]) => ns.filter((n, i) => n.chordId === undefined || ns.findIndex((m) => m.chordId === n.chordId) === i);
const onGrid = (x: number, step: number) => Math.abs(x / step - Math.round(x / step)) < 1e-3;
/** Triplet content: an onset or a length on the ⅙ grid but off the 16th grid. */
const hasTriplets = (d: Drill) => d.notes.some((n) => (!onGrid(n.beat, 0.25) && onGrid(n.beat, 1 / 6)) || (!onGrid(n.dur, 0.25) && onGrid(n.dur, 1 / 6)));

/** Each hand's one-bar lines, as DrillStaff lays them out (single voice). */
function lines(d: Drill): { hand: string; li: number; items: StaffItem[] }[] {
  const qk = d.pulse === 8 ? 0.5 : 1;
  const meter = (d.meter || 4) * qk;
  const out: { hand: string; li: number; items: StaffItem[] }[] = [];
  for (const hand of ['R', 'L'] as const) {
    const ns = d.notes.filter((n) => n.hand === hand);
    if (!ns.length) continue;
    const all = firstOfChord(ns);
    const by = new Map<number, ExpNote[]>();
    for (const n of all) {
      const li = Math.floor((n.beat * qk) / meter + 1e-6);
      by.set(li, [...(by.get(li) ?? []), n]);
    }
    for (const [li, xs] of by) out.push({ hand, li, items: lineItems({ xs, all, ns, lineStart: li * meter, lineEnd: li * meter + meter, barEnd: (q) => Math.ceil(q / meter - 1e-6) * meter, qk, shift: 0 }).items });
  }
  return out;
}

/** Where the written values put each item (from the line's start) vs where it really starts; `beats` only: on-beat items. */
function misplaced(d: Drill, beatsOnly = false): string | null {
  const meter = (d.meter || 4) * (d.pulse === 8 ? 0.5 : 1);
  for (const { hand, li, items } of lines(d)) {
    let cum = li * meter;
    for (const x of items) {
      if ((!beatsOnly || onGrid(x.at, 1)) && Math.abs(cum - x.at) > 1e-3) return `${d.itemId} ${hand} bar ${li + 1}: the item at ${x.at.toFixed(3)} is written at ${cum.toFixed(3)}`;
      cum += x.dur;
    }
  }
  return null;
}

const levelDrills = (id: string): Drill[] => {
  const l = catalog().flatMap((f) => f.levels).find((x) => x.id === id)!;
  return l.specs.map((tpl) => generate({ ...tpl, key: 0, tempo: 80 }));
};

describe('triplets are written 3 in the time of 2 (owner 2026-12-05)', () => {
  it('advanced-2 (3:2, 4:3) and the swapped / moving-figure polyrhythms: every value adds up, both hands meet at each bar line', () => {
    for (const id of ['advanced-2', 'advanced-6', 'advanced-7', 'advanced-11']) {
      const ds = levelDrills(id);
      expect(ds.length).toBeGreaterThan(0);
      for (const d of ds) {
        expect(misplaced(d), id).toBeNull();
        const trip = lines(d).flatMap((l) => l.items).filter((x) => x.n && !onGrid(x.n.dur, 0.25));
        expect(trip.length, `${id} has triplet notes`).toBeGreaterThan(0);
        expect(trip.every((x) => x.tup !== undefined)).toBe(true);
      }
    }
  });

  it('a 16th triplet on the beat (the Harris triplet device), then 8ths', () => {
    const ds = levelDrills('k-harrisline-25').filter((d) => d.notes.some((n) => Math.abs(n.dur - 1 / 6) < 1e-3));
    expect(ds.length).toBeGreaterThan(0);
    for (const d of ds) expect(misplaced(d)).toBeNull();
  });

  it('the key session in triplets (scales, arpeggios ×3): the run, its last beat and the held top note line up', () => {
    for (const f of catalog().filter((x) => x.id === 'scales' || x.id === 'arpeggios'))
      for (const l of f.levels)
        for (const tpl of l.specs) {
          let d: Drill;
          try {
            d = subDrill(generate({ ...tpl, key: 0, tempo: 80 }), 3);
          } catch {
            continue;
          }
          // (a dotted figure ×3 — ½ + ⅙ across the beat — is no triplet: left as it was)
          if (/dotted/.test(d.itemId)) continue;
          if (!d.notes.length || hasTimeline(d) || !d.notes.every((n) => onGrid(n.beat, 1 / 6) || onGrid(n.beat, 0.25))) continue;
          expect(misplaced(d, true), l.id).toBeNull();
        }
  });

  it('every level item with triplets, in every course: each bar line where the beats say', () => {
    const bad: string[] = [];
    for (const f of catalog())
      for (const l of f.levels)
        for (const tpl of l.specs) {
          let d: Drill;
          try {
            d = generate({ ...tpl, key: 0, tempo: 80 });
          } catch {
            continue;
          }
          if (!d.notes?.length || hasTimeline(d) || !hasTriplets(d) || d.notes.some((n) => n.graces?.length || n.staffVoice === 2)) continue;
          const m = misplaced(d, true);
          if (m) bad.push(`${l.id}: ${m}`);
        }
    expect(bad).toEqual([]);
  });

  it('a lone swung pair (⅔ + ⅓) stays two 8ths, as swing is written; beside a triplet beat it joins the triplets', () => {
    const n = (beat: number, dur: number): ExpNote => ({ pitch: 60, beat, dur, hand: 'R' }) as ExpNote;
    const run = (xs: ExpNote[]) => lineItems({ xs, all: xs, ns: xs, lineStart: 0, lineEnd: 4, barEnd: (q) => Math.ceil(q / 4 - 1e-6) * 4, qk: 1, shift: 0 }).items;
    const lone = run([n(0, 1), n(1, 2 / 3), n(5 / 3, 1 / 3), n(2, 2)]);
    expect(lone.filter((x) => x.tup !== undefined)).toEqual([]);
    expect(lone.map((x) => x.dur)).toEqual([1, 0.5, 0.5, 2]);
    const beside = run([n(0, 1 / 3), n(1 / 3, 1 / 3), n(2 / 3, 1 / 3), n(1, 2 / 3), n(5 / 3, 1 / 3), n(2, 2)]);
    expect(beside.slice(0, 5).every((x) => x.tup !== undefined)).toBe(true);
    // the cursor's places are the notes' own beats
    expect(beside.map((x) => +x.at.toFixed(3))).toEqual([0, 0.333, 0.667, 1, 1.667, 2]);
  });
});
