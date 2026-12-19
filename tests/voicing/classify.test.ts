import { describe, expect, it } from 'vitest';
import { classifyVoicing, readUst, vchord } from '../../src/engine/voicing';
import { sharedCandidates } from '../../src/engine/voicing/build';

const maj7 = (r: number) => vchord(r, [0, 4, 7, 11]);
const m7 = (r: number) => vchord(r, [0, 3, 7, 10]);
const dom = (r: number) => vchord(r, [0, 4, 7, 10]);
const up = (ps: number[], k: number) => ps.map((p) => p + k);
const type = (ps: number[], c = maj7(0), shared = false) => classifyVoicing(ps, c, { shared }).type;

describe('T3 classifyVoicing', () => {
  for (let k = 0; k < 12; k++) {
    it(`rootless A vs B for maj7, m7 and dom7 in key ${k}`, () => {
      expect(type(up([64, 67, 71, 74], k), maj7(k))).toBe('rootless-A');
      expect(type(up([59, 62, 64, 67], k), maj7(k))).toBe('rootless-B');
      expect(type(up([53, 57, 60, 64], k), m7(k + 2))).toBe('rootless-A');
      expect(type(up([60, 64, 65, 69], k), m7(k + 2))).toBe('rootless-B');
      expect(type(up([59, 64, 65, 69], k), dom(k + 7))).toBe('rootless-A');
      expect(type(up([53, 57, 59, 64], k), dom(k + 7))).toBe('rootless-B');
    });
  }
  it('two-hand A and B', () => {
    expect(type([52, 59, 62, 67, 72])).toBe('two-hand-A');
    expect(type([47, 52, 57, 62, 67])).toBe('two-hand-B');
  });
  it('the four shells and guide tones', () => {
    expect(type([48, 52])).toBe('shell-13');
    expect(type([48, 59])).toBe('shell-17');
    expect(type([48, 52, 59])).toBe('shell-137');
    expect(type([48, 59, 64])).toBe('shell-173');
    expect(type([52, 59])).toBe('guide');
  });
  it('close, drop 2, drop 3 with the inversion', () => {
    expect(classifyVoicing([60, 64, 67, 71], maj7(0))).toMatchObject({ type: 'close', inversion: 0 });
    expect(classifyVoicing([64, 67, 71, 72], maj7(0))).toMatchObject({ type: 'close', inversion: 1 });
    expect(classifyVoicing([55, 60, 64, 71], maj7(0))).toMatchObject({ type: 'drop2', inversion: 2 });
    expect(classifyVoicing([52, 60, 67, 71], maj7(0))).toMatchObject({ type: 'drop3', inversion: 1 });
  });
  it('quartal and So What on Dm7', () => {
    expect(type([64, 69, 74], m7(2))).toBe('quartal');
    expect(type([64, 69, 74, 79, 83], m7(2))).toBe('so-what');
  });
  it('sus, and 9sus4 as F/G', () => {
    const g7sus = vchord(7, [0, 5, 7, 10]);
    expect(type([43, 53, 57, 60], g7sus)).toBe('sus');
    expect(type([55, 60, 65, 69], g7sus)).not.toBe('other');
  });
  it('the five upper structures over G7, named by the triad', () => {
    const G = dom(7);
    const shell = [47, 53];
    const cases: [number[], string][] = [[[57, 61, 64], 'II'], [[58, 62, 65], '♭III'], [[61, 65, 68], '♭V'], [[63, 67, 70], '♭VI'], [[64, 68, 71], 'VI']];
    for (const [tri, name] of cases) {
      const r = classifyVoicing([...shell, ...tri], G);
      expect(r.type, name).toBe('ust');
      expect(r.ust?.name, name).toBe(name);
      expect(readUst([...shell, ...tri])?.root, name).toBe(7);
    }
    // the chord's own triad on top is not an upper structure
    expect(readUst([47, 53, 55, 59, 62], 7)).toBeNull();
  });
  it('spread, tritone sub, cluster', () => {
    expect(type([36, 47, 52, 55, 62])).toBe('spread');
    expect(type([49, 59], dom(7))).toBe('tritone-sub');
    expect(type([60, 61, 62])).toBe('cluster');
  });
  it('LH-FOUNDATIONS types: 6/9, tenth, locked, filled octave, shared', () => {
    expect(type([48, 52, 57, 62])).toBe('six-nine');
    expect(type([52, 57, 62, 67])).toBe('six-nine');
    expect(type([36, 52])).toBe('tenth');
    // 1–7–10 is Bud Powell's 1–7–3 shell (SPEC-VOICING-ENGINE §5 names it shell-173)
    expect(type([36, 47, 52])).toBe('shell-173');
    expect(type([64, 67, 71, 72, 76])).toBe('locked');
    expect(type([48, 52, 60])).toBe('filled-octave');
    const v = sharedCandidates({ root: 0, q: 'maj7' }, 76)[0];
    expect(v).toBeDefined();
    // the melody on top holds the 3rd here (Siskind's 3–7 rule counts it)
    expect(type([...v, 76], maj7(0), true)).toBe('shared');
  });
  it('Em7♭5 / C9 rootless: both readings, the chord decides', () => {
    const r = classifyVoicing([64, 67, 70, 74]);
    expect(r.root).toBe(4);
    expect(r.alternatives?.some((a) => a.root === 0 && a.type === 'rootless-A')).toBe(true);
    expect(classifyVoicing([64, 67, 70, 74], dom(0)).type).toBe('rootless-A');
  });
});
