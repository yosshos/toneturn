// Owner 2026-12-10 (In May): "each clean take raises the tempo the new bars wait for". Within a session the level the
// open bars are balanced against is frozen at the first take, so clean runs of the rest never push the target up.
import { describe, expect, it } from 'vitest';
import { pieceDropBpm } from '../src/engine/tempo/pieceTempo';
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

// Owner 2026-12-10 (approved): the run step-down and the per-bar need are kept on the plan — through JSON, across
// sessions, and in the cross-device merge; a plan stored before them loads with no carry.
describe('piece state: the carried step-down and the kept needs persist', () => {
  const missedRun = () => {
    const eng = new Bps(units, [0, 32], 96, BPS_TUNED);
    eng.st.opened = 4;
    eng.st.sess.openedThisSession = 2;
    for (let b = 0; b <= 15; b++) eng.st.est[b] = { ...eng.st.est[b], mu: Math.log(0.9), v: 0.0004 };
    const notes: Record<number, number> = {};
    for (let b = 0; b <= 15; b++) notes[b] = 4;
    const t = { from: 0, to: 15, bpm: 70, ctx: true, zoom: true, seg: 'U0' };
    for (let i = 0; i < 2; i++) {
      eng.st.sess.queue = [t];
      eng.record(t, { barErrors: { 3: 4 }, barNotes: notes, acc: 0.95, clean: false, dur: 30 });
    }
    return eng;
  };
  it('two missed runs: the next session starts one step under them, not over', () => {
    const eng = missedRun();
    expect(eng.st.runMiss?.['0-15']).toEqual({ bpm: 70, miss: 2 });
    const next = Bps.of(JSON.parse(JSON.stringify(eng.st)), BPS_TUNED);
    next.endSession();
    next.startSession(next.st.day + 1, 1200);
    expect(next.runBpm(0, 15)).toBeLessThanOrEqual(pieceDropBpm(70, 2));
    // an old stored state without it: no carry (the run is asked as before)
    const old = JSON.parse(JSON.stringify(next.st));
    delete old.runMiss;
    expect(Bps.of(old, BPS_TUNED).runBpm(0, 15)).toBeGreaterThan(next.runBpm(0, 15));
  });
  it('clean at ♩66, then missed at ♩70: the next session starts at ♩66, where the runs were last clean', () => {
    const eng = new Bps(units, [0, 32], 96, BPS_TUNED);
    eng.st.opened = 4;
    eng.st.sess.openedThisSession = 2;
    for (let b = 0; b <= 15; b++) eng.st.est[b] = { ...eng.st.est[b], mu: Math.log(0.9), v: 0.0004 };
    const notes: Record<number, number> = {};
    for (let b = 0; b <= 15; b++) notes[b] = 4;
    for (const [bpm, clean] of [[66, true], [70, false], [70, false], [70, false]] as const) {
      const t = { from: 0, to: 15, bpm, ctx: true, zoom: true, seg: 'U0' };
      eng.st.sess.queue = [t];
      eng.record(t, { barErrors: clean ? {} : { 3: 4 }, barNotes: notes, acc: clean ? 1 : 0.95, clean, dur: 30 });
    }
    expect(eng.st.runMiss?.['0-15']).toMatchObject({ bpm: 70, clean: 66 });
    const next = Bps.of(JSON.parse(JSON.stringify(eng.st)), BPS_TUNED);
    next.endSession();
    next.startSession(next.st.day + 1, 1200);
    expect(next.runBpm(0, 15)).toBeLessThanOrEqual(66);
  });
  it('a clean run of the block clears the carry', () => {
    const eng = missedRun();
    const notes: Record<number, number> = {};
    for (let b = 0; b <= 15; b++) notes[b] = 4;
    const t = { from: 0, to: 15, bpm: 80, ctx: true, zoom: true, seg: 'U0' };
    eng.st.sess.queue = [t];
    eng.record(t, { barErrors: {}, barNotes: notes, acc: 1, clean: true, dur: 30 });
    expect(eng.st.runMiss).toBeUndefined();
  });
  it('the merge keeps both on the plan that wins, whichever device it came from', async () => {
    const { mergeStoredPiece } = await import('../src/engine/piece/pieceMerge');
    const eng = missedRun();
    eng.st.barNeed = { 5: 70 };
    const plan = (bps: unknown, at: string) => ({ log: [{ at }], totalUps: 0, bps }) as never;
    const a = { id: 'x', plan: plan(JSON.parse(JSON.stringify(eng.st)), '2026-12-10T09:00:00Z') } as never;
    const b = { id: 'x', plan: plan(JSON.parse(JSON.stringify({ ...eng.st, runMiss: undefined, barNeed: undefined })), '2026-12-10T08:00:00Z') } as never;
    for (const m of [mergeStoredPiece(a, b), mergeStoredPiece(b, a)] as { plan: { bps: { runMiss?: unknown; barNeed?: unknown } } }[]) {
      expect(m.plan.bps.runMiss).toEqual({ '0-15': { bpm: 70, miss: 2 } });
      expect(m.plan.bps.barNeed).toEqual({ 5: 70 });
    }
  });
  it('a kept need: the next session shows min(kept, today) and the bar opens at that number', () => {
    const eng = new Bps(units, [0, 32], 96, BPS_TUNED);
    eng.st.opened = 2;
    for (let b = 0; b <= 7; b++) eng.st.est[b] = { ...eng.st.est[b], mu: Math.log(0.75), v: 0.0004 };
    eng.st.est[5] = { ...eng.st.est[5], mu: Math.log(0.5), v: 0.0004 };
    const g = eng.gate();
    expect(g).toMatchObject({ k: 'bar', bar: 5 });
    const need = (g as { need: number }).need;
    eng.st.barNeed = { 5: need - 3 };
    expect(eng.gate()).toMatchObject({ k: 'bar', bar: 5, need: need - 3 });
    eng.st.est[5].mu = Math.log((need - 3) / 96);
    expect(eng.laggingBars(eng.gateRef(), true)).not.toContain(5);
    eng.st.est[5].mu = Math.log((need - 3.5) / 96);
    expect(eng.laggingBars(eng.gateRef(), true)).toContain(5);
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
