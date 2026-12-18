// Browsing the classical library (pure): filters by level, composer, type, technique and style, a search over titles,
// composers, catalogue numbers and techniques (both languages), and the order — by level, then easiest first inside the
// level (owner 2026-12-13, engine/library/levelStep.ts), then essential, composer and the catalogue in natural order.

import type { StyleId } from '../styles';
import { collectionOf } from './collections';
import { byDifficulty } from './levelStep';
import { TECHNIQUE_NAME, type LibraryItem, type LibraryType, type Period, type TechniqueTag } from './schema';

export interface LibFilter {
  level?: number;
  composer?: string;
  type?: LibraryType;
  technique?: TechniqueTag;
  style?: StyleId;
  /** The style period inside classical (Baroque, Classical, Romantic …). */
  period?: Period;
  essential?: boolean;
  q?: string;
}

// accents and niqqud off, the Hebrew geresh / gershayim as the typed ' and ", "op100" / "bwv846" / "K331" split from their number
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[׳’‘`]/g, "'")
    .replace(/[״“”„]/g, '"')
    .toLowerCase()
    .replace(/(\p{L})(\d)/gu, '$1 $2')
    .replace(/[.,:;()"\s]+/g, ' ')
    .trim();

// each item's normalised search text, built once (the library has 100+ items and the search runs on every keystroke)
const HAY = new WeakMap<LibraryItem, string>();
const hayOf = (x: LibraryItem): string => {
  let h = HAY.get(x);
  if (h === undefined) {
    const c = collectionOf(x);
    h = norm([x.title.en, x.title.he, x.composer.en, x.composer.he, x.composerKey, x.catalogue, c.name.en, c.name.he, ...x.technique.flatMap((t) => [TECHNIQUE_NAME[t].en, TECHNIQUE_NAME[t].he])].join(' | '));
    HAY.set(x, h);
  }
  return h;
};

export function matches(x: LibraryItem, q: string): boolean {
  return matchWords(x, norm(q));
}
/** `matches` on an already-normalised query (browseLibrary normalises it once, not per item). */
function matchWords(x: LibraryItem, n: string, words: string[] = n.split(' ')): boolean {
  if (!n) return true;
  const hay = hayOf(x);
  return words.every((w) => hay.includes(w));
}

/** A level filter that finds nothing (an empty level, or no match there with the other filters): the nearest level
 *  that has pieces with the same other filters (the lower one on a tie), or null. */
export function nearestLevel(items: LibraryItem[], f: LibFilter, lang: 'en' | 'he'): number | null {
  if (f.level === undefined) return null;
  const lv = f.level;
  const levels = [...new Set(browseLibrary(items, { ...f, level: undefined }, lang).map((x) => x.level))];
  if (!levels.length || levels.includes(lv)) return null;
  return levels.sort((a, b) => Math.abs(a - lv) - Math.abs(b - lv) || a - b)[0];
}

export function browseLibrary(items: LibraryItem[], f: LibFilter, lang: 'en' | 'he'): LibraryItem[] {
  const n = norm(f.q ?? '');
  const words = n.split(' ');
  return items
    .filter((x) => (f.level === undefined || x.level === f.level) && (!f.composer || x.composerKey === f.composer) && (!f.type || x.type === f.type) && (!f.technique || x.technique.includes(f.technique)) && (!f.style || x.style === f.style) && (!f.period || x.period === f.period) && (!f.essential || x.essential) && matchWords(x, n, words))
    .sort(difficultyOrder(lang));
}

/** The lists' order (owner 2026-12-13): level, easiest first inside it, then the catalogue order. */
export const difficultyOrder = (lang: 'en' | 'he') => byDifficulty<LibraryItem>((a, b) => libraryOrder(a, b, lang));

const NAT = { numeric: true, sensitivity: 'base' } as const;
// (perf: one collator per locale — String#localeCompare with options builds one on every comparison; same order)
const COLL = new Map<string, Intl.Collator>();
const coll = (lang: string): Intl.Collator => {
  let c = COLL.get(lang);
  if (!c) COLL.set(lang, (c = new Intl.Collator(lang, NAT)));
  return c;
};
/** SPEC-DESIGN-PASS §8.2 sort: level, essential first, composer, then the catalogue and title in natural order
 *  (`numeric`: "No. 2" before "No. 10", not "No. 1, 10, 13 … 2"). */
export function libraryOrder(a: LibraryItem, b: LibraryItem, lang: 'en' | 'he'): number {
  return a.level - b.level || Number(b.essential) - Number(a.essential) || coll('en').compare(a.composerKey, b.composerKey) || coll('en').compare(a.catalogue, b.catalogue) || coll(lang).compare(a.title[lang], b.title[lang]);
}

// The one status order of every list of pieces (library/standing.ts, re-exported here): learned → in progress → the rest.
export { compareStanding, sortByStanding, type PieceStanding, type Standing } from './standing';

/** The values present (the filter chips show only what the library holds). */
export function facetsOf(items: LibraryItem[]): { levels: number[]; composers: string[]; techniques: TechniqueTag[]; periods: Period[] } {
  const ORDER: Period[] = ['renaissance', 'baroque', 'classical', 'romantic', 'impressionist', 'modern', 'jazz-roots'];
  return {
    periods: ORDER.filter((p) => items.some((x) => x.period === p)),
    levels: [...new Set(items.map((x) => x.level))].sort((a, b) => a - b),
    composers: [...new Set(items.map((x) => x.composerKey))].sort((a, b) => a.localeCompare(b)),
    techniques: [...new Set(items.flatMap((x) => x.technique))].sort(),
  };
}
