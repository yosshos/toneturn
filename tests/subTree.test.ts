// SPEC-PRACTICE-BY-SUBAREA v2 §2.2 guard (chunk B1): the By topic tree holds every shown piano step exactly once, no row
// is empty, every row has its EXERCISE_NAME (not its family title), names are unique inside a sub-area, and no family
// title reaches the tree in any style focus.
import { describe, expect, it } from 'vitest';
import { shownFamilies } from '../src/engine/drills/plan';
import { STEP_SUB, SUB_AREA, type PianoSubId } from '../src/engine/subAreas';
import { EXERCISE_NAME } from '../src/engine/practice/exerciseNames';
import { buildTree, subTree, BEYOND, type Tree } from '../src/engine/practice/subTree';

const SETTINGS = [
  { emphasis: 'both', instrument: 'piano' },
  { emphasis: 'jazz', instrument: 'piano' },
  { emphasis: 'classical', instrument: 'piano' },
] as const;

const rowsOf = (t: Tree) => t.areas.flatMap((a) => a.subs.flatMap((s) => s.exercises));

describe('subTree (piano)', () => {
  for (const ds of SETTINGS) {
    const shown = shownFamilies(ds);
    const tree = subTree(shown)!;
    const rows = rowsOf(tree);
    it(`${ds.emphasis}: every shown step exactly once, nothing loose`, () => {
      const ids = rows.flatMap((r) => r.steps.map((s) => s.id));
      const want = shown.flatMap((f) => f.levels.map((l) => l.id));
      expect(new Set(ids).size).toBe(ids.length);
      expect([...ids].sort()).toEqual([...want].sort());
      expect(tree.loose).toEqual([]);
    });
    it(`${ds.emphasis}: no empty row; every row named, never by its family title; unique per sub-area`, () => {
      for (const a of tree.areas)
        for (const s of a.subs) {
          const names = s.exercises.map((r) => r.name.en);
          expect(new Set(names).size, s.id).toBe(names.length);
          expect(new Set(s.exercises.map((r) => r.name.he)).size, s.id).toBe(names.length);
          for (const r of s.exercises) {
            expect(r.steps.length, r.id).toBeGreaterThan(0);
            const n = EXERCISE_NAME[r.id];
            expect(n, `${r.id} has no EXERCISE_NAME`).toBeDefined();
            expect(r.name).toBe(n);
            const fam = shown.find((f) => f.id === r.family)!;
            expect(n.en.toLowerCase(), r.id).not.toBe(fam.title.en.toLowerCase());
            expect(n.he, r.id).not.toBe(fam.title.he);
            expect(n.en.length, r.id).toBeLessThanOrEqual(48);
          }
        }
    });
    it(`${ds.emphasis}: no family title names any row (families are library containers only)`, () => {
      const titles = new Set(shown.flatMap((f) => [f.title.en.toLowerCase(), f.title.he]));
      for (const r of rows) for (const n of [r.name.en.toLowerCase(), r.name.he]) expect(titles.has(n), `${r.id}: ${n}`).toBe(false);
    });
    it(`${ds.emphasis}: sub-areas in SUB_AREAS order under their area; rows by lowest level`, () => {
      for (const a of tree.areas) for (const s of a.subs) {
        expect(SUB_AREA[s.id as PianoSubId].area).toBe(a.id);
        const los = s.exercises.map((r) => r.lo ?? 99);
        expect(los).toEqual([...los].sort((x, y) => x - y));
        for (const r of s.exercises) {
          const lv = r.steps.map((x) => x.level ?? 99);
          expect(lv, r.id).toEqual([...lv].sort((x, y) => x - y));
          if (s.keyKind === 'free' || s.keyKind === 'fresh') expect(r.keys, r.id).toBe('free');
          else expect(r.keys, r.id).not.toBe('free');
        }
      }
    });
  }

  it('every EXERCISE_NAME key is a real row of STEP_SUB (no stale names)', () => {
    const pairs = new Set(Object.keys(STEP_SUB).map((id) => `${id.slice(0, id.lastIndexOf('-'))}@${STEP_SUB[id]}`));
    for (const k of Object.keys(EXERCISE_NAME)) expect(pairs.has(k), k).toBe(true);
    for (const p of pairs) expect(EXERCISE_NAME[p], p).toBeDefined();
    expect(Object.keys(EXERCISE_NAME)).toHaveLength(pairs.size);
  });

  it('licks and My phrases sit in vocabulary, no studio row in lines; Repertoire is its own area', () => {
    const tree = subTree(shownFamilies({ instrument: 'piano' }))!;
    const sub = (id: string) => tree.areas.flatMap((a) => a.subs).find((s) => s.id === id)!;
    expect(sub('vocabulary').extra).toEqual(['licks', 'phrases']);
    // SPEC-IMPROV-FOLD D5 (owner 2026-12-20): the Over-a-band studio row is gone; its forms are the stage take's
    expect(sub('lines').extra ?? []).toEqual([]);
    expect(tree.areas.map((a) => a.id)).toContain('repertoire');
    expect(tree.areas.find((a) => a.id === 'repertoire')!.name).toBe('Repertoire');
    expect(rowsOf(tree).some((r) => r.hi === BEYOND)).toBe(true);
  });

  it('a step with no sub-area stays reachable (loose row), and other courses have no source yet', () => {
    const f = shownFamilies({ instrument: 'piano' })[0];
    const t = buildTree({ owns: () => true, subs: [], areaName: (a) => a, stepSub: () => undefined, stepLevel: () => 0, rowName: () => undefined }, [f]);
    expect(t.areas).toEqual([]);
    expect(t.loose).toHaveLength(1);
    expect(t.loose[0].steps).toHaveLength(f.levels.length);
    expect(subTree(shownFamilies({ instrument: 'guitar' }))).toBeNull();
    expect(subTree(shownFamilies({ instrument: 'bass' }))).toBeNull();
    expect(subTree([])).toBeNull();
  });
});
