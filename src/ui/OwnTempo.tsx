// SPEC-PRACTICE-LOOP §3.7 (owner 2026-12-10): the learner's own tempo — ONE `− ♩ +` control for every module that climbs
// a tempo (pieces, By key, By topic, the daily workout, licks, Encore). Owner 2026-12-11: never locked — a tap during a
// take applies to the NEXT take ("next ♩N" at once); a take that keeps the coach's tempo says why in one line. Each tap moves one metronome mark; the choice is kept as marks above (+) or below (−)
// the coach's ask, per screen, until "Coach's tempo" — hands-free goes on with no click between takes. The engine side is
// one resolver (src/engine/challenge.ts ownResolve); the screen only shows its plan and keeps the marks.
// Design (SPEC-DESIGN-PASS §4.1/§4.5, minimal app buttons): two 36 px icon buttons and the ♩ between them on one line, a
// small ghost "Coach's tempo" beside them while a choice is set; the stepper reads left to right in both languages (−
// left, + right, like the numbers); the measuring take's note is one short line under it.

import { Icon } from './icons';
import { Button, IconButton, Input, Tap } from './kit';
import { useCallback, useEffect, useRef, useState } from 'react';
import { chalMem, ownHoldLine, ownMarks, ownStepsTo, ownTopLine, type OwnPlan } from '../engine/challenge';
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

/** The anchor of a coach's ask: its bars and its ♩ (a new step = a new anchor). Null: no ask of its own (held). */
export const ownAnchor = (t: { from: number; to: number; tempo: number } | null | undefined): string | null => (t ? `${t.from}-${t.to}@${Math.round(t.tempo)}` : null);
/** A tap during a take: "~" + the ask it was tapped on (applies to the next take served). */
const PENDING = '~';
/**
 * Owner 2026-12-13 (the Minuet: a hand-raised tempo rode on into the coach's next step — the coach said ♩140, the take
 * ran at ♩168): with an `anchor` (the coach's ask the choice was made against: its bars and ♩), the choice holds only
 * while the coach keeps that ask — the take it was made for, and its repeats at the same step. When the coach names a new
 * step the anchor changes and the choice drops back to 0: the take starts at exactly the tempo the coach said.
 * Pure: the steps that apply (the hook below and its test read it).
 */
export function anchoredSteps(steps: number, at: string | undefined, anchor: string | null | undefined): number {
  if (!steps || !anchor) return steps;
  // a tap during a take ("~" + the ask it was tapped on): it applies to the next take served
  if (at?.startsWith(PENDING)) return steps;
  // (a choice kept without an anchor — before 2026-12-13 — is the carried-over offset this rule ends)
  return at === anchor ? steps : 0;
}

/** The learner's marks for one screen (`scope`), kept on this device (never-lose-progress): until "Coach's tempo", or —
 *  with an `anchor` — until the coach picks a new step (anchoredSteps). A tap during a take (`running`) is anchored to the
 *  next take the coach serves. */
/** The most marks kept (owner 2026-12-13: the fine stops near the target take more taps — a typed ♩140 over a ♩78 ask is
 *  ~15 stops; the 120 % cap stops + long before this). */
export const OWN_STEPS_MAX = 40;
export function useOwnSteps(scope: string, anchor?: string | null, running = false): [number, (n: number) => void] {
  const read = (): { steps: number; at: string | undefined } => {
    try {
      const v = Number(localStorage.getItem(KEY + scope));
      return { steps: Number.isFinite(v) ? Math.max(-OWN_STEPS_MAX, Math.min(OWN_STEPS_MAX, Math.round(v))) : 0, at: localStorage.getItem(KEY + scope + '.at') ?? undefined };
    } catch {
      return { steps: 0, at: undefined };
    }
  };
  const [st, setSt] = useState(read);
  const write = useCallback(
    (v: number, at: string | undefined) => {
      setSt({ steps: v, at });
      try {
        if (v) localStorage.setItem(KEY + scope, String(v));
        else localStorage.removeItem(KEY + scope);
        if (v && at !== undefined) localStorage.setItem(KEY + scope + '.at', at);
        else localStorage.removeItem(KEY + scope + '.at');
      } catch {
        /* storage off: the choice holds for this visit */
      }
    },
    [scope],
  );
  const steps = anchoredSteps(st.steps, st.at, anchor);
  // the coach named a new step: the choice is spent (off storage too: a reload starts at the coach's ask). A choice tapped
  // during a take takes the anchor of the next take served — a new ask, or the same ask once its next take starts
  const wasRunning = useRef(running);
  useEffect(() => {
    const started = running && !wasRunning.current;
    wasRunning.current = running;
    if (!anchor || !st.steps) return;
    if (st.at?.startsWith(PENDING)) {
      if (st.at.slice(1) !== anchor || started) write(st.steps, anchor);
    } else if (st.at !== anchor) write(0, undefined);
  }, [anchor, running, st.steps, st.at, write]);
  const anchorRef = useRef(anchor);
  anchorRef.current = anchor;
  const runRef = useRef(running);
  runRef.current = running;
  const set = useCallback(
    (n: number) => {
      const v = Math.max(-OWN_STEPS_MAX, Math.min(OWN_STEPS_MAX, Math.round(n)));
      const a = anchorRef.current;
      // (no anchor given: the screen-wide choice of the other modules; a tap while a take runs, or on a held take with no
      // ask of its own, waits for the next take's anchor)
      write(v, a === undefined ? undefined : runRef.current || a === null ? PENDING + (a ?? '') : a);
    },
    [write],
  );
  return [steps, set];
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
/** (over the cap by the coach's own ask, "up to ♩79" beside ♩81 would contradict itself: the top is said without a number) */
export function ownView(plan: OwnPlan, coach: number, steps: number, lang: 'he' | 'en', running = false): OwnView {
  const own = plan.kind === 'fast' || plan.kind === 'slow';
  // the learner's own ♩ even while a held take keeps the coach's: the choice is visible at once ("next ♩88")
  const mine = steps !== 0 ? ownMarksCapped(plan, coach, steps) : coach;
  const bpm = own ? plan.bpm : mine;
  const held = steps !== 0 && !!plan.hold && !own;
  const reason = held ? ownHoldLine(plan.hold!, lang) : !plan.up && plan.top ? (Math.round(bpm) > plan.top ? (lang === 'he' ? 'זה הקצב הגבוה ביותר.' : 'That is the highest mark.') : ownTopLine(plan.top, lang)) : !plan.down && steps < 0 ? (lang === 'he' ? 'זה הקצב הנמוך ביותר.' : 'That is the lowest mark.') : null;
  return { bpm, next: running || held, down: plan.down, up: plan.up, reason };
}
/** The learner's marks off the coach's ask, never over the cap the plan carries. */
function ownMarksCapped(plan: OwnPlan, coach: number, steps: number): number {
  const b = ownMarks(coach, steps, plan.target, plan.npb);
  return plan.top && b > plan.top ? Math.max(coach, plan.top) : b;
}

/** The one short line under the control: the miss hint at the learner's own tempo, or why a choice waits / a button stops
 *  (owner 2026-12-11: never silently locked). Also shown on its own in the piece coach's paused slot (a phone has no tooltip). */
export function OwnNote({ lang, plan, coach, steps, running }: { lang: 'he' | 'en'; plan: OwnPlan; coach: number; steps: number; running?: boolean }) {
  const he = lang === 'he';
  const v = ownView(plan, coach, steps, lang, running);
  return (
    <>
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
    </>
  );
}

export function OwnTempo({ lang, plan, coach, steps, onSteps, running, className }: { lang: 'he' | 'en'; plan: OwnPlan; coach: number; steps: number; onSteps: (n: number) => void; /** A take is running: taps still work and apply to the next take ("next ♩88"). */ running?: boolean; className?: string }) {
  const he = lang === 'he';
  const set = steps !== 0;
  const v = ownView(plan, coach, steps, lang, running);
  const shown = v.bpm;
  const own = plan.kind === 'fast' || plan.kind === 'slow';
  // owner 2026-12-13: tap the number to type a tempo (it lands on the nearest stop: the target is one)
  const [typing, setTyping] = useState(false);
  const commit = (raw: string) => {
    setTyping(false);
    const n = Number(raw.replace(/[^0-9.]/g, ''));
    if (raw.trim() && Number.isFinite(n) && n > 0) onSteps(ownStepsTo(coach, n, plan.target, plan.npb));
  };
  return (
    <div className={`own-tempo${own ? ` own-${plan.kind}` : ''}${className ? ` ${className}` : ''}`} data-own-tempo={plan.kind} data-own-steps={steps} data-own-bpm={Math.round(shown)} data-own-next={v.next ? '1' : undefined} data-own-reason={v.reason ? '1' : undefined}>
      <div className="own-row">
        <span className="own-step" dir="ltr">
          <IconButton className="own-btn" icon={<Icon k="minus" size={14} />} label={he ? 'לאט יותר' : 'Slower'} title={!v.down && v.reason ? v.reason : he ? 'לאט יותר' : 'Slower'} disabled={!v.down} onClick={() => onSteps(steps - 1)} data-own-down="1" />
          {typing ? (
            <Input
              size="sm"
              className="own-bpm own-type"
              type="number"
              inputMode="numeric"
              autoFocus
              dir="ltr"
              defaultValue={Math.round(shown)}
              aria-label={he ? 'קצב (♩)' : 'Tempo (♩)'}
              onBlur={(e) => commit(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commit(e.currentTarget.value);
                else if (e.key === 'Escape') setTyping(false);
              }}
              data-own-type="1"
            />
          ) : (
            <Tap className="own-bpm own-bpm-tap" aria-live="polite" title={he ? 'הקלידו קצב' : 'Type a tempo'} onClick={() => setTyping(true)} data-own-tap="1">
              {v.next && <small className="own-next">{he ? 'הבא ' : 'next '}</small>}
              <BidiText text={tempoMark(shown, lang)} />
            </Tap>
          )}
          <IconButton className="own-btn" icon={<Icon k="plus" size={14} />} label={he ? 'מהר יותר' : 'Faster'} title={!v.up && v.reason ? v.reason : he ? 'מהר יותר' : 'Faster'} disabled={!v.up} onClick={() => onSteps(steps + 1)} data-own-up="1" />
        </span>
        {/* coordinator 2026-12-10: the reset shows the coach's own tempo (↺ ♩72) — it fits at 320 and the coach's number
            stands next to the learner's; "Coach's tempo" is its name */}
        {set && (
          <Button size="sm" variant="ghost" className="own-reset" onClick={() => onSteps(0)} aria-label={he ? 'קצב המאמן' : "Coach's tempo"} title={he ? 'קצב המאמן' : "Coach's tempo"} data-own-reset="1">
            <span dir="ltr">
              <Icon k="again" size={14} /> <span className="own-reset-n"><BidiText text={tempoMark(coach, lang)} /></span>
            </span>
          </Button>
        )}
      </div>
      <OwnNote lang={lang} plan={plan} coach={coach} steps={steps} running={running} />
    </div>
  );
}
