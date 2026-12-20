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
const sync = (): void => {
  if (typeof document === 'undefined') return;
  if (taking > 0) document.documentElement.setAttribute('data-taking', '1');
  else document.documentElement.removeAttribute('data-taking');
};
/** A take is playing: hold the flag; the returned function releases it (once). */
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
/**
 * A screen that is a take screen as a whole (the piece coach): the frame is held from the moment its take screen is up to the
 * moment it is left, never only while a take plays (owner 2026-12-20: the full banner came back between two takes and after
 * Resume; the layout moved at every take). Pause, the gap with Toni's line and the count-in all keep it.
 */
export function useTakeFrame(active: boolean): void {
  useEffect(() => (active ? holdTaking() : undefined), [active]);
}
