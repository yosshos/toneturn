// SPEC-STANDARDS-LIBRARY section 1.1, the home rule: a tune's home is the key of its final resolution, never its first chord; key
// counting (spec 14.14) uses home + the take's interval.
import { describe, expect, it } from 'vitest';
import { STANDARDS, chartText, standardById } from '../src/engine/standardsLib';
import { countedKey, finalResolutions, homeMatchesFinal } from '../src/engine/standardsLib/homeCheck';

const firstRoot = (text: string): string => /^([A-G][b#]?)/.exec(text.replace(/\|/g, ' ').trim())![1];

describe('home key', () => {
  it('every record has a homeBasis; a home that is not the final resolution carries centres and a note', () => {
    for (const e of STANDARDS) {
      expect(e.home.homeBasis?.cite, e.id).toBeTruthy();
      expect(e.home.homeBasis.finalChord, e.id).toBeTruthy();
      if (!homeMatchesFinal(chartText(e), e.home)) {
        expect(e.home.centres?.length, e.id).toBeGreaterThan(0);
        expect(e.home.homeNote, e.id).toBeTruthy();
      }
    }
  });
  it('Miss Jones starts on Bbmaj7 but is in F: counted by home, not by the first chord', () => {
    const e = standardById('miss-jones')!;
    expect(firstRoot(chartText(e))).toBe('Bb');
    expect(e.home.key).toBe(5);
    expect(finalResolutions(chartText(e)).some((r) => r.pc === 5)).toBe(true);
    expect(countedKey(e.home, 0)).toBe(5);
    expect(countedKey(e.home, 2)).toBe(7); // a take a whole step up counts in G, never in C (Bb + 2)
    expect(countedKey(e.home, -5)).toBe(0);
  });
  it('Con Alma starts on Emaj7 but ends on Cmaj7 in both sources: home C', () => {
    const e = standardById('con-alma')!;
    expect(firstRoot(chartText(e))).toBe('E');
    expect(e.home).toMatchObject({ key: 0, minor: false });
    expect(e.home.homeBasis.how).toBe('final-tonic');
    expect(countedKey(e.home, 3)).toBe(3);
  });
  it('an unsettled home counts in no key', () => {
    expect(countedKey({ key: 8, homeUnsettled: true }, 2)).toBeNull();
    expect(STANDARDS.filter((e) => e.home.homeUnsettled).map((e) => e.id)).toEqual([]); // Betty (Ab) and Countdown (Bb) settled by the final-tonic rule, owner 2026-12-17
  });
});
