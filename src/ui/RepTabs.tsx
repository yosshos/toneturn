// Repertoire's two tabs (IA 2026-12-07, owner): one Repertoire tile, Jazz and Classical inside it, ordered by the style
// focus (a classical main style puts Classical first). Jazz is the repertoire list (standards, songs, my charts); Classical
// is the classical library. A tab replaces the address, so Back leaves Repertoire instead of walking the tabs.
import { useEffect } from 'react';
import type { CourseId } from '../engine/courses';
import { COURSE_NAV } from './courseRows';
import { Segmented } from './kit';
import type { TrackId } from '../engine/styles';
import { soleTrack } from '../engine/tracks';

export type RepTab = 'jazz' | 'classical';
/** Does the course's Repertoire have a Classical tab (COURSE_NAV.classicalTab: the classical library exists for its instrument)? */
export const repHasClassical = (c: CourseId | undefined | null): boolean => !!c && !!COURSE_NAV[c]?.classicalTab;

const NAME: Record<RepTab, { en: string; he: string }> = { jazz: { en: 'Jazz', he: 'ג׳אז' }, classical: { en: 'Classical', he: 'קלאסי' } };

/** §8.2.1: the Jazz / Classical `Segmented` (kit) under the head; a tab replaces the address. */
export function RepTabs({ lang, on, classicalFirst, onPick, tracks, onAdd }: { lang: 'en' | 'he'; on: RepTab; classicalFirst?: boolean; onPick: (t: RepTab) => void; /** The learner's own tracks (tracks.ts): with one track there is nothing to switch between, so the switch is a small
   *  "Add the other track" link (owner 2026-12-19, AUDIT-FIRSTRUN S5). */ tracks?: readonly TrackId[]; onAdd?: () => void }) {
  if (soleTrack(tracks)) {
    return (
      <button type="button" className="link rep-add-track" onClick={onAdd} data-rep-add-track="1">
        {lang === 'he' ? 'להוסיף את המסלול השני' : 'Add the other track'}
      </button>
    );
  }
  const order: RepTab[] = classicalFirst ? ['classical', 'jazz'] : ['jazz', 'classical'];
  return <Segmented role="tablist" label={lang === 'he' ? 'סגנון' : 'Style'} value={on} options={order.map((t) => ({ id: t, label: NAME[t][lang] }))} onChange={(t) => t !== on && onPick(t)} data-rep-tabs={on} />;
}

/** The address replaced once (a route that is not the learner's: `#/repertoire` is the jazz list, a classical-only learner's
 *  Repertoire is the classical library). */
export function ReplaceHash({ to }: { to: string }) {
  useEffect(() => {
    if (location.hash !== to) location.replace(to);
  }, [to]);
  return null;
}
