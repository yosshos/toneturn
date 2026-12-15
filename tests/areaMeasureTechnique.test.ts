// SPEC-AREA-MEASURE M1 (§3.3, §4, D5): the Technique group — content tiers in every rank path, nps rungs as exercises at
// rungBpm, the sub-areas (Technique is ranked like every area since owner 2026-12-15; D1 gates its sub-areas), and the cold-takes
// promotion round.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { axesOf } from '../src/engine/axes';
import type { CourseId } from '../src/engine/courses';
import { courseAreas, instrumentExercises, nextLevelLine, readingArea, untieredAudit } from '../src/engine/progressView';
import { COURSES } from '../src/engine/courses';
import { techSubOf, rungTiersOf, rungBpm, TECH_SUBS } from '../src/engine/techniqueAreas';
import { contentTier } from '../src/engine/contentTier';
import { validComposition } from '../src/engine/areaRound';
import type { AxisStore } from '../src/engine/progressSources';
import { recordTries, roundPasses, type RoundRecord, type RoundTake } from '../src/engine/promotion';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState, type Verdict } from '../src/engine/drills/types';
import { PIANO_AXIS, PIANO_ITEMS } from './pmFixtures';

const H = 3600_000;
const T0 = Date.UTC(2026, 11, 1, 9);
const techOf = (c: CourseId) => axesOf(c).find((a) => a.id === 'technique')!;
function firstDrill(levelId: string) {
  const fam = familyById(levelId.replace(/-\d+$/, '') as FamilyId)!;
  return levelDrills(fam.levels.find((l) => l.id === levelId)!, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
}
const only = (fam: string) => Object.fromEntries(Object.entries(PIANO_ITEMS).filter(([, st]) => st.family === fam));
const tech = (items: Record<string, ItemState>, axis: AxisStore | null = PIANO_AXIS) => courseAreas('keys', { items, axis }).find((a) => a.area === 'technique')!;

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

describe('am-subarea (§3.3, owner 2026-12-15): Technique ranks like every area; every gating sub-area is required (D1)', () => {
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
  it('Scales and Arpeggios alone do not lift Technique: the Independence sub-areas (fingers, hands) block (D1, no 2nd-best rule)', () => {
    expect(tech(only('scales')).level).toBeNull();
    const noIndep = Object.fromEntries(Object.entries(PIANO_ITEMS).filter(([, st]) => !['fingers', 'k-indep', 'k-keyx'].includes(String(st.family))));
    const blocked = tech(noIndep);
    expect(blocked.level ?? 0).toBeLessThan(2);
    expect(blocked.round).toBeUndefined();
    const all = tech(PIANO_ITEMS);
    expect(all.level).toBe(2);
    expect(all.bar).not.toHaveProperty('sub'); // no sub-area rank any more: Technique is ranked like every area
  });
  it('without the announced round record the ready tier waits: Level 0 shown, Level 2 ready (the tier it is ready for)', () => {
    // SKILLS-FIX §1.6 (B1, Q2): the items' cold takes alone (the old log-read round) are no try any more
    const t = tech(PIANO_ITEMS, null);
    expect(t.level).toBe(0);
    expect(t.round).toMatchObject({ tier: 2, kind: 'cold-takes', retryIn: null }); // owner 2026-12-09: the ready tier
  });
});

describe('the cold-takes round (§4; SKILLS-FIX §1.6): a record of 3 different passed exercises, ≥ 1 at exactly t, 2 keys, ≥ 2 clean, none not', () => {
  const at = T0 + 48 * H;
  const take = (id: string, tier: number, key: number, verdict: Verdict = 'clean', dt = 0) => ({ exerciseId: id, tier, key, at: at + dt, verdict });
  const rec = (t: number, takes: ReturnType<typeof take>[]): RoundRecord => ({ id: `r${t}`, course: 'keys', area: 'technique', t, kind: 'cold-takes', deviceId: 'd', startedAt: at, status: 'passed', retry: false, shown: false, takes });
  const passed = new Map([['scales-4', 2], ['scales-5', 2], ['arpeggios-4', 2], ['arpeggios-5', 3]]);
  const o = { passed, keyed: true };
  const v = (r: RoundRecord, xs: readonly RoundTake[]) => validComposition(xs, r.t, o);
  it('passes with 3 counted takes, 2 of them clean and none not; fails with 1 clean or with a not', () => {
    expect(recordTries([rec(2, [take('scales-4', 2, 0), take('arpeggios-4', 2, 5, 'almost', 1), take('scales-5', 2, 0, 'clean', 2)])], 2, T0, v)).toEqual([{ at: at + 2, pass: true, t: 2 }]);
    expect(roundPasses('cold-takes', [take('scales-4', 2, 0, 'almost'), take('arpeggios-4', 2, 5, 'almost', 1), take('scales-5', 2, 0, 'clean', 2)])).toBe(false);
    expect(roundPasses('cold-takes', [take('scales-4', 2, 0), take('arpeggios-4', 2, 5, 'not', 1), take('scales-5', 2, 0, 'clean', 2)])).toBe(false);
  });
  it('the same exercise twice or one key is no valid composition (the record is skipped)', () => {
    expect(recordTries([rec(2, [take('scales-4', 2, 0), take('scales-4', 2, 5, 'clean', 1), take('arpeggios-4', 2, 5, 'clean', 2)])], 2, T0, v)).toEqual([]);
    expect(recordTries([rec(2, [take('scales-4', 2, 0), take('arpeggios-4', 2, 0, 'clean', 1), take('scales-5', 2, 0, 'clean', 2)])], 2, T0, v)).toEqual([]);
    const p3 = new Map([...passed, ['scales-6', 2]]);
    // (owner 2026-12-15: no two-sub-areas rule; three scales in three keys are a valid round)
    expect(validComposition([take('scales-4', 2, 0), take('scales-5', 2, 5, 'clean', 1), take('scales-6', 2, 7, 'clean', 2)], 2, { ...o, passed: p3 })).toBe(true);
  });
  it('one take must be exactly the round tier; takes before `after` never count; an unpassed exercise never counts', () => {
    const p = new Map([...passed, ['scales-6', 3]]);
    expect(validComposition([take('arpeggios-5', 3, 0), take('scales-6', 3, 5, 'clean', 1), take('scales-4', 2, 7, 'clean', 2)], 2, { ...o, passed: p })).toBe(true);
    expect(validComposition([take('arpeggios-5', 3, 0), take('scales-4', 2, 5, 'clean', 1), take('arpeggios-4', 2, 7, 'clean', 2)], 3, o)).toBe(false);
    expect(recordTries([rec(2, [take('scales-4', 2, 0), take('arpeggios-4', 2, 5, 'clean', 1), take('scales-5', 2, 7, 'clean', 2)])], 2, at + 10, v)).toEqual([]);
    expect(validComposition([take('scales-4', 2, 0), take('arpeggios-9', 2, 5, 'clean', 1), take('scales-5', 2, 7, 'clean', 2)], 2, o)).toBe(false);
  });
  it('a key outside the sub-area key set for t is no valid composition (keyOk, SPEC-PRACTICE-BY-SUBAREA §4.3)', () => {
    const xs = [take('scales-4', 2, 0), take('arpeggios-4', 2, 5, 'clean', 1), take('scales-5', 2, 7, 'clean', 2)];
    expect(validComposition(xs, 2, { ...o, keyOk: () => true })).toBe(true);
    expect(validComposition(xs, 2, { ...o, keyOk: (_id, _t, k) => k !== 7 })).toBe(false);
  });
});

describe('am-tiered (v1.3 RT11): no counted exercise is untiered; an untiered one never ranks', () => {
  it('the untiered audit is empty for every instrument course', () => {
    for (const c of ['keys', 'guitar', 'bass', 'drums'] as CourseId[]) expect(untieredAudit(c), c).toEqual([]);
  });
});

describe('rung exercises (§3.3): an nps rung is its own exercise at rungBpm', () => {
  it('a Technique scale row with rungs gets one exercise per rung above its home tier', () => {
    // (scales-8's home tier is Level 7 since CALIBRATION-PIANO-GRADES §5.2, 2026-12-12 — was 4: read it, do not pin it)
    const home = contentTier('scales-8') ?? 0;
    const ts = rungTiersOf('keys', 'scales-8', home);
    expect(ts.length).toBeGreaterThan(0);
    expect(ts.every((t) => t > home)).toBe(true);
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

describe('am-next-line (§2.3, §2.4; owner 2026-12-09): a row names the tier it is ready for, else level + 1 with the count', () => {
  const ok = (r: { level: number | null; top: number; bar: { next: number; missing: string[] } | null; round?: { tier: number } | null }, tag: string) => {
    if (r.level === null || r.level >= r.top) return;
    if (r.round) {
      // a waiting round: its ready tier, above the level, and the bar names that same round
      expect(r.round.tier, tag).toBeGreaterThan(r.level);
      expect(r.bar, tag).toMatchObject({ next: r.round.tier, missing: ['round'] });
    } else if (r.bar) expect(r.bar.next, tag).toBe(r.level + 1); // nothing ready: the count toward level + 1
  };
  it('Level 0 with Level 3 ready reads "Level 3 ready", not "Level 1 ready"', () => {
    const r = nextLevelLine({ course: 'keys', area: 'repertoire', level: 0, top: 8, bar: { next: 3, have: 0, need: 1, into: 0.9, missing: ['round'] }, round: { tier: 3, kind: 'performance', retryIn: null } } as never) as { round: { tier: number } };
    expect(r.round.tier).toBe(3);
  });
  it('promoted to Level 3 with a full bar toward 5: the row reads "Level 4 ready", no "2 of 2 to Level 5"', () => {
    const r = nextLevelLine({ course: 'keys', area: 'reading', level: 3, top: 8, bar: { next: 5, have: 2, need: 2, into: 0.9, missing: ['key'] }, round: undefined } as never) as { round: { tier: number; kind: string }; bar: { next: number; missing: string[] } };
    expect(r.round).toMatchObject({ tier: 4, kind: 'fresh-items' });
    expect(r.bar).toMatchObject({ next: 4, missing: ['round'] });
    const w = nextLevelLine({ course: 'keys', area: 'technique', level: 3, top: 8, bar: { next: 7, have: 2, need: 3, into: 0.5, missing: ['exercise'] }, round: { tier: 6, kind: 'cold-takes', retryIn: 2 } } as never) as { round: { tier: number; retryIn: number | null }; bar: { next: number } };
    expect(w.round).toEqual({ tier: 6, kind: 'cold-takes', retryIn: 2 });
    expect(w.bar.next).toBe(6);
  });
  it('a stored high-water ahead of the evidence drops the bar (no count toward a level already shown)', () => {
    const r = nextLevelLine({ course: 'keys', area: 'time', level: 3, top: 8, bar: { next: 2, have: 1, need: 3, into: 0.3, missing: ['exercise'] } } as never) as { bar: unknown };
    expect(r.bar).toBeNull();
  });
  it('sweep: every area of every course, on the piano fixture and a stored Level 3 high-water', () => {
    const stub = { passes: () => [], rankHW: () => 3, shownHW: () => 3, barHW: () => null, placedTier: () => null, courseHW: () => null } as never;
    for (const c of COURSES.map((x) => x.id) as CourseId[]) {
      for (const src of [{ items: PIANO_ITEMS }, { items: PIANO_ITEMS, axis: stub }, { items: {}, axis: stub }]) for (const r of courseAreas(c, src)) ok(r, `${c}:${r.area}`);
      const rd = readingArea(c, { items: PIANO_ITEMS, axis: stub });
      if (rd) ok(rd, `${c}:reading`);
    }
  });
});
