// ZOOMOUT-B: timing calibration required once per device route (input x output), skippable into a stated lenient state.
import { describe, expect, it } from 'vitest';
import { adoptLostRoutes, LONG_DELAY_MS, plausibleLatency, recordOf, routeKey, routeMs, routeStatus, seedLegacyRoutes, withCalibrated, withSkipped, type RouteParts } from '../src/engine/latencyRoute';
import { defaultOutputTag } from '../src/audio/outputDevice';
import { DEVICE_SETTINGS, withoutDeviceSettings, DEFAULT_SETTINGS } from '../src/storage/progress';
import { KEEP_SETTINGS } from '../src/storage/freshStart';
import { notMeasuredLine, honestLines, UNCAL_LINE } from '../src/engine/drills/notMeasured';
import { reviewOf, limbChips } from '../src/engine/drills/review';
import type { Drill, TakeMetrics } from '../src/engine/drills/types';

const mic = (over: Partial<RouteParts> = {}): RouteParts => ({ source: 'mic', input: 'default', output: 'default', outputMs: 5, ...over });

describe('latency routes', () => {
  it('a route is input x output; a wireless output is its own route', () => {
    expect(routeKey(mic())).toBe('mic:default>default');
    expect(routeKey({ source: 'midi', input: 'Roland FP', output: 'default', outputMs: null })).toBe('midi:Roland FP>default');
    expect(routeKey(mic({ outputMs: 180 }))).toBe('mic:default>default~bt');
    expect(routeKey(mic({ output: 'usb-1' }))).not.toBe(routeKey(mic()));
  });

  it('owner 2026-12-09: the device behind "default" names the route, so a new speaker / headphones asks once', () => {
    const wired = { source: 'midi' as const, input: 'Roland FP', output: 'default', outputMs: 12, physical: 'gaaa' };
    // a Bluetooth link the browser reports as ~12 ms (its radio delay unreported): only the device tells it apart
    const bt = { ...wired, physical: 'gbbb' };
    expect(routeKey(wired)).toBe('midi:Roland FP>default@gaaa');
    expect(routeKey(bt)).not.toBe(routeKey(wired));
    let r = withCalibrated({}, routeKey(wired), 3, 1);
    expect(routeStatus(r, wired)).toBe('calibrated');
    expect(routeStatus(r, bt)).toBe('needed');
    expect(routeMs(r, bt)).toBeNull();
    // the calibration made before devices were told apart is not reused for a known device (it may be another one)
    r = withCalibrated({}, 'midi:Roland FP>default', 3, 1);
    expect(routeStatus(r, bt)).toBe('needed');
    // device unknown (no device list): as before
    expect(routeStatus(r, { ...bt, physical: null })).toBe('calibrated');
    // a chosen output keeps its own id
    expect(routeKey({ ...bt, output: 'usb-1' })).toBe('midi:Roland FP>usb-1');
  });

  it('owner 2026-12-18: with the physical device known, a check made at either reported delay counts on every screen', () => {
    const at = (outputMs: number | null): RouteParts => ({ source: 'midi', input: 'Roland FP', output: 'default', outputMs, physical: 'gbbb' });
    const wired = withCalibrated({}, routeKey(at(4)), 30, 1);
    expect(routeStatus(wired, at(210))).toBe('calibrated');
    expect(routeMs(wired, at(210))).toBe(30);
    const bt = withCalibrated({}, routeKey(at(210)), 180, 1);
    expect(routeStatus(bt, at(4))).toBe('calibrated');
    expect(routeStatus(bt, at(null))).toBe('calibrated');
    // another device behind "default" is still another route; with no device known the wireless mark still tells routes apart
    expect(routeStatus(wired, { ...at(210), physical: 'gccc' })).toBe('needed');
    expect(routeStatus(withCalibrated({}, 'midi:Roland FP>default', 30, 1), { ...at(210), physical: null })).toBe('needed');
  });

  it('needed until calibrated or skipped; a skip never downgrades a calibration', () => {
    let r = {};
    expect(routeStatus(r, mic())).toBe('needed');
    r = withSkipped(r, routeKey(mic()), 1);
    expect(routeStatus(r, mic())).toBe('skipped');
    expect(routeMs(r, mic())).toBeNull();
    r = withCalibrated(r, routeKey(mic()), 92, 2);
    expect(routeStatus(r, mic())).toBe('calibrated');
    expect(routeMs(r, mic())).toBe(92);
    expect(withSkipped(r, routeKey(mic()), 3)).toBe(r);
    // another mic, or Bluetooth headphones on the same mic: asked again
    expect(routeStatus(r, mic({ input: 'usb-mic' }))).toBe('needed');
    expect(routeStatus(r, mic({ outputMs: 200 }))).toBe('needed');
  });

  it('before the audio has started (output delay unknown) a calibrated wireless route still counts', () => {
    const r = withCalibrated({}, routeKey(mic({ outputMs: 200 })), 240, 1);
    expect(recordOf(r, mic({ outputMs: null }))).toEqual({ ms: 240, at: 1 });
    expect(routeStatus(r, mic({ outputMs: null }))).toBe('calibrated');
  });

  it('a delay saved before routes existed counts until any route is written; then it is seeded as routes', () => {
    expect(routeStatus(undefined, mic(), 85)).toBe('calibrated');
    expect(routeStatus(undefined, mic())).toBe('needed');
    expect(routeStatus({}, mic(), 85)).toBe('needed');
    const seeded = seedLegacyRoutes({ midi: { 'Roland FP': { midiLatencyMs: 4 }, NoCal: {} }, mic: { default: { micLatencyMs: 85 } } }, { mic: 85 }, { midi: null, mic: 'default' }, 'default', 9);
    expect(seeded).toEqual({ 'midi:Roland FP>default': { ms: 4, at: 9 }, 'mic:default>default': { ms: 85, at: 9 } });
  });

  it('implausible delays are refused; a long one is named', () => {
    expect(plausibleLatency(80, 'mic')).toBe(true);
    expect(plausibleLatency(-60, 'mic')).toBe(false);
    expect(plausibleLatency(500, 'midi')).toBe(false);
    expect(plausibleLatency(Number.NaN, 'tap')).toBe(false);
    expect(LONG_DELAY_MS).toBeGreaterThan(70);
  });

  it('the route records are a device setting: never synced, kept by a fresh start', () => {
    expect(DEVICE_SETTINGS).toContain('latencyRoutes');
    expect(KEEP_SETTINGS).toContain('latencyRoutes');
    expect(withoutDeviceSettings({ ...DEFAULT_SETTINGS, latencyRoutes: { 'mic:default>default': { ms: 80, at: 1 } } })).not.toHaveProperty('latencyRoutes');
  });
});

describe('skipped calibration: early / late not judged, and said', () => {
  const m = (over: Partial<TakeMetrics>): TakeMetrics => ({ bpm: 80, nps: 2, accuracy: 1, wrong: 0, missing: 0, timingMean: -45, timingSD: 12, cvR: 0.02, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, kot: null, kdr: null, hesitations: 0, glitches: [], chordToneOnBeats: null, voiceLeading: null, perNote: [], verdict: 'almost', why: { en: '', he: '' }, ...over });
  it('the review names no tendency and suggests no "wait for the click"', () => {
    expect(reviewOf(m({})).time?.tendency).toBe('early');
    expect(reviewOf(m({})).suggestion).toBe('wait');
    const u = reviewOf(m({ latUncal: true }));
    expect(u.time?.tendency).toBe('even');
    expect(u.suggestion).not.toBe('wait');
  });
  it('drum limb chips show no early / late', () => {
    const d = { windowMs: 45, voices: [{ voice: 'snare', mean: -30, n: 8, of: 8 }] } as never;
    expect(limbChips(d)[0].state).toBe('early');
    expect(limbChips(d, true)[0].state).toBe('ok');
  });
});

describe('honest "not measured" lines', () => {
  const d = (spec: Partial<Drill['spec']>, more: Partial<Drill> = {}) => ({ spec: { family: 'scales', kind: 'major', key: 0, hands: 'R', ...spec }, notes: [], goal: {}, ...more }) as unknown as Drill;
  it('one line per instrument and input, naming tone, time feel, polyphony or posture', () => {
    expect(notMeasuredLine(d({}), 'midi').en).toMatch(/time feel/);
    expect(notMeasuredLine(d({}), 'mic').en).toMatch(/inside a chord/);
    expect(notMeasuredLine(d({ family: 'g-chords' as never }), 'mic').en).toMatch(/string by string/);
    expect(notMeasuredLine(d({ family: 'b-time' as never }), 'mic').en).toMatch(/posture/);
    expect(notMeasuredLine(d({}, { sung: true } as never), 'mic').en).toMatch(/breathiness/);
    expect(notMeasuredLine(d({ family: 'd-groove' as never }), 'midi').en).toMatch(/posture/);
    for (const l of [notMeasuredLine(d({}), 'mic'), UNCAL_LINE]) expect(l.he.length).toBeGreaterThan(10);
  });
  it('a skipped calibration adds its line', () => {
    expect(honestLines(d({}), { src: 'mic', latUncal: true })[0]).toBe(UNCAL_LINE);
    // (a piece is judged by its notes alone there, piece/judge.ts, and says so)
    expect(honestLines(d({}, { itemId: 'piece:x:0-3' }), { src: 'midi', latUncal: true })[0].en).toMatch(/only the notes are judged/);
    expect(honestLines(d({}), { src: 'midi' })).toHaveLength(1);
  });
});

describe('calibrations left under a changed id (owner 2026-12-24)', () => {
  const at = (physical: string | null): RouteParts => ({ source: 'midi', input: 'ES920', output: 'default', outputMs: 10, physical });
  const old = { 'midi:ES920>default@g1': { ms: 140, at: 1 }, 'midi:ES920>default@g2~bt': { ms: 152, at: 9 }, 'midi:ES920>default@g3': { skipped: 20 }, 'mic:default>default@g1': { ms: 80, at: 2 }, 'midi:ES920>usb-1': { ms: 5, at: 3 } };
  it('the latest calibration of each input is the one of the device in use, and the lost keys go', () => {
    const r = adoptLostRoutes(old, 'dspk')!;
    expect(r).toEqual({ 'midi:ES920>usb-1': { ms: 5, at: 3 }, 'midi:ES920>default@dspk': { ms: 152, at: 9 }, 'mic:default>default@dspk': { ms: 80, at: 2 } });
    expect(routeStatus(r, at('dspk'))).toBe('calibrated');
    expect(adoptLostRoutes(r, 'dspk')).toBeNull();
  });
  it('given back once: another device after it is asked, and a known one is not overwritten', () => {
    expect(routeStatus(adoptLostRoutes(old, 'dspk')!, at('dother'))).toBe('needed');
    const known = { ...old, 'midi:ES920>default@dspk': { ms: 99, at: 30 } };
    expect(routeMs(adoptLostRoutes(known, 'dother')!, at('dspk'))).toBe(99);
    expect(routeStatus(adoptLostRoutes(known, 'dother')!, at('dother'))).toBe('needed');
  });
  it('a device the browser does not name uses the latest check, and never asks for that alone', () => {
    const r = { 'midi:ES920>default@done': { ms: 40, at: 1 }, 'midi:ES920>default@dtwo': { ms: 150, at: 5 } };
    expect(routeMs(r, at(null))).toBe(150);
    expect(routeStatus(r, { ...at(null), input: 'Other' })).toBe('needed');
  });
  it('nothing happens before the device is known, or with nothing lost', () => {
    expect(adoptLostRoutes(old, null)).toBeNull();
    expect(adoptLostRoutes({ 'midi:ES920>default': { ms: 1, at: 1 } }, 'dspk')).toBeNull();
    expect(adoptLostRoutes(undefined, 'dspk')).toBeNull();
  });
});

describe('defaultOutputTag (audio/outputDevice.ts)', () => {
  const dev = (deviceId: string, groupId: string, label: string, kind = 'audiooutput') => ({ kind, deviceId, groupId, label });
  it('owner 2026-12-24: the same speaker keeps its tag though Chrome gives a new groupId on every page load', () => {
    const load = (g: string) => [dev('default', g, 'Default - Speakers (Realtek)'), dev('communications', g, 'Communications - Speakers (Realtek)'), dev('af1b2dbe9c6c89c8aa', g, 'Speakers (Realtek)')];
    expect(defaultOutputTag(load('c791ccff'))).toBe('daf1b2dbe9c6c89c8');
    for (const g of ['9ad611b8', 'd3dac502', '52dcd466']) expect(defaultOutputTag(load(g))).toBe(defaultOutputTag(load('c791ccff')));
  });
  it('two outputs of one sound card: the one "default" is named after', () => {
    const l = [dev('default', 'g1', 'Default - Headphones'), dev('aaaa', 'g1', 'Speakers'), dev('bbbb', 'g1', 'Headphones')];
    expect(defaultOutputTag(l)).toBe('dbbbb');
  });
  it('the "default" entry device, else its label without the prefix; unknown without a device list', () => {
    expect(defaultOutputTag([dev('mic', 'm1', 'Mic', 'audioinput'), dev('default', '0123456789abcdef', 'Default - Speakers'), dev('x', '0123456789abcdef', 'Speakers')])).toBe('dx');
    expect(defaultOutputTag([dev('default', '', 'Default - JBL Flip 5')])).toBe('lJBL Flip 5');
    expect(defaultOutputTag([dev('', '', '')])).toBeNull();
    expect(defaultOutputTag([])).toBeNull();
  });
  it('switching the system output changes the tag', () => {
    const a = defaultOutputTag([dev('default', 'aaaaaaaaaaaaaaaa', 'Default - Speakers'), dev('s1', 'aaaaaaaaaaaaaaaa', 'Speakers')]);
    const b = defaultOutputTag([dev('default', 'bbbbbbbbbbbbbbbb', 'Default - Headphones (BT)'), dev('s2', 'bbbbbbbbbbbbbbbb', 'Headphones (BT)')]);
    expect(a).not.toBe(b);
  });
});
