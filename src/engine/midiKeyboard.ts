// "A MIDI keyboard is connected" (SPEC-SING-YOUR-LINE §6.1, red team R14): one rule for every place that asks it (the
// game's gate, its Improvise tile and its games card). Pure; the UI hook (ui/midiKeyboard.ts) feeds it the live state.

/** An active MIDI input (not a drum kit) that sent a note-on in 21–108 since it connected. */
export function midiKeyboardOn(o: { devices: readonly string[]; touched: boolean; kit?: boolean }): boolean {
  return o.devices.length > 0 && o.touched && !o.kit;
}
