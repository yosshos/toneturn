// SPEC-VOICE-2 §8 V2-RANK-1 (§4.3, §6 items 3 and 6): voice area levels from the sticky `legacy` / `warm` records —
// legacy counts, a new warm record needs 2 passing takes on 2 days, a record never disappears, an AGC take never feeds
// Expression, placed is not a pass, the course's first write is the silent seed, and the `voice:expression` snapshot key.
import { describe, expect, it } from 'vitest';
import { courseAreas, courseView } from '../src/engine/progressView';
import { axisSessionWrite } from '../src/engine/axisWrite';
import { axisReaders, axisStoreRow, mergeAxisRows, type AxisRow } from '../src/storage/axisRows';
import { voiceExercises, voiceLegacyPasses, voiceWarmAt, voiceWarmPasses, type VoiceTakeLike } from '../src/engine/voicePasses';
import { voiceAxisOf, voiceTierOf, voiceAxisPractiseRef } from '../src/engine/voiceTier';
import { VOICE2_BUILT_SINCE, VOICE_FAMILIES, vocalLevelByRef } from '../src/engine/voiceFamilies';
import { daySnapshot, voiceSnapKey } from '../src/engine/snapshot';

const utcDay = (ts: number) => new Date(ts).toISOString().slice(0, 10);
const take = (level: number, at: string, score = 1, agc?: boolean): VoiceTakeLike => ({ at, level, score, ...(agc !== undefined ? { agc } : {}) });
const refsOf = (axis: string, maxTier: number) => voiceExercises(axis).filter((e) => e.tier <= maxTier).map((e) => Number(e.id.slice(6)));
const EPOCH = Date.parse('2026-11-24T00:00:00Z');
const legacyRows = (passed: number[], takes: VoiceTakeLike[] = []): Record<string, AxisRow> => axisStoreRow('voice', { passes: voiceLegacyPasses({ passed, takes }, EPOCH) });
const area = (rows: Record<string, AxisRow> | undefined, a: string, extra: { vocalPassed?: number[]; vocalTakes?: VoiceTakeLike[] } = {}) => courseAreas('voice', { axis: axisReaders(rows), ...extra }).find((x) => x.area === a)!;

describe('V2-RANK-1: voice levels are live (§4.3)', () => {
  it('the exercises: built levels only, by voiceAxisOf, keyless, v-top and the unbuilt planned 2401–2455 left out', () => {
    for (const ax of ['pitch', 'time', 'range', 'expression', 'harmony', 'reading', 'improv']) {
      const ex = voiceExercises(ax);
      expect(ex.length, ax).toBeGreaterThan(0);
      for (const e of ex) {
        const ref = Number(e.id.slice(6));
        expect(vocalLevelByRef(ref), e.id).toBeDefined();
        expect(voiceAxisOf(ref)).toBe(ax);
        expect(e.keys).toBe(0);
        expect(e.tier).toBe(voiceTierOf(e.id));
        // a planned level (2401–2455) only once built (§7 stage 10: it has its release time)
        if (ref >= 2401 && ref <= 2455) expect(VOICE2_BUILT_SINCE[ref], e.id).toBeDefined();
      }
    }
    const top = VOICE_FAMILIES.find((f) => f.id === 'v-top');
    if (top) for (const r of top.refs) expect(voiceExercises('range').some((e) => e.id === `vocal:${r}`)).toBe(false);
    // LEVEL_HOME moves: 2105 → time, 1201 → harmony, 501 → range (agility)
    expect(voiceExercises('time').some((e) => e.id === 'vocal:2105')).toBe(true);
    expect(voiceExercises('harmony').some((e) => e.id === 'vocal:1201')).toBe(true);
    expect(voiceExercises('range').some((e) => e.id === 'vocal:501')).toBe(true);
  });

  it('legacy counts: the passed levels become records that rank the area (not only a record)', () => {
    const passed = refsOf('pitch', 3);
    expect(passed.length).toBeGreaterThan(2);
    const none = area(undefined, 'pitch');
    expect(none.level).toBeNull();
    expect(none.status).toBe('not-started');
    const rows = legacyRows(passed);
    const recs = axisReaders(rows).passes('voice', 'pitch');
    expect(recs.length).toBe(passed.length);
    for (const r of recs) expect(r.source).toBe('legacy');
    const a = area(rows, 'pitch');
    expect(a.level).not.toBeNull();
    expect(a.level!).toBeGreaterThanOrEqual(2);
    expect(a.interim).toBe(false);
  });

  it('a legacy record keeps its first take as `at`, else the epoch (deterministic)', () => {
    const [r] = refsOf('pitch', 2);
    const p = voiceLegacyPasses({ passed: [r], takes: [take(r, '2026-11-02T10:00:00Z'), take(r, '2026-11-01T10:00:00Z')] }, EPOCH);
    expect(p.pitch[0].at).toBe(Date.parse('2026-11-01T10:00:00Z'));
    expect(voiceLegacyPasses({ passed: [r] }, EPOCH).pitch[0].at).toBe(EPOCH);
  });

  it('a new warm record needs the level passed and 2 passing takes on 2 local days', () => {
    const [r] = refsOf('pitch', 2);
    const pass = vocalLevelByRef(r)!.pass;
    const sameDay = [take(r, '2026-12-04T09:00:00Z'), take(r, '2026-12-04T18:00:00Z')];
    const twoDays = [take(r, '2026-12-04T12:00:00Z'), take(r, '2026-12-06T12:00:00Z')];
    expect(voiceWarmAt(r, sameDay, utcDay)).toBeNull();
    expect(voiceWarmAt(r, twoDays, utcDay)).toBe(Date.parse('2026-12-06T12:00:00Z'));
    // below the level's pass mark: not evidence
    expect(voiceWarmAt(r, [take(r, '2026-12-04T12:00:00Z', pass - 0.01), take(r, '2026-12-06T12:00:00Z')], utcDay)).toBeNull();
    // not in vocal.passed: no record even with the evidence
    expect(voiceWarmPasses({ passed: [], takes: twoDays }, utcDay)).toEqual({});
    const w = voiceWarmPasses({ passed: [r], takes: twoDays }, utcDay);
    expect(w.pitch.map((p) => [p.exerciseId, p.source])).toEqual([[`vocal:${r}`, 'warm']]);
    // in the view: a passed level without the evidence (after the one-time legacy run) is not a pass
    expect(area(undefined, 'pitch', { vocalPassed: [r], vocalTakes: sameDay }).persist!.passes).toEqual([]);
    expect(area(undefined, 'pitch', { vocalPassed: [r], vocalTakes: sameDay }).status).toBe('started');
    expect(area(undefined, 'pitch', { vocalPassed: [r], vocalTakes: twoDays }).persist!.passes.length).toBe(1);
  });

  it('a take with AGC on never feeds Expression (other areas are not affected)', () => {
    const ex = refsOf('expression', 7)[0];
    const pi = refsOf('pitch', 7)[0];
    const days = ['2026-12-04T12:00:00Z', '2026-12-06T12:00:00Z'];
    expect(voiceWarmAt(ex, days.map((d) => take(ex, d, 1, true)), utcDay)).toBeNull();
    expect(voiceWarmAt(ex, [take(ex, days[0], 1, true), take(ex, days[1], 1, false)], utcDay)).toBeNull();
    expect(voiceWarmAt(ex, days.map((d) => take(ex, d, 1, false)), utcDay)).not.toBeNull();
    expect(voiceWarmAt(ex, days.map((d) => take(ex, d, 1)), utcDay)).not.toBeNull(); // undefined = not measured, counts
    expect(voiceWarmAt(pi, days.map((d) => take(pi, d, 1, true)), utcDay)).not.toBeNull();
  });

  it('a record never disappears: the stored records rank without vocal.passed, and a later write keeps them', () => {
    const passed = refsOf('pitch', 3);
    const rows = legacyRows(passed);
    const lv = area(rows, 'pitch').level;
    expect(area(rows, 'pitch', { vocalPassed: [], vocalTakes: [] }).level).toBe(lv);
    const w = axisSessionWrite({ course: 'voice', rows, vocalPassed: [], vocalTakes: [], deviceId: 'd', now: new Date('2026-12-05T10:00:00Z'), day: '2026-12-05' });
    const merged = mergeAxisRows(rows, w.rows);
    expect(axisReaders(merged).passes('voice', 'pitch').length).toBe(passed.length);
    expect(area(merged, 'pitch').level).toBe(lv);
  });

  it('placed is not a pass: a placed tier shows hollow, writes no record and gives no level', () => {
    const rows = axisStoreRow('voice', { placedTier: { pitch: { t: 3, src: 'test', at: '2026-12-01T10:00:00Z' } } });
    const a = area(rows, 'pitch');
    expect(a.level).toBeNull();
    expect(a.placed).toBe(3);
    expect(a.persist!.passes).toEqual([]);
  });

  it("the course's first write is the silent seed (placedTier and legacy records already in), then it is live", () => {
    const placed = axisStoreRow('voice', { placedTier: { range: { t: 2, src: 'test', at: '2026-12-01T10:00:00Z' } } });
    const rows = mergeAxisRows(placed, legacyRows([...refsOf('pitch', 3), ...refsOf('time', 3)]));
    const first = axisSessionWrite({ course: 'voice', rows, deviceId: 'd', now: new Date('2026-12-05T10:00:00Z'), day: '2026-12-05' });
    expect(Object.keys(first.rows).length).toBeGreaterThan(0);
    expect(first.seeded).toBe(true);
    expect(first.ups).toEqual([]);
    expect(first.xp).toEqual([]);
    // a later rise is a real moment
    const after = mergeAxisRows(rows, first.rows);
    const more = legacyRows(refsOf('reading', 4));
    const next = axisSessionWrite({ course: 'voice', rows: mergeAxisRows(after, more), deviceId: 'd', now: new Date('2026-12-06T10:00:00Z'), day: '2026-12-06' });
    expect(next.seeded).toBe(false);
    expect(next.ups.some((u) => u.area === 'reading')).toBe(true);
  });

  it('the course level is the majority of the counted areas (improvisation out while gated)', () => {
    const v = courseView('voice', { axis: axisReaders(undefined), improvGated: true });
    expect(v.interim).toBe(false);
    expect(v.areas.filter((a) => a.counted).map((a) => a.area).sort()).toEqual(['expression', 'harmony', 'pitch', 'range', 'reading', 'time']);
    const open = courseView('voice', { axis: axisReaders(undefined), improvGated: false });
    expect(open.areas.filter((a) => a.counted).length).toBe(7);
  });
});

describe('SkillMap Practise (§4.3.1 :168)', () => {
  it('opens the lowest open level of the axis that is not done yet', () => {
    const none = new Set<number>();
    const first = voiceAxisPractiseRef('expression', () => none, none);
    expect(first).not.toBeNull();
    expect(voiceAxisOf(first!)).toBe('expression');
    const done = new Set([first!]);
    const second = voiceAxisPractiseRef('expression', () => done, none);
    expect(second).not.toBe(first);
  });
});

describe('§6 item 6: the voice:expression snapshot key', () => {
  it('voice levels go in as voice:<area>, next to the Ear levels', () => {
    const s = daySnapshot('2026-12-05', {}, {}, { ear: { steps: [], level: { pitch: 0.4 } }, voice: { level: { expression: 2, range: 1 } } });
    expect(s.level).toEqual({ pitch: 0.4, 'voice:expression': 2, 'voice:range': 1 });
    expect(voiceSnapKey('expression')).toBe('voice:expression');
    expect(daySnapshot('2026-12-05', {}, {}, {}).level).toBeUndefined();
  });
});
