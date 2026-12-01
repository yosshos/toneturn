// Browsing the classical library (pure): filters by level, composer, type, technique and style, a search over titles,
// composers, catalogue numbers and techniques (both languages), and the order — by level, essential pieces first.

import type { StyleId } from '../styles';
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

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[.\s]+/g, ' ').trim();

export function matches(x: LibraryItem, q: string): boolean {
  const n = norm(q);
  if (!n) return true;
  const hay = norm([x.title.en, x.title.he, x.composer.en, x.composer.he, x.composerKey, x.catalogue, ...x.technique.flatMap((t) => [TECHNIQUE_NAME[t].en, TECHNIQUE_NAME[t].he])].join(' | '));
  return n.split(' ').every((w) => hay.includes(w));
}

export function browseLibrary(items: LibraryItem[], f: LibFilter, lang: 'en' | 'he'): LibraryItem[] {
  return items
    .filter((x) => (f.level === undefined || x.level === f.level) && (!f.composer || x.composerKey === f.composer) && (!f.type || x.type === f.type) && (!f.technique || x.technique.includes(f.technique)) && (!f.style || x.style === f.style) && (!f.period || x.period === f.period) && (!f.essential || x.essential) && matches(x, f.q ?? ''))
    .sort((a, b) => a.level - b.level || Number(b.essential) - Number(a.essential) || a.composerKey.localeCompare(b.composerKey) || a.title[lang].localeCompare(b.title[lang]));
}

/** The values present (the filter chips show only what the library holds). */
export function facetsOf(items: LibraryItem[]): { levels: number[]; composers: string[]; techniques: TechniqueTag[]; periods: Period[] } {
  const ORDER: Period[] = ['baroque', 'classical', 'romantic', 'impressionist', 'modern'];
  return {
    periods: ORDER.filter((p) => items.some((x) => x.period === p)),
    levels: [...new Set(items.map((x) => x.level))].sort((a, b) => a - b),
    composers: [...new Set(items.map((x) => x.composerKey))].sort((a, b) => a.localeCompare(b)),
    techniques: [...new Set(items.flatMap((x) => x.technique))].sort(),
  };
}
