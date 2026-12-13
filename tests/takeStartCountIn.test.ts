// Owner 2026-12-13: "mostly at the start of a session and after Pause → Resume, the count-in disappears or isn't taken into
// account — I start on time after a one-bar count-in and bar 1 shows as not played". The take's zero (the moment beat 0
// is heard) comes from piano.heardAt; after a silence or a resume the output timestamp it read could be a stale one, and
// the zero landed far from the heard beat 0 — bar 1's notes, played on time, fell outside their windows. And after a
// silence a wireless output (his Bluetooth route) wakes on the first sound: the count-in itself. audio/takeStart.ts.
import { describe, expect, it } from 'vitest';
import { freshTs, heardAtOf, wakeLead, WAKE_IDLE_MS, WAKE_LEAD_S } from '../src/audio/takeStart';

const BPM = 120;
const BEAT_MS = 60000 / BPM;
const COUNT_IN = 3; // one bar of 3/4
/** The heard time of context time t on the real output (what the player hears): the clock now, plus the output latency. */
const trueHeard = (nowPerf: number, currentTime: number, lat: number, t: number) => nowPerf + (t - currentTime + lat) * 1000;
/** Bar 1 (3 crotchets) played exactly on the heard beats; graded against the take's zero: each onset's offset (ms). */
function bar1Offsets(zero: number, heardBeat0: number): number[] {
  return [0, 1, 2].map((b) => heardBeat0 + b * BEAT_MS - (zero + b * BEAT_MS));
}
/** Bar 1 counts as played when every onset is within a generous window of its note (a note's window is under a beat). */
const played = (offs: number[]) => offs.every((o) => Math.abs(o) < 0.25 * BEAT_MS);

/** The old heardAt: any output timestamp with a time, carried on (no freshness check). */
const oldHeardAt = (ts: { contextTime: number; performanceTime: number }, nowPerf: number, ctx: { currentTime: number; baseLatency: number; outputLatency: number }, t: number) =>
  ts.performanceTime > 0 ? ts.performanceTime + (t - ts.contextTime) * 1000 : nowPerf + (t - ctx.currentTime + ctx.baseLatency + ctx.outputLatency) * 1000;

describe('the take’s zero after Resume / at a session’s first take (owner 2026-12-13)', () => {
  const ctx = { currentTime: 512.4, state: 'running', baseLatency: 0.01, outputLatency: 0.04 };
  const nowPerf = 1_900_000;
  const t0 = ctx.currentTime + 0.12;
  const beat0 = t0 + (COUNT_IN * BEAT_MS) / 1000;
  const heard0 = trueHeard(nowPerf, ctx.currentTime, ctx.baseLatency + ctx.outputLatency, beat0);

  it('a take after Resume: the stale timestamp (from before the pause, 40 s ago) is not used — bar 1, played on time, is played', () => {
    // the timestamp the output reported before the pause: the clock stood at 470 s then, 40 s of wall time ago
    const stale = { contextTime: 470.0, performanceTime: nowPerf - 40_000 };
    expect(freshTs(ctx, stale, nowPerf)).toBe(false);
    const zero = heardAtOf(ctx, stale, nowPerf, beat0);
    expect(played(bar1Offsets(zero, heard0))).toBe(true);
    // HEAD before: the stale timestamp carried on put the zero ~2.4 s off — every note of bar 1 "not played"
    const was = oldHeardAt(stale, nowPerf, ctx, beat0);
    expect(played(bar1Offsets(was, heard0))).toBe(false);
  });

  it('the first take of a session (the output timestamp not yet updated after the context resumed): bar 1 is played', () => {
    // the context resumed 0.3 s ago; the output timestamp is the one of its last run, minutes back
    const stale = { contextTime: 3.2, performanceTime: nowPerf - 600_000 };
    const zero = heardAtOf(ctx, stale, nowPerf, beat0);
    expect(played(bar1Offsets(zero, heard0))).toBe(true);
    expect(played(bar1Offsets(oldHeardAt(stale, nowPerf, ctx, beat0), heard0))).toBe(false);
  });

  it('a fresh timestamp is still used as before (the output’s own playing position)', () => {
    const ts = { contextTime: ctx.currentTime - 0.045, performanceTime: nowPerf - 3 };
    expect(freshTs(ctx, ts, nowPerf)).toBe(true);
    expect(heardAtOf(ctx, ts, nowPerf, beat0)).toBeCloseTo(ts.performanceTime + (beat0 - ts.contextTime) * 1000, 6);
  });

  it('after a silence the output is woken before the count-in (the count-in is never the sound that wakes it)', () => {
    expect(wakeLead(nowPerf, null)).toBe(WAKE_LEAD_S);
    expect(wakeLead(nowPerf, nowPerf - WAKE_IDLE_MS - 1)).toBe(WAKE_LEAD_S);
    // takes in a row: no wait
    expect(wakeLead(nowPerf, nowPerf - 2000)).toBe(0);
  });
});
