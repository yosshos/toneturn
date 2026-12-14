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
import { COURSE_DEFS } from './registry';
import type { Drill } from './drills/types';
import { notesPerBeat } from './drills/analyze';
import { wholeBpm } from './drills/ladder';
import { itemTargetBpm } from './drills/plan';
import { rungTargetNps } from './drills/stages';
import { ARPEGGIO_FACTOR, drillInst, materialFactor, type TierInst } from './drills/tierBounds';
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

type Inst = TierInst;
/** The course's main-mode instrument (the registry's mode 0) when it is a tiered instrument with an nps rung ladder. */
const instOf = (c: CourseId): Inst | null => {
  const i = COURSE_DEFS[c].modes[0].instrument;
  return i && i in ARPEGGIO_FACTOR ? (i as Inst) : null;
};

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
/** A.1 by family (family ids are unique across instruments: piano unprefixed / k-, guitar g-, bass b- and g-bass). */
const FAM_SUB: Readonly<Record<string, string>> = {
  // piano (SKILLS-FIX §2.2 rules 2 and 7: k-switch and the all-3rds k-sharm / g-harm levels are scale technique)
  'k-first': 'scales', scales: 'scales', 'k-modes': 'scales', 'k-mmhm': 'scales', 'k-switch': 'scales', 'k-sharm': 'scales', arpeggios: 'arpeggios', fingers: 'independence', advanced: 'independence', 'k-indep': 'independence',
  // guitar
  'g-first': 'scales', 'g-scales': 'scales', 'g-harm': 'scales', 'g-arps': 'arpeggios', 'g-picking': 'picking', 'g-fingerstyle': 'picking', 'g-flamenco': 'picking', 'g-fretting': 'fretting', 'g-legato': 'fretting', 'g-lead': 'fretting',
  // bass
  'b-first': 'scales', 'b-scale': 'scales', 'b-up-scales': 'scales', 'b-pluck': 'plucking', 'b-pick': 'plucking', 'b-slap': 'plucking', 'g-bass': 'plucking', 'b-up-pizz': 'plucking', 'b-up-arco': 'plucking', 'b-fret': 'fretting', 'b-length': 'fretting', 'b-legato': 'fretting', 'b-ext': 'fretting', 'b-up-pos': 'fretting',
};
/** A key-ladder row whose rung is neither a scale nor an arpeggio rung (A.1: g-speed's other rows → picking hand). */
const FAM_DEFAULT: Readonly<Record<string, string>> = { 'g-speed': 'picking' };

/** A.1: the Technique sub-area of an exercise (a level or a rung of one). */
export function techSubOf(course: CourseId, exerciseId: string): string {
  const subs = TECH_SUBS[course];
  if (subs.length <= 1) return subs[0] ?? 'technique'; // drums: one sub-area
  // SPEC-REPERTOIRE-READING §2.9 (b): a transfer record (xfer:<family>:<tier>) sits in its family's sub-area
  if (exerciseId.startsWith('xfer:')) {
    const f = FAM_SUB[exerciseId.slice(5).split(':')[0]];
    return f && subs.includes(f) ? f : subs[subs.length - 1];
  }
  const levelId = levelOfExercise(exerciseId);
  const fam = familyOfLevel(levelId);
  const direct = FAM_SUB[fam];
  if (direct && subs.includes(direct)) return direct;
  // the key-ladder rows (k-keyx, g-speed): the rung's ladder area wins (scale rungs → scales, arpeggio rungs → arpeggios)
  const inst = instOf(course);
  const area = inst ? rungsOf(inst).get(levelId)?.[0]?.area : undefined;
  if (area === 'scales') return 'scales';
  if (area === 'arpeggios' && subs.includes('arpeggios')) return 'arpeggios';
  const dflt = FAM_DEFAULT[fam];
  if (dflt && subs.includes(dflt)) return dflt;
  // a level moved into Technique from elsewhere (LEVEL_HOME) with no A.1 row: the hand sub-area (the list's last)
  return subs[subs.length - 1];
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
