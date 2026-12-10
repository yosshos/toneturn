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
