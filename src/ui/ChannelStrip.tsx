// The technique hub's small channel line (BUILD-PLAN-2026-11 phase 6; SPEC-EAR-AND-READING §3.1): today's sight dose —
// one short new reading exercise in the key of the day, played at sight (no demo) — and a page of a real piece. The
// weekly channel mix that used to show here is gone (SPEC-PRESENTATION-MODES PM8: the take's mode is chosen by the one
// picker). Small, quiet, one line each.

import type { Drill } from '../engine/drills/types';
import { Icon } from './icons';
import { countNoun } from '../engine/plural';

type Lang = 'he' | 'en';

/** What a run passes to its takes about the channel: the day, and a channel a step or an assignment requires
 *  (SPEC-PATH-TODAY-PRACTICE 4.4, 5.2): it wins over the picker (presentationMode.ts pickMode, rule 6). */
export interface RunChan {
  day: string;
  force?: 'ear' | 'memory';
}

export function ChannelStrip({ lang, sight, onSight, excerpt, onExcerpt }: { /** SPEC-REPERTOIRE-READING §3.1 (P5): a page of a library piece never opened, to read at sight. */ excerpt?: { composer: { en: string; he: string }; bars: number } | null; onExcerpt?: () => void; lang: Lang; sight: { drill: Drill; done: boolean } | null; onSight: (d: Drill) => void }) {
  const he = lang === 'he';
  if (!sight && !excerpt) return null;
  return (
    <div className="ch-strip" data-channel-strip="1">
      {sight && (
        <button type="button" className={`ch-sight ${sight.done ? 'done' : ''}`} onClick={() => onSight(sight.drill)} disabled={sight.done} data-sight-dose={sight.done ? 'done' : 'open'}>
          <Icon k={sight.done ? 'check' : 'book'} size={18} />
          <span>
            <b>{he ? 'קריאה יומית' : 'Daily sight-reading'}</b>
            <small>{sight.done ? (he ? 'נקרא היום' : 'Read today') : he ? 'תרגיל קצר וחדש, מהדף, בלי האזנה לפני' : 'A short new piece, from the page, no listening first'}</small>
          </span>
        </button>
      )}
      {excerpt && onExcerpt && (
        <button type="button" className="ch-sight ch-excerpt" onClick={onExcerpt} data-sight-excerpt="1">
          <Icon k="book" size={18} />
          <span>
            <b>{he ? 'קריאה מיצירה אמיתית' : 'Read a real piece'}</b>
            <small>
              <bdi>{excerpt.composer[lang === 'he' ? 'he' : 'en'].split(' ').pop()}</bdi> · {he ? `${countNoun(excerpt.bars, 'תיבות', 'he')} שלא ראיתם` : `${countNoun(excerpt.bars, 'bars', 'en')} you have not seen`}
            </small>
          </span>
        </button>
      )}
    </div>
  );
}
