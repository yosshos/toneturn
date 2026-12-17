// SPEC-VOICE-2 §8 V2-MIG-1 (versioned voice starts, §6.2) and V2-UNLOCK-1 (family-order unlock, §4.3.1).
import { describe, expect, it } from 'vitest';
import { emptyProgress, type Progress, type Settings } from '../src/storage/progress';
import { axisReaders, mergeAxisRows, type AxisRow } from '../src/storage/axisRows';
import { at36, daysOf, startsRows, startsRowId, unionStartsRows, unionVoice2StartsRows, type StartOp, type Starts } from '../src/storage/testRows';
import { startsMirror, startsOfV2 as startsOfV2T, voiceDone as voiceDoneT, voicePlaced as voicePlacedT, voiceStartOf as voiceStartOfT, voiceStickyRefs } from '../src/storage/drillStarts';
import { axisStoreRow } from '../src/storage/axisRows';
import { instOfFamily, levelTestRows as levelTestRowsT, testFacts as testFactsT, writeLevelTest, type LevelTestResult } from '../src/ui/levelTestWrite';
import { levelTestMigrationRows } from '../src/ui/levelTestMigrate';
import { shownToV2, STAGE10_RELEASE_AT, translateV1, v2ToShown, VOICE2_BUILT_SINCE, VOICE2_UNBUILT_AT_V2, VOICE_FAMILIES, VOICE_ORDER_V1, vocalLevelByRef, voiceLevelUnlocked, voiceOrderV2, voicePlaceableBy, voicePractised } from '../src/engine/voiceFamilies';
import { voiceAxisOf } from '../src/engine/voiceTier';
import type { Run } from '../src/engine/testPlacement';

// the voice family ids are not FamilyIds (drills/types): loose wrappers for the tests
type L = Record<string, number> | undefined;
const startsOfV2 = (r: Rows | undefined, l?: L) => startsOfV2T(r, l as Starts) as Record<string, number>;
const voicePlaced = (f: string, r: Rows | undefined, l?: L) => voicePlacedT(f, r, l as Starts);
const voiceDone = (f: string, p: Progress, l?: L, sticky: number[] = []) => voiceDoneT(f, p, l as Starts, sticky);
const voiceStartOf = (f: string, r: Rows | undefined, l?: L) => voiceStartOfT(f, r, l as Starts);
const levelTestRows = (p: Progress, r: LevelTestResult, l: L, now: Date, today: string) => {
  const o = levelTestRowsT(p, r, l as Starts, now, today);
  return { ...o, starts: o.starts as Record<string, number> };
};
const testFacts = (p: Progress, c: 'voice', l: L) => testFactsT(p, c, l as Starts);
const fam = (id: string) => VOICE_FAMILIES.find((f) => f.id === id)!;
type Rows = Record<string, AxisRow>;
const T1 = '2026-11-20T10:00:00Z';
const T2 = '2026-11-25T10:00:00Z';
// review round 4 S7: around the one stage-10 release constant (set to the deploy time at merge)
const AFTER10 = new Date(Date.parse(STAGE10_RELEASE_AT) + 3 * 86400e3).toISOString();
const BEFORE10 = new Date(Date.parse(STAGE10_RELEASE_AT) - 86400e3).toISOString();
/** v1 rows as an old build writes them (`ax:voice:starts`): bases and ops. */
const v1Rows = (base: Record<string, number>, ops: Partial<Record<string, StartOp>> = {}): Rows => startsRows(ops as never, instOfFamily, base as Starts) as unknown as Rows;
const op = (next: number, mode: 'max' | 'set', at: string): StartOp => ({ next, mode, at: at36(at) });
const withRows = (rows: Rows, p: Progress = emptyProgress()): Progress => ({ ...p, axisRows: mergeAxisRows(p.axisRows, rows) ?? rows });
const voiceResult = (starts: Record<string, number>, runs: Run[] = []): LevelTestResult => ({ course: 'voice', starts: starts as Starts, runs, setup: { byMic: true }, lowerAreas: [], takes: 1, clean: 1 });
/** A measured section that proves nothing (every step missed): the family writes a `max` op of its result. */
function missedRun(family: string): Run {
  const ref = VOICE_FAMILIES.find((f) => f.id === family)!.refs[0];
  const area = voiceAxisOf(ref)!;
  return { kind: 'units', areas: [{ area, t: null, steps: 1 }], units: [{ key: area, sub: area, area, level: null, how: 'just', probed: [`vocal:${ref}`], families: [] }], clean: [] };
}
const v2Entry = (rows: Rows | undefined, f: string) => unionVoice2StartsRows(rows)[f];

describe('V2-MIG-1: v1 starts translate into the new order (§6.2 examples)', () => {
  it('the frozen v1 order is the order the live build stored against', () => {
    expect(VOICE_ORDER_V1['v-ear']).toEqual({ refs: [1203, 8, 1204, 1201, 1205, 1202, 1206, 1207], before: 1 });
    expect(VOICE_ORDER_V1['v-songs'].before).toBe(1);
    expect(VOICE_ORDER_V1['v-agility'].before).toBe(9);
    for (const f of VOICE_FAMILIES) expect(f.before ?? 0, f.id).toBe(0);
  });
  it('the shown family is the v2 order without unbuilt or hidden levels; places round-trip', () => {
    for (const f of VOICE_FAMILIES) {
      const full = voiceOrderV2(f.id);
      expect(full.filter((r) => f.refs.includes(r)), f.id).toEqual(f.refs);
      for (let p = 1; p <= f.refs.length + 1; p++) expect(v2ToShown(f.id, shownToV2(f.id, p)), `${f.id} ${p}`).toBe(p);
    }
  });
  it('v-ear 3 → 3 (1201) with 8 placed; v-songs 3 → 4; v-agility 2 → 11 (1602); v-time 3 → 1 (2411), 1101 and 1102 placed', () => {
    expect(translateV1('v-ear', 3)).toEqual({ start: 3, done: [1203, 8, 1204] });
    expect(voiceOrderV2('v-ear')[2]).toBe(1201);
    expect(translateV1('v-songs', 3).start).toBe(4);
    expect(translateV1('v-agility', 2).start).toBe(11);
    expect(voiceOrderV2('v-agility')[10]).toBe(1602);
    expect(translateV1('v-time', 3)).toEqual({ start: 1, done: [1101, 1102] });
    expect(voiceOrderV2('v-time')[0]).toBe(2411);
    // the same holds for v-sight, v-harmony, v-dyn: the new entry levels come first
    expect(translateV1('v-sight', 3)).toEqual({ start: 1, done: [401, 402] });
    expect(translateV1('v-harmony', 3)).toEqual({ start: 1, done: [201, 202] });
    expect(translateV1('v-dyn', 2)).toEqual({ start: 1, done: [901] });
  });
  it('every family whose order or `before` changed: the placed set is exactly what v1 placed (no ref into vocal.passed)', () => {
    const changed = ['v-ear', 'v-range', 'v-time', 'v-agility', 'v-first', 'v-vib', 'v-dyn', 'v-sight', 'v-harmony', 'v-impro', 'v-songs'];
    for (const f of changed) {
      const v1 = VOICE_ORDER_V1[f];
      for (let n = 2; n <= v1.refs.length; n++) {
        const rows = v1Rows({ [f]: n });
        const placed = voicePlaced(f, rows, undefined);
        const eff = Math.min(v1.refs.length + 1, n + (v1.before ?? 0));
        // every level v1 placed stays placed; nothing past it that v1 did not place (unbuilt levels aside)
        for (const r of v1.refs.slice(0, eff - 1)) expect(placed.has(r), `${f} ${n} ${r}`).toBe(true);
        for (const r of placed) if (fam(f).refs.includes(r)) expect(v1.refs.slice(0, eff - 1).includes(r), `${f} ${n} ${r}`).toBe(true);
        // with real passes on the device: done = placed ∪ passed exactly, and the translation adds nothing to vocal.passed
        const passed = [fam(f).refs[fam(f).refs.length - 1]];
        const p: Progress = { ...withRows(rows), vocal: { best: {}, passed: [...passed], takes: [] } };
        expect([...voiceDone(f, p, undefined)].sort((a, b) => a - b), `${f} ${n}`).toEqual([...new Set([...placed, ...passed])].sort((a, b) => a - b));
        expect(p.vocal!.passed).toEqual(passed);
      }
    }
  });
});

describe('V2-MIG-1 cases', () => {
  it('(a) a learner with v1 only: start and voicePlaced translated, nothing written', () => {
    const rows = v1Rows({ 'v-ear': 3 });
    const before = JSON.stringify(rows);
    expect(startsOfV2(rows, { 'v-ear': 3 })['v-ear']).toBe(3);
    expect([...voicePlaced('v-ear', rows, { 'v-ear': 3 })].sort()).toEqual([1203, 1204, 8].sort());
    expect(JSON.stringify(rows)).toBe(before);
    expect(Object.keys(rows).some((k) => k.startsWith('ax:voice2'))).toBe(false);
  });

  it('(b) the first new-build write: one merge makes the v2 entry (seed `set` at the v1 op time, placedlv, then the op)', () => {
    const p = withRows(v1Rows({ 'v-time': 3 }, { 'v-time': op(3, 'max', T1) }));
    // Stages 10a and the owner's 2412 / 2416 built the entry 2411–2416 (released at STAGE10_RELEASE_AT): a test after that, at 10 in
    // the shown new order (2411–2416, 1101, 1102, 1103 done) — not the old place shifted, not the translated 1
    const out = levelTestRows(p, voiceResult({ 'v-time': 10 }), { 'v-time': 3 }, new Date(AFTER10), AFTER10.slice(0, 10));
    const e = v2Entry(out.axisRows, 'v-time')!;
    expect(e).toBeDefined();
    expect(e.base).toBeUndefined();
    expect(e.ops).toContainEqual([1, 1, at36(T1)]);
    expect(e.ops).toContainEqual([shownToV2('v-time', 10), 0, at36(AFTER10)]);
    expect(out.starts['v-time']).toBe(10);
    expect(fam('v-time').refs.slice(0, 9)).toEqual([2411, 2412, 2413, 2414, 2415, 2416, 1101, 1102, 1103]);
    const placed = daysOf(out.axisRows, 'placedlv');
    expect(placed['vocal:1101']).toBeDefined();
    expect(placed['vocal:1102']).toBeDefined();
    // shown == new order (v-ear): v1 3 → 3, a test that says 5 → 5
    const q = withRows(v1Rows({ 'v-ear': 3 }));
    expect(levelTestRows(q, voiceResult({ 'v-ear': 5 }), { 'v-ear': 3 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03').starts['v-ear']).toBe(5);
    // the legacy base never reaches the v2 row (build note, levelTestWrite.ts omitVoice)
    expect(Object.entries(out.axisRows).filter(([k]) => k.startsWith('ax:voice2')).every(([, r]) => Object.values((r as { fams: Record<string, { base?: number }> }).fams).every((x) => x.base === undefined))).toBe(true);
    expect(out.axisRows[startsRowId('voice2', 'v-time')]).toBeDefined();
  });

  it('(c) an old build op after v2 exists changes neither the start nor voicePlaced', () => {
    const p = withRows(v1Rows({ 'v-ear': 3 }));
    const out = levelTestRows(p, voiceResult({ 'v-ear': 5 }), { 'v-ear': 3 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03');
    const s0 = startsOfV2(out.axisRows, { 'v-ear': 3 })['v-ear'];
    const pl0 = [...voicePlaced('v-ear', out.axisRows, { 'v-ear': 3 })].sort();
    const later = mergeAxisRows(out.axisRows, v1Rows({}, { 'v-ear': op(8, 'max', '2026-12-04T10:00:00Z') }))!;
    expect(startsOfV2(later, { 'v-ear': 8 })['v-ear']).toBe(s0);
    expect([...voicePlaced('v-ear', later, { 'v-ear': 8 })].sort()).toEqual(pl0);
  });

  it('(d) two devices, each writing v2 first: the same v1 seeds the same op; a newer v1 seed wins; placedlv is the union', () => {
    const base = v1Rows({ 'v-ear': 3 }, { 'v-ear': op(3, 'max', T1) });
    const a = levelTestRows(withRows(base), voiceResult({ 'v-ear': 4 }), {}, new Date('2026-12-03T10:00:00Z'), '2026-12-03').axisRows;
    const b = levelTestRows(withRows(base), voiceResult({ 'v-ear': 6 }), {}, new Date('2026-12-03T11:00:00Z'), '2026-12-03').axisRows;
    const m = mergeAxisRows(a, b)!;
    const e = v2Entry(m, 'v-ear')!;
    expect(e.ops.filter((o) => o[1] === 1)).toEqual([[3, 1, at36(T1)]]);
    // both devices' ops are kept (the lower `max` is compacted under the later, higher one: same fold)
    expect(e.ops.filter((o) => o[1] === 0)).toEqual([[6, 0, at36('2026-12-03T11:00:00Z')]]);
    expect(startsOfV2(m, {})['v-ear']).toBe(6);
    expect(daysOf(m, 'placedlv')['vocal:8']).toBeDefined();
    // the two writes differ (own ops at different times and values); the merge is order-free
    expect(JSON.stringify(v2Entry(a, 'v-ear'))).not.toBe(JSON.stringify(v2Entry(b, 'v-ear')));
    expect(v2Entry(a, 'v-ear')!.ops).toContainEqual([4, 0, at36('2026-12-03T10:00:00Z')]);
    expect(v2Entry(b, 'v-ear')!.ops).toContainEqual([6, 0, at36('2026-12-03T11:00:00Z')]);
    expect(JSON.stringify(unionVoice2StartsRows(mergeAxisRows(b, a)))).toBe(JSON.stringify(unionVoice2StartsRows(m)));
  });

  it('(d2) a lowering in v1 on one device: the later seed (2) wins over the earlier one (5), never the max', () => {
    const seenA = v1Rows({}, { 'v-ear': op(5, 'max', T1) });
    const seenB = mergeAxisRows(seenA, v1Rows({}, { 'v-ear': op(2, 'set', T2) }))!;
    // each device's measured section proves nothing: its own op is `max 1`, so the fold is the seeds'
    const a = levelTestRows(withRows(seenA), voiceResult({ 'v-ear': 1 }, [missedRun('v-ear')]), {}, new Date('2026-12-03T10:00:00Z'), '2026-12-03').axisRows;
    const b = levelTestRows(withRows(seenB), voiceResult({ 'v-ear': 1 }, [missedRun('v-ear')]), {}, new Date('2026-12-03T11:00:00Z'), '2026-12-03').axisRows;
    const m = mergeAxisRows(a, b)!;
    expect(startsOfV2(m, {})['v-ear']).toBe(v2ToShown('v-ear', translateV1('v-ear', 2).start));
    expect(startsOfV2(m, {})['v-ear']).not.toBe(v2ToShown('v-ear', translateV1('v-ear', 5).start));
  });

  it('(e) a new device that pulls v1 only reads the same start and voicePlaced as (a)', () => {
    const rows = v1Rows({ 'v-ear': 3 });
    expect(startsOfV2(rows, undefined)['v-ear']).toBe(startsOfV2(rows, { 'v-ear': 3 })['v-ear']);
    expect([...voicePlaced('v-ear', rows, undefined)].sort()).toEqual([...voicePlaced('v-ear', rows, { 'v-ear': 3 })].sort());
    expect(voiceStartOf('v-ear', rows, undefined)).toBe(3);
  });

  it('(f) a test on a family without v2: the translated start is the base of startOps (no double shift)', () => {
    const p = withRows(v1Rows({ 'v-agility': 2 }));
    expect(startsOfV2(p.axisRows, { 'v-agility': 2 })['v-agility']).toBe(11);
    const same = levelTestRows(p, voiceResult({ 'v-agility': 11 }), { 'v-agility': 2 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03');
    expect(v2Entry(same.axisRows, 'v-agility')).toBeUndefined(); // no op (not above the translated start): nothing written
    expect(same.starts['v-agility']).toBe(11);
    const up = levelTestRows(p, voiceResult({ 'v-agility': 12 }), { 'v-agility': 2 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03');
    expect(up.starts['v-agility']).toBe(12);
  });

  it('(g) through writeLevelTest: an instrument test, then the mirror keeps the voice values of settings.drillStart', async () => {
    const prev = { drillStart: { 'v-ear': 3, 'v-time': 2, scales: 2 } } as unknown as Settings;
    let p = withRows(v1Rows({ 'v-ear': 3, 'v-time': 2 }));
    const store = { updateProgress: async (f: (q: Progress) => Progress) => (p = f(p)) };
    const keys: LevelTestResult = { course: 'keys', starts: { scales: 6 } as Starts, runs: [], setup: { byMic: false }, lowerAreas: [], takes: 1, clean: 1 };
    const out = await writeLevelTest(store, keys, prev.drillStart, '2026-12-03');
    // the fold reads voice in the new order (v-time 2 → translated 1) — the mirror must not store that
    expect((out.starts as Record<string, number>)['v-time']).toBe(1);
    const m = startsMirror(out.starts, prev).drillStart as Record<string, number>;
    expect(m['v-ear']).toBe(3);
    expect(m['v-time']).toBe(2);
    expect(Object.keys(p.axisRows ?? {}).some((k) => k.startsWith('ax:voice2'))).toBe(false);
  });

  it('(g) the mirror: after a voice test and an instrument test, the voice values of settings.drillStart are unchanged', () => {
    const prev = { drillStart: { 'v-ear': 3, 'v-time': 2, scales: 2 } } as unknown as Settings;
    const afterVoice = startsMirror({ 'v-ear': 5, 'v-time': 1, scales: 2 } as Starts, prev);
    expect(afterVoice.drillStart).toEqual({ 'v-ear': 3, 'v-time': 2, scales: 2 });
    const afterKeys = startsMirror({ 'v-ear': 3, 'v-time': 1, scales: 6 } as Starts, prev);
    expect(afterKeys.drillStart).toEqual({ 'v-ear': 3, 'v-time': 2, scales: 6 });
  });

  it('(h) the old reader unionStartsRows never returns the ax:voice2:starts rows', () => {
    const v2 = startsRows({ 'v-ear': op(4, 'max', T1) } as never, () => 'voice2') as unknown as Rows;
    expect(Object.keys(v2)[0]).toMatch(/^ax:voice2:starts:4:\d$/);
    expect(unionStartsRows(v2)).toEqual({});
    expect(unionVoice2StartsRows(v2)['v-ear']).toBeDefined();
  });

  it('(i) a new device running levelTestMigrationRows with voice values in settings.drillStart writes no ax:voice2 row', () => {
    const rows = levelTestMigrationRows(emptyProgress(), { drillStart: { 'v-ear': 3, 'v-time': 3 } } as never, '2026-12-03') ?? {};
    expect(Object.keys(rows).some((k) => k.startsWith('ax:voice2'))).toBe(false);
    expect(Object.keys(rows).some((k) => k.startsWith('ax:voice:starts'))).toBe(true);
  });

  it('(j) with v2: testFacts(...).starts, cur and the returned starts equal the v2 fold', () => {
    const p0 = withRows(v1Rows({ 'v-ear': 3 }));
    const w = levelTestRows(p0, voiceResult({ 'v-ear': 5 }), { 'v-ear': 3 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03');
    const p1 = withRows(w.axisRows, p0);
    expect(w.starts['v-ear']).toBe(5);
    // the legacy mirror still holds the old place (3): the v2 entry wins over it
    expect(testFacts(p1, 'voice', { 'v-ear': 3 }).starts['v-ear']).toBe(5);
    const again = levelTestRows(p1, voiceResult({ 'v-ear': 5 }), { 'v-ear': 3 }, new Date('2026-12-04T10:00:00Z'), '2026-12-04');
    expect(again.starts['v-ear']).toBe(5);
    // cur = the v2 fold (5), not the legacy mirror (3): the same result writes no new op, a higher one writes `max` vs 5
    expect(v2Entry(again.axisRows, 'v-ear')!.ops).toEqual(v2Entry(p1.axisRows, 'v-ear')!.ops);
    const up = levelTestRows(p1, voiceResult({ 'v-ear': 6 }), { 'v-ear': 3 }, new Date('2026-12-04T10:00:00Z'), '2026-12-04');
    expect(v2Entry(up.axisRows, 'v-ear')!.ops).toContainEqual([shownToV2('v-ear', 6), 0, at36('2026-12-04T10:00:00Z')]);
    expect(v2Entry(again.axisRows, 'v-ear')!.ops.filter((o) => o[1] === 1).length).toBe(1); // no second seed
  });
});

describe('review fixes: unbuilt levels are never placed by an op written before they were built (§6.2)', () => {
  it('(b) contents: v-time v1 3 + a test before the entry release, past 1103, places exactly 1101, 1102, 1103 (never 2411–2416)', () => {
    const p = withRows(v1Rows({ 'v-time': 3 }, { 'v-time': op(3, 'max', T1) }));
    // shown 10 = past 2411–2416, 1101, 1102, 1103; the op is written before STAGE10_RELEASE_AT, so the entry stays unplaced
    const out = levelTestRows(p, voiceResult({ 'v-time': 10 }), { 'v-time': 3 }, new Date(BEFORE10), BEFORE10.slice(0, 10));
    expect([...voicePlaced('v-time', out.axisRows, { 'v-time': 3 })].sort((a, b) => a - b)).toEqual([1101, 1102, 1103]);
    // after the release the same test places the entry too
    const later = levelTestRows(p, voiceResult({ 'v-time': 10 }), { 'v-time': 3 }, new Date(AFTER10), AFTER10.slice(0, 10));
    expect([...voicePlaced('v-time', later.axisRows, { 'v-time': 3 })].sort((a, b) => a - b)).toEqual([1101, 1102, 1103, 2411, 2412, 2413, 2414, 2415, 2416]);
    expect(later.starts['v-time']).toBe(10);
  });

  it('a start past the family end stops after its last built level; 2410 and the unbuilt entry levels stay unplaced', () => {
    const shown = fam('v-dyn').refs;
    expect(shownToV2('v-dyn', shown.length + 1)).toBe(voiceOrderV2('v-dyn').indexOf(shown[shown.length - 1]) + 2);
    expect(shownToV2('v-dyn', shown.length + 5)).toBe(shownToV2('v-dyn', shown.length + 1));
    const p = withRows(v1Rows({ 'v-dyn': 1 }));
    const out = levelTestRows(p, voiceResult({ 'v-dyn': shown.length + 1 }), {}, new Date('2026-12-03T10:00:00Z'), '2026-12-03');
    const placed = voicePlaced('v-dyn', out.axisRows, {});
    expect([...placed].sort((a, b) => a - b)).toEqual([...shown].sort((a, b) => a - b));
    for (const r of VOICE2_UNBUILT_AT_V2) expect(placed.has(r), String(r)).toBe(false);
  });

  it('once a level is built, an op written before its release still never places it; a later op does', () => {
    const since = VOICE2_BUILT_SINCE as Record<number, string>;
    const kept = since[2411];
    const kept2 = since[2412];
    try {
      since[2411] = at36('2027-01-01T00:00:00Z');
      // 2412 released after the op below: never placed by it
      since[2412] = at36('2027-03-01T00:00:00Z');
      expect(voicePlaceableBy(2411, at36('2026-12-03T10:00:00Z'))).toBe(false);
      expect(voicePlaceableBy(2411, at36('2027-02-01T00:00:00Z'))).toBe(true);
      expect(voicePlaceableBy(2412, at36('2027-02-01T00:00:00Z'))).toBe(false); // released after the op
      expect(voicePlaceableBy(2431, at36('2027-02-01T00:00:00Z'))).toBe(false); // no release time = never
      const p = withRows(v1Rows({ 'v-time': 3 }, { 'v-time': op(3, 'max', T1) }));
      const old = levelTestRows(p, voiceResult({ 'v-time': 4 }), { 'v-time': 3 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03').axisRows;
      expect(voicePlaced('v-time', old, {}).has(2411)).toBe(false);
      const v2op = startsRows({ 'v-time': { next: 10, mode: 'max', at: at36('2027-02-01T00:00:00Z') } } as never, () => 'voice2') as unknown as Rows;
      expect(voicePlaced('v-time', mergeAxisRows(old, v2op), {}).has(2411)).toBe(true);
      expect(voicePlaced('v-time', mergeAxisRows(old, v2op), {}).has(2412)).toBe(false);
    } finally {
      if (kept === undefined) delete since[2411];
      else since[2411] = kept;
      if (kept2 === undefined) delete since[2412];
      else since[2412] = kept2;
    }
  });

  it('the frozen unbuilt list is complete: every planned level not shown at v2 is in it (review round 2)', () => {
    const ids = new Set([...VOICE_FAMILIES.map((f) => f.id), ...Object.keys(VOICE_ORDER_V1)]);
    for (const id of ids) {
      const shown = new Set(VOICE_FAMILIES.find((f) => f.id === id)?.refs ?? []);
      for (const r of voiceOrderV2(id)) if (!shown.has(r) && !VOICE2_BUILT_SINCE[r]) expect(VOICE2_UNBUILT_AT_V2.has(r), `${id} ${r}`).toBe(true);
    }
  });

  it('every shown level that was unbuilt at v2 has its release time (the build that adds it must add one)', () => {
    for (const f of VOICE_FAMILIES) for (const r of f.refs) if (VOICE2_UNBUILT_AT_V2.has(r)) expect(VOICE2_BUILT_SINCE[r], `${f.id} ${r}`).toBeDefined();
  });

  it('a translated v1 start never places an unbuilt level', () => {
    for (const [f, v1] of Object.entries(VOICE_ORDER_V1))
      for (let n = 1; n <= v1.refs.length + 1; n++) for (const r of voicePlaced(f, v1Rows({ [f]: n }), undefined)) expect(VOICE2_UNBUILT_AT_V2.has(r), `${f} ${n} ${r}`).toBe(false);
  });

  it('a test that LOWERS a seeded family places nothing at or above its final start (v-ear v1 3, lowered to 2: 8 not placed)', () => {
    const p = withRows(v1Rows({ 'v-ear': 3 }));
    const r: LevelTestResult = { ...voiceResult({ 'v-ear': 2 }, [missedRun('v-ear')]), lowerAreas: ['pitch', 'harmony'] };
    const out = levelTestRows(p, r, { 'v-ear': 3 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03');
    expect(out.starts['v-ear']).toBe(2);
    expect(daysOf(out.axisRows, 'placedlv')['vocal:8']).toBeUndefined();
    expect([...voicePlaced('v-ear', out.axisRows, { 'v-ear': 3 })]).toEqual([1203]);
    // not lowered: the seed's v1-placed level after the start stays placed
    const up = levelTestRows(p, voiceResult({ 'v-ear': 4 }), { 'v-ear': 3 }, new Date('2026-12-03T10:00:00Z'), '2026-12-03');
    expect(daysOf(up.axisRows, 'placedlv')['vocal:8']).toBeDefined();
  });

  it('the migration seeds the Time prior for a v1 learner with v-time 3 (translated start 1, 1101 and 1102 placed)', () => {
    const rows = levelTestMigrationRows({ ...emptyProgress(), testsDone: { voice: true } }, { drillStart: { 'v-time': 3 }, voiceRange: { low: 48, high: 72 } } as never, '2026-12-03') ?? {};
    const rec = axisReaders(rows).placedTier('voice', 'time');
    expect(rec).not.toBeNull();
    const stored = (rows['ax:voice:store'] as unknown as { placedTier: Record<string, { src: string }> }).placedTier.time;
    expect(stored.src).toBe('migrated');
  });
});

describe('V2-UNLOCK-1: family order only, in both directions (§4.3.1)', () => {
  const none = new Set<number>();
  it('independent tables: which levels are open for given done / practised sets', () => {
    // v-ear (shown): 1203 1204 1201 8 1206 1205 1202 1207; done 1203, 1201; practised 1206
    expect(fam('v-ear').refs).toEqual([1203, 1204, 1201, 8, 1206, 1205, 1202, 1207]);
    const ear = fam('v-ear').refs.filter((n) => voiceLevelUnlocked(fam('v-ear'), n, new Set([1203, 1201]), new Set([1206])));
    expect(ear).toEqual([1203, 1204, 1201, 8, 1206]);
    // v-time (planned order): done 2411, 2414, 1102; practised 9
    const time = { refs: [...voiceOrderV2('v-time')] };
    const open = time.refs.filter((n) => voiceLevelUnlocked(time, n, new Set([2411, 2414, 1102]), new Set([9])));
    expect(open).toEqual([2411, 2412, 2414, 2415, 1102, 1103, 9]);
    // nothing done or practised: only the first level
    expect(fam('v-dyn').refs.filter((n) => voiceLevelUnlocked(fam('v-dyn'), n, none, none))).toEqual([fam('v-dyn').refs[0]]);
  });
  it('the cases: new levels never open by number or across families', () => {
    const order = (id: string) => ({ refs: [...voiceOrderV2(id)] });
    expect(voiceLevelUnlocked(order('v-dyn'), 2405, new Set([2404]), none)).toBe(false);
    expect(voiceLevelUnlocked(order('v-dyn'), 2410, new Set([2409]), none)).toBe(false);
    expect(voiceLevelUnlocked(order('v-harmony'), 2423, new Set([2422]), none)).toBe(false);
    expect(voiceLevelUnlocked(order('v-sight'), 2437, new Set([2436]), none)).toBe(false);
    expect(voiceLevelUnlocked(fam('v-ear'), 8, new Set([1203, 1204, 1201]), none)).toBe(true);
    expect(voiceLevelUnlocked(fam('v-ear'), 8, none, none)).toBe(false);
    expect(voiceLevelUnlocked(fam('v-time'), 9, none, none)).toBe(false);
    expect(voiceLevelUnlocked(fam('v-agility'), 1601, none, none)).toBe(false);
    expect(voiceLevelUnlocked(fam('v-songs'), 1301, none, none)).toBe(false);
    expect(voiceLevelUnlocked(order('v-time'), 1101, none, new Set([1101]))).toBe(true);
    expect(voiceLevelUnlocked(order('v-time'), 1102, none, new Set([1101]))).toBe(false);
  });
  it('voiceDone = vocal.passed ∪ the sticky records ∪ placed', () => {
    const rows = mergeAxisRows(v1Rows({ 'v-ear': 2 }), axisStoreRow('voice', { passes: { pitch: [{ exerciseId: 'vocal:1201', tier: 2, key: null, at: 1, source: 'warm' }] } }))!;
    const p: Progress = { ...withRows(rows), vocal: { best: {}, passed: [1206], takes: [] } };
    const sticky = voiceStickyRefs(p.axisRows);
    expect(sticky).toEqual([1201]);
    expect([...voiceDone('v-ear', p, undefined, sticky)].sort((a, b) => a - b)).toEqual([1201, 1203, 1206, 8].sort((a, b) => a - b));
    expect(voiceLevelUnlocked(fam('v-ear'), 8, voiceDone('v-ear', p, undefined, sticky), none)).toBe(true);
  });

  it('§4.3.1 protected levels stay open with a real take or best, and are closed without', () => {
    const cases: [string, number, number][] = [
      ['v-time', 1101, 2416],
      ['v-dyn', 901, 2405],
      ['v-sight', 401, 2434],
      ['v-harmony', 201, 2422],
      ['v-range', 4, 6],
      ['v-time', 1104, 9],
    ];
    for (const [f, n, after] of cases) {
      const order = { refs: [...voiceOrderV2(f)] };
      expect(order.refs.indexOf(n) - 1, `${f} ${n}`).toBe(order.refs.indexOf(after));
      const byTake = voicePractised({ vocal: { takes: [{ level: n }], best: {} } });
      const byBest = voicePractised({ vocal: { takes: [], best: { [vocalLevelByRef(n)!.items[0].id]: 0 } } });
      expect(voiceLevelUnlocked(order, n, none, byTake), `${f} ${n} take`).toBe(true);
      expect(voiceLevelUnlocked(order, n, none, byBest), `${f} ${n} best`).toBe(true);
      expect(voiceLevelUnlocked(order, n, none, none), `${f} ${n} none`).toBe(false);
    }
    for (const [f, n] of [['v-ear', 8], ['v-time', 9], ['v-agility', 1601], ['v-songs', 1301]] as const) {
      const byTake = voicePractised({ vocal: { takes: [{ level: n }], best: {} } });
      expect(voiceLevelUnlocked(fam(f), n, none, byTake), `${f} ${n}`).toBe(true);
      expect(voiceLevelUnlocked(fam(f), n, none, none), `${f} ${n}`).toBe(false);
    }
  });

  it('practised = a saved take of the level or a best of one of its items (even 0)', () => {
    const item = vocalLevelByRef(1204)!.items[0].id;
    const s = voicePractised({ vocal: { takes: [{ level: 1101 }, { level: 0 }], best: { [item]: 0 } } });
    expect(s.has(1101)).toBe(true);
    expect(s.has(1204)).toBe(true);
    expect(s.has(0)).toBe(false);
  });
});
