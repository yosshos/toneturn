// Owner 2026-12-17 (thumb under, Level 1): the motif generator repeated a note at every group boundary (…3-2-1 | 1-2-3…).
// The generator (generate.ts sequenceMotif / sequenced) leaves the repeating last note out; the written fingering follows.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate, sequenced, HANON_1, HANON_STYLE } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { families, specDrills } from '../src/engine/drills/plan';

const melodic = (spec: DrillSpec, hand: 'R' | 'L') => {
  const d = generate(spec);
  return d.notes.filter((n) => n.hand === hand).sort((a, b) => a.beat - b.beat);
};
const repeats = (ns: { pitch: number }[]) => ns.flatMap((n, i) => (i && ns[i - 1].pitch === n.pitch ? [i] : []));

describe('sequenced motifs never repeat a note at a group boundary', () => {
  it('the rule: a motif ending on the next group\'s first degree loses that last note; Hanon No. 1 as printed is untouched', () => {
    expect(sequenced([0, 1, 2, 3, 2, 1])).toEqual([0, 1, 2, 3, 2]);
    expect(sequenced([0, 1, 2, 3, 4, 3, 2, 1])).toEqual([0, 1, 2, 3, 4, 3, 2]);
    expect(sequenced(HANON_1)).toEqual(HANON_1);
    // every Hanon-style pattern: no group ends on the next group's first degree
    for (const m of HANON_STYLE) expect(sequenced(m)[sequenced(m).length - 1]).not.toBe(m[0] + 1);
  });

  it('thumb under: both options, both hands, every key — no adjacent repeated pitch; fingering fits the notes', () => {
    for (const option of [0, 1])
      for (const hands of ['R', 'L'] as const)
        for (const key of [0, 3, 7, 10]) {
          const spec = { family: 'fingers', kind: 'thumb-under', key, hands, option } as DrillSpec;
          const ns = melodic(spec, hands);
          expect(repeats(ns), `${option}/${hands}/${key}`).toEqual([]);
          expect(ns.every((n) => n.finger === undefined || (n.finger >= 1 && n.finger <= 5))).toBe(true);
        }
    // the right hand, 3: 1-2-3-1-3 | 1-2-3-1-3 …, the second group one degree higher (1-2-3-4-3 as notes)
    const r = melodic({ family: 'fingers', kind: 'thumb-under', key: 0, hands: 'R', option: 0 } as DrillSpec, 'R');
    expect(r.slice(0, 10).map((n) => n.finger)).toEqual([1, 2, 3, 1, 3, 1, 2, 3, 1, 3]);
    expect(r.slice(0, 10).map((n) => n.pitch - r[0].pitch)).toEqual([0, 2, 4, 5, 4, 2, 4, 5, 7, 5]);
  });

  it('Hanon-style patterns (options 1-6) repeat no note at a group boundary', () => {
    for (let option = 1; option <= 6; option++) {
      const ns = melodic({ family: 'fingers', kind: 'hanon-style', key: 0, hands: 'R', option } as DrillSpec, 'R');
      expect(repeats(ns), `option ${option}`).toEqual([]);
    }
  });

  it('the catalogue\'s thumb-under and Hanon-style items repeat no note, in every key', () => {
    let n = 0;
    for (const f of families('piano'))
      for (const l of f.levels)
        l.specs.forEach((sp, i) => {
          if (sp.kind !== 'thumb-under' && sp.kind !== 'hanon-style') return;
          for (const d of specDrills(l, i, 'fifths-up')) {
            n++;
            for (const h of ['R', 'L'] as const) expect(repeats(d.notes.filter((x) => x.hand === h).sort((a, b) => a.beat - b.beat)), d.itemId).toEqual([]);
          }
        });
    expect(n).toBeGreaterThan(20);
  });
});
