// Repertoire's two tabs (IA 2026-12-07, owner): one Repertoire tile, Jazz and Classical inside it, ordered by the style
// focus (a classical main style puts Classical first). Jazz is the repertoire list (standards, songs, my charts); Classical
// is the classical library. A tab replaces the address, so Back leaves Repertoire instead of walking the tabs.
import type { CourseId } from '../engine/courses';

export type RepTab = 'jazz' | 'classical';
/** The courses whose Repertoire has a Classical tab (the classical library exists for their instrument). */
export const REP_CLASSICAL: readonly CourseId[] = ['keys', 'guitar'];
export const repHasClassical = (c: CourseId | undefined | null): boolean => !!c && REP_CLASSICAL.includes(c);

const NAME: Record<RepTab, { en: string; he: string }> = { jazz: { en: 'Jazz', he: 'ג׳אז' }, classical: { en: 'Classical', he: 'קלאסי' } };

export function RepTabs({ lang, on, classicalFirst, onPick }: { lang: 'en' | 'he'; on: RepTab; classicalFirst?: boolean; onPick: (t: RepTab) => void }) {
  const order: RepTab[] = classicalFirst ? ['classical', 'jazz'] : ['jazz', 'classical'];
  return (
    <div className="c2-tabs rep-tabs" role="tablist" aria-label={lang === 'he' ? 'סגנון' : 'Style'} data-rep-tabs={on}>
      {order.map((t) => (
        <button key={t} type="button" role="tab" aria-selected={t === on} className={t === on ? 'on' : ''} onClick={() => t !== on && onPick(t)} data-rep-style={t}>
          {NAME[t][lang]}
        </button>
      ))}
    </div>
  );
}
