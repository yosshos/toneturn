// The technique hub's small channel line (BUILD-PLAN-2026-11 phase 6; SPEC-EAR-AND-READING §3.1, §5, §8.1): this
// week's channel mix and why ("reading 28%: the gap between ear and reading is still large"), and today's sight dose —
// one short new reading exercise in the key of the day, played at sight (no demo). Small, quiet, one line each.

import type { Drill } from '../engine/drills/types';
import { mixReason, type Mix, type Strong } from '../engine/presentation';
import { mixLine, weekLine } from '../engine/channelPlan';
import { Icon } from './icons';
import { countNoun } from '../engine/plural';

type Lang = 'he' | 'en';

/** What a technique run needs to present items by mastery (channelPlan.runPresentation). */
export interface RunChan {
  strong: Strong;
  mix: Mix | null;
  day: string;
  /** A step or an assignment that requires a channel (SPEC-PATH-TODAY-PRACTICE 4.4, 5.2): it wins over the mix. */
  force?: 'ear' | 'memory';
}

export function ChannelStrip({ lang, mix, strong, sight, onSight, measured, noMix, excerpt, onExcerpt }: { /** SPEC-REPERTOIRE-READING §3.1 (P5): a page of a library piece never opened, to read at sight. */ excerpt?: { composer: { en: string; he: string }; bars: number } | null; onExcerpt?: () => void; /** SPEC-DESIGN-PASS §6.4: the Drills hub keeps the daily sight-reading only (the mix lives on Progress › Skills › Charts). */ noMix?: boolean; lang: Lang; mix: Mix; strong: Strong; sight: { drill: Drill; done: boolean } | null; onSight: (d: Drill) => void; /** SPEC-EAR-AND-READING §5: this week's measured shares (every place), beside the target mix. */ measured?: { ear: number; page: number; memory: number } | null }) {
  const he = lang === 'he';
  if (noMix && !sight && !excerpt) return null;
  return (
    <div className="ch-strip" data-channel-strip="1">
      {!noMix && (
      <p className="ch-mix" data-channel-mix={`${Math.round(mix.strong * 100)}/${Math.round(mix.weak * 100)}/${Math.round(mix.memory * 100)}`}>
        <b>{he ? 'השבוע' : 'This week'}</b> <span>{mixLine(mix, strong, lang)}</span>
        <small>{mixReason(mix, strong, lang)}</small>
        {measured && (
          <small className="ch-measured" data-channel-measured={`${Math.round(measured.ear * 100)}/${Math.round(measured.page * 100)}/${Math.round(measured.memory * 100)}`}>
            {weekLine(measured, lang)}
          </small>
        )}
      </p>
      )}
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
