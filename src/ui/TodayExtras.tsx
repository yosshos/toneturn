// Small lines and cards at the top of Today: the one next step (under the plan's title), "continue where I stopped" (SPEC-PATH-TODAY-PRACTICE §3.4 — the same point as
// Practice's, continuePlace.ts) and the workout's one-time question about an area that keeps waiting (SPEC-WORKOUT §9.4).

import { useMemo } from 'react';
import { lastPlace, lastPlaceTitle } from './continuePlace';
import type { DomainId } from '../engine/rating';
import { Button, Card } from './kit';
import type { CourseId } from '../engine/courses';
import type { Progress } from '../storage/progress';
import { useNextSteps } from './courseProgress';
import { NextStepName } from './NextStepName';
import { LineIcon } from './LineIcon';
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
      <Button size="sm" variant="ghost" onClick={() => (location.hash = last.hash.replace(/^#/, ''))} data-continue-go="1">
        {lang === 'he' ? 'להמשיך' : 'Continue'}
      </Button>
    </div>
  );
}

/** The one next step (engine/nextStep.ts) on Today: the same step Progress names; a tap opens Progress, where it starts. */
export function TodayNextStep({ lang, course, progress, onOpen }: { lang: Lang; course: CourseId; progress: Pick<Progress, 'drillItems' | 'vocal'>; onOpen: () => void }) {
  const next = useNextSteps(course, progress)[0];
  if (!next?.doNext) return null;
  return (
    <button type="button" className="wk-next-step" onClick={onOpen} data-today-next="1">
      <span>
        {lang === 'he' ? 'הצעד הבא: ' : 'Next step: '}
        <NextStepName next={next} lang={lang} />
      </span>
      <LineIcon k="chev" size={14} className="c2-chev" />
    </button>
  );
}

/**
 * §9.4: "Rhythm keeps waiting. Give it less room in each unit, or keep it?" — asked once, dismissible for two weeks (the
 * caller keeps the date). "Leave it out" was removed 2026-12-03 (owner): topics cannot be left out, only modes and hardware.
 */
export function WaitingAsk({ lang, area, areaName, onLessRoom, onKeep }: { lang: Lang; area: DomainId; areaName: string; onLessRoom: () => void; onKeep: () => void }) {
  const he = lang === 'he';
  return (
    <Card className="wk-waiting" data-waiting-area={area}>
      {/* 2026-12-05 (owner: "keeps waiting … less room?" was unclear): what happened, then what the answer changes */}
      <p dir="auto">
        <b>{he ? `${areaName}: בלי אימון ב־3 מתוך 5 הימים האחרונים.` : `${areaName}: skipped on 3 of the last 5 days.`}</b> {he ? 'פחות צעדים מהתחום הזה בכל יחידה במסלול?' : 'Fewer of its steps in each path unit?'}
      </p>
      <div className="wk-waiting-actions">
        <Button size="sm" variant="ghost" onClick={onLessRoom} data-wait="less">
          {he ? 'פחות צעדים' : 'Fewer steps'}
        </Button>
        <Button size="sm" variant="ghost" onClick={onKeep} data-wait="keep">
          {he ? 'להשאיר כך' : 'Keep as is'}
        </Button>
      </div>
    </Card>
  );
}
