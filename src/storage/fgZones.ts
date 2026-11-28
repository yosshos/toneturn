// SPEC-FINGERING §8.3, §15.2: the learned keyboard range per MIDI input name (after its octave shift), on this device
// only (device-settings rule: it depends on the hardware; never synced). Also the shadow-mode state (§16.2), device only.

import type { DevRange, FgZones } from '../engine/fingering/reportInput';
import type { ShadowState } from '../engine/fingering/shadow';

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
