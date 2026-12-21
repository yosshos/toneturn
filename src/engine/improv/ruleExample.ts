// SPEC-IMPROV-FOLD §2 (owner 2026-12-20): every rule in the picker and on the brief gets an EXAMPLE — two bars made on
// the spot by the app's own line generator (never hand-written music) and kept only when the rule's own checker
// (ruleCards.checkCard, the take's grader) passes it. To avoid copying, the example is over a ii–V in another key than
// the take (a fifth above). A rule the generator cannot show on two bars of one line — one that needs the left hand, a
// velocity calibration, a melody, the guitar's string, the learner's licks or a whole chorus — has no example (null),
// and its how line stands alone.

import { pcsAbove } from '../chordPcs';
import { cardKept, checkCard, diatonicSteps, RULE_CARDS, type CNote, type CSpan } from '../ruleCards';

export interface RuleExample {
  /** Two bars of one line, beats from 0. */
  notes: CNote[];
  /** The two chords, one a bar. */
  spans: CSpan[];
  /** Their symbols, one a bar (Dm7, G7 in C). */
  chart: [string, string];
  /** The example's key (pitch class): never the take's. */
  key: number;
  bpm: number;
  meter: 4;
}

const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const mod12 = (x: number) => ((x % 12) + 12) % 12;
/** Dorian over the m7, Mixolydian over the dominant: the scale every ii–V line in the app draws from. */
const SCALE = { m7: [0, 2, 3, 5, 7, 9, 10], d7: [0, 2, 4, 5, 7, 9, 10] } as const;
const CT = { m7: [0, 3, 7, 10], d7: [0, 4, 7, 10] } as const;
/** Rules a two-bar single line cannot show (they need more than the line, or more than two bars). */
/** The altered scale over a dominant (`mm-alt`: its example's line is drawn from it, not from Mixolydian). */
const ALT = [0, 1, 3, 4, 6, 8, 10] as const;
const NO_EXAMPLE = new Set(['lick-every-4', 'use-lick', 'todays-lick', 'lick-new-key', 'lick-varied', 'lick-three', 'quote-head', 'motif-develop']);

/** A seeded generator (the same rule and key give the same example). */
function rng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

type Move = 'step' | 'third' | 'fourth' | 'arp' | 'skipstep' | 'skipstepRev' | 'any' | 'chrom' | 'one';
/** A texture: each onset two or more notes (dyads a fixed interval apart in the scale, or stacked chord tones). */
type Texture = null | 3 | 4 | 5 | 8 | 9 | 'mix' | 'triad' | 'seventh' | HandTex | 'blue';
const TEXTURES: Texture[] = [null, 3, 4, 5, 8, 9, 'mix', 'triad', 'seventh'];
/** SPEC-IMPROV-FOLD §14: the line in both hands — the left hand's note an octave, a sixth or a tenth below (the sixth and
 *  the tenth counted inside the chord's scale). */
type HandTex = 'h8' | 'h6' | 'h10';
const HAND_TEX: Texture[] = ['h8', 'h6', 'h10'];
/** The searches, in order: the line as written (and its textures); then the line two octaves down (the left hand's own
 *  register); then the line in both hands. Each later search runs only when the ones before found nothing, so a rule's
 *  example never changes when a search is added after it. */
const SEARCHES: { shift: number; tex: Texture[] }[] = [
  { shift: 0, tex: TEXTURES },
  { shift: -24, tex: [null] },
  { shift: 0, tex: HAND_TEX },
  // SPEC-IMPROV-FOLD §15.4: the line with the blue third crushed into each major 3rd over the dominant (a grace of 0.04 beat,
  // 0.06 beat before its note: 24 ms and 36 ms at ♩100)
  { shift: 0, tex: ['blue'] },
];
type Rhythm = 'eighths' | 'quarters' | 'call' | 'mixed' | 'halves' | 'offbeat' | 'callresp' | 'dense1';
const MOVES: Move[] = ['step', 'third', 'fourth', 'arp', 'skipstep', 'skipstepRev', 'any', 'chrom', 'one'];
const RHYTHMS: Rhythm[] = ['eighths', 'quarters', 'call', 'mixed', 'halves', 'offbeat', 'callresp', 'dense1'];

function onsets(r: Rhythm, rnd: () => number): { beat: number; dur: number }[] {
  const out: { beat: number; dur: number }[] = [];
  const push = (beat: number, dur: number) => out.push({ beat, dur });
  if (r === 'eighths') for (let b = 0; b < 8; b += 0.5) push(b, 0.5);
  else if (r === 'quarters') for (let b = 0; b < 8; b += 1) push(b, 1);
  else if (r === 'halves') for (let b = 0; b < 8; b += 2) push(b, 2);
  else if (r === 'call') for (let b = 0; b < 3.5; b += 0.5) push(b, 0.5);
  else if (r === 'offbeat') for (let b = 0.5; b < 8; b += 1) push(b, 0.5);
  // two beats played, two rested (a call and its answer); a dense bar then a sparse one
  else if (r === 'callresp') for (const b of [0, 0.5, 1, 1.5, 4, 4.5, 5, 5.5]) push(b, 0.5);
  else if (r === 'dense1') {
    for (let b = 0; b < 4; b += 0.5) push(b, 0.5);
    push(4, 2);
    push(6, 2);
  }
  else {
    let b = 0;
    while (b < 8) {
      const d = rnd() < 0.5 ? 0.5 : 1;
      push(b, Math.min(d, 8 - b));
      b += d;
    }
  }
  return out;
}

function line(move: Move, rhythm: Rhythm, spans: CSpan[], rnd: () => number, scale: Readonly<Record<'m7' | 'd7', readonly number[]>> = SCALE): CNote[] {
  const at = onsets(rhythm, rnd);
  const spanAt = (beat: number) => spans.find((s) => beat >= s.at && beat < s.at + s.beats) ?? spans[spans.length - 1];
  const pool = (beat: number, ct: boolean) => {
    const s = spanAt(beat);
    const q = s.iv[1] === 3 ? 'm7' : 'd7';
    return pcsAbove(s.root, ct ? CT[q] : scale[q]);
  };
  const inPool = (p: number, beat: number, ct: boolean) => pool(beat, ct).includes(mod12(p));
  const out: CNote[] = [];
  let p = 64 + Math.floor(rnd() * 8);
  let up = rnd() < 0.5;
  at.forEach((o, i) => {
    const ct = move === 'arp' || (move !== 'chrom' && i === 0);
    if (i === 0) {
      while (!inPool(p, o.beat, ct)) p++;
    } else {
      const sizes = move === 'one' ? [0] : move === 'skipstepRev' ? (i % 2 ? [3, 4] : [1, 2]) : move === 'step' ? [1, 2] : move === 'third' ? [3, 4] : move === 'fourth' ? [5] : move === 'chrom' ? [1] : move === 'arp' ? [3, 4, 5] : move === 'skipstep' ? (i % 2 ? [3, 4] : [1, 2]) : [1, 2, 3, 4, 5, 7];
      if (move === 'skipstep') up = i % 2 === 1;
      else if (move === 'skipstepRev') up = i % 2 === 0;
      else if (p > 76) up = false;
      else if (p < 60) up = true;
      else if (rnd() < 0.2) up = !up;
      const cands = sizes.map((d) => p + (up ? d : -d)).filter((q) => move === 'chrom' || inPool(q, o.beat, ct));
      p = cands.length ? cands[Math.floor(rnd() * cands.length)] : p + (up ? 1 : -1);
    }
    out.push({ beat: o.beat, dur: o.dur, midi: p });
  });
  return out;
}

/** The line as a texture: each onset gets its upper note(s) — a scale note about an interval above, or the chord's
 *  tones stacked from the line note down to the nearest root (a triad, a 7th chord). */
function textured(base: CNote[], t: Texture, spans: CSpan[], rnd: () => number, scale: Readonly<Record<'m7' | 'd7', readonly number[]>> = SCALE): CNote[] {
  if (t === null) return base;
  const spanAt = (beat: number) => spans.find((s) => beat >= s.at && beat < s.at + s.beats) ?? spans[spans.length - 1];
  const out: CNote[] = [];
  for (const n of base) {
    const s = spanAt(n.beat);
    const q = s.iv[1] === 3 ? 'm7' : 'd7';
    if (t === 'blue') {
      if (q === 'd7' && mod12(n.midi - s.root) === 4) out.push({ beat: n.beat - 0.06, dur: 0.04, midi: n.midi - 1 });
      out.push(n);
      continue;
    }
    if (t === 'h8' || t === 'h6' || t === 'h10') {
      const sc = pcsAbove(s.root, scale[q]);
      const want = t === 'h8' ? null : t === 'h6' ? 5 : 9;
      let lo = n.midi - 12;
      if (want !== null) for (lo = n.midi - 1; lo > n.midi - 20 && diatonicSteps(lo, n.midi, sc) !== want; lo--);
      out.push({ beat: n.beat, dur: n.dur, midi: lo }, n);
      continue;
    }
    if (t === 'triad' || t === 'seventh') {
      const want = pcsAbove(s.root, CT[q].slice(0, t === 'triad' ? 3 : 4));
      let p = n.midi;
      while (mod12(p) !== want[0]) p--;
      const tones: number[] = [];
      while (tones.length < want.length) {
        if (want.includes(mod12(p))) tones.push(p);
        p++;
      }
      for (const m of tones) out.push({ beat: n.beat, dur: n.dur, midi: m });
      continue;
    }
    const sc = pcsAbove(s.root, scale[q]);
    const size = t === 'mix' ? [3, 4, 8, 9][Math.floor(rnd() * 4)] : t;
    const cands = [size, size + 1, size - 1].map((d) => n.midi + d).filter((m) => sc.includes(mod12(m)));
    out.push(n, { beat: n.beat, dur: n.dur, midi: cands[0] ?? n.midi + size });
  }
  return out;
}

/** The example key for a take in `takeKey`: a fifth above (another key, never the take's). */
export const exampleKey = (takeKey: number): number => mod12(takeKey + 7);

/** Can this rule have a two-bar example at all (a single line, one chord a bar, no calibration or left hand)? */
export const exampleable = (card: string): boolean => {
  const c = RULE_CARDS[card];
  return !!c && !c.needs && !NO_EXAMPLE.has(card);
};

const cache = new Map<string, RuleExample | null>();
/** Two bars that keep `card`, over a ii–V in another key than the take; null when the generator cannot show it. */
export function ruleExample(card: string, takeKey: number, o: { every?: number | 'chord' } = {}): RuleExample | null {
  const key = exampleKey(takeKey);
  const k = `${card}|${key}|${o.every ?? ''}`;
  if (cache.has(k)) return cache.get(k)!;
  let found: RuleExample | null = null;
  if (exampleable(card)) {
    const ii = mod12(key + 2);
    const v = mod12(key + 7);
    const spans: CSpan[] = [
      { at: 0, beats: 4, root: ii, iv: [0, 3, 7, 10] },
      { at: 4, beats: 4, root: v, iv: [0, 4, 7, 10] },
    ];
    const rnd = rng(k);
    const scale = card === 'mm-alt' ? { ...SCALE, d7: ALT } : SCALE;
    // (a duty every N bars shows one use: the two bars are its window)
    const opt = o.every !== undefined ? { every: 2 } : undefined;
    search: for (const { shift, tex: texs } of SEARCHES)
     for (let round = 0; round < 12; round++)
      for (const move of MOVES)
        for (const rhythm of RHYTHMS)
          for (const tex of texs) {
          if (tex !== null && round > 3) continue;
          const notes = textured(line(move, rhythm, spans, rnd, scale).map((n) => ({ ...n, midi: n.midi + shift })), tex, spans, rnd, scale);
          const c = checkCard(card, { notes, spans, meter: 4, bpm: 100, ...(opt ? { opt } : {}) });
          if (cardKept(card, c)) {
            found = { notes, spans, chart: [`${NAMES[ii]}m7`, `${NAMES[v]}7`], key, bpm: 100, meter: 4 };
            break search;
          }
        }
  }
  cache.set(k, found);
  return found;
}
