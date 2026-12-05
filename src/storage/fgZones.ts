// SPEC-FINGERING §8.3, §15.2: the learned keyboard range per MIDI input name (after its octave shift), on this device
// only (device-settings rule: it depends on the hardware; never synced). Also the shadow-mode state (§16.2), device only.

import type { DevRange, FgZones } from '../engine/fingering/reportInput';
import type { ShadowState } from '../engine/fingering/shadow';
import type { StopShadow } from '../engine/fingering/trainRun';

const ZKEY = 'tt.fgZones';
const SKEY = 'tt.fgShadow';

function read<T>(k: string, d: T): T {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : d;
  } catch {
    return d;
  }
}
function write(k: string, v: unknown): void {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode */
  }
}

export const loadZones = (): FgZones => read<FgZones>(ZKEY, {});
export function saveRange(input: string, r: DevRange): FgZones {
  const next = { ...loadZones(), [input]: r };
  write(ZKEY, next);
  return next;
}

export const loadShadow = (): ShadowState => read<ShadowState>(SKEY, { units: [] });
export const saveShadow = (s: ShadowState): void => write(SKEY, s);

/** SPEC-FINGERING 0.182: the train-run stops that would have fired while it is in shadow (device only, newest 200). */
const TKEY = 'tt.fgStopShadow';
export const loadStopShadow = (): StopShadow[] => read<StopShadow[]>(TKEY, []);
export const logStopShadow = (r: StopShadow): void => write(TKEY, [...loadStopShadow(), r].slice(-200));
/** The dev override: `?fgtrain` in the URL, or localStorage `tt.fgTrainDev` = '1' (tries the live stop on screen). */
export function fgTrainDev(): boolean {
  try {
    return new URLSearchParams(location.search).has('fgtrain') || localStorage.getItem('tt.fgTrainDev') === '1';
  } catch {
    return false;
  }
}
