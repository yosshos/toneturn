// The one take frame (owner 2026-12-18: "while practising the top part takes more than a third of the height", asked
// before). Every take mode that is playing — the timed take (DrillTake, count-in included) and the untimed wait pass
// (WaitMode) — holds `data-taking` on <html> while it runs. The stylesheet reads ONE flag: every screen's chrome above
// the staff shrinks to one compact line while a take plays (path.css for the piece coach, v2.css for the shared
// header). The piece coach holds it for its whole take screen (useTakeFrame: the gap between two takes and a Pause keep it
// too, owner 2026-12-20); it comes back with the end of the session or a question. A screen never keeps its own "running" copy of this: the
// 2026-12-15 version keyed on the piece coach's own `running` state, which only the timed take sets, so the whole
// wait-mode half of a piece (hands separate, no tempo) never shrank, and no other screen had it at all.
import { useEffect } from 'react';

let taking = 0;
/** Takes being played now, from the count-in (a frame held between two takes is not one). */
let live = 0;
let running = 0;
let away = false;
let linger: ReturnType<typeof setTimeout> | null = null;
/** The gap between two takes of one passage (the finished take unmounts, the next one counts in): the menu stays away. */
const MENU_LINGER_MS = 700;
const sync = (): void => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (taking > 0) root.setAttribute('data-taking', '1');
  else root.removeAttribute('data-taking');
  // (what is drawn is set anew only while nobody plays from it: ui/pageRoom.ts)
  if (live > 0) root.setAttribute('data-take-live', '1');
  else root.removeAttribute('data-take-live');
  // Owner 2026-12-22: on a wide screen the side menu steps aside with the count-in and comes back when the learner stops or
  // leaves (desktop.css, the one rule: html[data-menu-away]). It follows the take's own state; a run that goes on by itself
  // (useMenuAway) keeps it through the short result, so the score is laid out once, at the count-in, and never moves again.
  if (linger) clearTimeout(linger);
  linger = null;
  if (taking > 0 || running > 0) {
    away = true;
    root.setAttribute('data-menu-away', '1');
  } else if (away) linger = setTimeout(() => ((away = false), root.removeAttribute('data-menu-away')), MENU_LINGER_MS);
};
/** A run between two takes that starts the next one by itself (a coach run, hands-free): the menu stays away. */
export function useMenuAway(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    running++;
    sync();
    return () => {
      running = Math.max(0, running - 1);
      sync();
    };
  }, [active]);
}
/** The take screen is up: hold the flag; the returned function releases it (once). */
export function holdTaking(): () => void {
  taking++;
  sync();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    taking = Math.max(0, taking - 1);
    sync();
  };
}
/** A take is being played, from its count-in (html[data-take-live]): the music is read in time and stays where it is. A Pause and
 *  the gap between two takes hold the frame alone. */
export function holdPlayed(): () => void {
  live++;
  sync();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    live = Math.max(0, live - 1);
    sync();
  };
}
/**
 * A screen that is a take screen as a whole (the piece coach): the frame is held from the moment its take screen is up to the
 * moment it is left, never only while a take plays (owner 2026-12-20: the full banner came back between two takes and after
 * Resume; the layout moved at every take). Pause, the gap with Toni's line and the count-in all keep it.
 */
export function useTakeFrame(active: boolean): void {
  useEffect(() => (active ? holdTaking() : undefined), [active]);
}
