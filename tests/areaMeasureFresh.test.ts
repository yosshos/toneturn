// SPEC-AREA-MEASURE v1.3 phase 3: M2 By ear on fresh attempts (§3.4), the sight verdict profile (§3.11), the
// untagged-piece character fix (§3.12), and the fresh-attempt spread in qualifying sessions (D0).
import { describe, expect, it } from 'vitest';
import type { Drill, ItemState, NoteResult, TakeMetrics } from '../src/engine/drills/types';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { defaultChannel } from '../src/engine/drills/channel';
import { generate } from '../src/engine/drills/generate';
import { familyById, levelKeys } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { freshCount } from '../src/engine/measure/readingRank';
import { courseAreas, readingArea, readingAttemptsOf, EAR_PREFIX } from '../src/engine/progressView';
import { roundPending } from '../src/engine/promotion';
import { BYEAR_FRESH_LIVE } from '../src/engine/credit';
import { sightStops, sightVerdict } from '../src/engine/drills/analyze';
import { tierGaps, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { charClassOf } from '../src/engine/piece/repState';
import { clsName } from '../src/ui/RepShelf';

const clean = (bpm: number): TakeMetrics => ({ verdict: 'clean', bpm, nps: 4, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;
const iso = (day: number, h = 10) => new Date(Date.UTC(2026, 11, 1 + day, h, 0, 0)).toISOString();

/** n fresh first-contact takes of a family's level (distinct patterns), perSession per qualifying session. */
function freshTakes(items: Record<string, ItemState>, family: string, level: number, n: number, perSession: number, day0 = 0, salt = 0, cleanAll = true): Drill[] {
  const lv = familyById(family as never)!.levels[level];
  const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
  const out: Drill[] = [];
  for (let i = 0; i < n; i++) {
    const spec = lv.specs[i % lv.specs.length];
    const d = generate({ ...spec, key: keys[i % keys.length], option: (spec.option ?? 0) + 2 * (50 + i + 100 * level + salt) });
    const st = items[d.itemId] ?? newItem(d);
    const m = cleanAll ? clean(d.startBpm) : ({ ...clean(d.startBpm), verdict: 'not', accuracy: 0.5 } as unknown as TakeMetrics);
    items[d.itemId] = applyTake(st, m, d.startBpm, iso(day0 + Math.floor(i / perSession), 9 + (i % perSession)), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]) }).state;
    out.push(d);
  }
  return out;
}

describe('am-byear (§3.4): By ear is ranked on fresh first-hearing attempts only', () => {
  it('is live: no pending round, the fresh credit is on', () => {
    expect(roundPending('keys', 'byear')).toBeNull();
    expect(BYEAR_FRESH_LIVE).toBe(true);
  });
  it('a fresh first take of a k-ear item counts; repeats of the same item do not', () => {
    const items: Record<string, ItemState> = {};
    const ds = freshTakes(items, 'k-ear', 0, 3, 3);
    expect(readingAttemptsOf('keys', items, 'byear').length).toBe(3);
    // the same items again for weeks: ear-known takes, never another fresh attempt
    for (let day = 1; day < 15; day++) for (const d of ds) items[d.itemId] = applyTake(items[d.itemId], clean(d.startBpm), d.startBpm, iso(day, 10), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]) }).state;
    expect(readingAttemptsOf('keys', items, 'byear').length).toBe(3);
    const r = courseAreas('keys', { items }).find((a) => a.area === 'byear')!;
    expect(r.level).toBeNull();
    expect(r.fresh?.n).toBe(3);
  });
  // (owner 2026-12-12: By ear measured like scales — first hearings at the start tempo are the stat, never a pass;
  // the pass per key at the target: tests/readingLikeScales.test.ts)
  it('fresh phrases at the start tempo no longer pass By ear; reading attempts never feed By ear', () => {
    const items: Record<string, ItemState> = {};
    freshTakes(items, 'k-ear', 0, 9, 3);
    const rows = courseAreas('keys', { items });
    const by = rows.find((a) => a.area === 'byear')!;
    expect(by.passed).toBe(0);
    expect(by.persist?.passes?.every((p) => p.exerciseId.startsWith(EAR_PREFIX))).toBe(true);
    expect(readingAttemptsOf('keys', items, 'reading').length).toBe(0);
  });
  it('an item-tempo pass stored before (a plain level id) stops feeding the rank; the stored high-water stays', () => {
    const items: Record<string, ItemState> = {};
    freshTakes(items, 'k-ear', 0, 3, 3);
    const lv = familyById('k-ear')!.levels[2];
    const stale: AxisPass = { exerciseId: lv.id, tier: 3, key: 0, at: Date.parse(iso(0)) };
    const by = (a: string, v: number) => (a === 'byear' ? v : null);
    const axis = { passes: (_c: string, a: string) => (a === 'byear' ? [stale] : []), rankHW: (_c: string, a: string) => by(a, 2), shownHW: (_c: string, a: string) => by(a, 2), barHW: () => null, courseHW: () => null, placedTier: () => null };
    const r = courseAreas('keys', { items, axis: axis as never }).find((a) => a.area === 'byear')!;
    expect(r.persist?.passes?.some((p) => p.exerciseId === lv.id) ?? false).toBe(false);
    expect(r.level).toBe(2);
  });
});

describe('D0: the fresh-attempt spread counts qualifying sessions, not days', () => {
  it('two sessions on one day count twice; a tiny session (1 take) adds none', () => {
    const items: Record<string, ItemState> = {};
    // day 0: 3 takes at 9–11 and 3 more at 15–17 (a new session, >= 2 h later); day 1: one lone take
    freshTakes(items, 'k-read', 0, 3, 3, 0, 0);
    const lv = familyById('k-read')!.levels[0];
    const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
    for (let i = 0; i < 3; i++) {
      const spec = lv.specs[i % lv.specs.length];
      const d = generate({ ...spec, key: keys[(i + 3) % keys.length], option: (spec.option ?? 0) + 2 * (900 + i) });
      items[d.itemId] = applyTake(items[d.itemId] ?? newItem(d), clean(d.startBpm), d.startBpm, iso(0, 15 + i), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]) }).state;
    }
    const d1 = generate({ ...lv.specs[0], key: keys[0], option: (lv.specs[0].option ?? 0) + 2 * 990 });
    items[d1.itemId] = applyTake(newItem(d1), clean(d1.startBpm), d1.startBpm, iso(1, 10), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d1, undefined) }).state;
    const fc = freshCount(readingAttemptsOf('keys', items));
    expect(fc.n).toBe(7);
    expect(fc.days).toBe(2);
    expect(readingArea('keys', { items })?.fresh?.days).toBe(2);
  });
});

const note = (beat: number, on: number | null, ok = true): NoteResult => ({ exp: { pitch: 60, beat, dur: 1, hand: 'R' }, played: on === null ? null : { pitch: 60, on, off: null, vel: 80 }, dev: 0, ok });
const sightM = (notes: NoteResult[], accuracy: number, timingSD = 20) => ({ perNote: notes, bpm: 60, accuracy, timingSD, sdLim: 40 });

describe('§3.11 the sight verdict: >= 85 % notes, a stop over one beat is not clean', () => {
  const steady = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => note(b, b * 1000));
  it('a steady take with 7 of 8 notes is clean (a drill would call it not)', () => {
    expect(sightVerdict(sightM(steady, 7 / 8))).toBe('clean');
  });
  it('70–85 % reads almost; below 70 % not', () => {
    expect(sightVerdict(sightM(steady, 0.75))).toBe('almost');
    expect(sightVerdict(sightM(steady, 0.6))).toBe('not');
  });
  it('a stop over one beat makes even an all-right take not clean', () => {
    const stopped = steady.map((n, i) => (i >= 4 ? note(n.exp.beat, n.exp.beat * 1000 + 2500) : n));
    expect(sightStops(sightM(stopped, 1))).toBe(1);
    expect(sightVerdict(sightM(stopped, 1))).toBe('not');
  });
  it('a missing note is no stop (the next played note keeps the pulse)', () => {
    const gap = steady.map((n, i) => (i === 3 ? note(n.exp.beat, null, false) : n));
    expect(sightStops(sightM(gap, 7 / 8))).toBe(0);
  });
  it('the pulse is judged loosely: an onset SD inside the almost band is fine, far past it is not', () => {
    expect(sightVerdict(sightM(steady, 1, 50))).toBe('clean');
    expect(sightVerdict(sightM(steady, 1, 400))).not.toBe('clean');
  });
});

describe('am-character (§3.12): an untagged piece fills no class', () => {
  it('charClassOf: no character, no tags → no class; any tag still gives one', () => {
    expect(charClassOf({})).toBeUndefined();
    expect(charClassOf({ technique: ['velocity'] })).toBe('A');
    expect(charClassOf({ technique: ['legato'] })).toBe('B');
    expect(charClassOf({ technique: ['ornaments'] })).toBe('C');
    expect(charClassOf({ character: 'B' })).toBe('B');
  });
  it('two untagged records never meet the character condition; A + untagged neither; A + C does', () => {
    // the available pieces can meet it (tagged A and C on the shelf), so the step is not waived
    const exs: AxisExercise[] = [
      { id: 'rep:x', tier: 3, available: true, keys: 1, keySet: [0], cls: 'A' },
      { id: 'rep:y', tier: 3, available: true, keys: 1, keySet: [0], cls: 'C' },
      { id: 'rep:z', tier: 3, available: true, keys: 1, keySet: [0] },
    ];
    const ps = (id: string, cls?: 'A' | 'B' | 'C'): AxisPass => ({ exerciseId: id, tier: 3, key: 0, at: Date.parse(iso(0)), ...(cls ? { cls } : {}) });
    const miss = (passes: AxisPass[]) => tierGaps(exs, passes, 3, ['character'], true)!.missing.includes('character');
    expect(miss([ps('rep:z'), ps('rep:q')])).toBe(true);
    expect(miss([ps('rep:x', 'A'), ps('rep:z')])).toBe(true);
    expect(miss([ps('rep:x', 'A'), ps('rep:y', 'C')])).toBe(false);
  });
  it('a shelf of only untagged pieces waives the step (no source), as before', () => {
    const exs: AxisExercise[] = [{ id: 'rep:z', tier: 3, available: true, keys: 1, keySet: [0] }, { id: 'rep:w', tier: 3, available: true, keys: 1, keySet: [0] }];
    const ps = (id: string): AxisPass => ({ exerciseId: id, tier: 3, key: 0, at: Date.parse(iso(0)) });
    expect(tierGaps(exs, [ps('rep:z'), ps('rep:w')], 3, ['character'], true)!.missing).not.toContain('character');
  });
  it('the shelf names an untagged piece "Untagged", never a class', () => {
    expect(clsName(undefined, 'en')).toBe('Untagged');
    expect(clsName(undefined, 'he')).toBe('ללא תיוג');
    expect(clsName('C', 'en')).toBe('Other style');
  });
});
