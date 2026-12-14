// SPEC-BADGES §12.3 / §12.8: the v14 firsts — F23 Slow and Steady (♩40 or slower), F24 First Variant (a piece variant
// record), F25 Swing Feel Study (a swing feel on a classical library piece). A single clean take suffices; hidden until
// earned. (F22 lives in badgeExpression.test.ts.)
import { afterEach, describe, expect, it } from 'vitest';
import { BADGE_BY_ID, setPieceStyles } from '../src/engine/badgeCatalog';
import { factParts, factText } from '../src/engine/badgeText';
import { cleanAt, day, earnedOf, evalOf, item, keysOf } from './badgeV14Fixtures';

afterEach(() => setPieceStyles(() => undefined));

describe('F23 Slow and Steady', () => {
  it(':x-slow-40 clean → earned, dated by its first clean take', () => {
    const e = earnedOf([cleanAt('scales:scale:0:RL:o2:x-slow-40', day(3), 40)], 'F23');
    expect(e?.at).toBe(day(3));
    expect(factText(e!.def, e!.fact, 'en')).toMatch(/^♩40 · scales · /);
  });
  it(':x-slow-36 (ballad material) counts; :x-slow-46 never', () => {
    expect(keysOf([cleanAt('scales:scale:0:RL:o2:x-slow-36', day(3), 36)])).toContain('F23');
    expect(keysOf([cleanAt('scales:scale:0:RL:o2:x-slow-46', day(3), 46)])).not.toContain('F23');
  });
  it('a take not clean (reaction taps ≥ 30 %: VL §9.4) writes no first clean take, so never', () => {
    expect(keysOf([item('scales:scale:0:RL:o2:x-slow-40', { takes: 3 })])).not.toContain('F23');
  });
});

describe('F24 First Variant', () => {
  it('the first clean take of a pv: record; a rep: take never', () => {
    setPieceStyles((id) => (id === 'bach-minuet' ? 'classical' : undefined));
    const e = earnedOf([cleanAt('pv:bach-minuet#A:x-place-behind', day(4))], 'F24');
    expect(e?.at).toBe(day(4));
    // the variant's axes render one name each (no isolate holds a list)
    const two = earnedOf([cleanAt('pv:bach-minuet#A:x-artic-staccato:x-place-behind', day(4))], 'F24')!;
    expect(factParts(two.def, two.fact, 'en').filter((p) => p.t === 'name').map((p) => p.s)).toEqual(['Articulation', 'Time feel']);
    expect(keysOf([cleanAt('rep:bach-minuet:keys', day(4))])).not.toContain('F24');
  });
});

describe('F25 Swing Feel Study', () => {
  it('pv: with swing-triplet on a classical piece → earned, worded as a feel exercise', () => {
    setPieceStyles((id) => (id === 'bach-minuet' ? 'classical' : id === 'autumn' ? 'jazz' : undefined));
    const e = earnedOf([cleanAt('pv:bach-minuet#A:x-swing-triplet', day(5))], 'F25')!;
    expect(e.at).toBe(day(5));
    expect(factText(e.def, e.fact, 'en')).toContain('swing feel exercise');
    expect(factText(e.def, e.fact, 'he')).toContain('תרגיל בתחושת סווינג');
    for (const t of [e.def.fact.en, e.def.fact.he, e.def.name === 'composed' ? '' : e.def.name.en]) expect(t).not.toMatch(/baroque|jazz version|בארוק/i);
  });
  it('on an uploaded piece (no style), with straight 8ths, or on a standard, never', () => {
    setPieceStyles((id) => (id === 'bach-minuet' ? 'classical' : id === 'autumn' ? 'jazz' : undefined));
    expect(keysOf([cleanAt('pv:my-upload-1#A:x-swing-triplet', day(5))])).not.toContain('F25');
    expect(keysOf([cleanAt('pv:bach-minuet#A:x-swing-straight', day(5))])).not.toContain('F25');
    expect(keysOf([cleanAt('pv:autumn#A:x-swing-triplet', day(5))])).not.toContain('F25');
  });
});

describe('all four', () => {
  it('a single take suffices; hidden until earned and never in Next up', () => {
    setPieceStyles(() => 'classical');
    const one = [cleanAt('scales:scale:0:RL:o2:x-slow-40', day(2), 40), cleanAt('pv:bach-minuet#A:x-swing-triplet', day(3))];
    expect(keysOf(one)).toEqual(expect.arrayContaining(['F23', 'F24', 'F25', 'F22:swing']));
    for (const id of ['F22', 'F23', 'F24', 'F25']) {
      const d = BADGE_BY_ID.get(id)!;
      expect(d.hidden, id).toBe(true);
      expect(d.tiers, id).toBeNull();
      expect(d.feed, id).toBe('never');
    }
    expect(evalOf(one).next.some((x) => x.def.family === 'F')).toBe(false);
  });
});
