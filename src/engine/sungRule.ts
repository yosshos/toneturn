// What a sung note in a lesson is graded on — decided by the course (owner 2026-12-02, fix list item 16).
//
// Ear course: the goal is hearing and producing the right notes. A sung note counts when it is the right note: within
// ±65 ¢ of the target's pitch class (any octave), or — in a sequence — its nearest semitone is the target once the
// take's own tuning (the offset its clearly-right notes share) is taken out, so a take sung a little flat throughout
// is not failed for a note that sat a little further off. Intonation is shown as information ("a little low"), never
// as the reason for a miss; a miss says which note was a different note. An octave displacement counts, with an info
// line. A semitone off is a different note in both courses.
//
// Voice course: intonation is the skill. The course's one pass band for a sung note (vocal.passCents: ±65 ¢ below
// 1300, ±60 ¢ from 1300), absolute, and the octave asked for (an interval sung on the wrong side is "octave off").
//
// Pure. One function decides (sungRule); the graders take its numbers.

import type { CourseId } from './courses';
import { passCents } from './vocal';
import { singsIn } from './registry/owner';

export interface SungRule {
  course: 'ear' | 'voice';
  /** A note counts within this many cents of the written pitch (octave-folded). */
  passCents: number;
  /**
   * Ear: the take's own tuning (memory.gradeSungSequence): the median offset of the notes that clearly count (2+);
   * a further note counts when, with that offset taken out, its nearest semitone is the target.
   */
  ownTuning: boolean;
  /** Ear: the right note name in another octave counts (an info line says so). */
  octaveFree: boolean;
}

/** Ear: the written-pitch band kept from before (the old SEQ_TOL_CENTS), so the Ear course never got stricter. */
export const EAR_PASS_CENTS = 65;
/** Ear, own tuning: the nearest semitone (half of one) after the take's common offset is taken out. */
export const EAR_NEAREST_CENTS = 50;
/** Intonation worth a word in an Ear info line (below this it is simply "right"). */
export const EAR_INFO_CENTS = 25;

/** The rule for a sung note in a lesson of this course (no course = Ear: the lesson engine's home). */
export function sungRule(course: CourseId | null | undefined, difficulty?: number): SungRule {
  if (singsIn(course)) return { course: 'voice', passCents: passCents(difficulty), ownTuning: false, octaveFree: false };
  return { course: 'ear', passCents: EAR_PASS_CENTS, ownTuning: true, octaveFree: true };
}

/** Does a single sung note count under the rule? `cents` = signed, octave-folded distance from the target. */
export const sungNoteCounts = (cents: number, rule: SungRule): boolean => Math.abs(cents) <= rule.passCents;

/** Ear info line for a counted single note: "Right note — a little low (−40¢)"; null when nothing to say. */
export function earNoteInfo(cents: number, octave: -1 | 0 | 1, l: 'en' | 'he'): string | null {
  const parts: string[] = [];
  const c = Math.round(cents);
  if (Math.abs(c) >= EAR_INFO_CENTS) parts.push(l === 'en' ? `a little ${c > 0 ? 'high' : 'low'} (${c > 0 ? '+' : '−'}${Math.abs(c)}¢)` : `קצת ${c > 0 ? 'גבוה' : 'נמוך'} (${c > 0 ? '+' : '−'}${Math.abs(c)}¢)`);
  if (octave) parts.push(l === 'en' ? `an octave ${octave > 0 ? 'higher' : 'lower'}` : `אוקטבה ${octave > 0 ? 'מעל' : 'מתחת'}`);
  if (!parts.length) return null;
  return l === 'en' ? `Right note — ${parts.join(', ')}` : `הצליל הנכון — ${parts.join(', ')}`;
}

/** Ear info line for a passed sung sequence: the whole take's tuning and any note sung in another octave. */
export function earSeqInfo(tuning: number | null, octaveNotes: number[], l: 'en' | 'he'): string | null {
  const parts: string[] = [];
  if (tuning !== null && Math.abs(tuning) >= EAR_INFO_CENTS) parts.push(l === 'en' ? `sung a little ${tuning > 0 ? 'high' : 'low'} throughout (${tuning > 0 ? '+' : '−'}${Math.abs(tuning)}¢)` : `כולו קצת ${tuning > 0 ? 'גבוה' : 'נמוך'} (${tuning > 0 ? '+' : '−'}${Math.abs(tuning)}¢)`);
  if (octaveNotes.length) parts.push(l === 'en' ? `note ${octaveNotes.map((i) => i + 1).join(', ')} in another octave` : `צליל ${octaveNotes.map((i) => i + 1).join(', ')} באוקטבה אחרת`);
  if (!parts.length) return null;
  return l === 'en' ? `Right notes — ${parts.join('; ')}` : `הצלילים הנכונים — ${parts.join('; ')}`;
}

/** Ear line for a missed sequence: which notes were different notes (not how in tune the rest were). */
export function earSeqMiss(statuses: readonly string[], extra: number, l: 'en' | 'he'): string | null {
  const wrong = statuses.map((s, i) => (s === 'wrong' ? i + 1 : 0)).filter(Boolean);
  const missed = statuses.map((s, i) => (s === 'missed' ? i + 1 : 0)).filter(Boolean);
  const parts: string[] = [];
  if (wrong.length) parts.push(l === 'en' ? `note ${wrong.join(', ')}: a different note` : `צליל ${wrong.join(', ')}: צליל אחר`);
  if (missed.length) parts.push(l === 'en' ? `note ${missed.join(', ')} not heard` : `צליל ${missed.join(', ')} לא נשמע`);
  if (extra > 0) parts.push(l === 'en' ? `${extra === 1 ? 'an extra note' : `${extra} extra notes`}` : extra === 1 ? 'צליל נוסף' : `${extra} צלילים נוספים`);
  if (!parts.length) return null;
  const s = parts.join('; ');
  return s[0].toUpperCase() + s.slice(1);
}
