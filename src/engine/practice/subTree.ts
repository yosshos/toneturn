// The By topic tree (SPEC-PRACTICE-BY-SUBAREA v2 §2.1-§2.3, chunk B1): area → sub-area → exercise row → drill step.
// Pure. Generic: a course plugs in a `TreeSource` (its ordered sub-areas, step → sub-area, step → level, row names, the
// non-step rows, and which families it owns): every course that has sub-areas (subAreas.ts; the piano today). Sources are found by the
// families shown, never by a course table (the course-wiring ratchet): shown families no source owns have no tree
// (`subTree` → null) and their hub keeps the family view until their course gets a source (SPEC §9).
//
// One layer: the tree is built from the shown families' levels and STEP_SUB only. A family is a library container: it
// never decides where a step sits, and its title never names a row (EXERCISE_NAME does). A shown step with no sub-area
// is never dropped: it lands in `loose` (one row per family, in an "other" area) so it stays reachable.
//
// Levels are the content tiers as built (contentTier: 0-8, 9 = beyond Level 8), as subAreaLevels.ts reads them; the
// CALIBRATION remap (B0a) changes the numbers, not this model.

import type { FamilyDef, LevelDef } from '../drills/generate';
import { familyById } from '../drills/plan';
import type { FamilyId } from '../drills/types';
import { COURSE_IDS, type CourseId } from '../registry';
import type { TrackId } from '../styles';
import { stepInTracks, subInTracks } from '../tracks';
import { areaName as axisName } from '../areaMap';
import { contentTier } from '../contentTier';
import { stepCatalogue } from '../path';
import { courseOfSub, familySubs, STEP_SUB, subAreasOf, type SubId, type SubKeyKind } from '../subAreas';
import { EXERCISE_NAME, EXERCISE_NAME_NARROW, type ExerciseName } from './exerciseNames';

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
export type TreeExtra = 'licks' | 'phrases' | 'stages';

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
  /** The families whose steps this source places (a course's drill families). */
  owns: (family: string) => boolean;
  subs: readonly { id: string; area: string; keyKind: SubKeyKind; name: T2 }[];
  areaName: (area: string) => string;
  stepSub: (levelId: string) => string | undefined;
  stepLevel: (levelId: string) => number | null;
  /** The step's rating (the path's difficulty): orders the steps of one level (SPEC-HARMONY-ORDER §18 R5: the order of
   *  record is level, then rating). Absent = the family's own order inside a level. */
  stepRating?: (levelId: string) => number | undefined;
  rowName: (family: string, sub: string) => T2 | undefined;
  /** The name of a row the learner's one track narrowed (some of its steps are the other track's): a name written for the
   *  whole row no longer fits, and the family title says nothing (and repeats under two sub-areas). Absent = the family title. */
  narrowName?: (family: string, sub: string, tracks: readonly TrackId[]) => T2 | undefined;
  /** The learner's tracks (owner 2026-12-19): a sub-area that is another track's O sub-area is not theirs. Absent = all. */
  inTracks?: (sub: string, tracks: readonly TrackId[]) => boolean;
  /** How many steps of the family in the sub-area the learner's tracks leave out: a row so narrowed no longer is what its
   *  name says (a name written for the whole family), so it is named by its family. */
  dropped?: (family: string, sub: string, tracks: readonly TrackId[]) => number;
  extra?: Readonly<Record<string, readonly TreeExtra[]>>;
}

const keyCount = (l: LevelDef): number => (Array.isArray(l.keys) ? l.keys.length : 12);

const cmpNum = (a: number, b: number): number => (a === b ? 0 : a < b ? -1 : 1);
let RATING: Map<string, number> | null = null;
const ratingOf = (id: string): number | undefined => {
  RATING ??= new Map(stepCatalogue().filter((s) => s.id.startsWith('tech:')).map((s) => [s.id.slice(5), s.difficulty] as const));
  return RATING.get(id);
};

/** Build the tree of the shown families (their order = the menu order). Rows sort by lowest level, then menu order;
 *  steps by level, then rating (where the source rates), then their place in the family. A sub-area with no row and no extra is left out; so is an area. */
export function buildTree(src: TreeSource, shown: readonly FamilyDef[], tracks?: readonly TrackId[], /** Other-track steps the learner passed (keptSteps.ts): they stay listed. */ kept?: ReadonlySet<string>): Tree {
  const own = tracks?.length ? tracks : undefined;
  const kind = new Map(src.subs.map((s) => [s.id, s.keyKind]));
  const rows = new Map<string, TreeExercise & { order: number }>();
  const loose = new Map<string, TreeExercise & { order: number }>();
  shown.forEach((f, fi) => {
    f.levels.forEach((l) => {
      const sub = src.stepSub(l.id);
      if (own && !stepInTracks(l.id, own, kept)) return;
      if (own && sub !== undefined && src.inTracks && !src.inTracks(sub, own)) return;
      const level = src.stepLevel(l.id);
      // key-free and fresh sub-areas take no key; a piece (outside) keeps its own key count
      const k = sub === undefined ? undefined : kind.get(sub);
      const free = k === 'free' || k === 'fresh';
      const step: TreeStep = { id: l.id, level, keys: free ? 'free' : keyCount(l), title: l.title, def: l };
      const map = sub === undefined ? loose : rows;
      const id = `${f.id}@${sub ?? ''}`;
      let row = map.get(id);
      if (!row) {
        const narrowed = !!own && sub !== undefined && (src.dropped?.(f.id, sub, own) ?? 0) > 0;
        const name = sub === undefined ? f.title : narrowed ? (src.narrowName?.(f.id, sub, own!) ?? f.title) : (src.rowName(f.id, sub) ?? f.title);
        row = { id, family: f.id, sub: sub ?? '', name, lo: null, hi: null, keys: free ? 'free' : 0, steps: [], order: fi };
        map.set(id, row);
      }
      row.steps.push(step);
    });
  });
  const finish = (r: TreeExercise & { order: number }): TreeExercise & { order: number } => {
    const lv = r.steps.map((s) => s.level).filter((x): x is number => x !== null);
    const pos = new Map(r.steps.map((s, i) => [s.id, i]));
    const rt = new Map(r.steps.map((s) => [s.id, src.stepRating?.(s.id) ?? Infinity]));
    r.steps.sort((a, b) => (a.level ?? 99) - (b.level ?? 99) || cmpNum(rt.get(a.id)!, rt.get(b.id)!) || pos.get(a.id)! - pos.get(b.id)!);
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
    if (own && src.inTracks && !src.inTracks(s.id, own)) continue;
    const exercises = all.filter((r) => r.sub === s.id).sort(byOrder).map(strip);
    const extra = [...(src.extra?.[s.id] ?? [])];
    if (!exercises.length && !extra.length) continue;
    let a = areas.find((x) => x.id === s.area);
    if (!a) areas.push((a = { id: s.area, name: src.areaName(s.area), subs: [] }));
    a.subs.push({ id: s.id, area: s.area, keyKind: s.keyKind, name: s.name, exercises, extra });
  }
  return { areas, loose: [...loose.values()].map(finish).sort((a, b) => a.order - b.order).map(strip) };
}

// ------------------------------------------------------------------------------------------------ the courses' sources

/** The non-step rows, by sub-area. SPEC §2.3 (owner Q2): the licks library and My phrases sit in the piano's Improvisation · vocabulary
 *  (SPEC-IMPROV-FOLD D5: the Over-a-band studio row is gone; its forms are the stage take's). "Improvisation stages" (the §5 ladder, B5)
 *  is an ordinary row of lines: the k-istage steps, by level. */
const SUB_EXTRA: Partial<Record<SubId, TreeExtra[]>> = { vocabulary: ['licks', 'phrases'] };

/** A course's source: its own sub-areas and steps (subAreas.ts). */
const sourceOf = (course: CourseId): TreeSource => ({
  owns: (family) => familySubs(family).some((s) => courseOfSub(s) === course),
  subs: subAreasOf(course).map((s) => ({ id: s.id, area: s.area, keyKind: s.keyKind, name: s.name })),
  // the area names (areaMap.ts), English in every language
  areaName: (a) => axisName(course, a),
  stepSub: (id) => STEP_SUB[id],
  stepLevel: (id) => contentTier(id),
  stepRating: ratingOf,
  rowName: (family, sub) => EXERCISE_NAME[`${family}@${sub}`],
  narrowName: (family, sub, tracks) => (tracks.length === 1 ? EXERCISE_NAME_NARROW[`${family}@${sub}:${tracks[0]}`] : undefined),
  inTracks: (sub, tracks) => subInTracks(sub as SubId, tracks),
  dropped: (family, sub, tracks) => (familyById(family as FamilyId)?.levels ?? []).filter((l) => STEP_SUB[l.id] === sub && !stepInTracks(l.id, tracks)).length,
  extra: SUB_EXTRA,
});

/** The courses with sub-areas, each with its source. */
let SOURCES: readonly TreeSource[] | null = null;
const sources = (): readonly TreeSource[] => (SOURCES ??= COURSE_IDS.filter((c) => subAreasOf(c).length).map(sourceOf));
/** The source owning the shown families (most of them: a stray family lands in `loose`); null = none. */
export function treeSourceOf(shown: readonly FamilyDef[]): TreeSource | null {
  if (!shown.length) return null;
  return sources().find((s) => shown.filter((f) => s.owns(f.id)).length * 2 > shown.length) ?? null;
}

/** The tree of the shown families (one course's menu); null = their course has no tree source yet. */
export function subTree(shown: readonly FamilyDef[], tracks?: readonly TrackId[], kept?: ReadonlySet<string>): Tree | null {
  const src = treeSourceOf(shown);
  return src ? buildTree(src, shown, tracks, kept) : null;
}

/** The tree steps of a row given as a family (the step list of a By topic row), in the row's order; null = no source. */
export function rowSteps(f: FamilyDef): TreeStep[] | null {
  const t = subTree([f]);
  return t ? [...t.areas.flatMap((a) => a.subs.flatMap((s) => s.exercises)), ...t.loose].flatMap((r) => r.steps) : null;
}
