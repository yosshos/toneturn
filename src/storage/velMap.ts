// The velocity map per MIDI keyboard (SPEC-REPERTOIRE-READING §2.8, engine/drills/velMap.ts). It describes a keyboard on
// THIS device, so it never leaves it (not in the cloud settings) and survives a fresh start (it is no progress).
import { mergeVelMap, usableVelMap, type VelMap } from '../engine/drills/velMap';

const KEY = 'toneturn.velMap.v1';

function readAll(): Record<string, VelMap> {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    const v = raw ? (JSON.parse(raw) as unknown) : null;
    return v && typeof v === 'object' ? (v as Record<string, VelMap>) : {};
  } catch {
    return {};
  }
}

/** The keyboard's map when it is ready to use (enough notes), else null. */
export function velMapFor(device: string | null | undefined): number[] | null {
  if (!device) return null;
  return usableVelMap(readAll()[device]);
}

/** A MIDI take's velocities join the keyboard's map. */
export function noteVelocities(device: string | null | undefined, vels: readonly number[]): void {
  if (!device || !vels.length) return;
  try {
    const all = readAll();
    const next = mergeVelMap(all[device], vels);
    if (!next) return;
    all[device] = next;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* a full or blocked store never stops a take */
  }
}
