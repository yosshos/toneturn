// The recorded strings (VSCO 2 Community Edition, CC0): violins, violas, cellos and double bass, each as sustained
// notes (arco), spiccato and pizzicato, two dynamics, alternate recordings for the short ones. Pure helpers: which
// recording plays a note, how it is re-tuned, and how a held note is bowed. The player is in piano.ts (playString).
//
// Each set is a stem set in the manifest (stems "<dyn>-<midi>-<rr>") with `layers`: per dynamic the notes that were
// recorded (their TRUE midi number: the files' own names are an octave low), the measured pitch `hz` and its offset
// from the note in `cents`, and the measured `attack` (s from the file's start until the note has most of its
// loudness; a sustained string starts slowly, so the player starts it that much early).

export type StringInst = 'vln' | 'vla' | 'vc' | 'cb';
export type StringArt = 'sus' | 'spic' | 'pizz';

export const stringSetId = (inst: StringInst, art: StringArt) => `str-${inst}-${art}`;
/** Whether a sample-set id names one of the recorded string sets (its kind read from the id the player was given). */
const STRING_SETS: ReadonlySet<string> = new Set((['vln', 'vla', 'vc', 'cb'] as StringInst[]).flatMap((i) => (['sus', 'spic', 'pizz'] as StringArt[]).map((a) => stringSetId(i, a))));
export const isStringSet = (id: string) => STRING_SETS.has(id);
export const isSustainedStringSet = (id: string) => (['vln', 'vla', 'vc', 'cb'] as StringInst[]).some((i) => stringSetId(i, 'sus') === id);
export const stringStem = (dyn: string, midi: number, rr: number) => `${dyn}-${midi}-${rr}`;

export interface StringLayer {
  dyn: string;
  notes: number[];
  hz: number[];
  cents: number[];
  attack: number[];
  rr: number;
  db: number;
}
export interface StringSetInfo {
  ext: string;
  art: StringArt;
  inst: StringInst;
  /** The longest stem (s). */
  seconds: number;
  notes: string[];
  layers: StringLayer[];
}

/** The most a recording is stretched (semitones): a sustained string stretched past a minor third turns thin or choral. */
export const MAX_STRETCH: Record<StringArt, number> = { sus: 3, spic: 4, pizz: 4 };

/** The recorded note nearest to `midi` in a layer (the lower one when two are as near). */
export function nearestNote(layer: StringLayer, midi: number): { i: number; dist: number } {
  let best = 0;
  let dist = Infinity;
  for (let i = 0; i < layer.notes.length; i++) {
    const d = Math.abs(layer.notes[i] - midi);
    if (d < dist) {
      dist = d;
      best = i;
    }
  }
  return { i: best, dist };
}

/** Playback rate that makes a recording of `note` (whose measured pitch is `cents` off it) sound at `midi`. */
export const stringRate = (midi: number, note: number, cents: number) => Math.pow(2, (midi - note - cents / 100) / 12);

export interface Bow {
  /** Start, in seconds after the note's beat (negative = early: the attack is played before the beat). */
  at: number;
  /** Where in the recording it starts (s). */
  offset: number;
  /** Equal-power fade-in (s); 0 for the first bow, whose own attack is the note's start. */
  fadeIn: number;
}

/**
 * How a held string note is bowed. The first bow starts `attack` early, so that the sound has most of its loudness on
 * the beat. A recording is 6 to 8 s long and has no loop, so a note longer than that, or longer than `rebow` (the
 * player passes one bar), gets a new bow: the next recording starts already past its attack and fades in over `xfade`
 * while the old one fades out. Returns the bows in order; every one covers at most `period` seconds.
 */
export function planBows(held: number, o: { length: number; attack: number; rebow?: number; xfade?: number }): Bow[] {
  const xfade = o.xfade ?? 0.12;
  const attack = Math.max(0, Math.min(o.attack, o.length / 2));
  // what a bow can sound after the beat, keeping its two fades inside the recording
  const room = o.length - attack - 2 * xfade;
  const period = Math.max(0.5, Math.min(o.rebow ?? Infinity, room));
  const bows: Bow[] = [{ at: -attack, offset: 0, fadeIn: 0 }];
  for (let t = period; t < held - xfade; t += period) bows.push({ at: t - xfade / 2, offset: attack, fadeIn: xfade });
  return bows;
}

/** Seconds a sample of a note should be left to ring after its note-off, by articulation (the string is damped). */
export const STRING_RELEASE: Record<StringArt, number> = { sus: 0.18, spic: 0.06, pizz: 0.12 };
