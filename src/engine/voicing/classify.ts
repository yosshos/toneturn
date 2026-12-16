// classifyVoicing (SPEC-VOICING-ENGINE §5, + the five types of SPEC-LH-FOUNDATIONS §6.2): the type of a played voicing
// and its implied root. Folds the shape tests of voiceLead.ts (isClose / isDrop2 / isDrop3) and reharmRules' upper-
// structure reader (ustRead). With a chord (every graded role) the root is the chord's; without one (naming only) the
// reader ranks implied roots. The mic gives no voices: callers never classify mic takes ("not measured"). Pure.

import { guideInts, mod12, vchord, type VChord } from './chord';
import { holds } from './tensions';
import { readChord } from './read';

export type VType =
  | 'shell-13' | 'shell-17' | 'shell-137' | 'shell-173' | 'guide'
  | 'rootless-A' | 'rootless-B' | 'two-hand-A' | 'two-hand-B'
  | 'close' | 'drop2' | 'drop3' | 'quartal' | 'so-what' | 'sus'
  | 'ust' | 'spread' | 'tritone-sub' | 'cluster'
  // SPEC-LH-FOUNDATIONS §6.2
  | 'six-nine' | 'tenth' | 'locked' | 'filled-octave' | 'shared'
  | 'bass' | 'other';

export interface VRead {
  type: VType;
  root: number;
  /** close / drop 2 / drop 3: which chord tone is in the bass (0 root position, 1 first inversion …). */
  inversion?: number;
  ust?: { triadRoot: number; name: string };
  confidence: number;
  /** Other readings of the same notes (Em7♭5 / C9 rootless): the caller's chord decides. */
  alternatives?: { type: VType; root: number }[];
}

const sortN = (v: readonly number[]): number[] => [...v].sort((a, b) => a - b);

// ───────────────────────────── shape tests (from voiceLead.ts) ─────────────────────────────

/** Close position: distinct pitch classes within an octave. */
export const isClose = (v: readonly number[]): boolean => new Set(v.map(mod12)).size === v.length && v[v.length - 1] - v[0] <= 11;
/** Drop 2: the lowest note an octave up gives close position with it second from the top. */
export function isDrop2(v0: readonly number[]): boolean {
  if (v0.length !== 4) return false;
  const v = sortN(v0);
  const w = sortN([v[1], v[2], v[3], v[0] + 12]);
  return isClose(w) && w[2] === v[0] + 12;
}
/** Drop 3: the lowest note an octave up gives close position with it third from the top. */
export function isDrop3(v0: readonly number[]): boolean {
  if (v0.length !== 4) return false;
  const v = sortN(v0);
  const w = sortN([v[1], v[2], v[3], v[0] + 12]);
  return isClose(w) && w[1] === v[0] + 12;
}

// ───────────────────────────── upper structures (from reharmRules.ustRead) ─────────────────────────────

/** Names of the upper-structure triads by their root's degree above the dominant's root. */
export const UST_NAME: Record<number, string> = { 2: 'II', 3: '♭III', 6: '♭V', 8: '♭VI', 9: 'VI' };

/**
 * Upper structure: the 3–7 tritone (the two lowest notes) and a major / minor triad above, not the chord's own I triad,
 * every tone a tone or tension of the dominant. Returns the dominant's root (and the triad), or null. With `root` given,
 * only that dominant is tried.
 */
export function readUst(ps0: readonly number[], root?: number): { root: number; triadRoot: number; minor: boolean } | null {
  const ps = sortN([...new Set(ps0)]);
  if (ps.length < 5) return null;
  const [a, b] = ps;
  if (b - a !== 6) return null;
  const rh = [...new Set(ps.slice(2).map(mod12))];
  for (const r of root !== undefined ? [mod12(root)] : [mod12(a - 4), mod12(b - 4)]) {
    if (![mod12(a - r), mod12(b - r)].every((x) => x === 4 || x === 10)) continue;
    const dom = vchord(r, [0, 4, 7, 10]);
    if (!rh.every((p) => holds(dom, p))) continue;
    const tri = readChord(ps.slice(2), { among: ['M', 'm'] as const, ints: { M: [0, 4, 7], m: [0, 3, 7] } });
    if (!tri || rh.length !== 3) continue;
    if (tri.q === 'M' && tri.root === r) continue;
    return { root: r, triadRoot: tri.root, minor: tri.q === 'm' };
  }
  return null;
}

// ───────────────────────────── the classifier ─────────────────────────────

/** The 9th slot of a rootless voicing (♭9 / ♯9 on a dominant) and its colour slot (5th or 13th; ♭13 / ♭5 on a dominant). */
const ninthSlot = (c: VChord, x: number) => x === 2 || (c.family === 'dom' && (x === 1 || x === 3));
const colourSlot = (c: VChord, x: number) => x === 7 || x === 9 || (c.family === 'dom' && (x === 8 || x === 6)) || (c.family === 'hdim' && x === 6);

export interface ClassifyOpts {
  /** The item is a shared-hands voicing (Siskind's palette): the type is 'shared' when its rules hold. */
  shared?: boolean;
  /** The next chord (a functional dominant may be voiced as its tritone sub). */
  next?: VChord;
}

/** The type of a voicing against a chord (every graded role), or the best implied reading without one. */
export function classifyVoicing(pitches: readonly number[], chord?: VChord, opts: ClassifyOpts = {}): VRead {
  const ps = sortN([...new Set(pitches)]);
  if (!chord) return readImplied(ps);
  return { ...typeAgainst(ps, chord, opts), root: chord.root };
}

function typeAgainst(ps: number[], c: VChord, opts: ClassifyOpts): Omit<VRead, 'root'> {
  const n = ps.length;
  const rel = ps.map((p) => mod12(p - c.root));
  const S = new Set(rel);
  const [g3, g7] = guideInts(c);
  const t = g3 ?? 4;
  const s = g7 ?? 10;
  const allFit = rel.every((x) => holds(c, mod12(c.root + x), { style: 'jazz' }) || x === 0);
  const res = (type: VType, extra: Partial<VRead> = {}): Omit<VRead, 'root'> => ({ type, confidence: 1, ...extra });
  if (!n) return res('other', { confidence: 0 });
  if (n === 1) return res(rel[0] === 0 || (c.bass !== undefined && mod12(ps[0]) === c.bass) ? 'bass' : 'other');

  // two or three notes: tenths, shells, guide tones
  if (rel[0] === 0) {
    if (n === 2 && (rel[1] === 3 || rel[1] === 4) && ps[1] - ps[0] >= 15 && ps[1] - ps[0] <= 16) return res('tenth');
    if (n === 3 && (rel[1] === 10 || rel[1] === 11 || rel[1] === 9) && (rel[2] === 3 || rel[2] === 4) && ps[2] - ps[0] >= 15 && ps[2] - ps[0] <= 16) return res('tenth');
    if (n === 2 && rel[1] === t) return res('shell-13');
    if (n === 2 && rel[1] === s) return res('shell-17');
    if (n === 3 && rel[1] === t && rel[2] === s) return res('shell-137');
    if (n === 3 && rel[1] === s && rel[2] === t) return res('shell-173');
  }
  if (n === 2 && S.has(t) && S.has(s) && g3 !== undefined && g7 !== undefined) return res('guide');

  // five notes: locked hands, two-hand A / B, So What, upper structures
  if (n === 5) {
    if (ps[4] - ps[0] === 12 && isClose(ps.slice(1)) && allFit) return res('locked');
    if (rel[0] === t && rel[1] === s && new Set(rel.slice(2)).size === 3 && rel.slice(2).every((x) => x === 0 || x === 7 || ninthSlot(c, x)) && rel.slice(2).some((x) => ninthSlot(c, x)) && S.has(0)) return res('two-hand-A');
    if (rel[0] === s && rel[1] === t && new Set(rel.slice(2)).size === 3 && rel.slice(2).every((x) => ninthSlot(c, x) || colourSlot(c, x)) && rel.slice(2).some((x) => x === 9 || (c.family === 'dom' && x === 8))) return res('two-hand-B');
    const gaps = ps.slice(1).map((x, i) => x - ps[i]);
    if (gaps.join(',') === '5,5,5,4') return res('so-what');
  }
  if (n >= 5 && c.family === 'dom') {
    const u = readUst(ps, c.root);
    if (u) {
      const deg = mod12(u.triadRoot - c.root);
      return res('ust', { ust: { triadRoot: u.triadRoot, name: `${UST_NAME[deg] ?? '?'}${u.minor ? 'm' : ''}` } });
    }
  }

  // four notes: rootless A / B, 6/9
  if (n === 4 && ps[3] - ps[0] <= 11) {
    if (rel[0] === t && rel[2] === s && colourSlot(c, rel[1]) && ninthSlot(c, rel[3])) return res('rootless-A');
    if (rel[0] === s && rel[2] === t && ninthSlot(c, rel[1]) && colourSlot(c, rel[3])) return res('rootless-B');
  }
  if (n === 4 && (c.family === 'maj' || c.family === 'min')) {
    const o = rel.join(',');
    if (o === `0,${t},9,2` || o === `${t},9,2,7`) return res('six-nine');
  }

  // an octave with one or two chord tones inside
  if ((n === 3 || n === 4) && ps[n - 1] - ps[0] === 12 && rel.slice(1, -1).every((x) => c.ints.includes(x) && x !== rel[0])) return res('filled-octave');

  // fourths
  if (n >= 3) {
    const gaps = ps.slice(1).map((x, i) => x - ps[i]);
    if (gaps.every((g) => g === 5 || g === 6) && gaps.filter((g) => g === 6).length <= 1 && allFit) return res('quartal');
  }

  // sus: the 4th, no 3rd, the ♭7 (9sus4 as the ♭VII triad over the root reads here too)
  if (S.has(5) && !S.has(4) && !S.has(3) && S.has(10) && (c.family === 'sus' || c.family === 'dom')) return res('sus');

  // three or four chord tones: close, drop 2, drop 3 (with the inversion)
  const chordOnly = rel.every((x) => c.ints.includes(x) || c.written.includes(x));
  if ((n === 3 || n === 4) && chordOnly && new Set(rel).size === n) {
    const inversion = Math.max(0, c.ints.indexOf(rel[0]));
    if (isClose(ps)) return res('close', { inversion });
    if (isDrop2(ps)) return res('drop2', { inversion });
    if (isDrop3(ps)) return res('drop3', { inversion });
  }

  // shared hands (Siskind): bass root (+5th), the 3rd and 7th inside, no doubling, no minor 9ths
  if (opts.shared && n >= 4 && rel[0] === 0 && S.has(t) && S.has(s) && new Set(rel).size === n) {
    let m9 = false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (ps[j] - ps[i] >= 13 && (ps[j] - ps[i]) % 12 === 1) m9 = true;
    if (!m9) return res('shared');
  }

  // spread: a bass root (or root–7th) and three or more notes above, over an octave
  if (n >= 4 && rel[0] === 0 && ps[n - 1] - ps[0] > 12 && allFit) return res('spread');

  // a functional dominant voiced as its tritone sub (D♭7 over G7)
  if (c.family === 'dom' && n >= 2) {
    const sub = vchord(c.root + 6, [0, 4, 7, 10]);
    const r = typeAgainst(ps, sub, {});
    if (/^(shell|rootless|guide|two-hand)/.test(r.type) && (S.has(6) || S.has(1))) return res('tritone-sub');
  }

  // three or more notes within whole steps
  if (n >= 3 && ps.slice(1).every((x, i) => x - ps[i] <= 2)) return res('cluster');
  return res('other', { confidence: 0.5 });
}

/** Without a chord: the tolerant reader first, then rootless readings of the 7th chords; ambiguous readings listed. */
function readImplied(ps: number[]): VRead {
  if (!ps.length) return { type: 'other', root: 0, confidence: 0 };
  const found: { type: VType; root: number }[] = [];
  const tol = readChord(ps, { tolerant: true });
  if (tol) {
    const c = vchord(tol.root, ({ maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], m7b5: [0, 3, 6, 10], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9], dim7: [0, 3, 6, 9], '7sus4': [0, 5, 7, 10], 'maj7#5': [0, 4, 8, 11], M: [0, 4, 7], m: [0, 3, 7], aug: [0, 4, 8] } as Record<string, number[]>)[tol.q]);
    found.push({ type: typeAgainst(ps, c, {}).type, root: tol.root });
  }
  const u = readUst(ps);
  if (u) found.push({ type: 'ust', root: u.root });
  for (let r = 0; r < 12; r++)
    for (const iv of [[0, 4, 7, 10], [0, 4, 7, 11], [0, 3, 7, 10]]) {
      if (found.some((f) => f.root === r)) continue;
      const t = typeAgainst(ps, vchord(r, iv), {}).type;
      if (t === 'rootless-A' || t === 'rootless-B') found.push({ type: t, root: r });
    }
  if (!found.length) return { type: ps.length === 1 ? 'bass' : 'other', root: mod12(ps[0]), confidence: 0.2 };
  const [best, ...rest] = found;
  return { ...best, confidence: tol ? 0.8 : 0.5, ...(rest.length ? { alternatives: rest } : {}) };
}
