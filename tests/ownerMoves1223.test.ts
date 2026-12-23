// Owner 2026-12-23 (memory piano-research-decisions; docs/audit-piano/QUEUE.md): (a) the two Level 0 cadences are shared by both
// tracks; (b) "Comp and solo" (k-solo-11, -12) is Solo piano; (c) comping under an improvised line counts for Solo piano, not for
// Improvisation; (d) the arpeggiated triads on every degree (k-sharm-7, -8) are Technique, arpeggios. Ids stay, and a pass from
// before the move keeps counting where it was earned.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { areaOf, keepStoredPass, MOVED_LEVELS, primaryArea } from '../src/engine/areaMap';
import type { AxisPass } from '../src/engine/axisRank';
import { entryCounts } from '../src/engine/credit';
import { analyzeTake } from '../src/engine/drills/analyze';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { newItem } from '../src/engine/drills/ladder';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { soloCompFamily } from '../src/engine/improv/stageGen';
import { courseAreas, keyLearnerOf } from '../src/engine/progressView';
import type { AxisStore } from '../src/engine/progressSources';
import { STEP_SUB, subOf } from '../src/engine/subAreas';
import { stepInTracks, stepTrackTag } from '../src/engine/tracks';

const NOW = Date.parse('2026-12-28T09:00:00Z');
const BEFORE = ['2026-12-18T18:00:00Z', '2026-12-19T18:00:00Z', '2026-12-20T18:00:00Z'];
const AFTER = ['2026-12-25T18:00:00Z', '2026-12-26T18:00:00Z', '2026-12-27T18:00:00Z'];
const drillsOf = (id: string) => {
  const lv = familyById(id.replace(/-\d+$/, '') as FamilyId)!.levels.find((l) => l.id === id)!;
  return levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
};
const passed = (id: string, at: string[], comped = false): Record<string, ItemState> =>
  Object.fromEntries(drillsOf(id).map((d) => { const t = itemTargetBpm(d); return [d.itemId, { ...newItem(d), takes: 6, cleanBpm: t, targetBpm: t, last: at[2], passLog: at.map((x) => ({ at: x, bpm: t, ...(comped ? { comped: true as const } : {}) })) }]; }));
const storeOf = (passes: Record<string, AxisPass[]>): AxisStore =>
  ({ rankHW: () => null, shownHW: () => null, barHW: () => null, courseHW: () => null, placedTier: () => null, passes: (_c: string, a: string) => passes[a] ?? [] }) as unknown as AxisStore;
const rowsOf = (items: Record<string, ItemState>, stored?: Record<string, AxisPass[]>) => courseAreas('keys', { items, track: 'jazz', sole: true, now: NOW, ...(stored ? { axis: storeOf(stored) } : {}) });
const subsPassed = (rows: ReturnType<typeof rowsOf>, sub: string) => (keyLearnerOf(rows)?.passes ?? []).filter((p) => subOf(p.exerciseId) === sub);

describe('the four moves', () => {
  it('(a) the Level 0 cadences are everyone’s; from Level 2 they stay classical', () => {
    for (const id of ['cadences-1', 'cadences-11']) {
      expect(stepTrackTag(id), id).toBe('shared');
      for (const t of ['jazz', 'classical'] as const) expect(stepInTracks(id, [t]), `${id} ${t}`).toBe(true);
    }
    expect(stepInTracks('cadences-2', ['jazz'])).toBe(false);
  });
  it('(b) comp and solo is Solo piano, (d) the arpeggiated triads are Technique, arpeggios', () => {
    for (const id of ['k-solo-11', 'k-solo-12']) expect([primaryArea('keys', id), STEP_SUB[id]], id).toEqual(['solo', 'lhharmony']);
    for (const id of ['k-sharm-7', 'k-sharm-8']) expect([areaOf('keys', 'k-sharm', id), STEP_SUB[id]], id).toEqual(['technique', 'arpeggios']);
    expect([areaOf('keys', 'k-sharm', 'k-sharm-9'), STEP_SUB['k-sharm-9']]).toEqual(['harmony', 'build']);
  });
});

describe('a pass from before the move keeps counting where it was earned', () => {
  it('k-sharm-7: the takes and the stored record count in Building chords and in Arpeggios; a pass from after it in Arpeggios only', () => {
    const at = Date.parse(BEFORE[0]);
    const stored: AxisPass[] = [0, 7, 5].map((key) => ({ exerciseId: 'k-sharm-7', tier: 0, key, at }));
    for (const rows of [rowsOf(passed('k-sharm-7', BEFORE)), rowsOf({}, { harmony: stored })]) {
      expect(subsPassed(rows, 'build').length).toBeGreaterThanOrEqual(3);
      expect(subsPassed(rows, 'arpeggios').length).toBeGreaterThanOrEqual(3);
    }
    const after = rowsOf(passed('k-sharm-7', AFTER));
    expect(subsPassed(after, 'build')).toEqual([]);
    expect(subsPassed(after, 'arpeggios').length).toBeGreaterThanOrEqual(3);
  });
  it('the old area keeps its stored records of every moved level, and takes no new one', () => {
    for (const [id, m] of Object.entries(MOVED_LEVELS)) {
      expect(keepStoredPass('keys', m.from, id, m.until - 1), id).toBe(true);
      expect(keepStoredPass('keys', m.from, id, m.until + 1), id).toBe(false);
      expect(keepStoredPass('keys', primaryArea('keys', id)!, id, m.until + 1), id).toBe(true);
    }
  });
});

describe('(c) comping under an improvised line', () => {
  it('the take says so, its pass entry carries it, and Improvisation leaves it out', () => {
    const fam = soloCompFamily(familyById('k-istage' as FamilyId)!);
    const d = levelDrills(fam.levels[0], DEFAULT_DRILL_SETTINGS.keyOrder).find((x) => x.spec.lhComp)!;
    expect(d, 'the Solo piano row’s take names its comping step').toBeTruthy();
    expect(analyzeTake(d, d.startBpm, []).comped).toBe(true);
    const plain = drillsOf(fam.levels[0].id)[0];
    expect(analyzeTake(plain, plain.startBpm, []).comped).toBeUndefined();
    const m = { verdict: 'clean', bpm: itemTargetBpm(d), nps: 2, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 10 } as unknown as TakeMetrics;
    const go = (x: TakeMetrics) => applyDrillTake({}, newItem(d), x, itemTargetBpm(d), AFTER[0], DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state.passLog ?? [];
    expect(go(m).map((e) => !!e.comped)).toEqual([false]);
    expect(go({ ...m, comped: true }).map((e) => !!e.comped)).toEqual([true]);
    expect(entryCounts({ comped: true }, 'improv')).toBe(false);
    expect(entryCounts({ comped: true }, 'solo')).toBe(true);
  });
  it('a stage passed only while comping is no Improvisation pass; passes from before the decision stand', () => {
    const improv = (items: Record<string, ItemState>) => rowsOf(items).find((r) => r.area === 'improv')!.persist?.passes.filter((p) => p.exerciseId === 'k-istage-1').length ?? 0;
    expect(improv(passed('k-istage-1', BEFORE))).toBeGreaterThan(0);
    expect(improv(passed('k-istage-1', AFTER, true))).toBe(0);
  });
});
