// The `ax:` rows behind the progress model's store interfaces (engine/progressSources.ts; SM §4.8, PM §2.8, TV §4.2.2 M8).
import { describe, expect, it } from 'vitest';
import { axisReaders, axisStoreRow, earTrialRows, foldTeacherStarts, levelUpRow, mergeAxisRows, mergePlaced, type AxisRow } from '../src/storage/axisRows';
import { emptyProgress, mergeSyncedPure, ProgressStore } from '../src/storage/progress';
import { memoryKV } from '../src/storage/kv';
import type { EarTrial } from '../src/engine/earLevel';
import type { LevelUp } from '../src/engine/progressModel';

const trial = (id: string, t = 2, ts = 1): EarTrial => ({ id, area: 'melody', t, ex: 'intervals-all:2', k: 4, s: 1, v: 1, aided: false, twoChoice: false, inRound: true, roundAnswer: false, cold: true, ch: 'lesson', ts, deviceId: 'd' }) as EarTrial;
const KNOWN = () => ['tech', 'improv'];
const TIER = (_c: string, _a: string, l: number) => l;

describe('ax: rows', () => {
  it('merges are idempotent and order-free (union / max)', () => {
    const a = { ...earTrialRows([trial('x1')]), ...axisStoreRow('keys', { rankHW: { tech: 3 }, barHW: { tech: { next: 4, into: 0.2 } } }) };
    const b = { ...earTrialRows([trial('x2')]), ...axisStoreRow('keys', { rankHW: { tech: 2, improv: 1 }, barHW: { tech: { next: 4, into: 0.6 } } }) };
    const ab = mergeAxisRows(a, b)!;
    const ba = axisReaders(mergeAxisRows(b, a));
    expect([ba.rankHW('keys', 'tech'), ba.rankHW('keys', 'improv'), ba.barHW('keys', 'tech'), ba.trials().map((x) => x.id).sort()]).toEqual([3, 1, { next: 4, into: 0.6 }, ['x1', 'x2']]);
    expect(mergeAxisRows(ab, ab)).toEqual(ab);
    const r = axisReaders(ab);
    expect(r.trials('melody').map((x) => x.id).sort()).toEqual(['x1', 'x2']);
    expect(r.rankHW('keys', 'tech')).toBe(3);
    expect(r.rankHW('keys', 'improv')).toBe(1);
    expect(r.barHW('keys', 'tech')).toEqual({ next: 4, into: 0.6 });
  });

  it('level-ups union by id with the earliest at; never trimmed', () => {
    const u = (id: string, at: string) => ({ id, course: 'keys', area: '*', from: 1, to: 2, at }) as unknown as LevelUp;
    const m = mergeAxisRows(levelUpRow('keys', [u('a', '2026-12-01T10:00:00Z')]), levelUpRow('keys', [u('a', '2026-12-01T09:00:00Z'), u('b', '2026-12-01T11:00:00Z')]));
    expect(axisReaders(m).levelUps('keys').map((x) => [x.id, x.at])).toEqual([['a', '2026-12-01T09:00:00Z'], ['b', '2026-12-01T11:00:00Z']]);
  });

  it('tv-teacher-start-prior / never-over-measured / not-level: a teacher start is a prior on a known axis only', () => {
    const starts = foldTeacherStarts([{ course: 'keys', area: 'tech', level: 3, at: '2026-12-01T10:00:00.123Z' }, { course: 'keys', area: 'nope', level: 2, at: '2026-12-01T10:00:00Z' }], KNOWN, TIER);
    expect(axisReaders(starts).placedTier('keys', 'tech')).toBe(3);
    expect(axisReaders(starts).placedTier('keys', 'nope')).toBeNull();
    // a measured test then replaces it; a later teacher start never replaces the measured one
    const measured = axisStoreRow('keys', { placedTier: { tech: { t: 5, src: 'test', at: '2026-12-02T10:00:00Z' } } });
    const after = mergeAxisRows(starts, measured)!;
    expect(axisReaders(after).placedTier('keys', 'tech')).toBe(5);
    const later = foldTeacherStarts([{ course: 'keys', area: 'tech', level: 1, at: '2026-12-03T10:00:00Z' }], KNOWN, TIER);
    expect(axisReaders(mergeAxisRows(after, later)).placedTier('keys', 'tech')).toBe(5);
    expect(mergePlaced({ t: 1, src: 'teacher', at: '2026-12-01' }, { t: 2, src: 'teacher', at: '2026-12-02' })).toMatchObject({ t: 2 });
    // the level stays PM's: a start sets no rank or shown high-water
    expect(axisReaders(starts).rankHW('keys', 'tech')).toBeNull();
  });

  it('the store writes rows in one section; mergeSynced keeps rows written during the sync', async () => {
    const store = new ProgressStore(memoryKV());
    const p = await store.recordAxisRows(earTrialRows([trial('t1')]));
    expect(axisReaders(p.axisRows).trials()).toHaveLength(1);
    const reRead = p;
    const merged = { ...emptyProgress(), axisRows: earTrialRows([trial('t2')]) as Record<string, AxisRow> };
    const out = mergeSyncedPure(reRead, { rows: [], merged });
    expect(axisReaders(out.axisRows).trials().map((x) => x.id).sort()).toEqual(['t1', 't2']);
    expect(mergeSyncedPure(out, { rows: [], merged: out }).axisRows).toEqual(out.axisRows);
  });
});
