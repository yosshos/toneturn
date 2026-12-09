// Owner 2026-12-09 (and earlier): scales, arpeggios and other technique / theory exercises have no reading value and no
// ear value for a learner who knows the theory — he plays them from understanding. So no take of such an item, in any
// presentation (notes shown, faded, by ear, first take or not), may be a sight-reading take or a fresh ear take; only
// fresh reading material (READ_FAMILIES) and heard material (EAR_FAMILIES, or a melody heard with the notation hidden)
// can feed Sight-reading and By ear.
import { describe, expect, it } from 'vitest';
import { defaultChannel, EAR_FAMILIES, READ_FAMILIES } from '../src/engine/drills/channel';
import { takeChannel } from '../src/engine/channelPlan';
import { FAMILY_FACETS } from '../src/engine/drills/keyFacet';
import { TWELVE_KEY_FAMILIES } from '../src/engine/drills/keys12';
import { AREA_FAMILIES } from '../src/engine/drills/ladderAreas';
import type { Drill } from '../src/engine/drills/types';

const fams = [...new Set([...Object.keys(FAMILY_FACETS), ...TWELVE_KEY_FAMILIES, ...AREA_FAMILIES, 'scales', 'arpeggios', 'broken-thirds', 'chords', 'k-licks', 'k-harrisline'])]
  .filter((f) => !READ_FAMILIES.has(f) && !EAR_FAMILIES.has(f));

describe('technique / theory exercises never count as sight-reading or fresh by-ear', () => {
  it(`${fams.length} families × every presentation: never page-sight, never ear-fresh`, () => {
    expect(fams.length).toBeGreaterThan(20);
    const bad: string[] = [];
    for (const f of fams) {
      const drill = { spec: { family: f } } as unknown as Drill;
      for (const st of [undefined, { takes: 3 } as never])
        for (const looked of [false, true]) {
          const chs = [defaultChannel(drill, st, looked)];
          for (const fade of ['full', 'rhythm', 'outline', 'none'] as const)
            for (const byEar of [false, true])
              for (const shown of [false, true]) chs.push(takeChannel({ drill, st, fade: fade as never, byEar, shown, looked }));
          for (const c of chs) if (c === 'page-sight' || c === 'ear-fresh') bad.push(`${f}: ${c}`);
        }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
});
