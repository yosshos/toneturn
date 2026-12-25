// A hostile first-year beginner's review, 2026-12-24 (item 3). "Too hard" stored minutes 0 and a rating of −50 the daily
// plan never read: now the next plan of the sub-area comes from one step easier (the level below, else the simplest exercise),
// until two clean takes there, and the tap is answered in one line; "Too easy" the same, one step harder.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { blockUnits, daPlan, type Ctx } from '../src/ui/dailyPlan';
import { cellLoad, formCell } from '../src/ui/todayTech';
import { registerProgressStores } from '../src/ui/courseProgress';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { SUB_AREAS, STEP_SUB } from '../src/engine/subAreas';
import { contentTier } from '../src/engine/contentTier';
import { families, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { feedbackNudge } from '../src/engine/workout2';
import { activeSteps, stepLine, stepsOf, withSteps, type PlanStepStore } from '../src/engine/practice/planStep';
import { sightDrill } from '../src/engine/channelPlan';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';
import type { Settings } from '../src/storage/progress';
import type { PathView } from '../src/engine/path';

const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear() });
beforeEach(() => mem.clear());

const DS = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const AREAS = ['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv', 'byear', 'reading'];
const DAY = '2026-12-24';
const AT = `${DAY}T10:00:00.000Z`;
const place = (level: number): Record<string, unknown> =>
  !level ? {} : ((mergeAxisRows({}, axisStoreRow('keys', { placedTier: Object.fromEntries(AREAS.map((a) => [a, { t: level, src: 'test', at: '2026-11-19T10:00:00.000Z', subs: Object.fromEntries(SUB_AREAS.filter((s) => s.area === a).map((s) => [s.id, level])) }])) } as never)) ?? {}) as Record<string, unknown>);
const settings = (planStep?: PlanStepStore): Settings => ({ courseStart: { keys: {} }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } }, ...(planStep ? { planStep } : {}) }) as unknown as Settings;
const stepOf = (k: string): string => k.split(':').slice(2).join(':').replace(/^.*:/, '');
let forms: Record<string, string> = {};
function planned(level: number, planStep?: PlanStepStore, items: Record<string, ItemState> = {}, day = '2026-12-25'): Map<string, string[]> {
  forms = {};
  const rows = place(level);
  registerProgressStores({ axis: axisReaders(rows as never), earTrials: axisReaders(rows as never), earRounds: axisReaders(rows as never), levelUps: axisReaders(rows as never), improv: axisReaders(rows as never), track: 'jazz', tracks: ['jazz'] } as never);
  const plan = daPlan({ s: settings(planStep), ds: DS, items, course: 'keys', day, T: 60, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, starts: {} } as unknown as Ctx)!;
  const out = new Map<string, string[]>();
  for (const b of plan.blocks) {
    const t = b.target as { kind: string; cells?: string[]; reserve?: string[]; form?: Record<string, string> };
    if (t.kind !== 'rung') continue;
    for (const [k, f] of Object.entries(t.form ?? {})) forms[stepOf(k)] = f;
    for (const k of [...(t.cells ?? []), ...(t.reserve ?? [])]) {
      const sub = STEP_SUB[stepOf(k)];
      if (sub) out.set(sub, [...(out.get(sub) ?? []), stepOf(k)]);
    }
  }
  return out;
}
const stepOn = (sub: string, d: -1 | 1): PlanStepStore => ({ keys: { steps: { [sub]: { d, at: AT } } } });
const drillsOf = (step: string): Drill[] => {
  const lv = families('piano').flatMap((f) => f.levels).find((l) => l.id === step)!;
  return levelDrills(lv, 'fifths-up').filter((d) => d.spec.key === 0);
};
const free = (d: Drill, verdict: 'clean' | 'not', at: string, st?: ItemState): ItemState => withStageTake(st ?? newItem(d), 'free', { verdict } as TakeMetrics, at);
const load = (step: string) => cellLoad({ level: { ...families('piano').flatMap((f) => f.levels).find((l) => l.id === step)!, keys: [0] } } as never);
const top = (xs: string[]) => Math.max(...xs.map((x) => contentTier(x)!));

// (whole plans at six levels: over 30 s on a loaded machine)
vi.setConfig({ testTimeout: 300_000 });
describe('"Too hard": the next plan of the sub-area is one step easier', () => {
  for (const level of [0, 1, 3, 5])
    it(`Level ${level}: every planned sub-area`, () => {
      const plain = planned(level);
      expect(plain.size).toBeGreaterThan(1);
      for (const [sub, steps] of plain) {
        const eased = planned(level, stepOn(sub, -1)).get(sub);
        // (it is still planned, or its minutes went to the next area; never at the same difficulty)
        if (!eased) continue;
        // a lower level, or the one simplest exercise in its basic form
        const easier = top(eased) < top(steps) || (new Set(eased).size === 1 && forms[eased[0]] === 'basic' && load(eased[0]) <= Math.min(...steps.map(load)));
        expect(easier, `${sub}: ${steps} -> ${eased}`).toBe(true);
      }
    });
  it('the basic form is the exercise\'s lightest item: one hand where it has one, the fewest notes', () => {
    const cell = (step: string) => ({ level: { ...families('piano').flatMap((f) => f.levels).find((l) => l.id === step)!, keys: [0] } }) as never;
    for (const step of ['scales-1', 'k-sharm-7', 'arpeggios-1', 'fingers-1', 'cadences-1']) {
      const b = formCell(cell(step), 'basic');
      expect(b.level.specs, step).toHaveLength(1);
      expect(cellLoad(b)).toBe(load(step));
      expect(cellLoad(formCell(cell(step), 'full'))).toBeGreaterThanOrEqual(cellLoad(b));
    }
    expect((formCell(cell('arpeggios-1'), 'basic').level.specs[0] as { octaves?: number }).octaves).toBe(1);
  });
  it('lasts until two clean takes there, then the ordinary plan is back', () => {
    const [d1, d2] = [...drillsOf('scales-1'), ...drillsOf('k-sharm-3')];
    const store = stepOn('scales', -1);
    const now = Date.parse('2026-12-25T20:00:00Z');
    let items: Record<string, ItemState> = { [d1.itemId]: free(d1, 'clean', '2026-12-24T09:00:00.000Z') };
    // (a clean take before the tap does not count)
    expect(activeSteps(store, 'keys', items, now)).toEqual({ scales: -1 });
    items = { ...items, [d1.itemId]: free(d1, 'clean', '2026-12-25T09:00:00.000Z', items[d1.itemId]) };
    expect(activeSteps(store, 'keys', items, now)).toEqual({ scales: -1 });
    items = { ...items, [d2.itemId]: free(d2, 'not', '2026-12-25T09:05:00.000Z') };
    expect(activeSteps(store, 'keys', items, now)).toEqual({ scales: -1 });
    items = { ...items, [d2.itemId]: free(d2, 'clean', '2026-12-25T09:10:00.000Z', items[d2.itemId]) };
    expect(activeSteps(store, 'keys', items, now)).toEqual({});
  });
  it('is about the sub-areas that went badly that day; a missed hand of scales, a good arpeggio', () => {
    const s = drillsOf('scales-1')[0];
    const a = drillsOf('arpeggios-1')[0];
    const items = { [s.itemId]: free(s, 'not', AT), [a.itemId]: free(a, 'clean', AT) };
    expect(Object.keys(stepsOf('hard', { course: 'keys', items, day: DAY, planned: ['lines'], at: AT }).steps)).toEqual(['scales']);
    expect(Object.keys(stepsOf('easy', { course: 'keys', items, day: DAY, planned: ['lines'], at: AT }).steps)).toEqual(['arpeggios']);
    // nothing played: every unit the workout planned
    expect(Object.keys(stepsOf('hard', { course: 'keys', items: {}, day: DAY, planned: ['lines', 'connect'], at: AT }).steps)).toEqual(['lines', 'connect']);
  });
  it('Sight-reading: one level below, never the step up, the shortest excerpt', () => {
    const o = { instrument: 'piano' as const, items: {}, order: 'fifths-up' as const, tier: 1, key: null };
    for (let i = 0; i < 9; i++) {
      const day = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
      const plain = sightDrill({ ...o, day })!;
      const eased = sightDrill({ ...o, day, step: -1 })!;
      expect(eased.spec.key, day).toBe(0);
      expect(eased.notes.length, day).toBeLessThanOrEqual(plain.notes.length);
    }
  });
});

describe('"Too easy": one step harder, the same way', () => {
  it('Levels 0 to 5: the sub-area is planned from its hardest open level, one above the ordinary plan where there is one', () => {
    let rose = 0;
    for (const level of [0, 1, 3, 5])
      for (const [sub, steps] of planned(level)) {
        const got = planned(level, stepOn(sub, 1)).get(sub);
        if (!got) continue;
        expect(Math.min(...got.map((x) => contentTier(x)!)), `${sub} at ${level}`).toBeGreaterThanOrEqual(Math.min(...steps.map((x) => contentTier(x)!)));
        if (top(got) > top(steps)) rose++;
      }
    expect(rose).toBeGreaterThan(5);
  });
});

describe('the workout plays what the plan chose', () => {
  it('the run reads the same steps: the raised window and the basic form reach the takes, and the tap is saved and answered', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/projectionInput\(s, ds, items, startsNow\(\), activeSteps\(/);
    expect(app).toMatch(/formCell\(c, tg\.form\?\.\[cellKey\(c\)\]\)/);
    expect(app).toMatch(/planStep: withSteps\([\s\S]{0,200}return stepLine\(/);
  });
});

describe('the tap is answered', () => {
  it('in one short line that says what changes, in both languages', () => {
    expect(stepLine('keys', 'hard', ['scales']).en).toBe('Next time: easier in Scales, until two clean takes.');
    expect(stepLine('keys', 'hard', ['scales', 'reading', 'lines']).he).toBe('בפעם הבאה קל יותר: \u2068Scales\u2069, \u2068Sight-reading\u2069 ועוד 1, עד שני טייקים נקיים.');
    expect(stepLine('keys', 'easy', ['scales', 'arpeggios']).en).toBe('Next time: harder in Scales and Arpeggios, until two clean takes. 5 minutes more.');
    expect(stepLine('keys', 'easy', ['scales']).he).toBe('בפעם הבאה קשה יותר: \u2068Scales\u2069, עד שני טייקים נקיים. 5 דקות יותר.');
    expect(stepLine('ear', 'easy', []).en).toBe('Next time: harder, for three days. 5 minutes more.');
    // the line says the minutes the answer really adds or takes
    for (const f of ['easy', 'right', 'hard', 'long'] as const) expect(/5 minutes/.test(stepLine('keys', f, ['scales']).en), f).toBe(feedbackNudge(f).delta !== 0);
    expect(stepLine('ear', 'hard', []).en).toBe('Next time: easier, for three days.');
    for (const f of ['easy', 'right', 'hard', 'long'] as const) for (const l of ['en', 'he'] as const) expect(stepLine('keys', f, ['scales', 'build'])[l].length).toBeLessThan(90);
  });
  it('a changed answer replaces the day\'s first one', () => {
    const hard = withSteps(undefined, 'keys', { steps: { scales: { d: -1, at: AT }, lines: { d: -1, at: AT } }, said: { f: 'hard', at: AT } }, DAY);
    expect(Object.keys(withSteps(hard, 'keys', null, DAY).keys!.steps)).toEqual([]);
    expect(withSteps(hard, 'keys', { steps: { lines: { d: 1, at: '2026-12-26T10:00:00.000Z' } } }, '2026-12-26').keys!.steps).toMatchObject({ scales: { d: -1 }, lines: { d: 1 } });
  });
  it('a planned block names its units', () => {
    expect(blockUnits({ id: 'da-technique', minutes: 9, target: { kind: 'rung', rung: 'scales-1', group: 'major', axis: 'technique', cells: ['major:0:scales-1', 'major:0:arpeggios-1'] } } as never)).toEqual(['scales', 'arpeggios']);
    expect(blockUnits({ id: 'da-review', minutes: 3, target: { kind: 'warmup' } } as never)).toEqual([]);
  });
});
