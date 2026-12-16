// The voicing engine's chord (SPEC-VOICING-ENGINE §3): one VChord for every chord vocabulary of the app (chart symbols'
// interval lists, commonTone CtQ, reharm RbQ, theoryPlay RQ, soloPiano SChord, harmonize GChord). Built from the
// chord's intervals, so every vocabulary maps through `vchord(root, ints)`. Pure.

export type Family = 'maj' | 'dom' | 'min' | 'hdim' | 'dim' | 'sus' | 'aug' | 'majAug' | 'minMaj';

export interface VChord {
  /** Root pitch class. */
  root: number;
  family: Family;
  /** The core intervals mod 12 (root, 3rd or sus 4th, 5th, 7th or 6th), ascending. */
  ints: number[];
  /** Tensions written in the symbol (9, ♭9, ♯11 …), as intervals mod 12. */
  written: number[];
  /** The symbol's intervals as given (compound intervals kept): chordScales reads them. */
  iv: number[];
  /** Slash bass pc. */
  bass?: number;
  /** A bare triad symbol (no 7th or 6th). */
  triad?: boolean;
  /** A 6 chord (the 6th stands for the 7th). */
  six?: boolean;
}

export const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;

/** The chord of a root and an interval list (any vocabulary). */
export function vchord(root: number, iv: readonly number[], bass?: number): VChord {
  const m = new Set(iv.map(mod12));
  const raw = new Set(iv);
  const has = (x: number) => m.has(x);
  // the 3rd decides first: a major 3rd makes a ♭3 a ♯9 (7♯9)
  const third = has(4) ? 4 : has(3) ? 3 : has(5) ? 5 : has(2) ? 2 : undefined;
  let family: Family;
  let fifth: number | undefined;
  let seventh: number | undefined;
  if (third === 3) {
    if (has(6) && has(9) && !has(10) && !has(7)) { family = 'dim'; fifth = 6; seventh = 9; }
    else if (has(6) && !has(7)) { family = has(10) ? 'hdim' : 'dim'; fifth = 6; seventh = has(10) ? 10 : undefined; }
    else if (has(11)) { family = 'minMaj'; fifth = 7; seventh = 11; }
    else { family = 'min'; fifth = 7; seventh = has(10) ? 10 : has(9) ? 9 : undefined; }
  } else if (third === 4) {
    // a ♯5 with no ♮5 is the chord's 5th (C+, C7♯5, Cmaj7♯5); a compound ♭13 (20) is a tension
    const sharp5 = raw.has(8) && !has(7);
    if (has(10)) { family = 'dom'; fifth = sharp5 ? 8 : has(6) && !has(7) && raw.has(6) ? 6 : 7; seventh = 10; }
    else if (has(11)) { family = sharp5 ? 'majAug' : 'maj'; fifth = sharp5 ? 8 : 7; seventh = 11; }
    else if (sharp5) { family = 'aug'; fifth = 8; }
    else { family = 'maj'; fifth = 7; seventh = has(9) ? 9 : undefined; }
  } else {
    // sus (4th or 2nd in the 3rd's place), or a bare root/5th
    family = third === 5 || third === 2 ? 'sus' : 'maj';
    fifth = 7;
    seventh = has(10) ? 10 : undefined;
  }
  const core = [0, ...(third !== undefined ? [third] : []), ...(fifth !== undefined && (has(fifth) || fifth === 7) ? [fifth] : []), ...(seventh !== undefined ? [seventh] : [])];
  const ints = [...new Set(core)].sort((a, b) => a - b);
  const written = [...m].filter((x) => !ints.includes(x)).sort((a, b) => a - b);
  const six = (family === 'maj' || family === 'min') && seventh === 9;
  return { root: mod12(root), family, ints, written, iv: [...iv], ...(bass !== undefined && mod12(bass) !== mod12(root) ? { bass: mod12(bass) } : {}), ...(seventh === undefined ? { triad: true } : {}),...(six ? { six: true } : {}) };
}

/** Pitch classes of the chord's core and written tensions. */
export const chordPcs = (c: VChord): number[] => [...c.ints, ...c.written].map((x) => mod12(c.root + x));

/** The chord's guide tones as intervals: 3rd + 7th; the sus 4th for the 3rd; the 6th for the 7th; a triad its 3rd. */
export function guideInts(c: VChord): number[] {
  const t = c.ints.find((x) => x === 3 || x === 4 || x === 5 || (c.family === 'sus' && x === 2));
  const s = c.ints.find((x) => x === 10 || x === 11 || (x === 9 && (c.six || c.family === 'dim')));
  return [t, s].filter((x): x is number => x !== undefined);
}
