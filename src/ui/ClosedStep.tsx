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
      {/* mock-lh-foundations-pending.html frame 1: the line ends in a chevron (it opens the step), flipped in RTL */}
      <svg className="cs-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </small>
  );
}

/** The status bars as a legend swatch (the same markup as StatusLadder compact): none lit = new, all lit = clean. */
const Bars = ({ on }: { on: boolean }) => (
  <span className={`sl sl-compact st-${on ? 'clean' : 'new'}`} aria-hidden="true">
    <span className="sl-bars" dir="ltr">
      {[0, 1, 2].map((i) => (
        <i key={i} className={on ? 'on' : ''} style={{ height: `${5 + i * 2}px` }} />
      ))}
    </span>
  </span>
);
/** mock-lh-foundations-pending.html frame 1: beside the lock, the two states an open step shows in the list. */
export function OpenLegendRows({ lang }: { lang: Lang }) {
  const he = lang === 'he';
  return (
    <>
      <div data-legend-open="new">
        <dt>
          <Bars on={false} />
        </dt>
        <dd>{he ? 'חדש: עוד לא נוגן. פתוח בכל עת.' : 'New: not played yet. Open any time.'}</dd>
      </div>
      <div data-legend-open="clean">
        <dt>
          <Bars on />
        </dt>
        <dd>{he ? 'נקי: נוגן נקי.' : 'Clean: played clean.'}</dd>
      </div>
    </>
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
