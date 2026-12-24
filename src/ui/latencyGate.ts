// The live side of the route calibration (engine/latencyRoute.ts): App hands over this device's settings on every
// render (as speech/inputSource.ts setInputPrefs) and a patch function; a take asks the status of its route and saves a
// calibration or a skip as a PATCH (device settings: never a whole-object save, never synced).
//
// Without App (component tests, isolated screens) the gate is off: no environment → every route counts as calibrated.

import { adoptLostRoutes, routeKey, routeMs, routeStatus, seedLegacyRoutes, withCalibrated, withSkipped, type LatencyRoutes, type RouteParts, type RouteStatus } from '../engine/latencyRoute';
import { adaptStep, type LatencySource, type SteadyTake } from '../engine/latency';
import { piano } from './services';
import { defaultOutputNow, defaultOutputRead, onDefaultOutput } from '../audio/outputDevice';
import { useEffect, useState } from 'react';

export interface LatencyEnv {
  routes: LatencyRoutes | undefined;
  /** The flat values in use (the device in use's own copy, deviceProfiles.ts). */
  flat: { tap?: number; midi?: number; mic?: number };
  micId: string;
  outId: string;
  /** The per-device copies (deviceProfiles.ts), to seed the first route records from earlier calibrations. */
  perDevice?: { midi?: Record<string, { midiLatencyMs?: number }>; mic?: Record<string, { micLatencyMs?: number }>; cur?: { midi?: string } };
  /** Saves a patch of the device settings. */
  patch: (p: { latencyRoutes: LatencyRoutes } & Partial<Record<'micLatencyMs' | 'midiLatencyMs' | 'tapLatencyMs', number>>) => void;
}

let env: LatencyEnv | null = null;

/** The records to build on: the saved ones, or (first write ever) the earlier calibrations seeded as routes. */
/** The saved records, those left under a changed id given back (latencyRoute.ts adoptLostRoutes). */
const routesOf = (e: LatencyEnv): LatencyRoutes | undefined => adoptLostRoutes(e.routes, defaultOutputNow()) ?? e.routes;
function base(e: LatencyEnv): LatencyRoutes {
  return routesOf(e) ?? seedLegacyRoutes(e.perDevice, e.flat, { midi: e.perDevice?.cur?.midi ?? null, mic: e.micId }, e.outId, Date.now());
}
const subs = new Set<() => void>();

/** App: this device's settings for the gate (called during App's render: it never notifies — saves here do). */
export function setLatencyEnv(e: LatencyEnv | null): void {
  env = e;
  if (!e) latches.clear();
}
/** App, once the device behind "default" is known: the records given back are saved, so they stay with this device. */
export function keepAdoptedRoutes(): void {
  const routes = env && adoptLostRoutes(env.routes, defaultOutputNow());
  if (!env || !routes) return;
  env = { ...env, routes };
  env.patch({ latencyRoutes: routes });
  subs.forEach((f) => f());
}
/** A change of the records (a calibration or a skip saved): the gates re-render. */
export function onLatencyEnv(f: () => void): () => void {
  subs.add(f);
  return () => void subs.delete(f);
}

/** e2e / screenshots (a driven browser) skip the gate unless `?latgate` asks for it (as rubato's RUBATO_OFF). */
const automated = (): boolean => typeof navigator !== 'undefined' && !!navigator.webdriver && !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('latgate'));

const outputMs = (): number | null => {
  try {
    const i = piano.latencyInfo();
    return i.running ? i.outputMs : null;
  } catch {
    return null;
  }
};

/** The route as the device is right now (the output side read live: the device behind "default", the reported delay). */
function rawRoute(source: LatencySource, midiName?: string | null): RouteParts | null {
  if (!env) return null;
  return { source, input: source === 'midi' ? midiName || 'MIDI' : source === 'mic' ? env.micId : '', output: env.outId, outputMs: outputMs(), physical: defaultOutputNow() };
}

/**
 * Owner 2026-12-20 (the check popped up several times in the middle of the piece coach): a route is asked once, and never
 * again because the output side flickered. The device behind "default" and the reported output delay come and go while a
 * Bluetooth link settles, reconnects or re-reports (each reading was another route key: every new key asked again). So the
 * output side of an input's route is LATCHED once the route has been answered (calibrated or skipped) and while the
 * player keeps practising on it: every graded take renews the latch. After LATCH_IDLE_MS with no timed take (a new
 * session), or on a chosen output (Settings) that differs, the live device is read again: a really different speaker or
 * headphones then asks once, at the start. A calibration, a skip or "calibrate again" made on the screen always reads the
 * live device (the player is there, with this device on).
 */
export const LATCH_IDLE_MS = 20 * 60_000;
interface Latch {
  output: string;
  physical: string | null | undefined;
  outputMs: number | null;
  at: number;
}
const latches = new Map<string, Latch>();
const inputOf = (p: Pick<RouteParts, 'source' | 'input'>): string => `${p.source}:${p.input}`;
const fresh = (l: Latch | undefined, output: string): l is Latch => !!l && l.output === output && Date.now() - l.at < LATCH_IDLE_MS;
const setLatch = (p: RouteParts): void => void latches.set(inputOf(p), { output: p.output, physical: p.physical, outputMs: p.outputMs, at: Date.now() });
/** Tests and a device-settings reset: forget every latch. */
export function resetRouteLatches(): void {
  latches.clear();
}

/** The route a take on `source` uses now (`midiName`: the MIDI input in use, for a MIDI take): the latched output side while the route is in use. */
export function liveRoute(source: LatencySource, midiName?: string | null): RouteParts | null {
  const raw = rawRoute(source, midiName);
  if (!raw) return null;
  const l = latches.get(inputOf(raw));
  return fresh(l, raw.output) ? { ...raw, physical: l.physical, outputMs: l.outputMs } : raw;
}

/** The status of the route a take uses now ('calibrated' when the gate is off). */
export function liveRouteStatus(source: LatencySource, midiName?: string | null): RouteStatus {
  if (automated()) return 'calibrated';
  const p = liveRoute(source, midiName);
  if (!p || !env) return 'calibrated';
  const st = routeStatus(routesOf(env), p, env.flat[source]);
  // owner 2026-12-21 (offered twice in one practice): until the device list is read the device behind "default" is unknown and a
  // route calibrated WITH its device reads as a new one. Not asked yet: the reading is a moment, then it asks (or not) once.
  if (st === 'needed' && p.physical == null && !defaultOutputRead()) return 'calibrated';
  // an answered route starts its practice window (an unanswered one is asked: the latch follows the answer)
  if (st !== 'needed' && !fresh(latches.get(inputOf(p)), p.output)) setLatch(p);
  return st;
}

/** The route's status, re-read when a calibration or a skip is saved anywhere. */
export function useRouteStatus(source: 'midi' | 'mic', midiName?: string | null): RouteStatus {
  const [, bump] = useState(0);
  useEffect(() => onLatencyEnv(() => bump((x) => x + 1)), []);
  // a new device behind "default" (headphones, a Bluetooth speaker) is a new route: the gate asks again
  useEffect(() => onDefaultOutput(() => bump((x) => x + 1)), []);
  return liveRouteStatus(source, midiName);
}

/** The delay to remove on this route: its own calibration, else the flat value (null = use the caller's). */
export function liveRouteMs(source: LatencySource, midiName?: string | null): number | null {
  const p = liveRoute(source, midiName);
  return p && env ? routeMs(routesOf(env), p) : null;
}

const FLAT: Record<LatencySource, 'micLatencyMs' | 'midiLatencyMs' | 'tapLatencyMs'> = { mic: 'micLatencyMs', midi: 'midiLatencyMs', tap: 'tapLatencyMs' };

function saveFor(p: RouteParts, source: LatencySource, ms: number): void {
  if (!env) return;
  const routes = withCalibrated(base(env), routeKey(p), ms, Date.now());
  env = { ...env, routes };
  env.patch({ latencyRoutes: routes, [FLAT[source]]: ms });
  subs.forEach((f) => f());
}

/** A calibration saved for the route in use on the device now (and as the flat value of the device in use). */
export function saveRouteCalibration(source: LatencySource, midiName: string | null | undefined, ms: number): void {
  const p = rawRoute(source, midiName);
  if (!p || !env) return;
  setLatch(p);
  saveFor(p, source, ms);
}

/** Owner 2026-12-13 (adaptive calibration): each route's last steady take (this visit only). */
const lastSteady = new Map<string, SteadyTake>();

/**
 * After every graded timed take (DrillTake: drills, the piece coach, licks, guitar): two takes in a row at the same
 * steady offset move this route's stored latency by it (latency.ts adaptStep; never from wrong notes or stops). Returns
 * the change to show once, or null. `latencyMs`: the delay the take was graded with.
 */
export function adaptRouteCalibration(source: LatencySource, midiName: string | null | undefined, m: Parameters<typeof adaptStep>[1], latencyMs: number): { ms: number; from: number; to: number } | null {
  const p = liveRoute(source, midiName);
  if (!p || !env) return null;
  // a graded timed take keeps the practice window of its route open (the latch: see LATCH_IDLE_MS)
  setLatch(p);
  // SPEC-VARIATION-STEPS §10.5 guard 3: a time-feel or baseline take is skipped (the last steady take stays the record)
  if (m.feelRule) return null;
  const k = routeKey(p);
  const st = adaptStep(lastSteady.get(k) ?? null, m, latencyMs);
  if (st.keep) lastSteady.set(k, st.keep);
  else lastSteady.delete(k);
  if (st.latencyMs === null) return null;
  // the nudge belongs to the route the take was graded with (the latched one), not to a flickering reading of the device
  saveFor(p, source, st.latencyMs);
  return { ms: st.latencyMs - Math.round(latencyMs), from: Math.round(latencyMs), to: st.latencyMs };
}

/** "Skip": the route is graded leniently ("timing may be off") until calibrated. */
export function skipRouteCalibration(source: LatencySource, midiName?: string | null): void {
  const p = rawRoute(source, midiName);
  if (!p || !env) return;
  setLatch(p);
  const routes = withSkipped(base(env), routeKey(p), Date.now());
  env = { ...env, routes };
  env.patch({ latencyRoutes: routes });
  subs.forEach((f) => f());
}

/** "Calibrate" after a skip: the route asks again (its skip record is dropped). */
export function reopenRouteCalibration(source: LatencySource, midiName?: string | null): void {
  const used = liveRoute(source, midiName);
  const p = rawRoute(source, midiName);
  if (!p || !env) return;
  latches.delete(inputOf(p));
  const routes = { ...base(env) };
  // the record the route had in use and the one of the device now: both ask again
  for (const q of used ? [used, p] : [p]) {
    const k = routeKey(q);
    delete routes[k];
    delete routes[k.endsWith('~bt') ? k.slice(0, -3) : `${k}~bt`];
  }
  env = { ...env, routes };
  env.patch({ latencyRoutes: routes });
  subs.forEach((f) => f());
}

/** The calibration from Settings (any source; the MIDI input in use): recorded for its route too. */
export function recordSettingsCalibration(source: LatencySource, midiName: string | null | undefined, ms: number): LatencyRoutes | null {
  const p = rawRoute(source, midiName);
  if (!p || !env) return null;
  setLatch(p);
  return withCalibrated(base(env), routeKey(p), ms, Date.now());
}
