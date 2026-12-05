// SPEC-EAR-SUNG-CHORD §3.2.1 (test 7): one shared VexFlow load; a failed load is not kept, so the next call retries.
import { afterEach, describe, expect, it } from 'vitest';
import { loadVF, setVexflowImporterForTest, vexflowReady, type VF } from '../src/ui/vexflowLoad';

afterEach(() => setVexflowImporterForTest(null));

describe('vexflowLoad', () => {
  it('a failed import is dropped: the second call imports again and succeeds', async () => {
    const fake = { fake: true } as unknown as VF;
    let calls = 0;
    setVexflowImporterForTest(() => (++calls === 1 ? Promise.reject(new Error('network')) : Promise.resolve(fake)));
    await expect(loadVF()).rejects.toThrow('network');
    expect(vexflowReady()).toBe(false);
    await expect(loadVF()).resolves.toBe(fake);
    expect(calls).toBe(2);
    expect(vexflowReady()).toBe(true);
    // loaded: no more imports
    await loadVF();
    expect(calls).toBe(2);
  });

  it('calls in parallel share one promise (one import)', async () => {
    let calls = 0;
    let release!: (v: VF) => void;
    setVexflowImporterForTest(() => {
      calls++;
      return new Promise<VF>((r) => (release = r));
    });
    const a = loadVF();
    const b = loadVF();
    expect(a).toBe(b);
    expect(vexflowReady()).toBe(false);
    release({} as VF);
    await Promise.all([a, b]);
    expect(calls).toBe(1);
    expect(vexflowReady()).toBe(true);
  });

  it('parallel callers of a failing load all see the failure; the next one retries', async () => {
    let calls = 0;
    setVexflowImporterForTest(() => (++calls === 1 ? Promise.reject(new Error('500')) : Promise.resolve({} as VF)));
    const r = await Promise.allSettled([loadVF(), loadVF()]);
    expect(r.map((x) => x.status)).toEqual(['rejected', 'rejected']);
    expect(calls).toBe(1);
    await expect(loadVF()).resolves.toBeDefined();
    expect(calls).toBe(2);
  });

  it('every staff uses the shared load (no private copy of the import left)', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/ui/ScoreView.tsx', 'src/ui/NoteViews.tsx', 'src/ui/RhythmStaff.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/import\(\s*'vexflow\/bravura'\s*\)/);
      expect(src, f).toMatch(/from '\.\/vexflowLoad'/);
    }
  });
});
