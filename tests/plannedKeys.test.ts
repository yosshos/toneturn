// A hostile first-year beginner's review, 2026-12-24 (items 1 and 2): what the plan, the workout and the coach choose for the
// player stays inside the keys of his level (practice/keySets.ts, practice/plannedKeys.ts) — a Level 0 player was planned
// B♭ and B major — every key of the set comes round, equal keys go in the order of the key ladder, and the reading dose is
// never more than one level above him.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { daPlan, type Ctx } from '../src/ui/dailyPlan';
import { dayKeyIfKept, ensureDayKey, todayTech } from '../src/ui/todayTech';
import { registerProgressStores } from '../src/ui/courseProgress';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { SUB_AREAS, STEP_SUB, type PianoSubId } from '../src/engine/subAreas';
import { keyId, keySet } from '../src/engine/practice/keySets';
import { plannedKeyLevel, plannedKeys } from '../src/engine/practice/plannedKeys';
import { contentTier } from '../src/engine/contentTier';
import { families, specDrills } from '../src/engine/drills/plan';
import { sightDrill, sightLevelOf } from '../src/engine/channelPlan';
import { newItem } from '../src/engine/drills/ladder';
import { pickBudget } from '../src/engine/drills/select';
import { coachStart } from '../src/engine/drills/coach';
import type { Drill, ItemState } from '../src/engine/drills/types';
import type { Settings } from '../src/storage/progress';
import type { PathView } from '../src/engine/path';

vi.setConfig({ testTimeout: 900_000 });
const DS = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const settings = (main: 'jazz' | 'classical'): Settings => ({ courseStart: { keys: {} }, drillStart: {}, styleFocus: { keys: { main, also: [] } } }) as unknown as Settings;
const dayOf = (i: number): string => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
const AREAS = ['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv', 'byear', 'reading'];
const stepOf = (rung: string): string => rung.slice(rung.indexOf(':') + 1);

function place(level: number): Record<string, unknown> {
  if (!level) return {};
  const subs = Object.fromEntries(SUB_AREAS.map((s) => [s.id, level]));
  const placed = axisStoreRow('keys', { placedTier: Object.fromEntries(AREAS.map((a) => [a, { t: level, src: 'test', at: '2026-11-19T10:00:00.000Z', subs: Object.fromEntries(SUB_AREAS.filter((s) => s.area === a).map((s) => [s.id, subs[s.id]])) }])) } as never);
  return (mergeAxisRows({}, placed) ?? {}) as Record<string, unknown>;
}
/** One clean take on an item (the learner plays what the plan serves). */
function play(items: Record<string, ItemState>, d: Drill, day: string): void {
  const st = items[d.itemId] ?? newItem(d);
  const at = `${day}T10:00:00Z`;
  items[d.itemId] = { ...st, takes: st.takes + 1, last: at, cleanBpm: Math.max(st.cleanBpm, d.startBpm), history: [...st.history, { at, bpm: d.startBpm, cv: 0 }].slice(-20) };
}
const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear() });
beforeEach(() => mem.clear());

interface Planned { sub: PianoSubId; step: string; pc: number; minor: boolean; day: number }
/** 30 days of the real plan, every planned cell (and the reading dose) played the same day. */
function thirtyDays(level: number, main: 'jazz' | 'classical', T = 30): { planned: Planned[]; gate: number } {
  const rows = place(level);
  registerProgressStores({ axis: axisReaders(rows as never), earTrials: axisReaders(rows as never), earRounds: axisReaders(rows as never), levelUps: axisReaders(rows as never), improv: axisReaders(rows as never), track: main, tracks: [main] } as never);
  const items: Record<string, ItemState> = {};
  const s = settings(main);
  const planned: Planned[] = [];
  const P = families('piano');
  for (let i = 0; i < 30; i++) {
    const day = dayOf(i);
    ensureDayKey(s, DS, items, day, {});
    const plan = daPlan({ s, ds: DS, items, course: 'keys', day, T, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, starts: {} } as unknown as Ctx);
    for (const b of plan?.blocks ?? []) {
      const t = b.target as { kind: string; cells?: string[]; reserve?: string[]; sight?: boolean };
      if (t.kind === 'rung')
        for (const k of [...(t.cells ?? []), ...(t.reserve ?? [])]) {
          const [g, root, ...r] = k.split(':');
          const step = stepOf(r.join(':'));
          const sub = STEP_SUB[step] as PianoSubId | undefined;
          if (!sub) continue;
          planned.push({ sub, step, pc: Number(root), minor: g === 'minor', day: i });
          if (!(t.cells ?? []).includes(k)) continue;
          const fam = P.find((f) => f.levels.some((l) => l.id === step));
          const lv = fam?.levels.find((l) => l.id === step);
          const pc = r[0] === 'aeolian' ? (Number(root) + 9) % 12 : Number(root);
          if (lv) for (const [n] of lv.specs.entries()) for (const d of specDrills(lv, n, 'fifths-up')) if (d.spec.key === pc) play(items, d, day);
        }
      if (t.kind === 'family' && t.sight) {
        const o = { instrument: 'piano' as const, items, order: 'fifths-up' as const, tier: level || null, key: dayKeyIfKept('piano', `${day}T12:00:00`)?.root ?? null, day };
        const d = sightDrill(o);
        if (d) {
          planned.push({ sub: 'reading', step: sightLevelOf(o)!.id, pc: d.spec.key, minor: !!(d.spec as { minor?: boolean }).minor, day: i });
          play(items, d, day);
        }
      }
    }
  }
  return { planned, gate: level };
}

describe('the keys the plan chooses are the keys of the level', () => {
  for (const main of ['jazz', 'classical'] as const)
    for (let level = 0; level <= 8; level++)
      it(`${main}, Level ${level}, days 1 to 30`, () => {
        const { planned } = thirtyDays(level, main);
        expect(planned.length).toBeGreaterThan(30);
        for (const p of planned) {
          const L = p.sub === 'reading' ? level + 1 : plannedKeyLevel(p.step, contentTier(p.step)!, level);
          const set = p.sub === 'reading' ? keySet('reading', L, p.minor ? 'minor' : 'major') : plannedKeys(p.step, p.minor, level);
          if (set) expect(set, `day ${p.day + 1} ${p.sub} ${p.step} ${keyId(p)} at Level ${level}`).toContain(p.pc);
          // never past the level after his own (an empty level skipped: the next one with content)
          if (level === 0) expect(p.minor ? [2, 9] : [0, 7, 5], `${p.sub} ${p.step} at Level 0`).toContain(p.pc);
        }
      });

  it('a new player: every key of the set comes round, in the order of the ladder', () => {
    for (const main of ['jazz', 'classical'] as const) {
      const { planned } = thirtyDays(0, main);
      for (const sub of new Set(planned.map((p) => p.sub))) {
        const got = planned.filter((p) => p.sub === sub && !p.minor);
        // (each new exercise of a sub-area opens in C: one met only a few times in the month has not turned through its keys yet)
        if (got.length < 9) continue;
        const want = new Set(got.flatMap((p) => (sub === 'reading' ? keySet('reading', 1) : (plannedKeys(p.step, false, 0) ?? []))));
        for (const k of want) expect(got.map((p) => p.pc), `${main} ${sub}: ${k}`).toContain(k);
        if (want.size) expect(got[0].pc, `${main} ${sub} opens in C`).toBe(0);
      }
    }
  });

  it('equal keys of one exercise go in the order of the key ladder, never by the text of the id', () => {
    const c = (pc: number, keyRank: number) => ({ id: `major:${pc}:x`, group: 'x', order: 1, gap: 1, last: '', week: 0, ready: true, minutes: 1, keyRank });
    expect(pickBudget([c(10, 5), c(2, 3), c(7, 1), c(0, 0)] as never, 4, '2026-12-24', 9)).toEqual(['major:0:x', 'major:7:x', 'major:2:x', 'major:10:x']);
  });

  it('the technique screen\'s part of today and the key of the week choose from the same set', () => {
    registerProgressStores({ axis: axisReaders({}), earTrials: axisReaders({}), earRounds: axisReaders({}), levelUps: axisReaders({}), improv: axisReaders({}), track: 'jazz', tracks: ['jazz'] } as never);
    for (let w = 0; w < 6; w++) {
      const day = dayOf(w * 7);
      const items: Record<string, ItemState> = {};
      const wk = ensureDayKey(settings('jazz'), DS, items, day, {})!;
      expect([0, 7, 5]).toContain(wk.root);
      const t = todayTech({ settings: settings('jazz'), starts: {}, ds: DS, items, minutes: 40, day })!;
      for (const p of [...t.plan, ...(t.reserve ?? [])]) {
        const set = plannedKeys(stepOf(p.cell.rung), p.cell.group === 'minor', 0);
        if (set) expect(set, `${p.cell.rung} ${p.cell.root}`).toContain(p.cell.root);
      }
    }
  });

  it('By topic: the coach\'s keys are the level\'s; the player\'s own key leads as before', () => {
    const fam = families('piano').find((f) => f.id === 'scales')!;
    const c = coachStart(fam, {}, 'fifths-up', Date.parse('2026-12-24T10:00:00Z'), { spiral: true, noProbe: true, subW: { scales: 0 } as never });
    const set = plannedKeys(c.steps[c.step], false, 0)!;
    expect(c.keys.length).toBeGreaterThan(1);
    for (const k of c.keys) expect(set).toContain(k);
    const own = coachStart(fam, {}, 'fifths-up', Date.parse('2026-12-24T10:00:00Z'), { spiral: true, noProbe: true, subW: { scales: 0 } as never, startStep: c.steps[c.step], startKey: 10 });
    expect(own.keys[0]).toBe(10);
  });
});

describe('the reading dose (item 2)', () => {
  it('is never more than one level above the player', () => {
    for (let level = 0; level <= 8; level++)
      for (let i = 0; i < 60; i++) {
        const o = { instrument: 'piano' as const, items: {}, order: 'fifths-up' as const, tier: level || null, key: (i * 5) % 12, day: dayOf(i) };
        const lv = sightLevelOf(o)!;
        expect(contentTier(lv.id), `Level ${level} day ${i} ${lv.id}`).toBeLessThanOrEqual(level + 1);
        const d = sightDrill(o)!;
        expect(keySet('reading', Math.min(8, level + 1), (d.spec as { minor?: boolean }).minor ? 'minor' : 'major')).toContain(d.spec.key);
      }
  });
});
