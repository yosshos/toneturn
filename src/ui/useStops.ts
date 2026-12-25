// The stopped take, in every take component (docs/SPEC-STOPPED-TAKES.md): one hook between a take that ends before its end and
// the screen it is on. It judges and counts (engine/stoppedTake.ts), keeps the take (recKeep.ts keepStop) and either hands
// the screen a take like any other (`onDone`: the third stop in a row, a check) or tells it a take was stopped (`onStop`).
// A screen says only what kind of take it is and what its own run of clean takes is; no screen counts stops.

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { Drill, PlayedNote, TakeMetrics } from '../engine/drills/types';
import { passageOf, stoppedPart, stopOutcome, type StopKind, type StoppedPart, type StopWhy } from '../engine/stoppedTake';
import type { TakeErrors } from '../engine/verdict/count';
import { setStopTally, stopTally } from '../storage/stopCounts';
import { keepStop } from './recKeep';
import { isReadingCall } from './freshReading';

/** A stop that is not a take of its own: `break` ends a run of clean takes, `none` changes nothing. */
export interface StopNote {
  effect: 'none' | 'break';
  why: StopWhy;
  part: StoppedPart;
}
export interface StopHost {
  kind: StopKind;
  /** The level test (a counted take of a round is a `test` too, and no level test). */
  probe?: true;
  /** The one way out of a take component for a stop (never called for one that became a take: that is `onDone`). */
  onStop?: (s: StopNote) => void;
  /** A module whose errors are counted on limits of its own (the piece coach): the part's errors. */
  judge?: (m: TakeMetrics, d: Drill, played: PlayedNote[]) => TakeErrors | null | undefined;
}
/** Did the player end it to go again (Pause, Stop)? */
export const byPlayer = (s: Pick<StopNote, 'why'>): boolean => s.why === 'pause' || s.why === 'stop';

/** (before the screens' own passive clean-ups: a check left in the middle is recorded before the test closes its books) */
const useLeaving = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The take running now on this device (one at a time), for a screen that ends it itself: its own Pause, its way out. */
let running: ((why: StopWhy) => void) | null = null;
/** End the running take, if any: judged, kept and handed on before this returns. */
export const stopRunningTake = (why: StopWhy): void => running?.(why);

/** What the stops of this take are counted on (passageOf): the passage; for a reading item, new every time, the exercise at its tempo. */
export const countKey = (d: Drill, bpm: number): string => passageOf(d, isReadingCall(d.spec) && d.spec.salt ? bpm : undefined);

export interface StopEnd {
  played: readonly PlayedNote[];
  grade: (d: Drill) => TakeMetrics | null;
  /** An untimed find: the beat of the last note asked (stoppedPart). */
  reach?: number;
  src: 'midi' | 'mic';
  /** The microphone where a keyboard was expected (TakeMetrics.nc). */
  nc?: boolean;
  /** The part already judged, by a module whose unit is not a written note (a chart's chords). */
  part?: StoppedPart;
  /** The screen is paused with the take's frame up: a take made of its stops waits for Resume (`resume`). */
  hold?: boolean;
}

interface StopScreen {
  drill: Drill;
  bpm: number;
  stops: StopHost;
  onDone: (m: TakeMetrics, played: PlayedNote[]) => void;
}

/** The stops of one take component (`now`: its screen as last rendered). No React: tests/stoppedTakesHosts.test.ts drives it. */
export function makeStops(now: () => StopScreen) {
  let mine: ((why: StopWhy) => void) | null = null;
  let held: { m: TakeMetrics; played: PlayedNote[] } | null = null;
  const over = () => {
    if (running === mine) running = null;
    mine = null;
  };
  return {
    /** A take began: `f` ends it (the screen's own abort, then `end`). */
    run(f: (why: StopWhy) => void) {
      const once = (why: StopWhy) => {
        if (mine !== once) return;
        over();
        f(why);
      };
      mine = once;
      running = once;
    },
    /** It reached its end by itself. */
    over,
    /** End the take of this component (nothing when none runs). */
    stop: (why: StopWhy) => mine?.(why),
    /** The stopped take: judged, kept, and what it counts as handed on. */
    end(why: StopWhy, x: StopEnd) {
      const { drill: d, bpm: b, stops: s, onDone: done } = now();
      const played = [...x.played];
      const part = x.part ?? stoppedPart({ drill: d, bpm: b, played, grade: x.grade, ...(x.reach !== undefined ? { reach: x.reach } : {}), ...(s.judge ? { judge: (m: TakeMetrics, c: Drill) => s.judge!(m, c, played) } : {}) });
      if (!part) return;
      const key = countKey(d, b);
      const out = stopOutcome({ kind: s.kind, why, part, tally: stopTally(key), now: Date.now() });
      keepStop(part, { drill: d, why, kind: s.kind, effect: out.effect, bpm: b, src: x.src, ...(x.nc ? { nc: true } : {}) });
      if (out.effect === 'take' && out.m) {
        const m = { ...out.m, src: x.src, ...(x.nc ? { nc: true } : {}) };
        // (paused: handed on with Resume, or as the screen goes away)
        if (x.hold && s.kind === 'practice') held = { m, played: part.played };
        else {
          setStopTally(key, null);
          done(m, part.played);
        }
        return;
      }
      setStopTally(key, out.tally);
      s.onStop?.({ effect: out.effect === 'break' ? 'break' : 'none', why, part });
    },
    /** Resume: the take its stops made goes to the screen now. True when there was one (nothing else starts then). */
    resume(): boolean {
      const h = held;
      if (!h) return false;
      held = null;
      setStopTally(countKey(now().drill, now().bpm), null);
      now().onDone(h.m, h.played);
      return true;
    },
    /** `onDone` of a take played to its end: the passage's count starts again. */
    whole<A extends unknown[]>(f: (m: TakeMetrics, played: PlayedNote[], ...rest: A) => void) {
      return (m: TakeMetrics, played: PlayedNote[], ...rest: A) => {
        setStopTally(countKey(now().drill, now().bpm), null);
        f(m, played, ...rest);
      };
    },
  };
}

export function useStops(drill: Drill, bpm: number, stops: StopHost, onDone: (m: TakeMetrics, played: PlayedNote[]) => void) {
  const now = useRef<StopScreen>({ drill, bpm, stops, onDone });
  now.current = { drill, bpm, stops, onDone };
  const api = useMemo(() => makeStops(() => now.current), []);
  // the screen goes away, or the page does (a reload in the middle of a check is no way out of it either)
  useLeaving(() => {
    // (on the Pause of a third stop: that take is made, leaving does not unmake it)
    const leave = () => void (api.resume() || api.stop('leave'));
    if (typeof window !== 'undefined') window.addEventListener('pagehide', leave);
    return () => {
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [api]);
  return api;
}
