// Substitution material, read from the content (owner 2026-12-02, FIXES item 8 made app-wide: "nothing is offered before
// its measured prerequisites" — no tritone-substitution / chromatic-substitute material before the plain ii–V–I is
// closed). Pure: chord symbols (a chart, a lick's chord list) or a drill's notes in, findings out. No names, no titles:
// only the chords an item plays over. The catalogue scan that turns findings into gate data is subScan.ts; the data the
// graph reads is subSpecData.ts (generated from the scan, checked against it by tests/offerSubSpecs.test.ts), turned
// into edges by subSpecs.ts.
//
// The rules (standard jazz-harmony definitions; cadences.ts group 'sub' is the app's own catalogue of them):
//  R1 'tritone-resolution' — a dominant 7th resolving down a half step (♭II7–I, ♭VI7–V, ♭III7–ii: the tritone
//     substitute's resolution; a chain of dominants a half step apart is each one the substitute of the next one's V).
//     Not to a diminished 7th (C7–B°7 is the 6th-diminished scale's own motion, Barry Harris, not a substitute).
//  R2 'tritone-pair'       — a dominant 7th next to the dominant a tritone away (A♭7–D7: the two share their 3rd and 7th).
//  R3 'backdoor'           — ♭VII7 resolving up a whole step to the major tonic (iv7–♭VII7–I).
//  R4 'maj7-sub'           — ♭IImaj7 resolving down a half step to the major tonic (the substitute in maj7 form, Dameron).
//  R5 'borrowed-flat-six'  — ♭VImaj7 in a major key (borrowed from the parallel minor: bossa I–♭VImaj7, V–♭VImaj7),
//     unless its own V7 leads to it or it opens the passage (then it is a key area: Coltrane changes, a modulating tune).
//  R6 'chromatic-dominant' — a dominant 7th on a root outside the key's own dominants: major ♭II, ♭III, ♭V, ♭VI, ♭VII;
//     minor ♭II, ♭V, ♭VI (♭III7 and ♭VII7 are the minor key's own secondary dominants, V7/♭VI and V7/♭III) — unless it
//     resolves down a 5th (then it is its target's own dominant: ii–V–Is through the keys, a modulating tune).
//  R7 'tritone-over-bass'  — over a dominant's root in the bass, the upper voices are the dominant a tritone away (D♭7
//     over G) or, resolving to a major chord, its minor 6th (A♭m6 over G → C: "the tritone's minor", the important
//     minor of D♭7; a m6 is the rootless 9th chord a 5th below its root — docs/BARRY-HARRIS-THEORY.md).
//  R8 'backdoor-over-bass' — over a dominant's root in the bass resolving down a 5th to a major chord, the upper voices
//     are ♭VII7 of the target (B♭7 over G → C, "the backdoor sound") or its minor 6th (Fm6 over G, the important minor
//     of B♭7).
// Triads never count for R4–R5 (pop ♭VI–♭VII–I, the Andalusian F–E stay plain); diminished chords never count (passing).

export type SubRule = 'tritone-resolution' | 'tritone-pair' | 'backdoor' | 'maj7-sub' | 'borrowed-flat-six' | 'chromatic-dominant' | 'tritone-over-bass' | 'backdoor-over-bass';
export type ChordQ = 'dom' | 'maj' | 'maj7' | 'min' | 'hdim' | 'dim' | 'aug' | 'sus' | 'other';
export interface ChordTok {
  pc: number;
  q: ChordQ;
}
export interface SubFinding {
  rule: SubRule;
  /** The chord (index into the sequence) that carries the substitution. */
  at: number;
}
export interface SubVerdict {
  findings: SubFinding[];
  /** The tonic the rules R3–R6 read (null: none known, those rules were not asked). */
  tonic: ChordTok | null;
  /** The cadence row whose plain ii–V–I the item waits for. */
  row: 'major' | 'minor';
}

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The quality class of a chord symbol's suffix (after the root, before any slash bass). */
export function qualityOf(s: string): ChordQ {
  const q = s.replace(/[()]/g, '').trim();
  if (q === '' || /^(6|69|6\/9|add9|add2|2)$/.test(q)) return 'maj';
  if (/^(maj|M(?!i)|Δ|△)/.test(q)) return /^(maj|M|Δ|△)(7|9|11|13)/.test(q) ? 'maj7' : 'maj';
  if (/^(m7?[b♭]5|m11[b♭]5|ø|-7[b♭]5)/.test(q)) return 'hdim';
  if (/^(m|-|min)/.test(q)) return 'min';
  if (/^(dim|°|o)/.test(q)) return 'dim';
  // a sus dominant is a modal colour (Maiden Voyage), not a resolving dominant
  if (/^(7|9|11|13)sus/.test(q)) return 'sus';
  if (/^(7|9|11|13|alt)/.test(q)) return 'dom';
  if (/^(\+7|aug7|7\+)/.test(q)) return 'dom';
  if (/^(\+|aug)/.test(q)) return 'aug';
  if (/^sus/.test(q)) return 'sus';
  return 'other';
}

/** One chord symbol ("D♭7♯11", "Dm7b5", "A♭/G", "F#m7"); null for bar marks, repeats and anything not a chord. */
export function parseChord(sym: string): ChordTok | null {
  const m = /^([A-G])([b♭#♯]?)([^/]*)(?:\/.*)?$/.exec(sym.trim());
  if (!m) return null;
  const acc = m[2] === 'b' || m[2] === '♭' ? -1 : m[2] ? 1 : 0;
  return { pc: (LETTER[m[1]] + acc + 12) % 12, q: qualityOf(m[3]) };
}

/** A chart (one string per bar, chords split by spaces) as a chord sequence; repeats ('%') and repeated chords merge. */
export function chordsOfChart(chart: readonly string[]): ChordTok[] {
  const out: ChordTok[] = [];
  for (const bar of chart)
    for (const tok of bar.split(/\s+/)) {
      const c = parseChord(tok);
      if (c && !(out.length && out[out.length - 1].pc === c.pc && out[out.length - 1].q === c.q)) out.push(c);
    }
  return out;
}

/** A lick's chord list ([root semitones above the tonic, quality, beats]) as a chord sequence, tonic C. */
export function chordsOfLick(chords: readonly (readonly [number, string, number])[]): ChordTok[] {
  return chordsOfChart([chords.map(([r, q]) => `${['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'][((r % 12) + 12) % 12]}${q}`).join(' ')]);
}

/**
 * A drill's notes as a chord sequence, where the chords are voiced with their root in the bass (two-hand voicings, LH
 * root–7th, grips): notes sounding together (one onset) with ≥ 3 pitch classes; the bass is the root when the chord's
 * 3rd and 7th (or 3rd and 5th) sit on it; else a complete dominant 7th names its own root. Any other chord with no root
 * in the bass (rootless voicings: the tritone substitute and its V share every shell note) is not guessed: it is
 * `null` and breaks the sequence (no rule spans it).
 */
export function chordsOfNotes(notes: readonly { pitch: number; beat: number }[]): (ChordTok | null)[] {
  const out: (ChordTok | null)[] = [];
  for (const g of onsetGroups(notes)) {
    const r = g.bass;
    const has = (i: number) => g.pcs.has((r + i) % 12);
    let q: ChordQ | null = null;
    if (has(4) && has(10)) q = 'dom';
    else if (has(4) && has(11)) q = 'maj7';
    else if (has(3) && has(6) && has(9) && !has(10)) q = 'dim';
    else if (has(3) && has(6)) q = 'hdim';
    else if (has(3) && (has(7) || has(10) || has(9))) q = 'min';
    else if (has(4) && (has(7) || has(9))) q = 'maj';
    else if (has(5) && has(10)) q = 'sus';
    // no root in the bass (a drop-2 grip, an inversion): a complete dominant 7th (root, 3rd, 5th, 7th) names its root
    let root = r;
    if (!q) {
      const full = [...g.pcs].filter((x) => [0, 4, 7, 10].every((i) => g.pcs.has((x + i) % 12)));
      if (full.length === 1) {
        root = full[0];
        q = 'dom';
      }
    }
    const c = q ? { pc: root, q } : null;
    const last = out[out.length - 1];
    if (c && last && last.pc === c.pc && last.q === c.q) continue;
    if (!c && out.length && last === null) continue;
    out.push(c);
  }
  return out;
}

/** Notes sounding together (one onset, ≥ 3 pitch classes), in time order: the bass and the pitch classes above it. */
function onsetGroups(notes: readonly { pitch: number; beat: number }[]): { bass: number; upper: Set<number>; pcs: Set<number> }[] {
  const by = new Map<number, number[]>();
  for (const n of notes) {
    const b = Math.round(n.beat * 1000) / 1000;
    (by.get(b) ?? by.set(b, []).get(b)!).push(n.pitch);
  }
  const out: { bass: number; upper: Set<number>; pcs: Set<number> }[] = [];
  for (const b of [...by.keys()].sort((x, y) => x - y)) {
    const ps = by.get(b)!;
    const pc = (p: number) => ((p % 12) + 12) % 12;
    const pcs = new Set(ps.map(pc));
    if (pcs.size < 3) continue;
    const low = Math.min(...ps);
    out.push({ bass: pc(low), upper: new Set(ps.filter((p) => p !== low && pc(p) !== pc(low)).map(pc)), pcs });
  }
  return out;
}
const hasAll = (set: Set<number>, root: number, ints: number[]) => ints.every((i) => set.has((root + i) % 12));
/** The upper voices hold the whole dominant 7th on `r` (root, 3rd, 7th and its 5th or 9th: a 7♭5 chord, the same for a
 *  dominant and its tritone substitute, does not count). */
const upperIsDom7 = (up: Set<number>, r: number) => hasAll(up, r, [0, 4, 10]) && (up.has((r + 7) % 12) || up.has((r + 2) % 12));
/** The upper voices are the minor 6th that is the rootless 9th chord of the dominant on `r` (on r + 7). */
const upperIsDomM6 = (up: Set<number>, r: number) => hasAll(up, (r + 7) % 12, [0, 3, 7, 9]);

/**
 * R7 / R8 from a drill's notes: the upper structures over a dominant bass (Barry Harris's expressions of the V). The
 * minor-6th forms count only when the V resolves to a major chord (over a V of a minor key, A♭m6 over G and Fm6 over G
 * are the key's own harmonic-minor notes, not a substitute).
 */
export function overBassFindings(notes: readonly { pitch: number; beat: number }[]): SubRule[] {
  const gs = onsetGroups(notes);
  const out = new Set<SubRule>();
  gs.forEach((g, i) => {
    const nx = gs.slice(i + 1).find((h) => h.bass !== g.bass);
    const toMajor = !!nx && nx.bass === (g.bass + 5) % 12 && nx.pcs.has((nx.bass + 4) % 12) && !nx.pcs.has((nx.bass + 3) % 12);
    const tt = (g.bass + 6) % 12;
    const bd = (g.bass + 3) % 12;
    if (upperIsDom7(g.upper, tt) || (toMajor && upperIsDomM6(g.upper, tt))) out.add('tritone-over-bass');
    if (toMajor && (upperIsDom7(g.upper, bd) || upperIsDomM6(g.upper, bd))) out.add('backdoor-over-bass');
  });
  return [...out];
}

const isTonicQ = (q: ChordQ) => q === 'maj' || q === 'maj7' || q === 'min';
/** A dominant resolving down a 5th is its target's own (secondary) dominant: a key area, not a substitute (R6). */
const fifthDown = (c: ChordTok, nx: ChordTok | null) => !!nx && nx.pc === (c.pc + 5) % 12;
const minorQ = (q: ChordQ) => q === 'min';

/**
 * The findings of a chord sequence. `tonic`: the item's own key when known (a drill's `tonic`); otherwise the last
 * chord when it is a major or minor chord, else the first major (then minor) chord; `null`: no tonic. `loop`: the sequence repeats (the last chord
 * moves to the first: only R1 / R2 read it).
 */
export function subFindings(seq: readonly (ChordTok | null)[], o: { tonic?: { pc: number; minor: boolean } | null; loop?: boolean } = {}): SubVerdict {
  const cs = seq.filter((c): c is ChordTok => !!c);
  let tonic: ChordTok | null = o.tonic ? { pc: o.tonic.pc, q: o.tonic.minor ? 'min' : 'maj' } : null;
  // `tonic: null`: none known and none guessed (R3–R6 are not asked)
  if (!tonic && o.tonic !== null && cs.length) {
    const last = cs[cs.length - 1];
    tonic = isTonicQ(last.q) ? last : (cs.find((c) => c.q === 'maj' || c.q === 'maj7') ?? cs.find((c) => isTonicQ(c.q)) ?? null);
  }
  const minor = !!tonic && minorQ(tonic.q);
  const findings: SubFinding[] = [];
  const add = (rule: SubRule, at: number) => {
    if (!findings.some((f) => f.rule === rule && f.at === at)) findings.push({ rule, at });
  };
  const rel = (c: ChordTok) => (tonic ? (c.pc - tonic.pc + 12) % 12 : -1);
  const n = seq.length;
  for (let i = 0; i < n; i++) {
    const c = seq[i];
    if (!c) continue;
    const nx = i + 1 < n ? seq[i + 1] : o.loop ? seq[0] : null;
    if (c.q === 'dom' && nx) {
      if (nx.pc === (c.pc + 11) % 12 && nx.q !== 'dim') add('tritone-resolution', i);
      if (nx.q === 'dom' && nx.pc === (c.pc + 6) % 12) {
        add('tritone-pair', i);
        add('tritone-pair', (i + 1) % n);
      }
    }
    if (!tonic || minor) {
      if (tonic && c.q === 'dom' && [1, 6, 8].includes(rel(c)) && !fifthDown(c, nx)) add('chromatic-dominant', i);
      continue;
    }
    const nn = i + 1 < n ? seq[i + 1] : null;
    const pv = i > 0 ? seq[i - 1] : null;
    if (c.q === 'dom' && nn && nn.pc === tonic.pc && isTonicQ(nn.q) && !minorQ(nn.q) && nn.pc === (c.pc + 2) % 12) add('backdoor', i);
    if (c.q === 'maj7' && nn && nn.pc === tonic.pc && (nn.q === 'maj' || nn.q === 'maj7') && nn.pc === (c.pc + 11) % 12) add('maj7-sub', i);
    // a ♭VImaj7 its own V7 leads to is a key area (Coltrane changes, a modulating tune), not a borrowed chord
    if (c.q === 'maj7' && rel(c) === 8 && pv && !(pv.q === 'dom' && pv.pc === (c.pc + 7) % 12)) add('borrowed-flat-six', i);
    if (c.q === 'dom' && [1, 3, 6, 8, 10].includes(rel(c)) && !fifthDown(c, nx)) add('chromatic-dominant', i);
  }
  return { findings, tonic, row: minor ? 'minor' : 'major' };
}

/** The improvisation level / chart text form ("Dm7 | Db7 | Cmaj7"). */
export const chordsOfText = (text: string): ChordTok[] => chordsOfChart(text.split('|'));
