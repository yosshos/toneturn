// The small line after a take (SPEC-PRACTICE-SESSION §11.3; SPEC-XP §10). While the XP switch is off it is the band
// line as before. Once the switch is on (xp.ts xpV2Live) it reads "+15 XP · Stretch" with a Why? that opens one row per
// factor; a take that earned nothing (not real playing) shows only the band word, so there is never a "0 XP".

import { useState } from 'react';
import { bandLine, type TakeBand } from '../engine/stretch';
import { xpTakeLine, xpWhy, type XpResult } from '../engine/xp';
import { isoTokens } from '../engine/drills/isoLatin';
import { BidiText } from './BidiText';
type Lang = 'he' | 'en';

const BAND_ONLY: Record<TakeBand['band'], { he: string; en: string }> = { stretch: { he: 'מתיחה', en: 'Stretch' }, work: { he: 'עבודה', en: 'Work' }, comfort: { he: 'אזור נוחות', en: 'Comfort zone' } };

/** A take's band, with the new XP once `live` (the switch, or a dev view forcing it). */
/** SPEC-IMPROV-FOLD §6.2–§6.3: a take over a ladder chart answers with its block verdict (the one block writer's: clean, almost
 *  = the rules kept and the line under the bar, not = a rule broke, none = not counted) and, in the announced round, the
 *  round so far (takes, clean, and its result after the last). */
export interface ChartVerdict {
  verdict: 'clean' | 'almost' | 'not' | 'none';
  round?: { played: number; of: number; clean: number; result?: 'passed' | 'failed' };
}
export type TakeTip = TakeBand & { xp2?: XpResult; chart?: ChartVerdict };

export function TakeLine({ tip, live, lang, defaultOpen = false }: { tip: TakeTip; live: boolean; lang: Lang; /** The Why? open from the start (a screenshot of that state). */ defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const r = live ? tip.xp2 : undefined;
  const line = r ? (xpTakeLine(r, tip.tryBpm) ?? BAND_ONLY[tip.band]) : bandLine(tip);
  const why = r ? xpWhy(r) : [];
  return (
    <div className="take-line">
      <p className={`drill-band b-${tip.band}`} data-band={tip.band} data-band-reason={tip.reason} {...(r?.real ? { 'data-xp': r.xp } : {})}>
        {lang === 'he' ? <BidiText text={isoTokens(line.he)} /> : line.en}
        {why.length > 0 && (
          <button type="button" className="ng-why" aria-expanded={open} onClick={() => setOpen((x) => !x)} data-why="1">
            {lang === 'he' ? 'למה?' : 'Why?'}
          </button>
        )}
      </p>
      {open && why.length > 0 && (
        <p className="ng-detail take-why">
          {why.map((w, i) => (
            <span key={i}>{lang === 'he' ? <BidiText text={isoTokens(w.he)} /> : w.en}</span>
          ))}
        </p>
      )}
    </div>
  );
}
