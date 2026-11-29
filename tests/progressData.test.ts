// 2026-11-29 (owner's Progress report): the data behind the Progress tab — a technique session's measured duration, XP-only
// results never taking practice time, the record bonus once a day, the cross-device minutes, and the section ranks.
import { beforeEach, describe, expect, it } from 'vitest';
import { _addPending, _resetPractice, bookDrillTake, bookResult, loadLedger } from '../src/storage/practice';
import { summarize } from '../src/engine/practiceTime';
import { dayRecordBonus, firstRecordOfDay } from '../src/engine/momentum';
import { drillGains } from '../src/storage/progress';
import { maxByDay, resultArea, resultMinutesByDay, resultMsByDay, withResultMinutes } from '../src/engine/resultMinutes';
import { daySnapshot, type Snapshot } from '../src/engine/snapshot';
import { sectionRanks } from '../src/engine/sectionRank';
import { COURSE_SECTIONS } from '../src/engine/courseSections';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { keyLine, measure } from '../src/engine/drills/keyIndex';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';

const item = (o: Partial<ItemState>): ItemState => ({ itemId: 'scales-1:0:RL', family: 'scales' as ItemState['family'], key: 0, hands: 'RL', cleanBpm: 0, goalBpm: 60, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 1, last: new Date().toISOString(), history: [], ...o });
const dayOf = (iso: string) => iso.slice(0, 10);
type R = { sessionId: string; lessonId: string; firstTry: number; total: number; xpCounted?: boolean; durationMs?: number };

describe('a technique session carries its whole measured time', () => {
  beforeEach(() => _resetPractice());
  it('the result of a 30-take session gets every take’s lap plus the tail (not only the lap since the last take)', () => {
    for (let i = 0; i < 30; i++) {
      _addPending(60_000);
      bookDrillTake(item({ itemId: `scales-1:${i % 12}:RL` }), undefined, 'clean');
    }
    _addPending(3_000);
    const r = bookResult<R>({ sessionId: 'tech-1', lessonId: 'technique-assign', firstTry: 20, total: 30, xpCounted: true }, false);
    expect(r.durationMs).toBe(30 * 60_000 + 3_000);
    // the tail is technique time, not a lesson; nothing is booked twice
    const s = summarize(loadLedger(), '2000-01-01', '2999-01-01');
    expect(s.byKind.technique).toBe(30 * 60_000 + 3_000);
    expect(s.byKind.lesson ?? 0).toBe(0);
    // the run is spent: the next session starts from zero
    _addPending(5_000);
    bookDrillTake(item({}), undefined, 'clean');
    expect(bookResult<R>({ sessionId: 'tech-2', lessonId: 'technique', firstTry: 1, total: 1, xpCounted: true }, false).durationMs).toBe(5_000);
  });
  it('a lesson still gets the lap since its start', () => {
    _addPending(120_000, 'lesson');
    expect(bookResult<R>({ sessionId: 'L1', lessonId: 'intervals-1', firstTry: 9, total: 10 }, false).durationMs).toBe(120_000);
  });
});

describe('the record bonus: once a day per item, beating an earlier day', () => {
  const h = [{ at: '2026-11-26T10:00:00Z', bpm: 100, cv: 0 }];
  it('a key session’s climb pays one record, not one per rung', () => {
    expect(dayRecordBonus({ itemId: 'a', cleanBpm: 104, history: h }, '2026-11-27', '2026-11-23', dayOf)?.key).toBe('record:a@2026-11-27');
    // the next rung the same day has the same key: payBonuses pays a key once
    expect(dayRecordBonus({ itemId: 'a', cleanBpm: 110, history: h }, '2026-11-27', '2026-11-23', dayOf)?.key).toBe('record:a@2026-11-27');
    // not above the earlier best, or no earlier day: no record
    expect(dayRecordBonus({ itemId: 'a', cleanBpm: 96, history: h }, '2026-11-27', '2026-11-23', dayOf)).toBeNull();
    expect(dayRecordBonus({ itemId: 'a', cleanBpm: 120, history: [] }, '2026-11-27', '2026-11-23', dayOf)).toBeNull();
  });
  it('Momentum’s records gain counts the first beat of the day only', () => {
    const hist = [...h, { at: '2026-11-27T10:00:00Z', bpm: 110, cv: 0 }];
    expect(firstRecordOfDay({ cleanBpm: 100 }, { cleanBpm: 104, history: hist }, '2026-11-27', dayOf)).toBe(true);
    expect(firstRecordOfDay({ cleanBpm: 104 }, { cleanBpm: 110, history: hist }, '2026-11-27', dayOf)).toBe(false);
    const prev = item({ cleanBpm: 104, takes: 5, targetBpm: 200, history: hist, last: '2026-11-27T10:00:00Z' });
    expect(drillGains(prev, { ...prev, cleanBpm: 110, takes: 6 }).records).toBe(0);
  });
});

describe('practice time across devices', () => {
  const R = (lessonId: string, at: string, durationMs: number, sessionId = `s-${at}`) => ({ lessonId, sessionId, completedAt: at, durationMs });
  it('results name their kind of practice; XP-only results carry none', () => {
    expect(resultArea({ lessonId: 'technique-assign', sessionId: 'tech-1' })).toBe('technique');
    expect(resultArea({ lessonId: 'tech:scales-3', sessionId: 'x' })).toBe('technique');
    expect(resultArea({ lessonId: 'rep-keys-x', sessionId: 'rep-1' })).toBe('repertoire');
    expect(resultArea({ lessonId: 'log:other', sessionId: 'l' })).toBe('other');
    expect(resultArea({ lessonId: 'momentum-bonus', sessionId: 'bonus-1' })).toBeNull();
    expect(resultArea({ lessonId: 'intervals-1', sessionId: 'x' })).toBe('ear');
  });
  it('minutes per day and kind; ms per day; the larger of ledger and results', () => {
    const h = [R('technique-assign', '2026-11-27T10:00:00Z', 30 * 60000), R('technique', '2026-11-27T12:00:00Z', 6 * 60000), R('momentum-bonus', '2026-11-27T10:01:00Z', 2000), R('intervals-1', '2026-11-28T08:00:00Z', 90_000)];
    expect(resultMinutesByDay(h, dayOf)).toEqual({ '2026-11-27': { technique: 36 }, '2026-11-28': { ear: 1.5 } });
    expect(resultMsByDay(h, dayOf)).toEqual({ '2026-11-27': 36 * 60000, '2026-11-28': 90_000 });
    expect(maxByDay({ '2026-11-27': 16_000, '2026-11-29': 16_000 }, resultMsByDay(h, dayOf))).toEqual({ '2026-11-27': 36 * 60000, '2026-11-28': 90_000, '2026-11-29': 16_000 });
  });
  it('a phone that only opened the app shows the minutes measured on the practice device', () => {
    const base = daySnapshot('2026-11-26', {}, {});
    const all: Record<string, Snapshot> = { '2026-11-26': base, '2026-11-28': { ...daySnapshot('2026-11-28', {}, {}), minutes: { technique: 0.3 }, practised: true } };
    const out = withResultMinutes(all, { '2026-11-27': { technique: 54.5 }, '2026-11-28': { technique: 17 }, '2026-11-20': { technique: 5 } });
    expect(out['2026-11-28'].minutes.technique).toBe(17);
    expect(out['2026-11-27']).toMatchObject({ minutes: { technique: 54.5 }, practised: true, status: base.status });
    expect(out['2026-11-20']).toMatchObject({ minutes: { technique: 5 }, practised: true, status: {} }); // before any snapshot: the minutes still count
    expect(withResultMinutes(all, {})).toBe(all);
  });
});

describe('section ranks (the radar and the progress per area)', () => {
  const scaleDrills = familyById('scales' as FamilyId)!.levels.flatMap((l) => levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder));
  it('scales played clean at their target in two keys show on Technique, not only Time', () => {
    const lv = familyById('scales' as FamilyId)!.levels[2];
    const ds = levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
    const byKey = new Map<number, (typeof ds)[number]>();
    for (const d of ds) if (!byKey.has(d.spec.key)) byKey.set(d.spec.key, d);
    const two = [...byKey.values()].slice(0, 2);
    const items: Record<string, ItemState> = {};
    for (const d of two) items[d.itemId] = item({ itemId: d.itemId, key: d.spec.key, cleanBpm: Math.ceil(itemTargetBpm(d)), targetBpm: itemTargetBpm(d), takes: 6, ewma: { cv: 0.05, sd: 0, vsd: 0, hands: 0, acc: 1 } });
    // a third item makes the timing score measurable (3 items with a CV)
    const third = scaleDrills.find((d) => !items[d.itemId])!;
    items[third.itemId] = item({ itemId: third.itemId, cleanBpm: 40, targetBpm: itemTargetBpm(third), takes: 2, ewma: { cv: 0.04, sd: 0, vsd: 0, hands: 0, acc: 1 } });
    const r = sectionRanks('keys', COURSE_SECTIONS.keys!, items, 'en');
    const tech = r.find((x) => x.id === 'technique')!;
    const time = r.find((x) => x.id === 'time')!;
    expect(tech.started).toBe(true);
    expect(tech.tier).toBeGreaterThanOrEqual(0);
    expect(tech.v!).toBeGreaterThan(0.1);
    // never a full bar below the top
    expect(tech.into).toBeLessThan(1);
    // Time, never played directly, is the steadiness at the level played: never above the best played section
    expect(time.started).toBe(false);
    expect(time.v!).toBeLessThanOrEqual(tech.v!);
    expect(r.find((x) => x.id === 'harmony')!.v).toBeNull();
  });
  it('nothing played: nothing on the radar', () => {
    expect(sectionRanks('keys', COURSE_SECTIONS.keys!, {}, 'en').every((x) => x.v === null && !x.started)).toBe(true);
  });
});

describe('the key matrix shows real practice (owner: G, D, B♭, E♭ read "0 clean" after 26–40 mostly clean takes)', () => {
  const lv = familyById('scales' as FamilyId)!.levels[2];
  const ds = levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder).filter((d) => d.spec.key === 7);
  it('a practised key counts its clean takes, minutes and best tempo, not only closed items', () => {
    const d = ds[0];
    // like the owner's G: 26 takes, 22 clean (by channel), 8.7 min, ♩133 over the target, "almost" (one day only)
    const st = item({ itemId: d.itemId, key: 7, takes: 26, cleanBpm: 133, targetBpm: itemTargetBpm(d), activeMs: 521_139, channels: { 'page-known': { n: 25, clean: 21, best: 133 }, 'ear-known': { n: 1, clean: 1, best: 83 } }, passLog: [{ at: '2026-11-27T12:39:29Z', bpm: 83 }], history: [{ at: '2026-11-27T12:47:31Z', bpm: 133, cv: 0.09 }] });
    const m = measure([d], { [d.itemId]: st }, '2026-11-29T08:00:00Z');
    expect(m.clean).toBe(0); // nothing closed yet (closing needs two days at the target)
    expect(m.cleanTakes).toBe(22);
    expect(m.takes).toBe(26);
    expect(m.bestBpm).toBe(133);
    expect(keyLine(m, 'en')).toBe('22 clean · 9 min');
    expect(keyLine(m, 'he')).toBe('22 נקיות · 9 דק׳');
  });
  it('not started, takes without a clean one, and passed items read differently', () => {
    expect(keyLine({ takes: 0, cleanTakes: 0, activeMs: 0, clean: 0, tried: 0 }, 'en')).toBe('Not started');
    expect(keyLine({ takes: 4, cleanTakes: 0, activeMs: 20_000, clean: 0, tried: 1 }, 'en')).toBe('4 takes');
    expect(keyLine({ takes: 40, cleanTakes: 30, activeMs: 20 * 60000, clean: 2, tried: 3 }, 'en')).toBe('2 passed · 20 min');
  });
});

describe('Over time never shows a discouraging zero after practice', () => {
  it('"moved up" counts items that reached almost / closed this week', async () => {
    const { movedUpTile } = await import('../src/engine/progressSeries');
    const s = (day: string, almost: number, learning: number): Snapshot => ({ ...daySnapshot(day, {}, {}), status: { 'keys:technique': { almost, learning } } });
    const all = { '2026-11-20': s('2026-11-20', 0, 4), '2026-11-27': s('2026-11-27', 4, 8), '2026-11-29': s('2026-11-29', 5, 7) };
    expect(movedUpTile(all, '2026-11-29')).toMatchObject({ id: 'up', now: 5, prev: 0 });
  });
  it('an area begun since the lesson says so, not "No change"', async () => {
    const { sinceLine } = await import('../src/engine/sinceLesson');
    expect(sinceLine({ area: 'keys:technique', closedThen: 0, closedNow: 0, tempoThen: null, tempoNow: 0.8 }, 'en')).toBe('started · 80% of the target tempo');
  });
});
