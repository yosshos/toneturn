// SPEC-PRACTICE-LOOP §3.7 (owner 2026-12-10): the learner's own tempo — ONE `− ♩ +` control for every module that climbs
// a tempo (pieces, By key, By topic, the daily workout, licks, Encore). Owner 2026-12-11: never locked — a tap during a
// take applies to the NEXT take ("next ♩N" at once); a take that keeps the coach's tempo says why in one line. Each tap moves one metronome mark; the choice is kept as marks above (+) or below (−)
// the coach's ask, per screen, until "Coach's tempo" — hands-free goes on with no click between takes. The engine side is
// one resolver (src/engine/challenge.ts ownResolve); the screen only shows its plan and keeps the marks.
// Design (SPEC-DESIGN-PASS §4.1/§4.5, minimal app buttons): two 36 px icon buttons and the ♩ between them on one line, a
// small ghost "Coach's tempo" beside them while a choice is set; the stepper reads left to right in both languages (−
// left, + right, like the numbers); the measuring take's note is one short line under it.

import { Icon } from './icons';
import { useCallback, useRef, useState } from 'react';
import { chalMem, ownHoldLine, ownMarks, ownTopLine, type OwnPlan } from '../engine/challenge';
import { tempoMark } from '../engine/drills/isoLatin';
import { BidiText } from './BidiText';

const KEY = 'tt.ownTempo.';
/** Own faster takes missed in a row before the control offers the coach's tempo (coordinator 2026-12-10; never switched by itself). */
export const OWN_MISS_HINT = 3;

/** The newest own-tempo takes (the one log, chalMem.own): the last OWN_MISS_HINT all faster and missed. */
export function ownMissRun(): boolean {
  const xs = chalMem.own.slice(-OWN_MISS_HINT);
  return xs.length === OWN_MISS_HINT && xs.every((e) => e.k === 'fast' && !e.clean);
}

/** The learner's marks for one screen (`scope`), kept on this device until "Coach's tempo" (never-lose-progress). */
export function useOwnSteps(scope: string): [number, (n: number) => void] {
  const read = (): number => {
    try {
      const v = Number(localStorage.getItem(KEY + scope));
      return Number.isFinite(v) ? Math.max(-12, Math.min(12, Math.round(v))) : 0;
    } catch {
      return 0;
    }
  };
  const [steps, setSteps] = useState<number>(read);
  const set = useCallback(
    (n: number) => {
      const v = Math.max(-12, Math.min(12, Math.round(n)));
      setSteps(v);
      try {
        if (v) localStorage.setItem(KEY + scope, String(v));
        else localStorage.removeItem(KEY + scope);
      } catch {
        /* storage off: the choice holds for this visit */
      }
    },
    [scope],
  );
  return [steps, set];
}

/** A list run's opening (listOpen: an untimed meet, the warm-up, the measuring take) keeps the coach's tempo: the plan
 *  says why (owner 2026-12-11: never a silently ignored choice). */
export function heldBy(plan: OwnPlan, open: { kind: string } | null | undefined): OwnPlan {
  const h = !open ? null : open.kind === 'meet' ? 'untimed' : open.kind === 'warm' ? 'warm' : open.kind === 'measure' ? 'measure' : null;
  return h ? { ...plan, bpm: plan.bpm, kind: h === 'measure' ? 'measure' : 'coach', hold: h } : plan;
}

/** Owner 2026-12-11: the marks the running take started with — a tap during a take changes the control at once ("next
 *  ♩88") but the take on the screen keeps its tempo; the new marks apply when the next take starts. */
export function useStepsAtTake(steps: number, running: boolean): number {
  const at = useRef(steps);
  if (!running) at.current = steps;
  return at.current;
}

/** The control: `plan` is the resolver's answer for the next take; `coach` the coach's ask (♩ as played). */
/** Owner 2026-12-11 (the control was locked most of a session): the state the control is in — what a tap does now, and
 *  the one short line it shows when the choice cannot apply. Pure: the sweep test reads it for every module state. */
export interface OwnView {
  /** The ♩ shown (the next take's tempo). */
  bpm: number;
  /** "next ♩88": the take running now is not the one the choice applies to. */
  next: boolean;
  /** `−` / `+` can be tapped (only the grid's ends stop them; a running take never does). */
  down: boolean;
  up: boolean;
  /** Why the choice waits, or why a button stops (one short line); null when everything applies. */
  reason: string | null;
}
export function ownView(plan: OwnPlan, coach: number, steps: number, lang: 'he' | 'en', running = false): OwnView {
  const own = plan.kind === 'fast' || plan.kind === 'slow';
  // the learner's own ♩ even while a held take keeps the coach's: the choice is visible at once ("next ♩88")
  const mine = steps !== 0 ? ownMarksCapped(plan, coach, steps) : coach;
  const bpm = own ? plan.bpm : mine;
  const held = steps !== 0 && !!plan.hold && !own;
  const reason = held ? ownHoldLine(plan.hold!, lang) : !plan.up && plan.top ? ownTopLine(plan.top, lang) : !plan.down && steps < 0 ? (lang === 'he' ? 'זה הקצב הנמוך ביותר.' : 'That is the lowest mark.') : null;
  return { bpm, next: running || held, down: plan.down, up: plan.up, reason };
}
/** The learner's marks off the coach's ask, never over the cap the plan carries. */
function ownMarksCapped(plan: OwnPlan, coach: number, steps: number): number {
  const b = ownMarks(coach, steps);
  return plan.top && b > plan.top ? Math.max(coach, plan.top) : b;
}

export function OwnTempo({ lang, plan, coach, steps, onSteps, running, className }: { lang: 'he' | 'en'; plan: OwnPlan; coach: number; steps: number; onSteps: (n: number) => void; /** A take is running: taps still work and apply to the next take ("next ♩88"). */ running?: boolean; className?: string }) {
  const he = lang === 'he';
  const set = steps !== 0;
  const v = ownView(plan, coach, steps, lang, running);
  const shown = v.bpm;
  const own = plan.kind === 'fast' || plan.kind === 'slow';
  return (
    <div className={`own-tempo${own ? ` own-${plan.kind}` : ''}${className ? ` ${className}` : ''}`} data-own-tempo={plan.kind} data-own-steps={steps} data-own-bpm={Math.round(shown)} data-own-next={v.next ? '1' : undefined} data-own-reason={v.reason ? '1' : undefined}>
      <div className="own-row">
        <span className="own-step" dir="ltr">
          <button type="button" className="k-ib own-btn" aria-label={he ? 'לאט יותר' : 'Slower'} title={!v.down && v.reason ? v.reason : he ? 'לאט יותר' : 'Slower'} disabled={!v.down} onClick={() => onSteps(steps - 1)} data-own-down="1">
            <Icon k="minus" size={14} />
          </button>
          <span className="own-bpm" aria-live="polite">
            {v.next && <small className="own-next">{he ? 'הבא ' : 'next '}</small>}
            <BidiText text={tempoMark(shown, lang)} />
          </span>
          <button type="button" className="k-ib own-btn" aria-label={he ? 'מהר יותר' : 'Faster'} title={!v.up && v.reason ? v.reason : he ? 'מהר יותר' : 'Faster'} disabled={!v.up} onClick={() => onSteps(steps + 1)} data-own-up="1">
            <Icon k="plus" size={14} />
          </button>
        </span>
        {/* coordinator 2026-12-10: the reset shows the coach's own tempo (↺ ♩72) — it fits at 320 and the coach's number
            stands next to the learner's; "Coach's tempo" is its name */}
        {set && (
          <button type="button" className="k-btn k-sm k-ghost own-reset" onClick={() => onSteps(0)} aria-label={he ? 'קצב המאמן' : "Coach's tempo"} title={he ? 'קצב המאמן' : "Coach's tempo"} data-own-reset="1">
            <span className="k-btn-l" dir="ltr">
              <Icon k="again" size={14} /> <BidiText text={tempoMark(coach, lang)} />
            </span>
          </button>
        )}
      </div>
      {plan.kind === 'fast' && !running && ownMissRun() && (
        <small className="own-note" data-own-note="miss">
          {he ? `${OWN_MISS_HINT} החמצות בקצב שלכם. קצב המאמן: ` : `${OWN_MISS_HINT} misses at your tempo. Coach's tempo: `}
          <BidiText text={tempoMark(coach, lang)} />
        </small>
      )}
      {/* owner 2026-12-11: a held choice / a stopped button says why, in one short line (never silently locked) */}
      {v.reason && !(plan.kind === 'fast' && !running && ownMissRun()) && (
        <small className="own-note" data-own-note={plan.kind === 'measure' ? 'measure' : plan.hold ?? 'limit'}>
          {v.reason}
        </small>
      )}
    </div>
  );
}
