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

/** The Hebrew topic name of an English area name (owner 2026-12-08: every string of the drills hub in both languages).
 *  The hub's chips and group labels are topic filters (labels.ts: navigation and topic filters stay translated); the
 *  skill map and Progress keep the English area names (owner 2026-11-29). The technique / rudiments names come from the
 *  course sections. */
const AREA_HE: Record<string, string> = {
  Touch: 'מגע',
  Time: 'זמן',
  'Harmony & voicings': 'הרמוניה ווויסינגים',
  Harmony: 'הרמוניה',
  Comping: 'ליווי',
  Improvisation: 'אלתור',
  'By ear': 'משמיעה',
  'Sight-reading': 'קריאה מהדף',
  'Solo piano': 'פסנתר סולו',
  'Chord-melody': 'אקורד־מלודיה',
  'Time & groove': 'זמן וגרוב',
  'Lines & harmony': 'קווים והרמוניה',
  Coordination: 'תיאום',
  Grooves: 'גרובים',
  'Fills & form': 'מעברים וצורה',
  Repertoire: 'רפרטואר',
};

/** An area chip's name: the skill map's own (drums call the technique area "Rudiments", SM §2.4), in the UI language. */
export function drillAreaName(inst: DrillInst | undefined, area: string): L {
  const course = drillCourseOf(inst);
  if (area === 'repertoire') return { en: 'Repertoire', he: 'רפרטואר' };
  if (area === 'other') return { en: 'More', he: 'עוד' };
  const sec = COURSE_SECTIONS[course]?.find((s) => s.id === area)?.name;
  const en = sectionAxisName(course, area) ?? sec?.en ?? area;
  // the section's own Hebrew when its English is the area's (Technique, Rudiments, Reading …), else the topic table
  const he = AREA_HE[en] ?? (sec && sec.en === en ? sec.he : null) ?? sec?.he ?? en;
  return { en, he };
}
