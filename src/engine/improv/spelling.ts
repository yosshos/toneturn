// A note's written name in an improvisation (coordinator 2026-12-24: the raised 7th of A minor stood as A♭): by the chord it sounds over
// and the key. The letters come from the app's own spellers: a degree over a root (verdict/keyNotes.ts spellDegree, the one the mode
// lines use) and, for a note with no degree here, the key's (aids.ts spellIn). This file only says which degree a note is. Names only:
// no pitch, no grade. Every name of a take reads it: the staff's heads (Piece.notes `spell`), the keyboard, the landing patches, "Why?".

import type { PitchClass } from '../pitch';
import { spellIn } from '../aids';
import { pcsAbove } from '../chordPcs';
import { MODE_STEPS, type ModeId } from '../modes';
import { modeDeg, spellDegree } from '../verdict/keyNotes';
import type { StageGoal } from './stageMeasure';

const mod12 = (n: number) => ((Math.round(n) % 12) + 12) % 12;
const FIFTHS = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
/** A key signature name ("Bb", "F#", "C") as fifths (−7…7); unknown: C. */
export const fifthsOfSig = (sig: string | undefined): number => {
  const k = (sig ?? 'C').replace(/m$/, '').replace('♭', 'b').replace('♯', '#');
  const i = FIFTHS.indexOf(k);
  return i < 0 ? 0 : i - 7;
};
const sigPc = (fifths: number): number => mod12(fifths * 7);
export const keyPcOf = (fifths: number): PitchClass => {
  const k = FIFTHS[Math.max(0, Math.min(14, fifths + 7))];
  return { letter: k[0] as PitchClass['letter'], acc: (k[1] === 'b' ? -1 : k[1] === '#' ? 1 : 0) as PitchClass['acc'] };
};
/** A spelled note without its octave ("G♯"). */
export const nameOf = (s: { letter: string; acc: number }): string => `${s.letter}${s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : ''}`;

/** A take's key for its names: the signature, and its home where that is minor (the signature's relative minor). */
export interface TakeKey {
  fifths: number;
  minor: boolean;
}
export const takeKeyOf = (d: { keySig?: string; spec: { key: number } }): TakeKey => {
  const fifths = fifthsOfSig(d.keySig);
  return { fifths, minor: mod12(d.spec.key - sigPc(fifths)) === 9 };
};
/** The tonic's name: the signature's own major tonic, or its relative minor's. */
const tonicOf = (k: TakeKey): { pc: number; name: string } => {
  const major = keyPcOf(k.fifths);
  const pc = mod12(sigPc(k.fifths) + (k.minor ? 9 : 0));
  return { pc, name: k.minor ? spellDegree(nameOf(major), 9, '6') : nameOf(major) };
};
/** The note a half step under a tonic by name, the root of its diminished 7th: F♯ under G, D♯ under E, never G♭ or E♭ (with a double
 *  sign, as F𝄪 under G♯: the plain name `flat`). */
export const leadingName = (tonic: string, flat: string): string => {
  const n = spellDegree(tonic, 11, '7');
  return /[𝄪𝄫]/u.test(n) ? flat : n;
};
/** The raised 6th and 7th of a minor key, for the notes that carry no name of their own (a grace): Piece.sharps. */
export const minorSharps = (k: TakeKey): number[] => {
  if (!k.minor) return [];
  const t = tonicOf(k);
  return pcsAbove(t.pc, [9, 11].filter((x) => spellDegree(t.name, x, x === 9 ? '6' : '7').endsWith('♯')));
};

type Over = Pick<StageGoal['scales'][number], 'root' | 'cts' | 'sym' | 'mode'> & { pcs?: readonly number[] };
/** A chord's own notes as degrees over its root: the 3rd is the 3rd's letter, the 7th the 7th's. Null: not a chord note. */
function chordDeg(x: number, s: Over): string | null {
  const ints = s.cts.map((pc) => mod12(pc - s.root));
  if (!ints.includes(x)) return null;
  const dom = ints.includes(4);
  if (x === 0) return '1';
  if (x === 1) return '♭2';
  if (x === 2) return '2';
  if (x === 3) return dom ? '♯2' : '♭3';
  if (x === 4) return '3';
  if (x === 5) return '4';
  if (x === 6) return dom && ints.includes(7) ? '♯4' : '♭5';
  if (x === 7) return '5';
  // (7♯5 raises the 5th; an altered chord's ♭13 is a flat 6th)
  if (x === 8) return /♯5|#5|\+/.test(s.sym) ? '♯5' : '♭6';
  if (x === 9) return ints.includes(6) && !dom ? '♭♭7' : '6';
  return x === 10 ? '♭7' : '7';
}
/** A note's name without its octave ("G♯"). `s`: the chord it sounds over (its scale and its symbol as the sheet writes it). */
export function noteOver(midi: number, s: Over | null | undefined, key: TakeKey): string {
  const pc = mod12(midi);
  const plain = nameOf(spellIn(midi, keyPcOf(key.fifths)));
  const single = (n: string) => (/[𝄪𝄫]/u.test(n) ? null : n);
  const t = tonicOf(key);
  const inKey = mod12(pc - t.pc);
  if (s) {
    const root = /^[A-G][♭♯]?/u.exec(s.sym)?.[0];
    const x = mod12(pc - s.root);
    if (root) {
      const own = chordDeg(x, s);
      // (a chord's note keeps its letter, a double flat too: C♭7's 7th; a diminished 7th that would need one takes the key's name)
      if (own) return (own === '♭♭7' || (own === '♭5' && s.cts.some((p) => mod12(p - s.root) === 9)) ? single(spellDegree(root, x, own)) : spellDegree(root, x, own)) ?? plain;
      const steps: readonly number[] | undefined = MODE_STEPS[s.mode as ModeId];
      // (a take that names no mode, a Harris stage: the notes between the chord's, by their plain degrees)
      if (steps ? steps.some((y) => mod12(y) === x) : s.pcs?.includes(pc)) {
        const n = single(spellDegree(root, x, x === 3 ? '♯2' : modeDeg(s.mode as ModeId, x)));
        // (one that would need a double sign goes on to the key: G♯ minor's raised 7th is F𝄪 over its tonic as over V7)
        if (n) return n;
      }
    }
    // (a blues: the key's ♭3, ♭5 and ♭7, over any of its chords)
    const blue = ({ 3: '♭3', 6: '♭5', 10: '♭7' } as Record<number, string>)[inKey];
    if (blue && s.pcs?.includes(pc)) return single(spellDegree(t.name, inKey, blue)) ?? plain;
  }
  // the raised 6th and 7th of a minor key keep their letter (F𝄪 in G♯ minor too)
  if (key.minor && (inKey === 9 || inKey === 11)) return spellDegree(t.name, inKey, inKey === 9 ? '6' : '7');
  return plain;
}
/** A chord's root by name: the key's own letter; a diminished chord on a raised degree by that degree (F♯° in C, G♯° in A minor); any
 *  other borrowed one flat (E♭7 in D, A♭7 in C). Never with a double sign,
 *  nor a borrowed F♭ or C♭ (E7, B7, as the sheets write them; the C♭ of G♭ is the key's own). */
export function chordRootOver(root: number, dim: boolean, key: TakeKey): string {
  const major = keyPcOf(key.fifths);
  const x = mod12(root - sigPc(key.fifths));
  const deg = (dim ? { 1: '1', 3: key.minor ? '2' : '♭3', 6: '4', 8: '5', 10: '♭7' } : { 1: '♭2', 3: '♭3', 6: '♭5', 8: '♭6', 10: '♭7' })[x as 1 | 3 | 6 | 8 | 10];
  const n = deg ? spellDegree(nameOf(major), x, deg) : '';
  return n && !/[𝄪𝄫]|^[FC]♭/u.test(n) ? n : nameOf(spellIn(60 + mod12(root), major));
}
/** A written note's place on the staff, counted in steps (C♭5 stands on the C line, not on B's; B♯ on the B's). */
export function staffStep(midi: number, name: string): number {
  const acc = [...name.slice(1)].reduce((a, c) => a + (({ '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 } as Record<string, number>)[c] ?? 0), 0);
  return (Math.floor((midi - acc) / 12) - 1) * 7 + 'CDEFGAB'.indexOf(name[0]);
}
