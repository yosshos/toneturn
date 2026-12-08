// Principle sweep (owner 2026-12-07): every chord-progression drill in every course moves with MINIMAL MOTION — common
// tones held, the other voices by a half or whole step — and jazz voicings never double a pitch class. Swept over every
// item of the piano catalogue and the guitar / bass catalogue, in all 12 keys. Also: a ii–V into a minor target uses a
// half-diminished ii, into a major target a m7 ii. (A / B forms alternating on 4th motion: tests/voicingAB.test.ts.)
//
// THE MEASURE (per drill, per hand; a guitar's notes count as one hand):
//  - A drill is a progression drill when at least two of its onsets sound 3+ different pitch classes.
//  - Chord events = the notes of one hand that start together (2+ pitch classes). Consecutive events with the same
//    number of notes are compared; a change of tone count is not judged (a voice enters or leaves).
//  - Voices are matched in pitch order (bottom to bottom ...): for absolute moves this is the nearest assignment (it
//    minimises the summed motion).
//  - The bass is free: in the left hand (or the guitar) the lowest note is the bass line and is left out when the hand
//    holds 3+ notes, or 2 notes a 5th or more apart (root + 7th / 10th). Roots move by 4ths and 5ths by design. Voicings
//    with no root at the bottom (rootless, guide tones, drop 2 / 3, quartal, upper structures, two-handed, close) keep
//    every voice in the measure (ROOTLESS below).
//  - A change LEAPS when an upper voice moves a 4th or more (5+ semitones) while the chord's own pitch classes could have
//    been reached with smaller moves (the optimum over all assignments of the same pitch classes, any octave). A 3rd
//    (3–4 semitones) is tolerated: the A / B rootless forms on 3rd-related roots (Levine) and the textbook IV–V / V–vi
//    contrary motion need one; a 4th or more never is.
//  - Melody-led drills (a harmonised tune, chord melody, block-chord melody) leave the right hand's top note free: the
//    melody leads, the voicing follows it. Drills that leap on purpose are tagged in TAGS, each with its reason.
//  - Forms / positions drills (tag `forms`: A then B, every inversion, 1-3-7 then 1-7-3) change shape on purpose; there
//    every voice counts and only a register jump leaps — the same shape an octave up / down would move a 3rd less.
//  - Doubling: no onset (both hands together) sounds one pitch class twice, unless the drill is tagged (classical
//    4-part / triad textures double the root by rule — but never the leading tone, checked; stride / octave bass,
//    octave melody / locked hands, explicit octave drills).
// PENDING lists what the sweep still finds, generator by generator (to fix, or for the owner to decide): an entry that
// stops failing must be removed, and anything not listed fails.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { writeFileSync } from 'fs';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { parseChart } from '../src/engine/charts';
import { roles } from '../src/engine/drills/chartDrills';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import { contentTier } from '../src/engine/contentTier';
import { GOSPEL_DOUBLED_ROOT_KINDS } from '../src/engine/drills/soulStyles';

const mod = (n: number) => ((n % 12) + 12) % 12;
const cdist = (a: number, b: number) => Math.min(mod(a - b), mod(b - a));

// ───────────────────────── the measure ─────────────────────────
type Ev = { beat: number; ps: number[] };
/** Notes grouped by onset, pitches rising (unisons merged). */
export function onsets(notes: { pitch: number; beat: number }[]): Ev[] {
  const m = new Map<number, number[]>();
  for (const n of notes) {
    const b = Math.round(n.beat * 1000) / 1000;
    (m.get(b) ?? m.set(b, []).get(b)!).push(n.pitch);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([beat, ps]) => ({ beat, ps: [...new Set(ps)].sort((a, b) => a - b) }));
}
const pcCount = (ps: number[]) => new Set(ps.map(mod)).size;
function perms<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}
/** The smallest largest-move reaching chord b's pitch classes from chord a (any assignment, any octave). */
export function optimum(a: number[], b: number[]): number {
  if (a.length > 6) return 0;
  let best = 99;
  for (const p of perms(b)) best = Math.min(best, Math.max(...a.map((x, i) => cdist(x, p[i]))));
  return best;
}
/** The smallest largest-move reaching chord b as voiced, moved whole by octaves (the register a forms drill could pick). */
export function octaveOptimum(a: number[], b: number[]): number {
  let best = 99;
  for (const sh of [-24, -12, 0, 12, 24]) best = Math.min(best, Math.max(...a.map((x, i) => Math.abs(x - (b[i] + sh)))));
  return best;
}
export interface Leap { hand: string; from: Ev; to: Ev; move: number; opt: number }
/**
 * The leaps of one drill (see the header). `forms`: a forms / positions drill (the shape changes on purpose): a change
 * leaps only when the same shape an octave up or down would have moved a 3rd or more less (a register jump), see Tag.
 */
export function leaps(notes: { pitch: number; beat: number; hand?: string }[], o: { allVoices: boolean; melodyTop: boolean; forms?: boolean }): Leap[] {
  const out: Leap[] = [];
  for (const hand of ['L', 'R']) {
    const evs = onsets(notes.filter((n) => (n.hand ?? 'R') === hand || (hand === 'R' && n.hand !== 'L' && n.hand !== 'R'))).filter((e) => pcCount(e.ps) >= 2);
    const bassHand = hand === 'L' || notes.every((n) => n.hand !== 'L');
    const upper = (ps: number[]) => {
      let v = ps;
      if (bassHand && !o.allVoices && (ps.length >= 3 || ps[1] - ps[0] >= 7)) v = v.slice(1);
      if (hand === 'R' && o.melodyTop && v.length >= 2) v = v.slice(0, -1);
      return v;
    };
    for (let i = 1; i < evs.length; i++) {
      if (evs[i - 1].ps.length !== evs[i].ps.length) continue;
      const a = upper(evs[i - 1].ps);
      const b = upper(evs[i].ps);
      if (!a.length || a.length !== b.length) continue;
      const move = Math.max(...a.map((x, j) => Math.abs(x - b[j])));
      if (move < 5) continue;
      const opt = o.forms ? octaveOptimum(a, b) : optimum(a, b);
      // forms: the shape change itself may cost a few semitones; a register jump would have saved a 3rd or more
      if (o.forms ? move - opt >= 3 : move > opt) out.push({ hand, from: evs[i - 1], to: evs[i], move, opt });
    }
  }
  return out;
}
/** Onsets (both hands) that sound a pitch class twice. */
export const doublings = (notes: { pitch: number; beat: number }[]): Ev[] => onsets(notes).filter((e) => pcCount(e.ps) >= 3 && pcCount(e.ps) < e.ps.length);
/** Onsets that double the leading tone of the key (in a chord holding it with the dominant's root: V, V7, vii°). */
export const ltDoublings = (notes: { pitch: number; beat: number }[], tonic: number): Ev[] =>
  onsets(notes).filter((e) => e.ps.filter((p) => mod(p - tonic) === 11).length > 1);

// ───────────────────────── tags (one place, each with its reason) ─────────────────────────
/** Voicings with no root at the bottom: every voice is measured. */
const ROOTLESS = /rootless|guide|drop|quartal|upper|two-hand|close|sowhat|barron/;
/**
 * `forms`: a forms / positions drill (every position of a chord, A then B, 1-3-7 then 1-7-3): the shape changes are the
 * content, so a voice may move a 4th between two shapes, but the register must stay continuous — each shape sits in
 * the octave nearest the one before (a whole-shape octave jump is still a leap).
 */
type Tag = { leap?: string; melody?: string; doubles?: string; forms?: string };
/** Keys: a family, `family:kind`, or `chart:<voicing>` / `cad:<voicing>` (every chart / guitar-cadence drill in it). */
const STRIDE = 'stride / walking left hand: the bass leaps by design and the off-beat chord follows the bass (owner 2026-12-07 exception)';
const STRIDE_DBL = 'stride / octave bass: the bass note is doubled at the octave, or sounds again in the chord, by definition';
const SHAPE = 'a fixed shape moved whole (planing), as the sources define the voicing';
const INV = 'inversions / positions drill: it goes through every position of the chord on purpose';
const BLOCK_MEL = 'block-chord melody: every voice moves with the melody note on top (Barry Harris / Shearing block harmonisation)';
const GTR_MEL = 'chord melody on the guitar: the grip hangs under the melody note on top and follows it';
const OPEN_GTR = 'open / barre / CAGED guitar shapes: the standard grips double strings by construction and the shapes are the content';
const CLASSICAL_DBL = 'classical 4-part / triad texture: the root is doubled by rule (the leading tone never — checked)';
const PIECE = 'a repertoire piece as written';
const TAGS: Record<string, Tag> = {
  // the chart engine's own voicings (every chart drill in that voicing, piano courses)
  'chart:stride-single': { leap: STRIDE, doubles: STRIDE_DBL },
  'chart:stride-octave': { leap: STRIDE, doubles: STRIDE_DBL },
  'chart:stride-tenth': { leap: STRIDE, doubles: STRIDE_DBL },
  'chart:stride-broken': { leap: STRIDE, doubles: STRIDE_DBL },
  'chart:stride-walk': { leap: STRIDE, doubles: STRIDE_DBL },
  'chart:walk-lh': { leap: STRIDE, doubles: STRIDE_DBL },
  'chart:root': { leap: 'root position by definition: the plain form before inversions ("inv" is its voice-led partner)', doubles: 'plain triad / 7th over its root in the left hand: the root sounds in both hands by definition' },
  'chart:inv': { doubles: 'plain triad / 7th over its root in the left hand: the root sounds in both hands by definition' },
  'chart:block': { doubles: 'locked hands: the melody doubled an octave below by definition (Shearing)' },
  'chart:sowhat1': { leap: SHAPE },
  'chart:sowhat2': { leap: SHAPE },
  'chart:barron': { leap: SHAPE },
  'accomp:stride-melody': { leap: STRIDE, doubles: STRIDE_DBL },
  'k-nola:nola-band': { leap: STRIDE, doubles: STRIDE_DBL },
  'k-tex:tx-stride': { leap: STRIDE, doubles: STRIDE_DBL },
  'k-tex:tx-sstride': { leap: STRIDE, doubles: STRIDE_DBL },
  'k-tex:tx-sballad': { leap: STRIDE, doubles: STRIDE_DBL },
  'k-tex:tx-s8': { leap: STRIDE, doubles: STRIDE_DBL },
  'k-tex:tx-sowhat': { leap: SHAPE },
  'k-reharm:rh-planing': { leap: 'planing: the same shape moved in parallel is the device taught' },
  'k-reharm:rh-planemel': { leap: 'planing under the melody: the same shape follows the melody in parallel (the device taught)' },
  // inversions, positions, octaves
  'k-sharm:hl-ti': { forms: INV },
  'k-sharm:hl-7i': { leap: INV },
  'k-sharm:hl-ot': { forms: 'open triads in all three inversions on every degree (the drop 2 of each close inversion): every position on purpose' },
  'k-sharm:hl-sh': { forms: 'shells 1-3-7 then 1-7-3 on every degree: both shell positions on purpose' },
  'k-sharm:hl-w2': { forms: "the owner's two-hand A then B on every degree: both forms of each chord in turn (A on the 3rd, B on the 7th)" },
  'k-sharm:hl-rl': { forms: 'rootless A then B on every degree: both forms of each chord in turn (A from the 3rd, B from the 7th)' },
  'k-sharm:cm-expand': { leap: "Echols's elevator: nine fixed floors (unison, 3rds … drop 2&4, double octave) climbed and come down, the voices expand and contract by definition", doubles: 'the elevator starts on a unison and passes the octave / double-octave floors: the doubling is the floor (Echols)' },
  'k-gospel:gs-plagal': { doubles: 'pop / gospel triad over its LH root at T0–T2 (k-gospel levels 1–4, contentTier 2): the doubled root is allowed at the beginner tiers only (owner 2026-12-07; checked against contentTier in this file)' },
  'k-gospel:gs-rock': { doubles: 'pop / gospel triad over its LH root at T0–T2 (k-gospel levels 1–4, contentTier 2): the doubled root is allowed at the beginner tiers only (owner 2026-12-07; checked against contentTier in this file)' },
  'k-gospel:gs-minor': { doubles: 'pop / gospel triad over its LH root at T0–T2 (k-gospel levels 1–4, contentTier 2): the doubled root is allowed at the beginner tiers only (owner 2026-12-07; checked against contentTier in this file)' },
  'k-gospel:gs-68': { doubles: 'the gospel 12/8 left hand: an octave on 1 and 3 (PianoGroove, Tim Richards); the RH add9 holds no root (T6+)' },
  'k-gospel:gs-band': { doubles: 'the gospel 12/8 left hand: an octave on 1 and 3 (PianoGroove, Tim Richards); the RH add9 holds no root (T7)' },
  'k-gospel:gs-dim': { doubles: "op 1 is the octave-approach left hand (Pianote): the bass in octaves by definition; the RH never repeats the bass from T3 (the slash-triad test in 'the measure' checks both options)" },
  'k-sixdim:sd-move': { leap: 'positions drill (Harris "chords move to chords"): each of the four positions of the 6th chord steps to the diminished above and below and back; the next bar starts the next position' },
  'k-sixdim:sd-spread': { doubles: 'op 1 doubles the melody an octave down in the RH by design (octave melody with the inner voice between, Harris spreads)' },
  'g-harm:hl-ti': { leap: INV },
  'g-chords:triad-inv': { leap: INV, doubles: OPEN_GTR },
  'g-chords:caged-chords': { leap: OPEN_GTR, doubles: OPEN_GTR },
  'g-chords:barre-changes': { leap: OPEN_GTR, doubles: OPEN_GTR },
  'k-lh:lh-six': { leap: INV },
  'k-lh:lh-shA': { leap: 'one shell type on every chord by definition (Type A 1-3-7); the A / B alternation is drilled in the shell comping items' },
  'k-lh:lh-shB': { leap: 'one shell type on every chord by definition (Type B 1-7-10); the A / B alternation is drilled in the shell comping items' },
  'g-lead:harmonics': { leap: 'natural harmonics at the 12th / 7th / 5th frets: positions, not a progression' },
  'k-tex:tx-oct0': { leap: 'octave melody texture: the melody in octaves leads', doubles: 'octave melody by definition' },
  'k-tex:tx-oct1': { leap: 'octave melody texture: the melody in octaves leads', doubles: 'octave melody by definition' },
  'k-tex:tx-oct2': { leap: 'octave melody texture: the melody in octaves leads', doubles: 'octave melody by definition' },
  // melody-led: the melody on top leads
  'k-harm': { melody: 'a harmonised head: the melody on top leads' },
  'k-harm:hm-close': { leap: BLOCK_MEL },
  'k-harm:hm-drop2': { leap: BLOCK_MEL },
  'k-harm:hm-drop3': { leap: BLOCK_MEL },
  'k-harm:hm-triad': { leap: BLOCK_MEL },
  'k-harm:hm-sixdim': { leap: BLOCK_MEL },
  'k-harm:hm-sixdrop2': { leap: BLOCK_MEL },
  'k-harm:hm-borrow': { leap: BLOCK_MEL },
  'k-tex': { melody: 'a solo-piano texture: the melody on top leads' },
  'k-tex:tx-4vS': { leap: 'four-voice texture with the melody in the soprano: the voices move with the tune' },
  'k-tex:tx-4vA': { leap: 'four-voice texture with the melody in the alto: the voices move with the tune' },
  'k-tex:tx-4vT': { leap: 'four-voice texture with the melody in the tenor: the voices move with the tune' },
  'k-tex:tx-4vB': { leap: 'four-voice texture with the melody in the bass: the voices move with the tune' },
  'k-tex:tx-closed': { leap: BLOCK_MEL },
  'k-vl:vl-melody': { leap: BLOCK_MEL },
  'k-gig:gg-brh': { leap: BLOCK_MEL },
  'g-cmel': { leap: GTR_MEL },
  'g-cmarr': { leap: GTR_MEL },
  'g-solojazz:sj-head': { leap: GTR_MEL },
  'g-jazz:chord-melody': { leap: GTR_MEL },
  'g-jazz:harmonized': { leap: GTR_MEL },
  'g-color:gpl-melody': { leap: GTR_MEL },
  'g-tune:tn-melcomp': { leap: GTR_MEL },
  'g-tune:tn-rhmel': { leap: GTR_MEL },
  'g-gig:gg-tune': { leap: GTR_MEL },
  // guitar grips taught as shapes
  'g-rhythm': { leap: OPEN_GTR, doubles: OPEN_GTR },
  'g-first': { doubles: OPEN_GTR },
  'g-chords': { doubles: OPEN_GTR },
  'g-flamenco': { leap: OPEN_GTR, doubles: OPEN_GTR },
  'g-reading:chart-hits': { leap: OPEN_GTR, doubles: OPEN_GTR },
  'g-reading:lead-sheet': { leap: OPEN_GTR, doubles: OPEN_GTR },
  // reading drills: the written chords as the score has them
  // voice-leading ledger part 2 (2026-12-08): the plain root-position form before the voice-led inversions (voicings-2)
  'voicings:v-sevenths': { leap: 'root-position 7th chords ii7–V7–Imaj7: every voice moves with the root by definition (the plain form; the voice-led forms follow)' },
  'k-read': { leap: 'reading: the chords as the score writes them (the score is the content)', doubles: 'reading: the chords as the score writes them' },
  'g-reading': { doubles: 'reading: the chords as the score writes them' },
  // not jazz voicings (the owner's no-doubling rule is about jazz voicings): pop / beginner triads over their root
  'k-pop': { doubles: 'pop triads over their root in the left hand (not a jazz voicing)' },
  'k-first': { doubles: 'first-steps triads over their root (not a jazz voicing)' },
  'k-rhythm': { leap: 'rhythm reading on plain triads: the rhythm is the content', doubles: 'rhythm reading on plain triads over their root (not a jazz voicing)' },
  'fingers:velocity': { doubles: 'a touch / velocity exercise on a plain chord, not a voicing' },
  'arpeggios:blocked': { leap: INV, doubles: 'blocked arpeggio over two octaves: the chord tones repeat by definition' },
  'jazz:locked': { doubles: 'locked hands: the melody doubled an octave below by definition (Shearing)' },
  // classical 4-part / triad textures
  cadences: { doubles: CLASSICAL_DBL },
  'k-classic': { leap: PIECE, doubles: PIECE },
};

/** ii–V–I qualities other than iiø7 → minor / iim7 → major that are the point of the item (each with its reason). */
const BORROWED = 'a minor ii–V into a major tonic (modal interchange), named by the item';
const LEAD = "a tune's lead sheet (or its reharm) as written: the composer's ii–V, not a generated one (reported to the owner)";
const IIV_EXEMPT: Record<string, string> = {
  'cad:half-dim-to-major': BORROWED, // the cadence library's minor ii–V into a major I (every voicing of it)
  'g-color:gmi-iio': BORROWED,
  'k-reharm:rh-mi': BORROWED,
  'k-tune:tn-rh1': LEAD,
  'k-tune:tn-rh4': LEAD,
  'k-tune:tn-rhmel': LEAD,
};

// ───────────────────────── what the sweep still finds ─────────────────────────
const PENDING_LEAP: Record<string, string> = {
  'b-ext:shell37': 'bass chord shells — 24 takes; e.g. b-ext-9#0 key 0: R 1.5:[38,48,53] -> 4:[31,41,47] (moves 7, could 2)',
  'g-bebop:v-time': 'guitar bebop — 36 takes; e.g. g-bebop-12#3 key 0: R 1.5:[50,60,65] -> 4:[43,53,59] (moves 7, could 2)',
  'g-brazil:gb-ant': 'latinStyles.ts (guitar) — 5 takes; e.g. g-brazil-6#0 key 5: R 6.5:[52,56,60] -> 7.5:[60,64,69] (moves 9, could 4)',
  'g-brazil:gb-band': 'latinStyles.ts (guitar) — 9 takes; e.g. g-brazil-11#0 key 10: R 14.5:[62,67,72,77] -> 15.5:[48,58,63,67] (moves 10, could 2)',
  'g-brazil:gb-clave': 'latinStyles.ts (guitar) — 2 takes; e.g. g-brazil-5#0 key 10: R 14.5:[62,67,72,77] -> 16:[48,58,63,67] (moves 10, could 2)',
  'g-brazil:gb-f1': 'latinStyles.ts (guitar) — 1 takes; e.g. g-brazil-4#0 key 10: R 14.5:[62,67,72,77] -> 16:[48,58,63,67] (moves 10, could 2)',
  'g-brazil:gb-vary': 'latinStyles.ts (guitar) — 8 takes; e.g. g-brazil-8#1 key 0: R 3.5:[50,53,60,64] -> 5.5:[45,59,63,67] (moves 6, could 2)',
  'g-brazil:gs-ant': 'latinStyles.ts (guitar) — 12 takes; e.g. g-brazil-10#0 key 9: R 5.5:[50,57,61] -> 5.75:[56,62,66] (moves 5, could 3)',
  'g-brazil:gs-band': 'latinStyles.ts (guitar) — 2 takes; e.g. g-brazil-11#2 key 9: R 5.5:[50,57,61] -> 5.75:[56,62,66] (moves 5, could 3)',
  'g-cadlib:cad~grip': 'cadenceLibrary.ts — 8 takes; e.g. g-cadlib-12#0 key 4: R 2:[47,54,57,63] -> 4:[52,59,63,68] (moves 6, could 2)',
  'g-cadlib:cad~rootless': 'cadenceLibrary.ts — 27 takes; e.g. g-cadlib-9#3 key 1: R 2:[49,56,60,65] -> 4:[54,58,61,65] (moves 5, could 2)',
  'g-cadlib:cad~shell': 'cadenceLibrary.ts — 1 takes; e.g. g-cadlib-3#4 key 11: R 6:[51,55,61] -> 8:[56,59,66] (moves 5, could 2)',
  'g-cadlib:cad~triad': 'cadenceLibrary.ts — 24 takes; e.g. g-cadlib-11#0 key 0: R 0:[62,65,69] -> 2:[55,59,62] (moves 7, could 3)',
  'g-ctone:gct-free': 'guitar colour tones — 12 takes; e.g. g-ctone-6#0 key 0: R 8:[49,56,60,65] -> 12:[46,50,57,65] (moves 6, could 2)',
  'g-ear:prog-blues': 'guitarEar.ts — 12 takes; e.g. g-ear-13#2 key 1: R 78:[46,50,56] -> 80:[51,54,61] (moves 5, could 2)',
  'g-ear:prog-iivi': 'guitarEar.ts — 1 takes; e.g. g-ear-11#0 key 4: R 22:[47,51,57] -> 24:[52,56,63] (moves 6, could 2)',
  'g-ear:prog-secinv': 'guitarEar.ts — 2 takes; e.g. g-ear-12#0 key 6: R 42:[41,51,57] -> 44:[46,56,61] (moves 5, could 2)',
  'g-ear:quality': 'guitarEar.ts — 2 takes; e.g. g-ear-8#2 key 3: R 4:[46,53,56,61,65] -> 12:[51,58,63,66,70] (moves 7, could 3)',
  'g-harm:bw-chord': 'harmLadder.ts genHarmGuitar — 5 takes; e.g. g-harm-11#2 key 2: R 21:[70,76,79,85] -> 24:[59,66,69,74] (moves 11, could 2)',
  'g-harm:bw-iivi-d3': 'harmLadder.ts genHarmGuitar — 1 takes; e.g. g-harm-13#4 key 2: R 0:[40,50,55,59] -> 4:[52,61,67,71] (moves 12, could 2)',
  'g-harm:bw-one': 'harmLadder.ts genHarmGuitar — 19 takes; e.g. g-harm-10#0 key 2: R 21:[70,76,79,85] -> 24:[59,66,69,74] (moves 11, could 2)',
  'g-harm:bw-out': 'harmLadder.ts genHarmGuitar — 3 takes; e.g. g-harm-11#3 key 2: R 21:[70,76,79,85] -> 24:[59,66,69,74] (moves 11, could 2)',
  'g-harm:bw-scale': 'harmLadder.ts genHarmGuitar — 3 takes; e.g. g-harm-11#4 key 2: R 28:[70,76,79,85] -> 32:[59,66,69,74] (moves 11, could 2)',
  'g-harm:bw-walk': 'harmLadder.ts genHarmGuitar — 15 takes; e.g. g-harm-12#0 key 2: R 21:[70,76,79,85] -> 24:[59,66,69,74] (moves 11, could 2)',
  'g-harm:bw-walk-d3': 'harmLadder.ts genHarmGuitar — 6 takes; e.g. g-harm-13#2 key 8: R 21:[61,70,76,79] -> 24:[51,60,65,68] (moves 11, could 2)',
  'g-harm:hl-7b': 'harmLadder.ts genHarmGuitar — 36 takes; e.g. g-harm-7#0 key 3: R 6:[70,75,79,86] -> 7:[60,65,68,75] (moves 11, could 2)',
  'g-harm:hl-d2': 'harmLadder.ts genHarmGuitar — 85 takes; e.g. g-harm-8#0 key 0: R 5:[65,71,74,81] -> 6:[55,60,64,71] (moves 11, could 2)',
  'g-harm:hl-d24': 'harmLadder.ts genHarmGuitar — 95 takes; e.g. g-harm-9#26 key 10: R 7:[60,66,75,81] -> 8:[50,55,65,70] (moves 11, could 2)',
  'g-harm:hl-d3': 'harmLadder.ts genHarmGuitar — 85 takes; e.g. g-harm-9#0 key 9: R 6:[61,69,76,80] -> 7:[50,59,66,69] (moves 11, could 2)',
  'g-harm:hl-tb': 'harmLadder.ts genHarmGuitar — 156 takes; e.g. g-harm-5#0 key 0: R 7:[65,69,72] -> 8:[76,79,83] (moves 11, could 2)',
  'g-harris:bw-root': 'guitar Harris (harmLadder.ts) — 3 takes; e.g. g-harris-13#7 key 2: R 21:[70,76,79,85] -> 24:[59,66,69,74] (moves 11, could 2)',
  'g-harris:cm-expand': 'guitar Harris (harmLadder.ts) — 12 takes; e.g. g-harris-12#6 key 0: R 5:[53,59,62,68] -> 6:[52,60,67,69] (moves 5, could 2)',
  'g-harris:mv-first': 'guitar Harris (harmLadder.ts) — 12 takes; e.g. g-harris-11#2 key 0: R 4:[47,53,55,62] -> 6:[57,64,67,72] (moves 12, could 2)',
  'g-harris:mv-mmm': 'guitar Harris (harmLadder.ts) — 6 takes; e.g. g-harris-11#4 key 0: R 2:[50,53,56,59] -> 4:[57,64,67,72] (moves 13, could 2)',
  'g-harris:mv-next': 'guitar Harris (harmLadder.ts) — 12 takes; e.g. g-harris-11#3 key 0: R 0:[46,51,55,60] -> 2:[57,63,66,72] (moves 12, could 2)',
  'g-harris:sf-borrow': 'guitar Harris (harmLadder.ts) — 4 takes; e.g. g-harris-13#4 key 1: R 21:[71,77,80,86] -> 24:[60,66,70,75] (moves 11, could 2)',
  'g-harris:shell4': 'guitar Harris (harmLadder.ts) — 6 takes; e.g. g-harris-13#2 key 0: R 0:[50,53,55,59] -> 2:[56,62,65,70] (moves 11, could 3)',
  'g-harris:sixdim-chords': 'guitar Harris (harmLadder.ts) — 29 takes; e.g. g-harris-2#0 key 0: R 4:[64,69,72,79] -> 5:[53,59,62,68] (moves 11, could 2)',
  'g-harris:sixdim-sets': 'guitar Harris (harmLadder.ts) — 28 takes; e.g. g-harris-7#0 key 0: R 6:[55,60,64,69] -> 7:[44,50,53,59] (moves 11, could 2)',
  'g-harris:sixth5': 'guitar Harris (harmLadder.ts) — 12 takes; e.g. g-harris-11#5 key 0: R 1:[54,60,63,69] -> 2:[50,52,55,59] (moves 10, could 2)',
  'g-harris:sub-tune': 'guitar Harris (harmLadder.ts) — 12 takes; e.g. g-harris-13#8 key 0: R 2:[45,52,55,61] -> 4:[62,65,69,72] (moves 14, could 2)',
  'g-harris:tm-res': 'guitar Harris (harmLadder.ts) — 6 takes; e.g. g-harris-13#3 key 1: R 0:[54,60,64,69] -> 1:[50,53,56,59] (moves 10, could 2)',
  'g-harris:vl-ladder': 'guitar Harris (harmLadder.ts) — 3 takes; e.g. g-harris-12#9 key 2: R 14:[54,59,62] -> 15:[64,70,73] (moves 11, could 2)',
  'g-jazz:comp': 'guitarJazz.ts — 24 takes; e.g. g-jazz-1#2 key 0: R 9.5:[48,59,64] -> 12:[48,52,59] (moves 7, could 2)',
  'g-jazz:comp-chart': 'guitarJazz.ts — 51 takes; e.g. g-jazz-13#1 key 2: R 33.5:[46,50,56] -> 36:[45,55,61] (moves 5, could 2)',
  'g-jazz:comp-std': 'guitarJazz.ts — 14 takes; e.g. g-jazz-8#0 key 0: R 9.5:[46,50,57] -> 12:[51,55,62] (moves 5, could 2)',
  'g-jazz:drop3': 'guitarJazz.ts — 12 takes; e.g. g-jazz-3#0 key 0: R 2:[50,60,65,69] -> 4:[55,65,71,74] (moves 6, could 2)',
  'g-jazz:rhythm-changes': 'guitarJazz.ts — 46 takes; e.g. g-jazz-11#0 key 0: R 23:[41,51,56] -> 24:[52,55,62] (moves 6, could 2)',
  'g-jazz:shells': 'guitarJazz.ts — 4 takes; e.g. g-jazz-1#0 key 4: R 7:[47,51,57] -> 8:[52,63,68] (moves 12, could 2)',
  'g-jblues:blues-comp': 'guitarJazz.ts — 1 takes; e.g. g-jblues-4#0 key 0: R 1.5:[48,52,58] -> 4:[53,57,63] (moves 5, could 2)',
  'g-jblues:blues-shells': 'guitarJazz.ts — 1 takes; e.g. g-jblues-2#0 key 0: R 3:[48,52,58] -> 4:[53,57,63] (moves 5, could 2)',
  'g-soul:gsj-band': 'soulStyles.ts (guitar) — 9 takes; e.g. g-soul-6#1 key 0: R 7.75:[57,63,67,72] -> 8:[48,55,58,63] (moves 9, could 2)',
  'g-soul:gsj-funk': 'soulStyles.ts (guitar) — 9 takes; e.g. g-soul-5#0 key 0: R 7.75:[57,63,67,72] -> 8:[48,55,58,63] (moves 9, could 2)',
  'g-theory:tp-cliche': 'guitar theory play — 3 takes; e.g. g-theory-7#0 key 4: R 10:[40,50,55,59] -> 12:[52,61,67,71] (moves 12, could 2)',
  'g-theory:tp-giant': 'guitar theory play — 10 takes; e.g. g-theory-3#0 key 0: R 7:[46,50,56] -> 8:[51,55,62] (moves 6, could 2)',
  'g-theory:tp-pairs': 'guitar theory play — 59 takes; e.g. g-theory-5#0 key 0: R 0:[48,51,58] -> 4:[58,63,67] (moves 12, could 3)',
  'g-theory:tp-quartal': 'guitar theory play — 6 takes; e.g. g-theory-2#0 key 8: R 5.5:[56,61,66,71,75] -> 8:[46,51,56,61,65] (moves 10, could 2)',
  'g-tpair:gtp-shapes': 'tpairDrills.ts — 21 takes; e.g. g-tpair-1#0 key 2: R 3:[50,59,67] -> 4:[60,65,69] (moves 6, could 2)',
  'g-tune:tn-rh3': 'headDrills.ts genTuneGuitar — 1 takes; e.g. g-tune-9#1 key 0: R 38:[50,55,59,65] -> 40:[53,60,61,68] (moves 5, could 4)',
  'g-tune:tn-rootless': 'headDrills.ts genTuneGuitar — 9 takes; e.g. g-tune-4#1 key 9: R 96:[54,61,64,69] -> 104:[51,56,59,64] (moves 5, could 2)',
  'g-tune:tn-shell': 'headDrills.ts genTuneGuitar — 57 takes; e.g. g-tune-3#0 key 0: R 70:[46,50,56] -> 72:[52,55,62] (moves 6, could 2)',
  'jazz:blues-lick': 'generate.ts jazz — 4 takes; e.g. jazz-10#0 key 5: R 3:[72,77] -> 4:[64,70] (moves 8, could 2)',
  'k-bebop:bb-compsolo': 'generate.ts genBebop — 16 takes; e.g. k-bebop-11#0 key 3: L 9.5:[50,53,55,58] -> 12:[55,58,60,65] (moves 7, could 3)',
  'k-bebop:bb-hands': 'generate.ts genBebop — 14 takes; e.g. k-bebop-7#0 key 5: L 0:[43,53] -> 4:[36,46] (moves 7, could 5)',
  'k-brazil:bz-ant': 'latinStyles.ts genLatinPiano — 13 takes; e.g. k-brazil-6#0 key 0: R 6.5:[53,56,59,63] -> 7.5:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:bz-band': 'latinStyles.ts genLatinPiano — 12 takes; e.g. k-brazil-13#0 key 0: R 6.5:[53,57,59,62] -> 7.5:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:bz-color': 'latinStyles.ts genLatinPiano — 5 takes; e.g. k-brazil-7#0 key 0: R 2.5:[64,69,74,79] -> 4:[53,59,64,69] (moves 11, could 2)',
  'k-brazil:bz-f1': 'latinStyles.ts genLatinPiano — 6 takes; e.g. k-brazil-2#0 key 0: R 6.5:[53,59] -> 8:[59,64] (moves 6, could 2)',
  'k-brazil:bz-f2': 'latinStyles.ts genLatinPiano — 14 takes; e.g. k-brazil-3#0 key 0: R 6.5:[53,57,59,62] -> 8:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:bz-pads': 'latinStyles.ts genLatinPiano — 4 takes; e.g. k-brazil-9#0 key 0: R 4:[53,56,59,63] -> 8:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:bz-pick': 'latinStyles.ts genLatinPiano — 6 takes; e.g. k-brazil-5#0 key 0: R 6.5:[53,57,59,62] -> 8:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:bz-vary': 'latinStyles.ts genLatinPiano — 7 takes; e.g. k-brazil-8#0 key 0: R 6.5:[53,56,59,63] -> 7.5:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:sb-ant': 'latinStyles.ts genLatinPiano — 7 takes; e.g. k-brazil-12#0 key 0: R 7.25:[53,57,59,62] -> 7.75:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:sb-band': 'latinStyles.ts genLatinPiano — 7 takes; e.g. k-brazil-14#0 key 0: R 7.25:[53,57,59,62] -> 7.75:[59,62,64,67] (moves 6, could 2)',
  'k-brazil:sb-f1': 'latinStyles.ts genLatinPiano — 7 takes; e.g. k-brazil-11#0 key 0: R 7.25:[53,57,59,62] -> 8:[59,62,64,67] (moves 6, could 2)',
  'k-comp:cp-beat3': 'generate.ts k-comp — 7 takes; e.g. k-comp-1#0 key 1: L 19.5:[49,53,54,58] -> 22:[54,58,60,65] (moves 7, could 4)',
  'k-comp:cp-free': 'generate.ts k-comp — 7 takes; e.g. k-comp-7#0 key 1: L 18.5:[49,53,54,58] -> 21.5:[54,58,60,65] (moves 7, could 4)',
  'k-comp:cp-leadin': 'generate.ts k-comp — 10 takes; e.g. k-comp-2#0 key 1: L 16:[49,53,54,58] -> 18.5:[54,58,60,65] (moves 7, could 4)',
  'k-comp:cp-twobar': 'generate.ts k-comp — 7 takes; e.g. k-comp-6#0 key 1: L 17.5:[49,53,54,58] -> 20.5:[54,58,60,65] (moves 7, could 4)',
  'k-comp:cp-waltz': 'generate.ts k-comp — 6 takes; e.g. k-comp-8#0 key 1: L 29:[49,53,54,58] -> 31:[54,58,60,65] (moves 7, could 4)',
  'k-ctone:ct-phrase': 'colorDrills.ts genColor — 12 takes; e.g. k-ctone-5#2 key 0: R 4:[68,71,74,77] -> 8:[60,66,70,77] (moves 8, could 2)',
  'k-ctone:ct-tens': 'colorDrills.ts genColor — 24 takes; e.g. k-ctone-4#0 key 0: R 4:[67,70,74,77] -> 8:[60,66,70,77] (moves 7, could 2)',
  'k-ctx:cx-ballad': 'ctxDrills.ts — 23 takes; e.g. k-ctx-13#0 key 0: L 0:[36,52] -> 4:[45,60] (moves 8, could 4)',
  'k-ctx:cx-bro-all': 'ctxDrills.ts — 3 takes; e.g. k-ctx-4#1 key 9: L 12:[61,64,68,71] -> 16:[57,61,62,66] (moves 6, could 2)',
  'k-ctx:cx-bro-comp': 'ctxDrills.ts — 8 takes; e.g. k-ctx-3#1 key 0: L 20:[62,67,68,72] -> 24:[59,62,64,67] (moves 5, could 3)',
  'k-ctx:cx-trane': 'ctxDrills.ts — 2 takes; e.g. k-ctx-10#1 key 8: L 8:[47,50,52,55] -> 10:[49,53,55,60] (moves 5, could 2)',
  'k-ctx:cx-tune': 'ctxDrills.ts — 7 takes; e.g. k-ctx-7#1 key 0: L 16:[45,48,52,55] -> 20:[51,55,56,60] (moves 7, could 3)',
  'k-ear:prog-altered': 'generate.ts genKeysEar — 2 takes; e.g. k-ear-14#0 key 10: R 20:[55,58,62,63] -> 24:[55,56,57,63] (moves 5, could 4)',
  'k-ear:prog-blues': 'generate.ts genKeysEar — 4 takes; e.g. k-ear-15#0 key 2: R 72:[52,54,59,60] -> 76:[57,60,61,63] (moves 6, could 3)',
  'k-ear:prog-subs': 'generate.ts genKeysEar — 1 takes; e.g. k-ear-13#0 key 2: R 44:[52,57] -> 48:[57,63] (moves 6, could 2)',
  'k-gig:gg-b2h': 'gigDrills.ts — 36 takes; e.g. k-gig-6#0 key 0: L 0:[36,52] -> 2:[45,60] (moves 8, could 4)',
  'k-gig:gg-intro': 'gigDrills.ts — 9 takes; e.g. k-gig-1#2 key 8: L 10:[45,50,51,55] -> 12:[56,60,61,65] (moves 10, could 2)',
  'k-gig:gg-tune': 'gigDrills.ts — 41 takes; e.g. k-gig-9#0 key 8: L 10:[45,50,51,55] -> 12:[56,60,61,65] (moves 10, could 2)',
  'k-gospel:gs-1625': 'soulStyles.ts genSoulPiano — 8 takes; e.g. k-gospel-8#1 key 3: R 4:[54,57,60,64] -> 6:[64,67,70,73] (moves 10, could 2)',
  'k-gospel:gs-rock': 'soulStyles.ts genSoulPiano — 36 takes; e.g. k-gospel-2#0 key 0: R 14:[72,77,81] -> 16:[67,72,76] (moves 5, could 2)',
  'k-gospel:gs-trit': 'soulStyles.ts genSoulPiano — 3 takes; e.g. k-gospel-10#0 key 3: R 4:[53,55,58,62] -> 6:[63,66,69,73] (moves 11, could 2)',
  'k-harm:hm-shared': 'headDrills.ts genHarm — 26 takes; e.g. k-harm-8#0 key 0: L 10:[38,48] -> 12:[43,57] (moves 9, could 3)',
  'k-harrisline:hl-upbeat': 'harrisLineDrills.ts — 24 takes; e.g. k-harrisline-8#0 key 0: L 3.5:[50,60] -> 5.5:[43,53] (moves 7, could 5)',
  'k-impro:im-p1r1': 'improv drills — 6 takes; e.g. k-impro-4#1 key 0: L 32:[38,48,53] -> 36:[43,53,59] (moves 6, could 2)',
  'k-impro:im-p2r1': 'improv drills — 6 takes; e.g. k-impro-7#1 key 0: L 32:[38,48,53] -> 36:[43,53,59] (moves 6, could 2)',
  'k-impro:im-p2r2': 'improv drills — 6 takes; e.g. k-impro-5#1 key 0: L 32:[38,48,53] -> 36:[43,53,59] (moves 6, could 2)',
  'k-indep:ind-dyn': 'indepDrills.ts — 48 takes; e.g. k-indep-7#0 key 0: L 3:[36,40,43] -> 4:[41,45,48] (moves 5, could 4)',
  'k-lh:lh-bp3': 'soloPianoDrills.ts — 3 takes; e.g. k-lh-3#2 key 0: L 2:[38,52,53] -> 4:[31,45,47] (moves 7, could 5)',
  'k-organ:org-inner': 'colorDrills.ts genColor — 12 takes; e.g. k-organ-3#0 key 0: R 6:[56,57,67] -> 8:[56,65,72] (moves 8, could 3)',
  'k-organ:org-stab': 'colorDrills.ts genColor — 2 takes; e.g. k-organ-8#0 key 0: R 1.5:[58,64] -> 4:[63,69] (moves 5, could 2)',
  'k-organ:org-texture': 'colorDrills.ts genColor — 2 takes; e.g. k-organ-5#0 key 0: R 0:[58,64] -> 4:[63,69] (moves 5, could 2)',
  'k-organ:org-walk': 'colorDrills.ts genColor — 8 takes; e.g. k-organ-1#0 key 5: R 36:[60,62,68] -> 40:[63,67,69] (moves 5, could 3)',
  'k-reharm:rh-altered': 'generate.ts genReharm / colorDrills.ts — 8 takes; e.g. k-reharm-1#0 key 2: L 0:[50,55] -> 2:[55,61] (moves 6, could 2)',
  'k-reharm:rh-approach': 'generate.ts genReharm / colorDrills.ts — 12 takes; e.g. k-reharm-14#0 key 0: R 0:[67,71,74,76] -> 3:[60,61,65,68] (moves 10, could 2)',
  'k-reharm:rh-ballad': 'generate.ts genReharm / colorDrills.ts — 22 takes; e.g. k-reharm-3#0 key 0: L 0:[36,51] -> 4:[45,60] (moves 9, could 3)',
  'k-reharm:rh-borrowed': 'generate.ts genReharm / colorDrills.ts — 24 takes; e.g. k-reharm-9#0 key 0: L 0:[36,47] -> 4:[44,55] (moves 8, could 4)',
  'k-reharm:rh-chains': 'generate.ts genReharm / colorDrills.ts — 23 takes; e.g. k-reharm-6#0 key 0: L 2:[45,55] -> 4:[38,48] (moves 7, could 5)',
  'k-reharm:rh-minor': 'generate.ts genReharm / colorDrills.ts — 7 takes; e.g. k-reharm-2#0 key 2: L 0:[50,55] -> 2:[55,61] (moves 6, could 2)',
  'k-reharm:rh-pedal': 'generate.ts genReharm / colorDrills.ts — 3 takes; e.g. k-reharm-8#1 key 9: L 4:[45,52] -> 8:[36,43] (moves 9, could 3)',
  'k-reharm:rh-reharm': 'generate.ts genReharm / colorDrills.ts — 40 takes; e.g. k-reharm-4#0 key 8: L 0:[44,55] -> 4:[36,46] (moves 9, could 3)',
  'k-reharm:rh-slip': 'generate.ts genReharm / colorDrills.ts — 1 takes; e.g. k-reharm-21#0 key 11: R 5.5:[66,71,76,80] -> 8:[55,60,65,69] (moves 11, could 2)',
  'k-reharm:rh-solo': 'generate.ts genReharm / colorDrills.ts — 16 takes; e.g. k-reharm-7#0 key 3: R 5.5:[58,64] -> 8:[63,68] (moves 5, could 2)',
  'k-sharm:hl-rl': "harmLadder.ts 'rl' — 71 takes; planned over the walk now, the rest range-forced: A / B on every degree inside the LH range A2–G4 (canonWave2) needs one register turn; e.g. k-sharm-62#0 key 1: L 1:[48,51,53,56] -> 2:[54,58,61,65] (moves 9, an octave lower 6 but below A2)",
  'k-sixdim:sd-form': 'generate.ts genSixDim — 4 takes; e.g. k-sixdim-9#0 key 1: L 4:[44,58] -> 20:[41,51] (moves 7, could 5) — the only two bars whose LH keeps the root under the drop, 16 beats apart',
  'k-sixdim:sd-forms': 'generate.ts genSixDim — 1 take; e.g. k-sixdim-10#2 key 2: L 30:[45,55] -> 38:[36,62] (moves 7, could 5) — root-under-drop bars 8 beats apart',
  'k-solo:sl-duo': 'generate.ts genKeysSolo — 24 takes; e.g. k-solo-11#0 key 0: L 44:[38,41,48] -> 46:[43,47,53] (moves 6, could 2)',
  'k-tex:tx-juggle': 'soloPianoDrills.ts — 36 takes; e.g. k-tex-20#0 key 0: L 36:[41,45,52] -> 38:[46,50,56] (moves 5, could 2)',
  'k-tex:tx-repq': 'soloPianoDrills.ts — 24 takes; e.g. k-tex-16#0 key 0: L 2:[45,48,55] -> 4:[50,53,60] (moves 5, could 2)',
  'k-tex:tx-shared': 'soloPianoDrills.ts — 12 takes; e.g. k-tex-14#1 key 0: L 10:[38,48] -> 12:[43,57] (moves 9, could 3)',
  'k-tex:tx-shell': 'soloPianoDrills.ts — 22 takes; e.g. k-tex-3#0 key 0: L 4:[45,49,55] -> 8:[50,53,60] (moves 5, could 2)',
  'k-tex:tx-stop': 'soloPianoDrills.ts — 24 takes; e.g. k-tex-15#0 key 0: L 2:[45,48,55] -> 4:[50,53,60] (moves 5, could 2)',
  'k-tex:tx-under1': 'soloPianoDrills.ts — 12 takes; e.g. k-tex-6#0 key 0: L 4:[45,49,55] -> 8:[50,53,60] (moves 5, could 2)',
  'k-tex:tx-under2': 'soloPianoDrills.ts — 12 takes; e.g. k-tex-6#1 key 0: L 4:[45,49,55] -> 8:[50,53,60] (moves 5, could 2)',
  'k-theory:tp-cliche': 'generate.ts genTheoryPlay — 2 takes; e.g. k-theory-5#2 key 2: R 4:[69,72,75,78] -> 8:[59,62,64,67] (moves 11, could 2)',
  'k-theory:tp-domcol': 'generate.ts genTheoryPlay — 8 takes; e.g. k-theory-3#0 key 2: L 0:[50,55] -> 4:[55,61] (moves 6, could 2)',
  'k-theory:tp-ust': 'generate.ts genTheoryPlay — 4 takes; e.g. k-theory-2#2 key 2: L 0:[50,55] -> 4:[55,61] (moves 6, could 2)',
  'k-tpair:tpk-comp': 'tpairDrills.ts — 15 takes; e.g. k-tpair-12#0 key 5: L 0:[43,53] -> 4:[36,46] (moves 7, could 5)',
  'k-tpair:tpk-spread': 'tpairDrills.ts — 6 takes; e.g. k-tpair-7#0 key 9: L 0:[38,45] -> 2:[48,55] (moves 10, could 2)',
  'k-tune:tn-drop2': 'headDrills.ts genTunePiano — 1 takes; e.g. k-tune-5#0 key 11: R 56:[51,54,59] -> 60:[54,57,64] (moves 5, could 2)',
  'k-tune:tn-melcomp': 'headDrills.ts genTunePiano — 35 takes; e.g. k-tune-6#0 key 1: L 50:[46,50,56] -> 52:[51,54,61] (moves 5, could 2)',
  'k-tune:tn-rh1': 'headDrills.ts genTunePiano — 41 takes; e.g. k-tune-7#0 key 0: L 32:[47,50,52,55] -> 36:[49,53,55,60] (moves 5, could 2)',
  'k-tune:tn-rh2': 'headDrills.ts genTunePiano — 24 takes; e.g. k-tune-8#0 key 9: L 120:[61,64,68,71] -> 124:[57,61,62,66] (moves 6, could 2)',
  'k-tune:tn-rhmel': 'headDrills.ts genTunePiano — 36 takes; e.g. k-tune-9#4 key 1: L 50:[46,50,56] -> 52:[51,54,61] (moves 5, could 2)',
  'k-tune:tn-rootless': 'headDrills.ts genTunePiano — 47 takes; e.g. k-tune-4#0 key 0: L 64:[45,48,52,55] -> 68:[51,55,56,60] (moves 7, could 2)',
  'k-tune:tn-shell': 'headDrills.ts genTunePiano — 32 takes; e.g. k-tune-3#0 key 1: L 50:[46,50,56] -> 52:[51,54,61] (moves 5, could 2)',
  'k-vl:vl-spread': 'voiceLeadDrills.ts — 34 takes; e.g. k-vl-7#0 key 0: R 0:[64,65,69] -> 4:[59,64,69] (moves 5, could 4)',
  'k-vocab:v-time': 'generate.ts genKeysVocab — 36 takes; e.g. k-vocab-10#3 key 0: L 1.5:[50,60,65] -> 4:[43,53,59] (moves 7, could 2)',
  'voicings:chart~open': 'generate.ts voicings / chartDrills.ts — 24 takes; e.g. voicings-16#0 key 0: L 0:[50,60] -> 4:[43,53] (moves 7, could 5)',
  'voicings:chart~shell': 'generate.ts voicings / chartDrills.ts — 1 takes; e.g. voicings-17#4 key 3: L 23.5:[43,46,52] -> 25.5:[41,51,56] (moves 5, could 2)',
  'voicings:chart~upper': 'generate.ts voicings / chartDrills.ts — 5 takes; e.g. voicings-16#3 key 6: L 16:[46,53] -> 24:[54,59] (moves 8, could 2) — across the 7♭9 whose ♭V triad leaves the LH its 3rd alone',
  'voicings:one-minute': 'generate.ts voicings / chartDrills.ts — 12 takes; e.g. voicings-5#2 key 0: L 2:[49,54,55,59] -> 4:[53,57,60,64] (moves 5, could 2)',
};
const PENDING_DOUBLE: Record<string, string> = {
  'g-brazil:gb-band': 'latinStyles.ts (guitar) — 24 takes; e.g. g-brazil-11#0 key 0: 25.5:[43,55,59,64]',
  'g-brazil:gb-vary': 'latinStyles.ts (guitar) — 24 takes; e.g. g-brazil-8#0 key 0: 17.5:[57,60,65,69]',
  'g-color:gop-dom': 'guitar colour drills — 4 takes; e.g. g-color-14#0 key 0: 16:[48,60,64,67]',
  'g-ctone:gct-free': 'guitar colour tones — 12 takes; e.g. g-ctone-6#0 key 0: 0:[53,57,60,65]',
  'g-ctx:cx-ending': 'ctxDrills.ts — 11 takes; e.g. g-ctx-10#0 key 0: 12:[55,60,64,69,72]',
  'g-ear:quality': 'guitarEar.ts — 12 takes; e.g. g-ear-8#2 key 0: 4:[45,52,57,61,64]',
  'g-harris:cm-expand': 'guitar Harris (harmLadder.ts) — 12 takes; e.g. g-harris-12#6 key 0: 4:[55,60,64,67]',
  'g-theory:tp-cliche': 'guitar theory play — 24 takes; e.g. g-theory-7#0 key 0: 0:[48,60,63,67]',
  'jazz:ust': 'generate.ts jazz — 60 takes; e.g. jazz-4#0 key 0: 2:[47,52,67,71,74]',
  'k-bebop:bb-compsolo': 'generate.ts genBebop — 36 takes; e.g. k-bebop-11#0 key 0: 0:[53,57,60,64,77]',
  'k-brazil:bz-band': 'latinStyles.ts genLatinPiano — 24 takes; e.g. k-brazil-13#0 key 0: 1.5:[45,53,57,60,64]',
  'k-brazil:bz-color': 'latinStyles.ts genLatinPiano — 12 takes; e.g. k-brazil-7#0 key 0: 0:[50,64,69,74,79]',
  'k-brazil:bz-vary': 'latinStyles.ts genLatinPiano — 24 takes; e.g. k-brazil-8#0 key 0: 1.5:[45,53,57,60,64]',
  'k-brazil:sb-ant': 'latinStyles.ts genLatinPiano — 24 takes; e.g. k-brazil-12#0 key 0: 3.75:[45,53,57,60,64]',
  'k-brazil:sb-band': 'latinStyles.ts genLatinPiano — 24 takes; e.g. k-brazil-14#0 key 0: 3.75:[45,53,57,60,64]',
  'k-ctone:ct-counter': 'colorDrills.ts genColor — 12 takes; e.g. k-ctone-6#0 key 0: 0:[48,64,67,72]',
  'k-ctone:ct-free': 'colorDrills.ts genColor — 12 takes; e.g. k-ctone-7#0 key 0: 0:[41,67,69,72,76,77]',
  'k-ctone:ct-phrase': 'colorDrills.ts genColor — 12 takes; e.g. k-ctone-5#0 key 0: 0:[41,67,69,72,76,77]',
  'k-ctx:cx-ballad': 'ctxDrills.ts — 24 takes; e.g. k-ctx-13#0 key 0: 0:[36,52,64,67,71,74]',
  'k-ear:harmonise': 'generate.ts genKeysEar — 12 takes; e.g. k-ear-7#0 key 0: 16:[41,60,65,69]',
  'k-ear:prog-blues': 'generate.ts genKeysEar — 12 takes; e.g. k-ear-15#1 key 0: 68:[42,54,57,60,63]',
  'k-ear:prog-secinv': 'generate.ts genKeysEar — 12 takes; e.g. k-ear-12#0 key 0: 32:[48,59,60,64,67]',
  'k-gig:gg-b2h': 'gigDrills.ts — 36 takes; e.g. k-gig-6#0 key 0: 0:[36,52,64,67,71,74]',
  'k-gig:gg-brh': 'gigDrills.ts — 24 takes; e.g. k-gig-4#0 key 0: 22:[39,66,69,72,75]',
  'k-gig:gg-intro': 'gigDrills.ts — 12 takes; e.g. k-gig-7#1 key 0: 0:[38,53,65,69,72,76]',
  'k-gig:gg-tune': 'gigDrills.ts — 72 takes; e.g. k-gig-9#1 key 0: 0:[48,52,58,76]',
  'k-harm:hm-borrow': 'headDrills.ts genHarm — 60 takes; e.g. k-harm-11#0 key 0: 0:[48,67,69,72,76]',
  'k-harm:hm-close': 'headDrills.ts genHarm — 48 takes; an inner RH voice no longer doubles the bass or the melody (part 2); left: the melody note on the pitch class of the bass',
  'k-harm:hm-drop2': 'headDrills.ts genHarm — 156 takes; an inner RH voice no longer doubles the bass or the melody (part 2); left: the melody note on the pitch class of the bass',
  'k-harm:hm-drop3': 'headDrills.ts genHarm — 167 takes; an inner RH voice no longer doubles the bass or the melody (part 2); left: the melody note on the pitch class of the bass',
  'k-harm:hm-peaks': 'headDrills.ts genHarm — 12 takes; e.g. k-harm-12#0 key 0: 2:[45,76,79,81,84]',
  'k-harm:hm-shell': 'headDrills.ts genHarm — 84 takes; e.g. k-harm-2#0 key 0: 0:[48,52,59,76]',
  'k-harm:hm-sixdim': 'headDrills.ts genHarm — 60 takes; an inner RH voice no longer doubles the bass or the melody (part 2); left: the melody note on the pitch class of the bass',
  'k-harm:hm-sixdrop2': 'headDrills.ts genHarm — 60 takes; an inner RH voice no longer doubles the bass or the melody (part 2); left: the melody note on the pitch class of the bass',
  'k-harm:hm-triad': 'headDrills.ts genHarm — 48 takes; an inner RH voice no longer doubles the bass or the melody (part 2); left: the melody note on the pitch class of the bass',
  'k-indep:ind-dyn': 'indepDrills.ts — 48 takes; e.g. k-indep-7#0 key 0: 0:[36,40,43,60]',
  'k-mediant:md-coltrane': 'colorDrills.ts genColor — 12 takes; e.g. k-mediant-6#0 key 0: 8:[40,66,68,71,75,76]',
  'k-mediant:md-sev': 'colorDrills.ts genColor — 12 takes; e.g. k-mediant-5#0 key 0: 0:[48,55,60,64,71]',
  'k-organ:org-hold': 'colorDrills.ts genColor — 12 takes; e.g. k-organ-10#0 key 0: 0:[36,64,70,72]',
  'k-organ:org-inner': 'colorDrills.ts genColor — 12 takes; e.g. k-organ-3#0 key 0: 0:[36,59,60,67]',
  'k-organ:org-legato': 'colorDrills.ts genColor — 12 takes; e.g. k-organ-9#0 key 0: 0:[36,64,67,72]',
  'k-pedal:kped-half': 'keysPop.ts — 36 takes; e.g. k-pedal-3#0 key 0: 0:[36,48,67,72,76]',
  'k-reharm:rh-altered': 'generate.ts genReharm / colorDrills.ts — 36 takes; e.g. k-reharm-1#1 key 0: 2:[53,59,65,68,73]',
  'k-reharm:rh-ballad': 'generate.ts genReharm / colorDrills.ts — 24 takes; e.g. k-reharm-3#0 key 0: 4:[45,60,67,71,72,76]',
  'k-reharm:rh-borrowed': 'generate.ts genReharm / colorDrills.ts — 24 takes; e.g. k-reharm-9#0 key 0: 0:[36,47,62,64,67,71]',
  'k-reharm:rh-chains': 'generate.ts genReharm / colorDrills.ts — 24 takes; e.g. k-reharm-6#0 key 0: 0:[40,50,62,66,67,71]',
  'k-reharm:rh-dev': 'generate.ts genReharm / colorDrills.ts — 36 takes; e.g. k-reharm-23#2 key 0: 4:[49,67,70,73,76]',
  'k-reharm:rh-mi': 'generate.ts genReharm / colorDrills.ts — 96 takes; e.g. k-reharm-11#0 key 0: 0:[48,64,67,72]',
  'k-reharm:rh-minor': 'generate.ts genReharm / colorDrills.ts — 24 takes; e.g. k-reharm-2#0 key 0: 2:[53,59,63,68,71]',
  'k-reharm:rh-modal': 'generate.ts genReharm / colorDrills.ts — 24 takes; e.g. k-reharm-5#0 key 0: 0:[36,43,60,65,70]',
  'k-reharm:rh-pedal': 'generate.ts genReharm / colorDrills.ts — 24 takes; e.g. k-reharm-8#0 key 0: 0:[36,43,62,67,71]',
  'k-reharm:rh-pedalpt': 'generate.ts genReharm / colorDrills.ts — 12 takes; e.g. k-reharm-12#1 key 0: 0:[48,64,67,72]',
  'k-reharm:rh-planing': 'generate.ts genReharm / colorDrills.ts — 12 takes; e.g. k-reharm-10#0 key 0: 0:[38,50,55,60,65,69]',
  'k-reharm:rh-reharm': 'generate.ts genReharm / colorDrills.ts — 48 takes; e.g. k-reharm-4#0 key 0: 0:[36,47,62,64,67,71]',
  'k-sixdim:sd-aux': 'generate.ts genSixDim — 24 takes; e.g. k-sixdim-11#0 key 0: 0:[36,60,64,67,69]',
  'k-sixdim:sd-m6keys': 'generate.ts genSixDim — 24 takes; e.g. k-sixdim-13#0 key 0: 0:[36,63,67,69,72]',
  'k-sixdim:sd-oblique': 'generate.ts genSixDim — 24 takes; e.g. k-sixdim-3#0 key 0: 0:[36,55,57,60]',
  'k-tex:tx-closed': 'soloPianoDrills.ts — 24 takes; e.g. k-tex-10#0 key 0: 0:[64,67,71,72,76]',
  'k-tex:tx-juggle': 'soloPianoDrills.ts — 36 takes; e.g. k-tex-20#0 key 0: 32:[36,47,52,76]',
  'k-tex:tx-repq': 'soloPianoDrills.ts — 15 takes; e.g. k-tex-16#0 key 0: 2:[45,48,55,84]',
  'k-tex:tx-shell': 'soloPianoDrills.ts — 24 takes; e.g. k-tex-3#0 key 0: 0:[36,47,52,76]',
  'k-tex:tx-stop': 'soloPianoDrills.ts — 15 takes; e.g. k-tex-15#0 key 0: 2:[45,48,55,84]',
  'k-tex:tx-under1': 'soloPianoDrills.ts — 12 takes; e.g. k-tex-6#0 key 0: 0:[36,47,52,74,76]',
  'k-tex:tx-under2': 'soloPianoDrills.ts — 12 takes; e.g. k-tex-6#1 key 0: 0:[36,47,52,67,74,76]',
  'k-theory:tp-cliche': 'generate.ts genTheoryPlay — 48 takes; e.g. k-theory-5#0 key 0: 0:[36,72,75,79]',
  'k-theory:tp-domcol': 'generate.ts genTheoryPlay — 36 takes; e.g. k-theory-3#0 key 0: 8:[52,59,67,71,74]',
  'k-theory:tp-ust': 'generate.ts genTheoryPlay — 36 takes; e.g. k-theory-2#0 key 0: 0:[52,59,67,71,74]',
  'k-tpair:tpk-block': 'tpairDrills.ts — 36 takes; e.g. k-tpair-10#0 key 0: 0:[51,55,58,63]',
  'k-tpair:tpk-close': 'tpairDrills.ts — 36 takes; e.g. k-tpair-3#0 key 0: 0:[36,46,63,67,70]',
  'k-tpair:tpk-comp': 'tpairDrills.ts — 36 takes; e.g. k-tpair-12#0 key 0: 0:[38,48,65,69,72]',
  'k-tune:tn-melcomp': 'headDrills.ts genTunePiano — 84 takes; e.g. k-tune-6#0 key 0: 0:[48,52,59,76]',
  'k-tune:tn-rhmel': 'headDrills.ts genTunePiano — 84 takes; e.g. k-tune-9#4 key 0: 0:[48,52,59,76]',
  'k-vl:vl-bass': 'voiceLeadDrills.ts — 60 takes; e.g. k-vl-2#0 key 0: 0:[48,60,64,67]',
  'k-vl:vl-melody': 'voiceLeadDrills.ts — 48 takes; e.g. k-vl-8#0 key 0: 0:[50,69,72,74,77]',
};

// ───────────────────────── the sweep ─────────────────────────
interface Item { id: string; key: string; spec: DrillSpec }
/** The tag / ledger key of a spec: family:kind, with chart kinds reduced to their voicing. */
export function itemKey(s: { family: string; kind: string }): string {
  if (s.kind.startsWith('chart~')) return `${s.family}:chart~${s.kind.split('~')[2]}`;
  if (s.kind.startsWith('cad~')) return `${s.family}:cad~${s.kind.split('~').slice(-1)[0]}`;
  return `${s.family}:${s.kind}`;
}
function tagOf(s: { family: string; kind: string }): Tag {
  const v = s.kind.startsWith('chart~') ? `chart:${s.kind.split('~')[2]}` : s.kind.startsWith('cad~') ? `cad:${s.kind.split('~').slice(-1)[0]}` : '';
  return { ...TAGS[s.family], ...(v ? TAGS[v] : {}), ...TAGS[`${s.family}:${s.kind}`], ...TAGS[itemKey(s)] };
}
function items(): Item[] {
  const fams = [...catalog(), ...(guitarCatalog() as unknown as ReturnType<typeof catalog>)];
  const out: Item[] = [];
  // drums: the pitches are kit voices (GM notes), not harmony
  for (const f of fams.filter((x) => !x.id.startsWith('d-'))) for (const l of f.levels) l.specs.forEach((s, si) => out.push({ id: `${l.id}#${si}`, key: itemKey(s), spec: s as DrillSpec }));
  return out;
}
const isProgression = (d: Drill) => onsets(d.notes).filter((e) => pcCount(e.ps) >= 3).length >= 2;
const gen = (s: DrillSpec, key: number): Drill | null => {
  try {
    return generate({ ...s, key });
  } catch {
    return null;
  }
};
const fmt = (e: Ev) => `${e.beat}:[${e.ps.join(',')}]`;

interface Found { leap: Map<string, string[]>; dbl: Map<string, string[]>; lt: Map<string, string[]>; iiV: string[]; dom13: string[] }
let FOUND: Found | null = null;
function sweep(): Found {
  if (FOUND) return FOUND;
  const leap = new Map<string, string[]>();
  const dbl = new Map<string, string[]>();
  const lt = new Map<string, string[]>();
  const iiV = new Set<string>();
  const dom13 = new Set<string>();
  const add = (m: Map<string, string[]>, k: string, x: string) => (m.get(k) ?? m.set(k, []).get(k)!).push(x);
  const seenChart = new Set<string>();
  const only = process.env.VL_ONLY ? new RegExp(process.env.VL_ONLY) : null;
  for (const it of items()) {
    if (only && !only.test(it.key)) continue;
    const d0 = gen(it.spec, 0);
    if (!d0 || !isProgression(d0)) continue;
    const tag = tagOf(it.spec);
    for (let key = 0; key < 12; key++) {
      const d = key === 0 ? d0 : gen(it.spec, key);
      if (!d) continue;
      if (!tag.leap) {
        const ls = leaps(d.notes, { allVoices: ROOTLESS.test(it.spec.kind) || !!tag.forms, melodyTop: !!tag.melody, forms: !!tag.forms });
        if (ls.length) add(leap, it.key, `${it.id} key ${key}: ${ls[0].hand} ${fmt(ls[0].from)} -> ${fmt(ls[0].to)} (moves ${ls[0].move}, could ${Math.max(2, ls[0].opt)}) ×${ls.length}`);
      }
      if (!tag.doubles) {
        const ds = doublings(d.notes);
        if (ds.length) add(dbl, it.key, `${it.id} key ${key}: ${fmt(ds[0])} ×${ds.length}`);
      } else if (tag.doubles === CLASSICAL_DBL) {
        const tonic = d.tonic?.key ?? key;
        const ls = ltDoublings(d.notes, tonic);
        if (ls.length) add(lt, it.key, `${it.id} key ${key}: ${fmt(ls[0])} ×${ls.length}`);
      }
      // ii–V(–I) qualities on the drill's own chart line
      if (d.chart?.length) {
        const text = d.chart.join(' | ');
        if (seenChart.has(text)) continue;
        seenChart.add(text);
        let cs;
        try {
          cs = parseChart(text, d.meter || 4).chords;
        } catch {
          continue;
        }
        for (let i = 0; i + 2 < cs.length; i++) {
          const [ii, V, I] = [cs[i], cs[i + 1], cs[i + 2]];
          if (mod(V.root - ii.root) !== 5 || mod(I.root - V.root) !== 5) continue;
          const rV = roles(V);
          const rii = roles(ii);
          if (!rV.dom || rii.third !== 3 || rii.seventh !== 10) continue;
          const rI = roles(I);
          // a chain (iii–VI–ii–V): the "target" that goes on as the ii of the next ii–V is no goal
          const nx = cs[i + 3];
          if (nx && mod(nx.root - I.root) === 5 && roles(nx).dom) continue;
          const minorTarget = rI.third === 3;
          const halfDim = rii.fifth === 6;
          if (minorTarget !== halfDim && !(it.key in IIV_EXEMPT) && !Object.keys(IIV_EXEMPT).some((x) => x.startsWith('cad:') && it.spec.kind.includes(x.slice(4)))) iiV.add(`${it.key} ${it.id}: ${ii.sym} ${V.sym} ${I.sym} (${minorTarget ? 'minor target wants iiø7' : 'major target wants iim7'})`);
          if (minorTarget && V.iv.includes(21) && !V.iv.includes(20)) dom13.add(`${it.key} ${it.id}: ${V.sym} into ${I.sym}`);
        }
      }
    }
  }
  FOUND = { leap, dbl, lt, iiV: [...iiV], dom13: [...dom13] };
  const rep = process.env.VL_REPORT;
  if (rep) {
    const dump = (name: string, m: Map<string, string[]>) => [...m.entries()].sort().map(([k, xs]) => `${name}\t${k}\t${xs.length}\t${xs[0]}`);
    writeFileSync(rep, [...dump('LEAP', leap), ...dump('DOUBLE', dbl), ...dump('LT', lt), ...FOUND.iiV.map((x) => `IIV\t${x}`), ...FOUND.dom13.map((x) => `DOM13\t${x}`)].join('\n'));
  }
  return FOUND;
}

describe('the measure', () => {
  it('a shell ii–V with the 3 / 7 jumping a 4th leaps; the 7 → 3 alternation does not; the root is free', () => {
    const L = (beat: number, ps: number[]) => ps.map((pitch) => ({ pitch, beat, hand: 'L' }));
    // D F C -> G B F (parallel root-3-7): F→B and C→F leap; D F C -> G F B: F held, C→B
    expect(leaps([...L(0, [50, 53, 60]), ...L(2, [55, 59, 65])], { allVoices: false, melodyTop: false })).toHaveLength(1);
    expect(leaps([...L(0, [50, 53, 60]), ...L(2, [43, 53, 59])], { allVoices: false, melodyTop: false })).toHaveLength(0);
    // rootless C△ A (E G B D) -> Am7 B (G B C E): 3rds only, tolerated
    expect(leaps([...L(0, [52, 55, 59, 62]), ...L(2, [55, 59, 60, 64])], { allVoices: true, melodyTop: false })).toHaveLength(0);
  });
  it('doubling and the leading tone', () => {
    expect(doublings([{ pitch: 52, beat: 0 }, { pitch: 59, beat: 0 }, { pitch: 64, beat: 0 }, { pitch: 67, beat: 0 }])).toHaveLength(1);
    expect(ltDoublings([{ pitch: 43, beat: 0 }, { pitch: 59, beat: 0 }, { pitch: 62, beat: 0 }, { pitch: 71, beat: 0 }], 0)).toHaveLength(1);
  });
  it('the pop / gospel tier rule: a triad doubles its LH root only at T0–T2 (contentTier); from T3 the 9 replaces it', () => {
    const gospel = catalog().find((f) => f.id === 'k-gospel')!;
    for (const l of gospel.levels) {
      const doubled = l.specs.some((sp) => GOSPEL_DOUBLED_ROOT_KINDS.has(sp.kind));
      const tier = contentTier(l.id)!;
      expect(doubled ? tier <= 2 : tier > 2, `${l.id} tier ${tier}`).toBe(true);
    }
    // k-gospel-5 (T3) in C: the closing C over C plays D–E–G / E–G–D, never a C in the right hand
    const d = generate({ ...gospel.levels[4].specs[0], key: 0 } as DrillSpec);
    const last = Math.max(...d.notes.map((n) => n.beat));
    expect(d.notes.filter((n) => n.beat === last && n.hand === 'R').map((n) => n.pitch % 12).sort((a, b) => a - b)).toEqual([2, 4, 7]);
  });
  it('the same tier rule for slash triads (owner 2026-12-07): from T3 the RH never repeats the slash bass — the 3rd becomes the 9, the 5th the 6', () => {
    const gospel = catalog().find((f) => f.id === 'k-gospel')!;
    for (const id of ['k-gospel-5', 'k-gospel-9']) {
      const l = gospel.levels.find((x) => x.id === id)!;
      expect(contentTier(id)!, id).toBeGreaterThan(2);
      for (const sp of l.specs)
        for (let key = 0; key < 12; key++) {
          const d = generate({ ...sp, key } as DrillSpec);
          for (const e of onsets(d.notes.filter((n) => n.hand === 'L'))) {
            const rh = d.notes.filter((n) => n.hand === 'R' && Math.abs(n.beat - e.beat) < 1e-6).map((n) => mod(n.pitch));
            expect(rh, `${id} ${sp.kind} key ${key} beat ${e.beat}`).not.toContain(mod(e.ps[0]));
          }
        }
    }
    // C: the walk-up's B♭/D is B♭–C–F, C/E is C–D–G; the I/5 after ♯iv°7 is C6/G (A–C–E over G)
    const at = (d: Drill, beat: number) => d.notes.filter((n) => n.hand === 'R' && n.beat === beat).map((n) => mod(n.pitch)).sort((a, b) => a - b);
    const walk = generate({ ...gospel.levels.find((x) => x.id === 'k-gospel-5')!.specs[0], key: 0 } as DrillSpec);
    expect([at(walk, 2), at(walk, 3)]).toEqual([[0, 5, 10], [0, 2, 7]]);
    const dim = generate({ ...gospel.levels.find((x) => x.id === 'k-gospel-9')!.specs[0], key: 0 } as DrillSpec);
    expect(at(dim, 8)).toEqual([0, 4, 9]);
  });
});

describe('voice-leading sweep (owner 2026-12-07): every progression drill, 12 keys', () => {
  it('no leaps beyond the tagged and pending generators; no stale pending entry', () => {
    const f = sweep();
    const unexpected = [...f.leap.entries()].filter(([k]) => !(k in PENDING_LEAP)).map(([k, xs]) => `${k} (${xs.length}): ${xs[0]}`);
    expect(unexpected).toEqual([]);
    expect(Object.keys(PENDING_LEAP).filter((k) => !f.leap.has(k))).toEqual([]);
  }, 1_200_000);
  it('no doubled pitch class in a voicing beyond the tagged and pending generators; classical textures never double the leading tone', () => {
    const f = sweep();
    const unexpected = [...f.dbl.entries()].filter(([k]) => !(k in PENDING_DOUBLE)).map(([k, xs]) => `${k} (${xs.length}): ${xs[0]}`);
    expect(unexpected).toEqual([]);
    expect(Object.keys(PENDING_DOUBLE).filter((k) => !f.dbl.has(k))).toEqual([]);
    expect([...f.lt.entries()].map(([k, xs]) => `${k}: ${xs[0]}`)).toEqual([]);
  }, 1_200_000);
  it('ii–V–I: a minor target takes iiø7, a major target iim7', () => {
    expect(sweep().iiV).toEqual([]);
  }, 1_200_000);
});
