// "A MIDI keyboard is connected" (SPEC-SING-YOUR-LINE §6.1, R14): an active MIDI input that has sent a note-on in
// 21–108 since it connected, and is not a drum kit. It reads the connected device (speech/midi), not the midiInput
// setting. The touch is kept for the session per device name, so a player who played a note once is not asked again
// after Back.
import { useEffect, useState } from 'react';
import { midi } from '../speech/midi';
import { midiKeyboardOn } from '../engine/midiKeyboard';
import { SIMULATED } from './services';

const touched = new Set<string>();
let listening = false;
const subs = new Set<() => void>();
function ensureListening() {
  if (listening) return;
  listening = true;
  midi.onNote((note, on) => {
    if (!on || note < 21 || note > 108) return;
    let changed = false;
    for (const d of midi.devices) if (!touched.has(d)) (touched.add(d), (changed = true));
    if (changed) subs.forEach((f) => f());
  });
  midi.onState(() => subs.forEach((f) => f()));
}

/** The labelled simulator (?sim=1) and automated runs may stand in a keyboard for design review (?slmidi=0 shows the
 * no-MIDI state). */
export const designReview = (): boolean => SIMULATED || (typeof navigator !== 'undefined' && !!navigator.webdriver);
const simKeyboard = (): boolean | null => {
  if (!designReview() || typeof location === 'undefined') return null;
  return new URLSearchParams(location.search).get('slmidi') !== '0';
};

export function midiKeyboardNow(kit = false): boolean {
  const sim = simKeyboard();
  if (sim !== null) return sim;
  return midiKeyboardOn({ devices: midi.devices, touched: midi.devices.some((d) => touched.has(d)), kit });
}

/** Re-renders on MIDI changes; true while a touched, non-kit MIDI keyboard is connected. */
export function useMidiKeyboard(kit = false): { on: boolean; devices: string[] } {
  const [, bump] = useState(0);
  useEffect(() => {
    ensureListening();
    const f = () => bump((n) => n + 1);
    subs.add(f);
    // MIDI access is asked for by the InputCheck strip (SPEC-INPUT-SOURCE R1), never by a list
    return () => void subs.delete(f);
  }, []);
  return { on: midiKeyboardNow(kit), devices: [...midi.devices] };
}
