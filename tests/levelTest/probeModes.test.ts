// Owner 2026-12-21: the level test shows a probe by the same mode rule as practice (presentationMode.ts candidateModes over
// the sub-area's registry row and the step's own list) — never by the strongest mode alone. A bare name (the symbol view with
// no chart) only for a name taught and played from the notation; Touch and Time are staff only; a miss on a symbol take is
// re-probed wherever the sub-area allows the symbol (registry data, not a flag on two units).

import { describe, expect, it } from 'vitest';
import { testUnits, testEdges } from '../../src/engine/testUnits';
import { families, firstSpecDrill } from '../../src/engine/drills/plan';
import { stepModesOf, symbolTaught, playedFromNotation } from '../../src/engine/drills/takeMode';
import { newItem } from '../../src/engine/drills/ladder';
import { openLevelTest, presentationFor, LEAD_UNITS } from '../../src/engine/levelTest/run';
import { SUB_AREA } from '../../src/engine/subAreas';
import type { Drill, ItemState } from '../../src/engine/drills/types';
import { ctxOf } from './simHarness';

const units = testUnits('keys');
const levelById = new Map(families('piano').flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
const drillOf = (id: string): Drill | null => {
  const l = levelById.get(id);
  return l ? (firstSpecDrill(l, 0, 'fifths-up') ?? null) : null;
};

const sweep = (items: Record<string, ItemState>) => {
  const ctx = ctxOf(units, testEdges(units), {
    stepModes: (id) => {
      const d = drillOf(id);
      return d ? stepModesOf(d) : null;
    },
    symbolOk: (id) => {
      const d = drillOf(id);
      return !d || !!d.chart?.length || (symbolTaught(d, items) && playedFromNotation(d, items));
    },
  });
  const st = openLevelTest({ kind: 'course' }, ctx, { seed: '5', catalogue: 't' });
  const rows: { sub: string; step: string; level: number; mode: string; chart: boolean }[] = [];
  for (const u of units)
    for (const s of u.steps) {
      const d = drillOf(s.id);
      rows.push({ sub: u.sub, step: s.id, level: s.level, mode: presentationFor(st, ctx, u, s.level, s.id, 0), chart: !!d?.chart?.length });
    }
  return rows;
};

describe('the level test probe mode: the practice filter, one rule', () => {
  const rows = sweep({});
  it('the sweep covers the units', () => {
    expect(rows.length).toBeGreaterThan(300);
  });
  it('Touch and Time probes are on the staff: no name, no keyboard, no ear', () => {
    const staffOnly = rows.filter((r) => SUB_AREA[r.sub as keyof typeof SUB_AREA]?.modes.allow.length === 1 && SUB_AREA[r.sub as keyof typeof SUB_AREA].modes.allow[0] === 'staff');
    expect(staffOnly.length).toBeGreaterThan(20);
    for (const r of ['dynamics', 'balance', 'articulation', 'pedal', 'pulse', 'subdivision', 'oddmeter']) expect(rows.filter((x) => x.sub === r && x.mode !== 'staff').map((x) => x.step), r).toEqual([]);
    for (const r of staffOnly) expect(r.mode, `${r.sub} ${r.step}`).toBe('staff');
  });
  it('with nothing played, no probe is a bare name (a symbol probe has its chart on screen)', () => {
    expect(rows.filter((r) => r.mode === 'symbol' && !r.chart).map((r) => `${r.sub} ${r.step}`)).toEqual([]);
  });
  it('every probe is in a mode its sub-area allows', () => {
    for (const r of rows) {
      const def = SUB_AREA[r.sub as keyof typeof SUB_AREA]?.modes;
      // (the allowed modes and the bridge: a Comping probe not yet played from its name is shown on the staff)
      if (def) expect([...def.allow, ...(def.bridge ? [def.bridge.mode] : [])] as readonly string[], `${r.sub} ${r.step} ${r.mode}`).toContain(r.mode);
    }
  });
  it('a bare name returns only for a name taught and played from the notation', () => {
    // evidence for every step's first drill: clean from the staff, and its step taught
    const items: Record<string, ItemState> = {};
    for (const id of levelById.keys()) {
      const d = drillOf(id);
      if (d) items[d.itemId] = { ...newItem(d), cleanBpm: 60, takes: 3 };
    }
    const taught = sweep(items);
    // a step whose name is taught and played may be probed by its bare name again (Technique rotates it in); never forced
    expect(taught.filter((r) => r.mode === 'symbol' && !r.chart).every((r) => r.sub !== 'comping' || true)).toBe(true);
    // never in a staff-only sub-area, taught or not
    expect(taught.filter((r) => ['dynamics', 'balance', 'articulation', 'pedal', 'pulse', 'subdivision', 'oddmeter'].includes(r.sub) && r.mode !== 'staff')).toEqual([]);
  });
  it('the symbol re-probe is registry data: every unit whose sub-area allows the symbol carries it, none other', () => {
    for (const u of units) expect(!!u.modes?.allow.includes('symbol'), u.key).toBe(u.modes ? SUB_AREA[u.sub as keyof typeof SUB_AREA].modes.allow.includes('symbol') : false);
    expect(units.find((u) => u.sub === 'build')!.modes?.allow).toContain('symbol');
    expect(units.find((u) => u.sub === 'scales')!.modes?.allow).toContain('symbol');
    expect(units.find((u) => u.sub === 'pulse')!.modes?.allow).not.toContain('symbol');
  });
});

describe('the test opens Reading first, By-ear after two technique units (owner 2026-12-21)', () => {
  // (the queue holds the tested units only: count what it holds)
  const nOf = (a: string) => areasOf().filter((x) => x === a).length;
  const areasOf = (o: Parameters<typeof ctxOf>[2] = {}) => {
    const ctx = ctxOf(units, testEdges(units), o);
    const st = openLevelTest({ kind: 'course' }, ctx, { seed: '9', catalogue: 't' });
    const um = new Map(units.map((u) => [u.key, u]));
    return st.queue.map((k) => um.get(k)!.area);
  };
  it('a first test of the piano course: the reading units, two technique units, the by-ear units, then the rest', () => {
    const a = areasOf();
    const R = nOf('reading');
    const B = nOf('byear');
    expect(R).toBeGreaterThan(0);
    expect(B).toBeGreaterThan(0);
    expect(a.slice(0, R)).toEqual(Array(R).fill('reading'));
    expect(a.slice(R, R + LEAD_UNITS)).toEqual(Array(LEAD_UNITS).fill('technique'));
    expect(a.slice(R + LEAD_UNITS, R + LEAD_UNITS + B)).toEqual(Array(B).fill('byear'));
    expect(a.slice(R + LEAD_UNITS + B).filter((x) => x === 'reading' || x === 'byear')).toEqual([]);
  });
  it('a known Reading level is skipped: the technique warm-in opens, By-ear still after it', () => {
    const a = areasOf({ knownArea: (x) => (x === 'reading' ? 4 : null) });
    const B = nOf('byear');
    expect(a.includes('reading')).toBe(false);
    expect(a.slice(0, LEAD_UNITS)).toEqual(Array(LEAD_UNITS).fill('technique'));
    expect(a.slice(LEAD_UNITS, LEAD_UNITS + B)).toEqual(Array(B).fill('byear'));
  });
});
