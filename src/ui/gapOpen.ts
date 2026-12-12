// The one route a level-bar gap takes (owner 2026-12-12): App registers its drill opener (`openGap`, the existing drill
// run path), and the bars inside Drills and the piece coach call it. No second router: this only hands App's function on.
import type { GapTarget } from '../engine/practice/keyGaps';

let OPEN: ((t: GapTarget) => void) | null = null;
export function setGapOpener(fn: ((t: GapTarget) => void) | null): void {
  OPEN = fn;
}
/** Open a gap's drill step in its key (no-op before App registered the route). */
export function openGapTarget(t: GapTarget): void {
  OPEN?.(t);
}
