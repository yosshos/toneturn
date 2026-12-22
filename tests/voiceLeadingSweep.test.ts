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
//  - Whole-form shells (a tune item, a chart of a standard): a register change (a leap) is allowed ONLY on the first chord of a phrase
//    (a section's first bar and every 4th bar after it; owner 2026-12-18), never inside one; the low interval limits stay hard.
//  - Melody-led drills (a harmonised tune, chord melody, block-chord melody) leave the right hand's top note free: the
//    melody leads, the voicing follows it. Drills that leap on purpose are tagged in TAGS, each with its reason.
//  - Forms / positions drills (tag `forms`: A then B, every inversion, 1-3-7 then 1-7-3) change shape on purpose; there
//    every voice counts and only a register jump leaps — the same shape an octave up / down would move a 3rd less.
//  - Doubling: no onset (both hands together) sounds one pitch class twice, unless the drill is tagged (classical
//    4-part / triad textures double the root by rule — but never the leading tone, checked; stride / octave bass,
//    octave melody / locked hands, explicit octave drills).
//  - Two hands (owner 2026-12-18), strict, for the RH rungs over an LH pattern (SPEC-LH-FOUNDATIONS v0.2, spec.rung):
//    no RH note sounds a pitch class an LH note sounds while it lasts (struck together or held), whatever the source's
//    tag (a stride's octave bass doubles inside the LH only). The RH completes the LH voicing (rhRung.ts rhOrder).
// PENDING lists what the sweep still finds, generator by generator (to fix, or for the owner to decide): an entry that
// stops failing must be removed, and anything not listed fails.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { writeFileSync } from 'fs';
import { catalog, generate, NINE_KINDS } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { parseChart } from '../src/engine/charts';
import { phraseStartBars } from '../src/engine/drills/chartDrills';
import { roles } from '../src/engine/voicing/build';
import { HEADS } from '../src/content/heads';
import { decodeHead, phraseOpenAt } from '../src/engine/drills/headDrills';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import { lowIntervalsOk } from '../src/engine/drills/voicePlan';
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
export function leaps(notes: { pitch: number; beat: number; hand?: string }[], o: { allVoices: boolean; melodyTop: boolean; forms?: boolean; /** A left-hand register change may land here (a phrase opens: owner 2026-12-18). */ openAt?: (beat: number) => boolean }): Leap[] {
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
      if (hand === 'L' && o.openAt?.(evs[i].beat)) continue;
      if (o.forms ? move - opt >= 3 : move > opt) out.push({ hand, from: evs[i - 1], to: evs[i], move, opt });
    }
  }
  return out;
}
/** Onsets (both hands) that sound a pitch class twice. */
export const doublings = (notes: { pitch: number; beat: number }[]): Ev[] => onsets(notes).filter((e) => pcCount(e.ps) >= 3 && pcCount(e.ps) < e.ps.length);
/** Owner 2026-12-18: the RH notes that sound a pitch class an LH note sounds while the RH note lasts (two hands, strict). */
export const crossHand = (notes: { pitch: number; beat: number; dur: number; hand?: string }[]) =>
  notes.filter((r) => r.hand === 'R' && notes.some((l) => l.hand === 'L' && l.beat < r.beat + r.dur - 1e-6 && l.beat + l.dur > r.beat + 1e-6 && mod(l.pitch) === mod(r.pitch)));
/** Onsets that double the leading tone of the key (in a chord holding it with the dominant's root: V, V7, vii°). */
/** A doubling of the bass's or the melody's pitch class only (Tag.outer). */
export const outerOnly = (e: Ev): boolean => {
  const lo = e.ps[0];
  const hi = e.ps[e.ps.length - 1];
  const by = new Map<number, number[]>();
  for (const p of e.ps) (by.get(mod(p)) ?? by.set(mod(p), []).get(mod(p))!).push(p);
  return [...by.values()].every((xs) => xs.length === 1 || (xs.length === 2 && (xs.includes(lo) || xs.includes(hi))));
};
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
/**
 * `outer`: the only doubling allowed is of an OUTER voice — the bass's or the melody's pitch class sounding once more
 * inside the voicing (each pitch class at most twice; one copy the lowest or the highest note) — where the drill's
 * voicing type requires the note (a 4-way block under the melody over the root: close / drop 2 / drop 3 / 6th-dim, the
 * shell's guide tones), graded as that shape (voiceLead.classify). Any other doubling still fails.
 */
type Tag = { leap?: string; melody?: string; doubles?: string; forms?: string; outer?: string };
/** Keys: a family, `family:kind`, or `chart:<voicing>` / `cad:<voicing>` (every chart / guitar-cadence drill in it). */
const STRIDE = 'stride / walking left hand: the bass leaps by design and the off-beat chord follows the bass (owner 2026-12-07 exception)';
const STRIDE_DBL = 'stride / octave bass: the bass note is doubled at the octave, or sounds again in the chord, by definition';
const SHAPE = 'a fixed shape moved whole (planing), as the sources define the voicing';
const INV = 'inversions / positions drill: it goes through every position of the chord on purpose';
const BLOCK_MEL = 'block-chord melody: every voice moves with the melody note on top (Barry Harris / Shearing block harmonization)';
const GTR_MEL = 'chord melody on the guitar: the grip hangs under the melody note on top and follows it';
const OPEN_GTR = 'open / barre / CAGED guitar shapes: the standard grips double strings by construction and the shapes are the content';
const CLASSICAL_DBL = 'classical 4-part / triad texture: the root is doubled by rule (the leading tone never — checked)';
const PIECE = 'a repertoire piece as written';
const BLOCK_OUTER = 'the 4-way block under the melody (close / drop 2 / drop 3 / 6th-dim, or the triad) is the voicing type graded (voiceLead.classify: four different notes, the melody on top) and the LH plays the root under it: the root, or the melody, sounds once more by definition';
const SHELL_OUTER = 'the shell under the melody keeps both guide tones (graded as the shell type); a melody on the 3rd or 7th sounds that tone once more';
const MELODY_OUTER = 'a melody / solo line over the comping: a line note may be a tone of the voicing under it (the line leads); the voicing itself never doubles — any doubling but of the bass or the melody pitch class still fails';
const LOCKED = 'locked hands: the melody doubled an octave below by definition (Shearing)';
const LINE_CLICHE = 'line cliché: the moving voice starts on the root over the held bass (Cm – Cm(maj7) – Cm7 – Cm6), the device taught';
const PEDAL_PT = 'a pedal point: the chords / stacks move over a held bass (oblique motion), so a passing chord may hold the pedal note too (as sd-oblique)';
const HELD_TOP = 'a common tone held on top through the changes (the held voice is the exercise): over its own root it sounds once more; any other doubling still fails';
const OCT_BASS = 'octave bass (owner 2026-12-07 exception): the LH root doubled at the octave by definition; the RH triad takes the 9 / 6 for the bass (generate.ts NINE, above T2)';
const SHARED = 'Siskind shared-hands voicings (his four rules under a fixed melody, his hand split): the plan takes, among his candidates, the path with the fewest leaps in either hand (soloPiano.sharedHandLeaps, owner 2026-12-08); a leap left is one none of his candidates avoids';
const UNDER_MEL = 'two notes under the melody in one hand (within the octave under it, Siskind): the inner notes nearest the ones before are taken, and where the melody itself leaps a 5th or 6th they move with the tune';
const POP_T2 = 'pop triad over its LH root at T0–T2 (owner 2026-12-07): the doubled root is allowed at the beginner tiers only (checked against contentTier in this file)';
/** Tagged POP_T2: every level of these kinds is at T0–T2 (checked in "the measure"). */
const POP_T2_KINDS = ['k-vl:vl-bass'];
/** Kinds whose generator applies the 9 rule itself (every level above T2, checked in "the measure"). */
const ADD9_KINDS = ['k-reharm:rh-mi'];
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
  'k-reharm:rh-planing': { leap: 'planing: the same shape moved in parallel is the device taught', doubles: 'planing over the bass: the same stack moves in parallel over a held bass (a pedal point), so a stack may hold the bass note' },
  'k-reharm:rh-planemel': { leap: 'planing under the melody: the same shape follows the melody in parallel (the device taught)' },
  // inversions, positions, octaves
  'k-sharm:hl-ti': { forms: INV },
  'k-sharm:hl-7i': { leap: INV },
  'k-sharm:hl-ot': { forms: 'open triads in all three inversions on every degree (the drop 2 of each close inversion): every position on purpose' },
  'k-sharm:hl-sh': { forms: 'shells 1-3-7 then 1-7-3 on every degree: both shell positions on purpose', leap: 'the LH-alone shells (k-sharm-66) keep the root from G2 to F♯3: the octave of roots wraps once in the left hand' },
  // SPEC-LH-FOUNDATIONS §4.1: the written grips on every degree / through ii–V–I (the grip is the content)
  'k-sharm:hl-10': { leap: 'tenths, then 1-7-10, in root position on every degree and through ii–V–I: the root is the bass by definition' },
  'k-sharm:hl-69': { leap: SHAPE },
  // SPEC-HARMONY-ORDER v0.2 §3.1 stage steps (Building chords): the grip is the lesson
  'k-sharm:hl-six': { leap: '6th chords through every inversion up and back, then the 6th shells 1-3-6 then 1-6-3 on I and IV: every position on purpose' },
  'k-sharm:hl-sus': { leap: 'sus shells 1-4-♭7 and 4-♭7-1 on V, then sus → V7 → Imaj7 as root shells: the root is the bass by definition' },
  'k-sharm:hl-ext': { leap: 'guide-tone grips 3-7-9 / 7-3-13 over the LH root, then the other forms 7-9-3 / 3-13-7: the second pass starts on the other form on purpose' },
  'k-sharm:hl-g69': { leap: SHAPE },
  'k-sharm:hl-alt': { leap: 'rootless ii–V–I with ♭9, ♯9, then alt on V, B form then A form: the next pass starts on the other form on purpose' },
  'k-sharm:hl-lyd': { leap: SHAPE },
  'k-sharm:hl-fill': { leap: SHAPE, doubles: 'filled octaves (PSJP-B): the RH octave doubles one chord tone by definition' },
  'k-sharm:locked': { doubles: LOCKED },
  'k-comp:cp-shell': { leap: 'shells 1-3-7 / 1-7-3 in the comp rhythms (k-comp-9): the grip moves whole, the nearer of its two forms' },
  'k-comp:cp-2hand': { leap: SHAPE },
  'k-sharm:hl-w2': { forms: "the owner's two-hand A then B on every degree: both forms of each chord in turn (A on the 3rd, B on the 7th)" },
  'k-sharm:hl-rl': { forms: 'rootless A then B on every degree: both forms of each chord in turn (A from the 3rd, B from the 7th)' },
  'k-sharm:cm-expand': { leap: "Echols's elevator: nine fixed floors (unison, 3rds … drop 2&4, double octave) climbed and come down, the voices expand and contract by definition", doubles: 'the elevator starts on a unison and passes the octave / double-octave floors: the doubling is the floor (Echols)' },
  'k-gospel:gs-plagal': { doubles: 'pop / gospel triad over its LH root at T0–T2 (k-gospel levels 1–4, contentTier 2): the doubled root is allowed at the beginner tiers only (owner 2026-12-07; checked against contentTier in this file)' },
  'k-gospel:gs-rock': { forms: 'rocking through the inversions (root position, 1st, 2nd, root an octave up and back) is the content: each position on purpose, the register continuous', doubles: 'pop / gospel triad over its LH root at T0–T2 (k-gospel levels 1–4, contentTier 2): the doubled root is allowed at the beginner tiers only (owner 2026-12-07; checked against contentTier in this file)' },
  'k-gospel:gs-minor': { doubles: 'pop / gospel triad over its LH root at T0–T2 (k-gospel levels 1–4, contentTier 2): the doubled root is allowed at the beginner tiers only (owner 2026-12-07; checked against contentTier in this file)' },
  'k-gospel:gs-68': { doubles: 'the gospel 12/8 left hand: an octave on 1 and 3 (PianoGroove, Tim Richards); the RH add9 holds no root (T6+)' },
  'k-gospel:gs-band': { doubles: 'the gospel 12/8 left hand: an octave on 1 and 3 (PianoGroove, Tim Richards); the RH add9 holds no root (T7)' },
  'k-gospel:gs-dim': { doubles: "op 1 is the octave-approach left hand (Pianote): the bass in octaves by definition; the RH never repeats the bass from T3 (the slash-triad test in 'the measure' checks both options)" },
  // owner 2026-12-08: from T3 the 6th chord over its root spreads (drop 2 / drop 3 / drop 2&4, no doubled root) — sd-aux
  // and sd-m6keys left this ledger. The oblique drill stays: a pedal held under the moving chords (a pedal point).
  // the guitar's Harris items: the same elevator (harmLadder.ts, one engine), the same line cliché
  'g-harris:cm-expand': { leap: "Echols's elevator (the piano's k-sharm cm-expand, one engine): nine fixed floors climbed and come down, the voices expand and contract by definition", doubles: 'the elevator starts on a unison and passes the octave / double-octave floors: the doubling is the floor (Echols)' },
  'g-theory:tp-cliche': { doubles: LINE_CLICHE },
  'k-sixdim:sd-oblique': { doubles: 'a pedal point (oblique motion over a held bass, Harris): the LH root (op 1 root and 5th) holds through the bar while the RH scale of chords passes over it, so a passing chord may hold the pedal note too' },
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
  'k-harm': { melody: 'a harmonized head: the melody on top leads' },
  'k-harm:hm-close': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-harm:hm-shell': { outer: SHELL_OUTER },
  'k-harm:hm-shared': { leap: SHARED },
  'k-vl:vl-spread': { forms: 'the spread voicing (LH 1–7, RH from the 3rd up: 3–5–9 / 3–13–9): the 3rd at the bottom of the RH is the shape, so over roots by 5ths the new 3rd comes from a tritone away and one voice moves a 4th; the register stays continuous (checked)' },
  'k-harm:hm-peaks': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-harm:hm-drop2': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-harm:hm-drop3': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-harm:hm-triad': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-harm:hm-sixdim': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-harm:hm-sixdrop2': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-harm:hm-borrow': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  'k-tex': { melody: 'a solo-piano texture: the melody on top leads' },
  'k-tex:tx-4vS': { leap: 'four-voice texture with the melody in the soprano: the voices move with the tune' },
  'k-tex:tx-4vA': { leap: 'four-voice texture with the melody in the alto: the voices move with the tune' },
  'k-tex:tx-4vT': { leap: 'four-voice texture with the melody in the tenor: the voices move with the tune' },
  'k-tex:tx-4vB': { leap: 'four-voice texture with the melody in the bass: the voices move with the tune' },
  'k-tex:tx-closed': { leap: BLOCK_MEL, doubles: LOCKED },
  'k-tpair:tpk-block': { doubles: LOCKED },
  // owner 2026-12-08: the pair over the LH root alone; a pair triad holding the root sounds the bass pitch class once more
  'k-tpair:tpk-close': { outer: 'triad pairs over the LH root alone (owner 2026-12-08): a pair triad holding the root (F–A–C over C) sounds the bass pitch class once more, accepted' },
  'k-tpair:tpk-comp': { outer: 'triad pairs over the LH root alone (owner 2026-12-08): a pair triad holding the root (F–A–C over C) sounds the bass pitch class once more, accepted' },
  // melody over the comping
  'k-tex:tx-shell': { outer: SHELL_OUTER },
  'k-tex:tx-under1': { outer: SHELL_OUTER },
  'k-tex:tx-under2': { outer: SHELL_OUTER, leap: UNDER_MEL },
  'k-tune:tn-melcomp': { outer: SHELL_OUTER },
  'k-tune:tn-rhmel': { outer: SHELL_OUTER },
  'k-gig:gg-tune': { outer: SHELL_OUTER },
  'k-tex:tx-juggle': { outer: MELODY_OUTER },
  'k-tex:tx-repq': { outer: MELODY_OUTER },
  'k-tex:tx-stop': { outer: MELODY_OUTER },
  'k-bebop:bb-compsolo': { outer: MELODY_OUTER },
  'k-ctone:ct-free': { outer: MELODY_OUTER },
  'k-ctone:ct-phrase': { outer: MELODY_OUTER },
  'k-indep:ind-dyn': { outer: MELODY_OUTER },
  'k-reharm:rh-dev': { outer: MELODY_OUTER },
  'k-gig:gg-brh': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
  // held voices, line clichés, pedal points
  'k-theory:tp-cliche': { doubles: LINE_CLICHE },
  'k-organ:org-inner': { doubles: LINE_CLICHE },
  'k-reharm:rh-modal': { doubles: PEDAL_PT },
  'k-reharm:rh-pedal': { doubles: PEDAL_PT },
  'k-reharm:rh-pedalpt': { doubles: PEDAL_PT },
  'k-organ:org-hold': { outer: HELD_TOP },
  'k-reharm:rh-mi': { outer: 'modal interchange above T2 (owner 2026-12-08): the major triads are add9s (the 9 for the doubled root); op 0 holds the tonic on top, so only the tonic over the tonic bass sounds once more (a held top voice)' },
  'k-mediant:md-sev': { outer: 'the drop 2 over the bass is the voicing type graded (vlPiano drop2, four different notes) and the LH plays the root under it: the root sounds once more by definition (as BLOCK_OUTER)' },
  'k-brazil:bz-color': { outer: 'the 4ths and 6/9 stacks the research gives (STYLE-BRAZIL §2.3: E–A–D–G over Dm7, 3–6–9 on I) over the bass: a stack holding the root sounds it once more' },
  'k-organ:org-legato': { outer: HELD_TOP },
  'k-mediant:md-coltrane': { outer: HELD_TOP },
  'k-ctone:ct-counter': { outer: HELD_TOP },
  'k-pedal:kped-half': { doubles: OCT_BASS },
  'k-vl:vl-bass': { doubles: POP_T2 },
  'k-vl:vl-melody': { leap: BLOCK_MEL, outer: BLOCK_OUTER },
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
  'arpeggios:blocked-7': { doubles: 'blocked 7th-chord arpeggio over two octaves (every inversion): the chord tones repeat by definition' },
  'jazz:blues-lick': { leap: 'a blues lick: the double stops are the line itself (a melody in 3rds / 4ths), not a voicing' },
  'jazz:locked': { doubles: 'locked hands: the melody doubled an octave below by definition (Shearing)' },
  // Touch · balance L5–L7 (owner 2026-12-22)
  'control:balance-locked': { doubles: LOCKED },
  'control:balance-over': { outer: MELODY_OUTER },
  'control:balance-block': { leap: 'two inversions of each chord by design: the top note moves while the harmony stays (ii–V–I, the root in the left hand)' },
  'control:balance-top': { doubles: 'parallel 6/3 chords under a scale, both hands alike (a touch exercise on plain triads, not a jazz voicing)' },
  'control:balance-piece': { leap: PIECE, doubles: PIECE },
  // classical 4-part / triad textures
  cadences: { doubles: CLASSICAL_DBL },
  // the classical left hand (accomp:clh:<cadence>, SPEC-PIANO-DEPTH §6) is the same cadence texture: with the right hand on the top voice the final tonic sounds its root twice (bass and top), by rule; the leading tone never (checked)
  'accomp:clh': { doubles: CLASSICAL_DBL },
  // block chords (the chordal accompaniment, clh figure 4) follow the bass line in root position, so over I–IV the bass moves a 4th and the chord moves with it (5 semitones where a smaller move would need an inversion, i.e. another bass); the voice-led motion of the cadence lives in the right hand's top voice. Every other figure is single notes.
  'accomp:clh:cadence-1': { leap: 'classical block chords follow the bass in root position (the chord moves with the bass over I–IV); the figure itself' },
  'accomp:clh:cadence-64': { leap: 'classical block chords follow the bass in root position (the chord moves with the bass over I–IV); the figure itself' },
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
/**
 * The composer's own ii–V–I triples (owner 2026-12-07 LEAD rule): a served tune's lead sheet is the repertoire, not a generated
 * progression, so a ii–V into a target of the other colour that the sheet itself writes (a m7 ii into a minor chord, or a
 * half-diminished ii into a major one) is judged against the sheet, not the rule. The set is kept PER HEAD and read from that
 * head's own chart, by the qualities of the three chords (the target as minor / major only, so a reharm that dresses the target,
 * Dm7 as a Dm Dm(maj7) Dm7 Dm6 cliché, still reads as the sheet's chord). It applies only to an item built on that head (a
 * tune or chord-melody item whose option names it): a generated progression, or another head's, is judged by the rule in full.
 */
const HEAD_FAMILIES = new Set(['k-tune', 'k-harm', 'g-tune', 'g-cmarr', 'g-cmel', 'g-solojazz']);
const triKey = (ii: { iv: number[] }, V: { iv: number[] }, minorTarget: boolean) => [ii.iv.join(','), V.iv.join(','), minorTarget ? 'min' : 'maj'].join('|');
const leadTriples = (): Map<string, Set<string>> => {
  const byHead = new Map<string, Set<string>>();
  for (const h of HEADS) {
    if (h.licence.kind === 'chart-only') continue;
    const cs = parseChart(h.chords, 4).chords;
    const set = new Set<string>();
    for (let i = 0; i + 2 < cs.length; i++) {
      const [ii, V, I] = [cs[i], cs[i + 1], cs[i + 2]];
      if (mod(V.root - ii.root) !== 5 || mod(I.root - V.root) !== 5) continue;
      const [rii, rV, rI] = [roles(ii), roles(V), roles(I)];
      if (!rV.dom || rii.third !== 3 || rii.seventh !== 10) continue;
      if ((rI.third === 3) !== (rii.fifth === 6)) set.add(triKey(ii, V, rI.third === 3)); // only what the sheet writes against the rule
    }
    byHead.set(h.id, set);
  }
  return byHead;
};
/** The head an item is built on (its option names it), or null: not a head item. */
const headOfItem = (spec: DrillSpec): string | null => {
  if (!HEAD_FAMILIES.has(spec.family) || spec.option === undefined) return null;
  try {
    return HEADS[decodeHead(spec.option).idx]?.id ?? null;
  } catch {
    return null;
  }
};

// ───────────────────────── what the sweep still finds ─────────────────────────
const PENDING_LEAP: Record<string, string> = {
  'k-pedal:kped-twice': 'keysPop.ts (SPEC-PEDAL P5.1) — 1 take; e.g. k-pedal-4#0 key 0: R 2:[60,64] -> 4:[65,69] (moves 5, could 3): the 3rd and 5th above the root, nearest the chord before, not the global optimum; to fix with the pedal voicing pass',
  'k-pedal:kped-twicebass': 'keysPop.ts (SPEC-PEDAL P5.2) — 1 take; e.g. k-pedal-5#0 key 0: R 2:[60,64] -> 4:[65,69] (moves 5, could 3): as kped-twice',
  'k-tex:tx-repq': 'soloPianoDrills.ts — 1 take; e.g. k-tex-16#1 key 7: L 0:[43,57] -> 4:[36,47] (moves 10, could 2)',
  'k-tex:tx-stop': 'soloPianoDrills.ts — 1 take; e.g. k-tex-15#1 key 7: L 0:[43,57] -> 4:[36,47] (moves 10, could 2)',
  'k-tex:tx-shared': 'soloPianoDrills.ts — 1 take; e.g. k-tex-14#0 key 2: L 2:[38,45,52] -> 8:[38,52,54] (moves 7, could 3)',
  'b-ext:shell37': 'bass chord shells — 24 takes; e.g. b-ext-9#0 key 0: R 1.5:[38,48,53] -> 4:[31,41,47] (moves 7, could 2)',
  'g-bebop:v-time': 'guitar bebop — 36 takes; e.g. g-bebop-12#3 key 0: R 1.5:[50,60,65] -> 4:[43,53,59] (moves 7, could 2)',
  'g-brazil:gb-ant': 'latinStyles.ts (guitar) — 5 takes; e.g. g-brazil-6#0 key 5: R 6.5:[52,56,60] -> 7.5:[60,64,69] (moves 9, could 4)',
  'g-brazil:gb-band': 'latinStyles.ts (guitar) — 9 takes; e.g. g-brazil-11#0 key 10: R 14.5:[62,67,72,77] -> 15.5:[48,58,63,67] (moves 10, could 2)',
  'g-brazil:gb-clave': 'latinStyles.ts (guitar) — 2 takes; e.g. g-brazil-5#0 key 10: R 14.5:[62,67,72,77] -> 16:[48,58,63,67] (moves 10, could 2)',
  'g-brazil:gb-f1': 'latinStyles.ts (guitar) — 1 take; e.g. g-brazil-4#0 key 10: R 14.5:[62,67,72,77] -> 16:[48,58,63,67] (moves 10, could 2)',
  'g-brazil:gb-vary': 'latinStyles.ts (guitar) — 8 takes; e.g. g-brazil-8#1 key 0: R 3.5:[50,53,60,64] -> 5.5:[45,59,63,67] (moves 6, could 2)',
  'g-brazil:gs-ant': 'latinStyles.ts (guitar) — 12 takes; e.g. g-brazil-10#0 key 9: R 5.5:[50,57,61] -> 5.75:[56,62,66] (moves 5, could 3)',
  'g-brazil:gs-band': 'latinStyles.ts (guitar) — 2 takes; e.g. g-brazil-11#2 key 9: R 5.5:[50,57,61] -> 5.75:[56,62,66] (moves 5, could 3)',
  'g-cadlib:cad~grip': 'cadenceLibrary.ts — 8 takes; e.g. g-cadlib-12#0 key 4: R 2:[47,54,57,63] -> 4:[52,59,63,68] (moves 6, could 2)',
  'g-cadlib:cad~rootless': 'cadenceLibrary.ts — 27 takes; e.g. g-cadlib-9#3 key 1: R 2:[49,56,60,65] -> 4:[54,58,61,65] (moves 5, could 2)',
  'g-cadlib:cad~shell': 'cadenceLibrary.ts — 1 take; e.g. g-cadlib-3#4 key 11: R 6:[51,55,61] -> 8:[56,59,66] (moves 5, could 2)',
  'g-cadlib:cad~triad': 'cadenceLibrary.ts — 24 takes; e.g. g-cadlib-11#0 key 0: R 0:[62,65,69] -> 2:[55,59,62] (moves 7, could 3)',
  'g-ctone:gct-free': 'guitar color tones — 12 takes; e.g. g-ctone-6#0 key 0: R 8:[49,56,60,65] -> 12:[46,50,57,65] (moves 6, could 2)',
  'g-ear:prog-blues': 'guitarEar.ts — 12 takes; e.g. g-ear-13#2 key 1: R 78:[46,50,56] -> 80:[51,54,61] (moves 5, could 2)',
  'g-ear:prog-iivi': 'guitarEar.ts — 1 take; e.g. g-ear-11#0 key 4: R 22:[47,51,57] -> 24:[52,56,63] (moves 6, could 2)',
  'g-ear:prog-secinv': 'guitarEar.ts — 2 takes; e.g. g-ear-12#0 key 6: R 42:[41,51,57] -> 44:[46,56,61] (moves 5, could 2)',
  'g-ear:quality': 'guitarEar.ts — 2 takes; e.g. g-ear-8#2 key 3: R 4:[46,53,56,61,65] -> 12:[51,58,63,66,70] (moves 7, could 3)',
  'g-harm:bw-chord': 'harmLadder.ts genHarmGuitar — 5 takes; e.g. g-harm-11#2 key 2: R 21:[70,76,79,85] -> 24:[59,66,69,74] (moves 11, could 2)',
  'g-harm:bw-iivi-d3': 'harmLadder.ts genHarmGuitar — 1 take; e.g. g-harm-13#4 key 2: R 0:[40,50,55,59] -> 4:[52,61,67,71] (moves 12, could 2)',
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
  'g-harris:mv-first': 'guitar Harris (harmLadder.ts) — 10 takes; e.g. g-harris-11#2 key 0: R 4:[47,53,55,62] -> 6:[57,64,67,72] (moves 12, could 2)',
  'g-harris:mv-mmm': 'guitar Harris (harmLadder.ts) — 6 takes; e.g. g-harris-11#4 key 0: R 2:[50,53,56,59] -> 4:[57,64,67,72] (moves 13, could 2)',
  'g-harris:mv-next': 'guitar Harris (harmLadder.ts) — 12 takes; e.g. g-harris-11#3 key 0: R 0:[46,51,55,60] -> 2:[57,63,66,72] (moves 12, could 2)',
  'g-harris:sf-borrow': 'guitar Harris (harmLadder.ts) — 4 takes; e.g. g-harris-13#4 key 1: R 21:[71,77,80,86] -> 24:[60,66,70,75] (moves 11, could 2)',
  'g-harris:shell4': 'guitar Harris (harmLadder.ts) — 1 take; e.g. g-harris-13#2 key 9: R 2:[53,55,59] -> 4:[65,68,70] (moves 13, could 2)',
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
  'g-jblues:blues-comp': 'guitarJazz.ts — 1 take; e.g. g-jblues-4#0 key 0: R 1.5:[48,52,58] -> 4:[53,57,63] (moves 5, could 2)',
  'g-jblues:blues-shells': 'guitarJazz.ts — 1 take; e.g. g-jblues-2#0 key 0: R 3:[48,52,58] -> 4:[53,57,63] (moves 5, could 2)',
  'g-soul:gsj-band': 'soulStyles.ts (guitar) — 9 takes; e.g. g-soul-6#1 key 0: R 7.75:[57,63,67,72] -> 8:[48,55,58,63] (moves 9, could 2)',
  'g-soul:gsj-funk': 'soulStyles.ts (guitar) — 9 takes; e.g. g-soul-5#0 key 0: R 7.75:[57,63,67,72] -> 8:[48,55,58,63] (moves 9, could 2)',
  'g-theory:tp-cliche': 'guitar theory play — 3 takes; e.g. g-theory-7#0 key 4: R 10:[40,50,55,59] -> 12:[52,61,67,71] (moves 12, could 2)',
  'g-theory:tp-giant': 'guitar theory play — 10 takes; e.g. g-theory-3#0 key 0: R 7:[46,50,56] -> 8:[51,55,62] (moves 6, could 2)',
  'g-theory:tp-pairs': 'guitar theory play — 59 takes; e.g. g-theory-5#0 key 0: R 0:[48,51,58] -> 4:[58,63,67] (moves 12, could 3)',
  'g-theory:tp-quartal': 'guitar theory play — 6 takes; e.g. g-theory-2#0 key 8: R 5.5:[56,61,66,71,75] -> 8:[46,51,56,61,65] (moves 10, could 2)',
  'g-tpair:gtp-shapes': 'tpairDrills.ts — 21 takes; e.g. g-tpair-1#0 key 2: R 3:[50,59,67] -> 4:[60,65,69] (moves 6, could 2)',
  'g-tune:tn-shell': 'headDrills.ts genTuneGuitar — 57 takes; e.g. g-tune-3#0 key 0: R 70:[46,50,56] -> 72:[52,55,62] (moves 6, could 2)',
  'k-gig:gg-tune': 'gigDrills.ts — 22 takes; e.g. k-gig-10#0 key 2: L 62:[45,49,55] -> 112:[44,54,60] (moves 5, could 2) — each section is now led on its own (the head as k-tune’s); what is left is the LH coming back for the head out after the free chorus (50+ beats without a LH chord) and k-tune’s own head leaps',
  'k-sharm:hl-rl': "harmLadder.ts 'rl' — 71 takes; e.g. k-sharm-62#0 key 1: L 1:[48,51,53,56] -> 2:[54,58,61,65] (moves 9, could 6)",
  'k-sixdim:sd-form': "generate.ts genSixDim — 2 takes; e.g. k-sixdim-9#0 key 1: L 4:[44,58] -> 20:[41,51] (moves 7, could 5) — the only two bars whose LH adds the root under the drop-2’s dropped voice, 8–16 beats apart: between them the LH plays the dropped voice as a stepwise line, so the measured jump is from one root dyad to the next, not a voice; to tag as the form, or to measure the LH line (sweep work)",
  'k-tex:tx-juggle': "soloPianoDrills.ts — 15 takes; e.g. k-tex-20#1 key 1: L 44:[39,46,49] -> 46:[44,48,54] (moves 5, could 4) — the shared-hands sections (Siskind’s candidates, the fewest hand leaps taken) and the melody-with-a-note-under section, where the melody leaps a 5th and the note under it follows; the shells alternate 7th / 10th (owner 2026-12-08)",
  'k-vl:vl-spread': 'voiceLeadDrills.ts — 8 takes; e.g. k-vl-7#1 key 0: L 4:[43,53] -> 8:[36,45] (moves 8, could 5)',
};
const PENDING_DOUBLE: Record<string, string> = {
  'g-brazil:gb-band': 'latinStyles.ts (guitar) — 24 takes; e.g. g-brazil-11#0 key 0: 25.5:[43,55,59,64]',
  'g-brazil:gb-vary': 'latinStyles.ts (guitar) — 24 takes; e.g. g-brazil-8#0 key 0: 17.5:[57,60,65,69]',
  'g-color:gop-dom': 'guitar color drills — 4 takes; e.g. g-color-14#0 key 0: 16:[48,60,64,67]',
  'g-ctone:gct-free': 'guitar color tones — 12 takes; e.g. g-ctone-6#0 key 0: 0:[53,57,60,65]',
  'g-ctx:cx-ending': 'ctxDrills.ts — 11 takes; e.g. g-ctx-10#0 key 0: 12:[55,60,64,69,72]',
  'g-ear:quality': 'guitarEar.ts — 12 takes; e.g. g-ear-8#2 key 0: 4:[45,52,57,61,64]',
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
  return { ...TAGS[s.family], ...(v ? TAGS[v] : {}), ...(s.kind.startsWith('clh:') ? TAGS[`${s.family}:clh`] : {}), ...TAGS[`${s.family}:${s.kind}`], ...TAGS[itemKey(s)] };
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

/** Raw leaps: in one hand, the lowest (or highest) note of one onset to the next moves a 4th or more. Used only to
 *  prove a leap-tagged drill still leaps; the smoothness rule itself is `leaps` above. */
function rawLeaps(notes: { pitch: number; beat: number; hand?: string }[]): number {
  const by = new Map<string, Map<number, number[]>>();
  for (const n of notes) {
    const h = by.get(n.hand ?? '') ?? by.set(n.hand ?? '', new Map()).get(n.hand ?? '')!;
    (h.get(n.beat) ?? h.set(n.beat, []).get(n.beat)!).push(n.pitch);
  }
  let c = 0;
  for (const h of by.values()) {
    const on = [...h.entries()].sort((a, b) => a[0] - b[0]).map(([, ps]) => [Math.min(...ps), Math.max(...ps)]);
    for (let i = 1; i < on.length; i++) if (Math.abs(on[i][0] - on[i - 1][0]) >= 5 || Math.abs(on[i][1] - on[i - 1][1]) >= 5) c++;
  }
  return c;
}
interface Found { leap: Map<string, string[]>; /** Leap-tagged generators (leaps on purpose) → how many takes leap: a tag must stay true. */ tagged: Map<string, number>; dbl: Map<string, string[]>; lt: Map<string, string[]>; iiV: string[]; dom13: string[] }
let FOUND: Found | null = null;
function sweep(): Found {
  if (FOUND) return FOUND;
  const leap = new Map<string, string[]>();
  const dbl = new Map<string, string[]>();
  const lt = new Map<string, string[]>();
  const iiV = new Set<string>();
  const lead = leadTriples();
  const dom13 = new Set<string>();
  const tagged = new Map<string, number>();
  const add = (m: Map<string, string[]>, k: string, x: string) => (m.get(k) ?? m.set(k, []).get(k)!).push(x);
  const seenChart = new Set<string>();
  const only = process.env.VL_ONLY ? new RegExp(process.env.VL_ONLY) : null;
  for (const it of items()) {
    if (only && !only.test(it.key)) continue;
    const d0 = gen(it.spec, 0);
    if (!d0 || !isProgression(d0)) continue;
    const tag = tagOf(it.spec);
    const headLead = lead.get(headOfItem(it.spec) ?? '');
    for (let key = 0; key < 12; key++) {
      const d = key === 0 ? d0 : gen(it.spec, key);
      if (!d) continue;
      if (!tag.leap) {
        // an RH rung (SPEC-LH-FOUNDATIONS v0.2) keeps its source's LH, bass at the bottom (Q2: a drop's root with the dropped
        // voice), and writes its own RH: the kind's name no longer says the voicing, so the bass is free as in any LH
        const ls = leaps(d.notes, { allVoices: (ROOTLESS.test(it.spec.kind) && !it.spec.rung) || !!tag.forms, melodyTop: !!tag.melody, forms: !!tag.forms, openAt: phraseOpenAt(it.spec, d.meter || 4) });
        if (ls.length) add(leap, it.key, `${it.id} key ${key}: ${ls[0].hand} ${fmt(ls[0].from)} -> ${fmt(ls[0].to)} (moves ${ls[0].move}, could ${Math.max(2, ls[0].opt)}) ×${ls.length}`);
      } else {
        // owner 2026-12-08: leap drills stay leap drills — the voice-leading rule never smooths them away
        const n = rawLeaps(d.notes);
        tagged.set(it.key, (tagged.get(it.key) ?? 0) + (n > 0 ? 1 : 0));
      }
      if (it.spec.rung) {
        const x = crossHand(d.notes);
        if (x.length) add(dbl, `${it.key}:rung`, `${it.id} key ${key}: R ${x[0].beat}:${x[0].pitch} over the LH ×${x.length}`);
      }
      if (!tag.doubles) {
        const ds = doublings(d.notes).filter((e) => !(tag.outer && outerOnly(e)));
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
          if (headLead?.has(triKey(ii, V, minorTarget))) continue; // the composer's own ii–V–I on this head, as written (see leadTriples)
          if (minorTarget !== halfDim && !(it.key in IIV_EXEMPT) && !Object.keys(IIV_EXEMPT).some((x) => x.startsWith('cad:') && it.spec.kind.includes(x.slice(4)))) iiV.add(`${it.key} ${it.id}: ${ii.sym} ${V.sym} ${I.sym} (${minorTarget ? 'minor target wants iiø7' : 'major target wants iim7'})`);
          if (minorTarget && V.iv.includes(21) && !V.iv.includes(20)) dom13.add(`${it.key} ${it.id}: ${V.sym} into ${I.sym}`);
        }
      }
    }
  }
  FOUND = { leap, tagged, dbl, lt, iiV: [...iiV], dom13: [...dom13] };
  const rep = process.env.VL_REPORT;
  if (rep) {
    const dump = (name: string, m: Map<string, string[]>) => [...m.entries()].sort().map(([k, xs]) => `${name}\t${k}\t${xs.length}\t${process.env.VL_ALL ? xs.join(' ; ') : xs[0]}`);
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
  it('a left-hand register change is allowed only where a phrase opens (owner 2026-12-18): the same leap inside a phrase still fails', () => {
    const L = (beat: number, ps: number[]) => ps.map((pitch) => ({ pitch, beat, hand: 'L' }));
    const open = phraseStartBars([8, 8]);
    const openAt = (beat: number) => beat % 4 === 0 && open.has(beat / 4);
    const leap = (at: number) => leaps([...L(at - 4, [50, 53, 60]), ...L(at, [55, 59, 65])], { allVoices: false, melodyTop: false, openAt });
    expect(leap(16)).toHaveLength(0); // bar 4: a 4-bar phrase opens
    expect(leap(32)).toHaveLength(0); // bar 8: the second section opens
    expect(leap(8)).toHaveLength(1); // bar 2: inside a phrase
    expect(leap(18)).toHaveLength(1); // not on a bar line
    expect([...phraseStartBars([12])]).toEqual([0, 4, 8]);
  });
  it('doubling and the leading tone', () => {
    expect(doublings([{ pitch: 52, beat: 0 }, { pitch: 59, beat: 0 }, { pitch: 64, beat: 0 }, { pitch: 67, beat: 0 }])).toHaveLength(1);
    expect(ltDoublings([{ pitch: 43, beat: 0 }, { pitch: 59, beat: 0 }, { pitch: 62, beat: 0 }, { pitch: 71, beat: 0 }], 0)).toHaveLength(1);
    // two hands, strict: an RH E over an LH C–E tenth held from beat 0 doubles; an RH D does not; the LH released first, no
    const lh = [{ pitch: 36, beat: 0, dur: 2, hand: 'L' }, { pitch: 52, beat: 0, dur: 2, hand: 'L' }];
    expect(crossHand([...lh, { pitch: 64, beat: 1, dur: 1, hand: 'R' }])).toHaveLength(1);
    expect(crossHand([...lh, { pitch: 62, beat: 1, dur: 1, hand: 'R' }])).toHaveLength(0);
    expect(crossHand([...lh, { pitch: 64, beat: 2, dur: 1, hand: 'R' }])).toHaveLength(0);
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
  it('the tier rule outside k-gospel: the shared 9 / 6 pass runs only on kinds above T2; a POP_T2 tag only on kinds at T0–T2', () => {
    for (const f of catalog())
      for (const l of f.levels)
        for (const sp of l.specs) {
          const k = `${sp.family}:${sp.kind}`;
          if (NINE_KINDS.has(k) || ADD9_KINDS.includes(k)) expect(contentTier(l.id)!, `${l.id} ${k}`).toBeGreaterThan(2);
          if (POP_T2_KINDS.includes(k)) expect(contentTier(l.id)!, `${l.id} ${k}`).toBeLessThanOrEqual(2);
        }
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
  it('whole-form shells (tune items, charts of standards): both limits in all 12 keys — the low interval limits everywhere, a register change only where a phrase opens (owner 2026-12-18)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const f of catalog())
      for (const l of f.levels)
        for (const sp of l.specs as DrillSpec[]) {
          const openAt = phraseOpenAt(sp);
          if (!openAt) continue;
          for (let key = 0; key < 12; key++) {
            const d = gen(sp, key);
            if (!d) continue;
            n++;
            const low = onsets(d.notes.filter((x) => x.hand === 'L')).filter((e) => e.ps.length >= 3 && !lowIntervalsOk(e.ps));
            const lp = leaps(d.notes, { allVoices: false, melodyTop: false, openAt });
            if (low.length || lp.length) bad.push(`${l.id} ${sp.kind} key ${key}: ${low.length} low-limit onsets, ${lp.length} leaps`);
          }
        }
    expect(n).toBeGreaterThan(500);
    expect(bad).toEqual([]);
  }, 1_200_000);
  it('leaps on purpose stay: every leap-tagged generator (stride, walking bass, root position, …) still leaps in some key (owner 2026-12-08)', () => {
    const f = sweep();
    expect(f.tagged.size).toBeGreaterThan(0);
    expect([...f.tagged.entries()].filter(([, n]) => n === 0).map(([k]) => k)).toEqual([]);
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
