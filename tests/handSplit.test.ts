// The hand-split axis (owner 2026-12-08, memory hand-split-axis): the same voicing with another LH / RH split (1+3, 2+2,
// 3+1 …) as a general axis of the variation table. A principle sweep over every piano chord / voicing item: each split
// offered keeps the written notes exactly (the same voicing, another fingering), puts each note on its hand's staff, fits
// each hand's reach, and is graded on the notes as usual — MIDI cannot tell the hands apart, so the split itself is not
// graded. T0–T2 keep the natural split; the engine rotates the splits from T3, least-used first.

import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { axesFor, axisDrill, axisUse, splitChords, splitsFor, splitFrom, axisVarLong, type AxisVar } from '../src/engine/drills/variationAxes';
import { pickVariation, varyLong, varyPhrase, type VaryCtx } from '../src/engine/drills/variation';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

const P = families('piano');
// (the accented notes — a voicing's top — louder, as written)
const perfect = (d: Drill): PlayedNote[] =>
  d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, d.startBpm), off: expTimeMs(d, n.beat + n.dur, d.startBpm) - 20, vel: n.accent ? 100 : 60 }));
/** The chord-set verdict only: every written note matched and right, nothing wrong (touch and timing aside). */
const notesOk = (d: Drill, ps: PlayedNote[]) => {
  const m = analyzeTake(d, d.startBpm, ps);
  // (a hand played an octave away is "right but displaced" — m.octave, never clean)
  return m.wrong === 0 && m.missing === 0 && m.accuracy === 1 && !m.octave;
};

/** Every piano item with chord sets (two keys each: C and F♯). */
function chordItems(): Drill[] {
  const out: Drill[] = [];
  for (const f of P)
    for (const l of f.levels)
      for (let k = 0; k < l.specs.length; k++) {
        let ds: Drill[];
        try {
          ds = specDrills(l, k, 'fifths-up');
        } catch {
          continue;
        }
        for (const d of ds) if ((d.spec.key === 0 || d.spec.key === 6) && d.goal.chordSets?.length) out.push(d);
      }
  return out;
}
const ITEMS = chordItems();
const chordsOf = (d: Drill) => {
  const by = new Map<number, number[]>();
  d.notes.forEach((n, i) => n.chordId !== undefined && by.set(n.chordId, [...(by.get(n.chordId) ?? []), i]));
  return [...by.values()];
};

describe('the sweep: every voicing family', () => {
  it('the sweep sees many chord items, and the split reaches several voicing families', () => {
    const fams = new Set(ITEMS.filter((d) => splitsFor(d).length).map((d) => d.spec.family));
    expect(ITEMS.length).toBeGreaterThan(100);
    expect(fams.size).toBeGreaterThanOrEqual(4);
  });

  it('each offered split: the same notes, the lowest ones in the LH, each hand within an octave, graded like the plain item', () => {
    let checked = 0;
    for (const d of ITEMS) {
      for (const v of splitsFor(d)) {
        if (v.kind !== 'split') continue;
        const x = axisDrill(d, v)!;
        expect(x, `${d.itemId} ${v.lh}`).not.toBeNull();
        expect(x.itemId).toBe(`${d.itemId}:split-${v.lh}`);
        expect(x.notes.map((n) => [n.pitch, n.beat, n.dur])).toEqual(d.notes.map((n) => [n.pitch, n.beat, n.dur]));
        expect(x.goal).toEqual(d.goal);
        const cs = chordsOf(x);
        const orig = chordsOf(d);
        cs.forEach((idx, ci) => {
          const pcs = [...idx].sort((a, b) => x.notes[a].pitch - x.notes[b].pitch).map((i) => x.notes[i].pitch % 12);
          const was = [...orig[ci]].sort((a, b) => d.notes[a].pitch - d.notes[b].pitch).map((i) => d.notes[i].pitch % 12);
          expect(pcs, `${x.itemId} chord ${ci}`).toEqual(was);
          const L = idx.filter((i) => x.notes[i].hand === 'L').map((i) => x.notes[i].pitch);
          const R = idx.filter((i) => x.notes[i].hand === 'R').map((i) => x.notes[i].pitch);
          expect(L.length, x.itemId).toBe(v.lh);
          expect(Math.max(...L) - Math.min(...L)).toBeLessThanOrEqual(12);
          expect(Math.max(...R) - Math.min(...R)).toBeLessThanOrEqual(12);
          expect(Math.max(...L)).toBeLessThan(Math.min(...R));
        });
        // the written notes, played: right (the hands are not graded — MIDI cannot see them)
        expect(notesOk(x, perfect(x)), `${x.itemId}`).toBe(true);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('an item that is not a block-chord voicing (single lines, held notes, two-note chords) takes no split', () => {
    for (const f of P.filter((x) => x.id === 'scales' || x.id === 'arpeggios'))
      for (const l of f.levels.slice(0, 3)) for (const d of specDrills(l, 0, 'fifths-up').slice(0, 2)) expect(splitsFor(d), d.itemId).toEqual([]);
  });
});

describe('tiers and rotation', () => {
  const d = ITEMS.find((x) => splitsFor(x).length >= 2)!;
  it('T0–T2 (or an unknown tier): the natural split only; from T3 the splits are offered', () => {
    // the pair table's home row (build / connect △3); comping two-hand voicings from L7; scales never (VL §18.3)
    expect(splitFrom()).toBe(3);
    expect(splitFrom('connect')).toBe(3);
    expect(splitFrom('comping')).toBe(7);
    expect(splitFrom('scales')).toBeNull();
    expect(axesFor(d, 6, { sub: 'comping' }).some((a) => a.kind === 'split')).toBe(false);
    expect(axesFor(d, 7, { sub: 'comping' }).some((a) => a.kind === 'split')).toBe(true);
    for (const t of [undefined, 0, 1, 2]) expect(axesFor(d, t).some((a) => a.kind === 'split'), `tier ${t}`).toBe(false);
    expect(axesFor(d, 3).filter((a) => a.kind === 'split').length).toBeGreaterThanOrEqual(2);
  });
  it('the engine rotates it: the least-used axis first; the split counts as one axis over every key', () => {
    const splits = axesFor(d, 5).filter((a) => a.kind === 'split');
    const ctx = (use: VaryCtx['use'], n: number): VaryCtx => ({
      itemId: d.itemId, hist: ['straight', 'straight'], had: { expr: 1, lick: 1 }, seed: n, expr: [], lick: null, axes: splits, use,
      take: { kind: 'main', stage: null, stageInfo: { kind: 'speed' } }, acquired: true, since: 9,
    });
    let seen = 0;
    const lhs = new Set<number>();
    for (let n = 0; n < 60; n++) {
      const v = pickVariation(ctx({}, n));
      if (!v) continue;
      seen++;
      expect(v.kind === 'axis' && v.v.kind === 'split').toBe(true);
      if (v.kind === 'axis' && v.v.kind === 'split') lhs.add(v.v.lh);
    }
    expect(seen).toBeGreaterThan(10);
    expect(lhs.size).toBeGreaterThanOrEqual(2);
    expect(axisUse({ [`${d.itemId}:split-1`]: { takes: 3 } as never, [`x#5:split-2`]: { takes: 2 } as never })).toEqual({ 'hand-split': 5 });
  });
  it('the brief names the split in one short line (he / en); the coach announces it', () => {
    const v: AxisVar = { kind: 'split', lh: 1, rh: 3 };
    expect(axisVarLong(v)).toEqual({ en: 'split: left hand 1, right hand 3', he: 'חלוקה: יד שמאל 1, יד ימין 3' });
    expect(varyLong({ kind: 'axis', v }).en).not.toMatch(/\./);
    expect(varyPhrase({ kind: 'axis', v })).toBe('varySplit');
  });
  it('splitChords: the natural split is read from the written hands', () => {
    const cs = splitChords(d)!;
    expect(cs.length).toBeGreaterThan(0);
    for (const c of cs) expect(c.nat).toBeGreaterThanOrEqual(0);
  });
});
