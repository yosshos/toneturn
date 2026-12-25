// Tensions in context (SPEC-VOICING-ENGINE §4): the ONE table of what a chord can carry. Every grader, reader and
// melody-fit check of the app asks here (it replaced MELODY_OK / holdsMelody, commonTone.holdsNote, RB_Q.ok / rbHolds,
// soloPiano's inChord and chartDrills' whole-scale allowOf). With an unknown context (no next chord, no key, no style)
// each family's table is the union over its contexts, which equals the old melody table exactly (tests/voicing T1).
// `chordScales` is the one chord-scale list; its first entry with no context is the old `autoScale`, bit for bit (T2).

import type { ModeId } from '../modes';
import { mod12, type VChord } from './chord';

export type Role = 'chord' | 'guide' | 'available' | 'altered' | 'avoid' | 'outside';

export interface VCtx {
  key?: { tonic: number; minor: boolean };
  /** The chord after this span, if any. */
  next?: VChord;
  /** The chord before it, if any (a half-diminished ii makes its V a minor key's). */
  prev?: VChord;
  /** Written melody pcs sounding in the span. */
  melody?: number[];
  role?: 'written' | 'free';
  rhythm?: 'written' | 'free';
  style?: 'jazz' | 'classical';
  input?: 'midi' | 'mic';
}

export type DomFunction = 'functional' | 'tritone' | 'backdoor' | 'static';
/** How a dominant moves to the next chord (§2): V → I a 5th below, ♭II7 → I a half step below, ♭VII7 → I a whole step up. */
export function domFunction(c: VChord, next?: VChord): DomFunction {
  if (!next) return 'static';
  const d = mod12(c.root - next.root);
  if (d === 7) return 'functional';
  if (d === 1) return 'tritone';
  if (d === 10) return 'backdoor';
  return 'static';
}
/** A dominant on its way to a minor chord, by where it goes or by the half-diminished ii before it (owner 2026-12-08): ♭9 and ♭13. */
export const toMinor = (c: VChord, ctx: VCtx): boolean =>
  c.family === 'dom' && ((domFunction(c, ctx.next) === 'functional' && isMinorTarget(ctx.next!)) || (ctx.prev?.family === 'hdim' && mod12(c.root - ctx.prev.root) === 5));
/** The intervals a voicing with tensions is written from: a plain dominant on its way to a minor chord with its ♭9 and ♭13, whatever else
 *  the symbol says as it says it. */
export const colouredIv = (c: VChord, ctx: VCtx): number[] => (c.written.length === 0 && c.ints.includes(7) && toMinor(c, ctx) ? [...c.iv, 13, 20] : [...c.iv]);
/** The other versions of a tension that count as it (♭9 ♮9 ♯9; ♭13 ♮13): those the chord carries in its context and its symbol does not
 *  settle. A chord tone, the 3rd and the 7th have none. */
export function sameTension(c: VChord, p: number, ctx: VCtx): number[] {
  if (c.family !== 'dom') return [];
  const x = mod12(p - c.root);
  const degree = [[1, 2, 3], [8, 9]].find((d) => d.includes(x));
  if (!degree || degree.some((y) => c.written.includes(y) || c.ints.includes(y))) return [];
  const row = rolesByInterval(c, ctx);
  return degree.filter((y) => y !== x && fits(row[y])).map((y) => mod12(c.root + y));
}
const isMinorTarget = (n: VChord): boolean => n.family === 'min' || n.family === 'minMaj' || n.family === 'hdim' || n.family === 'dim';

// Rows: intervals 0–11 above the root. C chord tone, G guide, A available, L altered (colour), X avoid, O outside.
type Row = string;
const ROWS = {
  maj7: 'CO AOGXACOAOG',
  maj6: 'CO AOGXACOGOA',
  majTriad: 'COAOGXOCOOOO',
  domMinor: 'CALLGXLCAL GO',
  domMajor: 'CLALGXLCLAGO',
  domSub: 'CLALGXACLAGO',
  domStatic: 'CLALGXLCLAGO',
  m7: 'CXAGOAOCXAGO',
  m6: 'COAGOAOCXGOA',
  minMaj: 'COAGOAOCXAOG',
  minTriad: 'COAGOOOCOOOO',
  hdim: 'CXAGOACOAOGO',
  dim7: 'COAGOACOACOA',
  dimTriad: 'COOGOOCOOOOO',
  sus: 'COAOXGOCOAGO',
  aug: 'COOOGOOOCOOO',
  augWhole: 'COAOGOAOCOAO',
  majAug: 'COAOGOAOCOOG',
} as const;
const LETTER: Record<string, Role> = { C: 'chord', G: 'guide', A: 'available', L: 'altered', X: 'avoid', O: 'outside' };
const rowOf = (s: Row): Role[] => s.replace(/ /g, '').split('').map((ch) => LETTER[ch]);

/** The role row of a chord in a context, by interval above the root. */
export function rolesByInterval(c: VChord, ctx: VCtx = {}): Role[] {
  let row: Role[];
  const jazz = ctx.style === 'jazz';
  switch (c.family) {
    case 'maj':
      row = rowOf(c.six ? ROWS.maj6 : c.triad && !jazz ? ROWS.majTriad : ROWS.maj7);
      if (c.triad && jazz) row[11] = row[9] = 'available';
      break;
    case 'dom': {
      const f = domFunction(c, ctx.next);
      row = rowOf(toMinor(c, ctx) ? ROWS.domMinor.replace(' ', '') : f === 'functional' ? ROWS.domMajor : f === 'tritone' || f === 'backdoor' ? ROWS.domSub : ROWS.domStatic);
      // an altered written 5th (7♯5, 7♭5): the ♮5 is not the chord's
      if (!c.ints.includes(7)) row[7] = 'altered';
      for (const x of c.ints) if (x !== 7) row[x] = x === 4 || x === 10 ? 'guide' : 'chord';
      break;
    }
    case 'min':
      row = rowOf(c.six ? ROWS.m6 : c.triad && !jazz ? ROWS.minTriad : ROWS.m7);
      if (c.triad && jazz) row[10] = 'available';
      break;
    case 'minMaj':
      row = rowOf(ROWS.minMaj);
      break;
    case 'hdim':
      row = rowOf(ROWS.hdim);
      break;
    case 'dim':
      row = rowOf(c.triad ? (jazz ? ROWS.hdim : ROWS.dimTriad) : ROWS.dim7);
      if (c.triad && jazz) row[10] = 'available';
      break;
    case 'sus':
      row = rowOf(ROWS.sus);
      if (c.triad) row[10] = jazz ? 'available' : 'outside';
      if (c.ints.includes(2) && !c.ints.includes(5)) { row[2] = 'guide'; row[5] = 'available'; }
      break;
    case 'aug':
      row = rowOf(jazz ? ROWS.augWhole : ROWS.aug);
      break;
    case 'majAug':
      row = rowOf(ROWS.majAug);
      break;
  }
  // tensions written in the symbol are the chord's own for this span
  for (const x of c.written) if (row[x] !== 'guide') row[x] = 'chord';
  if (c.bass !== undefined) {
    const b = mod12(c.bass - c.root);
    if (row[b] !== 'guide') row[b] = 'chord';
  }
  return row;
}

/** `tensionsOf(chord, ctx)`: the role of each of the 12 pitch classes (absolute pcs, index = pc). */
export function tensionsOf(c: VChord, ctx: VCtx = {}): Role[] {
  const rel = rolesByInterval(c, ctx);
  return Array.from({ length: 12 }, (_, p) => rel[mod12(p - c.root)]);
}

/** A role that is never wrong on its own (chord tone, guide, available or altered colour). */
export const fits = (r: Role): boolean => r === 'chord' || r === 'guide' || r === 'available' || r === 'altered';

/** Can the chord carry the pitch class in the context (a chord tone or a tension, never an avoid or outside note)? */
export const holds = (c: VChord, p: number, ctx: VCtx = {}): boolean => fits(rolesByInterval(c, ctx)[mod12(p - c.root)]);

/** The pcs a chord can carry in a context (chord tones and tensions). */
export const allowedPcs = (c: VChord, ctx: VCtx = {}): number[] => tensionsOf(c, ctx).flatMap((r, p) => (fits(r) ? [p] : []));

// ───────────────────────────── chord-scales ─────────────────────────────

/** The usual chord-scale for an interval list (the default when no context and no one set a scale). */
function defaultScale(iv: readonly number[]): ModeId {
  const has = (x: number) => iv.includes(x);
  if (has(3) && has(6) && has(9)) return 'diminished';
  if (has(3) && has(6)) return 'locrian';
  if (has(3) && has(11)) return 'melodic-minor';
  if (has(3)) return 'dorian';
  if (has(11) && has(18)) return 'lydian';
  if (has(4) && has(8) && has(10)) return 'whole-tone';
  if (has(5) && has(10) && has(13)) return 'phrygian';
  // ♭9 ♭13 and nothing else altered (the dominant to a minor target, owner 2026-12-08 / 2026-12-21): Phrygian dominant, with its natural 5th
  if (has(4) && has(7) && has(10) && has(13) && has(20) && !has(15) && !has(18)) return 'phrygian-dominant';
  if (has(4) && has(10) && (has(13) || has(15) || has(20))) return 'altered';
  if (has(4) && has(10) && has(18)) return 'lydian-dominant';
  if (has(4) && has(10)) return 'mixolydian';
  if (has(5) && has(10)) return 'mixolydian';
  if (has(4) && has(8)) return 'whole-tone';
  return 'ionian';
}

/**
 * The chord-scales a chord takes in its context, the default first (§4.3). With no next chord and no key, the first is
 * the old `autoScale` exactly; callers that want one scale take `[0]`. Accepts a VChord or a bare interval list.
 */
export function chordScales(c: VChord | readonly number[], ctx: VCtx = {}): ModeId[] {
  const iv = Array.isArray(c) ? (c as readonly number[]) : (c as VChord).iv;
  const first = defaultScale(iv);
  const v = Array.isArray(c) ? null : (c as VChord);
  const known = !!(ctx.next || ctx.key);
  const out: ModeId[] = [];
  if (v && known && v.family === 'dom' && v.written.length === 0) {
    const f = domFunction(v, ctx.next);
    if (f === 'functional' && isMinorTarget(ctx.next!)) out.push('phrygian-dominant', 'altered', 'diminished', 'mixolydian');
    else if (f === 'functional') out.push('mixolydian', 'altered', 'diminished', 'lydian-dominant', 'phrygian-dominant');
    else if (f === 'tritone' || f === 'backdoor') out.push('lydian-dominant', 'mixolydian', 'altered');
    else out.push('mixolydian', 'lydian-dominant', 'diminished', 'blues');
  } else if (v && known && v.family === 'maj' && !v.triad && v.written.length === 0) out.push('ionian', 'lydian');
  else if (v && known && v.family === 'min' && !v.six && !v.triad && v.written.length === 0) {
    out.push('dorian');
    const deg = ctx.key ? mod12(v.root - ctx.key.tonic) : -1;
    if (ctx.key && !ctx.key.minor && deg === 9) out.push('aeolian');
    if (ctx.key && !ctx.key.minor && deg === 4) out.push('phrygian');
  } else out.push(first);
  if (!out.includes(first)) out.push(first);
  return out;
}
