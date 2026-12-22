// The one route a level-bar gap takes (owner 2026-12-12): App registers its opener (`openStepSession`: the step's own
// practice), and the bars inside Drills and the piece coach call it. No second router: this only hands App's function on.
// Owner 2026-12-22: while Drills shows its own screens (the hub, a family, its own sessions) the gap opens there, in place,
// so its end is the screen it was tapped on; a session another screen opened (App's run) goes through App.
import type { StepTarget } from '../engine/drills/stepSession';

let OPEN: ((t: StepTarget) => void) | null = null;
export function setGapOpener(fn: ((t: StepTarget) => void) | null): void {
  OPEN = fn;
}
let HERE: ((t: StepTarget) => void) | null = null;
/** The Drills screen on now takes the gap itself; returns the clean-up. */
export function setGapHere(fn: (t: StepTarget) => void): () => void {
  HERE = fn;
  return () => {
    if (HERE === fn) HERE = null;
  };
}
/** Open a gap's drill step in its key (no-op before App registered the route). */
export function openGapTarget(t: StepTarget): void {
  (HERE ?? OPEN)?.(t);
}
