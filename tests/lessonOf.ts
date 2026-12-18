// Test helpers over the one lesson resolver (SPEC-LESSONS-PASS §2.1, lessonFor): an item key → its lesson. A
// "tech:<family>" key reads the family's first level (the retired family keys are gone; carry-forward replaced them).
import { lessonFor } from '../src/content/lessonKeys';
import type { MiniLesson } from '../src/content/miniTypes';
import { familyById } from '../src/engine/drills/plan';
import type { FamilyId } from '../src/engine/drills/types';

const item = (key: string): string => {
  const m = /^tech:(.+)$/.exec(key);
  const fam = m ? familyById(m[1] as FamilyId) : undefined;
  return fam?.levels[0] ? `tech:${fam.levels[0].id}` : key;
};
/** The lesson an item opens (null: none). */
export const unitLesson = (key: string): MiniLesson | null => lessonFor(item(key))?.lesson ?? null;
/** The id of the lesson an item opens. */
export const lessonOf = (key: string): string | undefined => unitLesson(key)?.id;
/** A technique / vocal path level's item key when it opens a lesson, else null. */
export const ladderLessonKey = (kind: string, ladder: { family: string; ref: string }): string | null => (lessonFor(`${kind === 'vocal' ? 'vocal' : 'tech'}:${ladder.ref}`) ? `${kind === 'vocal' ? 'vocal' : 'tech'}:${ladder.ref}` : null);
