// The notation engine's two display settings (owner 2026-12-06, L-092 / S-072–S-074 / S-078; Q40 = (a)): ONE pair read
// by every notation view — the staff playhead (NoteViews Playhead: drills, key sessions, the piece coach's staff, the
// sung staff, rhythm staves), ScoreView's cursor and bar highlight, the tab's now column, the drum notation cursor and the
// chord chart's bar strip. Applied once on the document root (a data attribute + a CSS variable), never per screen:
//   · cursor on / off — ON by default at every level; from a high measured reading level a one-line hint suggests trying
//     without it (the switch brings it back at any time);
//   · the current-bar highlight's opacity, 0–1 (0 = off; default 1, today's look).
// Pure helpers + the one DOM write; the settings control is NotationSettings.tsx.

import type { Settings } from '../storage/progress';
import type { ItemState } from '../engine/drills/types';
import { readingArea } from '../engine/progressView';
import { progressStores } from './courseProgress';
import { courseKind } from '../engine/registry/owner';

export interface NotationPrefs {
  cursor: boolean;
  /** The current-bar highlight's opacity, 0 (off) … 1. */
  barAlpha: number;
}

type NotationIn = Pick<Settings, 'notationCursor' | 'notationBarAlpha'>;

/** The prefs from the settings (defaults: cursor on, the highlight at full strength). */
export function notationPrefsOf(s: Partial<NotationIn> | null | undefined): NotationPrefs {
  const a = s?.notationBarAlpha;
  return { cursor: s?.notationCursor !== false, barAlpha: typeof a === 'number' && Number.isFinite(a) ? Math.min(1, Math.max(0, a)) : 1 };
}

/** The one place the prefs reach the screen: `data-cursor="off"` hides every notation cursor, `--bar-now-alpha` scales
 *  every current-bar highlight (CSS in feedback.css / path.css / guitar.css). */
export function applyNotationPrefs(p: NotationPrefs, root: { dataset: DOMStringMap; style: { setProperty: (k: string, v: string) => void } } = document.documentElement): void {
  root.dataset.cursor = p.cursor ? 'on' : 'off';
  root.style.setProperty('--bar-now-alpha', String(p.barAlpha));
}

/**
 * Q38 / Q40 (piano course first): the measured reading level from which the hint "try without the cursor" shows. The
 * Level 0–8 scale (progress-model 2026-11-29): Level 5 reads fluently enough at sight that the cursor is a crutch.
 */
export const CURSOR_HINT_LEVEL = 5;

/** The piano course's measured reading level: the ONE Sight-reading area level (SPEC-REPERTOIRE-READING §3.3, W2: the skill
 *  map's row, progressView `readingArea`, fresh first-contact takes only); null = not measured yet. */
export function pianoReadingLevel(items: Record<string, ItemState>): number | null {
  return readingArea('keys', { ...progressStores(), items })?.level ?? null;
}

/** The hint shows: piano course (keys), cursor still on, reading level at the threshold, not dismissed. */
export function cursorHintDue(o: { course: string | undefined; readingLevel: number | null; cursor: boolean; dismissed: boolean }): boolean {
  return courseKind(o.course) === 'keyboard' && o.cursor && !o.dismissed && o.readingLevel !== null && o.readingLevel >= CURSOR_HINT_LEVEL;
}

/** The hint's one line (EN / HE). */
export const CURSOR_HINT = {
  en: 'Your reading is strong: try without the moving cursor. You can turn it back on here any time.',
  he: 'הקריאה שלכם חזקה: נסו בלי הסמן הנע. אפשר להחזיר אותו כאן בכל רגע.',
};
