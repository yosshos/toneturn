// Repertoire's two tabs (IA 2026-12-07, owner): one Repertoire tile, Jazz and Classical inside it, ordered by the style
// focus (a classical main style puts Classical first). Jazz is the repertoire list (standards, songs, my charts); Classical
// is the classical library. A tab replaces the address, so Back leaves Repertoire instead of walking the tabs.
import type { CourseId } from '../engine/courses';
import { COURSE_NAV } from './courseRows';
import { Segmented } from './kit';

export type RepTab = 'jazz' | 'classical';
/** Does the course's Repertoire have a Classical tab (COURSE_NAV.classicalTab: the classical library exists for its instrument)? */
export const repHasClassical = (c: CourseId | undefined | null): boolean => !!c && !!COURSE_NAV[c]?.classicalTab;

const NAME: Record<RepTab, { en: string; he: string }> = { jazz: { en: 'Jazz', he: 'ג׳אז' }, classical: { en: 'Classical', he: 'קלאסי' } };

/** §8.2.1: the Jazz / Classical `Segmented` (kit) under the head; a tab replaces the address. */
export function RepTabs({ lang, on, classicalFirst, onPick }: { lang: 'en' | 'he'; on: RepTab; classicalFirst?: boolean; onPick: (t: RepTab) => void }) {
  const order: RepTab[] = classicalFirst ? ['classical', 'jazz'] : ['jazz', 'classical'];
  return <Segmented role="tablist" label={lang === 'he' ? 'סגנון' : 'Style'} value={on} options={order.map((t) => ({ id: t, label: NAME[t][lang] }))} onChange={(t) => t !== on && onPick(t)} data-rep-tabs={on} />;
}
