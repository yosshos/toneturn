// L-155 (owner 2026-12-08): the learning pace in Settings → Learning. The pace is always automatic (learnerRate.ts sets
// it from how fast the learner improves; no manual speed control, owner decision). "Reset my pace" clears the rate book
// after a confirm: from today on the pace is measured again from scratch (resetRateBook; synced, so another device's
// older events never bring it back).
import { useState } from 'react';
import type { Settings } from '../storage/progress';
import { resetRateBook, rateResetDay } from '../engine/mastery/learnerRate';
import { localDayOf } from '../engine/localDay';
import { Button, Card } from './kit';

type Lang = 'en' | 'he';
const TX = {
  title: { en: 'Learning pace', he: 'קצב הלמידה' },
  auto: { en: 'Auto', he: 'אוטומטי' },
  hint: { en: 'Set from how fast you improve.', he: 'נקבע לפי קצב ההתקדמות שלך.' },
  reset: { en: 'Reset my pace', he: 'לאפס את הקצב שלי' },
  ask: { en: 'Measure your pace again from today?', he: 'למדוד את הקצב מחדש מהיום?' },
  yes: { en: 'Reset', he: 'לאפס' },
  no: { en: 'Cancel', he: 'ביטול' },
  done: { en: 'Measured again from today.', he: 'נמדד מחדש מהיום.' },
};

export function PaceCard({ lang, s, onChange }: { lang: Lang; s: Settings; onChange: (p: Partial<Settings>) => void }) {
  const [asking, setAsking] = useState(false);
  const today = localDayOf();
  const resetToday = rateResetDay(s.learnerRates) === today;
  return (
    <Card className="pace-card" data-pace-card="1" title={TX.title[lang]} trailing={<b data-pace-mode="auto">{TX.auto[lang]}</b>}>
      <p className="field-hint">{TX.hint[lang]}</p>
      {asking ? (
        <div className="pace-confirm" role="group" aria-label={TX.reset[lang]} data-pace-confirm="1">
          <p className="field-hint">{TX.ask[lang]}</p>
          <div className="pace-btns">
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                onChange({ learnerRates: resetRateBook(s.learnerRates, today) });
                setAsking(false);
              }}
              data-pace-reset-yes="1"
            >
              {TX.yes[lang]}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAsking(false)} data-pace-reset-no="1">
              {TX.no[lang]}
            </Button>
          </div>
        </div>
      ) : (
        <div className="pace-btns">
          <Button size="sm" variant="ghost" onClick={() => setAsking(true)} data-pace-reset="1">
            {TX.reset[lang]}
          </Button>
          {resetToday && (
            <span className="field-hint" data-pace-reset-done="1">
              {TX.done[lang]}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}
