// SPEC-MULTI-TRACK v0.2 (owner 2026-12-15), MT1: the per-track stored high-water, LevelUp.track, no higher-of rule,
// the §4.2 migration, and the one engine call every surface reads (trackLevels: per person, per item, per area).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { axisSessionWrite, migrationOwner, sourcesFromRows } from '../src/engine/axisWrite';
import { axisReaders, cleanAxisRow, mergeAxisRow, mergeAxisRows, axisStoreRowId, type AxisRow, type AxisStoreRow } from '../src/storage/axisRows';
import { levelUpId, levelUpsFor } from '../src/engine/progressModel';
import { courseView } from '../src/engine/progressView';
import { areaByTrack, capByShared, itemLevel, sharedAreas, trackLevels } from '../src/engine/trackLevels';
import { axisForTrack } from '../src/engine/trackStore';
import { levelIdx, passItems } from './pmFixtures';
import type { ItemState } from '../src/engine/drills/types';

const at = (d: number) => new Date(Date.UTC(2026, 11, d, 20));
const day = (d: number) => `2026-12-${String(d).padStart(2, '0')}`;
/** Functional cadences (Classical Harmony) plus scales (Technique, S). */
const ITEMS: Record<string, ItemState> = {
  ...passItems('cadences', 0, 999),
  ...passItems('cadences', 1, 999),
  ...passItems('cadences', 2, 999),
  ...passItems('k-sharm', levelIdx('k-sharm', 'k-sharm-7'), 999),
  ...passItems('scales', 0, 12),
};
const write = (rows: Record<string, AxisRow> | undefined, d: number, tracks: readonly ('jazz' | 'classical')[], items = ITEMS) => {
  const r = axisSessionWrite({ course: 'keys', rows, items, deviceId: 'dev', now: at(d), day: day(d), tracks });
  return { rows: mergeAxisRows(rows, r.rows)!, r };
};
const storeOf = (rows: Record<string, AxisRow>): AxisStoreRow => rows[axisStoreRowId('keys')] as AxisStoreRow;

describe('MT1: a stored high-water per track', () => {
  it('each chosen track gets its own section; the course-wide fields keep the higher track for old versions', () => {
    let { rows } = write(undefined, 10, ['jazz', 'classical']);
    ({ rows } = write(rows, 11, ['jazz', 'classical']));
    const s = storeOf(rows);
    expect(Object.keys(s.tracks ?? {}).sort()).toEqual(['classical', 'jazz']);
    const cl = s.tracks!.classical.shownHW?.harmony ?? -1;
    const jz = s.tracks!.jazz.shownHW?.harmony ?? -1;
    expect(cl).toBeGreaterThanOrEqual(jz);
    expect(s.shownHW?.harmony ?? -1).toBe(Math.max(cl, jz));
    expect(s.courseHW!.l ?? -1).toBe(Math.max(s.tracks!.classical.courseHW?.l ?? -1, s.tracks!.jazz.courseHW?.l ?? -1));
  });

  it("a track's shown level never drops, the second track's included", () => {
    let { rows } = write(undefined, 10, ['jazz', 'classical']);
    ({ rows } = write(rows, 11, ['jazz', 'classical']));
    // a stored high-water above the records (an older, higher level) is what both tracks show
    const s = storeOf(rows);
    const high: Record<string, AxisRow> = { ...rows, [axisStoreRowId('keys')]: { ...s, tracks: { jazz: { ...s.tracks!.jazz, courseHW: { l: 6, nLast: 9 } }, classical: { ...s.tracks!.classical, courseHW: { l: 5, nLast: 9 } } } } };
    const src = sourcesFromRows({ rows: high, items: {}, deviceId: 'dev', now: at(12) });
    const v = trackLevels('keys', src, ['jazz', 'classical']);
    expect(v.tracks.map((x) => x.level)).toEqual([6, 5]);
    // and the next write keeps them (merge max)
    const next = mergeAxisRows(high, axisSessionWrite({ course: 'keys', rows: high, items: {}, deviceId: 'dev', now: at(12), day: day(12), tracks: ['jazz', 'classical'] }).rows)!;
    expect(storeOf(next).tracks!.jazz.courseHW!.l).toBe(6);
    expect(storeOf(next).tracks!.classical.courseHW!.l).toBe(5);
  });

  it('a one-track learner: the one section equals the course-wide fields, and the view is the one course view', () => {
    let { rows } = write(undefined, 10, ['jazz']);
    ({ rows } = write(rows, 11, ['jazz']));
    const s = storeOf(rows);
    expect(Object.keys(s.tracks ?? {})).toEqual(['jazz']);
    expect(s.tracks!.jazz.shownHW).toEqual(s.shownHW);
    expect(s.tracks!.jazz.courseHW).toEqual(s.courseHW);
    const src = sourcesFromRows({ rows, items: ITEMS, deviceId: 'dev', now: at(11) });
    const one = trackLevels('keys', src, ['jazz']).tracks[0];
    const cv = courseView('keys', { ...src, track: 'jazz' });
    expect(one.areas.map((a) => a.level)).toEqual(cv.areas.map((a) => a.level));
  });

  it('a course without tracks writes no section', () => {
    const r = axisSessionWrite({ course: 'guitar', rows: undefined, items: {}, deviceId: 'dev', now: at(10), day: day(10), tracks: ['jazz'] });
    const s = r.rows[axisStoreRowId('guitar')] as AxisStoreRow | undefined;
    expect(s?.tracks).toBeUndefined();
  });
});

describe('MT1: the store row carries the sections (sync)', () => {
  it('merge is max per track and per area; a pulled row keeps its sections', () => {
    const a: AxisRow = { kind: 'store', tracks: { jazz: { shownHW: { harmony: 2 }, courseHW: { l: 2, nLast: 8 } } } };
    const b: AxisRow = { kind: 'store', tracks: { jazz: { shownHW: { harmony: 3, time: 1 } }, classical: { courseHW: { l: 4, nLast: 8 } } } };
    const m = mergeAxisRow(a, b) as AxisStoreRow;
    expect(m.tracks!.jazz).toEqual({ shownHW: { harmony: 3, time: 1 }, courseHW: { l: 2, nLast: 8 } });
    expect(m.tracks!.classical.courseHW!.l).toBe(4);
    expect(mergeAxisRow(b, a)).toEqual(m);
    expect(cleanAxisRow(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
  it('the reader: undefined before any section (legacy), null for a track without one, else the section', () => {
    const legacy = axisReaders({ [axisStoreRowId('keys')]: { kind: 'store', courseHW: { l: 3, nLast: 8 } } });
    expect(legacy.trackHW!('keys', 'jazz')).toBeUndefined();
    expect(axisForTrack(legacy, 'keys', 'jazz')!.courseHW('keys')!.l).toBe(3);
    const two = axisReaders({ [axisStoreRowId('keys')]: { kind: 'store', courseHW: { l: 3, nLast: 8 }, tracks: { jazz: { courseHW: { l: 3, nLast: 8 } } } } });
    expect(two.trackHW!('keys', 'classical')).toBeNull();
    expect(axisForTrack(two, 'keys', 'classical')!.courseHW('keys')).toBeNull();
    expect(axisForTrack(two, 'keys', 'jazz')!.courseHW('keys')!.l).toBe(3);
  });
});

describe('MT1: the migration (§4.2)', () => {
  it('the course-wide high-water goes to the track whose own majority produced it; the other seeds from records, silently', () => {
    // a store written before MT1 (no sections): course Level 1, Harmony at 2
    const legacy: Record<string, AxisRow> = { [axisStoreRowId('keys')]: { kind: 'store', shownHW: { harmony: 2 }, courseHW: { l: 1, nLast: 8 } } };
    const src = sourcesFromRows({ rows: legacy, items: ITEMS, deviceId: 'dev', now: at(12) });
    const owner = migrationOwner('keys', src, ['jazz', 'classical']);
    const own = (t: 'jazz' | 'classical') => courseView('keys', { items: ITEMS, now: at(12).getTime(), track: t });
    const lj = own('jazz').level.computed ?? -1;
    const lc = own('classical').level.computed ?? -1;
    expect(owner).toBe(lc > lj ? 'classical' : 'jazz'); // the arg-max; a tie keeps the learner's order
    const other = owner === 'jazz' ? 'classical' : 'jazz';
    const { rows, r } = write(legacy, 12, ['jazz', 'classical']);
    const s = storeOf(rows);
    expect(s.tracks![owner].courseHW!.l ?? -1).toBeGreaterThanOrEqual(1);
    expect(s.tracks![owner].shownHW!.harmony).toBeGreaterThanOrEqual(2);
    // the other track never takes the owner's V high-water: its Harmony is its own records' level
    expect(s.tracks![other].shownHW?.harmony ?? null).toBe(own(other).areas.find((a) => a.area === 'harmony')!.level);
    // no level-up from the other track's seed
    expect(r.ups.filter((u) => u.track === other)).toEqual([]);
  });
});

describe('MT1: LevelUp.track', () => {
  it("a track's area and course rises carry the track; an S area's rise is one record without one", () => {
    const shared = sharedAreas();
    expect(shared).toContain('technique');
    const ups = levelUpsFor({ course: 'keys', before: { technique: 1, harmony: 1 }, after: { technique: 2, harmony: 2 }, courseBefore: 1, courseAfter: 2, at: at(10).toISOString(), day: day(10), track: 'jazz', sharedAreas: shared });
    const by = Object.fromEntries(ups.map((u) => [u.area, u]));
    expect(by.technique.track).toBeUndefined();
    expect(by.technique.id).toBe(levelUpId('keys', 'technique', 2));
    expect(by.harmony.track).toBe('jazz');
    expect(by.harmony.id).toBe('keys:jazz:harmony:2');
    expect(by['*'].id).toBe('keys:jazz:*:2');
  });
  it('a course without tracks: ids unchanged', () => {
    const ups = levelUpsFor({ course: 'guitar', before: { time: 0 }, after: { time: 1 }, courseBefore: null, courseAfter: 1, at: at(10).toISOString(), day: day(10) });
    expect(ups.map((u) => u.id).sort()).toEqual(['guitar:*:1', 'guitar:time:1']);
    expect(ups.every((u) => u.track === undefined)).toBe(true);
  });
  it('a course view lists its own track level-ups and the shared ones, never the other track', () => {
    const rows: Record<string, AxisRow> = { 'ax:keys:log:level': { kind: 'levels', ups: [
      { id: 'keys:technique:2', course: 'keys', area: 'technique', from: 1, to: 2, at: '2026-12-10T10:00:00Z', day: '2026-12-10' },
      { id: 'keys:jazz:*:2', course: 'keys', area: '*', from: 1, to: 2, at: '2026-12-10T10:00:00Z', day: '2026-12-10', track: 'jazz' },
      { id: 'keys:classical:*:3', course: 'keys', area: '*', from: 2, to: 3, at: '2026-12-10T10:00:00Z', day: '2026-12-10', track: 'classical' },
    ] } };
    const src = sourcesFromRows({ rows, items: {}, deviceId: 'dev', now: at(11) });
    expect(courseView('keys', { ...src, track: 'jazz' }).levelUps.map((u) => u.id)).toEqual(['keys:technique:2', 'keys:jazz:*:2']);
  });
});

describe('MT1: the one engine call (§0)', () => {
  const src = { items: ITEMS, now: at(11).getTime() };
  it('per person: one entry per track in the learner order (main first), an S line for a course with tracks', () => {
    const v = trackLevels('keys', src, ['classical', 'jazz']);
    expect(v.tracks.map((x) => x.track)).toEqual(['classical', 'jazz']);
    const g = trackLevels('guitar', { items: {}, now: src.now }, []);
    expect(g.shared.level).toBeNull();
  });
  it('per item: a V item reads its own track, an S item the S level', () => {
    const v = trackLevels('keys', src, ['classical', 'jazz']);
    const cad = itemLevel(v, 'cadences-2'); // (cadences-1 is shared since 2026-12-23)
    expect(cad.track).toBe('classical');
    expect(cad.level).toBe(v.tracks[0].level);
    const sc = itemLevel(v, 'scales-1');
    expect(sc).toEqual({ track: null, level: v.shared.level });
  });
  it('per area: an S area once, a mixed area once per track', () => {
    const v = trackLevels('keys', src, ['classical', 'jazz']);
    const t = areaByTrack(v, 'technique');
    expect(t.shared).not.toBeNull();
    expect(t.byTrack).toEqual([]);
    const h = areaByTrack(v, 'harmony');
    expect(h.shared).toBeNull();
    expect(h.byTrack.map((x) => x.track)).toEqual(['classical', 'jazz']);
  });
  it('the S cap: a rise above the S level is held, and an S rise releases it', () => {
    expect(capByShared(4, 2, 2)).toBe(2);
    expect(capByShared(4, 4, 2)).toBe(4);
  });
});

describe('MT1: By key and By topic read every chosen track (§2.4)', () => {
  it('an O row reads its own chosen track; other rows the main; Comping gates for a Classical-main learner who also plays Jazz', async () => {
    const { subTrackFor, firstLevelOf } = await import('../src/engine/subAreas');
    expect(subTrackFor('comping', ['classical', 'jazz'])).toBe('jazz');
    expect(subTrackFor('comping', ['classical'])).toBe('classical');
    expect(subTrackFor('scales', ['classical', 'jazz'])).toBe('classical');
    expect(firstLevelOf('comping', subTrackFor('comping', ['classical', 'jazz']))).not.toBeNull();
    expect(firstLevelOf('comping', subTrackFor('comping', ['classical']))).toBeNull();
  });
  it('no screen reads only the first track for its ahead / gating marks', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/ui/ByKey.tsx', 'src/ui/TopicTree.tsx']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/aheadOf\([^)]*progressStores\(\)\.track\)/);
  });
});

describe('MT1: N tracks, every course, by data (§4.1 item 5, §5)', () => {
  it('the tracked courses come from the course registry; each has a scope table; the others none', async () => {
    const { COURSE_DEFS, COURSE_IDS } = await import('../src/engine/registry');
    const { TRACK_COURSES, courseTrackIds } = await import('../src/engine/styles');
    const { scopeTableOf, SUB_SCOPE } = await import('../src/engine/subAreas');
    // SPEC-COURSE-ENTRY §3.2: a pick-one course (voice, guitar, bass) holds one track at a time, so it has no per-track
    // levels; the tracked courses are the pick-many rows with tracks
    expect([...TRACK_COURSES]).toEqual(COURSE_IDS.filter((c) => COURSE_DEFS[c].pick === 'many' && COURSE_DEFS[c].tracks.length > 0));
    for (const c of COURSE_IDS) expect(scopeTableOf(c) !== null, c).toBe(TRACK_COURSES.includes(c));
    // today's one table is the piano's: a second course with tracks must bring its own table (courseContent.ts subs.scope)
    expect(TRACK_COURSES.length, 'a second course with tracks: add its scope table (courseContent.ts)').toBe(1);
    expect(scopeTableOf(TRACK_COURSES[0])).toEqual(SUB_SCOPE);
    expect([...courseTrackIds(TRACK_COURSES[0])].sort()).toEqual(['classical', 'jazz']);
  });
});

describe('MT4 data: course_levels v3 (§4.3)', () => {
  it('a course with tracks sends s and t (main first); l / a stay the higher track for v2 readers; one track: no t', async () => {
    const { courseLevelsPayloadOf, registerProgressStores } = await import('../src/ui/courseProgress');
    registerProgressStores({ track: 'jazz', tracks: ['jazz', 'classical'] });
    const p = courseLevelsPayloadOf(['keys'], { drillItems: ITEMS, vocal: undefined }).keys;
    expect(Object.keys(p.t ?? {})).toEqual(['jazz', 'classical']);
    const ls = Object.values(p.t!).map((x) => x.l ?? -1);
    expect(p.l ?? -1).toBe(Math.max(...ls));
    expect('s' in p || p.t!.jazz.l === undefined).toBe(true);
    registerProgressStores({ track: 'jazz', tracks: ['jazz'] });
    const one = courseLevelsPayloadOf(['keys'], { drillItems: ITEMS, vocal: undefined }).keys;
    expect(Object.keys(one.t ?? {})).toEqual(['jazz']);
    registerProgressStores({ track: undefined, tracks: undefined });
    const none = courseLevelsPayloadOf(['keys'], { drillItems: ITEMS, vocal: undefined }).keys;
    expect(none.t).toBeUndefined();
  });
});
