// A step closed by its Harmony step (docs/mock-closed-step.html, owner-approved 2026-12-18): the pieces every browse
// surface draws — the plain outline lock, the one "Needs:" line, the legend line — and the one way a tap opens the Harmony
// step (gapOpen.ts: App's drill route, the step's brief page). Which steps are closed comes from the one gate only
// (engine/needs.ts closedSteps); no surface checks on its own.

import { useState } from 'react';
import { closedSteps, opensWith, stepNames, type ClosedBy } from '../engine/needs';
import { STEP_SUB, SUB_AREAS } from '../engine/subAreas';
import type { ItemState } from '../engine/drills/types';
import { countNoun } from '../engine/plural';
import { BidiText } from './BidiText';
import { LineIcon } from './LineIcon';
import { openGapTarget } from './gapOpen';

type Lang = 'en' | 'he';

/** Open a step at its brief page (its first drill; App's gap route). */
export function openStep(stepId: string): void {
  openGapTarget({ levelId: stepId, exerciseId: stepId, key: -1, minor: false });
}

/** The plain outline lock (the chrome's line-icon set, not a Paper tile). */
/** A path step's gate (Progress › What's next, the path's live surface): a piano technique step's closedSteps entry. */
export function closedOfPathStep(x: { step: { kind: string; ladder?: { ref: string } } }, items: Record<string, ItemState>): ClosedBy | null {
  return x.step.kind === 'tech' && x.step.ladder ? (closedSteps(items).get(x.step.ladder.ref) ?? null) : null;
}

export function LockIcon({ size = 20 }: { size?: number }) {
  return <LineIcon k="lock" size={size} className="cs-lock" />;
}

/** "Needs: Shells on ii–V–I" / "צריך קודם: …" in the accent (it reads as the action). */
export function NeedsLine({ c, lang, className = '' }: { c: ClosedBy; lang: Lang; className?: string }) {
  return (
    <small className={`cs-need ${className}`} dir="auto" data-closed-by={c.open}>
      <BidiText text={c.line[lang]} />
    </small>
  );
}

/** The legend line of the lock (every mark has its legend). */
export function ClosedLegendRow({ lang }: { lang: Lang }) {
  return (
    <div data-legend-closed="1">
      <dt>
        <span className="cs-lockchip" aria-hidden="true">
          <LockIcon size={15} />
        </span>
      </dt>
      <dd>
        {lang === 'he' ? (
          <>
            {'סגור עד שעוברים את השלב שלו ב־'}
            <bdi dir="ltr">Harmony</bdi>
            {'. נגיעה בו פותחת את השלב הזה.'}
          </>
        ) : (
          'Closed until its Harmony step is passed. Tap it: that step opens.'
        )}
      </dd>
    </div>
  );
}

/** The legend as its own small block (skill map, path), same look as the Drills legend. */
export function ClosedLegend({ lang }: { lang: Lang }) {
  return (
    <div className="tt-legend cs-legend" data-tree-legend="closed">
      <p className="tt-legend-h">{lang === 'he' ? 'מה הסימנים אומרים' : 'What the marks mean'}</p>
      <dl>
        <ClosedLegendRow lang={lang} />
      </dl>
    </div>
  );
}

/**
 * On a run of a Harmony step: before its first clean take, one quiet line "Then this opens: …" (the steps waiting only
 * for it); once a take opens them, one line "Opened" with their names and a small "Go" (a 0.4 s fade; no confetti, no
 * sound, no extra screen). Read from the one gate (closedSteps / opensWith), snapshot at the run's start.
 */
export function RunOpens({ items, stepId, lang }: { items: Record<string, ItemState>; stepId: string | null | undefined; lang: Lang }) {
  const [before] = useState(() => new Set(closedSteps(items).keys()));
  if (!stepId) return null;
  const now = closedSteps(items);
  const opened = [...before].filter((id) => !now.has(id));
  const he = lang === 'he';
  if (opened.length) {
    const names = stepNames(opened);
    const sub = SUB_AREAS.find((s) => s.id === STEP_SUB[opened[0]])?.name;
    return (
      <div className="cs-openline" data-run-opened={opened.join(' ')}>
        <span className="cs-g" aria-hidden="true">
          <LineIcon k="unlock" size={18} />
        </span>
        <span>
          <small>{he ? 'נפתח' : 'Opened'}</small>
          {names && (
            <b dir="auto">
              <BidiText text={names[lang]} />
            </b>
          )}
          {sub && (
            <small dir="auto">
              <BidiText text={`${he ? sub.he : sub.en} · ${he ? countNoun(opened.length, 'שלבים', 'he') : countNoun(opened.length, 'steps', 'en')}`} />
            </small>
          )}
        </span>
        <button type="button" className="cs-go" onClick={() => openStep(opened[0])} data-run-opened-go={opened[0]}>
          {he ? 'אליו' : 'Go'}
        </button>
      </div>
    );
  }
  const opens = opensWith(stepId, items);
  const names = stepNames(opens);
  if (!names) return null;
  return (
    <p className="cs-then" dir="auto" data-run-then={opens.join(' ')}>
      {he ? 'אחר כך נפתח: ' : 'Then this opens: '}
      <b>
        <BidiText text={names[lang]} />
      </b>
    </p>
  );
}
