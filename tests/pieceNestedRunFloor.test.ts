// Owner 2026-12-20 (Clementi Sonatina Op. 36/1 session): after a clean run over bars 0–29 at ♩92 the engine asked a run over
// 0–14 at ♩83. A clean run over a span is the floor for the ask of any run nested in it, this session, unless a miss over
// that span or a superset of it followed. The run ladder's steps and the first run's start are untouched.
import { describe, expect, it } from 'vitest';
import { Bps, BPS_TUNED, NEST_FLOOR_WEIGHT, WHOLE, type BpsOutcome, type BpsTake } from '../src/engine/piece/bps';

// ---- 16 bars in 4 parts, target ♩100, every bar weak (♩70): the plain ask of any run is well under ♩90
const UNITS = [0, 4, 8, 12].map((f) => ({ from: f, to: f + 3 }));
function engine(): Bps {
  const e = new Bps(UNITS, [0], 100, { ...BPS_TUNED });
  e.opened = 4;
  e.st.est.forEach((x) => {
    x.mu = Math.log(0.7);
    x.v = 0.0004;
    x.t = 0;
  });
  e.startSession(1, 1500);
  e.st.sess.firstVisitDone = true;
  return e;
}
const outcome = (t: BpsTake, ok: boolean): BpsOutcome => {
  const barNotes: Record<number, number> = {};
  for (let b = t.from; b <= t.to; b++) barNotes[b] = 8;
  return ok ? { barErrors: {}, barNotes, acc: 1, clean: true, dur: 20, timingOk: true } : { barErrors: { [t.from]: 4 }, barNotes, acc: 0.6, clean: false, dur: 20, timingOk: true };
};
/** Play a run of from..to at bpm through the engine's own recording (a zoom-out take). */
const play = (e: Bps, from: number, to: number, bpm: number, ok = true): void => {
  const t: BpsTake = { from, to, bpm, ctx: true, zoom: true, seg: 'U0', why: 'zoom' };
  e.st.sess.queue = [t];
  e.record(t, outcome(t, ok));
  e.st.sess.queue = [];
};

describe('a clean run over a span is the floor of the runs nested in it (this session)', () => {
  it('the plain ask of the nested run is under the clean tempo (the bug), the floor lifts it to the clean run', () => {
    const e = engine();
    const plain = e.runBpm(0, 7);
    expect(plain).toBeLessThan(90);
    play(e, 0, 15, 90);
    expect(e.runBpm(0, 7)).toBeGreaterThanOrEqual(90);
    expect(e.runBpm(4, 11)).toBeGreaterThanOrEqual(90);
  });
  it('a block under its own key (not the whole): 0–11 clean at ♩90 holds the run of 0–7', () => {
    const e = engine();
    play(e, 0, 11, 90);
    expect(e.st.sess.ladder?.['0-11']).toBeDefined();
    expect(e.runBpm(0, 7)).toBeGreaterThanOrEqual(90);
    expect(e.runBpm(2, 5)).toBeGreaterThanOrEqual(90);
  });
  it('the floor never goes over the target', () => {
    const e = engine();
    e.st.sess.ladder = { [WHOLE]: { bpm: 100, streak: 1, miss: 0, to: 15 } };
    expect(e.runBpm(0, 7)).toBeLessThanOrEqual(100);
  });
  it('the ask goes through next(): the nested run is asked at the clean tempo', () => {
    const e = engine();
    play(e, 0, 15, 90);
    expect(e.runBpm(0, 7)).toBeGreaterThanOrEqual(90);
    const t: BpsTake = { from: 0, to: 7, bpm: e.runBpm(0, 7), ctx: true, zoom: true, seg: 'U0', why: 'zoom' };
    e.st.sess.queue = [t];
    expect(e.next(600).bpm).toBeGreaterThanOrEqual(90);
  });
  it('the learner\'s own faster clean tempo on a longer span (ownAt) holds the nested run too', () => {
    const e = engine();
    e.st.sess.ownAt = { '0-11': 88 };
    expect(e.runBpm(0, 7)).toBeGreaterThanOrEqual(88);
  });
});

describe('where the floor does not apply', () => {
  it('after a miss over the superset the floor is gone', () => {
    const e = engine();
    play(e, 0, 15, 90);
    play(e, 0, 15, 92, false);
    expect(e.runBpm(0, 7)).toBeLessThan(90);
  });
  it('a miss over a still larger superset of the clean span voids it as well', () => {
    const e = engine();
    e.st.sess.ladder = { '0-11': { bpm: 90, streak: 1, miss: 0 }, [WHOLE]: { bpm: 95, streak: 0, miss: 1, to: 15 } };
    expect(e.runBpm(0, 7)).toBeLessThan(90);
  });
  it('a miss over the nested span itself: its own miss rules ask it, not the older clean run', () => {
    const e = engine();
    play(e, 0, 15, 90);
    play(e, 0, 7, 90, false);
    expect(e.runBpm(0, 7)).toBeLessThan(90);
  });
  it('a tempo the nested span itself missed this session is never asked again by the floor, even after a clean run under it', () => {
    const e = engine();
    play(e, 0, 15, 90);
    play(e, 0, 7, 90, false);
    play(e, 0, 7, 70);
    expect(e.runBpm(0, 7)).toBeLessThan(90);
  });
  it('I7: the first run of a block today after an earlier session\'s missed run of it is decided by that step-down, not the floor', () => {
    const e = engine();
    e.st.runMiss = { '0-7': { bpm: 85, miss: 1, clean: 70 } };
    e.st.sess.ladder = { [WHOLE]: { bpm: 90, streak: 1, miss: 0, to: 15 } };
    expect(e.runBpm(0, 7)).toBeLessThanOrEqual(85);
  });
  it('the ownAt mark of a superset that missed is not a floor', () => {
    const e = engine();
    e.st.sess.ownAt = { '0-11': 88 };
    e.st.sess.ladder = { '0-11': { bpm: 90, streak: 0, miss: 1 } };
    expect(e.runBpm(0, 7)).toBeLessThan(88);
  });
  it('another session: the floor is this session\'s only (startSession clears the ladder)', () => {
    const e = engine();
    play(e, 0, 15, 90);
    e.startSession(2, 1500);
    expect(Object.keys(e.st.sess.ladder ?? {})).toEqual([]);
    expect(e.runBpm(0, 7)).toBeLessThan(90);
  });
});

describe('a clean sub-span run never raises a longer span\'s ask', () => {
  it('a clean run over 0–7 at a high tempo leaves the run of 0–15 and 0–11 as they were', () => {
    const e = engine();
    const whole = e.runBpm(0, 15);
    const mid = e.runBpm(0, 11);
    e.st.sess.ladder = { '0-7': { bpm: 95, streak: 1, miss: 0 } };
    expect(e.runBpm(0, 15)).toBe(whole);
    expect(e.runBpm(0, 11)).toBe(mid);
  });
  it('a longer clean run that is lower never lowers the nested span\'s own ladder ask (the higher ask wins)', () => {
    const e = engine();
    e.st.sess.ladder = { '0-7': { bpm: 96, streak: 1, miss: 0 } };
    const own = e.runBpm(0, 7);
    e.st.sess.ladder = { '0-7': { bpm: 96, streak: 1, miss: 0 }, [WHOLE]: { bpm: 90, streak: 1, miss: 0, to: 15 } };
    expect(e.runBpm(0, 7)).toBe(Math.max(own, 90));
  });
});

describe('the learner rate measures the learner, not the floor (NEST_FLOOR_WEIGHT)', () => {
  const nested = (e: Bps): BpsTake => {
    const t: BpsTake = { from: 0, to: 7, bpm: e.runBpm(0, 7), ctx: true, zoom: true, seg: 'U0', why: 'zoom' };
    e.st.sess.queue = [t];
    return e.next(600);
  };
  const mus = (e: Bps) => e.st.est.slice(0, 8).map((x) => x.mu);
  const gain = (flagged: boolean) => {
    const e = engine();
    play(e, 0, 15, 90);
    const before = mus(e);
    const nx = nested(e);
    expect(nx.nestFloor).toBe(true);
    if (!flagged) delete nx.nestFloor;
    e.record(nx, outcome(nx, true));
    return mus(e).map((m, i) => m - before[i]);
  };
  it('a run the floor asked is marked; clean, its estimate update is NEST_FLOOR_WEIGHT of an ordinary take\'s, and not zero', () => {
    expect(NEST_FLOOR_WEIGHT).toBeGreaterThan(0);
    expect(NEST_FLOOR_WEIGHT).toBeLessThan(1);
    const full = gain(false);
    const part = gain(true);
    expect(Math.max(...full)).toBeGreaterThan(0);
    full.forEach((d, i) => {
      expect(part[i]).toBeGreaterThanOrEqual(0);
      expect(part[i]).toBeCloseTo(NEST_FLOOR_WEIGHT * d, 6);
    });
    expect(Math.max(...part)).toBeGreaterThan(0);
  });
  it('a bar that missed in a floored run counts in full (only the bars played clean are at the weight)', () => {
    const run = (flagged: boolean) => {
      const e = engine();
      play(e, 0, 15, 90);
      const before = mus(e);
      const nx = nested(e);
      if (!flagged) delete nx.nestFloor;
      e.record(nx, outcome(nx, false));
      return mus(e).map((m, i) => m - before[i]);
    };
    const [a, b] = [run(true), run(false)];
    // (bar 0 is the missed one: the same fall; the others held — half of the ordinary take's change)
    expect(a[0]).toBeCloseTo(b[0], 9);
    expect(a[0]).toBeLessThan(0);
    for (let i = 1; i < a.length; i++) expect(a[i]).toBeCloseTo(NEST_FLOOR_WEIGHT * b[i], 9);
  });
  it('an ordinary run (no floor) is not marked', () => {
    const e = engine();
    expect(nested(e).nestFloor).toBeUndefined();
  });
});
