// SPEC-BADGES B1: the catalogue and the engine — positive / negative per family, crossing dates, tiers passed through,
// idempotence and union (B10), placement / test / known-channel negatives, the migration maps (§2.7), Next up and
// the records strip. Fixtures are built from real Progress / Settings shapes.
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, emptyProgress, type LessonResult, type Progress, type Settings } from '../src/storage/progress';
import type { ItemState } from '../src/engine/drills/types';
import { badgeLogAfter, evaluateBadges, mergeBadgeLog, readLog, challengeMonth } from '../src/engine/badgeEngine';
import { BADGE_DEFS, BADGE_DEFS_70, DEF_COUNT, K_DEFS, defOfKey } from '../src/engine/badgeCatalog';
import { NO_SOCIAL } from '../src/engine/badgeTypes';
import { mapLegacyKey, migrateBadges, migrateBadgeLog, BADGE_MIGRATION_MARK } from '../src/engine/badgeMigrate';
import { levelLogRowId } from '../src/storage/axisRows';
import { challengeFor } from '../src/engine/ranks';

const NOW = new Date('2026-12-20T12:00:00Z');
const S: Settings = { ...DEFAULT_SETTINGS };

function item(id: string, o: Partial<ItemState> = {}): ItemState {
  const [family, , key] = id.split(':');
  return { itemId: id, family: family as ItemState['family'], key: Number(key) || 0, hands: 'R', cleanBpm: 0, goalBpm: 60, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: '2026-12-01T10:00:00.000Z', history: [], ...o };
}
function withItems(p: Progress, items: ItemState[]): Progress {
  return { ...p, drillItems: Object.fromEntries(items.map((i) => [i.itemId, i])) };
}
const keys = (p: Progress, s: Settings = S) => evaluateBadges(p, s, NO_SOCIAL, NOW).earned.map((e) => e.key);
const earned = (p: Progress, key: string, s: Settings = S) => evaluateBadges(p, s, NO_SOCIAL, NOW).earned.find((e) => e.key === key);

describe('catalogue', () => {
  it('holds 78 definitions (the 70 + P06 Steady Piece, owner 2026-12-05, + the 7 of v14, owner 2026-12-14; G02 off the shelf) and 11 K instances', () => {
    expect(DEF_COUNT).toBe(78);
    expect(K_DEFS.length).toBe(11);
    const fam = (f: string) => BADGE_DEFS_70.filter((d) => d.family === f).length;
    expect([fam('F'), fam('L'), fam('P'), fam('T'), fam('D'), fam('C'), fam('B'), fam('R'), fam('E'), fam('V'), fam('G') + 1, fam('S')]).toEqual([25, 6, 6, 5, 11, 3, 1, 4, 6, 4, 2, 5]);
  });
  it('every F and L01 is hidden; P and S02 are effort', () => {
    for (const d of BADGE_DEFS_70) {
      if (d.family === 'F' || d.id === 'L01') expect(d.hidden, d.id).toBe(true);
      if (d.family === 'P' || d.id === 'S02') expect(d.effort, d.id).toBe(true);
      else expect(d.effort, d.id).toBeUndefined();
    }
  });
  it('an empty learner earns nothing', () => {
    expect(keys(emptyProgress())).toEqual([]);
  });
});

describe('firsts', () => {
  it('F04 Hands Together: a clean piano RL take, dated by its first clean take', () => {
    const at = '2026-12-03T09:00:00.000Z';
    const p = withItems(emptyProgress(), [item('scales:scale:0:RL:o2', { hands: 'RL', cleanBpm: 72, firstClean: { at, bpm: 72 } })]);
    const e = earned(p, 'F04');
    expect(e?.at).toBe(at);
    expect(e?.ev).toBe(`item:scales:scale:0:RL:o2@${at}`);
    expect(keys(p)).toContain('F02');
  });
  it('F05 reads the contrary segment, never a position', () => {
    const fc = { at: '2026-12-03T09:00:00.000Z', bpm: 60 };
    expect(keys(withItems(emptyProgress(), [item('scales:scale:0:RL:contrary:o2', { hands: 'RL', cleanBpm: 60, firstClean: fc })]))).toContain('F05');
    expect(keys(withItems(emptyProgress(), [item('scales:scale:0:RL:o2', { hands: 'RL', cleanBpm: 60, firstClean: fc })]))).not.toContain('F05');
  });
  it('a test-only or uncleaned item gives no first', () => {
    expect(keys(withItems(emptyProgress(), [item('scales:scale:0:RL:o2', { hands: 'RL', takes: 0 })]))).toEqual([]);
  });
  it('F06 needs the page-sight date (a known channel never counts)', () => {
    const at = '2026-12-04T09:00:00.000Z';
    expect(keys(withItems(emptyProgress(), [item('k-read:x:0:R', { channels: { 'page-sight': { n: 1, clean: 1, best: 60, at } } })]))).toContain('F06');
    expect(keys(withItems(emptyProgress(), [item('k-read:x:0:R', { channels: { 'page-known': { n: 4, clean: 4, best: 60 } } })]))).not.toContain('F06');
  });
  it('F20 three consecutive streak days; F21 back after 8+ days with another day within 6', () => {
    const p = { ...emptyProgress(), stats: { days: ['2026-12-01', '2026-12-02', '2026-12-03'], goodSessions: 0, xpByDay: {} } };
    expect(earned(p, 'F20')?.at.slice(0, 10)).toBe('2026-12-03');
    const q = { ...emptyProgress(), stats: { days: ['2026-11-01', '2026-11-12', '2026-11-14'], goodSessions: 0, xpByDay: {} } };
    const f21 = earned(q, 'F21');
    expect(f21?.at.slice(0, 10)).toBe('2026-11-14');
    expect(f21?.fact.n).toBe(11);
  });
  it('F01 comes from a practice row through firstRow, never a level test', () => {
    const p = { ...emptyProgress(), firstRow: { guitar: { at: '2026-12-02T10:00:00.000Z', id: 'tech-guitar-1' } } };
    expect(earned(p, 'F01:guitar')?.ev).toBe('row:tech-guitar-1');
    expect(keys(emptyProgress())).not.toContain('F01:keys');
  });
});

describe('tiered counts: crossing dates and tiers passed through', () => {
  const closed = (n: number, fam = 'scales') =>
    Array.from({ length: n }, (_, i) => item(`${fam}:k${i}:${i % 12}:R:o${i}`, { closedAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(), cleanBpm: 80, targetBpm: 80 }));
  it('T01 keys: the 25th closed item dates tier I; 100 passes II too', () => {
    const p = withItems(emptyProgress(), closed(100));
    const t1 = earned(p, 'T01:keys#1');
    const t2 = earned(p, 'T01:keys#2');
    expect(t1?.at).toBe(new Date(Date.UTC(2026, 11, 1, 0, 24)).toISOString());
    expect(t2?.at).toBe(new Date(Date.UTC(2026, 11, 1, 0, 99)).toISOString());
    expect(earned(p, 'T01:keys#3')).toBeUndefined();
  });
  it('P03: hours from resultDays, dated by the crossing day, card evidence the day row', () => {
    const p = { ...emptyProgress(), resultDays: { '2026-12-01': { ms: 3 * 3.6e6, n: 3, id: 'a' }, '2026-12-02': { ms: 2.5 * 3.6e6, n: 2, id: 'b' } } };
    const e = earned(p, 'P03#1');
    expect(e?.at.slice(0, 10)).toBe('2026-12-02');
    expect(e?.ev).toBe('row:b');
  });
  it('P05: a month qualifying by rows plus device chal: facts, dated <month>-01, the same as the card', () => {
    const month = '2026-12';
    const ch = challengeFor(month);
    const p: Progress = { ...emptyProgress(), resultAreas: { [month]: { [ch.area]: ch.tiers[0] - 5 } }, badgeFacts: { [`chal:${month}:dev1`]: { v: 5, at: '2026-12-05T00:00:00.000Z' } } };
    expect(challengeMonth(p, month).tier).toBe(1);
    expect(earned(p, 'P05#1')?.at).toBe('2026-12-01T00:00:00.000Z');
  });
  it('T05 dates each tier by its tier: key, so a later rise never moves a lower tier', () => {
    const p: Progress = { ...emptyProgress(), badgeFacts: { rushBpm: { v: 125, at: '2026-12-10T00:00:00.000Z' }, 'tier:T05#1': { v: 1, at: '2026-12-01T00:00:00.000Z' }, 'tier:T05#2': { v: 2, at: '2026-12-10T00:00:00.000Z' } } };
    expect(earned(p, 'T05#1')?.at).toBe('2026-12-01T00:00:00.000Z');
    expect(earned(p, 'T05#2')?.at).toBe('2026-12-10T00:00:00.000Z');
    expect(earned(p, 'T05#3')).toBeUndefined();
  });
  it('S02 reads only the server-written tier keys (a rating placement gives nothing)', () => {
    expect(keys({ ...emptyProgress(), badgeFacts: { league: { v: 4, at: '2026-12-07T00:00:00.000Z' } } })).not.toContain('S02#1');
    const p = { ...emptyProgress(), badgeFacts: { 'tier:S02#1': { v: 1, at: '2026-12-07T00:00:00.000Z' }, 'tier:S02#2': { v: 2, at: '2026-12-07T00:00:00.000Z' } } };
    expect(keys(p)).toEqual(expect.arrayContaining(['S02#1', 'S02#2']));
  });
  it('S01 by the friendships since dates', () => {
    const ev = evaluateBadges(emptyProgress(), S, { friendsSince: ['2026-12-03T00:00:00.000Z'] }, NOW);
    expect(ev.earned.find((e) => e.key === 'S01#1')?.at).toBe('2026-12-03T00:00:00.000Z');
  });
});

describe('levels (L)', () => {
  it('a measured jump to Level 2 awards First steps and L02 1–2 in one evaluation; course L03', () => {
    const at = '2026-12-05T10:00:00.000Z';
    const ups = [
      { id: 'keys:technique:2', course: 'keys' as const, area: 'technique', from: -1, to: 2, at, day: '2026-12-05' },
      { id: 'keys:*:1', course: 'keys' as const, area: '*', from: 0, to: 1, at, day: '2026-12-05' },
    ];
    const p: Progress = { ...emptyProgress(), axisRows: { [levelLogRowId('keys')]: { kind: 'levels', ups } } };
    expect(keys(p)).toEqual(expect.arrayContaining(['L01:keys:technique', 'L02:keys:technique:1', 'L02:keys:technique:2', 'L03:keys:1']));
    expect(keys(p)).not.toContain('L03:keys:0');
  });
  it('SPEC-MULTI-TRACK §3.7: a level-up badge per track, each naming its track; a shared area once', async () => {
    const at = '2026-12-05T10:00:00.000Z';
    const ups = [
      { id: 'keys:jazz:*:5', course: 'keys' as const, area: '*', from: 4, to: 5, at, day: '2026-12-05', track: 'jazz' },
      { id: 'keys:classical:*:5', course: 'keys' as const, area: '*', from: 4, to: 5, at, day: '2026-12-05', track: 'classical' },
      { id: 'keys:jazz:harmony:2', course: 'keys' as const, area: 'harmony', from: 1, to: 2, at, day: '2026-12-05', track: 'jazz' },
      { id: 'keys:technique:2', course: 'keys' as const, area: 'technique', from: 1, to: 2, at, day: '2026-12-05' },
    ];
    const p: Progress = { ...emptyProgress(), axisRows: { [levelLogRowId('keys')]: { kind: 'levels', ups } } };
    const k = keys(p);
    expect(k).toEqual(expect.arrayContaining(['L03:keys:5:jazz', 'L03:keys:5:classical', 'L02:keys:harmony:2:jazz', 'L02:keys:technique:2']));
    expect(k).not.toContain('L03:keys:5');
    expect(k).not.toContain('L02:keys:harmony:2:classical');
    const { badgeName } = await import('../src/engine/badgeText');
    const l3 = BADGE_DEFS.find((d) => d.id === 'L03')!;
    expect(badgeName({ def: l3, inst: 'keys:5:jazz' }, 'en')).toMatch(/· Jazz · /);
    expect(badgeName({ def: l3, inst: 'keys:5:classical' }, 'he')).toMatch(/· קלאסי · /);
    expect(badgeName({ def: l3, inst: 'keys:5' }, 'en')).not.toMatch(/Jazz|Classical/);
  });
});

describe('engine invariants (B8, B10)', () => {
  const p = { ...emptyProgress(), stats: { days: ['2026-12-01', '2026-12-02', '2026-12-03'], goodSessions: 0, xpByDay: {} } };
  it('badgeLogAfter twice = once; lowers dates, never raises; lowered keys are not newly', () => {
    const ev = evaluateBadges(p, S, NO_SOCIAL, NOW);
    const a = badgeLogAfter(undefined, ev);
    expect(a.newly.map((x) => x.key)).toContain('F20');
    const b = badgeLogAfter(a.log, ev);
    expect(b.log).toBe(a.log);
    expect(b.newly).toEqual([]);
    const later = badgeLogAfter({ F20: '2027-01-01T00:00:00.000Z' }, ev);
    expect(later.log.F20 < '2027-01-01').toBe(true);
    expect(later.newly).toEqual([]);
    const earlier = badgeLogAfter({ F20: '2026-01-01T00:00:00.000Z' }, ev);
    expect(earlier.log.F20).toBe('2026-01-01T00:00:00.000Z');
  });
  it('merge is a commutative union with the earliest date; readLog drops unknown keys', () => {
    const a = { F20: '2026-12-03T00:00:00.000Z', 'tech:old:1': '2026-01-01' };
    const b = { F20: '2026-12-02T00:00:00.000Z', F04: '2026-12-05T00:00:00.000Z' };
    expect(mergeBadgeLog(a, b)).toEqual(mergeBadgeLog(b, a));
    expect(mergeBadgeLog(a, b)!.F20).toBe('2026-12-02T00:00:00.000Z');
    expect(Object.keys(readLog(mergeBadgeLog(a, b)))).toEqual(expect.arrayContaining(['F20', 'F04']));
    expect(readLog(mergeBadgeLog(a, b))['tech:old:1']).toBeUndefined();
  });
  it('two devices with the same synced data derive the same keys and dates; device-local fields change nothing', () => {
    const base: Progress = { ...p, resultDays: { '2026-12-01': { ms: 6 * 3.6e6, n: 6, id: 'x' } } };
    const other: Progress = { ...base, counts: { lessons: 99 } as Progress['counts'], sessions: [] };
    const one = evaluateBadges(base, S, NO_SOCIAL, NOW).earned.map((e) => [e.key, e.at]);
    const two = evaluateBadges(other, S, NO_SOCIAL, NOW).earned.map((e) => [e.key, e.at]);
    expect(two).toEqual(one);
  });
  it('the evaluation never touches XP', () => {
    const q = { ...p, xp: 123 };
    const ev = evaluateBadges(q, S, NO_SOCIAL, NOW);
    badgeLogAfter(q.badges, ev);
    expect(q.xp).toBe(123);
  });
  it('placement and test rows never reach a badge', () => {
    const test: LessonResult = { lessonId: 'technique-test', lessonVersion: 1, sessionId: 'test-keys-c-1764000000000', completedAt: '2026-12-02T10:00:00.000Z', firstTry: 5, total: 5, xp: 0, missed: [], items: [] };
    const place: LessonResult = { ...test, lessonId: 'placement', sessionId: 'pl-1', items: [{ id: 'pl-1:place:intervals', skill: 'intervals', difficulty: 1200, correct: true, tag: 'place:intervals', set: 1200 }] };
    const p2: Progress = { ...emptyProgress(), history: [test, place] };
    const ks = keys(p2).filter((k) => !k.startsWith('F20') && !k.startsWith('P01'));
    expect(ks).toEqual([]);
  });
});

describe('Next up and records', () => {
  it('Next up holds no hidden def, ≤ 3 rows, bars ≤ 0.92', () => {
    const items = Array.from({ length: 20 }, (_, i) => item(`scales:k${i}:${i % 12}:R:o${i}`, { closedAt: `2026-12-01T00:${String(i).padStart(2, '0')}:00.000Z` }));
    const ev = evaluateBadges(withItems(emptyProgress(), items), { ...S, activeCourse: 'keys' }, NO_SOCIAL, NOW);
    expect(ev.next.length).toBeLessThanOrEqual(3);
    for (const n of ev.next) {
      expect(n.def.hidden).toBe(false);
      expect(n.into).toBeLessThanOrEqual(0.92);
    }
    expect(ev.next.find((n) => n.def.id === 'T01')?.remains).toEqual({ n: 5, unit: 'exercises' });
  });
  it('records: rows only from synced data, none when empty', () => {
    const ev = evaluateBadges(emptyProgress(), S, NO_SOCIAL, NOW);
    expect(ev.records.bestWeek).toBeUndefined();
    expect(ev.records.fastest).toEqual([]);
    const p = { ...emptyProgress(), resultDays: { '2026-12-01': { ms: 3600000, n: 1, id: 'a' } } };
    expect(evaluateBadges(p, S, NO_SOCIAL, NOW).records.bestWeek?.ms).toBe(3600000);
  });
});

describe('migration (§2.7)', () => {
  it('maps only where the old rule implies the new one, keeping the date', () => {
    expect(mapLegacyKey('special:first:guitar')).toEqual(['F01:guitar']);
    expect(mapLegacyKey('special:half-century')).toEqual(['P01#1', 'P01#2']);
    expect(mapLegacyKey('special:rep:guitar:five-standards')).toEqual(['R01:guitar#1', 'R01:guitar#2']);
    expect(mapLegacyKey('tech:g-vibrato')).toEqual(['tech:g-vibrato']);
    expect(mapLegacyKey('tech:even-3')).toEqual([]);
    expect(mapLegacyKey('tech:lick-10')).toEqual([]);
    expect(mapLegacyKey('tech:voice:milestone:jazz-singer')).toEqual([]);
    const log = migrateBadgeLog({ 'tech:clean-10': '2026-11-30T00:00:00.000Z', 'tech:scales:5': '2026-11-01', 'area:pitch:gold': '2026-11-01' });
    expect(log).toEqual({ F02: '2026-11-30T00:00:00.000Z' });
  });
  it('runs once, fills facts with tier keys and drops awards', () => {
    const p: Progress = { ...emptyProgress(), badges: { 'special:hat-trick': '2026-11-30T00:00:00.000Z' }, counts: { rushBpm: 125 } as Progress['counts'] };
    const r = migrateBadges(p, NOW);
    expect(r.progress.badges?.F20).toBe('2026-11-30T00:00:00.000Z');
    expect(r.progress.badges?.[BADGE_MIGRATION_MARK]).toBeTruthy();
    expect(r.progress.badgeFacts?.rushBpm?.v).toBe(125);
    expect(r.progress.badgeFacts?.['tier:T05#2']).toBeTruthy();
    expect(migrateBadges(r.progress, NOW).progress).toBe(r.progress);
  });
  it('every catalogue key resolves to its def', () => {
    for (const d of BADGE_DEFS) expect(defOfKey(`${d.id}#1`)?.id ?? defOfKey(d.id)?.id).toBe(d.id);
  });
});
