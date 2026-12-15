import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { hasTimeline, staffLines } from '../src/engine/drills/timeline';
import { subDrill, type StageInfo } from '../src/engine/drills/stages';
import { canTrip } from '../src/engine/drills/keyCoach';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { hasQuarters } from '../src/engine/drills/rubato';
import { inferVoices, lineItems, type StaffItem } from '../src/engine/staffItems';
import type { Drill, ExpNote } from '../src/engine/drills/types';

// Owner 2026-12-05: advanced-2's right hand (3:2) was drawn as plain 8ths — three 8ths a beat, so a bar line came mid-
// system in one hand only; a scan found the same in 2775 places (triplets, 32nds, 5:4 / 7:4, a chord with a graced note
// beside it). Every subdivision is now written exactly (staffItems: triplets 3 in the time of 2, other tuplets n:m, 32nds
// as 32nds), so the written values add up to where each beat really starts and both hands meet at each bar line.
// Notation only: `at` (the cursor, the grading) is the note's own beat, as before.

const firstOfChord = (ns: ExpNote[]) => ns.filter((n, i) => n.chordId === undefined || ns.findIndex((m) => m.chordId === n.chordId) === i);
const onGrid = (x: number, step: number) => Math.abs(x / step - Math.round(x / step)) < 1e-3;

/** A hand's notes as DrillStaff draws them: held notes over a moving line as two voices, an ornament as its one written head. */
function staffNotes(d: Drill, hand: 'R' | 'L'): ExpNote[] {
  const v0 = inferVoices(d.notes).filter((n) => n.hand === hand);
  const hidden = new Set<ExpNote>();
  const add: ExpNote[] = [];
  for (const o of (d.ornaments ?? []).filter((x) => x.hand === hand)) {
    const g = v0.filter((n) => n.beat >= o.beat - 1e-6 && n.beat < o.beat + o.dur - 1e-6);
    if (!g.length) continue;
    g.forEach((n) => hidden.add(n));
    add.push({ pitch: o.pitch, beat: o.beat, dur: o.dur, hand: o.hand } as ExpNote);
  }
  return [...v0.filter((n) => !hidden.has(n)), ...add].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
}

/** Each hand's lines as DrillStaff splits them (one bar a line, or two; a timeline drill by its own lines). */
function lines(d: Drill, oneBar: boolean): { hand: string; from: number; items: StaffItem[] }[] {
  const qk = d.pulse === 8 ? 0.5 : 1;
  const meter = (d.meter || 4) * qk;
  const per = meter * (meter >= 6 || oneBar ? 1 : 2);
  const sl = hasTimeline(d) ? staffLines(d, 8) : null;
  const lineAt = (q: number) => (sl ? Math.max(0, sl.findIndex((l) => q < l.to - 1e-6)) : Math.floor(q / per + 1e-6));
  const out: { hand: string; from: number; items: StaffItem[] }[] = [];
  for (const hand of ['R', 'L'] as const) {
    const ns = staffNotes(d, hand);
    if (!ns.length) continue;
    const all = firstOfChord(ns);
    const by = new Map<number, ExpNote[]>();
    for (const n of all) by.set(lineAt(n.beat * qk), [...(by.get(lineAt(n.beat * qk)) ?? []), n]);
    for (const [li, xs] of by) {
      const from = sl ? sl[li].from : li * per;
      const to = sl ? sl[li].to : from + per;
      const barEnd = (q: number) => {
        if (!sl) return Math.ceil(q / meter - 1e-6) * meter;
        const b = sl[li].bars.find((x) => q < x.from + x.len - 1e-6) ?? sl[li].bars[sl[li].bars.length - 1];
        return b.from + b.len;
      };
      out.push({ hand, from, items: lineItems({ xs, all, ns, lineStart: from, lineEnd: to, barEnd, qk, shift: 0 }).items });
    }
  }
  return out;
}

/** Where the written values put each item (per voice, from the line's start) vs where it really starts. `beatsOnly`: the
 *  items on a beat (a lone swung pair, ⅔ + ⅓, is written as two 8ths inside its beat, as swing is). */
function misplaced(d: Drill, beatsOnly: boolean): string | null {
  const qk = d.pulse === 8 ? 0.5 : 1;
  for (const oneBar of [true, false])
    for (const { hand, from, items } of lines(d, oneBar)) {
      const cum: Record<number, number> = {};
      for (const x of items) {
        const v = x.v ?? 1;
        const at = cum[v] ?? from;
        if ((!beatsOnly || onGrid(x.at, qk)) && Math.abs(at - x.at) > 1e-3) return `${d.itemId} ${hand}${oneBar ? '' : ' (two bars a line)'}: the item at ${x.at.toFixed(3)} is written at ${at.toFixed(3)}`;
        cum[v] = at + x.dur;
      }
    }
  return null;
}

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
    const all = [held, ...xs];
    const { items } = lineItems({ xs, all, ns: all, lineStart: 20, lineEnd: 24, barEnd: () => 24, qk: 1, shift: 0 });
    let at = 20;
    for (const x of items) {
      expect(x.at, `item at ${x.at}`).toBeCloseTo(at, 2);
      at += x.dur;
    }
    expect(at).toBeCloseTo(24, 2);
  });
});

describe('every subdivision is written exactly: both hands meet at each beat and bar line (owner 2026-12-05)', () => {
  it('advanced-2 (3:2, 4:3) and the swapped / moving-figure polyrhythms: every value adds up, the triplets marked', () => {
    for (const id of ['advanced-2', 'advanced-6', 'advanced-7', 'advanced-11']) {
      const ds = levelDrills(id);
      expect(ds.length).toBeGreaterThan(0);
      for (const d of ds) {
        expect(misplaced(d, false), id).toBeNull();
        const trip = lines(d, true).flatMap((l) => l.items).filter((x) => x.n && !onGrid(x.n.dur, 0.25));
        expect(trip.length, `${id} has triplet notes`).toBeGreaterThan(0);
        expect(trip.every((x) => x.tup !== undefined)).toBe(true);
      }
    }
  });

  it('32nds (the trill at 8 a beat), sextuplets (6 a beat), the 16th triplet on the beat, 5:4 / 5:3 / 7:4', () => {
    for (const id of ['fingers-11', 'k-harrisline-25', 'k-rhythm-6'])
      for (const d of levelDrills(id)) expect(misplaced(d, false), id).toBeNull();
    const trill32 = levelDrills('fingers-11').find((d) => d.notes.some((n) => Math.abs(n.dur - 0.125) < 1e-6))!;
    expect(lines(trill32, true).flatMap((l) => l.items).some((x) => x.n && Math.abs(x.dur - 0.125) < 1e-6)).toBe(true);
    const cross = levelDrills('k-rhythm-6').flatMap((d) => lines(d, true).flatMap((l) => l.items)).filter((x) => x.ratio);
    expect(new Set(cross.map((x) => x.ratio!.join(':')))).toEqual(new Set(['5:4', '5:3', '7:4']));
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
    const run = (xs: ExpNote[]) => lineItems({ xs, all: xs, ns: xs, lineStart: 0, lineEnd: 4, barEnd: (q) => Math.ceil(q / 4 - 1e-6) * 4, qk: 1, shift: 0 }).items;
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
      const items = lineItems({ xs, all: xs, ns: xs, lineStart: 0, lineEnd: 4, barEnd: (q) => Math.ceil(q / 4 - 1e-6) * 4, qk: 1, shift: 0 }).items;
      const label = xs.map((x) => `${+x.beat.toFixed(3)}/${+x.dur.toFixed(3)}`).join(' ');
      expect(items.reduce((s, x) => s + x.dur, 0), label).toBeCloseTo(4, 6);
      let at = 0;
      for (const x of items) {
        if (onGrid(x.at, 1)) expect(at, `${label}: the item at ${x.at}`).toBeCloseTo(x.at, 6);
        at += x.dur;
      }
    }
  });

  it('a chord with a graced note of its own at the same time is one head group (the graced note leads), not a stray 16th', () => {
    const xs = [{ pitch: 62, beat: 0, dur: 4, hand: 'R', chordId: 1 }, { pitch: 64, beat: 0, dur: 4, hand: 'R', graces: [{ pitch: 63, slash: true }] }, { pitch: 70, beat: 0, dur: 4, hand: 'R', chordId: 1 }] as ExpNote[];
    const all = firstOfChord(xs);
    const items = lineItems({ xs: all, all, ns: xs, lineStart: 0, lineEnd: 4, barEnd: () => 4, qk: 1, shift: 0 }).items;
    expect(items.length).toBe(1);
    expect(items[0].n?.pitch).toBe(64);
    expect(items[0].dur).toBe(4);
    expect([...(items[0].extra ?? [])].sort()).toEqual([62, 70]);
  });
});
