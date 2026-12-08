// The drills hub's words (owner 2026-12-01, docs/ANALYSIS-TECHNIQUE-NAME.md): the container of every instrument drill is
// "Drills / תרגילים"; each course says in one line what it holds; the topic chips are the skill-map areas. "Technique"
// is only the narrow area (scales, arpeggios, fingers, both hands at speed — SPEC-SKILL-MAP §2.1); drums call it
// "Rudiments". Pure.

import type { CourseId } from '../engine/courses';
import { COURSE_SECTIONS, sectionOfFamily } from '../engine/courseSections';
import { homeAxisOf } from '../engine/daHome';
import { sectionAxisName } from './labels';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';
import type { CourseWith, HubInst } from '../engine/registry';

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

const COURSE_OF: Record<DrillInst, DrillCourse> = { piano: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' };
export const drillCourseOf = (inst: DrillInst | undefined): DrillCourse => COURSE_OF[inst ?? 'piano'] ?? BOUNDARY_DEFAULTS.drillCourseDefault;

/** SPEC-SKILL-MAP §3: tunes, gigs, pop songs, classical pieces and the key licks are Repertoire, beside rank. */
const REPERTOIRE = new Set(['k-tune', 'k-gig', 'k-pop', 'k-classic', 'k-keylick', 'g-tune', 'g-gig', 'b-tune', 'b-gig']);

/**
 * The skill-map area a family's chip sits under: Repertoire first (SM §3), then the family's primary axis
 * (daHome.ts, SM §3.1–§3.3), then its course section (drums, and anything the axis map leaves out), else 'other'.
 */
export function drillAreaOf(inst: DrillInst | undefined, family: string): string {
  if (REPERTOIRE.has(family)) return 'repertoire';
  const course = drillCourseOf(inst);
  return homeAxisOf(course as CourseId, family, '') ?? sectionOfFamily(course as CourseId, family)?.id ?? 'other';
}

/** The areas in the skill map's order, then Repertoire, then anything else. */
export function drillAreaOrder(inst: DrillInst | undefined): string[] {
  return [...(COURSE_SECTIONS[drillCourseOf(inst)] ?? []).map((s) => s.id), 'repertoire', 'other'];
}

/** An area chip's name: the skill map's own (drums call the technique area "Rudiments", SM §2.4). */
export function drillAreaName(inst: DrillInst | undefined, area: string): L {
  const course = drillCourseOf(inst);
  if (area === 'repertoire') return { en: 'Repertoire', he: 'רפרטואר' };
  if (area === 'other') return { en: 'More', he: 'עוד' };
  // PM §8.6 / G2-i (owner 2026-11-29): a section reads as its v7 area's English name in every locale (no Hebrew area names)
  const ax = sectionAxisName(course, area);
  if (ax) return { en: ax, he: ax };
  const sec = COURSE_SECTIONS[course]?.find((s) => s.id === area)?.name.en ?? area;
  return { en: sec, he: sec };
}
