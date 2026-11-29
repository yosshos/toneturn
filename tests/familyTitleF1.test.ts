// SPEC-SCALE-SWITCHING §10.1 (fix item F1): the chromatic dominant chains (E7 E♭7 D7 D♭7 → C) are not "the family of
// dominants", which BARRY-HARRIS-THEORY §2 defines as dominants a minor 3rd apart. Titles corrected, content, item ids
// and tonality classes unchanged.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { generate, itemIdOf, type LevelDef } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { classifyOption, TONALITY_DECIDED } from '../src/engine/drills/tonality';

const FAMILY = /family of dominants|משפחת הדומיננטות/;
const level = (id: string): LevelDef => {
  for (const f of families('piano')) for (const l of f.levels) if (l.id === id) return l;
  throw new Error(id);
};
const h16 = (option: number): DrillSpec => ({ family: 'harris', kind: 'h16-chains', option, swing: true, hands: 'R', key: 0, octaves: 1 });
const rh = (option: number): DrillSpec => ({ family: 'k-reharm', kind: 'rh-chains', option, hands: 'RL', key: 0 });

describe('F1: chromatic dominant chains are not called the family of dominants', () => {
  it('the generated titles of h16-chains op 0 and rh-chains op 1 are corrected, in all 12 keys', () => {
    for (let key = 0; key < 12; key++)
      for (const sp of [h16(0), rh(1)]) {
        const d = generate({ ...sp, key });
        expect(d.title.en).not.toMatch(FAMILY);
        expect(d.title.he).not.toMatch(FAMILY);
      }
    const c = generate(h16(0)).title;
    expect(c.en).toContain('dominants a half step apart as lines: E7 E♭7 D7 D♭7 → C6, a half step into each chord');
    expect(c.he).toContain('דומיננטות בהפרש חצי טון כקווים');
    const r = generate(rh(1)).title;
    expect(r.en).toContain('Dominants a half step apart: E7 E♭7 D7 D♭7 → C, then on to F');
    expect(r.he).toContain('דומיננטות בהפרש חצי טון');
  });

  it('the levels harris-16 and k-reharm-6 are retitled', () => {
    const a = level('harris-16');
    expect(a.title.en).toBe('Dominants as lines: a half step into each chord');
    expect(a.title.he).toBe('דומיננטות כקווים: חצי טון לכל אקורד');
    const b = level('k-reharm-6');
    expect(b.title.en).toBe('Chains: ii–Vs by whole steps, dominants by half steps');
    expect(b.title.he).toBe('שרשראות: ii–V בטונים, דומיננטות בחצאי טונים');
    for (const l of [a, b]) expect(`${l.title.en} ${l.title.he}`).not.toMatch(FAMILY);
  });

  it('content and item ids are unchanged', () => {
    expect(itemIdOf(h16(0))).toBe('harris:h16-chains:0:R:o1:sw:op0');
    expect(itemIdOf(rh(1))).toBe('k-reharm:rh-chains:0:RL:op1');
    // the chain is still the chromatic one: E7 E♭7 D7 D♭7 → C6 (H16_ROOTS op 0)
    expect(generate(h16(0)).title.en).toMatch(/E7 E♭7 D7 D♭7 → C6/);
  });

  it('the tonality classes are unchanged: h16 op 0 major (→ C6), rh-chains op 1 neutral via TONALITY_DECIDED', () => {
    expect(TONALITY_DECIDED['rh-chains:1']?.[0]).toBe('neutral');
    expect(classifyOption('harris', h16(0) as never).cls).toBe('major');
    expect(classifyOption('harris', h16(1) as never).cls).toBe('major');
    expect(classifyOption('k-reharm', rh(0) as never).cls).toBe('minor');
    expect(classifyOption('k-reharm', rh(1) as never).cls).toBe('neutral');
    // without the decided table the corrected title no longer reaches the lexicon's "family of dominants": the entry is needed
    expect(classifyOption('k-reharm', rh(1) as never, false).cls).not.toBe('neutral');
  });
});
