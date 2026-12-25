// Chord symbols over the staff (owner 2026-12-05, ii–V–I with triads in A♭: the chart row's four equal cells stood
// apart from the narrower, centred staff, and the second chord of a bar was never over its beat-3 notes). Each symbol
// is now written on the drawn item at its chord's onset (staff part 4: chordSpots.chartChords → drillPiece's chords →
// ScoreView writes each symbol as a VexFlow annotation on the top staff's event sounding at its onset). The sweep: for
// every drill that shows chord symbols on a staff, each symbol stands on the event that starts at its onset.
import { describe, expect, it } from 'vitest';
import { chartChords } from '../src/engine/chordSpots';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import { isDrumDrill } from '../src/engine/drills/events';
import type { Drill } from '../src/engine/drills/types';
import { notationHidden } from '../src/engine/drills/channel';
import { cachedDrill, families, levelKeys } from '../src/engine/drills/plan';
import { hasTimeline } from '../src/engine/drills/timeline';
import { colourSpans } from '../src/engine/verdict/keyNotes';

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

/** The drills the take's staff draws with chord symbols over the staff (DrillScore: a staff, a chart; not drums, an ear card, a voice-leading score). */
const onStaff = (d: Drill): boolean => !!d.chart?.length && d.notes.length > 0 && !isDrumDrill(d) && !notationHidden(d) && !d.goal.vl;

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
  it('each symbol stands on the top staff event at its onset (ScoreView chordRow: the event sounding there, never a share of the bar)', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const d of drills) {
      const { piece } = drillPiece(d);
      if (!piece.notes.some((n) => n.hand === 'R')) continue;
      const lay = layoutPiece(piece);
      for (const c of piece.chords ?? []) {
        const q = piece.bars[c.bar].start + c.at;
        const b = lay[c.bar];
        const b0 = piece.bars[c.bar].start;
        // as drawScore picks it: the second voice's note when only it starts on the chord (a held note in voice 1 over it),
        // else the first voice's event whose span [at, next at) holds the chord's onset
        const starts = (l: typeof b.hands.R | undefined) => !!l?.some((x) => x.midis.length && Math.abs(b0 + x.at - q) < 1e-6);
        const evs = !starts(b.hands.R) && starts(b.hands2?.R) ? b.hands2!.R! : b.hands.R;
        const j = evs.findIndex((e, k) => q >= b0 + e.at - 1e-6 && q < b0 + (evs[k + 1]?.at ?? b.beats) - 1e-6);
        if (j < 0) {
          bad.push(`${d.itemId} ${c.sym}@${q}: no event`);
          continue;
        }
        // a top-staff note starts on the chord's onset: the symbol is on that very event
        if (piece.notes.some((n) => n.hand === 'R' && Math.abs(n.start - q) < 1e-6)) {
          checked++;
          if (Math.abs(b0 + evs[j].at - q) > 1e-6) bad.push(`${d.itemId} ${c.sym}@${q}: on the event at ${b0 + evs[j].at}`);
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(checked).toBeGreaterThan(100);
  });
  it('three chords in a bar stand on the beats they are played on, not on thirds of the bar (2026-12-25)', () => {
    const drill = (family: string, kind: string, option: number, hands = 'R') => cachedDrill({ family, kind, option, hands, key: 0 } as never);
    const spots = (d: Drill) => drillPiece(d).piece.chords!.slice(0, 4).map((c) => `${c.sym}@${c.bar * 4 + c.at}`);
    expect(drill('k-dimcol', 'dc-lower', 1).chart![0]).toBe('B°7 G7 C6 /');
    expect(spots(drill('k-dimcol', 'dc-lower', 1))).toEqual(['B°7@0', 'G7@1', 'C6@2', 'B°7@4']);
    expect(spots(drill('k-gospel', 'gs-walk', 0, 'RL'))).toEqual(['C@0', 'B♭/D@2', 'C/E@3', 'Fmaj7@4']);
    // every drill: no bar of the chart is split into lengths its beats do not have
    const bad = new Set<string>();
    for (const inst of ['piano', 'guitar', 'bass'] as const)
      for (const f of families(inst)) for (const l of f.levels) for (const s of l.specs) {
        let d: Drill;
        try { d = cachedDrill({ ...s, key: levelKeys(l, 'fifths-up')[0] } as never); } catch { continue; }
        if (!d.chart?.length || hasTimeline(d)) continue;
        for (const b of d.chart) {
          const n = (b ?? '').split(/\s+/).filter(Boolean).length;
          if (n > 1 && ((2 * (d.meter || 4)) / n) % 1) bad.add(`${l.id} ${s.kind}: ${b}`);
        }
      }
    expect([...bad]).toEqual([]);
  }, 300_000);
  it('the key notes of a held chord are read for as long as it is held: C7♭9 for two beats of "C7♭9 / F7♯9 B♭7♭9"', () => {
    const sp = colourSpans({ chart: ['C7♭9 / F7♯9 B♭7♭9'], meter: 4, beats: 4, title: { en: '', he: '' }, spec: { family: 'x' } } as never);
    expect(sp.map((s) => [s.from, s.to])).toEqual([[0, 2], [2, 3], [3, 4]]);
  });
  it('ii–V–I with triads in A♭: B♭m and E♭ over beats 1 and 3 of bars 1 and 3, A♭ over bars 2 and 4', () => {
    const d = drills.find((x) => x.itemId.includes('set:iivi-triads~root') && x.itemId.includes(':8:'));
    expect(d).toBeDefined();
    const cs = chartChords(d!.chart!, (k) => k * 4, () => 4);
    expect(cs.map((c) => `${c.sym}@${c.q}`)).toEqual(['Bbm@0', 'Eb@2', 'Ab@4', 'Bbm@8', 'Eb@10', 'Ab@12']);
    for (const c of cs) expect(d!.notes.some((n) => n.hand === 'R' && n.beat === c.q), c.sym).toBe(true);
  });
});
