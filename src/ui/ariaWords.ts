// The accessible names of the icon buttons that had a literal English aria-label in a Hebrew screen (owner walk 2026-12-19:
// "Back", "Previous lines", "Next lines"). One table, both languages; the other locales translate it at the screen.
// Guard: tests/ariaWordsGuard.test.ts (no aria-label="English words" literal in a .tsx).
type L = 'he' | 'en';
const ARIA = {
  back: { en: 'Back', he: 'חזרה' },
  prevLines: { en: 'Previous lines', he: 'השורות הקודמות' },
  nextLines: { en: 'Next lines', he: 'השורות הבאות' },
  prevBars: { en: 'Previous bars', he: 'התיבות הקודמות' },
  nextBars: { en: 'Next bars', he: 'התיבות הבאות' },
  chorus: { en: 'Chorus', he: 'סבב' },
  allLessons: { en: 'All lessons', he: 'כל השיעורים' },
} as const;
export const aria = (k: keyof typeof ARIA, lang: L | string | undefined): string => ARIA[k][lang === 'he' ? 'he' : 'en'];
