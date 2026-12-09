// SPEC-AREA-MEASURE M1 (§3.3, §4, D5): the Technique group — content tiers in every rank path, nps rungs as exercises at
// rungBpm, sub-areas ranked separately (Technique = the 2nd best), and the cold-takes promotion round.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { axesOf } from '../src/engine/axes';
import type { CourseId } from '../src/engine/courses';
import { courseAreas, instrumentExercises } from '../src/engine/progressView';
import { techSubOf, rungTiersOf, rungBpm, TECH_SUBS } from '../src/engine/techniqueAreas';
import { coldTakeTries, type ColdTake } from '../src/engine/areaRound';
import { sessionsOf } from '../src/engine/measure/sessionsAdapter';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';
import { PIANO_ITEMS } from './pmFixtures';

const H = 3600_000;
const T0 = Date.UTC(2026, 11, 1, 9);
const techOf = (c: CourseId) => axesOf(c).find((a) => a.id === 'technique')!;
function firstDrill(levelId: string) {
  const fam = familyById(levelId.replace(/-\d+$/, '') as FamilyId)!;
  return levelDrills(fam.levels.find((l) => l.id === levelId)!, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
}
const only = (fam: string) => Object.fromEntries(Object.entries(PIANO_ITEMS).filter(([, st]) => st.family === fam));
const tech = (items: Record<string, ItemState>) => courseAreas('keys', { items }).find((a) => a.area === 'technique')!;

describe('am-one-engine (§3.3, D5): the rank paths read content tiers, never the tempo-derived item tier', () => {
  it('progressView, progressSources and axisRank never use itemTier', () => {
    for (const f of ['src/engine/progressView.ts', 'src/engine/progressSources.ts', 'src/engine/axisRank.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\bitemTier\b/);
  });
  it('every Technique exercise of every instrument course has a sub-area of that course', () => {
    for (const c of ['keys', 'guitar', 'bass', 'drums'] as CourseId[]) {
      const ax = techOf(c);
      if (!ax) continue;
      const exs = instrumentExercises(c, ax);
      expect(exs.length, c).toBeGreaterThan(0);
      for (const e of exs) expect(TECH_SUBS[c], `${c}:${e.id}`).toContain(techSubOf(c, e.id));
    }
  });
});

describe('am-subarea (§3.3): sub-areas ranked separately, Technique = the 2nd best', () => {
  it('A.1 sub-areas: piano 3, guitar 4, bass 3, drums one', () => {
    expect(TECH_SUBS.keys).toEqual(['scales', 'arpeggios', 'independence']);
    expect(TECH_SUBS.guitar).toEqual(['scales', 'arpeggios', 'picking', 'fretting']);
    expect(TECH_SUBS.bass).toEqual(['scales', 'plucking', 'fretting']);
    expect(TECH_SUBS.drums).toHaveLength(1);
    expect(techSubOf('keys', 'scales-4')).toBe('scales');
    expect(techSubOf('keys', 'arpeggios-4#r6')).toBe('arpeggios');
    expect(techSubOf('keys', 'fingers-3')).toBe('independence');
    expect(techSubOf('guitar', 'g-legato-1')).toBe('fretting');
    expect(techSubOf('bass', 'b-slap-1')).toBe('plucking');
  });
  it('one strong sub-area alone does not lift Technique; a second one at the same tier does', () => {
    expect(tech(only('scales')).level).toBeNull();
    const both = tech(PIANO_ITEMS);
    expect(both.level).toBe(2);
    expect(both.bar?.sub).toBeTruthy(); // the bar names the sub-area that holds Technique back
  });
  it('without the cold round the ready tier waits: Level 0 shown, Level 2 ready', () => {
    const noCold = Object.fromEntries(Object.entries(PIANO_ITEMS).map(([k, st]) => [k, { ...st, cold: undefined }]));
    const t = tech(noCold);
    expect(t.level).toBe(0);
    expect(t.round).toMatchObject({ tier: 2, kind: 'cold-takes', retryIn: null });
  });
});

describe('the cold-takes round (§4): 3 different passed exercises, cold, ≥ 1 at exactly t, 2 keys, 2 sub-areas, ≥ 2 clean', () => {
  const at = T0 + 48 * H;
  const sessions = sessionsOf([{ at: T0 }, { at }]);
  const take = (id: string, tier: number, key: number, clean = true, dt = 0): ColdTake => ({ exerciseId: id, tier, key, at: at + dt, clean });
  const passed = new Map([['scales-4', 2], ['scales-5', 2], ['arpeggios-4', 2], ['arpeggios-5', 3]]);
  const subOf = (id: string) => (id.startsWith('scales') ? 'scales' : 'arpeggios');
  const o = { passed, keyed: true, subOf, sessions };
  it('passes with 3 qualifying takes, 2 of them clean; fails with 1 clean', () => {
    expect(coldTakeTries([take('scales-4', 2, 0), take('arpeggios-4', 2, 5, false, 1), take('scales-5', 2, 0, true, 2)], 2, T0, o)).toEqual([{ at: at + 2, pass: true }]);
    expect(coldTakeTries([take('scales-4', 2, 0, false), take('arpeggios-4', 2, 5, false, 1), take('scales-5', 2, 0, true, 2)], 2, T0, o)[0].pass).toBe(false);
  });
  it('the same exercise twice is one take; one key or one sub-area cannot complete the round', () => {
    expect(coldTakeTries([take('scales-4', 2, 0), take('scales-4', 2, 5, true, 1), take('arpeggios-4', 2, 5, true, 2)], 2, T0, o)).toEqual([]);
    expect(coldTakeTries([take('scales-4', 2, 0), take('arpeggios-4', 2, 0, true, 1), take('scales-5', 2, 0, true, 2)], 2, T0, o)).toEqual([]);
    const p3 = new Map([...passed, ['scales-6', 2]]);
    expect(coldTakeTries([take('scales-4', 2, 0), take('scales-5', 2, 5, true, 1), take('scales-6', 2, 7, true, 2)], 2, T0, { ...o, passed: p3 })).toEqual([]);
  });
  it('one take must be exactly t; takes before readiness never count; an unpassed exercise never counts', () => {
    const p = new Map([...passed, ['scales-6', 3]]);
    expect(coldTakeTries([take('arpeggios-5', 3, 0), take('scales-6', 3, 5, true, 1), take('scales-4', 2, 7, true, 2)], 2, T0, { ...o, passed: p })).toHaveLength(1);
    expect(coldTakeTries([take('arpeggios-5', 3, 0), take('scales-4', 2, 5, true, 1), take('arpeggios-4', 2, 7, true, 2)], 3, T0, o)).toEqual([]);
    expect(coldTakeTries([take('scales-4', 2, 0), take('arpeggios-4', 2, 5, true, 1), take('scales-5', 2, 7, true, 2)], 2, at + 10, o)).toEqual([]);
    expect(coldTakeTries([take('scales-4', 2, 0), take('arpeggios-9', 2, 5, true, 1), take('scales-5', 2, 7, true, 2)], 2, T0, o)).toEqual([]);
  });
});

describe('rung exercises (§3.3): an nps rung is its own exercise at rungBpm', () => {
  it('a Technique scale row with rungs gets one exercise per rung above its home tier', () => {
    const ts = rungTiersOf('keys', 'scales-8', 4);
    expect(ts.length).toBeGreaterThan(0);
    expect(ts.every((t) => t > 4)).toBe(true);
    const ex = instrumentExercises('keys', techOf('keys')).find((e) => e.id === `scales-8#r${ts[0]}`);
    expect(ex?.tier).toBe(ts[0]);
  });
  it('rungBpm rises with the tier, and the top rung is faster than the row target', () => {
    const drill = firstDrill('scales-8');
    const bs = rungTiersOf('keys', 'scales-8', 4).map((t) => rungBpm(drill, t));
    for (let i = 1; i < bs.length; i++) expect(bs[i]).toBeGreaterThanOrEqual(bs[i - 1]);
    expect(bs[bs.length - 1]).toBeGreaterThan(itemTargetBpm(drill));
  });
  it('speed on easy material (regression): Level 2 scales played 3× too fast never rank Technique above Level 2', () => {
    const fast = Object.fromEntries(Object.entries(PIANO_ITEMS).map(([k, st]) => [k, { ...st, passLog: st.passLog!.map((x) => ({ ...x, bpm: x.bpm * 3 })) }]));
    expect(tech(fast).level ?? 0).toBeLessThanOrEqual(2);
  });
});
