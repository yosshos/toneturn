// The one take frame (owner 2026-12-18: "while practising the top part takes more than a third of the height", asked
// before). Every take mode that is playing — the timed take (DrillTake, count-in included) and the untimed wait pass
// (WaitMode) — holds `data-taking` on <html> while it runs. The stylesheet reads ONE flag: every screen's chrome above
// the staff shrinks to one compact line while a take plays (path.css for the piece coach, v2.css for the shared
// header), and comes back with the result, a Pause or the end. A screen never keeps its own "running" copy of this: the
// 2026-12-15 version keyed on the piece coach's own `running` state, which only the timed take sets, so the whole
// wait-mode half of a piece (hands separate, no tempo) never shrank, and no other screen had it at all.
let taking = 0;
const waiters = new Set<() => void>();
const sync = (): void => {
  if (typeof document === 'undefined') return;
  if (taking > 0) document.documentElement.setAttribute('data-taking', '1');
  else document.documentElement.removeAttribute('data-taking');
};
/** A take is playing: hold the flag; the returned function releases it (once). */
export function holdTaking(): () => void {
  taking++;
  sync();
  for (const w of [...waiters]) w();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    taking = Math.max(0, taking - 1);
    sync();
  };
}
/** A hold carried over a gap (Resume after Pause: the paused screen keeps the frame, the take that follows takes it over, owner
 *  2026-12-18 "the score jumps when I press Resume"): `release` runs when another holder takes the flag, or after `maxMs`. */
export function releaseOnNextHold(release: () => void, maxMs = 1500): void {
  const done = (): void => {
    waiters.delete(done);
    clearTimeout(timer);
    release();
  };
  const timer = setTimeout(done, maxMs);
  waiters.add(done);
}
