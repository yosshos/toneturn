// The home-key rule (SPEC-STANDARDS-LIBRARY v1.9 section 1): a tune's home is the key of the form's FINAL RESOLUTION, never the key of
// its first chord. Read from the last chord of the base chart: a tonic-type chord (maj, 6, m, m6, m7, mMaj7, a bare triad) is itself the
// resolution; a dominant (a loop turnaround) resolves a fourth up, or a semitone down when it is a tritone substitute.
// One function for the check script (scripts/standards-check.ts) and the tests.

export interface Resolution {
  /** Pitch class of the resolution. */
  pc: number;
  /** The last chord as written. */
  last: string;
  /** How it was read: 'tonic' (the chord itself) or 'dominant' (its target) or 'tritone' (a substitute's target). */
  via: 'tonic' | 'dominant' | 'tritone';
  /** Minor when the last chord is a minor tonic; undefined for a dominant (its quality is not written). */
  minor?: boolean;
}

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = (root: string): number => (PC[root[0]] + (root[1] === '#' ? 1 : root[1] === 'b' ? -1 : 0) + 12) % 12;

export function lastChord(text: string): string {
  const t = text.replace(/\|/g, ' ').split(/\s+/).filter((c) => c && c !== '%' && c !== '/'); // a repeat sign (%) or a beat slash is not a chord: the last chord is the last one sounded
  return t[t.length - 1] ?? '';
}

/** The pitch classes the last chord of the base chart may put the home on (1 or 2: a dominant allows its fourth and its tritone-sub reading). */
export function finalResolutions(text: string): Resolution[] {
  const last = lastChord(text);
  const m = /^([A-G][b#]?)([^/]*)/.exec(last);
  if (!m) return [];
  const r = pcOf(m[1]);
  const q = m[2];
  if (q === '' || /^(maj|M|6|69|add9|sus2)/.test(q)) return [{ pc: r, last, via: 'tonic', minor: false }];
  if (/^m(?!7b5|b5|aj7b5)/.test(q) && !/^m7b5/.test(q)) return [{ pc: r, last, via: 'tonic', minor: true }];
  if (/^(7|9|11|13|alt)/.test(q)) {
    return [
      { pc: (r + 5) % 12, last, via: 'dominant' },
      { pc: (r + 11) % 12, last, via: 'tritone' },
    ];
  }
  return [];
}

/**
 * True when `home` is a final resolution of the chart (a relative mode is NOT accepted here: that needs `centres` and a note on the
 * record). A form that ends on a dominant of its own tonic chord and loops onto that same chord (the last chord and the first chord
 * share a root and the root is the home) resolves into bar 1.
 */
export function homeMatchesFinal(text: string, home: { key: number; minor?: boolean }): boolean {
  if (finalResolutions(text).some((x) => x.pc === home.key && (x.minor === undefined || !!x.minor === !!home.minor))) return true;
  const first = /^([A-G][b#]?)/.exec(text.replace(/\|/g, ' ').trim());
  const last = /^([A-G][b#]?)/.exec(lastChord(text));
  return !!first && !!last && pcOf(first[1]) === pcOf(last[1]) && pcOf(last[1]) === home.key;
}

/**
 * Key counting for key freshness (spec 14.14): a tune played `interval` semitones from its home counts in the key `home + interval`.
 * The first chord of the chart has no part in it. A tune whose home is unsettled (`homeUnsettled`) counts in no key: null.
 */
export function countedKey(home: { key: number; homeUnsettled?: boolean }, interval: number): number | null {
  if (home.homeUnsettled) return null;
  return (((home.key + interval) % 12) + 12) % 12;
}
