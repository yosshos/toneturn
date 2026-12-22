// Rule R3 up to the level a combination can reach (owner 2026-12-22; SPEC-LEVELS-BY-COMBINATION §3 R3). From Level 4 a Touch or
// Time sub-area needs a mastered combination only up to the highest level a built value counts at there (read from the value
// table: balance 3, articulation 6, dynamics 7 today); above it the sub-area's own steps are enough. Before it, no combination
// could ever count above that level, so practice stopped there for everyone.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { AREA_COMBO_SCOPE, COMBO_FROM, comboChecks, comboItemsOf, comboMet, comboSource, comboTop, subComboScope, type ComboItem } from '../src/engine/levelReq';
import { EXPR_ROWS, comboId, type ExprCombo } from '../src/engine/drills/expr';
import { comboBaseOf, courseAreas } from '../src/engine/progressView';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { itemInTrack, offeredInTrack, stepInTracks } from '../src/engine/tracks';
import { SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';

const now = Date.parse('2026-12-21T10:00:00Z');
const DAYS = ['2026-12-17T18:00:00Z', '2026-12-18T18:00:00Z', '2026-12-19T18:00:00Z'];
const levelOf = (id: string) => familyById(id.replace(/-\d+$/, '') as FamilyId)!.levels.find((l) => l.id === id)!;
/** Practice only: every item of the step clean at its target on three days, in four keys. */
function practised(ids: readonly string[]): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  for (const id of ids) {
    const lv = levelOf(id);
    for (const d of levelDrills({ ...lv, keys: Array.isArray(lv.keys) ? lv.keys.slice(0, 4) : lv.keys }, DEFAULT_DRILL_SETTINGS.keyOrder)) {
      const t = itemTargetBpm(d);
      items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: t, targetBpm: t, last: DAYS[2], passLog: DAYS.map((at) => ({ at, bpm: t })) };
    }
  }
  return items;
}
/** A combination mastered on a step's first item (with the plain item it is measured against). */
function mastered(stepId: string, c: ExprCombo): Record<string, ItemState> {
  const d = levelDrills({ ...levelOf(stepId), keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const t = itemTargetBpm(d);
  const hist = (m: string) => DAYS.slice(0, 2).map((at) => ({ at: at.replace(':00:00', `:${m}:00`), bpm: t, cv: 0 }));
  const id = comboId(d.itemId, c);
  return { [d.itemId]: { ...newItem(d), takes: 6, cleanBpm: t, history: hist('00') }, [id]: { ...newItem(d), itemId: id, takes: 4, history: hist('05') } } as Record<string, ItemState>;
}
const ARTIC6 = () => mastered('scales-10', [{ axis: 'artic', value: 'staccato' }, { axis: 'loud', value: 'p' }]);
const DYN7 = () => mastered('scales-10', [{ axis: 'accent', value: 'every-3' }, { axis: 'loud', value: 'f' }]);
const steps = (sub: PianoSubId, track: 'classical' | 'jazz') => Array.from({ length: 9 }, (_, L) => stepsOfSub(sub, L)).flat().filter((id) => stepInTracks(id, [track]));
const touch = (items: Record<string, ItemState>, track: 'classical' | 'jazz') => courseAreas('keys', { items, track, now }).find((r) => r.area === 'touch')!;

describe('the ceiling is read from the value table', () => {
  it('today: balance 3, articulation 6, dynamics 7; Time: pulse 6, subdivision 5; a material-owned area has none', () => {
    const top = (s: PianoSubId) => comboTop(subComboScope(s)!);
    expect({ balance: top('balance'), articulation: top('articulation'), dynamics: top('dynamics'), pulse: top('pulse'), subdivision: top('subdivision') }).toEqual({ balance: 3, articulation: 6, dynamics: 7, pulse: 6, subdivision: 5 });
    for (const s of ['scales', 'arpeggios', 'fingers', 'hands', 'connect', 'comping', 'bass', 'lhharmony', 'chordmelody'] as const) expect(top(s), s).toBe(8);
  });
  it('a value that later counts higher raises the ceiling by itself', () => {
    const rows = EXPR_ROWS as unknown as { axis: string; value: string; open: (m: unknown) => number | null }[];
    const row = rows.find((r) => r.axis === 'balance' && r.value === 'top')!;
    const was = row.open;
    try {
      row.open = () => 6;
      expect(comboTop(subComboScope('balance')!)).toBe(6);
      expect(comboChecks(subComboScope('balance')!, { combos: () => [] }).tierChecks!.combo!.met(5)).toBe(false);
    } finally {
      row.open = was;
    }
    expect(comboTop(subComboScope('balance')!)).toBe(3);
  });
});

describe('by practice alone (no level test)', () => {
  for (const track of ['classical', 'jazz'] as const) {
    it(`${track}: Balance climbs 4 to 8 by its own steps, one step passed after another`, () => {
      const by = (L: number) => stepsOfSub('balance', L).filter((id) => stepInTracks(id, [track]));
      const seen: number[] = [];
      for (const upTo of [4, 5, 6, 7, 8]) seen.push(touch(practised([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((L) => L <= upTo).flatMap(by)), track).subs!.balance ?? -1);
      // (the breadth rule asks two or three steps at a level or above it, so a level shows once the next steps are passed)
      for (let i = 1; i < seen.length; i++) expect(seen[i], `${seen}`).toBeGreaterThanOrEqual(seen[i - 1]);
      expect(seen[0]).toBeGreaterThanOrEqual(3);
      expect(seen.some((x) => x > 3 && x < 8), `${seen}`).toBe(true);
      expect(seen[4], `${seen}`).toBe(8);
    }, 300_000);
    it(`${track}: Touch is ready for 8 with every step and the combinations that exist (Articulation 6, Dynamics 7); without one it is held where that combination exists`, () => {
      const all = practised(SUB_AREAS.filter((s) => s.area === 'touch').flatMap((s) => steps(s.id, track)));
      const ready = (extra: Record<string, ItemState>) => {
        const r = touch({ ...all, ...extra }, track);
        return { subs: r.subs!, area: Math.max(r.level ?? -1, r.round?.tier ?? -1) };
      };
      const full = ready({ ...ARTIC6(), ...DYN7() });
      expect(full.subs).toMatchObject({ balance: 8, articulation: 8, dynamics: 8, pedal: 7 });
      expect(full.area).toBe(8); // (Pedal has no step at 8, so the area asks it to 7)
      const none = ready({});
      expect(none.subs).toMatchObject({ balance: 8, articulation: 3, dynamics: 3 });
      expect(none.area).toBe(3);
      const noDyn = ready(ARTIC6());
      expect(noDyn.subs).toMatchObject({ articulation: 8, dynamics: 3 });
      expect(noDyn.area).toBe(3);
    }, 300_000);
  }
});

describe('nobody loses a level', () => {
  const credited = [...SUB_AREAS.map((s) => subComboScope(s.id)).filter((s) => s?.kind === 'credited'), AREA_COMBO_SCOPE.touch, AREA_COMBO_SCOPE.time] as NonNullable<ReturnType<typeof subComboScope>>[];
  const old = (scope: (typeof credited)[number], xs: readonly ComboItem[]) => ({ combo: { source: (t: number) => comboSource(scope) && t >= COMBO_FROM, met: (t: number) => comboMet(t, xs, scope) } });
  const evidence: Record<string, ItemState>[] = [{}, ARTIC6(), DYN7(), { ...ARTIC6(), ...DYN7() }, mastered('scales-3', [{ axis: 'balance', value: 'rh-over' }, { axis: 'click', value: 'one' }]), mastered('scales-16', [{ axis: 'click', value: 'gap' }, { axis: 'loud', value: 'p' }])];
  it('at every level a scope asks the same combination as before or less, never more; the levels that ask less are those above the ceiling', () => {
    for (const scope of credited)
      for (const mic of [false, true])
        for (const items of evidence) {
          const xs = comboItemsOf(items, comboBaseOf, now);
          const c = comboChecks(scope, { combos: () => xs, mic }).tierChecks?.combo;
          const top = comboTop(scope, { mic });
          for (let t = 0; t <= 8; t++) {
            const before = !(comboSource(scope, { mic }) && t >= COMBO_FROM) || comboMet(t, xs, scope);
            const after = !c?.source(t) || c.met(t);
            if (before) expect(after, `${[...scope.subs]} mic ${mic} t ${t}`).toBe(true);
            if (t <= top || t < COMBO_FROM) expect(after, `${[...scope.subs]} mic ${mic} t ${t} unchanged`).toBe(before);
          }
        }
  });
  it('the rank from any passes is never lower than under the old rule, and a stored level stays', () => {
    const ex: AxisExercise[] = Array.from({ length: 9 }, (_, t) => ['a', 'b', 'c'].map((k) => ({ id: `${k}${t}`, tier: t, available: true, keys: 0 }))).flat();
    for (const scope of credited)
      for (const items of evidence) {
        const xs = comboItemsOf(items, comboBaseOf, now);
        for (let upTo = 0; upTo <= 8; upTo++)
          for (const hw of [null, 2, 5, 8]) {
            const passes: AxisPass[] = ex.filter((e) => e.tier <= upTo).map((e, i) => ({ exerciseId: e.id, tier: e.tier, key: null, at: now - 1e6 + i }));
            const base = { rankHW: hw, placedTier: null, courseTop: 8, started: true, exercises: ex, passes };
            const was = axisRankStageA({ ...base, conditions: ['combo'], tierChecks: old(scope, xs) }).rank ?? -1;
            const is = axisRankStageA({ ...base, ...comboChecks(scope, { combos: () => xs }) }).rank ?? -1;
            expect(is, `${[...scope.subs]} to ${upTo} hw ${hw}`).toBeGreaterThanOrEqual(was);
            expect(is).toBeGreaterThanOrEqual(hw ?? -1);
          }
      }
  });
});

describe('a one-track learner is never asked for a step only the other track is shown (tracks.ts offeredInTrack)', () => {
  it('Balance and Dynamics at 8: the other track\'s forms are no supply, their passes still count; every older Touch step is offered to both', () => {
    expect(offeredInTrack('control-41', 'classical')).toBe(false);
    expect(offeredInTrack('control-41', 'jazz')).toBe(true);
    expect(itemInTrack('control-41', 'classical')).toBe(true);
    const mine = new Set(['control-35', 'control-36', 'control-37', 'control-38', 'control-39', 'control-40', 'control-41', 'control-42']);
    for (const s of SUB_AREAS.filter((x) => x.area === 'touch')) for (const id of stepsOfSub(s.id)) for (const t of ['classical', 'jazz'] as const) if (!mine.has(id)) expect(offeredInTrack(id, t), `${id} ${t}`).toBe(itemInTrack(id, t));
  });
});
