// SPEC-FINGERING §8.2, §8.3, §3.4 (F2): the report input. The reserved-key grammar with key zones learned per MIDI input
// (octave-aware), the pedal tap, computer keys / foot switch / page turner, the on-screen tap, the 3 s window after the
// piano has decayed, the HT hand question shown 1 s after "slipped", and the any-time slip mark. Pure: the screen feeds
// events with times (ms) and reads the state.

/** The learned keyboard range of one MIDI input, after its octave shift (§8.3). Device only, never synced. */
export interface DevRange {
  top: number;
  bottom: number;
  /** The octave shift the range was learned with: a change resets it. */
  octave: number;
}
/** Per MIDI input name. */
export type FgZones = Record<string, DevRange>;

/** The answer: OK, slipped right / left / hand unknown. */
export type Rep = 'ok' | 'sR' | 'sL' | 's?';

export const WINDOW_MS = 3000;
export const DECAY_QUIET_MS = 800;
export const DECAY_MAX_MS = 2000;
export const HAND_DELAY_MS = 1000;
export const HAND_ANSWER_MS = 2000;
export const PEDAL_TAP_MS = 600;
export const DOUBLE_MS = 1000;
export const SLIP_MARK_MS = 4000;

/** The range of an input for the current octave shift, or undefined (never learned, or the shift changed). */
export function rangeFor(z: FgZones | undefined, input: string, octave: number): DevRange | undefined {
  const r = z?.[input];
  return r && r.octave === octave ? r : undefined;
}

/** Range learning (§8.3): "Press your highest key, then your lowest." The first press is the top, the second the bottom. */
export interface RangeLearn {
  top?: number;
  bottom?: number;
}
export function learnRange(s: RangeLearn, note: number): RangeLearn {
  if (s.top === undefined) return { top: note };
  if (s.bottom === undefined) return note < s.top ? { top: s.top, bottom: note } : { top: note };
  return s;
}
export const rangeDone = (s: RangeLearn): s is Required<RangeLearn> => s.top !== undefined && s.bottom !== undefined;

/** The item's answer zones (§8.3): top = notes ≥ max(item high + 7, devTop − 5), bottom = notes ≤ min(item low − 7,
 *  devBottom + 5); a zone that falls outside the keyboard is empty (null). No range learned = no MIDI answers. */
export interface Zones {
  top: number | null;
  bottom: number | null;
}
export function answerZones(range: DevRange | undefined, item: { lo: number; hi: number }): Zones {
  if (!range) return { top: null, bottom: null };
  const top = Math.max(item.hi + 7, range.top - 5);
  const bottom = Math.min(item.lo - 7, range.bottom + 5);
  return { top: top <= range.top ? top : null, bottom: bottom >= range.bottom ? bottom : null };
}
export const zonesOk = (z: Zones): boolean => z.top !== null && z.bottom !== null;
export function zoneOf(note: number, z: Zones): 'top' | 'bottom' | null {
  if (z.top !== null && note >= z.top) return 'top';
  if (z.bottom !== null && note <= z.bottom) return 'bottom';
  return null;
}

/** §8.2: the window opens once the piano has decayed: no key held and ≥ 0.8 s since the last note-off, or 2 s after the
 *  last written onset, whichever comes first. */
export function decayAt(o: { lastOffAt: number; held: boolean; lastOnsetAt: number }): number {
  const quiet = o.held ? Infinity : o.lastOffAt + DECAY_QUIET_MS;
  return Math.min(quiet, o.lastOnsetAt + DECAY_MAX_MS);
}

/** One input event. `note` = a MIDI key press (in the shifted pitch); `pedal` = a full press and release of the sustain
 *  pedal with its duration; `key` = a computer key / foot switch / page turner; `tap` = the on-screen fallback. */
export type RepEvent =
  | { t: number; kind: 'note'; note: number }
  | { t: number; kind: 'pedal'; dur: number }
  | { t: number; kind: 'key'; key: string }
  | { t: number; kind: 'tap'; v: 'ok' | 'slip' | 'L' | 'R' }
  | { t: number; kind: 'voice'; word: string };

/** What an event says: yes / no / left / right / nothing (a reserved key) / other (closes the window as no answer). */
type Say = 'yes' | 'no' | 'left' | 'right' | 'other' | 'none';
const YES_KEYS = new Set([' ', 'Spacebar', 'PageDown', 'ArrowRight']);
const NO_KEYS = new Set(['ArrowLeft', 'ArrowDown', 'PageUp']);
const YES_WORDS = new Set(['yes', 'כן']);
const NO_WORDS = new Set(['no', 'לא']);
const LEFT_WORDS = new Set(['left', 'שמאל']);
const RIGHT_WORDS = new Set(['right', 'ימין']);

function say(e: RepEvent, z: Zones, handQ: boolean): Say {
  switch (e.kind) {
    case 'note': {
      const zn = zoneOf(e.note, z);
      if (!zn) return 'other';
      if (handQ) return zn === 'bottom' ? 'left' : 'right';
      return zn === 'top' ? 'yes' : 'no';
    }
    case 'pedal':
      return !handQ && e.dur < PEDAL_TAP_MS ? 'yes' : 'none';
    case 'key':
      if (handQ) return e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : 'none';
      return YES_KEYS.has(e.key) ? 'yes' : NO_KEYS.has(e.key) ? 'no' : 'none';
    case 'tap':
      if (handQ) return e.v === 'L' ? 'left' : e.v === 'R' ? 'right' : 'none';
      return e.v === 'ok' ? 'yes' : e.v === 'slip' ? 'no' : 'none';
    case 'voice': {
      const w = e.word.trim().toLowerCase();
      if (handQ) return LEFT_WORDS.has(w) ? 'left' : RIGHT_WORDS.has(w) ? 'right' : 'none';
      return YES_WORDS.has(w) ? 'yes' : NO_WORDS.has(w) ? 'no' : 'none';
    }
  }
}

/** The report window's state (§8.2, §8.3). */
export interface RepWindow {
  openAt: number;
  /** A hands-together take: "slipped" is followed by the hand question. */
  ht: boolean;
  /** The single hand of a hands-separate take. */
  hand?: 'R' | 'L';
  zones: Zones;
  phase: 'open' | 'slipped' | 'hand' | 'done';
  slippedAt?: number;
  /** The last bottom press (for the double press). */
  bottomAt?: number;
  result: Rep | null;
  /** How it closed: an answer, the 3 s timeout, or a note outside the zones ("continue"). */
  closed?: 'answer' | 'timeout' | 'other';
}

export function openWindow(o: { at: number; ht: boolean; hand?: 'R' | 'L'; zones: Zones }): RepWindow {
  return { openAt: o.at, ht: o.ht, hand: o.hand, zones: o.zones, phase: 'open', result: null };
}

const slipOfHand = (h: 'R' | 'L' | undefined): Rep => (h === 'R' ? 'sR' : h === 'L' ? 'sL' : 's?');

/** The state at time `t` with no event (timeouts). */
export function tick(w: RepWindow, t: number): RepWindow {
  if (w.phase === 'open' && t >= w.openAt + WINDOW_MS) return { ...w, phase: 'done', result: null, closed: 'timeout' };
  if (w.phase === 'slipped' && t >= (w.slippedAt as number) + HAND_DELAY_MS) return tick({ ...w, phase: 'hand' }, t);
  if (w.phase === 'hand' && t >= (w.slippedAt as number) + HAND_DELAY_MS + HAND_ANSWER_MS) return { ...w, phase: 'done', result: 's?', closed: 'answer' };
  return w;
}

/** The hand question is on screen (1 s after "slipped"). */
export const handQuestionShown = (w: RepWindow): boolean => w.phase === 'hand';

/** Apply one event. */
export function onEvent(w0: RepWindow, e: RepEvent): RepWindow {
  const w = tick(w0, e.t);
  if (w.phase === 'done') return w;
  if (e.t < w.openAt) return w; // before the window opens: nothing (notes then are still the take's tail)
  if (w.phase === 'open') {
    const s = say(e, w.zones, false);
    if (s === 'yes') return { ...w, phase: 'done', result: 'ok', closed: 'answer' };
    if (s === 'no') {
      if (!w.ht) return { ...w, phase: 'done', result: slipOfHand(w.hand), closed: 'answer' };
      return { ...w, phase: 'slipped', slippedAt: e.t, bottomAt: e.kind === 'note' ? e.t : undefined };
    }
    if (s === 'other') return { ...w, phase: 'done', result: null, closed: 'other' };
    return w;
  }
  if (w.phase === 'slipped') {
    // before the hand question appears: a second bottom press is the same slip (the double press, hand unknown); a top
    // press is ignored (§8.3, P4)
    if (e.kind === 'note' && zoneOf(e.note, w.zones) === 'bottom' && w.bottomAt !== undefined && e.t - w.bottomAt <= DOUBLE_MS) return { ...w, phase: 'done', result: 's?', closed: 'answer' };
    return w;
  }
  // the hand question (its own line): only presses after it appears answer it
  const s = say(e, w.zones, true);
  if (s === 'left') return { ...w, phase: 'done', result: 'sL', closed: 'answer' };
  if (s === 'right') return { ...w, phase: 'done', result: 'sR', closed: 'answer' };
  return w;
}

/**
 * The any-time slip mark (§3.4): within 4 s after a straight take has decayed, a double press in the bottom zone within
 * 1 s (a single press does nothing), or ← / ↓ / PageUp, or "no" with voice on. Returns the time it was given, or null.
 * Events are in time order; `decay` = when the take decayed.
 */
export function slipMarkAt(events: RepEvent[], decay: number, zones: Zones): number | null {
  let lastBottom: number | null = null;
  for (const e of events) {
    if (e.t < decay || e.t > decay + SLIP_MARK_MS) continue;
    if (e.kind === 'key' && NO_KEYS.has(e.key)) return e.t;
    if (e.kind === 'voice' && NO_WORDS.has(e.word.trim().toLowerCase())) return e.t;
    if (e.kind === 'tap' && e.v === 'slip') return e.t;
    if (e.kind === 'note') {
      if (zoneOf(e.note, zones) !== 'bottom') {
        lastBottom = null;
        continue;
      }
      if (lastBottom !== null && e.t - lastBottom <= DOUBLE_MS) return e.t;
      lastBottom = e.t;
    }
  }
  return null;
}

/** §8.3 minor: which prompt names the inputs that work on this setup. */
export type PromptKind = 'keys' | 'pedal' | 'tap';
export function promptKind(o: { midi: boolean; zones: Zones }): PromptKind {
  if (o.midi && zonesOk(o.zones)) return 'keys';
  if (o.midi) return 'pedal';
  return 'tap';
}
