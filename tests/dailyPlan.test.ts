// docs/BUILD-DA-SLICE-1.md: the new daily workout's plan end to end on piano (the blocks Today shows and the run plays).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { keyMatrix, cellKey } from '../src/engine/drills/keyMatrix';
import type { ItemState } from '../src/engine/drills/types';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { canOffer } from '../src/engine/offer/gate';
import { SUB_AREAS } from '../src/engine/subAreas';
import { cellItem, daLearner, daOn, daPlan, practisedAxes } from '../src/ui/dailyPlan';

const DAY = '2026-11-30';
const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
const settings = (o: Partial<Settings> = {}) => ({ courseStart: { keys: { report: 'well' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } }, ...o }) as unknown as Settings;
const plan = (o: Partial<Parameters<typeof daPlan>[0]> = {}) => daPlan({ s: settings(), ds, items: {}, course: 'keys', day: DAY, T: 30, reviewsDue: 0, view, midi: true, input: true, cover: {}, ...o });

describe('daPlan (piano)', () => {
  it('on by default, off with the classic switch, on every course (Ear and drums since 2026-12-20)', () => {
    expect(daOn({}, 'keys')).toBe(true);
    expect(daOn({ dailyPlan: 'classic' }, 'keys')).toBe(false);
    expect(daOn({}, 'ear')).toBe(true);
    expect(daOn({}, 'drums')).toBe(true);
  });
  it('30 minutes, daily pace: the blocks sum to 30, in the session order, no game block, every cell through the gate', () => {
    const p = plan()!;
    expect(p).toBeTruthy();
    expect(p.pace).toMatchObject({ label: 'daily', sessions: 7, minutes: 30 });
    expect(p.blocks.reduce((n, b) => n + b.minutes, 0)).toBe(30);
    expect(p.blocks.some((b) => b.target.kind === 'game')).toBe(false);
    // SPEC-WARMUP (2026-12-18): no warm-up block on an instrument (every item's own first take is its warm-up)
    expect(p.blocks.some((b) => b.target.kind === 'rubato' || b.id === 'da-warm')).toBe(false);
    expect(p.blocks.every((b) => b.id.startsWith('da-'))).toBe(true);
    const fams = families('piano');
    const shape = keyMatrix(fams, 4, {}, { jazz: true, day: DAY, tracks: { tracks: ['jazz' as const], electives: [] } });
    const inShape = new Set(shape.map((c) => { const it = cellItem(c, 'piano', []); return it.kind === 'rung' ? it.levelId : ''; }));
    // owner 2026-12-20: every sub-area's ceiling is its own gate + the stretch (here the "well" self-report: gate 4 everywhere),
    // not the course tier: the plan offers each sub-area's frontier (level 5), and the check learner reads the same gates
    const gates = Object.fromEntries(SUB_AREAS.map((x) => [x.id, 4]));
    const { learner } = daLearner({ s: settings(), ds, items: {}, course: 'keys' }, { jazz: true, tier: 4, fams, inShape, gates });
    const cells = new Map(keyMatrix(fams, 4, {}, { jazz: true, day: DAY, tracks: { tracks: ['jazz' as const], electives: [] } }).map((c) => [cellKey(c), c]));
    for (const b of p.blocks)
      if (b.target.kind === 'rung' || (b.target.kind === 'rubato' && b.target.cells))
        for (const k of b.target.cells ?? []) {
          const c = cells.get(k);
          expect(c, k).toBeTruthy();
          expect(canOffer(cellItem(c!, 'piano', []), learner, { selector: 'da.coverage', mode: 'plan', course: 'keys', day: DAY }).ok, k).toBe(true);
        }
    expect(p.axes.length).toBeGreaterThanOrEqual(4);
  }, 90_000); // the first plan builds the cold key-matrix caches (~9-15 s alone, more under load)
  it('no input: nothing measurable is planned, the card says so', () => {
    const p = plan({ input: false, midi: false });
    expect(p === null || p.noInput).toBe(true);
  });
  it('3× pace at 20 minutes: below-minimum false; 1× at 15: below-minimum true', () => {
    expect(plan({ T: 20, s: settings({ pace: { keys: { label: '3x', sessions: 5, minutes: 20 } }, dailyMinutes: 20, practiceDays: 5 }) })!.below).toBe(false);
    expect(plan({ T: 15, s: settings({ pace: { keys: { label: '1x', sessions: 3, minutes: 15 } }, dailyMinutes: 15, practiceDays: 3 }) })!.below).toBe(true);
  });
  it('every length from 10 to 90 builds a plan that sums to T', () => {
    for (const T of [10, 15, 20, 25, 30, 45, 60, 90]) {
      const p = plan({ T, reviewsDue: 5 })!;
      expect(p.blocks.reduce((n, b) => n + b.minutes, 0), `T ${T}`).toBe(T);
    }
  });
  it('the week record: areas with a minute of practice', () => {
    expect(practisedAxes({ blocks: [{ id: 'da-harmony', target: { kind: 'rung', rung: 'x', group: 'major', axis: 'harmony', cells: [] }, minutes: 4 }, { id: 'da-improv', target: { kind: 'improv', mode: 'improv' }, minutes: 4 }], used: { 'da-harmony': 70000, 'da-improv': 30000 } })).toEqual(['harmony']);
  });
  it('items: a played (started) learner still gets a plan', () => {
    const items: Record<string, ItemState> = {};
    expect(plan({ items })).toBeTruthy();
  });
});
