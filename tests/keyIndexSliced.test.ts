// L-024 (acceptance 2026-12-08): "By key" froze the app for 13 s on the piano (buildKeyIndex generated every drill of
// every level in every key on one blocked main thread). The key pages are now built in slices: the same index, and the
// page gets the thread back between slices.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { shownFamilies } from '../src/engine/drills/plan';
import { buildKeyIndex, buildKeyIndexSliced } from '../src/engine/drills/keyIndex';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings } from '../src/engine/drills/types';

const fams = shownFamilies({ ...DEFAULT_DRILL_SETTINGS, instrument: 'piano' } as DrillSettings).filter((f) => ['scales', 'arpeggios', 'cadences', 'fingers'].includes(f.id));

const shape = (idx: ReturnType<typeof buildKeyIndex>) =>
  JSON.stringify({ general: idx.general.map((f) => f.id), pages: Object.entries(idx.pages).map(([r, g]) => [r, Object.entries(g).map(([gr, roles]) => [gr, Object.entries(roles).map(([role, es]) => [role, es!.map((e) => `${e.family.id}/${e.level.id}:${e.drills.map((d) => d.itemId).join(',')}`)])])]) });

describe('key index in slices (L-024)', () => {
  it('builds the same pages as the one-go build', async () => {
    expect(fams.length).toBeGreaterThan(1);
    const sliced = await buildKeyIndexSliced(fams, 'fifths-up', { sliceMs: 0 });
    expect(sliced).not.toBeNull();
    expect(shape(sliced!)).toBe(shape(buildKeyIndex(fams, 'fifths-up')));
  });
  it('gives the thread back between slices, and stops when aborted', async () => {
    let yields = 0;
    const ac = new AbortController();
    const out = await buildKeyIndexSliced(fams, 'chromatic-up', {
      sliceMs: 0,
      signal: ac.signal,
      yieldNow: async () => {
        yields++;
        if (yields === 3) ac.abort();
      },
    });
    expect(yields).toBe(3);
    expect(out).toBeNull();
  });
});
