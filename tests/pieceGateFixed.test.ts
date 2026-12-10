// Owner 2026-12-10 (In May): "each clean take raises the tempo the new bars wait for". Within a session the level the
// open bars are balanced against is frozen at the first take, so clean runs of the rest never push the target up.
import { describe, expect, it } from 'vitest';
import { Bps, BPS_TUNED } from '../src/engine/piece/bps';

const units = Array.from({ length: 8 }, (_, i) => ({ from: i * 4, to: i * 4 + 3 }));

describe('piece gate: the new-bars target holds still within a session', () => {
  it('a lagging bar keeps the same target while the other open bars get faster', () => {
    const eng = new Bps(units, [0, 32], 96, BPS_TUNED);
    eng.st.opened = 2;
    const open = BPS_TUNED.eOpen;
    const setAll = (mu: number) => {
      for (let b = 0; b <= 7; b++) eng.st.est[b] = { ...eng.st.est[b], mu, v: 0.0004 };
      eng.st.est[5] = { ...eng.st.est[5], mu: open - 0.6, v: 0.0004 };
    };
    setAll(open);
    eng.st.sess.balRef = eng.level();
    const needs: number[] = [];
    for (const lift of [0, 0.1, 0.2, 0.3]) {
      setAll(open + lift);
      const g = eng.gate();
      if (g.k === 'bar') needs.push(g.need);
    }
    expect(needs.length).toBeGreaterThan(1);
    expect(new Set(needs).size).toBe(1);
  });
});

// Owner 2026-12-10 (approved): past the session's 2 new parts, a further part is earned — every open bar at the goal and
// the last 2 runs of the whole open part clean; each further part needs the same proof again.
describe('piece gate: an earned part past the session’s two', () => {
  const ready = () => {
    const eng = new Bps(units, [0, 32], 96, BPS_TUNED);
    eng.st.opened = 4;
    eng.st.sess.openedThisSession = 2;
    for (let b = 0; b <= 15; b++) eng.st.est[b] = { ...eng.st.est[b], mu: Math.log(0.98), v: 0.0004 };
    return eng;
  };
  const run = (eng: Bps, clean: boolean, to = eng.openEnd) => {
    const notes: Record<number, number> = {};
    for (let b = 0; b <= to; b++) notes[b] = 4;
    const t = { from: 0, to, bpm: 80, ctx: true, zoom: true, seg: 'U0' };
    eng.st.sess.queue = [t];
    eng.record(t, { barErrors: clean ? {} : { 1: 4 }, barNotes: notes, acc: clean ? 1 : 0.9, clean, dur: 30 });
  };
  it('every bar there: the line waits on 2 clean whole runs, and the 2nd opens the part', () => {
    const eng = ready();
    expect(eng.gate()).toMatchObject({ k: 'earn', bar: null, runs: 2, done: 0, from: 0, to: 15 });
    run(eng, true);
    expect(eng.st.opened).toBe(4);
    expect(eng.gate()).toMatchObject({ k: 'earn', done: 1 });
    run(eng, true);
    expect(eng.st.opened).toBe(5);
    // the next part needs the proof again: its new bars are short of the goal, and its whole-run count starts at 0
    expect(eng.gate()).toMatchObject({ k: 'earn', done: 0, to: 19 });
    expect((eng.gate() as { bar: number | null }).bar).not.toBeNull();
  });
  it('a missed whole run starts the count again; a run of a section does not count', () => {
    const eng = ready();
    run(eng, true);
    run(eng, false);
    expect(eng.gate()).toMatchObject({ k: 'earn', done: 0 });
    run(eng, true, 11);
    expect(eng.st.opened).toBe(4);
    expect(eng.gate()).toMatchObject({ k: 'earn', done: 0 });
  });
  it('a bar short of the goal holds it, whatever the runs', () => {
    const eng = ready();
    eng.st.est[6] = { ...eng.st.est[6], mu: Math.log(0.7), v: 0.0004 };
    run(eng, true);
    run(eng, true);
    run(eng, true);
    expect(eng.st.opened).toBe(4);
    expect(eng.gate()).toMatchObject({ k: 'earn', bar: 6, done: 2 });
  });
});

describe('piece tempo: a session never stalls at the cap', () => {
  it('after the session opened its share of new parts, clean takes raise the tempo past 80% of the target', () => {
    const eng = new Bps(units, [0, 32], 96, BPS_TUNED);
    eng.st.opened = 4;
    for (let b = 0; b <= 15; b++) eng.st.est[b] = { ...eng.st.est[b], mu: Math.log(0.8), v: 0.004 };
    eng.st.sess.openedThisSession = 2;
    const notes: Record<number, number> = {};
    for (let b = 0; b < 32; b++) notes[b] = 4;
    let top = 0;
    for (let n = 0; n < 40; n++) {
      const t = eng.next(1200);
      if (t.bpm) top = Math.max(top, t.bpm);
      eng.record(t, { barErrors: {}, barNotes: notes, acc: 1, clean: true, dur: 20 });
    }
    // the 12-10 engine stalled near the cap (top ♩83 here, ♩77 in the owner's session); the open part climbs on
    expect(top).toBeGreaterThanOrEqual(87);
  });
});
