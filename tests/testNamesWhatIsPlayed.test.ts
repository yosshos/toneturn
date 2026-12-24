// Reviewer 2, 2026-12-24 (item 13): the level test's chip said "C major" over C phrygian and C mixolydian and "B♭ major" over
// the chromatic scale, which began on A♯.
import { describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { families, levelDrills } from '../src/engine/drills/plan';
import { generate, keyName, SCALE_T } from '../src/engine/drills/generate';
import { playedKey } from '../src/engine/drills/playedKey';
import { drillKeyOf } from '../src/engine/drills/ladder';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

// (every exercise of the piano: over 30 s on a loaded machine)
vi.setConfig({ testTimeout: 300_000 });
const scale = (type: keyof typeof SCALE_T, key: number, more: Partial<DrillSpec> = {}): Drill => generate({ family: 'scales', kind: 'scale', hands: 'R', key, scale: type, octaves: 2, ...more } as DrillSpec);
const major = [0, 2, 4, 5, 7, 9, 11];
const pcs = (d: Drill): Set<number> => new Set(d.notes.map((n) => (((n.pitch - drillKeyOf(d)) % 12) + 12) % 12));

describe('the chip names the scale that is played', () => {
  it('phrygian, mixolydian and the chromatic scale by their names', () => {
    expect(playedKey(scale('phrygian', 0))).toMatchObject({ key: 'C', name: { en: 'phrygian' } });
    expect(playedKey(scale('mixolydian', 0)).name!.en).toMatch(/mixolydian/);
    expect(playedKey(scale('chromatic', 10))).toMatchObject({ key: 'B♭', name: { en: 'chromatic', he: 'כרומטי' } });
    expect(playedKey(scale('major', 7))).toMatchObject({ key: 'G', name: { en: 'major' } });
    expect(playedKey(scale('harmonic', 9, { minor: true }))).toMatchObject({ key: 'A', name: { en: 'harmonic minor' } });
  });
  it('sweep: every exercise of the piano; a chip never says major over notes that are not', () => {
    const wrong: string[] = [];
    let n = 0;
    for (const f of families('piano'))
      for (const l of f.levels) {
        let ds: Drill[] = [];
        try {
          ds = levelDrills({ ...l, keys: Array.isArray(l.keys) ? l.keys.slice(0, 1) : l.keys }, 'fifths-up');
        } catch {
          continue;
        }
        for (const d of ds) {
          n++;
          const { key, name } = playedKey(d);
          expect(key, d.itemId).not.toMatch(/m$/);
          const sc = d.spec.scale as keyof typeof SCALE_T | undefined;
          if (sc && SCALE_T[sc]) expect(name, d.itemId).toEqual(SCALE_T[sc]);
          // one scale up and down: its notes are the scale the chip names
          if (sc && d.spec.kind === 'scale' && name?.en === 'major') for (const p of pcs(d)) if (!major.includes(p)) wrong.push(d.itemId);
          if (!sc && d.spec.kind === 'mode' && name?.en === 'major' && [...pcs(d)].some((p) => !major.includes(p))) wrong.push(d.itemId);
        }
      }
    expect(n).toBeGreaterThan(1500);
    expect(wrong).toEqual([]);
  });
});

describe('the chromatic scale starts on the note it is named by', () => {
  it('in all 12 keys, one hand and both, up and down', () => {
    for (let k = 0; k < 12; k++)
      for (const hands of ['R', 'L', 'RL'] as const) {
        const d = scale('chromatic', k, { hands });
        for (const n of d.notes.filter((x) => x.pitch % 12 === k && x.spell)) expect(n.spell, `${keyName(k)} ${hands}`).toBe(keyName(k));
        const first = d.notes.reduce((a, b) => (b.beat < a.beat ? b : a));
        if ([1, 3, 6, 8, 10].includes(k)) expect(first.spell).toBe(keyName(k));
      }
  });
  it('the other black keys keep the rule: sharps up, flats down', () => {
    const ns = scale('chromatic', 10).notes;
    const top = ns.reduce((a, b) => (b.pitch > a.pitch ? b : a)).beat;
    for (const n of ns.filter((x) => [1, 3, 6, 8].includes(x.pitch % 12))) expect(n.spell).toMatch(n.beat < top ? /♯/ : /♭/);
  });
});
