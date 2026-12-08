// The chart palette (SPEC-DESIGN-PASS §4.8, §5.6): one colour per kind of practice, from the SPEC-REDESIGN domain hues
// darkened for marks. No green, no lemon; every mark at least 3:1 on the card in light and dark
// (tests/chartPalette.test.ts). One taxonomy for every minutes chart (engine/progressTime.ts KIND_ROWS): no "Path"
// kind, repertoire is a kind.

import type { KindRow } from '../../../engine/progressTime';

export type Mode = 'light' | 'dark';

/** §4.8 table. Lessons: the spec's lilac darkened to #8B5CF6 (the mockup's value) so it holds 3:1 on white; Logged away
 *  likewise darkened from #CFC6E0 to a quiet lilac grey that still reads as "less" beside the in-app colours. */
export const KIND_COLOR: Record<KindRow, Record<Mode, string>> = {
  drills: { light: '#6D28D9', dark: '#B794F6' },
  pieces: { light: '#D63F84', dark: '#F27BB0' },
  improv: { light: '#C2560E', dark: '#F0915A' },
  ear: { light: '#1F7FC4', dark: '#5FB4F0' },
  lessons: { light: '#8B5CF6', dark: '#A78BFA' },
  games: { light: '#0B8F80', dark: '#3CC4B4' },
  away: { light: '#9384B0', dark: '#8A7BA8' },
  other: { light: '#7A808A', dark: '#9AA0A8' },
};

export const KIND_NAME: Record<KindRow, { en: string; he: string }> = {
  drills: { en: 'Drills', he: 'תרגילים' },
  pieces: { en: 'Pieces & tunes', he: 'יצירות ושירים' },
  improv: { en: 'Improvising', he: 'אלתור' },
  ear: { en: 'Ear & theory', he: 'שמיעה ותיאוריה' },
  lessons: { en: 'Lessons', he: 'שיעורים' },
  games: { en: 'Games', he: 'משחקים' },
  away: { en: 'Away from the app', he: 'מחוץ לאפליקציה' },
  other: { en: 'Other', he: 'אחר' },
};

/** The in-app accent for "Minutes a day" (one series): the Drills purple. */
export const IN_APP = KIND_COLOR.drills;

/** The area hues (§4.8: the same hues in the skill-map order; no #1BAF7A, no #008300). */
export const AREA_PALETTE: Record<Mode, string[]> = {
  light: ['#6D28D9', '#D63F84', '#C2560E', '#1F7FC4', '#8B5CF6', '#0B8F80', '#56607A', '#A3264F'],
  dark: ['#B794F6', '#F27BB0', '#F0915A', '#5FB4F0', '#A78BFA', '#3CC4B4', '#A5B0C4', '#F47394'],
};

/** WCAG relative luminance contrast of two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const n = parseInt(h.slice(1), 16);
    const f = (x: number) => {
      const c = x / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** The card surfaces the marks sit on (studio.css). */
export const CARD: Record<Mode, string> = { light: '#FFFFFF', dark: '#1F1533' };
