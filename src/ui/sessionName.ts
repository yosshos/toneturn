// What a Session history row practised (owner 2026-12-09), where it is known: the names this device kept for the
// session (the piece's title, the drill families, the game — storage/sessionSubjects.ts), else what the row's own ids
// say (the lesson's title, Licks, Encore, the voice drills, an off-app note). Null: only the kind is known.

import { LESSON_META } from '../game/content';
import type { LessonId } from '../engine/lesson';
import { familyById } from '../engine/drills/plan';
import type { FamilyId } from '../engine/drills/types';
import { LOG_NAME, type LogKind } from '../engine/practiceLog';
import { LEVEL_WORDS } from '../engine/levelLabel';
import type { Subject } from '../storage/sessionSubjects';
import { parseRepLesson, repItem } from '../engine/repertoire';

type Lang = 'en' | 'he';
type L = { en: string; he: string };

const BY_LESSON: Record<string, L> = {
  licks: { en: 'Licks', he: 'ליקים' },
  encore: { en: 'Encore', he: 'Encore' },
  'technique-songs': { en: 'Songs', he: 'שירים' },
  'technique-assign': { en: 'Assignment', he: 'משימה' },
  'checkpoint-tech': { en: 'Checkpoint', he: 'נקודת ביקורת' },
  transcribe: { en: 'Transcribe', he: 'תמלול' },
  review: { en: 'Review', he: 'חזרה' },
  'weekly-puzzle': { en: 'Weekly puzzle', he: 'חידה שבועית' },
  placement: LEVEL_WORDS.findLevel,
};
const VOICE: L = { en: 'Voice drills', he: 'תרגילי קול' };
const MY_SONG: L = { en: 'My song', he: 'השיר שלי' };

/** The names joined: at most two, then "+N" (kept on the last name's line). */
export function joinSubjects(xs: readonly Subject[], lang: Lang): string | null {
  if (!xs.length) return null;
  const names = xs.map((x) => (lang === 'he' ? x.he || x.en : x.en));
  const NBSP = String.fromCharCode(160);
  return names.length <= 2 ? names.join(' · ') : `${names.slice(0, 2).join(' · ')}${NBSP}+${names.length - 2}`;
}

/** The row's own ids, read. */
export function staticSubject(r: { sessionId: string; lessonId: string; note?: string }, lang: Lang): string | null {
  const l = r.lessonId ?? '';
  const pick = (x: L) => x[lang] || x.en;
  if (l.startsWith('log:')) {
    const note = r.note?.trim().split(/\r?\n/)[0]?.trim();
    if (note) return note;
    if (r.sessionId.startsWith('piece-')) return null;
    const k = l.slice(4) as LogKind;
    return k in LOG_NAME ? pick(LOG_NAME[k]) : null;
  }
  if (BY_LESSON[l]) return pick(BY_LESSON[l]);
  if (l.startsWith('vocal')) return pick(VOICE);
  if (l.startsWith('my-song-')) return pick(MY_SONG);
  const rep = parseRepLesson(l);
  const item = rep ? repItem(rep.course, rep.id) : undefined;
  if (item) return pick(item.title);
  if (l.startsWith('tech:')) {
    const f = familyById(l.slice(5) as FamilyId);
    return f ? pick(f.title) : null;
  }
  const meta = LESSON_META[l as LessonId];
  if (meta) return pick(meta.title).replace(/\{[nk]\}/g, 'B♭');
  return null;
}

/** The row's name: the kept names, else its ids, else null (the kind names it). */
export function sessionSubject(r: { sessionId: string; lessonId: string; note?: string }, lang: Lang, kept: readonly Subject[]): string | null {
  return joinSubjects(kept, lang) ?? staticSubject(r, lang);
}
