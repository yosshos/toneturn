// Hebrew lines keep number ranges left-to-right (owner screenshot 12-11: "יעד: 65–90" rendered as "90–65").
import { describe, expect, it } from 'vitest';
import { isoRanges, LRI, PDI } from '../src/engine/drills/isoLatin';
import { missWhy } from '../src/engine/diagnose/missWhy';

describe('isoRanges', () => {
  it('isolates a range, leaves single numbers and isolated runs alone', () => {
    expect(isoRanges('יעד: 65–90')).toBe(`יעד: ${LRI}65–90${PDI}`);
    expect(isoRanges('עוצמה 78')).toBe('עוצמה 78');
    expect(isoRanges(`${LRI}65–90${PDI}`)).toBe(`${LRI}65–90${PDI}`);
    expect(isoRanges('תיבות 17 - 20')).toBe(`תיבות ${LRI}17 - 20${PDI}`);
  });
  it('the shared diagnosis isolates its Hebrew target range', () => {
    const w = missWhy({ why: { en: 'Too loud for mf: velocity 100', he: 'חזק מדי ל־mf: עוצמה 100' }, whyAim: { en: '65–90', he: '65–90' } } as never);
    expect(w.aim).not.toBeNull();
    expect(w.he).toContain(`${LRI}65–90${PDI}`);
  });
});
