// Owner 2026-12-20 (area-level-min-rule §4, AUDIT-AREA-LEVEL-FRONTIER A1 to A4): a sub-area's gate is its OWN level —
// its practice level or the level the test placed it at — never its area's or the course's. A sub-area above its area
// uses its own level (gate, window, offer ceiling); a placed-only sub-area gets its placed level, not a capped 4.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { gateOf, GATE_STRETCH, subCeilingOf, subGatesFrom, subWindow, unitLevels } from '../src/engine/practice/subGate';
import { placedRecord, startsTierOf, testPlacement } from '../src/engine/testPlacement';
import { mergePlaced, type PlacedRec } from '../src/engine/placedRec';
import { axisReaders, mergeAxisRows, axisStoreRow } from '../src/storage/axisRows';
import { priorTier, selfTier } from '../src/ui/todayTech';
import { studioLevelOf } from '../src/engine/improvEvidence';
import { studioSubLevel } from '../src/ui/courseProgress';
import { STEP_SUB } from '../src/engine/subAreas';
import { contentTier } from '../src/engine/contentTier';
import type { UnitsRun } from '../src/engine/levelTest/write';
import type { Settings } from '../src/storage/progress';
import { readFileSync } from 'node:fs';

const AT = '2026-12-20T10:00:00.000Z';

describe('the gate of a sub-area: its own level', () => {
  it('area 3, sub-area 5: the gate is 5 and its window opens level 6', () => {
    const g = subGatesFrom({ subLevel: (s) => (s === 'connect' ? 5 : null), areaLevel: () => 3 });
    expect(g.connect).toBe(5);
    expect(g.build).toBe(2); // no level of its own: one under its area (unchanged)
    const w = subWindow('connect', g.connect!);
    expect(w).not.toBeNull();
    expect(w!.hi).toBe(g.connect! + GATE_STRETCH);
  });
  it('a placed-only sub-area gets its placed level (not the self-report cap of 4); a placed level never lowers a practice level', () => {
    const g = subGatesFrom({ subLevel: () => null, areaLevel: () => null, placedSub: (s) => (s === 'scales' ? 6 : s === 'pulse' ? 5 : null), placed: 1 });
    expect(g.scales).toBe(6);
    expect(g.pulse).toBe(5);
    expect(g.dynamics).toBe(1); // untouched by the test: the self-report floor
    expect(g.levels).toMatchObject({ scales: 6, pulse: 5 });
    const own = subGatesFrom({ subLevel: (s) => (s === 'scales' ? 3 : null), areaLevel: () => null, placedSub: (s) => (s === 'scales' ? 6 : null) });
    expect(own.scales).toBe(6);
    const practised = subGatesFrom({ subLevel: (s) => (s === 'scales' ? 7 : null), areaLevel: () => null, placedSub: (s) => (s === 'scales' ? 6 : null) });
    expect(practised.scales).toBe(7);
  });
  it('the offer ceiling is the sub-area window\'s top, per sub-area, never the course tier', () => {
    const g = subGatesFrom({ subLevel: (s) => (s === 'scales' ? 6 : s === 'arpeggios' ? 2 : null), areaLevel: () => 3 });
    const scale = Object.entries(STEP_SUB).find(([id, sub]) => sub === 'scales' && contentTier(id) === 7)?.[0];
    const arp = Object.entries(STEP_SUB).find(([id, sub]) => sub === 'arpeggios' && contentTier(id) === 4)?.[0];
    expect(scale && arp).toBeTruthy();
    // a strong sub-area is offered its frontier (tier 7) whatever the course tier (3) …
    expect(subCeilingOf({ kind: 'rung', levelId: scale }, g, 3)!).toBeGreaterThanOrEqual(7);
    // … a weak one never two levels above its own
    expect(subCeilingOf({ kind: 'rung', levelId: arp }, g, 8)!).toBeLessThan(4);
    expect(subCeilingOf({ kind: 'rung', levelId: 'no-such-step' }, g, 3)).toBeUndefined();
    expect(subCeilingOf({ kind: 'lick' }, g, 3)).toBe(gateOf(g, 'vocabulary', 3));
  });
  it('§4.1 level term: each sub-area\'s level and its area\'s next level; an area with no level gives none', () => {
    const g = subGatesFrom({ subLevel: (s) => (s === 'connect' ? 5 : null), areaLevel: () => 3 });
    const u = unitLevels(g, 3, (a) => (a === 'harmony' ? 3 : null));
    expect(u.connect).toEqual({ level: 5, next: 4 });
    expect(u.build).toEqual({ level: 2, next: 4 });
    expect(u.scales).toBeUndefined();
  });
});

describe('the placement keeps each sub-area\'s level', () => {
  const run = (units: UnitsRun['units']): UnitsRun => ({ kind: 'units', areas: [{ area: 'harmony', t: 2, steps: 4 }], units, clean: [] });
  const unit = (sub: string, level: number | null, how: UnitsRun['units'][number]['how']): UnitsRun['units'][number] => ({ key: `k-${sub}`, sub, area: 'harmony', level, how, probed: [], families: [] });
  it('placedTier[area].subs holds the units placed by evidence; a unit just starting or not reached adds none', () => {
    const r = run([unit('build', 2, 'own'), unit('connect', 5, 'seed'), unit('x', null, 'just')]);
    const { records } = testPlacement('keys', [r], { byMic: false }, {}, AT);
    expect(records.harmony).toMatchObject({ t: 2, src: 'test', subs: { build: 2, connect: 5 } });
    expect((records.harmony as { subs: Record<string, number> }).subs.x).toBeUndefined();
  });
  it('a re-test that did not place a sub-area keeps its earlier level; one it placed again takes the new level', () => {
    const first = testPlacement('keys', [run([unit('build', 2, 'own'), unit('connect', 5, 'own')])], { byMic: false }, {}, AT).records;
    const again = testPlacement('keys', [run([unit('build', 3, 'own')])], { byMic: false }, first, '2026-12-21T10:00:00.000Z').records;
    expect((again.harmony as { subs: Record<string, number> }).subs).toEqual({ build: 3, connect: 5 });
  });
  it('the record reaches the reader; a gone record or an old one has none', () => {
    const rec = placedRecord('keys', 'harmony', { t: 2, steps: 3 }, undefined, AT, undefined, { connect: 5 }) as PlacedRec;
    const rows = mergeAxisRows({}, axisStoreRow('keys', { placedTier: { harmony: rec } } as never))!;
    expect(axisReaders(rows).placedSubs?.('keys', 'harmony')).toEqual({ connect: 5 });
    expect(axisReaders(rows).placedSubs?.('keys', 'technique')).toBeNull();
    expect(mergePlaced(rec, { gone: true, src: 'test', at: '2026-12-22T00:00:00Z' })).toMatchObject({ gone: true });
  });
});

describe('the placement is not capped at 4 (priorTier)', () => {
  const s = { courseStart: { keys: { report: 'bit' } } } as unknown as Settings;
  it('the starts prove their own tier; the self-report is its own number', () => {
    expect(selfTier(s, { instrument: 'piano' })).toBe(2);
    expect(selfTier({ courseStart: { keys: { report: 'well' } } } as unknown as Settings, { instrument: 'piano' })).toBe(4);
    expect(startsTierOf({ scales: 9 })).toBeGreaterThan(4);
    expect(priorTier(s, { instrument: 'piano' }, { scales: 9 })).toBe(startsTierOf({ scales: 9 }));
    expect(priorTier(s, { instrument: 'piano' }, {})).toBe(2);
    expect(priorTier({ courseStart: {} } as unknown as Settings, { instrument: 'piano' }, { scales: 2 })).toBeGreaterThanOrEqual(2);
  });
});

describe('the other readers read the sub-area, not the area', () => {
  it('the studio works from Lines; the area level only where Lines has none', () => {
    expect(studioSubLevel({ level: 2, subs: { lines: 5, vocabulary: 2 } })).toBe(5);
    expect(studioSubLevel({ level: 2, subs: { lines: null } })).toBe(2);
    expect(studioSubLevel(undefined)).toBeNull();
    expect(studioLevelOf(5)).toBeGreaterThanOrEqual(studioLevelOf(2));
  });
  it('a tune take\'s level cap is the Role\'s own sub-area level (its key table\'s), the doses read the host sub-areas, the Path tick the step\'s sub-area (source guards)', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/\?\.subs as Record<string, number \| null> \| undefined\)\?\.\[def\.keySub\] \?\? row\?\.level/);
    expect(app).toMatch(/improvLevelToday\(IMPROV_LEVELS, studioSubLevel\(improvAreaOf/);
    const plan = readFileSync('src/ui/dailyPlan.ts', 'utf8');
    expect(plan).toMatch(/const doseLevel = \(area: 'time' \| 'touch'\)/);
    expect(plan).not.toMatch(/\(areaTier\.(time|touch) \?\? -1\) >= 3/);
    expect(readFileSync('src/engine/pathLadder.ts', 'utf8')).toMatch(/f\.subLevel !== null && f\.subLevel >= f\.tier/);
    // the one gate: Drills.tsx reads keySubGates, no second fallback of its own
    expect(readFileSync('src/ui/Drills.tsx', 'utf8')).not.toMatch(/gates\?\.\[sub\] \?\? Math\.max\(0, \(areaLevel/);
  });
});
