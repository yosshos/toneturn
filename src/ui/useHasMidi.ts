// A screen that gates on "a MIDI keyboard is connected" must follow the connection, not read it once at render: after a
// reload the app resumes straight into a screen (the piece coach) before MIDI access is granted again, so the first render
// sees no device (owner-blocking bug 2026-12-17: bars highlighted, no count-in, no MIDI indicator, no notes registered).
import { useSyncExternalStore } from 'react';
import { midi } from '../speech/midi';

/** A MIDI input is connected now (one shared definition: every screen asks it here). */
export const hasMidiNow = (): boolean => midi.devices.length > 0;

/** Subscribe to the device list changing (returns the unsubscribe). */
export const subscribeMidiState = (cb: () => void): (() => void) => midi.onState(cb);

/** `hasMidiNow`, live: the screen re-renders when a keyboard is plugged in or out, or MIDI access arrives. */
export function useHasMidi(): boolean {
  return useSyncExternalStore(subscribeMidiState, hasMidiNow, hasMidiNow);
}
