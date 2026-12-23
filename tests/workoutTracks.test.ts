// Owner 2026-12-22 (piano audit #6, #17): the daily workout serves only the learner's own tracks. A jazz-only learner got the
// classical I–IV–V–I in 15 of 25 sessions, a classical-only one ii–V–I. The one step rule (tracks.ts stepInTracks) is
// applied once, inside the key matrix every planner reads. The jazz scales are jazz; nothing already passed disappears.
import { describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { cellKey, keyMatrix, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { families, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import type { ItemState } from '../src/engine/drills/types';
import { buildKeyIndex, ladderRungs, laterRungs, narrowKeyIndex } from '../src/engine/drills/keyIndex';
import type { TrackId } from '../src/engine/styles';
import { STEP_SUB } from '../src/engine/subAreas';
import { itemInTrack, levelsInTracks, stepInTracks, stepTrackTag } from '../src/engine/tracks';
import { keptSteps } from '../src/engine/practice/keptSteps';
import { subTree } from '../src/engine/practice/subTree';
import { contentAt, keyNeedsHands, requiredKeys } from '../src/engine/practice/keyState';
import { keyId } from '../src/engine/practice/keySets';
import { gapTarget } from '../src/engine/practice/keyGaps';
import { testUnits } from '../src/engine/testUnits';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import { lickPool } from '../src/engine/vocab';
import { daPlan, type Ctx } from '../src/ui/dailyPlan';
import { matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import { placedAt, register, settingsOf } from './placedLib';
import { DS, earnedItems, S } from './frontierLib';

vi.setConfig({ testTimeout: 900_000 });
const P = families('piano');
const VIEW = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null };
const day = (i: number) => new Date(Date.UTC(2026, 11, 1 + i, 12)).toISOString().slice(0, 10);
const idOf = (rung: string) => rung.replace(/^[^:]*:/, '');
/** The step a served rung counts as: a Harris view of a shared step is a Harris scale. */
const stepOf = (rung: string) => (rung.startsWith('harris:') ? 'harris-1' : idOf(rung));

/** 25 daily workouts; what each serves is played (an unfinished clean take at the start tempo), so the plans rotate. */
function sessions(track: TrackId, placed: number | 'bit' | null, n = 25): { served: string[]; perDay: number[] } {
  const l = { rows: typeof placed === 'number' ? placedAt(placed) : {}, tracks: [track as 'jazz'], items: {} as Record<string, ItemState> };
  register(l);
  const s = settingsOf(l, placed === 'bit' ? ({ ...S, courseStart: { keys: { report: 'bit' } } } as never) : S);
  const served: string[] = [];
  const perDay: number[] = [];
  for (let i = 0; i < n; i++) {
    const d = day(i);
    const plan = daPlan({ s, ds: DS, items: l.items, course: 'keys', day: d, T: 30, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, starts: {} } as unknown as Ctx);
    const before = served.length;
    const cells = new Map<string, MatrixCell>(keyMatrix(P, matrixTierOf(s, DS, l.items, {}), l.items, { jazz: inJazz(s, 'keys'), day: d, instrument: 'piano', licks: lickPool(l.items, undefined), gates: pianoGatesOf(s, DS, l.items, {}, Date.parse(`${d}T12:00:00Z`)), tracks: planRecordOf(s, 'keys') }).map((c) => [cellKey(c), c]));
    for (const b of plan?.blocks ?? []) {
      const t = b.target as { kind: string; cells?: string[]; levels?: string[] };
      for (const id of t.levels ?? []) served.push(id);
      for (const k of t.cells ?? []) {
        served.push(stepOf(k.split(':').slice(2).join(':')));
        const c = cells.get(k);
        for (const dr of c ? levelDrills(c.level, 'fifths-up') : []) l.items[dr.itemId] = { ...(l.items[dr.itemId] ?? newItem(dr)), takes: 2, last: `${d}T10:00:00Z`, cleanBpm: dr.startBpm, history: [{ at: `${d}T10:00:00Z`, bpm: dr.startBpm, cv: 0 }] };
      }
    }
    perDay.push(served.length - before);
  }
  return { served, perDay };
}

describe('25 daily workouts of a one-track learner hold no drill of the other track', () => {
  for (const track of ['jazz', 'classical'] as TrackId[])
    for (const placed of [null, 'bit', 3] as const)
      it(`${track} only, ${placed === null ? 'nothing placed' : placed === 'bit' ? 'says "plays a bit"' : `placed ${placed}`}`, () => {
        const { served, perDay } = sessions(track, placed);
        expect(perDay.every((n) => n > 0), `every session has drills: ${perDay.join(' ')}`).toBe(true);
        expect([...new Set(served.filter((id) => !stepInTracks(id, [track])))]).toEqual([]);
        // a library lick is jazz material
        if (track === 'classical') expect(served.filter((id) => id.startsWith('lick-'))).toEqual([]);
      });
});

describe('the matrix', () => {
  const all = (tracks: TrackId[] | null, items: Record<string, ItemState> = {}, tier = 4) => keyMatrix(P, tier, items, { jazz: true, day: '2026-12-22', instrument: 'piano', ...(tracks ? { tracks: { tracks, electives: [] } } : {}) });
  it('one track: no cell of the other; both tracks and no record: every cell', () => {
    for (const tier of [0, 1, 4, 6]) expect(all(['jazz', 'classical'], {}, tier).map(cellKey)).toEqual(all(['classical', 'jazz'], {}, tier).map(cellKey));
    // (cadences-1 is shared since 2026-12-23, owner; cadences-3 is the first classical cadence cell)
    expect(all(['jazz'], {}, 1).some((c) => c.rung === 'cadences-1')).toBe(true);
    expect(all(['jazz', 'classical'], {}, 4).some((c) => c.rung === 'cadences-3')).toBe(true);
    expect(all(['jazz'], {}, 4).some((c) => c.rung === 'cadences-3')).toBe(false);
    for (const t of ['jazz', 'classical'] as TrackId[]) {
      const one = all([t]);
      expect(one.filter((c) => !stepInTracks(stepOf(c.rung), [t])).map(cellKey)).toEqual([]);
      expect(one.length).toBeGreaterThan(50);
    }
  });
  it('a closed cell of the other track stays listed and counted, and is never due; an open one is no cell', () => {
    const items = earnedItems('scales', 4);
    const closed = all(['classical'], items, 4).filter((c) => !stepInTracks(stepOf(c.rung), ['classical']));
    expect(closed.length).toBeGreaterThan(0);
    for (const c of closed) {
      expect(c.need.s, cellKey(c)).toBe(2);
      expect(c.need.due, cellKey(c)).toBeUndefined();
    }
  });
});

describe('the jazz scales are jazz (owner 2026-12-22)', () => {
  const JAZZ_SCALES = ['harris-1', 'harris-25', 'harris-26', 'jazz-3', 'jazz-5', 'scales-12', 'scales-29', 'scales-30', 'scales-31', 'scales-34', 'scales-38', 'scales-39', 'scales-40', 'k-modes-3', 'k-modes-4', 'k-mmhm-3', 'k-mmhm-6', 'k-mmhm-22'];
  it('tagged jazz, still a pass in both tracks', () => {
    for (const id of JAZZ_SCALES) {
      expect(stepTrackTag(id), id).toBe('jazz');
      expect(STEP_SUB[id], id).toBe('scales');
      expect(itemInTrack(id, 'classical'), id).toBe(true);
      expect(itemInTrack(id, 'jazz'), id).toBe(true);
    }
  });
  it('a classical-only learner is asked nothing only a jazz scale offers: every level keeps its keys, and each key a step of theirs', () => {
    for (let L = 0; L <= 8; L++) {
      expect(requiredKeys('scales', L, 'only:classical').map(keyId), `L${L}`).toEqual(requiredKeys('scales', L).map(keyId));
      expect(contentAt('scales', L, 'only:classical').every((s) => stepInTracks(s.id, ['classical']))).toBe(true);
      for (const k of requiredKeys('scales', L, 'only:classical'))
        for (const hand of [undefined, ...keyNeedsHands('scales', k, L, 'only:classical')]) {
          const t = gapTarget('scales', L, k, hand, 'only:classical');
          expect(t && stepInTracks(t.levelId, ['classical']), `L${L} ${keyId(k)} ${hand ?? ''}`).toBe(true);
        }
      // two tracks: the shared sub-area is read whole, the same in each
      expect(contentAt('scales', L, 'classical')).toEqual(contentAt('scales', L, 'jazz'));
    }
  });
  it('the level test asks a classical-only learner none of them; with both tracks nothing changes', () => {
    const ids = (tracks: TrackId[]) => testUnits('keys', { tracks }).filter((u) => u.sub === 'scales').flatMap((u) => u.steps.map((s) => s.id));
    expect(ids(['classical']).filter((id) => !stepInTracks(id, ['classical']))).toEqual([]);
    expect(ids(['classical', 'jazz'])).toContain('harris-1');
  });
  it('a passed one stays visible: By topic, the family’s list and the key page keep it; an unpassed one leaves', () => {
    const items = earnedItems('scales', 4); // holds harris-1 and jazz-3, passed in every key
    const kept = keptSteps(items, ['classical']);
    expect(kept.has('harris-1') && kept.has('jazz-3')).toBe(true);
    expect(keptSteps({}, ['classical']).size).toBe(0);
    expect(keptSteps(items, ['classical', 'jazz']).size).toBe(0);
    const steps = (k?: ReadonlySet<string>) => subTree(P, ['classical'], k)!.areas.flatMap((a) => a.subs.flatMap((s) => s.exercises.flatMap((e) => e.steps.map((x) => x.id))));
    expect(steps(kept)).toContain('harris-1');
    expect(steps(kept)).not.toContain('harris-25');
    expect(steps()).not.toContain('harris-1');
    const fam = P.find((f) => f.id === 'harris')!;
    expect(levelsInTracks(fam.levels, ['classical'], kept).map((l) => l.id)).toContain('harris-1');
    const page = (k?: ReadonlySet<string>) => JSON.stringify(Object.values(narrowKeyIndex(buildKeyIndex(P, 'difficulty'), ['classical'], k).pages[0].major).flatMap((es) => (es ?? []).map((e) => e.level.id)));
    expect(page(kept)).toContain('"harris-1"');
    expect(page()).not.toContain('"harris-1"');
  });
  it('the ladder rungs the matrix reads: each Harris view is held by its own tag', () => {
    const views = [...ladderRungs('major', 'piano'), ...laterRungs('major', 'piano')].filter((r) => r.tag === 'harris');
    expect(views.length).toBeGreaterThan(0);
  });
});
