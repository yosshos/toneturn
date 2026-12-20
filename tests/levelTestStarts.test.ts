// SPEC-LEVEL-TEST v2.12 §5.2 (round 6 M1, rounds 7–9 m2 / m9 / m5): every start read goes through `drillStartOf`; the
// token guard; the coach's `tested` (no probe and level 1 for a family a finished test did not place).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { drillStartOf, hasStarts } from '../src/storage/drillStarts';
import { startOps, startsRows } from '../src/storage/testRows';
import { emptyProgress, type Progress, type Settings } from '../src/storage/progress';
import { matrixTierOf, priorTier } from '../src/ui/todayTech';
import { startsTierOf } from '../src/engine/testPlacement';
import { coachBackground } from '../src/ui/Drills';

const rowsOf = (ops: Parameters<typeof startsRows>[0], base: Parameters<typeof startsRows>[2] = {}) => startsRows(ops, () => 'piano', base) as unknown as Progress['axisRows'];

describe('lt-starts-migration', () => {
  it('token guard: no `drillStart` token in src outside the migration, the one reader module and the type', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));
    const allowed = new Set(['src/storage/drillStarts.ts', 'src/ui/levelTestMigrate.ts']);
    const hits: string[] = [];
    for (const f of walk('src')) {
      const rel = f.replace(/\\/g, '/');
      if (allowed.has(rel)) continue;
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      code.split('\n').forEach((l, i) => {
        if (!/\bdrillStart\b/.test(l)) return;
        // the type declaration (Settings.drillStart, progress.ts)
        if (rel === 'src/storage/progress.ts' && /^\s*drillStart\?: Partial<Record</.test(l)) return;
        hits.push(`${rel}:${i + 1}`);
      });
    }
    expect(hits).toEqual([]);
  });
  it('the legacy base folds under the rows; an empty result means no start (hasStarts false)', () => {
    expect(hasStarts(emptyProgress(), {} as Settings)).toBe(false);
    expect(hasStarts(emptyProgress(), { drillStart: {} } as Settings)).toBe(false);
    expect(drillStartOf(emptyProgress(), { drillStart: { scales: 5 } } as Settings)).toEqual({ scales: 5 });
    const p = { ...emptyProgress(), axisRows: rowsOf({}, { scales: 7 }) };
    expect(drillStartOf(p, { drillStart: { scales: 5 } } as Settings).scales).toBe(7);
  });
  it('after a confirmed lower start, matrixTierOf / priorTier read the lowered value', () => {
    const at = '2026-12-01T10:00:00Z';
    const ops = startOps({ scales: 9 }, { scales: 3 }, new Map([['scales', new Set(['technique'])]]), new Set(['technique']), at);
    const p = { ...emptyProgress(), axisRows: rowsOf(ops, { scales: 9 }) };
    const starts = drillStartOf(p, { drillStart: { scales: 9 } } as Settings);
    expect(starts.scales).toBe(3);
    const s = { courseStart: {} } as Settings;
    // owner 2026-12-20: the placement is not capped at 4 (it held every gate there): scales placed to start 9 read the tier they prove
    expect(priorTier(s, { instrument: 'piano' }, { scales: 9 })).toBe(startsTierOf({ scales: 9 }));
    expect(startsTierOf({ scales: 9 })).toBeGreaterThan(4);
    expect(priorTier(s, { instrument: 'piano' }, starts)).toBe(2);
    expect(matrixTierOf(s, { instrument: 'piano', keyOrder: 'fifths-up' } as never, {}, starts)).toBe(2);
  });
});

describe('lt-retest-untested-family-kept (the coach after a test)', () => {
  const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
  const well = { courseStart: { keys: { report: 'well' } } } as unknown as Settings;
  it('before any test the coach behaves as before (probe, self-report start)', () => {
    const bg = coachBackground(well, ds, 'arpeggios', -1, { scales: 4 }, false);
    expect(bg.from).toBeUndefined();
    expect(bg.noProbe).toBeUndefined();
  });
  it('after a test an unplaced family gets no probe and starts at level 1; a placed one keeps its start', () => {
    expect(coachBackground(well, ds, 'arpeggios', -1, { scales: 4 }, true)).toMatchObject({ from: 1, noProbe: true });
    expect(coachBackground(well, ds, 'scales', -1, { scales: 4 }, true).from).toBe(4);
  });
});
