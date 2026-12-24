// ZOOMOUT-B (2026-12-01) measurement trust: timing calibration is REQUIRED once per device route before the first
// timed take on it. A route is the input the take listens to (one MIDI keyboard, one microphone) × the output the click
// is heard on (the chosen audio output; a wireless one is told apart by its reported delay). An uncalibrated microphone
// used to be graded with an assumed 70 ms — on another phone, or over Bluetooth, that is systematic early / late marks.
//
// The record lives in the device settings (`latencyRoutes`, DEVICE_SETTINGS: never synced). Skipping is allowed, but
// only into a stated "timing may be off" state where the take's absolute early / late is not judged (the player's own
// steadiness still is). Untimed and rubato items never need it. Pure.

import type { LatencySource } from './latency';

/** One route's record: calibrated (the saved delay) or skipped (graded leniently until calibrated). */
export type LatencyRouteRec = { ms: number; at: number } | { skipped: number };
export type LatencyRoutes = Record<string, LatencyRouteRec>;
export type RouteStatus = 'calibrated' | 'skipped' | 'needed';

/** A reported audio-output delay above this is a wireless (Bluetooth) output: a route of its own. */
export const WIRELESS_OUT_MS = 100;
/** A calibrated delay outside these bounds is no real device: not saved (a missed click, a wrong input). */
export const PLAUSIBLE_MS: Record<LatencySource, [number, number]> = { tap: [-40, 300], midi: [-40, 350], mic: [-40, 350] };
/** Above this, the saved delay is long enough to name wireless audio (wired is steadier). */
export const LONG_DELAY_MS = 120;

export interface RouteParts {
  source: LatencySource;
  /** The MIDI input's name, the microphone id ('default' when none chosen); ignored for screen taps. */
  input: string;
  /** The chosen audio output id ('default'). */
  output: string;
  /** The browser's reported output delay (ms), null before the audio has started (unknown). */
  outputMs: number | null;
  /** The physical device behind the "default" output (audio/outputDevice.ts), null when unknown. A wireless link's
   *  delay is often not reported (outputMs looks wired), so the device itself tells the routes apart. */
  physical?: string | null;
}

const wireless = (outputMs: number | null) => outputMs !== null && outputMs >= WIRELESS_OUT_MS;

/** The route's key: `mic:<id>><out>`, `midi:<name>><out>`, `tap><out>`; "default" names its device (`default@<tag>`)
 *  when known; `~bt` for a reported wireless delay. */
export function routeKey(p: RouteParts): string {
  const head = p.source === 'tap' ? 'tap' : `${p.source}:${p.input || 'default'}`;
  const out = p.output || 'default';
  return `${head}>${out}${out === 'default' && p.physical ? `@${p.physical}` : ''}${wireless(p.outputMs) ? '~bt' : ''}`;
}

/**
 * The route's status. Exact key first; while the output delay is not known yet (the audio has not started this visit),
 * a record for the same input and output with either wireless mark counts (so a calibrated route is not asked again
 * just because the page was reloaded). `legacyMs` is a delay saved before routes existed (the flat setting of the
 * device in use): before any route was ever recorded (`routes` undefined) it counts as calibrated, so a player who
 * calibrated before is not asked again; once routes exist (even emptied by a "calibrate again"), routes decide.
 */
export function routeStatus(routes: LatencyRoutes | undefined, p: RouteParts, legacyMs?: number): RouteStatus {
  const rec = recordOf(routes, p);
  if (rec) return 'ms' in rec ? 'calibrated' : 'skipped';
  if (!routes) return legacyMs !== undefined && p.source !== 'tap' ? 'calibrated' : 'needed';
  return 'needed';
}

/**
 * The route's record, with two fallbacks (see routeStatus): while the output delay is not known yet, the wireless-marked record;
 * and — owner 2026-12-18, one rule for every screen — when the physical device behind the output IS known, the wireless mark is
 * not part of the route (the device already tells it apart, and the browser's reported delay comes and goes with the stream: a
 * check made while it read 0 must still count when it reads 200, on the screen that happens to read it later).
 */
export function recordOf(routes: LatencyRoutes | undefined, p: RouteParts): LatencyRouteRec | null {
  if (!routes) return null;
  const k = routeKey(p);
  if (routes[k]) return routes[k];
  if (p.outputMs === null) {
    const alt = routes[`${k}~bt`];
    if (alt) return alt;
  }
  if (p.physical) {
    const other = k.endsWith('~bt') ? k.slice(0, -3) : `${k}~bt`;
    if (routes[other]) return routes[other];
  }
  // owner 2026-12-24: the browser does not say which device it is (the permission ran out): the latest check of this input on the
  // system's output stands. Not knowing is no reason to ask again.
  if (!p.physical && (p.output || 'default') === 'default') {
    const recs = Object.entries(routes).filter(([x, r]) => x.startsWith(`${k.replace(/~bt$/, '')}@`) && 'ms' in r).map(([, r]) => r as { ms: number; at: number });
    if (recs.length) return recs.reduce((a, b) => (b.at > a.at ? b : a));
  }
  return null;
}

/**
 * The first route record ever written keeps what was calibrated before routes existed: every device profile with its
 * own saved delay (deviceProfiles.ts: each MIDI input's `midiLatencyMs`, each mic's `micLatencyMs`) becomes a calibrated
 * route on the output in use, so writing one route does not make the others ask again.
 */
export function seedLegacyRoutes(per: { midi?: Record<string, { midiLatencyMs?: number }>; mic?: Record<string, { micLatencyMs?: number }> } | undefined, flat: { midi?: number; mic?: number }, cur: { midi?: string | null; mic: string }, output: string, at: number): LatencyRoutes {
  const out: LatencyRoutes = {};
  const put = (source: 'midi' | 'mic', input: string, ms: number | undefined) => {
    if (ms === undefined || !Number.isFinite(ms)) return;
    out[routeKey({ source, input, output, outputMs: null })] = { ms, at };
  };
  for (const [name, p] of Object.entries(per?.midi ?? {})) put('midi', name, p.midiLatencyMs);
  for (const [id, p] of Object.entries(per?.mic ?? {})) put('mic', id, p.micLatencyMs);
  if (cur.midi) put('midi', cur.midi, flat.midi);
  put('mic', cur.mic, flat.mic);
  return out;
}

/** A record kept under a groupId (`@g…`, 2026-12-09 to 12-24): the id changed on every page load, so none is ever found again. */
const LOST = /^(.*>default)@g[^~]*(~bt)?$/;
/**
 * Owner 2026-12-24: the records left under changed ids are given back once. Each input's latest calibration becomes the record
 * of the device in use (`physical`), unless this input already has one under a stable id; the lost keys go. Null: nothing to do
 * (no such record, or the device is not known yet).
 */
export function adoptLostRoutes(routes: LatencyRoutes | undefined, physical: string | null | undefined): LatencyRoutes | null {
  if (!routes || !physical || !Object.keys(routes).some((k) => LOST.test(k))) return null;
  const out: LatencyRoutes = {};
  const last = new Map<string, LatencyRouteRec>();
  const when = (r: LatencyRouteRec) => ('ms' in r ? r.at : r.skipped);
  for (const [k, r] of Object.entries(routes)) {
    const m = LOST.exec(k);
    if (!m) {
      out[k] = r;
      continue;
    }
    const was = last.get(m[1]);
    // a calibration before a skip, the later one of two
    if (!was || ('ms' in r && !('ms' in was)) || ('ms' in r === 'ms' in was && when(r) > when(was))) last.set(m[1], r);
  }
  for (const [head, r] of last) if (!Object.keys(out).some((k) => k.startsWith(`${head}@`))) out[`${head}@${physical}`] = r;
  return out;
}

/** Is a calibrated delay plausible for its input? (A value outside is never saved.) */
export function plausibleLatency(ms: number, source: LatencySource): boolean {
  const [lo, hi] = PLAUSIBLE_MS[source];
  return Number.isFinite(ms) && ms >= lo && ms <= hi;
}

/** The routes after a calibration (patch value). */
export const withCalibrated = (routes: LatencyRoutes | undefined, key: string, ms: number, at: number): LatencyRoutes => ({ ...(routes ?? {}), [key]: { ms, at } });
/** The routes after "skip": the route is graded leniently until calibrated (a calibrated route is never downgraded). */
export function withSkipped(routes: LatencyRoutes | undefined, key: string, at: number): LatencyRoutes {
  if (routes?.[key] && 'ms' in routes[key]) return routes;
  return { ...(routes ?? {}), [key]: { skipped: at } };
}

/** The delay saved for a route (null when none: skipped or never calibrated). */
export function routeMs(routes: LatencyRoutes | undefined, p: RouteParts): number | null {
  const rec = recordOf(routes, p);
  return rec && 'ms' in rec ? rec.ms : null;
}
