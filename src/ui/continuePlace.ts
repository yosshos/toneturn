// "Continue where I stopped" at the top of Practice (SPEC-PRACTICE-IA-3 §8, SPEC-PATH-TODAY-PRACTICE §3.4): the last
// place visited in any of the places — its address (a piece page, a licks section, the improv studio, technique) and
// a name for the card. On this device only (localStorage); a blocked storage just shows no card.

import { chartOfPiece, parsePieceKey, type MyChartLike } from '../engine/repLibrary';
import { repItem } from '../engine/repertoire';
import { engineArg, repViewOf } from './practiceRoutes';
import { encoreSectionOf } from './licksHub';

export type PlaceId = 'technique' | 'licks' | 'repertoire' | 'improv' | 'games' | 'lessons';
export interface LastPlace {
  place: PlaceId;
  /** The address to open again (with '#'). */
  hash: string;
  /** What it was, in the player's language when it was saved. */
  title: string;
  at: string;
  /** Course separation (owner 2026-12-05): the course the place was visited in; an unstamped (older) place is shown in
   *  no course. */
  course?: string;
}

/** One last place per course (owner 2026-12-05: courses fully separate). The course-less v1 key is no longer read. */
const KEY = 'toneturn.lastPlace.v2';
const keyOf = (course: string) => `${KEY}.${course}`;
const MAX_AGE_MS = 14 * 86400000;

/** The place a route belongs to (null = not a place's screen). */
export function placeOfRoute(route: string): PlaceId | null {
  // owner 2026-12-19: the licks and the ear steps are Drills content; the `licks` place is the Encore tile (its row id)
  if (route === 'drills' || route === 'vocal' || route === 'transcribe-coach') return 'technique';
  if (route === 'encore' || route === 'challenges') return 'licks';
  if (route === 'repertoire' || route === 'charts' || route === 'pieces' || route === 'classical' || route === 'mysong' || route === 'songs') return 'repertoire';
  if (route === 'improv') return 'improv';
  if (route === 'learned') return 'lessons';
  return null;
}

export function rememberPlace(p: Omit<LastPlace, 'at' | 'course'> & { course: string }, now = new Date()): void {
  try {
    localStorage.setItem(keyOf(p.course), JSON.stringify({ ...p, at: now.toISOString() }));
  } catch {
    /* private mode */
  }
}

const PLACE_NAME: Record<PlaceId, { en: string; he: string }> = {
  technique: { en: 'Drills', he: 'תרגילים' },
  licks: { en: 'Encore', he: 'הדרן' },
  repertoire: { en: 'Repertoire', he: 'רפרטואר' },
  improv: { en: 'Improvise', he: 'אלתור' },
  games: { en: 'Games', he: 'משחקים' },
  lessons: { en: 'Lessons', he: 'שיעורים' },
};
const ENCORE_SEC = { mine: { en: 'My phrases', he: 'הפראזות שלי' }, challenges: { en: 'Challenges', he: 'אתגרים' } } as const;

/** The card's name for a place's address: "Repertoire · Autumn Leaves", "Licks · Transcribe", "Improvise". */
export function placeTitle(route: string, hash: string, lang: 'en' | 'he', myCharts?: MyChartLike[]): string {
  const place = placeOfRoute(route);
  const base = place ? PLACE_NAME[place][lang] : '';
  if (place === 'repertoire') {
    const ref = parsePieceKey(repViewOf(hash).piece ?? engineArg(hash));
    let name: string | null = null;
    if (ref?.kind === 'rep' && ref.course) name = repItem(ref.course, ref.id)?.title[lang] ?? null;
    else if (ref) name = chartOfPiece(ref, lang, myCharts)?.title ?? null;
    return name ? `${base} · ${name}` : base;
  }
  if (place === 'licks') return `${base} · ${ENCORE_SEC[encoreSectionOf(hash)][lang]}`;
  if (route === 'transcribe-coach') return `${base} · ${lang === 'he' ? 'צעדים לאוזן' : 'Ear steps'}`;
  return base;
}

/** The card's name in the language shown now (UI review 0.145.12: a place saved while the app was in English said
 *  "Technique" on the Hebrew card). Re-derived from the address; the saved title is the fallback (my charts' names). */
export function lastPlaceTitle(last: LastPlace, lang: 'en' | 'he', myCharts?: MyChartLike[]): string {
  const route = last.hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? '';
  const t = placeTitle(route, last.hash, lang, myCharts);
  if (!t) return last.title;
  // a piece of mine is not in the library: keep the saved name after the place, in today's language
  if (last.place === 'repertoire' && !t.includes(' · ') && last.title.includes(' · ')) return `${t} · ${last.title.split(' · ').slice(1).join(' · ')}`;
  return t;
}

/** The last place visited in this course (null when the last place was in another course, or saved before courses
 *  were stamped). */
export function lastPlace(course: string, now = Date.now()): LastPlace | null {
  try {
    const v = JSON.parse(localStorage.getItem(keyOf(course)) ?? 'null') as LastPlace | null;
    if (!v || !v.hash || !v.place || now - new Date(v.at).getTime() > MAX_AGE_MS) return null;
    return v.course === course ? v : null;
  } catch {
    return null;
  }
}
