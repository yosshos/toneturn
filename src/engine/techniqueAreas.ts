// The Technique group's exercises (docs/SPEC-AREA-MEASURE.md §3.3, D6; SPEC-SKILL-MAP §4.3, Appendix A.1): rung
// exercises with their pass tempo, and the Technique sub-areas. Pure, catalogue data only.
//
//   • `rungTiersOf(course, levelId, home)`: the nps rung tiers of a Technique scale / arpeggio row above the level's home
//     tier (topLadder.ts `rungTiers`; bass only at its RSL steps); each is its own exercise `<levelId>#r<t>` at tier t.
//     Rungs inside content areas (`b-chord`, `g-harm-1`) are not exercises: they count once at their home tier there.
//   • `rungBpm(d, t)`: the rung's pass tempo, SM §4.3 as written:
//     wholeBpm(rungTargetNps(t, inst, factor) × 60 / notesPerBeat(d), itemTargetBpm(d)).
//   • `techSubOf(course, exerciseId)`: the exercise's Technique sub-area (piano scales / arpeggios / independence; guitar
//     scales / arpeggios / picking / fretting; bass scales / plucking / fretting; drums one), and `TECH_SUBS` in order.

import type { CourseId } from './courses';
import type { Drill } from './drills/types';
import { notesPerBeat } from './drills/analyze';
import { wholeBpm } from './drills/ladder';
import { itemTargetBpm } from './drills/plan';
import { rungTargetNps } from './drills/stages';
import { drillInst, materialFactor } from './drills/tierBounds';
import { rungTiers, topRungs, type TopRung } from './drills/topLadder';

/** The rung exercise id suffix: `<levelId>#r<t>`. */
export const RUNG_SEP = '#r';
export const rungId = (levelId: string, t: number): string => `${levelId}${RUNG_SEP}${t}`;
/** The level of an exercise id (a rung's level, or the id itself). */
export const levelOfExercise = (id: string): string => {
  const i = id.indexOf(RUNG_SEP);
  return i < 0 ? id : id.slice(0, i);
};
/** The family of a level id (`scales-8` → `scales`, `k-keyx-3` → `k-keyx`). */
export const familyOfLevel = (levelId: string): string => levelOfExercise(levelId).replace(/-\d+$/, '');

type Inst = 'piano' | 'guitar' | 'bass';
const instOf = (c: CourseId): Inst | null => (c === 'keys' ? 'piano' : c === 'guitar' || c === 'bass' ? c : null);

const RUNGS = new Map<Inst, Map<string, TopRung[]>>();
function rungsOf(inst: Inst): Map<string, TopRung[]> {
  let m = RUNGS.get(inst);
  if (m) return m;
  m = new Map();
  for (const r of topRungs(inst)) if (!r.view) m.set(r.id, [...(m.get(r.id) ?? []), r]);
  RUNGS.set(inst, m);
  return m;
}

/** The nps rung tiers of a Technique level above its home tier (empty when it has none). The caller passes only levels
 *  of the Technique axis (content-area rungs never become exercises, SM §4.3). */
export function rungTiersOf(course: CourseId, levelId: string, home: number): number[] {
  const inst = instOf(course);
  if (!inst) return [];
  const ts = new Set<number>();
  for (const r of rungsOf(inst).get(levelId) ?? []) if (r.max !== undefined || r.steps) for (const t of rungTiers(r)) if (t > home) ts.add(t);
  return [...ts].sort((a, b) => a - b);
}

/** SM §4.3 the rung's pass tempo (♩) on a drill of its level. */
export function rungBpm(d: Drill, t: number): number {
  const inst = drillInst(d);
  return wholeBpm((rungTargetNps(t, inst, materialFactor(d, inst)) * 60) / notesPerBeat(d), itemTargetBpm(d));
}

// ------------------------------------------------------------------------------------------------ sub-areas (A.1)

export const TECH_SUBS: Readonly<Record<CourseId, readonly string[]>> = {
  keys: ['scales', 'arpeggios', 'independence'],
  guitar: ['scales', 'arpeggios', 'picking', 'fretting'],
  bass: ['scales', 'plucking', 'fretting'],
  drums: ['rudiments'],
  voice: [],
  ear: [],
};
const FAM_SUB: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  keys: { 'k-first': 'scales', scales: 'scales', 'k-modes': 'scales', 'k-mmhm': 'scales', arpeggios: 'arpeggios', fingers: 'independence', advanced: 'independence', 'k-indep': 'independence' },
  guitar: { 'g-first': 'scales', 'g-scales': 'scales', 'g-arps': 'arpeggios', 'g-picking': 'picking', 'g-fingerstyle': 'picking', 'g-flamenco': 'picking', 'g-fretting': 'fretting', 'g-legato': 'fretting', 'g-lead': 'fretting' },
  bass: { 'b-first': 'scales', 'b-scale': 'scales', 'b-up-scales': 'scales', 'b-pluck': 'plucking', 'b-pick': 'plucking', 'b-slap': 'plucking', 'g-bass': 'plucking', 'b-up-pizz': 'plucking', 'b-up-arco': 'plucking', 'b-fret': 'fretting', 'b-length': 'fretting', 'b-legato': 'fretting', 'b-ext': 'fretting', 'b-up-pos': 'fretting' },
};
/** A level moved into Technique from elsewhere (LEVEL_HOME) with no A.1 row: the instrument's hand sub-area. */
const FALLBACK: Readonly<Record<string, string>> = { keys: 'independence', guitar: 'fretting', bass: 'fretting', drums: 'rudiments' };

/** A.1: the Technique sub-area of an exercise (a level or a rung of one). */
export function techSubOf(course: CourseId, exerciseId: string): string {
  if (course === 'drums') return 'rudiments';
  const levelId = levelOfExercise(exerciseId);
  const fam = familyOfLevel(levelId);
  const direct = FAM_SUB[course]?.[fam];
  if (direct) return direct;
  // the key-ladder rows (k-keyx, g-speed): the rung's ladder area wins (scale rungs → scales, arpeggio rungs → arpeggios)
  const inst = instOf(course);
  const area = inst ? rungsOf(inst).get(levelId)?.[0]?.area : undefined;
  if (area === 'scales') return 'scales';
  if (area === 'arpeggios' && TECH_SUBS[course].includes('arpeggios')) return 'arpeggios';
  if (course === 'guitar' && fam === 'g-speed') return 'picking';
  return FALLBACK[course] ?? TECH_SUBS[course][0] ?? 'technique';
}

/** The sub-area names (the bar names the one holding the rank back, §3.3). */
export const TECH_SUB_NAME: Readonly<Record<string, { en: string; he: string }>> = {
  scales: { en: 'Scales', he: 'סולמות' },
  arpeggios: { en: 'Arpeggios', he: 'ארפג׳יו' },
  independence: { en: 'Independence', he: 'עצמאות ידיים' },
  picking: { en: 'Picking hand', he: 'יד פורטת' },
  plucking: { en: 'Plucking hand', he: 'יד פורטת' },
  fretting: { en: 'Fretting hand', he: 'יד לוחצת' },
  rudiments: { en: 'Rudiments', he: 'רודימנטים' },
};
