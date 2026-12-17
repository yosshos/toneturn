// SPEC-LEVEL-TEST v2.12 §3–§5, §12 and SPEC-PLACEMENT v3.13 §9: the level test's start, placedTier, records, start
// outcomes, re-test offer and migration (engine fixtures).
import { describe, expect, it } from 'vitest';
import { advance, nextStep, recordTake, startState, strandsFor, strandTakes, type Strand, type StrandState, type Verdict } from '../src/engine/drills/levelTest';
import {
  areaFirstTier,
  areaResult,
  knownTierOf,
  lowerRows,
  measuredFamilies,
  migratePlacedTier,
  placedRecord,
  retestDue,
  rungTier,
  sectionStart,
  snapDown,
  subAreaFirstTier,
  testPlacement,
  type KnownFacts,
  type Run,
} from '../src/engine/testPlacement';
import { mergePlaced, type PlacedRec } from '../src/engine/placedRec';
import { at36, compactOps, fnv1a32, hasStarts, isUnitScoped, mergeDaysRow, mergeStartsRow, startOps, startsOf, startsRows, tickKey, daysOf, daysRows, type StartsRow, type StoredOp } from '../src/storage/testRows';
import { axisReaders, mergeAxisRows, type AxisRow } from '../src/storage/axisRows';
import { earPlacedRecords, earPlacedTiers, earPriors, earTierAnchor, earTierOfRating, earTiers, EAR_AXES, earSetsOfRow, type EarSet } from '../src/engine/earPlacedTier';
import { axesOf } from '../src/engine/axes';

const piano = strandsFor('piano', ['jazz']);
const strand = (id: string): Strand => piano.find((x) => x.id === id)!;
const facts = (f: Partial<KnownFacts> = {}): KnownFacts => ({ level: {}, placed: {}, starts: {}, ...f });
/** A section run from verdicts on given steps (in order). */
function run(x: Strand, takes: [number, Verdict][], skipped = false): Run {
  let s: StrandState = startState(x.rungs.length, takes[0]?.[0] ?? 0);
  for (const [i, v] of takes) s = recordTake({ ...s, at: i }, v);
  return { kind: 'section', x, s, ...(skipped ? { skipped: true as const } : {}) };
}
const MIDI = { byMic: false };
const AT = '2026-12-01T10:00:00.000Z';

describe('§3 the start', () => {
  it('lt-first-test-default-start: no fact → step 1 (n ≥ 4) or 0', () => {
    expect(sectionStart([0, 1, 2, 3], null)).toBe(1);
    expect(sectionStart([0, 1, 2], null)).toBe(0);
    expect(knownTierOf('keys', strand('chords'), facts())).toBeNull();
    expect(knownTierOf('keys', strand('chords'), facts({ report: 'bit' }))).toBeNull();
  });
  it('lt-prior-one-tier-below: hardest step with tier ≤ known − 1, else the lowest tier', () => {
    expect(sectionStart([0, 2, 2, 3, 6], 3)).toBe(1);
    expect(sectionStart([2, 3, 4], 1)).toBe(0);
    expect(sectionStart([3, 2, 4], 0)).toBe(1);
  });
  it('lt-prior-out-of-order-section: piano comp tiers', () => {
    const tiers = strand('comp').rungs.map((_, i) => rungTier(strand('comp'), i)!);
    // the one content-tier table (2026-12-09): two comp rungs at T3 / T4 where the interim note-rate rule said T8
    // (CALIBRATION-PIANO-GRADES §5.2, 2026-12-12: the plagal / deceptive cadence rungs 2 → 4)
    // Since the Solo split (owner definitions 2026-12-15) the jazz Comping section holds only the Comping-area steps
    // (the LH patterns are the Solo section): voicings-6, k-organ-1, k-pop-3, the Latin and gospel steps
    // SPEC-HARMONY-ORDER v0.2 (2026-12-18): k-brazil-3 L2 -> L3 (rootless, after voicings-18), k-gospel-5 L3 -> L5 (its
    // RH grips read as 4ths stacks, after voicings-7)
    expect(tiers).toEqual([4, 5, 3, 3, 4, 4, 5]);
    expect(tiers[sectionStart(tiers, 2)]).toBe(3);
    expect(tiers[sectionStart(tiers, 4)]).toBe(3);
    expect(tiers[sectionStart(tiers, 6)]).toBe(5);
  });
  it('measured facts beat priors; a gone record is ignored; "well" is T2 only without facts', () => {
    const x = strand('chords');
    expect(knownTierOf('keys', x, facts({ placed: { harmony: { t: 5, src: 'self', at: AT } } }))).toBe(5);
    expect(knownTierOf('keys', x, facts({ placed: { harmony: { t: 5, src: 'self', at: AT } }, level: { harmony: 3 } }))).toBe(3);
    expect(knownTierOf('keys', x, facts({ placed: { harmony: { gone: true, src: 'test', at: AT } }, report: 'well' }))).toBe(2);
    expect(knownTierOf('keys', x, facts({ placed: { harmony: { t: 6, src: 'test', at: AT } } }))).toBe(6);
  });
  it('lt-state-start-and-log: startState sets start; recordTake appends to log', () => {
    const s = recordTake(startState(6, 3), 'almost');
    expect(s.start).toBe(3);
    expect(s.log).toEqual([{ i: 3, v: 'almost' }]);
  });
  it('lt-prior-every-step-reachable: every step offered from every start, at most 5 takes', () => {
    for (let n = 2; n <= 16; n++)
      for (let start = 0; start < n; start++) {
        const seen = new Set<number>();
        let maxTakes = 0;
        const walk = (s: StrandState) => {
          if (s.at < 0) return void (maxTakes = Math.max(maxTakes, s.takes));
          seen.add(s.at);
          for (const v of ['clean', 'almost', 'not'] as Verdict[]) walk(advance(recordTake(s, v), n));
        };
        walk(startState(n, start));
        expect(maxTakes, `n=${n} start=${start}`).toBeLessThanOrEqual(5);
        expect(maxTakes).toBeLessThanOrEqual(strandTakes(n, start) + 0);
        // every step is offered on some path
        expect(seen.size, `n=${n} start=${start}`).toBe(n);
      }
    expect(nextStep(startState(4), 4)).toBe(1);
  });
});

describe('§4 placedTier', () => {
  // The ten Chords steps these tier checks were written on (cadences-1 first). The built section follows the learner's
  // tracks (a jazz-only learner has no classical-tagged cadences-1), so the checks pin the steps, not the built section.
  const chords: Strand = { ...strand('chords'), rungs: ['cadences-1', 'voicings-2', 'voicings-3', 'voicings-4', 'voicings-9', 'k-ctone-3', 'k-keys-7', 'k-harm-4', 'k-sharm-37', 'k-sharm-30'].map((level) => ({ level, key: 0, places: {} })) }; // harmony 0,2,2,4,6,6,6,7,7,8 (CALIBRATION-PIANO-GRADES §5.2: was 0,2,2,3,6,6,7,7,7,8)
  const reading = strand('reading'); // reading 1,2,3,3,5,6,8,8
  it('lt-placed-tier-median: lower median over the sections that proved something', () => {
    // one section proving T4 → 4 (its 4th step: Level 4 since the calibration, was 3)
    expect(areaResult('keys', 'harmony', [run(chords, [[1, 'clean'], [3, 'clean'], [4, 'not']])], MIDI)).toEqual({ t: 4, steps: 3 });
    // an "almost" edge at T6 (no clean) → 5
    expect(areaResult('keys', 'harmony', [run(chords, [[4, 'almost'], [4, 'almost']])], MIDI)?.t).toBe(5);
    // nothing proven and the first-tier step missed → 0
    expect(areaResult('keys', 'harmony', [run(chords, [[1, 'not'], [0, 'not']])], MIDI)).toEqual({ t: 0, steps: 2 });
    // measured only above the first tier, all missed → null
    expect(areaResult('keys', 'harmony', [run(chords, [[4, 'not'], [1, 'not']])], MIDI)).toEqual({ t: null, steps: 2 });
    // two sections over one area: T2 and T5 → lower median 2
    expect(areaResult('keys', 'reading', [run(reading, [[1, 'clean'], [2, 'not']]), run(reading, [[4, 'clean'], [6, 'not']])], MIDI)?.t).toBe(2);
  });
  it('lt-almost-is-not-a-miss: a lone trailing "almost" proves nothing and is no 0', () => {
    expect(areaResult('keys', 'harmony', [run(chords, [[0, 'almost'], [0, 'not']])], MIDI)).toEqual({ t: null, steps: 1 });
  });
  it('lt-placed-tier-from-log: every clean step counts by its own tier', () => {
    expect(areaResult('keys', 'harmony', [run(chords, [[9, 'clean'], [4, 'clean']])], MIDI)?.t).toBe(8);
  });
  it('lt-channel-check: a clean check raises by max and adds no step; a missed check changes nothing', () => {
    const r = run(strand('ear'), [[1, 'clean'], [3, 'clean'], [5, 'not']]);
    const base = areaResult('keys', 'byear', [r], MIDI)!;
    expect(areaResult('keys', 'byear', [r, { kind: 'check', area: 'byear', level: 'k-phrase-5', spec: 0, verdict: 'not' }], MIDI)).toEqual(base);
    const up = areaResult('keys', 'byear', [r, { kind: 'check', area: 'byear', level: 'k-phrase-5', spec: 0, verdict: 'clean' }], MIDI)!;
    expect(up.steps).toBe(base.steps);
    expect(up.t).toBeGreaterThanOrEqual(base.t!);
    expect(areaResult('keys', 'byear', [{ kind: 'check', area: 'byear', level: 'k-phrase-5', spec: 0, verdict: 'not' }], MIDI)).toBeNull();
  });
  it('lt-mic-retest-keeps-touch: Touch by microphone is not tested', () => {
    expect(areaResult('keys', 'touch', [run(strand('touch'), [[1, 'clean'], [3, 'not']])], { byMic: true })).toBeNull();
  });
  it('lt-skipped-section-not-tested: a skip raises only, never gives 0 or lowers', () => {
    expect(areaResult('keys', 'harmony', [run(chords, [[1, 'not'], [0, 'not']], true)], MIDI)).toBeNull();
    const prior: PlacedRec = { t: 4, src: 'self', at: '2026-11-01T00:00:00.000Z' };
    const r = areaResult('keys', 'harmony', [run(chords, [[1, 'clean']], true)], MIDI)!;
    expect(r).toEqual({ t: 2, steps: 0 });
    expect(placedRecord('keys', 'harmony', r, prior, AT)).toBe('keep');
  });
  it('lt-retest-lowers-only-from-two-steps and priors always replaced', () => {
    const prev: PlacedRec = { t: 6, src: 'test', at: '2026-11-01T00:00:00.000Z' };
    expect(placedRecord('keys', 'harmony', { t: 3, steps: 1 }, prev, AT)).toBe('keep');
    expect(placedRecord('keys', 'harmony', { t: 3, steps: 2 }, prev, AT)).toMatchObject({ t: 3, src: 'test', base: prev.at });
    expect(placedRecord('keys', 'harmony', { t: null, steps: 2 }, prev, AT)).toMatchObject({ gone: true });
    expect(placedRecord('keys', 'harmony', { t: null, steps: 1 }, prev, AT)).toBe('keep');
    // lt-first-test-replaces-migrated-seed
    const seed: PlacedRec = { t: 5, src: 'migrated', at: '2026-11-01T00:00:00.000Z' };
    expect(placedRecord('keys', 'harmony', { t: 2, steps: 1 }, seed, AT)).toMatchObject({ t: 2, src: 'test' });
    expect(placedRecord('keys', 'harmony', { t: null, steps: 1 }, seed, AT)).toMatchObject({ gone: true });
    // lt-teacher-start-prior
    expect(placedRecord('keys', 'harmony', { t: 2, steps: 1 }, { t: 4, src: 'teacher', at: AT }, AT)).toMatchObject({ t: 2, src: 'test' });
    // first test, nothing proven → no record
    expect(placedRecord('keys', 'harmony', { t: null, steps: 3 }, undefined, AT)).toBe('keep');
  });
  it('lt-placed-tier-snaps-down-only', () => {
    expect(snapDown('keys', 'comping', 1)).toBeNull();
    expect(snapDown('keys', 'comping', 2)).toBe(2);
    expect(placedRecord('keys', 'comping', { t: 0, steps: 2 }, undefined, AT)).toBe('keep');
  });
  it('lt-area-first-tier: computed per course and axis (the one content-tier table)', () => {
    const o: Record<string, Record<string, number>> = {};
    for (const c of ['keys', 'guitar', 'bass', 'drums', 'voice'] as const) o[c] = Object.fromEntries(axesOf(c).filter((a) => !a.repertoire).map((a) => [a.id, areaFirstTier(c, a.id)]));
    expect(o).toEqual({
      // (touch@0 emptied by CALIBRATION-PIANO-GRADES §5.2, then refilled by SPEC-PRACTICE-BY-SUBAREA §10 B10: control-17
      // staccato pentascales and control-19 f / p sit at L0 in the content-tier table — tests/calibCells.test.ts)
      // time@0 filled by the Pulse steps k-rhythm-16 / -17 (tap the pulse of a piece, quarters on a five-finger figure: SPEC-TIME-DEPTH §3.3 P0.1-2))
      keys: { technique: 0, touch: 0, time: 0, harmony: 0, comping: 2, solo: 0, improv: 0, byear: 0, reading: 0 },
      guitar: { technique: 0, time: 1, harmony: 0, comping: 0, chordmelody: 5, improv: 2, byear: 1, reading: 1 },
      bass: { technique: 0, time: 0, lines: 0, improv: 2, byear: 0, reading: 0 },
      drums: { technique: 0, coord: 1, grooves: 0, form: 2, byear: 1, reading: 1 },
      // SPEC-VOICE-2 §4.2: path-rating tiers, LEVEL_HOME moves (2105 → Time), the 7th axis Expression
      voice: { pitch: 0, time: 0, range: 2, expression: 0, harmony: 2, reading: 2, improv: 1 },
    });
    expect(subAreaFirstTier('keys', 'advanced')).toBe(4);
  });
  it('testPlacement: writes only tested areas; a kept line for a one-step lower result', () => {
    const prev = { harmony: { t: 6, src: 'test', at: '2026-11-01T00:00:00.000Z' } as PlacedRec, solo: { t: 2, src: 'self', at: '2026-11-01T00:00:00.000Z' } as PlacedRec };
    const out = testPlacement('keys', [run(chords, [[1, 'clean']])], MIDI, prev, AT);
    expect(out.records).toEqual({});
    expect(out.lines).toEqual([{ area: 'harmony', kind: 'kept', t: 6 }]);
    // (the miss sits on k-sharm-37, a Harmony step: k-ctone and k-harm moved to Solo in SPEC-SOLO-PIANO v0.6 �10.6, so a miss on
    // k-harm-4 would measure Solo too, and a failed measured step removes a self-declared Solo claim by design)
    const out2 = testPlacement('keys', [run(chords, [[1, 'clean'], [4, 'clean'], [8, 'not']])], MIDI, prev, AT);
    expect(out2.records.harmony).toMatchObject({ t: 6, src: 'test' });
    expect(out2.records.solo).toBeUndefined();
  });
  it('measuredFamilies and lowerRows: one confirm row per area with a lower measured family', () => {
    const runs = [run(chords, [[1, 'clean'], [3, 'not']])];
    const m = measuredFamilies('keys', runs, MIDI);
    expect([...m.keys()].sort()).toEqual(['voicings']);
    const rows = lowerRows('keys', { voicings: 9 }, { voicings: 3 }, m);
    expect(rows).toEqual([{ area: 'harmony', families: ['voicings'] }]);
    expect(lowerRows('keys', { voicings: 2 }, { voicings: 3 }, m)).toEqual([]);
  });
});

describe('§4.5 the record merge', () => {
  it('lt-placed-tier-merge: class order, time, tie-break (commutative)', () => {
    const t: PlacedRec = { t: 4, src: 'test', at: '2026-11-02' };
    const g: PlacedRec = { gone: true, src: 'test', at: '2026-11-02' };
    const n: PlacedRec = { t: 3, src: 'n1l', at: '2026-11-05' };
    const m: PlacedRec = { t: 6, src: 'migrated', at: '2026-11-09' };
    expect(mergePlaced(t, m)).toBe(t);
    expect(mergePlaced(m, n)).toBe(n);
    expect(mergePlaced(n, t)).toBe(t);
    expect(mergePlaced(t, g)).toBe(g);
    expect(mergePlaced(g, t)).toBe(g);
    const t2: PlacedRec = { t: 2, src: 'test', at: '2026-11-02' };
    expect(mergePlaced(t, t2)).toBe(t2);
    expect(mergePlaced(t2, t)).toBe(t2);
  });
  it('lt-placed-tier-merge-n1l-stale and gone-vs-stale-n1l', () => {
    const t5: PlacedRec = { t: 5, src: 'test', at: 'T0' };
    const a6: PlacedRec = { t: 6, src: 'test', at: 'T1', base: 'T0' };
    const bN: PlacedRec = { t: 4, src: 'n1l', at: 'T2', base: 'T0' };
    expect(mergePlaced(mergePlaced(t5, a6), bN)).toBe(a6);
    expect(mergePlaced(bN, mergePlaced(a6, t5))).toBe(a6);
    const nOnA: PlacedRec = { t: 5, src: 'n1l', at: 'T3', base: 'T1' };
    expect(mergePlaced(a6, nOnA)).toBe(nOnA);
    const gA: PlacedRec = { gone: true, src: 'test', at: 'T3', base: 'T0' };
    expect(mergePlaced(mergePlaced(t5, bN), gA)).toBe(gA);
    expect(mergePlaced(gA, mergePlaced(bN, t5))).toBe(gA);
  });
  it('a gone record reads as absent; the store merge keeps other areas', () => {
    const a: Record<string, AxisRow> = { 'ax:keys:store': { kind: 'store', placedTier: { harmony: { gone: true, src: 'test', at: AT }, solo: { t: 2, src: 'test', at: AT } } } };
    expect(axisReaders(a).placedTier('keys', 'harmony')).toBeNull();
    expect(axisReaders(a).placedTier('keys', 'solo')).toBe(2);
    const b = mergeAxisRows(a, { 'ax:keys:store': { kind: 'store', placedTier: { comping: { t: 3, src: 'test', at: AT } } } })!;
    expect(axisReaders(b).placedTier('keys', 'solo')).toBe(2);
    expect(axisReaders(b).placedTier('keys', 'comping')).toBe(3);
  });
});

describe('§5.2 start outcomes', () => {
  const T1 = '2026-11-01T00:00:00.000Z';
  const T2 = '2026-11-02T00:00:00.000Z';
  const T3 = '2026-11-03T00:00:00.000Z';
  const fam = 'voicings';
  const rowsOf = (...rs: Record<string, AxisRow>[]) => rs.reduce<Record<string, AxisRow> | undefined>((a, b) => mergeAxisRows(a, b), undefined);
  const inst = () => 'piano';
  it('lt-drillstart-sync-max: the three traces', () => {
    const base = startsRows({}, inst, { [fam]: 7 });
    // A accepts 7 → 4 at T1; A re-tests at T2 → 5
    const a1 = startsRows({ [fam]: { next: 4, mode: 'set', at: at36(T1) } }, inst);
    const a2 = startsRows({ [fam]: { next: 5, mode: 'max', at: at36(T2) } }, inst);
    expect(startsOf(rowsOf(base, a2, a1))[fam]).toBe(5);
    expect(startsOf(rowsOf(a1, base, a2))[fam]).toBe(5);
    // A raises 7 → 9; B re-tests without measuring f: no op
    const r9 = startsRows({ [fam]: { next: 9, mode: 'max', at: at36(T2) } }, inst);
    const noOp = startOps({ [fam]: 9 }, { [fam]: 9 }, new Map(), new Set(), T3);
    expect(noOp).toEqual({});
    expect(startsOf(rowsOf(base, r9))[fam]).toBe(9);
    // offline B measures 6 at T2 after A's set 4 at T1
    const b6 = startsRows({ [fam]: { next: 6, mode: 'max', at: at36(T2) } }, inst);
    expect(startsOf(rowsOf(base, b6, a1))[fam]).toBe(6);
    expect(startsOf(rowsOf(a1, b6, base))[fam]).toBe(6);
  });
  it('lt-retest-keeps-higher-start / confirmed lower start', () => {
    const measured = new Map([[fam, new Set(['harmony', 'comping'])]]);
    expect(startOps({ [fam]: 7 }, { [fam]: 4 }, measured, new Set(), T1)[fam]).toMatchObject({ mode: 'max', next: 4 });
    expect(startOps({ [fam]: 7 }, { [fam]: 4 }, measured, new Set(['harmony']), T1)[fam]).toMatchObject({ mode: 'max' });
    expect(startOps({ [fam]: 7 }, { [fam]: 4 }, measured, new Set(['harmony', 'comping']), T1)[fam]).toMatchObject({ mode: 'set', next: 4 });
    // "Use the test's" with a result that is not lower writes max
    expect(startOps({ [fam]: 3 }, { [fam]: 4 }, measured, new Set(['harmony', 'comping']), T1)[fam]).toMatchObject({ mode: 'max' });
    // an unmeasured family: only an inferred raise
    expect(startOps({ scales: 5 }, { scales: 3 }, new Map(), new Set(), T1)).toEqual({});
    expect(startOps({ scales: 5 }, { scales: 6 }, new Map(), new Set(), T1).scales).toMatchObject({ mode: 'max', next: 6 });
  });
  it('compaction never changes the fold; merge is order-free', () => {
    const ops: StoredOp[] = [[9, 0, '000005'], [4, 1, '000006'], [6, 0, '000007'], [5, 0, '000008'], [8, 0, '000009'], [7, 0, '00000a']];
    const raw: StartsRow = { f: { base: 3, ops } };
    const fold = (r: StartsRow) => (startsOf({ 'ax:piano:starts:4:0': { kind: 'starts', fams: r } } as Record<string, AxisRow>) as Record<string, number>).f;
    const compact: StartsRow = { f: { base: 3, ops: compactOps(ops) } };
    expect(fold(compact)).toBe(fold(raw));
    expect(compact.f!.ops.length).toBeLessThan(ops.length);
    const x: StartsRow = { f: { base: 2, ops: [[5, 0, '000001']] } };
    const y: StartsRow = { f: { base: 4, ops: [[3, 1, '000002']] } };
    expect(mergeStartsRow(x, y)).toEqual(mergeStartsRow(y, x));
  });
  it('hasStarts: an empty row means no start yet; legacy settings act as the base', () => {
    expect(hasStarts({})).toBe(false);
    expect(startsOf({}, { scales: 4 })).toEqual({ scales: 4 });
  });
});

describe('§6 rows', () => {
  it('lt-shard-hash-vector', () => {
    expect(fnv1a32('topic:basics-highlow:1')).toBe(32979579);
    expect(fnv1a32('topic:basics-highlow:1') % 8).toBe(3);
    expect(fnv1a32('tech:scales-1')).toBe(2493213092);
    expect(fnv1a32('tech:scales-1') % 8).toBe(4);
  });
  it('days rows: union, earliest day; readers union every modulus', () => {
    expect(mergeDaysRow({ a: 20261202 }, { a: 20261201, b: 20261203 })).toEqual({ a: 20261201, b: 20261203 });
    const r1 = daysRows('marks', ['tech:scales-1'], 20261201);
    const r2: Record<string, AxisRow> = { 'ax:all:marks:16:3': { kind: 'days', days: { 'tech:x': 20261105 } } };
    expect(daysOf(mergeAxisRows(r1, r2), 'marks')).toEqual({ 'tech:scales-1': 20261201, 'tech:x': 20261105 });
    expect(daysOf(mergeAxisRows(r1, daysRows('marks', ['tech:scales-1'], 20261209)), 'marks')['tech:scales-1']).toBe(20261201);
  });
  it('tickKey: unit-scoped ids are course-qualified', () => {
    expect(isUnitScoped('check:u3')).toBe(true);
    expect(isUnitScoped('topic:intervals:2~u5p1')).toBe(true);
    expect(isUnitScoped('game:u16:playback')).toBe(true);
    expect(isUnitScoped('topic:basics-highlow:1')).toBe(false);
    expect(tickKey('ear', 'check:u3')).toBe('ear/check:u3');
    expect(tickKey('keys', 'tech:scales-1')).toBe('tech:scales-1');
  });
});

describe('§5.3 the re-test offer', () => {
  const areas = [{ area: 'harmony', placed: 3, up: 5, down: null }, { area: 'comping', placed: 2, up: 3, down: null }];
  it('lt-retest-offer-gap', () => {
    expect(retestDue({}, areas, {}, '2026-12-01')).toEqual(['harmony']);
    expect(retestDue({}, [{ area: 'x', placed: 3, up: 2, down: null }], {}, '2026-12-01')).toEqual([]);
    expect(retestDue({}, [{ area: 'x', placed: 4, up: null, down: 2 }], {}, '2026-12-01')).toEqual(['x']);
  });
  it('lt-retest-offer-30-days', () => {
    expect(retestDue({}, areas, { testsAt: '2026-11-21T00:00:00.000Z' }, '2026-12-01')).toEqual([]);
    expect(retestDue({}, areas, { lastTestXpAt: '2026-11-21T00:00:00.000Z' }, '2026-12-01')).toEqual([]);
    expect(retestDue({ retestOfferAt: '2026-11-21T00:00:00.000Z' }, areas, {}, '2026-12-01')).toEqual([]);
    expect(retestDue({ retestOfferAt: '2026-10-31T00:00:00.000Z' }, areas, { testsAt: '2026-10-30T00:00:00.000Z' }, '2026-12-01')).toEqual(['harmony']);
    expect(retestDue({ offerSnoozeUntil: '2026-12-05' }, areas, {}, '2026-12-01')).toEqual([]);
    expect(retestDue(undefined, areas, {}, '2026-12-01')).toEqual(['harmony']);
  });
  it('lt-retest-card-several-areas: the largest gap first, then axis order', () => {
    const a = [{ area: 'comping', placed: 1, up: 3, down: null }, { area: 'harmony', placed: 1, up: 3, down: null }, { area: 'solo', placed: 0, up: 4, down: null }];
    expect(retestDue({}, a, {}, '2026-12-01', ['harmony', 'comping', 'solo'])).toEqual(['solo', 'harmony', 'comping']);
  });
});

describe('§12 the migration', () => {
  it('lt-migrate-placed-tier: starts > 1 of families with a rung of their own → migrated priors', () => {
    const out = migratePlacedTier('keys', { voicings: 5, scales: 1, 'k-pedal': 9 }, piano, AT);
    expect(out.harmony).toMatchObject({ src: 'migrated' });
    expect(out.technique).toBeUndefined();
    expect(Object.values(out).every((r) => r.src === 'migrated')).toBe(true);
  });
});

describe('SPEC-PLACEMENT §9 Ear', () => {
  it('pl-ear-anchor-monotone', () => {
    for (const a of EAR_AXES) {
      const ts = earTiers(a);
      expect(ts.length).toBeGreaterThan(0);
      for (let i = 1; i < ts.length; i++) expect(earTierAnchor(a, ts[i])!).toBeGreaterThanOrEqual(earTierAnchor(a, ts[i - 1])!);
    }
  });
  const set = (skill: string, rating: number, asked = 3, derived = false): EarSet => ({ skill, rating, asked, derived });
  it('pl-ear-placed-tier-from-rating and below-first-anchor', () => {
    const t3 = earTierAnchor('harmony', 6)!;
    expect(earTierOfRating('harmony', t3)).toBe(6);
    expect(earPlacedTiers([set('chords', t3), set('cadences', t3 + 50)]).harmony).toEqual({ t: 6, steps: 6 });
    expect(earTierOfRating('pitch', 100)).toBeNull();
    expect(earPlacedRecords([set('intervals', 100)], {}, AT)).toEqual({});
    const prev: PlacedRec = { t: 3, src: 'test', at: '2026-11-01' };
    expect(earPlacedRecords([set('intervals', 100, 1)], { melody: prev }, AT)).toEqual({});
    expect(earPlacedRecords([set('intervals', 100, 2)], { melody: prev }, AT).pitch).toMatchObject({ gone: true });
  });
  it('pl-ear-derived-never-raises; pl-ear-timing-from-taps-not-rhythm', () => {
    expect(earPlacedTiers([set('chords', 1600, 0, true)]).harmony).toBeUndefined();
    expect(earPlacedTiers([set('timing', 1500)]).rhythm).toBeUndefined();
    expect(earSetsOfRow([{ skill: 'modes', set: 1200, setN: 2 }])[0].derived).toBe(true);
  });
  it('pl-ear-retest-lowers-only-from-two; pl-ear-first-test-replaces-migrated', () => {
    const prev: PlacedRec = { t: 6, src: 'test', at: '2026-11-01' };
    const low = earTierAnchor('harmony', 2)!;
    expect(earPlacedRecords([set('chords', low, 1)], { harmony: prev }, AT)).toEqual({});
    expect(earPlacedRecords([set('chords', low, 2)], { harmony: prev }, AT).harmony).toMatchObject({ t: earTierOfRating('harmony', low)! });
    const seed: PlacedRec = { t: 4, src: 'migrated', at: '2026-11-01' };
    expect(earPlacedRecords([set('chords', earTierAnchor('harmony', 1)!, 1)], { harmony: seed }, AT).harmony).toMatchObject({ src: 'test' });
  });
  it('pl-ear-retest-prior-one-below', () => {
    const p = earPriors({ skills: ['intervals'], ratings: { intervals: 1300 }, placed: {} });
    expect(p.intervals).toBeLessThan(1300);
    expect(earPriors({ skills: ['intervals'], ratings: {}, placed: {} })).toEqual({});
    const fromSeed = earPriors({ skills: ['intervals'], ratings: {}, placed: { melody: { t: 4, src: 'migrated', at: AT } } });
    expect(fromSeed.intervals).toBeLessThanOrEqual(earTierAnchor('pitch', 4)!);
  });
});
