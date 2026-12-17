// A chord's name with the extensions of the voicing that sounds it (owner 2026-12-18, the chart's Extensions switch):
// G7 voiced rootless A (F A B E: 7 9 3 13) reads G13, Dm7 (F A C E) Dm9, Cmaj7 (E G B D) Cmaj9. The tensions are read
// by the one table (tensionsOf: only notes that fit the chord in its context are named, a wrong note never is) and the
// name comes from the one quality-name table (qualities.ts): the quality with the chord's own core whose tensions the
// voicing holds, the most of them. A natural 13 (or a minor 11) implies the 9 unless an altered 9 sounds. Pure.

import { mod12, vchord, type VChord } from './chord';
import { fits, rolesByInterval, type VCtx } from './tensions';
import { QUALITIES, type QualityId } from './qualities';

const sameCore = (a: VChord, b: VChord): boolean => a.family === b.family && a.ints.length === b.ints.length && a.ints.every((x, i) => x === b.ints[i]) && !!a.six === !!b.six;

/** Each quality's chord (root 0), built once. */
let QCHORDS: [QualityId, VChord][] | null = null;
const qchords = (): [QualityId, VChord][] => (QCHORDS ??= (Object.keys(QUALITIES) as QualityId[]).map((q) => [q, vchord(0, QUALITIES[q].iv)]));

/** The tensions (intervals above the root, mod 12, outside the chord's core) a voicing sounds that fit the chord. */
export function voicedTensions(c: VChord, pitches: readonly number[], ctx: VCtx = {}): number[] {
  const row = rolesByInterval(c, { style: 'jazz', ...ctx });
  const out = new Set<number>();
  for (const p of pitches) {
    const x = mod12(p - c.root);
    if (c.ints.includes(x)) continue;
    if (fits(row[x])) out.add(x);
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * The quality that names the chord with the voicing's extensions, or null when the voicing adds none the table names
 * (the chord keeps its written name). Written tensions of the symbol count as sounding.
 */
export function extQuality(c: VChord, pitches: readonly number[], ctx: VCtx = {}): QualityId | null {
  if (!pitches.length) return null;
  const played = new Set([...voicedTensions(c, pitches, ctx), ...c.written]);
  if (!played.size) return null;
  const have = new Set(played);
  const altered9 = c.family === 'dom' && (played.has(1) || played.has(3));
  if (!altered9 && (played.has(9) || (played.has(5) && (c.family === 'min' || c.family === 'hdim')))) have.add(2);
  let best: QualityId | null = null;
  let score = [-1, -1];
  for (const [q, v] of qchords()) {
    if (!v.written.length || !sameCore(v, c)) continue;
    if (!v.written.every((x) => have.has(x))) continue;
    const s = [v.written.length, v.written.filter((x) => played.has(x)).length];
    if (s[0] > score[0] || (s[0] === score[0] && s[1] > score[1])) {
      best = q;
      score = s;
    }
  }
  return best;
}

/** The symbol's root text, quality and slash bass ("B♭m7/F" → ["B♭", "m7", "/F"]); null when it is not a symbol. */
const SYM_RE = /^([A-G][#♯b♭]?)([^/]*)(\/[A-G][#♯b♭]?)?$/;

/**
 * A written chord symbol renamed with the voicing's extensions ("G7" + F A B E → "G13"); the symbol as written when
 * the voicing adds none. `c` is the symbol's chord (the caller parsed it); the root's spelling and the slash stay.
 */
export function extendedSymbol(sym: string, c: VChord, pitches: readonly number[], ctx: VCtx = {}): string {
  const m = SYM_RE.exec(sym.trim());
  const q = extQuality(c, pitches, ctx);
  if (!m || !q) return sym;
  return `${m[1]}${QUALITIES[q].sym}${m[3] ?? ''}`;
}
