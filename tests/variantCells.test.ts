// Owner 2026-12-18: every variation take counts for the sub-area it belongs to. The axes that are not expression values
// (another octave, a dotted rhythm, a hand split, a colour, an improvisation constraint) write `cell:var:` records through
// the one cell path (levelReq variantCells -> progressView cellsOf), by the same rule as every cell (3 clean counting takes
// in 2 sessions), and never touch the plain item's pass records (frozen).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { CELL_PREFIX, axisVariantHome, parseAxisVariant, variantCells, varCellSub, type ComboBase } from '../src/engine/levelReq';
import { axisDrill, axisVarSuffix, type AxisVar } from '../src/engine/drills/variationAxes';
import { comboBaseOf, courseAreas } from '../src/engine/progressView';
import { subOf } from '../src/engine/subAreas';
import { generate } from '../src/engine/drills/generate';
import { LICK_STEPS, lickDrill } from '../src/engine/drills/variation';
import { materialOf } from '../src/engine/drills/expr';
import { newItem } from '../src/engine/drills/ladder';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type FamilyId } from '../src/engine/drills/types';
import type { PianoSubId } from '../src/engine/subAreas';

const H = 3600_000;
const T0 = Date.UTC(2026, 11, 1, 9);
const iso = (ms: number) => new Date(ms).toISOString();
const lv = familyById('scales' as FamilyId)!.levels.find((l) => l.id === 'scales-24')!;
const d: Drill = levelDrills({ ...lv, keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
const fakeBase = (sub?: PianoSubId): ComboBase => ({ levelId: 'scales-24', family: 'scales', tier: 5, npb: notesPerBeat(d), targetBpm: itemTargetBpm(d), mat: materialOf(d), ...(sub ? { sub } : {}) });
/** A variation item with `hs` hours of clean counting takes (its own passLog, as applyTake writes it). */
const item = (id: string, hs: number[]): ItemState => ({ ...newItem(d), itemId: id, family: 'scales' as never, takes: hs.length, passLog: hs.map((h) => ({ at: iso(T0 + h * H), bpm: 100 })), history: hs.map((h) => ({ at: iso(T0 + h * H), bpm: 100, cv: 0 })), last: iso(T0 + Math.max(...hs) * H) });
const SESSIONS = [0, 0.1, 3];

describe('the axis variation ids', () => {
  it('parse back to the plain id and the axis values (kept in step with axisVarSuffix)', () => {
    const vs: AxisVar[] = [{ kind: 'reg', dir: 'up' }, { kind: 'rhy', variant: 'dotted' }, { kind: 'split', lh: 2 }, { kind: 'colour', colour: 's9' } as AxisVar, { kind: 'con', id: 'skip-step-rev' } as AxisVar];
    for (const v of vs) {
      const p = parseAxisVariant(`${d.itemId}${axisVarSuffix(v)}`);
      expect(p?.plain).toBe(d.itemId);
      expect(p?.vars).toHaveLength(1);
    }
    const stacked = parseAxisVariant(`${d.itemId}:reg-up:con-steps:con-thirds`);
    expect(stacked?.vars.map((x) => [x.kind, x.value])).toEqual([['reg', 'up'], ['con', 'steps'], ['con', 'thirds']]);
    expect(parseAxisVariant(d.itemId)).toBeNull();
    expect(parseAxisVariant(`${d.itemId}:x-artic-staccato`)).toBeNull();
  });
});

describe('each axis credits its home sub-area', () => {
  const home = (kind: Parameters<typeof axisVariantHome>[0], sub?: PianoSubId) => axisVariantHome(kind, { sub });
  it('the homes (owner 2026-12-18)', () => {
    expect(home('reg', 'scales')).toBe('scales'); // the same exercise in another octave: that exercise's own sub-area
    expect(home('split', 'build')).toBe('build'); // the split item's sub-area
    expect(home('con', 'lines')).toBe('lines'); // an improvisation round: the stage's sub-area
    expect(home('rhy', 'scales')).toBe('subdivision'); // dotted rhythm: Time
    expect(home('col', 'connect')).toBe('connect'); // colour: Harmony (the base's own Harmony sub-area)
    expect(home('col', 'scales')).toBe('build'); // ... else Building chords until the teaches tags land
    expect(home('reg')).toBeNull();
  });
  const cases: [string, AxisVar, PianoSubId | undefined, PianoSubId][] = [
    ['register', { kind: 'reg', dir: 'up' }, 'scales', 'scales'],
    ['dotted rhythm', { kind: 'rhy', variant: 'dotted' }, 'scales', 'subdivision'],
    ['hand split', { kind: 'split', lh: 2 }, 'build', 'build'],
    ['colour', { kind: 'colour', colour: 's9' } as AxisVar, 'connect', 'connect'],
    ['improv constraint', { kind: 'con', id: 'steps' } as AxisVar, 'lines', 'lines'],
  ];
  for (const [name, v, baseSub, want] of cases)
    it(`${name} -> ${want}: a cell record in that sub-area, once 3 clean takes in 2 sessions`, () => {
      const id = `${d.itemId}${axisVarSuffix(v)}`;
      const base = fakeBase(baseSub);
      const cells = variantCells({ [id]: item(id, SESSIONS) }, () => base);
      expect(cells).toHaveLength(1);
      expect(cells[0]).toMatchObject({ tier: 5, key: null, at: T0 + 3 * H, sub: want });
      expect(cells[0].exerciseId.startsWith(`${CELL_PREFIX}var:`)).toBe(true);
      expect(subOf(cells[0].exerciseId)).toBe(want);
      expect(varCellSub(cells[0].exerciseId)).toBe(want);
      // under the rule: 3 takes in ONE session, or 2 takes: nothing
      expect(variantCells({ [id]: item(id, [0, 0.1, 0.2]) }, () => base)).toEqual([]);
      expect(variantCells({ [id]: item(id, [0, 3]) }, () => base)).toEqual([]);
      // a take that never passed (no passLog) credits nothing
      expect(variantCells({ [id]: { ...item(id, SESSIONS), passLog: [] } }, () => base)).toEqual([]);
    });
  it('the expression combinations are comboCells\' (not written twice) and a plain item writes nothing', () => {
    const base = fakeBase('scales');
    expect(variantCells({ [d.itemId]: item(d.itemId, SESSIONS) }, () => base)).toEqual([]);
    const x = `${d.itemId}:x-artic-staccato`;
    expect(variantCells({ [x]: item(x, SESSIONS) }, () => base)).toEqual([]);
  });
});

describe('wired through the one cell path; the plain item is untouched', () => {
  const plain = { ...item(d.itemId, SESSIONS), itemId: d.itemId };
  const reg = axisDrill(d, { kind: 'reg', dir: 'up' }) ?? axisDrill(d, { kind: 'reg', dir: 'down' });
  const dot = axisDrill(d, { kind: 'rhy', variant: 'dotted' });
  it('a real scale: the dotted variant credits Time, the base resolves for the octave variant', () => {
    expect(dot).toBeTruthy();
    const items: Record<string, ItemState> = { [d.itemId]: plain, [dot!.itemId]: item(dot!.itemId, SESSIONS) };
    const rows = courseAreas('keys', { items, now: T0 + 72 * H });
    const time = rows.find((a) => a.area === 'time')!;
    const cell = (time.persist?.passes ?? []).filter((p) => p.exerciseId.startsWith(`${CELL_PREFIX}var:rhy:subdivision:`));
    expect(cell).toHaveLength(1);
    // the variant's own id never resolves to the base's level: the base pass records are the same with and without it
    const withOut = courseAreas('keys', { items: { [d.itemId]: plain }, now: T0 + 72 * H });
    for (const a of rows) {
      const mine = (a.persist?.passes ?? []).filter((p) => !p.exerciseId.startsWith(CELL_PREFIX));
      const base = (withOut.find((x) => x.area === a.area)?.persist?.passes ?? []).filter((p) => !p.exerciseId.startsWith(CELL_PREFIX));
      expect(mine, a.area).toEqual(base);
    }
    if (reg) {
      const b = comboBaseOf(d.itemId, plain);
      expect(b).toBeTruthy();
      const c = variantCells({ [reg.itemId]: item(reg.itemId, SESSIONS) }, comboBaseOf);
      expect(c.map((x) => x.sub)).toEqual(b?.sub ? [b.sub] : []);
    }
  });
});

describe('the real catalogue: an improvisation constraint and a lick', () => {
  it('a constraint take on a real improvisation stage credits that stage\'s sub-area (Lines)', () => {
    const f = familyById('k-istage' as FamilyId)!;
    const stage = levelDrills({ ...f.levels[0], keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
    const id = `${stage.itemId}${axisVarSuffix({ kind: 'con', id: 'steps' } as AxisVar)}`;
    const st = { ...item(id, SESSIONS), family: 'k-istage' as never, key: 0 };
    const cells = variantCells({ [id]: st }, comboBaseOf);
    expect(cells).toHaveLength(1);
    expect(cells[0].sub).toBe('lines');
    expect(cells[0].exerciseId).toMatch(/^cell:var:con:lines:steps:k-istage$/);
  });
  it('a lick take is a catalogue item of Improvisation › Vocabulary: the normal pass writers credit it, no cell needed', () => {
    const thirds = generate({ key: 8, tempo: 60, family: 'k-sharm', kind: 'hl-3b', hands: 'R', option: 0 } as never);
    const x = lickDrill(thirds, LICK_STEPS['3'].main![0], 'up')!;
    const lk = familyById('k-keylick' as FamilyId)!.levels.find((l) => l.id === x.level.id)!;
    expect(new Set(levelDrills({ ...lk, keys: [8] } as never, DEFAULT_DRILL_SETTINGS.keyOrder).map((dr) => dr.itemId)).has(x.drill.itemId)).toBe(true);
    expect(subOf(x.level.id)).toBe('vocabulary');
  });
});
