// A family page's open level shows "The stage's page" link at its first render. That link used to build the whole key
// index on the one thread (itemRoutes had a copy of the build beside the shared job, keyIndexStore.ts): 13 s or more
// frozen on a cold device, and the e2e click after it waited a minute. Now a render asks only the shared job's index
// (null until it is there; the link appears when it is), and a click handler takes the shared index when there is one.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { shownFamilies } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings } from '../src/engine/drills/types';
import { memoryKV } from '../src/storage/kv';
import { ensureKeyIndex, keyIndexKey, keyIndexState, resetKeyIndexJob, setKeyIndexKV } from '../src/ui/keyIndexStore';

const build = vi.hoisted(() => ({ calls: 0 }));
vi.mock('../src/engine/drills/keyIndex', async (orig) => {
  const m = await orig<typeof import('../src/engine/drills/keyIndex')>();
  return { ...m, buildKeyIndex: (...a: Parameters<typeof m.buildKeyIndex>) => (build.calls++, m.buildKeyIndex(...a)) };
});

const ds = { ...DEFAULT_DRILL_SETTINGS, instrument: 'piano' } as DrillSettings;
const NOW = '2026-12-18T12:00:00';

afterEach(() => {
  resetKeyIndexJob();
  setKeyIndexKV(null);
});

describe('item routes read the shared key index', () => {
  it('a render never builds the index: not ready answers undefined, with no build', async () => {
    const { rungKeyIfBuilt } = await import('../src/ui/itemRoutes');
    resetKeyIndexJob();
    build.calls = 0;
    expect(rungKeyIfBuilt('scales-4', ds, undefined, NOW)).toBeUndefined();
    expect(build.calls).toBe(0);
  });

  it('a click before the index is there (a path step, an assignment) answers from the one level, never from an index built on the spot', async () => {
    const { rungKeyOf } = await import('../src/ui/itemRoutes');
    const { buildKeyIndex, levelPageKey } = await vi.importActual<typeof import('../src/engine/drills/keyIndex')>('../src/engine/drills/keyIndex');
    resetKeyIndexJob();
    build.calls = 0;
    const fams = shownFamilies(ds).filter((f) => ['scales', 'k-sharm', 'k-istage', 'etudes'].includes(f.id));
    const whole = buildKeyIndex(fams, ds.keyOrder);
    const listed = (root: number, id: string) => Object.values(whole.pages[root]).some((g) => Object.values(g).some((es) => es?.some((e) => e.level.id === id)));
    for (const f of fams)
      for (const l of f.levels.slice(0, 12)) {
        const keys = Array.from({ length: 12 }, (_, k) => (k * 7) % 12);
        expect(levelPageKey(f, l, ds.keyOrder, keys), l.id).toBe(keys.find((k) => listed(k, l.id)) ?? null);
      }
    // the longest wait of one click: a level's own items, not the catalogue
    const t0 = performance.now();
    expect(typeof rungKeyOf('scales-4', ds, NOW)).toBe('number');
    expect(performance.now() - t0).toBeLessThan(1500);
    expect(build.calls).toBe(0);
    expect(keyIndexState(keyIndexKey(ds, undefined)!)).toBeNull();
  });

  it('once the shared job has the index, both calls answer from it without a build of their own', async () => {
    const { rungKeyIfBuilt, rungKeyOf } = await import('../src/ui/itemRoutes');
    setKeyIndexKV(memoryKV());
    resetKeyIndexJob();
    build.calls = 0;
    const key = keyIndexKey(ds, undefined)!;
    const fams = shownFamilies(ds).filter((f) => f.id === 'scales');
    ensureKeyIndex(key, { fams: () => fams, order: ds.keyOrder });
    for (let i = 0; i < 2000 && !keyIndexState(key)?.idx; i++) await new Promise((r) => setTimeout(r, 5));
    expect(keyIndexState(key)?.idx).toBeTruthy();
    const k = rungKeyIfBuilt('scales-4', ds, undefined, NOW);
    expect(typeof k).toBe('number');
    expect(rungKeyOf('scales-4', ds, NOW)).toBe(k);
    expect(build.calls).toBe(0);
  });
});
