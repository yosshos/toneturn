// Owner 2026-12-21 (a take ended in the middle and a new take began elsewhere): the timer that starts the next take never starts
// one under a take that is running; the held start is reported, the take it would have cut plays on.
import { describe, expect, it } from 'vitest';
import { BetweenTakes } from '../src/engine/piece/between';

function rig(busy: { on: boolean }) {
  const log: string[] = [];
  let now = 0;
  const timers: { at: number; fn: () => void }[] = [];
  const b = new BetweenTakes({
    speak: async () => {},
    go: () => log.push('go'),
    onHeld: () => log.push('held'),
    busy: () => busy.on,
    gapMs: 900,
    now: () => now,
    setTimer: (fn, ms) => (timers.push({ at: now + ms, fn }), timers.length),
    clearTimer: () => {},
  });
  const advance = async (ms: number) => {
    await new Promise<void>((r) => setTimeout(r, 0));
    now += ms;
    for (const t of timers.splice(0).filter((x) => x.at <= now)) t.fn();
    await new Promise<void>((r) => setTimeout(r, 0));
  };
  return { b, log, advance };
}

describe('BetweenTakes never starts a take under a running one', () => {
  it('holds the start while a take runs, starts when none does', async () => {
    const busy = { on: true };
    const { b, log, advance } = rig(busy);
    b.after(['Passed.']);
    await advance(5000);
    expect(log).toEqual(['held']);
    busy.on = false;
    b.after(['Passed.']);
    await advance(5000);
    expect(log).toEqual(['held', 'go']);
  });
});
