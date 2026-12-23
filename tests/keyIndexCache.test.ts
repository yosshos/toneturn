// L-024 follow-up (2026-12-09): the key index is built ahead of time and saved on the device, so "By key" opens at once.
// The saved index must read back as the very index a fresh build gives (every drill, notes included), a new version
// must never read an old save, and the build's progress (the screen's bar) only rises and ends at 100.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { itemTargetBpm, shownFamilies } from '../src/engine/drills/plan';
import { buildKeyIndex, buildKeyIndexSliced, builtAt, type KeyIndex } from '../src/engine/drills/keyIndex';
import { HEAVY_KEYS, keyIndexStamp, restoreKeyIndex, saveKeyIndex } from '../src/engine/drills/keyIndexCache';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings } from '../src/engine/drills/types';
import { memoryKV } from '../src/storage/kv';
import { holdPracticeScreen } from '../src/ui/activity';
import { ensureKeyIndex, keyIndexState, resetKeyIndexJob, setKeyIndexKV, subscribeKeyIndex, WATCHDOG_MS } from '../src/ui/keyIndexStore';

const fams = shownFamilies({ ...DEFAULT_DRILL_SETTINGS, instrument: 'piano' } as DrillSettings).filter((f) => ['scales', 'arpeggios', 'cadences', 'fingers', 'k-indep'].includes(f.id));

/** A drill in full, its fields in one order (a restored drill's heavy fields come last); reads every field. */
const drillJson = (d: object) => JSON.stringify(Object.fromEntries(Object.entries(d).sort(([a], [b]) => (a < b ? -1 : 1))));
/** Every entry (family, level, drills in full), in page order. */
const full = (idx: KeyIndex): string[] =>
  Object.entries(idx.pages).flatMap(([r, g]) => Object.entries(g).flatMap(([gr, roles]) => Object.entries(roles).flatMap(([role, es]) => es!.map((e) => `${r}|${gr}|${role}|${e.family.id}|${e.level.id}|${e.drills.map(drillJson).join(',')}`))));
const allDrills = (idx: KeyIndex) => Object.values(idx.pages).flatMap((g) => Object.values(g).flatMap((roles) => Object.values(roles).flatMap((es) => es!.flatMap((e) => e.drills))));

describe('saved key index (L-024 follow-up)', () => {
  const stamp = keyIndexStamp({ version: '1.0.0|abc|t', key: 'piano', fams });

  it('reads back equal to a fresh build, through the device store', async () => {
    expect(fams.length).toBeGreaterThan(2);
    const fresh = buildKeyIndex(fams, 'fifths-up');
    // the build recorded where each drill came from, so the save never generates the levels again
    expect(allDrills(fresh).every((d) => !!builtAt(d))).toBe(true);
    const saved = saveKeyIndex(fresh, 'fifths-up', stamp);
    expect(saved).not.toBeNull();
    // smaller than the full drills: the notes stay out
    expect(saved!.body.length).toBeLessThan(JSON.stringify(allDrills(fresh)).length / 3);
    const kv = memoryKV();
    await kv.set('keyIndex', saved);
    const back = restoreKeyIndex(await kv.get('keyIndex'), fams, 'fifths-up', stamp);
    expect(back).not.toBeNull();
    // the same pages before any heavy field was read: targets come from the save, nothing generated
    const ds = allDrills(back!);
    expect(ds.map((d) => itemTargetBpm(d))).toEqual(allDrills(fresh).map((d) => itemTargetBpm(d)));
    const byId = new Map(allDrills(fresh).map((d) => [d.itemId, d]));
    expect(ds.every((d) => HEAVY_KEYS.every((k) => k in d === k in byId.get(d.itemId)!))).toBe(true);
    // and every drill in full, its notes read back from generation
    const a = full(back!);
    const b = full(fresh);
    expect(a.length).toBe(b.length);
    expect(a.findIndex((x, i) => x !== b[i])).toBe(-1);
    expect(back!.general.map((f) => f.id)).toEqual(fresh.general.map((f) => f.id));
    // a drill shared by two entries stays one object
    expect(new Set(ds).size).toBe(new Set(allDrills(fresh)).size);
  });

  it('a new version (or a changed catalogue) never reads an old save', () => {
    const fresh = buildKeyIndex(fams, 'fifths-up');
    const saved = saveKeyIndex(fresh, 'fifths-up', stamp)!;
    expect(restoreKeyIndex(saved, fams, 'fifths-up', stamp)).not.toBeNull();
    expect(restoreKeyIndex(saved, fams, 'fifths-up', keyIndexStamp({ version: '1.0.1|abc|t', key: 'piano', fams }))).toBeNull();
    expect(restoreKeyIndex(saved, fams, 'fifths-up', keyIndexStamp({ version: '1.0.0|abc|t', key: 'guitar', fams }))).toBeNull();
    const fewer = fams.map((f, i) => (i === 0 ? { ...f, levels: f.levels.slice(1) } : f));
    expect(restoreKeyIndex(saved, fewer, 'fifths-up', keyIndexStamp({ version: '1.0.0|abc|t', key: 'piano', fams: fewer }))).toBeNull();
    expect(restoreKeyIndex({ stamp, body: '{broken' }, fams, 'fifths-up', stamp)).toBeNull();
    expect(restoreKeyIndex(undefined, fams, 'fifths-up', stamp)).toBeNull();
  });

  it('the build reports progress that only rises and reaches 100', async () => {
    const seen: number[] = [];
    const idx = await buildKeyIndexSliced(fams, 'chromatic-up', { sliceMs: 0, yieldNow: async () => {}, onProgress: (p) => seen.push(p) });
    expect(idx).not.toBeNull();
    expect(seen.length).toBeGreaterThan(5);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThan(seen[i - 1]);
    expect(seen[0]).toBeGreaterThanOrEqual(0);
    expect(seen[seen.length - 1]).toBe(100);
    expect(seen.every((p) => Number.isInteger(p) && p <= 100)).toBe(true);
  });

  it('the shared job: built once, saved, and read back from the save after a reload', async () => {
    const kv = memoryKV();
    setKeyIndexKV(kv);
    resetKeyIndexJob();
    const src = { fams: () => fams, order: 'fifths-up' as const };
    const seen: number[] = [];
    const unsub = subscribeKeyIndex(() => seen.push(keyIndexState('k1')?.pct ?? -1));
    ensureKeyIndex('k1', src);
    const until = async (f: () => boolean) => {
      for (let i = 0; i < 400 && !f(); i++) await new Promise((r) => setTimeout(r, 5));
    };
    await until(() => !!keyIndexState('k1')?.idx);
    expect(keyIndexState('k1')?.from).toBe('built');
    expect(keyIndexState('k1')?.pct).toBe(100);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
    const built = keyIndexState('k1')!.idx!;
    // asking again (another screen, a remount, urgently) joins the same job
    ensureKeyIndex('k1', src, true);
    expect(keyIndexState('k1')!.idx).toBe(built);
    // saved in idle time once built
    for (let i = 0; i < 400 && !(await kv.get('keyIndex')); i++) await new Promise((r) => setTimeout(r, 5));
    expect(await kv.get('keyIndex')).toBeTruthy();
    // a reload: a new job reads the save
    resetKeyIndexJob();
    ensureKeyIndex('k1', src, true);
    await until(() => !!keyIndexState('k1')?.idx);
    expect(keyIndexState('k1')?.from).toBe('saved');
    expect(full(keyIndexState('k1')!.idx!)).toEqual(full(built));
    // other settings: a job of its own, the old one's state gone
    ensureKeyIndex('k2', src);
    expect(keyIndexState('k1')).toBeNull();
    unsub();
    resetKeyIndexJob();
    setKeyIndexKV(null);
  });

  it('while a take is on nothing is built, past the watchdog too; after it the build goes on in slices to its end', async () => {
    // a browser-like page with a practice screen on (it holds idle work), the save empty
    const g = globalThis as unknown as { window?: unknown; document?: unknown };
    const hadWindow = 'window' in g;
    g.window = globalThis;
    setKeyIndexKV(memoryKV());
    resetKeyIndexJob();
    const release = holdPracticeScreen();
    try {
      ensureKeyIndex('k3', { fams: () => fams, order: 'fifths-up' }, true);
      await new Promise((r) => setTimeout(r, WATCHDOG_MS + 1000));
      expect(keyIndexState('k3')?.idx).toBeNull();
      expect(keyIndexState('k3')?.pct).toBe(0);
      release();
      for (let i = 0; i < 1000 && !keyIndexState('k3')?.idx; i++) await new Promise((r) => setTimeout(r, 10));
      expect(keyIndexState('k3')?.from).toBe('built');
      expect(keyIndexState('k3')?.pct).toBe(100);
      expect(full(keyIndexState('k3')!.idx!)).toEqual(full(buildKeyIndex(fams, 'fifths-up')));
    } finally {
      release();
      resetKeyIndexJob();
      setKeyIndexKV(null);
      if (!hadWindow) delete g.window;
    }
  });
});
