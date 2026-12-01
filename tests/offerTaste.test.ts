// PM v12.18 §15.2 E3, §15.6 og-taste-labelled (Q-OG-6 accepted 2026-12-01): the course-start taste card is a labelled
// sample ("A taste of what's ahead") only when one of its catalogue picks is beyond the gate.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { tasteFor } from '../src/engine/courseStart';
import { tasteBeyond } from '../src/engine/drills/offerLevel';

const picks = (c: Parameters<typeof tasteFor>[0], r: Parameters<typeof tasteFor>[1]) => {
  const t = tasteFor(c, r);
  return t.run.kind === 'drills' ? t.run.picks : [];
};

describe('og-taste-labelled', () => {
  it('guitar "well" (drop-2 ii–V–I: g-jazz-4 waits for g-cadlib-13) is labelled; new guitar, drums and keys learners are not', () => {
    expect(tasteBeyond(picks('guitar', 'well'), 'guitar', {})).toBe(true);
    expect(tasteBeyond(picks('guitar', 'new'), 'guitar', {})).toBe(false);
    expect(tasteBeyond(picks('drums', 'new'), 'drums', {})).toBe(false);
    expect(tasteBeyond(picks('keys', 'new'), 'piano', {})).toBe(false);
  });
});
