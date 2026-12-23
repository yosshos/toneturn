// The "I play well" start, for a learner who skipped the level test (owner 2026-12-23).
//
// Without a test, Technique and the other areas of a keys learner who said "I play well" had no placement at all, so their
// Progress rows led from the first steps (Level 0: minor triads, one octave). The self-report is now a PRIOR start, the same
// kind of record a teacher's start is (placedRec.ts `self`, `teacher`): where practice enters, never a level reached. It is
// derived on read and stored nowhere, so no level is shown as earned and nothing counts as passed; the test's own placement
// replaces it at once (the course counts as tested), and so does the area's first recorded pass (practice evidence).
// The tier is the one the level test starts a "well" learner's probes at (testPlacement SELF_REPORT_WELL_TIER) — a guess
// of the owner's 2026-12-23 brief, not a measured value. 'new' and 'bit' get none.
import { areasOf } from './areaMap';
import type { CourseId } from './courses';
import type { CourseStartMap } from './courseStart';
import type { AxisStore } from './progressSources';
import { SELF_REPORT_WELL_TIER } from './testPlacement';

/** The courses whose self-report is read as a prior start (the keys' Technique was the reported case). */
export const SELF_PRIOR_COURSES: readonly CourseId[] = ['keys'];

/** Per course, the tier its "I play well" learner starts at: only a course with no level test taken yet. */
export function selfPriorsOf(courseStart: CourseStartMap | undefined, tested: (c: CourseId) => boolean): Readonly<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const c of SELF_PRIOR_COURSES) if (courseStart?.[c]?.report === 'well' && !tested(c)) out[c] = SELF_REPORT_WELL_TIER;
  return out;
}

/** The axis store with the prior start read where the area has no placement of its own and no recorded pass. */
export function withSelfPrior(axis: AxisStore, prior: Readonly<Record<string, number>> | undefined): AxisStore {
  if (!prior || !Object.keys(prior).length) return axis;
  return {
    ...axis,
    placedTier: (c, a) => {
      const own = axis.placedTier(c, a);
      const t = prior[c];
      if (own !== null || t === undefined) return own;
      const def = areasOf(c).find((x) => x.id === a);
      // (Repertoire's start comes from the other areas', never from a self-report)
      return def && !def.repertoire && axis.passes(c, a).length === 0 ? t : null;
    },
  };
}
