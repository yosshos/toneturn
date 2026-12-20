// The Encore tile's header (IA 2026-12-07: the Licks tile became Encore; owner 2026-12-19: the lick library is Drills ›
// Improvisation › Vocabulary, so the tile is Encore alone): back, "Encore", and two small segmented tabs — My phrases'
// home (#/encore) and the challenges (#/challenges). A tab replaces the address, so Back leaves the tile instead of walking
// through the tabs.

import type { ReactNode } from 'react';
import '../licks.css';
import { dueLicks, type LickBook } from '../engine/licks';
import { phrasesDueCount } from '../engine/encore/connect';
import { ENCORE_SECTIONS, encoreHash, type EncoreSection } from './licksHub';
import { Icon } from './icons';

const NAME: Record<EncoreSection, { en: string; he: string }> = {
  mine: { en: 'My phrases', he: 'הפראזות שלי' },
  challenges: { en: 'Challenges', he: 'אתגרים' },
};

/** Due today: the library's lick reviews (Drills › Vocabulary) and my phrases' keys (Encore). */
export function licksDue(book: LickBook | undefined, now: Date = new Date()): { library: number; mine: number } {
  const mine = phrasesDueCount(book, now.toISOString());
  return { library: Math.max(0, dueLicks(book?.review, now).length - mine), mine };
}

export function EncoreHead({ lang, section, onBack, book, extra, spark }: { lang: 'he' | 'en'; section: EncoreSection; onBack: () => void; book?: LickBook; extra?: ReactNode; /** The place's sparkline beside the title. */ spark?: ReactNode }) {
  const he = lang === 'he';
  const due = licksDue(book);
  return (
    <>
      <header className="screen-head lk-hub-head">
        <button className="icon-btn" onClick={onBack} aria-label={he ? 'חזרה' : 'Back'}>
          <Icon k="back" />
        </button>
        <h1>{he ? 'הדרן' : 'Encore'}</h1>
        {spark}
        {extra}
      </header>
      <div className="lk-seg" role="tablist" aria-label={he ? 'הדרן' : 'Encore'} data-licks-tabs={section}>
        {ENCORE_SECTIONS.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === section} className={s === section ? 'on' : ''} onClick={() => s !== section && location.replace(`#${encoreHash(s)}`)} data-licks-tab={s}>
            {NAME[s][lang]}
            {s === 'mine' && due.mine > 0 && (
              <span className="lk-seg-n" aria-label={he ? `${due.mine} לחזרה` : `${due.mine} due`}>
                <bdi dir="ltr">{due.mine}</bdi>
              </span>
            )}
          </button>
        ))}
      </div>
    </>
  );
}
