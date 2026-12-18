import { describe, expect, it } from 'vitest';
import { aboveClosedTempo, channelOfMode, fadeable, inFingersShare, memoryOpenOf, patternIdOf, patternKeys, rhythmDrill, sightDrill, sightForToday, staffFade } from '../src/engine/channelPlan';
import { generate } from '../src/engine/drills/generate';
import { familyById, levelDrills } from '../src/engine/drills/plan';
import type { Drill, ItemState } from '../src/engine/drills/types';

// Phase 6 (BUILD-PLAN-2026-11; SPEC-EAR-AND-READING §2, §3.1, §8, §8a).
const scales = familyById('scales')!;
const drillsL1 = levelDrills(scales.levels[0], 'fifths-up');
const d0 = drillsL1[0];
const closedState = (d: Drill, extra: Partial<ItemState> = {}): ItemState => ({
  itemId: d.itemId, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, cleanBpm: 200, goalBpm: 200, streak: 0, fails: 0,
  ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 5, last: '', history: [], targetBpm: 100,
  passLog: [{ at: '2026-11-01T10:00:00Z', bpm: 120 }, { at: '2026-11-01T11:00:00Z', bpm: 120 }, { at: '2026-11-02T10:00:00Z', bpm: 120 }], ...extra,
});
const sameInKey = (d: Drill, key: number) => generate({ ...d.spec, key });

describe('presentation in a technique run', () => {
  it('the pattern is the item id without its key', () => {
    expect(patternIdOf('scales:scale:7:R:major')).toBe('scales:scale:R:major');
    expect(patternIdOf(sameInKey(d0, 2).itemId)).toBe(patternIdOf(sameInKey(d0, 9).itemId));
  });
  it('the staff gate: new / learning → full; closed here → rhythm; a miss → full again (SPEC-PRESENTATION-MODES §1.2)', () => {
    const t = 100;
    expect(staffFade({ drill: d0, items: {}, targetBpm: t })).toBe('full');
    const other = [2, 9, 4].map((k) => sameInKey(d0, k));
    const items = Object.fromEntries(other.map((d) => [d.itemId, closedState(d)]));
    expect(patternKeys(d0, items, t)).toBe(3);
    // the pattern closed in other keys no longer hides the notation (the chord-name mode is the picker's)
    expect(staffFade({ drill: d0, items, targetBpm: t })).toBe('full');
    const here = { [d0.itemId]: closedState(d0) };
    expect(staffFade({ drill: d0, items: here, targetBpm: t })).toBe('rhythm');
    expect(staffFade({ drill: d0, items: here, targetBpm: t, missedLast: true })).toBe('full');
  });
  it('memory opens for an item closed here or passed from memory; never after a miss; ear / reading families never fade', () => {
    expect(memoryOpenOf({ drill: d0, items: {}, targetBpm: 100 })).toBe(false);
    const here = { [d0.itemId]: closedState(d0) };
    expect(memoryOpenOf({ drill: d0, items: here, targetBpm: 100 })).toBe(true);
    expect(memoryOpenOf({ drill: d0, items: here, targetBpm: 100, missedLast: true })).toBe(false);
    const read = levelDrills(familyById('k-read')!.levels[0], 'fifths-up')[0];
    expect(fadeable(read)).toBe(false);
    expect(staffFade({ drill: read, items: {}, targetBpm: 80 })).toBe('full');
    expect(memoryOpenOf({ drill: read, items: {}, targetBpm: 80 })).toBe(false);
  });
  it('the take channel from its mode: staff → page, by ear → ear-known, the name → symbol, the diagram → diagram, memory → unaided', () => {
    expect(channelOfMode({ drill: d0, st: undefined, mode: 'staff' })).toBe('page-known');
    expect(channelOfMode({ drill: d0, st: undefined, mode: 'ear' })).toBe('ear-known');
    expect(channelOfMode({ drill: d0, st: undefined, mode: 'symbol' })).toBe('symbol');
    expect(channelOfMode({ drill: d0, st: undefined, mode: 'diagram' })).toBe('diagram');
    expect(channelOfMode({ drill: d0, st: undefined, mode: 'memory' })).toBe('unaided');
    // a reading family's first take stays a sight take
    const read = levelDrills(familyById('k-read')!.levels[0], 'fifths-up')[0];
    expect(channelOfMode({ drill: read, st: undefined, mode: 'staff' })).toBe('page-sight');
  });
  it('the rhythm view keeps the onsets on one line and drops the pitches, the key and the marks', () => {
    const r = rhythmDrill(d0);
    expect(new Set(r.notes.map((n) => n.pitch)).size).toBe(1);
    expect(r.keySig).toBe('C');
    expect(r.notes.every((n) => !n.finger)).toBe(true);
    expect(r.notes.map((n) => n.beat)).toEqual([...new Set(d0.notes.map((n) => Math.round(n.beat * 1000) / 1000))].sort((a, b) => a - b));
    // hands together in the same rhythm: ONE line (not a fake treble and bass)
    const ht = levelDrills(scales.levels.find((l) => levelDrills(l, 'fifths-up').some((d) => d.spec.hands === 'RL'))!, 'fifths-up').find((d) => d.spec.hands === 'RL')!;
    const rh = rhythmDrill(ht);
    expect(new Set(rh.notes.map((n) => n.hand))).toEqual(new Set(['R']));
    // different rhythms per hand: a line per hand, a held note cut at its hand's next onset
    const two = rhythmDrill({ ...d0, notes: [{ pitch: 60, beat: 0, dur: 4, hand: 'L' }, { pitch: 64, beat: 0, dur: 1, hand: 'R' }, { pitch: 65, beat: 1, dur: 1, hand: 'R' }, { pitch: 62, beat: 2, dur: 2, hand: 'L' }] } as Drill);
    expect(two.notes.filter((n) => n.hand === 'L').map((n) => n.dur)).toEqual([2, 2]);
    expect(two.notes.filter((n) => n.hand === 'R')).toHaveLength(2);
  });
  it('the fade gate (owner 2026-12-14, display only): a take aiming above the tempo the item closed at shows full notation', () => {
    const here = { [d0.itemId]: closedState(d0) };
    expect(staffFade({ drill: d0, items: here, targetBpm: 100 })).toBe('rhythm');
    expect(staffFade({ drill: d0, items: here, targetBpm: 100, takeBpm: 100 })).toBe('rhythm');
    expect(staffFade({ drill: d0, items: here, targetBpm: 100, takeBpm: 120 })).toBe('full');
    // above the target nothing hides: no memory take either
    expect(memoryOpenOf({ drill: d0, items: here, targetBpm: 100, takeBpm: 132 })).toBe(false);
    expect(aboveClosedTempo(undefined, 100)).toBe(false);
    expect(aboveClosedTempo(100.4, 100)).toBe(false);
  });
  it('in the fingers: closed items also passed from memory', () => {
    const a = closedState(d0), b = closedState(drillsL1[1], { channels: { unaided: { n: 2, clean: 1, best: 90 } } });
    expect(inFingersShare({ [a.itemId]: a, [b.itemId]: b })).toBe(0.5);
  });
});

describe('the daily sight dose and the level-test checks', () => {
  it('piano: a new reading exercise every day, in the key of the day, a level below the reading level', () => {
    const a = sightDrill({ instrument: 'piano', items: {}, order: 'fifths-up', key: 7, day: '2026-11-22' })!;
    const b = sightDrill({ instrument: 'piano', items: {}, order: 'fifths-up', key: 7, day: '2026-11-23' })!;
    expect(a.spec.family).toBe('k-read');
    expect(a.spec.key).toBe(7);
    expect(a.itemId).not.toBe(b.itemId);
    expect(JSON.stringify(a.notes)).not.toBe(JSON.stringify(b.notes));
    expect(a.title.en).toMatch(/^Sight dose/);
    // the level's own items are never the dose (it is new material)
    const lvIds = new Set(familyById('k-read')!.levels.flatMap((l) => levelDrills(l, 'fifths-up').map((d) => d.itemId)));
    expect(lvIds.has(a.itemId)).toBe(false);
  });
  it('kept for the day: the same item all day, done once played', () => {
    const o = { instrument: 'piano' as const, items: {} as Record<string, ItemState>, order: 'fifths-up' as const, key: 2, day: '2026-11-22' };
    const first = sightForToday(null, o)!;
    expect(first.keep).not.toBeNull();
    const again = sightForToday(first.keep, { ...o, items: { [first.drill.itemId]: closedState(first.drill) } })!;
    expect(again.drill.itemId).toBe(first.drill.itemId);
    expect(again.done).toBe(true);
    expect(again.keep).toBeNull();
    expect(sightForToday(first.keep, { ...o, day: '2026-11-23' })!.drill.itemId).not.toBe(first.drill.itemId);
  });
  it('guitar and bass: a reading item not played yet', () => {
    for (const inst of ['guitar', 'bass'] as const) {
      const d = sightDrill({ instrument: inst, items: {}, order: 'fifths-up', key: 0, day: '2026-11-22' });
      expect(d?.spec.family).toBe(inst === 'guitar' ? 'g-reading' : 'b-read');
    }
  });

});
