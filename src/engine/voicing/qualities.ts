// The one chord-quality name table (EAR-UNIFY-AUDIT item 1): intervals, the chord symbol and the one display name of
// every quality the Ear topics name. Topics keep their own choice keys (stored in session records) and their own spoken
// aliases (`say`); the words a learner reads come from here, so "m7♭5 (half-diminished)" reads the same in every topic.
// Rules: triads are named by their word; sevenths, sixths and the 9th / 11th / 13th families by the symbol with the word
// after it; other extended and altered chords by their symbol. Hebrew words are the glossary's (מוקטן, מוגדל, sus, add);
// a Latin symbol inside a Hebrew name sits in its own left-to-right isolate (LRI … PDI, the plain-text <bdi dir="ltr">).
// Pure, a leaf module.

import { LRI, PDI } from '../drills/isoLatin';

export type QualityId =
  | 'maj' | 'min' | 'dim' | 'aug' | 'sus2' | 'sus4'
  | 'maj7' | 'dom7' | 'm7' | 'm7b5' | 'dim7' | 'mmaj7' | 'maj7s5' | '7sus4' | 'six' | 'm6'
  | 'add9' | 'maj9' | 'dom9' | 'm9' | 'six9' | 'm11' | 'm69' | 'dom11' | 'dom13' | 'sus9'
  | 'maj7s11' | 'b9' | 's9' | 's11' | 'nine-s11' | 'alt' | 't13b9'
  // the names of a voicing's extensions (owner 2026-12-18, the chart's Extensions switch: voicing/names.ts)
  | 'maj13' | 'm13' | 'b13' | 'nine-b13' | 't13s11' | 'm9b5';

export interface QualityDef {
  /** Intervals above the root, ascending (the chord's tones; compound for written tensions). */
  iv: readonly number[];
  /** The chord symbol after the root ("" for a major triad). */
  sym: string;
  /** The plain word (en lower case), when the quality has one. */
  word?: { en: string; he: string };
  /** The word as it reads inside the display name, when the sentence word is too long for a button ("half-dim."). */
  short?: { en: string; he: string };
  /** A triad: named by its word alone. */
  triad?: boolean;
  /** How the chord symbol reads after a note name in Hebrew, when it is shorter than the word ("סול 7", not "סול דומיננט 7").
   *  The full word stays for a quality named alone (an answer button); reading a symbol says the short form. */
  read?: string;
}

const w = (en: string, he: string) => ({ en, he });
export const QUALITIES: Readonly<Record<QualityId, QualityDef>> = {
  maj: { iv: [0, 4, 7], sym: '', word: w('major', 'מז׳ור'), triad: true },
  min: { iv: [0, 3, 7], sym: 'm', word: w('minor', 'מינור'), triad: true },
  dim: { iv: [0, 3, 6], sym: '°', word: w('diminished', 'מוקטן'), triad: true },
  aug: { iv: [0, 4, 8], sym: '+', word: w('augmented', 'מוגדל'), triad: true },
  sus2: { iv: [0, 2, 7], sym: 'sus2' },
  sus4: { iv: [0, 5, 7], sym: 'sus4' },
  maj7: { iv: [0, 4, 7, 11], sym: 'maj7', word: w('major 7th', 'מז׳ור 7') },
  dom7: { iv: [0, 4, 7, 10], sym: '7', word: w('dominant 7th', 'דומיננט 7'), read: '7' },
  m7: { iv: [0, 3, 7, 10], sym: 'm7', word: w('minor 7th', 'מינור 7') },
  m7b5: { iv: [0, 3, 6, 10], sym: 'm7♭5', word: w('half-diminished', 'חצי מוקטן'), short: w('half-dim.', 'חצי מוקטן') },
  dim7: { iv: [0, 3, 6, 9], sym: '°7', word: w('diminished 7th', 'מוקטן 7') },
  mmaj7: { iv: [0, 3, 7, 11], sym: 'm(maj7)', word: w('minor-major 7th', 'מינור מז׳ור 7') },
  maj7s5: { iv: [0, 4, 8, 11], sym: 'maj7♯5', word: w('augmented major 7th', 'מז׳ור 7 מוגדל') },
  '7sus4': { iv: [0, 5, 7, 10], sym: '7sus4' },
  six: { iv: [0, 4, 7, 9], sym: '6', word: w('major 6th', 'מז׳ור 6') },
  m6: { iv: [0, 3, 7, 9], sym: 'm6', word: w('minor 6th', 'מינור 6') },
  add9: { iv: [0, 4, 7, 14], sym: 'add9' },
  maj9: { iv: [0, 4, 7, 11, 14], sym: 'maj9', word: w('major 9th', 'מז׳ור 9') },
  dom9: { iv: [0, 4, 7, 10, 14], sym: '9', word: w('dominant 9th', 'דומיננט 9'), read: '9' },
  m9: { iv: [0, 3, 7, 10, 14], sym: 'm9', word: w('minor 9th', 'מינור 9') },
  six9: { iv: [0, 4, 7, 9, 14], sym: '6/9' },
  m11: { iv: [0, 3, 7, 10, 14, 17], sym: 'm11', word: w('minor 11th', 'מינור 11') },
  m69: { iv: [0, 3, 7, 9, 14], sym: 'm6/9' },
  dom11: { iv: [0, 7, 10, 14, 17], sym: '11', word: w('dominant 11th', 'דומיננט 11'), read: '11' },
  dom13: { iv: [0, 4, 10, 14, 21], sym: '13', word: w('dominant 13th', 'דומיננט 13'), read: '13' },
  sus9: { iv: [0, 5, 7, 10, 14], sym: '9sus4' },
  maj7s11: { iv: [0, 4, 7, 11, 18], sym: 'maj7♯11' },
  b9: { iv: [0, 4, 7, 10, 13], sym: '7♭9' },
  s9: { iv: [0, 4, 7, 10, 15], sym: '7♯9' },
  s11: { iv: [0, 4, 7, 10, 18], sym: '7♯11' },
  'nine-s11': { iv: [0, 4, 7, 10, 14, 18], sym: '9♯11' },
  alt: { iv: [0, 4, 10, 15, 20], sym: '7alt' },
  t13b9: { iv: [0, 4, 10, 13, 21], sym: '13♭9' },
  maj13: { iv: [0, 4, 7, 11, 14, 21], sym: 'maj13' },
  m13: { iv: [0, 3, 7, 10, 14, 21], sym: 'm13' },
  b13: { iv: [0, 4, 7, 10, 20], sym: '7♭13' },
  'nine-b13': { iv: [0, 4, 7, 10, 14, 20], sym: '9♭13' },
  t13s11: { iv: [0, 4, 10, 14, 18, 21], sym: '13♯11' },
  m9b5: { iv: [0, 3, 6, 10, 14], sym: 'm9♭5' },
};

export type Bi = { en: string; he: string };
// a left-to-right isolate, not a first-strong one: "°7" has no letter to set its direction (it showed "7°")
const iso = (s: string) => `${LRI}${s}${PDI}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The one display name of a quality (answer choices, lists, feedback). */
export function qualityName(q: QualityId): Bi {
  const d = QUALITIES[q];
  if (d.triad && d.word) return { en: cap(d.word.en), he: d.word.he };
  if (d.word) {
    const s = d.short ?? d.word;
    return { en: `${d.sym} (${s.en})`, he: `${iso(d.sym)} (${s.he})` };
  }
  return { en: d.sym, he: iso(d.sym) };
}
/** The display name in the choice-name shape, with a topic's own spoken aliases. */
export const qualityNm = (q: QualityId, ...say: string[]): Bi & { say?: string[] } => ({ ...qualityName(q), ...(say.length ? { say } : {}) });
/** The word alone, for a sentence or after a note name ("a minor 7th chord", "רה מינור 7"); the symbol when there is no word. */
export function qualityWord(q: QualityId): Bi {
  const d = QUALITIES[q];
  return d.word ? { ...d.word } : { en: d.sym, he: iso(d.sym) };
}
/** A chord symbol as read after its note name: the symbol in English ("G7"), the short reading in Hebrew ("סול 7").
 *  Answer buttons that name a quality alone keep the full word (qualityName / qualityWord). */
export function qualityRead(q: QualityId): Bi {
  const d = QUALITIES[q];
  return { en: d.sym, he: d.read ?? (d.word ? d.word.he : iso(d.sym)) };
}
/** The word as a heading or list item (capitalised: "Diminished 7th"), when a symbol would not fit the list's other items. */
export function qualityTitle(q: QualityId): Bi {
  const w = qualityWord(q);
  return { en: cap(w.en), he: w.he };
}
