// The piano canon, wave 6 (owner 2026-12-07; canon-approval §6, canon-gap §6): ONE Harris engine (src/engine/harrisEngine.ts)
// that every Harris family reads its scales from, and Harris's two dominant 6th-dim scales in the scale engine, with every
// scale form (a 3rd / 6th / 10th apart, formula, 4 octaves) on all four Harris scales (scales-38 … 40), all 12 keys.

import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { generate, SCALE_INTERVALS } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { H_SCALES, H_HARRIS } from '../src/engine/drills/harmLadder';
import { HARRIS_SCALES, HARRIS_SCALE_IDS, harrisBlockUnder, harrisChordAt, harrisUpDown } from '../src/engine/harrisEngine';
import { SCALES as ELEVATOR_SCALES } from '../src/engine/elevator';
import { contentTier } from '../src/engine/contentTier';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const mod = (n: number) => ((n % 12) + 12) % 12;
const perfect = (d: Drill): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, d.startBpm), off: expTimeMs(d, n.beat + n.dur, d.startBpm) - 20, vel: 70 }));
const scales = families('piano').find((f) => f.id === 'scales')!;
const lvl = (id: string) => scales.levels.find((l) => l.id === id)!;

describe('the one Harris engine', () => {
  it('the four scales as the Harris reference spells them (BARRY-HARRIS-THEORY §5); the chord on the even indices', () => {
    expect(HARRIS_SCALES['six-dim'].ints).toEqual([0, 2, 4, 5, 7, 8, 9, 11]);
    expect(HARRIS_SCALES['six-dim-m'].ints).toEqual([0, 2, 3, 5, 7, 8, 9, 11]);
    expect(HARRIS_SCALES['dom-dim'].ints).toEqual([0, 2, 4, 5, 7, 8, 10, 11]);
    expect(HARRIS_SCALES['dom5-dim'].ints).toEqual([0, 2, 4, 5, 6, 8, 10, 11]);
    for (const id of HARRIS_SCALE_IDS) {
      const sc = HARRIS_SCALES[id];
      expect(sc.ints.filter((_, i) => i % 2 === 0), id).toEqual(sc.chord);
      expect(sc.ints.filter((_, i) => i % 2 === 1).map(mod).sort((a, b) => a - b), id).toEqual(sc.dim);
      expect(harrisChordAt(0, id, 4), id).toEqual(sc.chord);
      expect(harrisChordAt(0, id, 3), id).toEqual(sc.dim);
    }
  });
  it('every Harris table reads the engine: the scale engine, the harmonised-scale ladder, the elevator', () => {
    for (const id of HARRIS_SCALE_IDS) expect(SCALE_INTERVALS[id]).toBe(HARRIS_SCALES[id].ints);
    expect(H_HARRIS.map((i) => H_SCALES[i].id)).toEqual(HARRIS_SCALE_IDS);
    for (const i of H_HARRIS) expect(H_SCALES[i].ints).toBe(HARRIS_SCALES[H_SCALES[i].id as keyof typeof HARRIS_SCALES].ints);
    expect(Object.values(ELEVATOR_SCALES)).toEqual(HARRIS_SCALE_IDS.map((id) => HARRIS_SCALES[id].ints));
  });
  it('no drill generator keeps its own copy of a Harris scale', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.ts$/.test(f) && !/harrisEngine\.ts$/.test(f)) files.push(p);
      }
    };
    walk('src/engine/drills');
    for (const f of ['elevator.ts', 'harrisLines.ts', 'bhInTime.ts', 'keyMoves.ts']) files.push(join('src/engine', f));
    const COPIES = ['[0, 2, 4, 5, 7, 8, 9, 11]', '[0, 2, 3, 5, 7, 8, 9, 11]', '[0, 2, 4, 5, 7, 8, 10, 11]', '[0, 2, 4, 5, 6, 8, 10, 11]'];
    const hits = files.flatMap((f) => (COPIES.some((c) => readFileSync(f, 'utf8').includes(c)) ? [f] : []));
    expect(hits).toEqual([]);
  });
  it('the up-and-down line and the block under a melody', () => {
    const line = harrisUpDown(60, 'dom-dim', 1);
    expect(line.map((p) => p - 60)).toEqual([0, 2, 4, 5, 7, 8, 10, 11, 12, 11, 10, 8, 7, 5, 4, 2, 0]);
    expect(harrisBlockUnder(69, harrisChordAt(0, 'six-dim', 0))).toEqual([60, 64, 67, 69]);
    expect(harrisBlockUnder(69, harrisChordAt(0, 'six-dim', 0), 1)).toEqual([55, 60, 64, 69]);
  });
});

describe('the dominant Harris scales in the scale engine, every form on all four (scales-38 … 40)', () => {
  it('ids continue the numbering; tiers set', () => {
    expect(scales.levels.slice(0, 40).map((l) => l.id)).toEqual(Array.from({ length: 40 }, (_, i) => `scales-${i + 1}`));
    for (const id of ['scales-38', 'scales-39', 'scales-40']) expect(contentTier(id), id).not.toBeNull();
  });
  it('every item in all 12 keys: only the scale notes, a perfect take clean; the forms are titled as the app’s application', () => {
    for (const id of ['scales-38', 'scales-39', 'scales-40'])
      for (const sp of lvl(id).specs)
        for (let k = 0; k < 12; k++) {
          const d = generate({ ...sp, key: k } as DrillSpec);
          const ints = SCALE_INTERVALS[(sp as DrillSpec).scale!];
          for (const n of d.notes) expect(ints, `${id} ${sp.scale} key ${k}`).toContain(mod(n.pitch - k));
          for (const n of d.notes) expect(n.pitch >= 21 && n.pitch <= 108, `${id} ${k} ${n.pitch}`).toBe(true);
          const m = analyzeTake(d, d.startBpm, perfect(d));
          expect(m.verdict, `${id} ${d.title.en} key ${k}: ${m.why.en}`).toBe('clean');
          if (id !== 'scales-38' && sp.motion !== undefined && sp.motion !== 'parallel') expect(d.title.en).toMatch(/application of Harris/);
        }
  });
  it('a Harris 3rd apart skips one step of the eight (owner 2026-12-07): the hands sound scale indices two apart', () => {
    const sp = lvl('scales-39').specs.find((x) => x.scale === 'dom-dim' && x.motion === 'third')!;
    const d = generate({ ...sp, key: 0 } as DrillSpec);
    const at0 = d.notes.filter((n) => n.beat === 0).map((n) => mod(n.pitch)).sort((a, b) => a - b);
    expect(at0).toEqual([0, 4]);
  });
});
