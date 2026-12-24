// A tune's facts as a player looks for it (Repertoire's Jazz tab, owner-approved mockup 2026-12-24): its level, its form, its style
// and its home key, read from the standards library's own record (engine/standardsLib). What has no record has none of them: the
// short road tunes and the songs with chords stand under Songs, never at a guessed level. Pure.

import { countNoun } from './plural';
import type { LibEntry } from './repLibrary';
import { standardById, type StandardEntry } from './standardsLib';

type Bi = { en: string; he: string };
const recordOf = (e: Pick<LibEntry, 'std'>): StandardEntry | undefined => standardById(e.std);

/** The level the record gives (0-8); null: the entry has no record. */
export const levelOfTune = (e: Pick<LibEntry, 'std'>): number | null => recordOf(e)?.level ?? null;
/** The home key's pitch class (0 = C). */
export const homeKeyOf = (e: Pick<LibEntry, 'std'>): number | undefined => recordOf(e)?.home?.key;

export type FormId = 'blues' | 'AABA' | 'ABAC' | 'rhythm' | 'modal' | 'other' | 'study';
/** The forms the first filter offers: what is learned on a tune carries over to the next one of its form. */
export const FORMS: readonly { id: FormId; name: Bi }[] = [
  { id: 'blues', name: { en: 'Blues', he: 'בלוז' } },
  { id: 'AABA', name: { en: 'AABA', he: 'AABA' } },
  { id: 'ABAC', name: { en: 'ABAC', he: 'ABAC' } },
  { id: 'rhythm', name: { en: 'Rhythm changes', he: 'ריתם צ׳יינג׳ס' } },
  { id: 'modal', name: { en: 'Modal', he: 'מודאלי' } },
  { id: 'other', name: { en: 'Other forms', he: 'צורות אחרות' } },
  { id: 'study', name: { en: 'Progressions', he: 'מהלכים' } },
];
export function formOf(e: Pick<LibEntry, 'std'>): FormId | null {
  const r = recordOf(e);
  if (!r) return null;
  if (r.kind === 'study-form') return 'study';
  if (r.group === 'modal') return 'modal';
  const n = r.form.name;
  if (n === 'blues' || n === 'rhythm') return n;
  return n.startsWith('AABA') ? 'AABA' : n === 'ABAC' || n.startsWith('ABAB') ? 'ABAC' : 'other';
}
/** Not a tune of its own but what tunes are built on: a blues, a bare form, a progression. */
export const isFormTune = (e: Pick<LibEntry, 'std'>): boolean => ['blues', 'study'].includes(formOf(e) ?? '') || recordOf(e)?.kind === 'form';

/** The styles as words. A record's style that is not here ("pop" on a groove tune) is left unsaid. */
export const STYLE_WORD: Record<string, Bi> = {
  swing: { en: 'swing', he: 'סווינג' },
  bossa: { en: 'bossa', he: 'בוסה' },
  ballad: { en: 'ballad', he: 'בלדה' },
  waltz: { en: 'waltz', he: 'ואלס' },
  rock: { en: 'rock', he: 'רוק' },
};
export const styleOf = (e: Pick<LibEntry, 'std'>): string | undefined => {
  const s = recordOf(e)?.style;
  return s && STYLE_WORD[s] ? s : undefined;
};

/** "32-bar AABA", "swing": the facts a player asks after the key. A chart that holds one part of its form says so ("8 bars of the AABA"). */
export function formWords(e: Pick<LibEntry, 'std'>, lang: 'en' | 'he'): string[] {
  const r = recordOf(e);
  if (!r?.form) return [];
  const he = lang === 'he';
  const { name, bars } = r.form;
  const part = /part of the form only/.test(r.form.note ?? '');
  const n = countNoun(bars, he ? 'תיבות' : 'bars', lang);
  const form = part && /^A/.test(name) ? (he ? `${n} מתוך ${name}` : `${n} of the ${name}`)
    : name === 'blues' ? (he ? `בלוז, ${n}` : `${bars}-bar blues`)
    : name === 'rhythm' ? (he ? `ריתם צ׳יינג׳ס, ${n}` : `rhythm changes, ${n}`)
    : /^A/.test(name) ? (he ? `${n}, ${name}` : `${bars}-bar ${name}`)
    : n;
  const style = styleOf(e);
  return style ? [form, STYLE_WORD[style][lang]] : [form];
}
