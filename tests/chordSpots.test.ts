// Chord symbols over the staff (owner 2026-12-05, ii–V–I with triads in A♭: the chart row's four equal cells stood
// apart from the narrower, centred staff, and the second chord of a bar was never over its beat-3 notes). Each symbol
// is now anchored to the drawn item at its chord's onset (chordSpots.ts → NoteStaff's head x through the SVG matrix).
// The sweep: for every drill that shows chord symbols on a staff, each symbol's x equals its chord's first-note x.
import { describe, expect, it } from 'vitest';
import { chartChords, lineChordSpots, shareAtItem } from '../src/engine/chordSpots';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { inferVoices, lineItems } from '../src/engine/staffItems';
import { hasTimeline, staffLines } from '../src/engine/drills/timeline';
import { isDrumDrill } from '../src/engine/drills/events';
import type { Drill, ExpNote } from '../src/engine/drills/types';
import { notationHidden } from '../src/engine/drills/channel';

describe('chartChords: a bar shares its length among its symbols', () => {
  const at = (k: number) => k * 4;
  const len = () => 4;
  it('two chords in 4/4: beats 1 and 3', () => {
    expect(chartChords(['Bbm Eb', 'Ab'], at, len).map((c) => [c.sym, c.q, c.end])).toEqual([
      ['Bbm', 0, 2],
      ['Eb', 2, 4],
      ['Ab', 4, 8],
    ]);
  });
  it('"/" holds the chord before, a lone "%" repeats the bar', () => {
    expect(chartChords(['C / / G', '%'], at, len).map((c) => [c.sym, c.q, c.end])).toEqual([
      ['C', 0, 3],
      ['G', 3, 4],
      ['C', 4, 7],
      ['G', 7, 8],
    ]);
  });
});

describe('lineChordSpots: a symbol stands on the drawn item at its onset', () => {
  const chords = chartChords(['Bbm Eb', 'Ab'], (k) => k * 4, () => 4);
  it('an item starts there: that item', () => {
    expect(lineChordSpots(chords, [0, 2, 4], 0, 8).map((s) => s.item)).toEqual([0, 1, 2]);
  });
  it('a note held across the change: between the items, in proportion', () => {
    expect(lineChordSpots(chords, [0, 4], 0, 8).map((s) => s.item)).toEqual([0, 0.5, 1]);
  });
  it('only the chords of this line', () => {
    expect(lineChordSpots(chords, [4], 4, 8).map((s) => s.sym)).toEqual(['Ab']);
  });
  it('the x is the head x of that item (never a share of the bar or the card)', () => {
    const xs = [0.3, 0.42, 0.61, 0.9];
    expect(shareAtItem(xs, 1)).toBeCloseTo(0.42, 9);
    expect(shareAtItem(xs, 0.5)).toBeCloseTo(0.36, 9);
  });
});

/** The drills DrillStaff draws with chord symbols over the staff (DrillScore: a staff, a chart; not drums, an ear card, a voice-leading score). */
const onStaff = (d: Drill): boolean => !!d.chart?.length && d.notes.length > 0 && !isDrumDrill(d) && !notationHidden(d) && !d.goal.vl;
const firstOfChord = (ns: ExpNote[]) => ns.filter((n, i) => n.chordId === undefined || ns.findIndex((m) => m.chordId === n.chordId) === i);

/**
 * Every drill of the catalogues that shows chord symbols on its staff: each spec in its level's first key (a level whose
 * first spec has no chart is a level without charts — generating every spec of the catalogue takes minutes), and the
 * cadence charts in A♭ too (the owner's key).
 */
function chartDrills(): Drill[] {
  const out: Drill[] = [];
  const seen = new Set<string>();
  const gen = (s: Parameters<typeof generate>[0]): Drill | null => {
    try {
      return generate(s);
    } catch {
      return null;
    }
  };
  for (const f of [...catalog(), ...guitarCatalog()])
    for (const l of f.levels) {
      // (a level's keys are a list, or a word such as 'major': every key, from C)
      const ks = Array.isArray(l.keys) ? (l.keys as number[]) : [];
      const k0 = ks[0] ?? 0;
      if (!l.specs.length || !gen({ ...l.specs[0], key: k0 })?.chart?.length) continue;
      for (const s of l.specs) {
        const keys = [k0, ...(f.id.includes('cadlib') && ks.includes(8) && k0 !== 8 ? [8] : [])];
        for (const key of keys) {
          const d = gen({ ...s, key });
          if (!d || !onStaff(d) || seen.has(d.itemId)) continue;
          seen.add(d.itemId);
          out.push(d);
        }
      }
    }
  return out;
}

describe('sweep: every chord symbol over a staff stands on its chord’s first note', () => {
  const drills = chartDrills();
  it('the sweep has the ii–V–I triads drills (and more)', () => {
    expect(drills.some((d) => d.itemId.includes('set:iivi-triads'))).toBe(true);
    expect(drills.length).toBeGreaterThan(20);
  });
  it('each symbol’s x equals the x of the top staff’s first note at its onset (any layout of the heads)', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const d of drills) {
      const qk = d.pulse === 8 ? 0.5 : 1;
      const meter = (d.meter || 4) * qk;
      const voiced = inferVoices(d.notes);
      const rh = voiced.filter((n) => n.hand === 'R');
      const top = rh.length ? rh : voiced.filter((n) => n.hand === 'L');
      const bars = hasTimeline(d) ? staffLines(d, 0).flatMap((l) => l.bars) : null;
      const end = Math.max(...d.notes.map((n) => (n.beat + n.dur) * qk), bars ? bars[bars.length - 1].from + bars[bars.length - 1].len : 0);
      const chords = chartChords(d.chart!, (k) => bars?.[k]?.from ?? k * meter, (k) => bars?.[k]?.len ?? meter);
      const xs0 = firstOfChord(top);
      const { items } = lineItems({ xs: xs0, all: xs0, ns: top, lineStart: 0, lineEnd: end + meter, barEnd: (q) => Math.ceil(q / meter - 1e-6) * meter, qk, shift: 0 });
      const ats = items.map((x) => x.at);
      // any monotone layout of the heads (NoteStaff's xs: one per item, then the staff's end)
      const xs = [...items.map((_, i) => 0.12 + (0.8 * Math.sqrt(i + 1)) / Math.sqrt(items.length + 1)), 0.97];
      for (const s of lineChordSpots(chords, ats, 0, end + meter, items.map((x) => !!x.n))) {
        // the chord's first note on the top staff (its notes start on the chord's onset)
        const head = items.findIndex((x) => x.n && Math.abs(x.n.beat * qk - s.q) < 1e-6);
        if (head < 0) continue;
        checked++;
        const x = shareAtItem(xs, s.item);
        if (x === null || Math.abs(x - xs[head]) > 1e-6) bad.push(`${d.itemId} ${s.sym}@${s.q}: x ${x} vs head ${xs[head]}`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(checked).toBeGreaterThan(100);
  });
  it('ii–V–I with triads in A♭: B♭m and E♭ over beats 1 and 3 of bars 1 and 3, A♭ over bars 2 and 4', () => {
    const d = drills.find((x) => x.itemId.includes('set:iivi-triads~root') && x.itemId.includes(':8:'));
    expect(d).toBeDefined();
    const cs = chartChords(d!.chart!, (k) => k * 4, () => 4);
    expect(cs.map((c) => `${c.sym}@${c.q}`)).toEqual(['Bbm@0', 'Eb@2', 'Ab@4', 'Bbm@8', 'Eb@10', 'Ab@12']);
    for (const c of cs) expect(d!.notes.some((n) => n.hand === 'R' && n.beat === c.q), c.sym).toBe(true);
  });
});
