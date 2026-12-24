// Owner 2026-12-20: the MIDI timing check popped up several times in the middle of the piece coach. The route's output side
// (the device behind "default", the reported output delay) flickers while a Bluetooth link settles; every reading was another
// route key, and each new key asked again. Now: a flicker of the device list is not a device change (nextTag), an answered
// route keeps its output side while the player practises on it (the latch in latencyGate), and the check is never shown
// over a count-in or a running take.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routeKey, withCalibrated, type LatencyRoutes } from '../src/engine/latencyRoute';
import { nextTag, setDefaultOutputForTest, setOutputListUnreadForTest, defaultOutputRead } from '../src/audio/outputDevice';
import { adaptRouteCalibration, LATCH_IDLE_MS, liveRoute, liveRouteMs, liveRouteStatus, saveRouteCalibration, setLatencyEnv, skipRouteCalibration } from '../src/ui/latencyGate';
import { piano } from '../src/ui/services';

const KB = 'ES920';
let routes: LatencyRoutes | undefined;
let patches: LatencyRoutes[] = [];
let outMs: number | null = 4;
const env = () =>
  setLatencyEnv({
    routes,
    flat: {},
    micId: 'default',
    outId: 'default',
    patch: (p) => {
      patches.push(p.latencyRoutes);
      routes = p.latencyRoutes;
    },
  });
const at = (physical: string | null, outputMs: number | null) => ({ source: 'midi' as const, input: KB, output: 'default', outputMs, physical });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-20T10:00:00Z'));
  patches = [];
  outMs = 4;
  vi.spyOn(piano, 'latencyInfo').mockImplementation(() => ({ running: outMs !== null, outputMs: outMs ?? 0 }) as ReturnType<typeof piano.latencyInfo>);
  routes = withCalibrated({}, routeKey(at('dA', 4)), 3, 1);
  setDefaultOutputForTest('dA');
  env();
});
afterEach(() => {
  setLatencyEnv(null);
  setDefaultOutputForTest(null);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a calibrated route is not asked again by a flicker of the output side', () => {
  it('the device list flickers (another device, none, back): the route stays calibrated and keeps its delay', () => {
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    setDefaultOutputForTest('dB');
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    setDefaultOutputForTest(null);
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    expect(liveRouteMs('midi', KB)).toBe(3);
    setDefaultOutputForTest('dA');
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
  });

  it('the reported output delay comes and goes (no device known): still calibrated', () => {
    setDefaultOutputForTest(null);
    routes = withCalibrated({}, routeKey(at(null, 4)), 3, 1);
    env();
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    outMs = 180; // the browser starts reporting a wireless delay mid-practice
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    outMs = null; // the audio stopped
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
  });

  it('a skipped route is not asked again either', () => {
    routes = undefined;
    env();
    expect(liveRouteStatus('midi', KB)).toBe('needed');
    skipRouteCalibration('midi', KB);
    setDefaultOutputForTest('dB');
    expect(liveRouteStatus('midi', KB)).toBe('skipped');
  });

  it('every graded take renews the practice window; ' + 'after a long idle a really different device asks once', () => {
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    setDefaultOutputForTest('dB');
    // a long practice session: a take every 15 minutes keeps the route
    for (let i = 0; i < 4; i++) {
      vi.advanceTimersByTime(15 * 60_000);
      expect(liveRouteStatus('midi', KB)).toBe('calibrated');
      adaptRouteCalibration('midi', KB, { feelRule: true } as never, 3);
    }
    // a new session (no take for LATCH_IDLE_MS): the device is read again
    vi.advanceTimersByTime(LATCH_IDLE_MS + 1000);
    expect(liveRouteStatus('midi', KB)).toBe('needed');
  });

  it('a device that is different at the very start (nothing answered yet) asks at once: a real change is not hidden', () => {
    setDefaultOutputForTest('dB');
    expect(liveRouteStatus('midi', KB)).toBe('needed');
  });

  it('a calibration or a skip on the screen is for the device now, and counts for it', () => {
    setDefaultOutputForTest('dB');
    expect(liveRouteStatus('midi', KB)).toBe('needed');
    saveRouteCalibration('midi', KB, 120);
    expect(Object.keys(patches.at(-1)!)).toContain(routeKey(at('dB', 4)));
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    expect(liveRouteMs('midi', KB)).toBe(120);
    // and a flicker back to the first device does not ask again for it either
    setDefaultOutputForTest('dA');
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
  });

  it('the adaptive nudge belongs to the route the take was graded with, not to a flicker of the device', () => {
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
    setDefaultOutputForTest('dB');
    const used = routeKey(liveRoute('midi', KB)!);
    expect(used).toBe(routeKey(at('dA', 4)));
    const steady = { feelRule: false, steadyOffset: undefined } as never;
    adaptRouteCalibration('midi', KB, steady, 3);
    // (no nudge without a steady offset: nothing is written, and nothing new is asked)
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
  });
});

describe('the output tag holds through a flicker (audio/outputDevice.ts nextTag)', () => {
  it('no device reading never replaces a known device', () => {
    expect(nextTag('dA', null, null, false)).toEqual({ tag: 'dA', pending: null });
    expect(nextTag('dA', null, 'dB', true)).toEqual({ tag: 'dA', pending: null });
  });
  it('the first reading is taken at once', () => {
    expect(nextTag(null, 'dA', null, false)).toEqual({ tag: 'dA', pending: null });
  });
  it('another device counts only after a second reading agrees; flickering back cancels it', () => {
    let s = nextTag('dA', 'dB', null, false);
    expect(s).toEqual({ tag: 'dA', pending: 'dB' });
    s = nextTag('dA', 'dA', s.pending, true); // flicker over
    expect(s).toEqual({ tag: 'dA', pending: null });
    s = nextTag('dA', 'dB', null, false);
    expect(nextTag('dA', 'dB', s.pending, true)).toEqual({ tag: 'dB', pending: null });
    // a third device in between restarts the wait
    expect(nextTag('dA', 'dC', 'dB', true)).toEqual({ tag: 'dA', pending: 'dC' });
  });
});

describe('the check never replaces a count-in or a running take', () => {
  it('DrillTake asks only while the take is ready', () => {
    const dt = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(dt).toMatch(/const calNeeded = routeSt === 'needed' && !drill\.untimed && !fakeTakeOn\(\) && phase === 'ready'/);
  });
});

describe('owner 2026-12-21: not asked again just because the device list is not read yet (a reload)', () => {
  it('before the first reading a route calibrated with its device is not "needed"; the reading decides, once', () => {
    setOutputListUnreadForTest();
    expect(defaultOutputRead()).toBe(false);
    expect(liveRouteStatus('midi', KB)).toBe('calibrated'); // provisional: the device behind "default" is unknown yet
    setDefaultOutputForTest('dA'); // the list is read: the same device as the calibrated one
    expect(defaultOutputRead()).toBe(true);
    expect(liveRouteStatus('midi', KB)).toBe('calibrated');
  });
  it('a really different device, once read, asks (once)', () => {
    setOutputListUnreadForTest();
    setDefaultOutputForTest('dZ');
    expect(liveRouteStatus('midi', KB)).toBe('needed');
  });
});
