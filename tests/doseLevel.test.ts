// Reviewer 2, 2026-12-24 (item 12): a player placed at Time Level 6 met 5 against 4 (k-rhythm-6, content level 9: past the whole
// ladder) in his first workout and again on day 2. The test's family start is a step NUMBER, one past the steps the placement
// proved in the order they are written; the dose served the step of that number. A step is now read by its content level against the
// learner's level in its sub-area (the kit: its area), in every family a dose or a family block serves.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { families, currentLevel } from '../src/engine/drills/plan';
import { contentTier } from '../src/engine/contentTier';
import { unitStarts } from '../src/engine/testUnits';
import { SUB_AREA, SUB_AREAS, subOf } from '../src/engine/subAreas';
import { daPlan, familyStepNow, type Ctx, type StepRoom } from '../src/ui/dailyPlan';
import { registerProgressStores } from '../src/ui/courseProgress';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import type { Settings } from '../src/storage/progress';
import type { PathView } from '../src/engine/path';

vi.setConfig({ testTimeout: 300_000 });
const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
beforeEach(() => mem.clear());
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const starts = (course: 'keys' | 'drums', family: string, level: number) => unitStarts(course, { units: [{ level, families: [family], how: 'own' }] }) as Record<string, number>;
const at = (level: number): StepRoom => () => ({ level, top: level + 1 });

describe('the start behind the fault', () => {
  it('Time placed at Level 6: the family start is step 6, whose content level is 9', () => {
    const f = families('piano').find((x) => x.id === 'k-rhythm')!;
    const s = starts('keys', 'k-rhythm', 6)['k-rhythm'];
    expect(s).toBe(6);
    expect(currentLevel(f, {}, 'fifths-up', s).id).toBe('k-rhythm-6');
    expect(contentTier('k-rhythm-6')).toBe(9);
    const now = familyStepNow(f, {}, 'fifths-up', s, at(6))!;
    expect(contentTier(now.id)).toBeLessThanOrEqual(7);
    expect(contentTier(now.id)).toBeGreaterThanOrEqual(6);
  });
});

describe('no family step above what is open to the learner', () => {
  it('every dose family of the piano and every family of the kit, Levels 0 to 8, right after a placement', () => {
    let changed = 0;
    let offers = 0;
    let none = 0;
    for (const [inst, course] of [['piano', 'keys'], ['drums', 'drums']] as const)
      for (const f of families(inst).filter((x) => inst === 'drums' || x.id === 'k-rhythm' || x.id === 'control'))
        for (let L = 0; L <= 8; L++) {
          const s = starts(course, f.id, L)[f.id];
          const was = currentLevel(f, {}, 'fifths-up', s);
          const now = familyStepNow(f, {}, 'fifths-up', s, at(L));
          offers++;
          if (!now) none++;
          if (now?.id !== was.id) changed++;
          if (now) expect(contentTier(now.id) ?? 0, `${f.id} at Level ${L}: ${now.id}`).toBeLessThanOrEqual(L + 1);
          else expect(f.levels.every((l) => (contentTier(l.id) ?? 0) > L + 1), `${f.id} at Level ${L}`).toBe(true);
        }
    expect(offers).toBeGreaterThan(200);
    expect(changed).toBeGreaterThan(none);
  });
});

describe('the workout after a test', () => {
  it('piano, everything placed at Levels 3 to 8: the Time and Touch doses open within one level of the player, on day 1 and day 2', () => {
    for (const level of [3, 4, 5, 6, 7, 8]) {
      const areas = ['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv', 'byear', 'reading'];
      const rows = mergeAxisRows({}, axisStoreRow('keys', { placedTier: Object.fromEntries(areas.map((a) => [a, { t: level, src: 'test', at: '2026-12-01T10:00:00.000Z', subs: Object.fromEntries(SUB_AREAS.filter((s) => s.area === a).map((s) => [s.id, level])) }])) } as never)) as never;
      registerProgressStores({ axis: axisReaders(rows), earTrials: axisReaders(rows), earRounds: axisReaders(rows), levelUps: axisReaders(rows), improv: axisReaders(rows), track: 'jazz', tracks: ['jazz'] } as never);
      const st = { ...starts('keys', 'k-rhythm', level), ...starts('keys', 'control', level) };
      let doses = 0;
      for (const day of ['2026-12-24', '2026-12-25']) {
        const plan = daPlan({ s: { courseStart: { keys: {} }, drillStart: {}, courseTracks: { keys: { tracks: ['jazz'], electives: [] } } } as unknown as Settings, ds: { instrument: 'piano', keyOrder: 'fifths-up' }, items: {}, course: 'keys', day, T: 60, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, starts: st } as unknown as Ctx)!;
        for (const b of plan.blocks) {
          const t = b.target;
          if (t.kind !== 'family' || !t.levels) continue;
          doses++;
          const open = t.levels[t.levels.length - 1];
          expect(subOf(open), open).toBeDefined();
          // a Touch dose holds Touch steps only (two steps of its family are reading)
          for (const id of t.levels) expect(SUB_AREA[subOf(id)!].area, id).toBe(t.axis);
          for (const id of t.levels) expect(contentTier(id)!, `Level ${level}, ${day}: ${b.id} ${id}`).toBeLessThanOrEqual(level + 1);
          expect(contentTier(open)!, `Level ${level}: ${b.id} opens on ${open}`).toBeGreaterThanOrEqual(level - 2);
        }
      }
      expect(doses, `Level ${level}`).toBeGreaterThan(0);
    }
  });
  it('a new drummer is offered no family that starts at Level 7', () => {
    registerProgressStores({ axis: axisReaders({}), earTrials: axisReaders({}), earRounds: axisReaders({}), levelUps: axisReaders({}), improv: axisReaders({}) } as never);
    for (const day of ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) {
      const plan = daPlan({ s: { courseStart: { drums: { report: 'new' } }, drillStart: {} } as unknown as Settings, ds: { instrument: 'drums', keyOrder: 'fifths-up' }, items: {}, course: 'drums', day, T: 45, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, starts: {} } as unknown as Ctx)!;
      const ids = plan.blocks.flatMap((b) => (b.target.kind === 'family' ? (b.target.levels ?? []) : []));
      expect(ids.length).toBeGreaterThan(2);
      for (const id of ids) expect(contentTier(id)!, id).toBeLessThanOrEqual(1);
    }
  });
});
