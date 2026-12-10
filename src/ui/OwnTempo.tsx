// SPEC-PRACTICE-LOOP §3.7 (owner 2026-12-10): the learner's own tempo — ONE `− ♩ +` control for every module that climbs
// a tempo (pieces, By key, By topic, the daily workout, licks, Encore). It is used between takes, never during one
// (disabled while a take runs). Each tap moves one metronome mark; the choice is kept as marks above (+) or below (−)
// the coach's ask, per screen, until "Coach's tempo" — hands-free goes on with no click between takes. The engine side is
// one resolver (src/engine/challenge.ts ownResolve); the screen only shows its plan and keeps the marks.
// Design (SPEC-DESIGN-PASS §4.1/§4.5, minimal app buttons): two 36 px icon buttons and the ♩ between them on one line, a
// small ghost "Coach's tempo" beside them while a choice is set; the stepper reads left to right in both languages (−
// left, + right, like the numbers); the measuring take's note is one short line under it.

import { Icon } from './icons';
import { useCallback, useState } from 'react';
import { chalMem, ownMeasureLine, type OwnPlan } from '../engine/challenge';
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

/** The control: `plan` is the resolver's answer for the next take; `coach` the coach's ask (♩ as played). */
export function OwnTempo({ lang, plan, coach, steps, onSteps, running, className }: { lang: 'he' | 'en'; plan: OwnPlan; coach: number; steps: number; onSteps: (n: number) => void; running?: boolean; className?: string }) {
  const he = lang === 'he';
  const set = steps !== 0;
  const shown = plan.kind === 'fast' || plan.kind === 'slow' ? plan.bpm : coach;
  const own = plan.kind === 'fast' || plan.kind === 'slow';
  return (
    <div className={`own-tempo${own ? ` own-${plan.kind}` : ''}${className ? ` ${className}` : ''}`} data-own-tempo={plan.kind} data-own-steps={steps} data-own-bpm={Math.round(shown)}>
      <div className="own-row">
        <span className="own-step" dir="ltr">
          <button type="button" className="k-ib own-btn" aria-label={he ? 'לאט יותר' : 'Slower'} title={he ? 'לאט יותר' : 'Slower'} disabled={running || !plan.down} onClick={() => onSteps(steps - 1)} data-own-down="1">
            <Icon k="minus" size={14} />
          </button>
          <span className="own-bpm" aria-live="polite">
            <BidiText text={tempoMark(shown, lang)} />
          </span>
          <button type="button" className="k-ib own-btn" aria-label={he ? 'מהר יותר' : 'Faster'} title={he ? 'מהר יותר' : 'Faster'} disabled={running || !plan.up} onClick={() => onSteps(steps + 1)} data-own-up="1">
            <Icon k="plus" size={14} />
          </button>
        </span>
        {/* coordinator 2026-12-10: the reset shows the coach's own tempo (↺ ♩72) — it fits at 320 and the coach's number
            stands next to the learner's; "Coach's tempo" is its name */}
        {set && (
          <button type="button" className="k-btn k-sm k-ghost own-reset" disabled={running} onClick={() => onSteps(0)} aria-label={he ? 'קצב המאמן' : "Coach's tempo"} title={he ? 'קצב המאמן' : "Coach's tempo"} data-own-reset="1">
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
      {plan.kind === 'measure' && (
        <small className="own-note" data-own-note="measure">
          {ownMeasureLine(lang)}
        </small>
      )}
    </div>
  );
}
