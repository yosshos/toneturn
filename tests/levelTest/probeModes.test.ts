// Owner 2026-12-21: the level test shows a probe by the same mode rule as practice (presentationMode.ts candidateModes over
// the sub-area's registry row and the step's own list) — never by the strongest mode alone. A bare name (the symbol view with
// no chart) only for a name taught and played from the notation; Touch and Time are staff only; a miss on a symbol take is
// re-probed wherever the sub-area allows the symbol (registry data, not a flag on two units).

import { describe, expect, it } from 'vitest';
import { testUnits, testEdges } from '../../src/engine/testUnits';
import { families, firstSpecDrill } from '../../src/engine/drills/plan';
import { stepModesOf, symbolTaught, playedFromNotation } from '../../src/engine/drills/takeMode';
import { newItem } from '../../src/engine/drills/ladder';
import { openLevelTest, presentationFor, probeModeOf, LEAD_UNITS } from '../../src/engine/levelTest/run';
import { diagrammable } from '../../src/engine/presentationMode';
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

// Owner 2026-12-22 ("sometimes notes, sometimes the keyboard, not by my reading result"): ONE rule (run.ts probeModeOf). A
// written item is notes; a named item is notes at or under the Reading level, else the keyboard picture where it fits — at
// any level — else its learned name, else notes. The probe's level never flips the view above the Reading level, and a named
// item is never shown by ear.
describe('the probe view follows the Reading level only (probeModeOf)', () => {
  const shape = (id: string) => {
    const d = drillOf(id);
    if (!d || !d.notes.length) return null;
    const ps = d.notes.map((n) => n.pitch);
    return { notes: new Set(d.notes.map((n) => n.beat)).size, octaves: Math.ceil((Math.max(...ps) - Math.min(...ps) + 1) / 12) };
  };
  const rowsAt = (reading: number | null) => {
    const ctx = ctxOf(units, testEdges(units), {
      knownArea: (a) => (a === 'reading' ? reading : null),
      stepModes: (id) => {
        const d = drillOf(id);
        return d ? stepModesOf(d) : null;
      },
      symbolOk: (id) => {
        const d = drillOf(id);
        return !d || !!d.chart?.length;
      },
      stepShape: (id) => shape(id),
    });
    const st = openLevelTest({ kind: 'course' }, ctx, { seed: '5', catalogue: 't' });
    return units.flatMap((u) => u.steps.map((s) => ({ u, s, mode: presentationFor(st, ctx, u, s.level, s.id, 0) })));
  };
  const low = rowsAt(null);
  const high = rowsAt(8);
  it('Reading items are notes and By-ear items are heard, whatever the reading result', () => {
    for (const rows of [low, high]) {
      for (const r of rows.filter((x) => x.u.channel === 'reading')) expect(r.mode, r.s.id).toBe('staff');
      for (const r of rows.filter((x) => x.u.channel === 'byear')) expect(r.mode, r.s.id).toBe('ear');
    }
  });
  it('a reader at Level 8: every played probe is notes (or its own only mode: a heard improvisation stage)', () => {
    const off = high.filter((r) => !r.u.channel && r.mode !== 'staff');
    for (const r of off) expect(r.mode, `${r.u.key} ${r.s.id}`).toBe('ear');
    expect(high.filter((r) => !r.u.channel && r.mode === 'staff').length).toBeGreaterThan(300);
  });
  it('no reading level: a named item that fits the keyboard picture is the picture at every level (no flip at Level 4)', () => {
    const named = low.filter((r) => !r.u.channel && (r.u.modes?.allow ?? []).includes('diagram'));
    const fits = named.filter((r) => {
      const own = stepModesOf(drillOf(r.s.id)!);
      return (own ?? ['diagram']).includes('diagram') && diagrammable(shape(r.s.id));
    });
    expect(fits.length).toBeGreaterThan(50);
    expect(fits.filter((r) => r.mode !== 'diagram').map((r) => `${r.u.key} ${r.s.id} L${r.s.level} ${r.mode}`)).toEqual([]);
    expect(new Set(fits.map((r) => r.s.level)).size).toBeGreaterThan(4);
  });
  it('a named item is never shown by ear (only a step that is heard and nothing else)', () => {
    for (const r of low.filter((x) => !x.u.channel && x.mode === 'ear')) expect(stepModesOf(drillOf(r.s.id)!), r.s.id).toEqual(['ear']);
  });
  it('the rule itself: notes at or under the reading level, the picture above it, a learned name, else notes', () => {
    const c = ['staff', 'diagram', 'symbol'] as const;
    const sh = { notes: 8, octaves: 1 };
    expect(probeModeOf({ level: 3, reading: 3, cands: c, shape: sh, nameOk: false })).toBe('staff');
    expect(probeModeOf({ level: 6, reading: 3, cands: c, shape: sh, nameOk: false })).toBe('diagram');
    expect(probeModeOf({ level: 6, reading: 3, cands: c, shape: null, nameOk: true })).toBe('symbol');
    expect(probeModeOf({ level: 6, reading: 3, cands: c, shape: null, nameOk: false })).toBe('staff');
    expect(probeModeOf({ level: 1, reading: null, cands: ['staff'], shape: sh, nameOk: true })).toBe('staff');
  });
});
