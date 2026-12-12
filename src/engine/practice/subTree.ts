// The By topic tree (SPEC-PRACTICE-BY-SUBAREA v2 §2.1-§2.3, chunk B1): area → sub-area → exercise row → drill step.
// Pure. Generic: a course plugs in a `TreeSource` (its ordered sub-areas, step → sub-area, step → level, row names, the
// non-step rows); only the piano has one today (B0's STEP_SUB). A course without a source has no tree (`subTree` → null)
// and its hub keeps the family view until it gets one (SPEC §9).
//
// One layer: the tree is built from the shown families' levels and STEP_SUB only. A family is a library container: it
// never decides where a step sits, and its title never names a row (EXERCISE_NAME does). A shown step with no sub-area
// is never dropped: it lands in `loose` (one row per family, in an "other" area) so it stays reachable.
//
// Levels are the content tiers as built (contentTier: 0-8, 9 = beyond Level 8), as subAreaLevels.ts reads them; the
// CALIBRATION remap (B0a) changes the numbers, not this model.

import type { CourseId } from '../courses';
import type { FamilyDef, LevelDef } from '../drills/generate';
import { axisName } from '../axes';
import { contentTier } from '../contentTier';
import { STEP_SUB, SUB_AREAS, type PianoSubId, type SubKeyKind } from '../subAreas';
import { EXERCISE_NAME, type ExerciseName } from './exerciseNames';

export type T2 = ExerciseName;
/** Beyond Level 8 (SPEC §0: "L8+", practice and badges only). */
export const BEYOND = 9;

export interface TreeStep {
  id: string;
  /** 0-8; 9 = beyond Level 8; null = no content tier yet (shown as no level). */
  level: number | null;
  /** How many keys the step runs in ('free' in a key-free sub-area). */
  keys: number | 'free';
  title: T2;
  /** The step as the catalogue holds it (the screens run it). */
  def: LevelDef;
}

/** The non-step rows a sub-area holds (SPEC §2.3): the licks library, My phrases, the improvisation stages (B5), the
 *  Over-a-band studio. Each course's screen decides where each one opens. */
export type TreeExtra = 'licks' | 'phrases' | 'stages' | 'studio';

export interface TreeExercise {
  /** `${family}@${sub}` (a loose row: `${family}@`). */
  id: string;
  family: string;
  sub: string;
  name: T2;
  /** Lowest and highest step level (null when no step has one). */
  lo: number | null;
  hi: number | null;
  /** The most keys any step runs in ('free' in a key-free sub-area). */
  keys: number | 'free';
  steps: TreeStep[];
}

export interface TreeSub {
  id: string;
  area: string;
  keyKind: SubKeyKind;
  name: T2;
  exercises: TreeExercise[];
  extra: TreeExtra[];
}

export interface TreeArea {
  id: string;
  /** English in every UI language (owner 2026-11-29). */
  name: string;
  subs: TreeSub[];
}

export interface Tree {
  areas: TreeArea[];
  /** Shown steps with no sub-area, one row per family (named by the family: there is no sub-area to name them by). */
  loose: TreeExercise[];
}

/** What a course plugs in. */
export interface TreeSource {
  subs: readonly { id: string; area: string; keyKind: SubKeyKind; name: T2 }[];
  areaName: (area: string) => string;
  stepSub: (levelId: string) => string | undefined;
  stepLevel: (levelId: string) => number | null;
  rowName: (family: string, sub: string) => T2 | undefined;
  extra?: Readonly<Record<string, readonly TreeExtra[]>>;
}

const keyCount = (l: LevelDef): number => (Array.isArray(l.keys) ? l.keys.length : 12);

/** Build the tree of the shown families (their order = the menu order). Rows sort by lowest level, then menu order;
 *  steps by level, then their place in the family. A sub-area with no row and no extra is left out; so is an area. */
export function buildTree(src: TreeSource, shown: readonly FamilyDef[]): Tree {
  const kind = new Map(src.subs.map((s) => [s.id, s.keyKind]));
  const rows = new Map<string, TreeExercise & { order: number }>();
  const loose = new Map<string, TreeExercise & { order: number }>();
  shown.forEach((f, fi) => {
    f.levels.forEach((l) => {
      const sub = src.stepSub(l.id);
      const level = src.stepLevel(l.id);
      const free = sub !== undefined && kind.get(sub) !== 'key';
      const step: TreeStep = { id: l.id, level, keys: free ? 'free' : keyCount(l), title: l.title, def: l };
      const map = sub === undefined ? loose : rows;
      const id = `${f.id}@${sub ?? ''}`;
      let row = map.get(id);
      if (!row) {
        const name = sub === undefined ? f.title : (src.rowName(f.id, sub) ?? f.title);
        row = { id, family: f.id, sub: sub ?? '', name, lo: null, hi: null, keys: free ? 'free' : 0, steps: [], order: fi };
        map.set(id, row);
      }
      row.steps.push(step);
    });
  });
  const finish = (r: TreeExercise & { order: number }): TreeExercise & { order: number } => {
    const lv = r.steps.map((s) => s.level).filter((x): x is number => x !== null);
    const pos = new Map(r.steps.map((s, i) => [s.id, i]));
    r.steps.sort((a, b) => (a.level ?? 99) - (b.level ?? 99) || pos.get(a.id)! - pos.get(b.id)!);
    r.lo = lv.length ? Math.min(...lv) : null;
    r.hi = lv.length ? Math.max(...lv) : null;
    if (r.keys !== 'free') r.keys = Math.max(0, ...r.steps.map((s) => (s.keys === 'free' ? 0 : s.keys)));
    return r;
  };
  const strip = ({ order: _o, ...r }: TreeExercise & { order: number }): TreeExercise => r;
  const byOrder = (a: TreeExercise & { order: number }, b: TreeExercise & { order: number }) => (a.lo ?? 99) - (b.lo ?? 99) || a.order - b.order;
  const all = [...rows.values()].map(finish);
  const areas: TreeArea[] = [];
  for (const s of src.subs) {
    const exercises = all.filter((r) => r.sub === s.id).sort(byOrder).map(strip);
    const extra = [...(src.extra?.[s.id] ?? [])];
    if (!exercises.length && !extra.length) continue;
    let a = areas.find((x) => x.id === s.area);
    if (!a) areas.push((a = { id: s.area, name: src.areaName(s.area), subs: [] }));
    a.subs.push({ id: s.id, area: s.area, keyKind: s.keyKind, name: s.name, exercises, extra });
  }
  return { areas, loose: [...loose.values()].map(finish).sort((a, b) => a.order - b.order).map(strip) };
}

// ------------------------------------------------------------------------------------------------ piano

/** SPEC §2.3 (owner Q2): the licks library and My phrases sit in Improvisation · vocabulary, the Over-a-band studio in
 *  lines. "Improvisation stages" (the §5 ladder) joins lines when its engine exists (B5); nothing stands in for it. */
const PIANO_EXTRA: Partial<Record<PianoSubId, TreeExtra[]>> = { vocabulary: ['licks', 'phrases'], lines: ['studio'] };

export const PIANO_TREE: TreeSource = {
  subs: SUB_AREAS.map((s) => ({ id: s.id, area: s.area, keyKind: s.keyKind, name: s.name })),
  // axes.ts AXES.keys names, English in every language
  areaName: (a) => axisName('keys', a),
  stepSub: (id) => STEP_SUB[id],
  stepLevel: (id) => contentTier(id),
  rowName: (family, sub) => EXERCISE_NAME[`${family}@${sub}`],
  extra: PIANO_EXTRA,
};

const SOURCES: Partial<Record<CourseId, TreeSource>> = { keys: PIANO_TREE };

/** The course's tree over its shown families; null = the course has no tree source yet. */
export function subTree(course: CourseId, shown: readonly FamilyDef[]): Tree | null {
  const src = SOURCES[course];
  return src ? buildTree(src, shown) : null;
}
export const hasSubTree = (course: CourseId): boolean => !!SOURCES[course];
