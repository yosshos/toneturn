// Two small cards at the top of Today: "continue where I stopped" (SPEC-PATH-TODAY-PRACTICE §3.4 — the same point as
// Practice's, continuePlace.ts) and the workout's one-time question about an area that keeps waiting (SPEC-WORKOUT §9.4).

import { useMemo } from 'react';
import { lastPlace, lastPlaceTitle } from './continuePlace';
import type { DomainId } from '../engine/rating';
import '../todayplan.css';

type Lang = 'he' | 'en';

/** The last place visited in Practice (a piece, a licks section, Improvise, technique) in this course, opened again in
 *  one tap. */
export function ContinueStrip({ lang, course }: { lang: Lang; course: string }) {
  const last = useMemo(() => lastPlace(course), [course]);
  if (!last) return null;
  return (
    <div className="pt-continue today-continue" data-continue-place={last.place} data-today-continue="1">
      <span className="pt-continue-text">
        <small>{lang === 'he' ? 'להמשיך מאיפה שעצרתי' : 'Continue where I stopped'}</small>
        <b dir="auto">{lastPlaceTitle(last, lang)}</b>
      </span>
      <button className="btn primary small" onClick={() => (location.hash = last.hash.replace(/^#/, ''))} data-continue-go="1">
        {lang === 'he' ? 'להמשיך' : 'Continue'}
      </button>
    </div>
  );
}

/**
 * §9.4: "Rhythm keeps waiting. Give it less room in each unit, or keep it?" — asked once, dismissible for two weeks (the
 * caller keeps the date). "Leave it out" was removed 2026-12-03 (owner): topics cannot be left out, only modes and hardware.
 */
export function WaitingAsk({ lang, area, areaName, onLessRoom, onKeep }: { lang: Lang; area: DomainId; areaName: string; onLessRoom: () => void; onKeep: () => void }) {
  const he = lang === 'he';
  return (
    <section className="card wk-waiting" data-waiting-area={area} aria-label={areaName}>
      {/* 2026-12-05 (owner: "keeps waiting … less room?" was unclear): what happened, then what the answer changes */}
      <p dir="auto">
        <b>{he ? `${areaName}: בלי אימון ב־3 מתוך 5 הימים האחרונים.` : `${areaName}: skipped on 3 of the last 5 days.`}</b> {he ? 'פחות צעדים מהתחום הזה בכל יחידה במסלול?' : 'Fewer of its steps in each path unit?'}
      </p>
      <div className="row wk-waiting-actions">
        <button className="btn small ghost" onClick={onLessRoom} data-wait="less">
          {he ? 'פחות צעדים' : 'Fewer steps'}
        </button>
        <button className="btn small ghost" onClick={onKeep} data-wait="keep">
          {he ? 'להשאיר כך' : 'Keep as is'}
        </button>
      </div>
    </section>
  );
}
