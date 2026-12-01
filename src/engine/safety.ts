// The safety and legal floor for the closed beta (owner decisions 2026-12-01; docs/ZOOMOUT-PRODUCT-2026-12-01.md
// group 1): one place for the switches and the plain rules, so the screens, the server drafts and the guard tests
// agree. Pure.
import { ageOf, isTeenOrOlder } from './privacy';

/** The legal pages (privacy, terms, children's notice) are drafts until the owner's legal review. While true, every
 *  page shows a visible DRAFT banner. Flip to false only after the review. */
export const LEGAL_DRAFT = true;

/** The parent link (`toneturn_digest`) is OFF until it is rebuilt with sign-in and an expiry (SPEC-TEACHER-VIEW P5,
 *  TEACHER-CLASS 1b). Off: no card, no new links, the digest page says the link is not active. The server refuses too
 *  (migration 20261230000001_toneturn_safety_floor.sql). */
export const PARENT_LINK_ON = false;

/** Classes are 13+ only at launch (owner 2026-12-01): creating and joining a class need a known age of 13 or older.
 *  The server checks the same rule (toneturn_class_create / toneturn_class_join, same migration). */
export const CLASS_MIN_AGE = 13;

/** The minimum age to use the closed beta (invite-only, 13+, free). */
export const BETA_MIN_AGE = 13;

/** Why a class action is closed for this year of birth (null = open). */
export function classAgeBlock(birthYear: number | null | undefined, now = new Date()): 'age-unknown' | 'under-13' | null {
  if (!birthYear) return 'age-unknown';
  return isTeenOrOlder(birthYear, now) ? null : 'under-13';
}

/** Typed by the player to confirm an account deletion (the same word in every language, shown on screen). */
export const DELETE_WORD = 'DELETE';
export const deleteConfirmed = (typed: string) => typed.trim().toUpperCase() === DELETE_WORD;

/** The years offered in a birth-year picker: this year minus 4, back 96 years (newest first). */
export function birthYears(now = new Date()): number[] {
  const top = now.getFullYear() - 4;
  return Array.from({ length: 96 }, (_, i) => top - i);
}

/** True when the year gives an age the app can use (not in the future, not absurd). */
export const plausibleBirthYear = (y: number | null | undefined, now = new Date()) => {
  if (!y || !Number.isInteger(y)) return false;
  const a = ageOf(y, now);
  return a !== null && a >= 3 && y >= 1900;
};
