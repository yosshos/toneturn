// The drills hub's words (owner 2026-12-01, docs/ANALYSIS-TECHNIQUE-NAME.md): the container of every instrument drill is
// "Drills / תרגילים"; each course says in one line what it holds; the topic chips are the skill-map areas. "Technique"
// is only the narrow area (scales, arpeggios, fingers, both hands at speed — SPEC-SKILL-MAP §2.1); drums call it
// "Rudiments". Pure.

import type { CourseId } from '../engine/courses';
import { areaName, areaOf, areasOf } from '../engine/areaMap';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';
import type { CourseWith, HubInst } from '../engine/registry';
import type { TrackId } from '../engine/styles';
import { hasTracks, soleTrack } from '../engine/tracks';

type L = { en: string; he: string };
export type DrillInst = HubInst;
export type DrillCourse = CourseWith<'drills'>;

/** What each course's drills hold (the hub's subtitle and the Practice row), accurate to its families. */
export const DRILLS_BLURB: Record<DrillCourse | 'voice', L> = {
  keys: { en: 'Scales, voicings, comping, lines — measured on the keys', he: 'סולמות, וויסינגים, ליווי, קווים — במדידה על הקלידים' },
  guitar: { en: 'Scales, chords, comping, lines — measured on your guitar', he: 'סולמות, אקורדים, ליווי, קווים — במדידה על הגיטרה' },
  bass: { en: 'Plucking, grooves, walking lines, reading — measured on your bass', he: 'פריטה, גרובים, בס מהלך, קריאה — במדידה על הבס' },
  drums: { en: 'Rudiments, grooves, fills, reading — measured on your kit', he: 'רודימנטים, גרובים, מעברים, קריאה — במדידה על המערכת' },
  voice: { en: 'Pitch, range, scat, harmony, sight-singing', he: 'גובה, מנעד, סקאט, הרמוניה, שירה מהדף' },
};

/** The same line for a learner with ONE track on the piano (owner 2026-12-19, AUDIT-FIRSTRUN S5/S6): the line names that
 *  track's material only, the shared one stays for two tracks. */
const DRILLS_BLURB_TRACK: Partial<Record<TrackId, L>> = {
  classical: { en: 'Scales, arpeggios, études, reading — measured on the keys', he: 'סולמות, ארפג׳ים, אטיודים, קריאה — במדידה על הקלידים' },
  jazz: { en: 'Scales, voicings, comping, lines — measured on the keys', he: 'סולמות, וויסינגים, ליווי, קווים — במדידה על הקלידים' },
};
/** A course's Drills line, for the learner's tracks (the piano's one-track learner reads their track's line). */
export const drillsBlurb = (course: DrillCourse | 'voice', tracks?: readonly TrackId[]): L => {
  const only = hasTracks(course) ? soleTrack(tracks) : null;
  return (only && DRILLS_BLURB_TRACK[only]) || DRILLS_BLURB[course];
};

const COURSE_OF: Record<DrillInst, DrillCourse> = { piano: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' };
export const drillCourseOf = (inst: DrillInst | undefined): DrillCourse => COURSE_OF[inst ?? 'piano'] ?? BOUNDARY_DEFAULTS.drillCourseDefault;

/**
 * The skill-map area a family's chip sits under: the family's area in the area map (SKILLS-FIX §2.2; tunes, gigs, pop
 * songs, classical pieces and the key licks are Repertoire, SM §3; the shared lick book is Improvisation), else 'other'.
 */
export function drillAreaOf(inst: DrillInst | undefined, family: string): string {
  return areaOf(drillCourseOf(inst) as CourseId, family) ?? 'other';
}

/** The areas in the skill map's order (Repertoire last, where the course has it), then anything else. */
export function drillAreaOrder(inst: DrillInst | undefined): string[] {
  const ids = areasOf(drillCourseOf(inst)).map((a) => a.id);
  return [...ids, ...(ids.includes('repertoire') ? [] : ['repertoire']), 'other'];
}

/** An area chip's name: the skill map's own (drums call the technique area "Rudiments", SM §2.4). */
export function drillAreaName(inst: DrillInst | undefined, area: string): L {
  const course = drillCourseOf(inst);
  // SKILLS-FIX K2 / SM D10: every area name stays English in every locale, Repertoire too (drums have no such area)
  if (area === 'repertoire') return { en: 'Repertoire', he: 'Repertoire' };
  if (area === 'other') return { en: 'More', he: 'עוד' };
  // PM §8.6 / G2-i (owner 2026-11-29): an area reads as its English name in every locale (no Hebrew area names)
  const ax = areaName(course, area);
  return { en: ax, he: ax };
}
