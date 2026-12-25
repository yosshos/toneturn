// The improvisation ladder's engine (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §5, chunk B5): one family, `k-istage`, one
// step per stage of stageLadder.ts, every step in all 12 keys (practice is open everywhere; the key sets only say
// which keys a promotion needs). A stage's take is an ordinary drill of the unified practice engine — the item pass
// rule, tempo memory (one item id from By key, By topic, the workout and the level test), count-in, click and the
// visual cue are the drill runner's — with an improvisation goal:
//   • the lead sheet: the stage's form transposed to the key (Roman-numeral charts, Trinity's chord lists for unseen
//     charts, a standard's changes only), repeated for the choruses, with logical half-bar substitutions from Level 5
//     (harmony/variant.ts applyVariant with the tier's device set; solo choruses only, standards included: subsAllowed) and a scale per chord that rotates take by take (rotation.ts assignScales; never on a
//     Barry Harris stage: Harris rejected modes, memory rbi-rotation);
//   • the left hand's part written and graded by chord sets: a role (drone, root, shells, rootless, quartal, a bass line)
//     on a rhythm that rises with the level (whole notes, half notes, Charleston, anticipations, a pool per chorus);
//   • the right hand improvises under the stage's rule cards (analyze.improvChecks) and its measures (stageMeasure.ts);
//   • calls, motifs and quick-study bars from degree-walk generators: the app's rules, never composed tunes; unseen
//     content (charts, calls, motifs, passages) is drawn from the take's fresh salt (storage/freshCall.ts).
// Backing: the band's own comping / bass / drums generators over the chart (never a composed track, §5.7).
//
// NOTE: generate.ts imports this module and it imports generate.ts (itemIdOf): nothing here may call generate's exports
// at module top level.

import type { Drill, DrillSpec, ExpNote, FamilyId } from '../drills/types';
import type { FamilyDef, LevelDef, SpecTemplate } from '../drills/generate';
import { itemIdOf } from '../drills/generate';
import { withSig } from '../drills/exerciseSig';
import { servesLeftHand } from '../drills/handsServed';
import { chordLabel } from '../drills/chartCells';
import { barChartText, IMPROV_LEVELS, parseChart, transposeChart } from '../charts';
import { assignScales, bluesSpan, soundingOf, classifyForm, harmonyOf, naturalTonic, spanColours, subRootName, MENUS, modeKey, scalePcs, type Fn, type HarmonySpan, type ModeStats } from '../rotation';
import { MODE_NAMES, type ModeId } from '../modes';
import { pcsOfChord } from '../chordPcs';
import { RULE_CARDS, TARGET_CARDS, targetPcs, tonesOf } from '../ruleCards';
import { applyVariant, tierDevices, type VariantDensity } from '../harmony/variant';
import { cardsFor, LH_RHYTHM_BY_GROUP, NO_SUBS_GROUPS, MELODIC_TONIC_FROM, MODES_NAMED_FROM, STAGES, STAGE_FAMILY, STD_TONIC, stagePlayLevel, stageStepId, type ImprovStage, type StageFeel } from './stageLadder';
import { capRung, defaultLhComp, lhRungFor, minRhythm, PIANO_LH, RHYTHM_PATTERN, rungOf, type LhComp, type LhCompProfile, type LhLearner, type LhPattern, type LhRungKind, type LhTakeCtx } from './lhRung';
import { HAND_CARDS } from './lhAccomp';
import { chartDrillData, COMP_HITS } from '../drills/chartDrills';
import { refHome } from '../stdKey';
import type { StageGoal } from './stageMeasure';
import { modeSpans } from '../verdict/keyNotes';
import { noteOver, takeKeyOf } from './spelling';
import { isModalTask, namesMode } from '../verdict/keyTable';
import { FSI, isoLatin, isoLatinRest, PDI } from '../drills/isoLatin';
import type { BandStyle } from '../band';
import { standardById, chartText } from '../standardsLib';

type T2 = { en: string; he: string };
const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
const r6 = (x: number): number => Math.round(x * 1e6) / 1e6;
const ALL12 = [0, 7, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6];

// ───────────────────────────── seeds ─────────────────────────────

/** A small deterministic stream from a string (the take's salt; '' = the catalogue's fixed content). */
export function stream(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let s = h >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The take's turn (rotations: which chart, card, feel): 0 without a salt. */
export const turnOf = (salt: string | undefined): number => (salt ? Math.floor(stream(`turn:${salt}`)() * 1e6) : 0);

// ───────────────────────────── chord names ─────────────────────────────

const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const SHARP_HOMES = [7, 2, 9, 4, 11];
/** The names a key spells its roots with: the staff and the keyboard write pitch class 6 as G♭ (keyNames MAJOR_KEY_NAMES), so its chords are flat too, C♭ included. */
const homeNames = (home: number): readonly string[] => (SHARP_HOMES.includes(mod12(home)) ? SHARPS : mod12(home) === 6 ? FLATS.map((n) => (n === 'B' ? 'C♭' : n)) : FLATS);
const SIG = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const QSYM: Record<string, string> = {
  '0,4,7': '', '0,3,7': 'm', '0,4,7,11': 'maj7', '0,4,7,9': '6', '0,3,7,10': 'm7', '0,3,7,9': 'm6', '0,4,7,10': '7',
  '0,4,7,10,13': '7♭9', '0,4,10,13,15,20': '7alt', '0,3,6,10': 'm7♭5', '0,3,6,9': '°7', '0,3,6': '°', '0,5,7,10': '7sus4',
  '0,5,7': 'sus4', '0,4,7,11,18': 'maj7♯11', '0,3,7,11': 'm(maj7)', '0,4,8,10': '7♯5', '0,4,7,10,14': '9', '0,5,7,10,14': '9sus4',
  '0,4,7,10,18': '7♯11', '0,4,7,10,15': '7♯9', '0,4,7,10,14,20': '9♭13', '0,4,7,10,13,20': '7♭9♭13', '0,4,7,9,14': '6/9',
};
/** A chord's symbol, its root spelled for the key (`home` = the major tonic; a minor key passes its relative major). */
export function chordSym(root: number, iv: number[], home: number, rootName?: string): string {
  const names = homeNames(home);
  const q = QSYM[[...iv].sort((a, b) => a - b).join(',')];
  const t = tonesOf(iv);
  const fallback = t.third === 3 ? (t.seventh === 10 ? 'm7' : 'm') : t.seventh === 10 ? '7' : t.seventh === 11 ? 'maj7' : '';
  return chordLabel({ root, suffix: q ?? fallback, names, rootName });
}
/** A substitution's root as the key spells it, from the chord it leads to (rotation.subRootName: D♭7 in D, never C♯7). */
const subName = (sub: HarmonySpan['sub'], home: number): string | undefined => (sub ? subRootName(sub, (pc) => (SHARP_HOMES.includes(mod12(home)) ? SHARPS : FLATS)[mod12(pc)]) : undefined);

/**
 * May this take carry substitutions (owner 2026-12-13, AUDIT-IMPROV-FINAL items 1–3)? Only in a solo chorus, from
 * Improvisation Level 5, on a given form, never on a Barry Harris stage (he took no modes, and the subs bring their
 * scales). A head (a tune's melody chorus) never takes subs: the melody check reads the written changes. Every chorus of
 * a stage is a solo chorus (a stage's standard is its changes only, no melody: stageLadder §5.7), so a standard's
 * stage takes subs from Level 5 like any chart.
 */
/** Blue notes on a blues form's own chords: never on a Harris stage (owner rule: no modes or scale overlays). */
export function blueNotesAllowed(o: { harris: boolean }): boolean {
  return !o.harris;
}

export function subsAllowed(o: { level: number; given: boolean; harris: boolean; part: 'head' | 'solo' }): boolean {
  return o.part === 'solo' && o.given && !o.harris && o.level >= 5;
}

/** The cards whose own rule is a shape of line that is not a singing one (arpeggio rules) or whose notes are another's (the licks: written material). */
const OWN_SHAPE_CARDS: readonly string[] = ['pent-super', 'triad-pair', 'pivot', 'quote-head', 'todays-lick', 'use-lick', 'lick-every-4', 'lick-new-key', 'lick-varied', 'lick-three'];
/**
 * The line rule of a take (A5 M1, docs/research/classical-2026-12-25; fault 1, 2026-12-25): from Level 1, an improvised line of the lines sub-area is
 * a singing line ('steps'): most moves by step, a big leap answered by a step back. None where the line has another rule of its own: a chart's block
 * take (its chart rules), the vocabulary steps (a lick is written material), a take under an interval or rhythm card (they say how the line moves),
 * an arpeggio rule or a lick card; and none at Level 0. Written material is never in the improvised line (the windows hold only the learner's bars).
 */
export function lineRuleOf(st: Pick<ImprovStage, 'sub' | 'chart'>, cards: readonly string[], level: number): StageGoal['line'] {
  if (st.chart !== undefined || st.sub !== 'lines' || level < 1) return undefined;
  const own = cards.some((c) => OWN_SHAPE_CARDS.includes(c) || RULE_CARDS[c]?.fam === 'interval' || RULE_CARDS[c]?.fam === 'rhythm');
  return own ? undefined : 'steps';
}

// ───────────────────────────── the form ─────────────────────────────

export interface Span {
  at: number;
  beats: number;
  root: number;
  iv: number[];
  sym: string;
}

/** Spans of a chart text (any key), shifted by `n` semitones. */
function spansOfText(text: string, meter: number, n: number): Span[] {
  const p = parseChart(text, meter);
  return p.chords.map((c) => ({ at: r6(c.bar * meter + c.at), beats: r6(c.beats), root: mod12(c.root + n), iv: c.iv, sym: '' }));
}

/** Roman degrees of the unseen charts (in C major / C minor). */
const DEG: Record<string, [number, string]> = {
  I: [0, 'C'], ii: [2, 'Dm'], iii: [4, 'Em'], IV: [5, 'F'], V: [7, 'G'], vi: [9, 'Am'],
  Imaj7: [0, 'Cmaj7'], ii7: [2, 'Dm7'], iii7: [4, 'Em7'], IVmaj7: [5, 'Fmaj7'], V7: [7, 'G7'], vi7: [9, 'Am7'],
  'V7/ii': [9, 'A7'], 'V7/vi': [4, 'E7'], V7sus: [7, 'G7sus4'], bVII7: [10, 'Bb7'], iv6: [5, 'Fm6'],
  i: [0, 'Cm'], iv: [5, 'Fm'], VI: [8, 'Ab'], i7: [0, 'Cm7'], 'iiø7': [2, 'Dm7b5'], iv7: [5, 'Fm7'], VImaj7: [8, 'Abmaj7'], V7b9: [7, 'G7b9'],
};
/** What a secondary dominant must resolve to. */
const RESOLVES: Record<string, string> = { 'V7/ii': 'ii7', 'V7/vi': 'vi7' };

/**
 * An unseen chart (Trinity's harmonic stimulus: a fresh order of the grade's chords): starts and ends on the tonic,
 * the bar before the end a dominant when the pool has one, a secondary dominant always followed by its target, no chord
 * twice in a row except the tonic's whole bars. In C (major or minor); the caller transposes.
 */
export function unseenChart(pool: string[], bars: number, perBar: 1 | 2, rand: () => number): string {
  const tonic = pool[0];
  const dom = pool.find((d) => d === 'V' || d === 'V7' || d === 'V7b9');
  const slots = bars * perBar;
  const seq: string[] = Array(slots).fill('');
  seq[0] = tonic;
  seq[slots - 1] = tonic;
  if (dom && slots >= 3) seq[slots - 2] = dom;
  for (let i = 1; i < slots - 1; i++) {
    if (seq[i]) continue;
    const prev = seq[i - 1];
    if (RESOLVES[prev] && pool.includes(RESOLVES[prev])) {
      seq[i] = RESOLVES[prev];
      continue;
    }
    const opts = pool.filter((d) => d !== prev && !(RESOLVES[d] && (i + 1 >= slots - 1 || seq[i + 1])));
    seq[i] = opts.length ? opts[Math.floor(rand() * opts.length)] : tonic;
  }
  const out: string[] = [];
  for (let b = 0; b < bars; b++) out.push(seq.slice(b * perBar, b * perBar + perBar).map((d) => DEG[d]?.[1] ?? 'C').join(' '));
  return out.join(' | ');
}

const QUICK_CHART = { 2: 'C | G', 4: 'C | F | G | C' } as const;
const QUICK_CHART_MIN = { 2: 'Cm | G7', 4: 'Cm | Fm | G7 | Cm' } as const;

/** The take's feel. */
export function feelOf(st: ImprovStage, turn: number): StageFeel {
  if (st.feel !== 'rotate') return st.feel;
  // 1a: straight and swing (ABRSM Jazz G1); 4d: swing, rock, Latin, a 3/4 blues (ABRSM Jazz G4 grooves)
  const feels: StageFeel[] = st.level >= 4 ? ['swing', 'rock', 'latin', 'waltz'] : ['straight', 'swing'];
  return feels[turn % feels.length];
}

/** One chorus of a stage's form in the key, the meter and the chart's major home (spelling). */
export function stageForm(st: ImprovStage, key: number, minor: boolean, salt?: string): { spans: Span[]; meter: number; bars: number; std?: string } {
  const turn = turnOf(salt);
  const rand = stream(`form:${salt ?? ''}:${st.code}:${key}`);
  let meter = st.meter ?? 4;
  const f = st.form;
  let text: string;
  let shift = key;
  let std: string | undefined;
  if (f.kind === 'chart' || f.kind === 'calls' || f.kind === 'motif' || f.kind === 'trade') text = minor && 'minorText' in f && f.minorText ? f.minorText : f.text;
  else if (f.kind === 'rotate') {
    const xs = minor && f.minorTexts?.length ? f.minorTexts : f.texts;
    text = xs[turn % xs.length];
  } else if (f.kind === 'std') {
    const fit = f.ids.filter((id) => !!STD_TONIC[id]?.minor === minor);
    const ids = fit.length ? fit : f.ids;
    std = ids[turn % ids.length];
    const s = standardById(std)!;
    text = chartText(s);
    if (s.style === 'waltz') meter = 3;
    // the table's tonic, else the record's own home (a tune's Role take, §13.1: any standard of the library)
    shift = key - (STD_TONIC[std]?.pc ?? refHome(`std:${std}`).key);
  } else if (f.kind === 'quick') {
    const base = (minor ? QUICK_CHART_MIN : QUICK_CHART)[f.given];
    text = `${base} | ${(minor ? QUICK_CHART_MIN : QUICK_CHART)[f.free]}`;
  } else {
    const pool = minor && f.minorPool?.length ? f.minorPool : f.pool;
    text = unseenChart(pool, f.bars, f.perBar ?? 1, rand);
  }
  // the 4d feels: the 3/4 turn plays the blues as a waltz (one bar of 3 per bar of 4)
  if (st.feel === 'rotate' && st.level >= 4 && feelOf(st, turn) === 'waltz') meter = 3;
  const spans = spansOfText(text, meter, shift);
  const bars = Math.max(1, Math.round(spans.reduce((a, s) => Math.max(a, s.at + s.beats), 0) / meter));
  return { spans, meter, bars, ...(std ? { std } : {}) };
}

// ───────────────────────────── the left hand ─────────────────────────────

/** One LH hit: its beat, length, the span it voices (an anticipation voices the next span early), whether it is one. */
export interface LhHit {
  at: number;
  beats: number;
  k: number;
  push: boolean;
}

/** The L8 pool (REVIEW-IMPROV-LADDER §3.3 [A/I]): the shared comping patterns of the chart drills, one per chorus. */
export const LH_POOL = ['charleston', 'garland', 'reverse', 'anticip'] as const;

/**
 * A bar's hit positions for a pattern (beats; COMP_HITS is written in 4/4: its "and" of 4 is the bar's last offbeat in any
 * meter). `pushOnly`: the last offbeat sounds only as an anticipation of a new chord (Charleston + anticipation).
 */
function barHits(r: LhPattern | (typeof LH_POOL)[number], meter: number): { pos: number; pushOnly?: boolean }[] {
  const last = meter - 0.5;
  const fit = (xs: number[]) => xs.map((x) => (x === 3.5 ? last : x)).filter((x) => x < meter - 1e-6);
  if (r === 'half') return meter === 4 ? [{ pos: 0 }, { pos: 2 }] : meter === 5 ? [{ pos: 0 }, { pos: 3 }] : [{ pos: 0 }];
  if (r === 'charleston') return fit(COMP_HITS.charleston).map((pos) => ({ pos }));
  if (r === 'charleston-push') return [...fit(COMP_HITS.charleston).map((pos) => ({ pos })), { pos: last, pushOnly: true }];
  if (r === 'anticip') return fit(COMP_HITS.anticip).map((pos) => ({ pos, ...(pos === last ? { pushOnly: true } : {}) }));
  if (r === 'garland' || r === 'reverse') return fit(COMP_HITS[r]).map((pos) => ({ pos }));
  return [{ pos: 0 }];
}

/** The pattern a chorus plays: the rhythm rung's, or the pool's pattern for this chorus (a new one every chorus). */
export const lhPatternOf = (r: LhPattern, chorus: number, turn: number): LhPattern | (typeof LH_POOL)[number] => (r === 'pool' ? LH_POOL[(turn + chorus) % LH_POOL.length] : r);

/**
 * The shared hit planner (SPEC-LH-COMP-AXIS §3.3; the rhythms REVIEW-IMPROV-LADDER §3.3, app choices [A/I]): `whole` one
 * hit a chord (a long chord re-struck every 2 bars; the L0 drone, `drone`, every 4); otherwise the pattern's positions in
 * every bar. An offbeat half a beat before a new chord voices that chord (an anticipation, tied over: the chord's own next
 * downbeat is not struck again); every chord gets at least one hit. Instrument-free: the profile voices the hits.
 */
export function lhHits(p: { pattern: LhPattern; drone?: boolean }, spans: Pick<Span, 'at' | 'beats' | 'root' | 'iv'>[], meter: number, chorusBeats: number, turn: number): LhHit[] {
  if (!spans.length) return [];
  const total = spans.reduce((a, s) => Math.max(a, s.at + s.beats), 0);
  const kAt = (b: number) => spans.findIndex((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6);
  let hits: LhHit[] = [];
  if (p.pattern === 'whole') {
    const every = p.drone ? meter * 4 : meter * 2;
    spans.forEach((s, k) => {
      for (let b = s.at; b < s.at + s.beats - 1e-6; b += every) hits.push({ at: r6(b), beats: r6(Math.min(every, s.at + s.beats - b)), k, push: false });
    });
    return hits;
  }
  for (let bar = 0; bar < total - 1e-6; bar += meter) {
    const pat = lhPatternOf(p.pattern, Math.floor((bar + 1e-6) / chorusBeats), turn);
    for (const { pos, pushOnly } of barHits(pat, meter)) {
      const at = r6(bar + pos);
      if (at >= total - 1e-6) continue;
      let k = kAt(at);
      if (k < 0) continue;
      const offbeat = Math.abs(at - Math.floor(at) - 0.5) < 1e-6;
      // (an anticipation brings a NEW chord: the same chord written again in the next bar is not pushed)
      const nx = spans[k + 1];
      const push = offbeat && !!nx && Math.abs(nx.at - (at + 0.5)) < 1e-6 && (mod12(nx.root) !== mod12(spans[k].root) || nx.iv.join() !== spans[k].iv.join());
      if (push) k++;
      else if (pushOnly) continue;
      hits.push({ at, beats: 0, k, push });
    }
  }
  // every chord sounds: one the pattern leaves out is struck where it starts
  spans.forEach((s, k) => {
    if (!hits.some((h) => h.k === k)) hits.push({ at: r6(s.at), beats: 0, k, push: false });
  });
  hits.sort((a, b) => a.at - b.at);
  // the same chord twice within half a beat: after an anticipation the downbeat is tied (dropped); else the earlier goes
  hits = hits.filter((h, i) => {
    const prev = hits[i - 1];
    const next = hits[i + 1];
    if (prev && prev.k === h.k && h.at - prev.at <= 0.5 + 1e-6 && prev.push) return false;
    if (next && next.k === h.k && next.at - h.at <= 0.5 + 1e-6 && !h.push) return false;
    return true;
  });
  // lengths: to the next hit, at most a half note (the bar of 3/4) for half notes, a beat for a comping hit, a beat and a
  // half for an anticipation (held over the bar line)
  const cap = p.pattern === 'half' ? (meter === 4 ? 2 : meter === 5 ? 3 : meter) : 1;
  return hits.map((h, i) => ({ ...h, beats: r6(Math.min(h.push ? 1.5 : cap, (hits[i + 1]?.at ?? total) - h.at, total - h.at)) }));
}

/** The comping plan of one take (§3.2 applied): the profile's voicing ids (a mixed rung rotates several, one a chorus),
 *  the hit pattern, the L0 drone, how it is played, and what the take serves (StageGoal.lh). */
export interface LhPlan {
  voices: string[];
  pattern: LhPattern;
  drone: boolean;
  kind: Exclude<LhRungKind, 'mixed'>;
  served: NonNullable<StageGoal['lh']>;
}

/** The free-window forms (calls, motif, quick study, trading): every note in time, the left hand written out exactly. */
const isFreeForm = (f: ImprovStage['form']): boolean => f.kind === 'calls' || f.kind === 'motif' || f.kind === 'quick' || f.kind === 'trade';

/**
 * SPEC-LH-COMP-AXIS §3.2: the stage keeps priority where its form fixes the left hand; the first row that applies wins.
 *   a hand rule's take                    the rule's left hand (lhCompTake leaves it; variationAxes freeLeftHand)
 *   `lh: 'none'`, a ladder chart take     none (null)
 *   a tune's written LH pattern           the tune's (null here: tuneLhNotes writes it)
 *   `bassline` (4q, 5q)                   the written two-feel line
 *   `quartal` (8b)                        quartal voicings on the learner's rhythm rung; tier = the profile's `tierOf` rung
 *   a free-window form                    the rung, capped at the profile's `freeCap` (exact pitches there, red team H11)
 *   a ballad (LH_RHYTHM_BY_GROUP)         the rung; the rhythm at most the ballad's row
 *   otherwise                             the learner's rung (`comp`, lhRungFor)
 * Pure.
 */
export function stageLhPlan(st: ImprovStage, comp: LhComp, o: { std?: string; tuneLh?: boolean; profile?: LhCompProfile } = {}): LhPlan | null {
  const profile = o.profile ?? PIANO_LH;
  if (st.lh === 'none' || st.chart !== undefined || o.tuneLh) return null;
  const level = stagePlayLevel(st);
  const grp = groupOf(o.std);
  const row = grp ? LH_RHYTHM_BY_GROUP[grp] : undefined;
  const r = row ? minRhythm(comp.r, row[Math.max(0, Math.min(row.length - 1, comp.lv))]) : comp.r;
  if (st.lh === 'bassline') return { voices: ['bassline'], pattern: 'half', drone: false, kind: 'written', served: { v: 'bassline', r: 'R1', tier: level, why: 'form', ...(comp.mic ? { mic: true as const } : {}) } };
  if (st.lh === 'quartal') {
    const t = profile.forms.quartal?.tierOf;
    return { voices: ['quartal'], pattern: RHYTHM_PATTERN[r], drone: false, kind: 'written', served: { v: 'quartal', r, tier: (t ? rungOf(profile, t)?.level : undefined) ?? level, why: 'form', ...(comp.mic ? { mic: true as const } : {}) } };
  }
  const v = isFreeForm(st.form) ? capRung(profile, comp.v, profile.freeCap) : comp.v;
  const rung = rungOf(profile, v) ?? profile.rungs[0];
  const capped = rung.id !== comp.v;
  const voices = rung.kind === 'mixed' ? (comp.mix?.length ? [...comp.mix] : [profile.rungs[0].id]) : [rung.id];
  const served: LhPlan['served'] = {
    v: rung.id,
    r,
    tier: rung.level,
    why: capped ? 'form' : comp.by ? 'level' : 'stage',
    ...(comp.by && !capped ? { by: { ...comp.by } } : {}),
    ...(comp.frontier && !capped ? { frontier: true as const } : {}),
    ...(comp.down ? { down: true as const } : {}),
    ...(comp.mic ? { mic: true as const } : {}),
    ...(rung.kind === 'mixed' ? { mix: voices } : {}),
  };
  return { voices, pattern: RHYTHM_PATTERN[r], drone: rung.id === profile.rungs[0].id && level === 0, kind: rung.kind === 'mixed' ? 'written' : rung.kind, served };
}

/** The LH notes and chord sets of a take: the profile's voicing of each hit of the shared hit planner (lhHits), one chord
 *  set per hit (the written pitch classes required unless the voicing says otherwise, the chord's tones allowed). */
function leftHand(plan: LhPlan | null, spans: Span[], meter: number, chorusBeats: number, turn: number, keyPcs: number[], profile: LhCompProfile): { notes: ExpNote[]; sets: NonNullable<Drill['goal']['chordSets']> } {
  const notes: ExpNote[] = [];
  const sets: NonNullable<Drill['goal']['chordSets']> = [];
  if (!plan || plan.kind !== 'written') return { notes, sets };
  const hits = lhHits(plan, spans, meter, chorusBeats, turn);
  const ctx = { spans, hits, meter, keyPcs };
  const byVoice = new Map(plan.voices.map((v) => [v, profile.voice(v, ctx)]));
  const voiceOf = (h: LhHit) => plan.voices[plan.voices.length === 1 ? 0 : (Math.floor((h.at + 1e-6) / chorusBeats) + Math.abs(turn)) % plan.voices.length];
  const uniq = (xs: number[]) => [...new Set(xs.map(mod12))].sort((a, b) => a - b);
  let id = 0;
  hits.forEach((h, i) => {
    const vc = byVoice.get(voiceOf(h))![i];
    if (!vc?.ps.length) return;
    id++;
    for (const p of vc.ps) notes.push({ pitch: p, beat: r6(h.at), dur: r6(h.beats), hand: 'L', chordId: id, chordTone: true });
    const written = uniq(vc.ps);
    const req = vc.required ? uniq(vc.required) : written;
    sets.push({ chordId: id, required: req, allowed: uniq([...written, ...req, ...pcsOfChord(spans[h.k]), ...(vc.extra ?? [])]), ...(vc.top !== undefined ? { top: mod12(vc.top) } : {}) });
  });
  return { notes, sets };
}

// ───────────────────────────── generated material ─────────────────────────────

const MAJ = [0, 2, 4, 5, 7, 9, 11];
const MIN = [0, 2, 3, 5, 7, 8, 11];
/** Scale pitches within lo–hi. */
const scalePitches = (key: number, minor: boolean, lo: number, hi: number): number[] => {
  const pcs = (minor ? MIN : MAJ).map((x) => mod12(key + x));
  const out: number[] = [];
  for (let p = lo; p <= hi; p++) if (pcs.includes(mod12(p))) out.push(p);
  return out;
};
/** Rhythm cells of one bar (beats of the onsets, the last note's length): quarters, 8th pairs, a dotted figure. */
const CELLS: [number[], number][] = [
  [[0, 1, 2], 2],
  [[0, 0.5, 1, 2], 2],
  [[0, 1, 1.5, 2], 2],
  [[0, 1.5, 2], 2],
  [[0, 0.5, 1, 1.5, 2], 1],
];
/**
 * A degree walk (calls, motifs, quick-study bars): steps and 3rds inside `range` semitones from a start near `center`,
 * one rhythm cell a bar, ending on a chord tone of `endPcs` when given. Rules only (no composed tune).
 */
export function degreeWalk(key: number, minor: boolean, range: number, bars: number, meter: number, rand: () => number, center = 67, endPcs?: number[]): { beat: number; midi: number; dur: number }[] {
  const lo = center - Math.floor(range / 2);
  const ps = scalePitches(key, minor, lo, lo + range);
  if (!ps.length) return [];
  let i = Math.floor(rand() * ps.length);
  const out: { beat: number; midi: number; dur: number }[] = [];
  for (let b = 0; b < bars; b++) {
    const [ons, last] = CELLS[Math.floor(rand() * CELLS.length)];
    const fit = ons.filter((o) => o < meter - 0.25);
    fit.forEach((o, k) => {
      const nxt = k + 1 < fit.length ? fit[k + 1] : Math.min(meter, o + last);
      out.push({ beat: r6(b * meter + o), midi: ps[i], dur: r6(Math.max(0.5, nxt - o)) });
      const step = [1, 1, 1, 2, -1, -1, -1, -2][Math.floor(rand() * 8)];
      i = Math.max(0, Math.min(ps.length - 1, i + step));
    });
  }
  if (endPcs?.length && out.length) {
    const lastN = out[out.length - 1];
    const cands = ps.filter((p) => endPcs.includes(mod12(p)));
    if (cands.length) lastN.midi = cands.reduce((a, b) => (Math.abs(b - lastN.midi) < Math.abs(a - lastN.midi) ? b : a), cands[0]);
  }
  return out;
}

// ───────────────────────────── the band ─────────────────────────────

function bandOf(feel: StageFeel, drone: boolean): Pick<Drill, 'band' | 'drums'> {
  if (drone) return { band: { style: 'hold' as BandStyle, bass: true } };
  const m: Record<StageFeel, [BandStyle, string]> = { swing: ['swing', 'swing'], straight: ['pop', 'rock-8'], rock: ['rock', 'rock-8'], latin: ['bossa', 'bossa'], waltz: ['waltz', 'waltz'] };
  const [style, groove] = m[feel];
  return { band: { style, bass: true }, drums: { groove } };
}

// ───────────────────────────── the drill ─────────────────────────────

const KEY_NAME = (key: number, minor: boolean) => (minor ? `${SHARPS[mod12(key)].replace('D♯', 'E♭').replace('A♯', 'B♭')}m` : homeNames(key)[mod12(key)]);

/** The rotation tier of a level: the default scale per chord through Level 3, then the menus open (Level 5: altered over V). */
export const rotTierOf = (level: number): number => Math.max(0, Math.min(5, level - 3));

/**
 * The rotation's need order for one take (rotation.ts pickScale picks the never-played scale first): every function's
 * open scales count as played except the take's turn, so the scale over each chord rotates take by take through the
 * menu open at the tier (the learner's own per-scale stats can replace this once stored per learner).
 */
export function turnStats(tier: number, turn: number): ModeStats {
  const out: ModeStats = {};
  for (const fn of Object.keys(MENUS) as Fn[]) {
    const open = MENUS[fn].filter((e) => tier >= e.min).map((e) => e.mode);
    open.forEach((m, j) => {
      if (j !== turn % open.length) out[modeKey(fn, m)] = { n: 1, cov: 0.5, last: String(j) };
    });
  }
  return out;
}

/** The standards group of a take's chart (undefined off a standard). */
const groupOf = (std: string | undefined) => (std ? standardById(std)?.group : undefined);

/** One chorus's harmony for a take: the form's class, the functions, and the substitutions where they are allowed (never
 *  over a standard whose changes already are a substitution system: NO_SUBS_GROUPS, the Coltrane takes of 8f). */
export function stageHarmony(st: ImprovStage, form: { spans: Span[]; meter: number; std?: string }, key: number, harris: boolean): { formClass: ReturnType<typeof classifyForm>; h: HarmonySpan[] } {
  const formClass = classifyForm(form.spans, form.meter);
  let h: HarmonySpan[] = harmonyOf(form.spans, key, form.meter);
  const grp = groupOf(form.std);
  const level = stagePlayLevel(st);
  if (st.chart === undefined && subsAllowed({ level, given: st.given, harris, part: 'solo' }) && !(grp && NO_SUBS_GROUPS.includes(grp))) h = applyVariant(h, tierDevices(rotTierOf(level)), `T${rotTierOf(level)}` as VariantDensity, key, form.meter);
  // (a stage or a tune that names its mode, a vamp and a blues keep their own: verdict/keyTable.ts MODAL_TASKS)
  if (level < MELODIC_TONIC_FROM && !harris && formClass.kind !== 'minor-blues' && !namesMode(st.code) && !isModalTask(form.std ?? st.code)) h = naturalTonic(h);
  return { formClass, h };
}

/**
 * §13.1 the Solo-piano Role's left hand under an improvised right hand: the chart engine's pattern (`voicing~rhythm`) over
 * the tune's whole form, moved to the take's tonic, written out (graded as notes). Null when the chart's form does not
 * match the stage's chorus (a tune in 3/4: the chart engine writes 4/4).
 */
function tuneLhNotes(std: string, lh: string, key: number, chorusBeats: number, meter: number): ExpNote[] | null {
  if (meter !== 4) return null;
  const d = chartDrillData(`chart~std:${std}~${lh}~improv~form`, mod12(key - refHome(`std:${std}`).key));
  if (!d || d.meter !== meter) return null;
  const notes = d.evs.flatMap((e) => e.notes.filter((n) => n.hand === 'L').map((n): ExpNote => ({ pitch: n.pitch, beat: r6(e.beat), dur: r6(e.dur), hand: 'L' })));
  const end = notes.reduce((a, n) => Math.max(a, n.beat + n.dur), 0);
  return notes.length && end <= chorusBeats + 1e-6 ? notes : null;
}

// ───────────────────────────── the ladder's charts (SPEC-IMPROV-FOLD §6.2, Q7) ─────────────────────────────

/** A chart's own rules (improvRules ids: the note rule, the interval rule, the rhythm rule), as the brief names them. */
export function chartRules(n: number): string[] {
  const r = IMPROV_LEVELS.find((x) => x.n === n)?.rules;
  return r ? [r.note, r.interval, r.rhythm].filter((x): x is NonNullable<typeof x> => !!x) : [];
}
/** The kind of an engine take over one of the ladder's charts (charts.ts IMPROV_LEVELS; option = the chart's n). Not a
 *  step of the family: its takes write the block evidence (improvLog) through the take adapter, as the studio's did. */
export const CHART_KIND = 'is-chart';
const STYLE_FEEL: Record<string, StageFeel> = { swing: 'swing', bossa: 'latin', ballad: 'swing', waltz: 'waltz', latin: 'latin', rock: 'rock', funk: 'rock', straight: 'straight' };
/** A ladder chart as a stage of the one engine: its place on Level 0–8, its own changes (written in C here, moved to the
 *  take's key by the form), the band comping (no left-hand part: the chart's rules read the line, as in the studio). */
export function chartStage(n: number): ImprovStage | null {
  const L = IMPROV_LEVELS.find((x) => x.n === n);
  if (!L) return null;
  const meter = L.style === 'waltz' ? 3 : 4;
  const bars = parseChart(L.text, meter).bars;
  return {
    code: `c${n}`,
    chart: n,
    sub: 'lines',
    level: L.level,
    name: L.title,
    cards: [],
    form: { kind: 'chart', text: transposeChart(L.text, mod12(-L.home)), ...(L.minor ? { minor: true } : {}) },
    lh: 'none',
    tempo: [L.bpm, L.bpm],
    choruses: bars >= 8 ? 1 : 2,
    given: true,
    mode: L.minor ? 'minor' : 'major',
    feel: STYLE_FEEL[L.style] ?? 'swing',
    ...(meter === 3 ? { meter } : {}),
    minPerBar: 1,
    checks: [],
  };
}
/** The block key of a chart take (semitones above the chart as written) from the take's tonic. */
export const chartBlockKey = (n: number, tonic: number): number => mod12(tonic - (IMPROV_LEVELS.find((x) => x.n === n)?.home ?? 0));
/** The tonic a chart take plays in, for a block key. */
export const chartTonic = (n: number, blockKey: number): number => mod12(blockKey + (IMPROV_LEVELS.find((x) => x.n === n)?.home ?? 0));
/** An engine take over ladder chart `n` with block key `blockKey` (a round take passes its tempo). */
export function chartTakeSpec(n: number, blockKey: number, o: { tempo?: number; salt?: string } = {}): DrillSpec {
  const L = IMPROV_LEVELS.find((x) => x.n === n);
  return { family: STAGE_FAMILY as FamilyId, kind: CHART_KIND, key: chartTonic(n, blockKey), hands: 'R', option: n, ...(L?.minor ? { minor: true } : {}), ...(L?.style === 'swing' || L?.style === 'ballad' ? { swing: true } : {}), ...(o.tempo ? { tempo: o.tempo } : {}), ...(o.salt ? { salt: o.salt } : {}) };
}

/** Build one take of a stage (spec.option = the stage index, spec.salt = the take's fresh content). */
export function genImprovStage(s: DrillSpec): Drill {
  const i = (s.option ?? 0) % STAGES.length;
  // SPEC-STANDARDS-LIBRARY §13.1: a tune's Role take plays the stage's rule over the tune's whole form, one chorus, the LH
  // on the learner's comping rung (the Improvise Role, SPEC-LH-COMP-AXIS §3.2) or on the Solo-piano Role's chart pattern
  const tuneRec = s.tune ? standardById(s.tune.std) : undefined;
  // (the tune's own changes: no logical substitutions on a Role take, reharmonising is Harmonize's, SOLO §10.1)
  const chartSt = s.kind === CHART_KIND ? chartStage(s.option ?? 0) : null;
  const st: ImprovStage = chartSt ?? (tuneRec ? { ...STAGES[i], choruses: 1, given: false, form: { kind: 'std', ids: [tuneRec.id] } } : STAGES[i]);
  const key = mod12(s.key);
  const minor = st.mode === 'minor' || (st.mode === 'either' && !!s.minor);
  const turn = turnOf(s.salt);
  const feel = feelOf(st, turn);
  const form = stageForm(st, key, minor, s.salt);
  const meter = form.meter;
  const home = minor ? key + 3 : key;
  const chorusBeats = form.bars * meter;
  const cards = cardsFor(st, turn);
  const harris = cards.includes('harris');
  // logical substitutions (given stages from Level 5, never on a Harris stage), then the scale per chord (a Beyond-L8
  // stage plays as L8: stagePlayLevel)
  const level = stagePlayLevel(st);
  const tier = rotTierOf(level);
  const { formClass, h } = stageHarmony(st, form, key, harris);
  const sounding = h.map((x) => ({ at: x.at, beats: x.beats, root: x.sub ? x.sub.root : x.root, iv: x.sub ? x.sub.iv : x.iv, name: subName(x.sub, home) }));
  const plan = assignScales(h, harris ? 0 : tier, meter, form.bars, st.choruses, turnStats(harris ? 0 : tier, turn), (turn % 997) + 1);
  // a blues form (classified from its chords, never its name): the blues scale's notes are in scale on the form's own
  // I7, IV7 and V7 (a minor blues: its i and iv), not on its ii–Vs, secondary dominants or substitutions. Never on a
  // Harris stage: Harris material takes no modes or scale overlays (owner rule, as with the subs)
  const bluesPcs = [0, 3, 5, 6, 7, 10].map((x) => mod12(formClass.tonic + x));
  const scales: StageGoal['scales'] = plan.map((p) => {
    const root = p.span.sub ? p.span.sub.root : p.span.root;
    const cts = pcsOfChord(soundingOf(p.span));
    // a Harris stage: the chord's own tones plus the steps between them (no mode named); else the rotated scale
    const mode: ModeId = p.mode;
    const pcs = [...new Set([...cts, ...scalePcs(mode, root), ...(blueNotesAllowed({ harris }) && bluesSpan(p.span, formClass) ? bluesPcs : [])])];
    return { at: p.span.at, beats: p.span.beats, root, pcs, cts, sym: chordSym(root, p.span.sub ? p.span.sub.iv : p.span.iv, home, subName(p.span.sub, home)), mode: harris ? '' : mode };
  });
  // the whole take: choruses × the form
  const all: Span[] = [];
  for (let c = 0; c < st.choruses; c++) for (const { name, ...x } of sounding) all.push({ ...x, at: r6(x.at + c * chorusBeats), sym: chordSym(x.root, x.iv, home, name) });
  const beats = chorusBeats * st.choruses;
  // the chart: one entry per bar (a sustained chord's name again in its next bars)
  const chart: string[] = [];
  for (let b = 0; b < beats / meter - 1e-6; b++) {
    const inBar = all.filter((x) => x.at >= b * meter - 1e-6 && x.at < (b + 1) * meter - 1e-6).map((x) => ({ sym: x.sym, beats: Math.min(x.beats, (b + 1) * meter - x.at) }));
    chart.push(inBar.length ? barChartText(inBar) : all.filter((x) => x.at < b * meter).pop()?.sym ?? '%');
  }
  const spans = all.map((x) => ({ at: x.at, beats: x.beats, root: x.root, iv: x.iv }));
  const rand = stream(`mat:${s.salt ?? ''}:${st.code}:${key}`);
  const f = st.form;
  // free-window forms (calls, motif, quick study, trading) grade every note in time, both hands: the left hand is written
  // out exactly there (chord sets would accept a right-hand chord tone as the left hand's chord)
  const freeForm = isFreeForm(f);
  // SPEC-LH-COMP-AXIS §3: the comping hand is the take's rung (spec.lhComp: the learner's, chosen at the one seam,
  // lhCompTake), under the stage's own constraints (stageLhPlan); a spec without one serves the first rung (Q1, day one)
  const tuneLh = tuneRec && s.tune?.lh ? tuneLhNotes(tuneRec.id, s.tune.lh, key, chorusBeats, meter) : null;
  const lhPlan = !servesLeftHand(s) ? null : stageLhPlan(st, s.lhComp ?? defaultLhComp(level, PIANO_LH), { std: form.std, tuneLh: !!tuneLh });
  const lh0 = leftHand(lhPlan, all, meter, chorusBeats, turn, (minor ? MIN : MAJ).map((x) => mod12(key + x)), PIANO_LH);
  const lhPart = tuneLh ? { notes: tuneLh, sets: [] as typeof lh0.sets } : freeForm ? { notes: lh0.notes.map(({ chordId: _c, ...n }) => n), sets: [] as typeof lh0.sets } : lh0;
  const notes: ExpNote[] = [...lhPart.notes];
  let windows: [number, number][] = [[0, beats]];
  let listen: Drill['listen'] | undefined;
  let calls: StageGoal['calls'];
  let motif: StageGoal['motif'];
  // a written stage (the notation is the content); else a call to hear (ear) or the bars only (symbol)
  let written = false;
  const ctsAt = (b: number) => scales.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6)?.cts ?? [key];
  if (f.kind === 'calls') {
    // four 2-bar calls (the app plays them), each answered in the next 2 bars
    calls = [];
    const callNotes: NonNullable<Drill['listen']>['notes'] = [];
    const callWins: [number, number][] = [];
    windows = [];
    for (let c = 0; c < f.n; c++) {
      const at = c * 4 * meter;
      const w = degreeWalk(key, minor, f.range, 1, meter, rand, 67, ctsAt(at + meter)).map((n) => ({ ...n, beat: r6(n.beat + at) }));
      // the call's second bar: its last note held (a 2-bar call: one bar of notes, one held)
      if (w.length) w[w.length - 1].dur = r6(at + 2 * meter - 0.5 - w[w.length - 1].beat);
      for (const n of w) callNotes.push({ beat: n.beat, dur: n.dur, midi: [n.midi], inst: 'piano' });
      callWins.push([at, at + 2 * meter]);
      windows.push([at + 2 * meter, at + 4 * meter]);
      calls.push({ notes: w.map((n) => ({ beat: n.beat, midi: n.midi })), answer: [at + 2 * meter, at + 4 * meter] });
    }
    listen = { notes: callNotes, windows: callWins, ask: { en: 'Answer each call', he: 'ענו לכל קריאה' } };
  } else if (f.kind === 'motif') {
    // the motif: 3–5 notes, steps and 3rds, a dotted rhythm (Trinity's motivic stimulus), played and shown first
    const m0 = degreeWalk(key, minor, 7, f.motifBars, meter, rand, 67, ctsAt(0)).slice(0, f.motifBars === 2 ? 6 : 4);
    motif = m0;
    listen = { notes: m0.map((n) => ({ beat: n.beat, dur: n.dur, midi: [n.midi], inst: 'piano' as const })), windows: [[0, f.motifBars * meter]], ask: { en: 'Develop the motif', he: 'פתחו את המוטיב' } };
    windows = [[f.motifBars * meter, beats]];
  } else if (f.kind === 'quick') {
    // the given bars, written (read at sight): one hand in range, both hands from 4q (a simple bass line); then the
    // continuation in strict time without a pause
    const givenBeats = f.given * meter;
    const w = degreeWalk(key, minor, f.range, f.given, meter, rand, 67, ctsAt(givenBeats - meter));
    let last: [lo: number, hi: number] | null = null;
    const scaleRange = f.dyads ? scalePitches(key, minor, 67 - Math.floor(f.range / 2), 67 - Math.floor(f.range / 2) + f.range) : []; // the walk's own range
    w.forEach((n, k) => {
      const onBeat = Math.abs(n.beat - Math.round(n.beat)) < 1e-6;
      // 5q: the two-note chords move by at most a 3rd from one beat to the next (voice leading by default, owner
      // 2026-12-07): a beat note a 4th or more from the last chord's top takes the scale note nearest it within a 3rd
      // (never the passage's last note: it ends on a chord tone)
      if (f.dyads && onBeat && last && k < w.length - 1 && Math.abs(n.midi - last[1]) >= 5) {
        const top = last[1];
        const near = scaleRange.filter((p) => Math.abs(p - top) <= 4 && p !== top);
        if (near.length) n.midi = near.reduce((a, z) => (Math.abs(z - n.midi) < Math.abs(a - n.midi) ? z : a), near[0]);
      }
      notes.push({ pitch: n.midi, beat: n.beat, dur: n.dur, hand: 'R' });
      // 5q: RH two-note chords on the beats (a 3rd or 6th below, in the scale): of the 3rd and the 6th, the lower note
      // nearest the last one; a chord that would still move a 4th or more (the last note) stays a single note
      if (f.dyads && onBeat) {
        const below = scalePitches(key, minor, n.midi - 9, n.midi - 3).filter((p) => [3, 4, 8, 9].includes(n.midi - p));
        const prev = last;
        const d = prev === null ? below[0] : [...below].sort((a, z) => Math.abs(a - prev[0]) - Math.abs(z - prev[0]) || a - z)[0];
        if (d !== undefined && (prev === null || Math.max(Math.abs(d - prev[0]), Math.abs(n.midi - prev[1])) < 5)) {
          notes.push({ pitch: d, beat: n.beat, dur: n.dur, hand: 'R' });
          last = [d, n.midi];
        }
      }
    });
    windows = [[givenBeats, beats]];
    written = true;
  } else if (f.kind === 'trade') {
    // trading fours: the band's 4 bars, then yours
    windows = [];
    for (let b = 4 * meter; b < beats - 1e-6; b += 8 * meter) windows.push([b, Math.min(beats, b + 4 * meter)]);
  }
  // the play / rest pattern's rest bars are the learner's too (0a): windows stay whole, the pattern is the check
  const free = freeForm;
  // the split: above the comping hand's top (rootless voicings reach over middle C: the soloing right hand starts above
  // their top); a walking rung keeps the profile's line split (red team H2: the line never feeds the rule cards); none
  // without a comping hand (the quick studies with both hands: middle C)
  const lhPs = lhPart.notes.map((n) => n.pitch);
  const split = tuneLh ? PIANO_LH.split('written', lhPs) : !lhPlan ? undefined : st.lh === 'bassline' ? (f.kind === 'quick' && f.hands === 'RL' ? 60 : undefined) : PIANO_LH.split(lhPlan.kind, lhPs);
  // what the app gave to bring back, vary or answer (the motif, the calls: never a written passage, which is only played on from): its
  // notes are inside for the learner, over the chord they were given on, wherever it stands in the take (stageMeasure insidePcs)
  const toUse = [...(motif ?? []), ...(calls ?? []).flatMap((c) => c.notes)];
  for (const x of scales) {
    const over = toUse.filter((n) => scales.find((s) => n.beat >= s.at - 1e-6 && n.beat < s.at + s.beats - 1e-6)?.sym === x.sym);
    const extra = [...new Set(over.map((n) => mod12(n.midi)))].filter((pc) => !x.pcs.includes(pc)).sort((a, b) => a - b);
    if (extra.length) x.given = extra;
  }
  // targets for the target card at every change of chord
  const want = cards.map((c) => TARGET_CARDS[c]).find(Boolean) ?? (cards.includes('target-ct') ? null : undefined);
  const targets: StageGoal['targets'] = [];
  if (want !== undefined) {
    spans.forEach((x, k) => {
      const prev = spans[k - 1];
      if (prev && prev.root === x.root && prev.iv.join() === x.iv.join()) return;
      if (!windows.some(([a, z]) => x.at >= a - 1e-6 && x.at < z - 1e-6)) return;
      targets.push({ at: x.at, pcs: want ? targetPcs(x, want) : [...new Set(x.iv.slice(0, 4).map((v) => mod12(x.root + v)))] });
    });
  }
  // SPEC-FOCUS-NOTES: the mode over each chord, where the task names it or the sheet shows it (never on a Harris stage: no modes),
  // and whether it is played or only not contradicted (keyTable.ts MODAL_TASKS: the tune's own class, else the stage's)
  const named = level >= MODES_NAMED_FROM || (!tuneRec && namesMode(st.code));
  const modes = harris || !named ? [] : modeSpans(scales.map((x) => ({ at: r6(x.at), beats: r6(x.beats), root: x.root, mode: x.mode as ModeId, cts: x.given ? [...x.cts, ...x.given] : x.cts, sym: x.sym })), { meter, modal: isModalTask(form.std ?? st.code) });
  // B6 (the trial rule "play the color notes"): what the scale over each dominant and each I span of 2+ beats adds to its function's plain one
  const colour: NonNullable<StageGoal['colour']> = harris
    ? []
    : plan
        .filter((p) => p.span.beats >= 2 && (p.span.fn === 'I' || /^V/.test(p.span.fn) || p.span.fn === 'I7' || p.span.fn === 'IV7'))
        .map((p) => ({ pcs: spanColours(p), mode: p.mode, span: { at: r6(p.span.at), beats: r6(p.span.beats), root: p.span.root, iv: p.span.iv, q: p.span.q, fn: p.span.fn, ...(p.span.sub ? { sub: p.span.sub } : {}) } }))
        .filter((c) => c.pcs.length);
  // Q18 6g (SHADOW): the AABA's sections for the form check, every chorus: four sections of a quarter of the form (A, A,
  // the bridge, A), the bridge the third
  const sections = st.checks.includes('form') && form.bars % 4 === 0 ? Array.from({ length: st.choruses * 4 }, (_, k) => ({ at: r6((k * chorusBeats) / 4), beats: r6(chorusBeats / 4), bridge: k % 4 === 2 })) : [];
  const stage: StageGoal = {
    code: st.code,
    level,
    tonic: key,
    ...(lineRuleOf(st, cards, level) ? { line: lineRuleOf(st, cards, level) } : {}),
    checks: st.checks,
    feel,
    minPerBar: st.minPerBar,
    ...(cards.includes('rest-bar') ? { restBars: true as const } : {}),
    ...(split !== undefined ? { split } : {}),
    ...(lhPlan && lhPlan.kind !== 'written' ? { lhFree: lhPlan.kind } : {}),
    ...(lhPlan ? { lh: lhPlan.served } : {}),
    windows,
    scales: scales.map((x) => ({ ...x, at: r6(x.at), beats: r6(x.beats) })),
    chorusBeats,
    choruses: st.choruses,
    ...(calls ? { calls } : {}),
    ...(motif ? { motif } : {}),
    ...(targets.length ? { targets } : {}),
    ...(colour.length ? { colour } : {}),
    ...(modes.length ? { modes } : {}),
    ...(sections.length ? { sections } : {}),
    ...(chartSt ? { block: { n: s.option ?? 0, key: chartBlockKey(s.option ?? 0, key), rules: chartRules(s.option ?? 0), choruses: st.choruses } } : {}),
  };
  const phrase = st.checks.includes('phrase') ? { phrase: { pass: level >= 8 ? (['varied'] as const).slice() : level >= 3 ? (['organized', 'varied'] as const).slice() : (['monotonous', 'organized', 'varied'] as const).slice() } } : {};
  // a numeral progression never breaks at its dashes ("ii–V–" / "i" on a phone): word joiners around each en dash
  const nb = (x: string) => x.replace(/–/g, '⁠–⁠');
  const title: T2 = tuneRec
    ? { en: `${tuneRec.title.en} · ${KEY_NAME(key, minor)}`, he: isoLatinRest(`${FSI}${tuneRec.title.en}${PDI} · ${KEY_NAME(key, minor)}`) }
    : { en: `${nb(st.name.en)} · ${KEY_NAME(key, minor)}`, he: `${nb(st.name.he)} · ${KEY_NAME(key, minor)}` };
  notes.sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  // (each written note by the chord it sounds over, a pushed one by the chord it comes early for: spelling.ts, a name only where the key
  // signature would write another)
  const takeKey = takeKeyOf({ keySig: SIG[mod12(home)], spec: { key } });
  for (const n of notes) {
    const over = (b: number) => scales.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6);
    const here = over(n.beat);
    const next = over(n.beat + 0.5);
    const name = noteOver(n.pitch, next && !here?.cts.includes(mod12(n.pitch)) && next.cts.includes(mod12(n.pitch)) ? next : here, takeKey);
    if (name !== noteOver(n.pitch, null, { ...takeKey, minor: false })) n.spell = name;
  }
  return {
    spec: { ...s, key, ...(minor && st.mode !== 'major' ? { minor: true } : {}) },
    itemId: itemIdOf({ ...s, key }),
    title,
    notes,
    beats,
    meter,
    keySig: SIG[mod12(home)],
    goal: {
      evenness: false,
      hands: false,
      ...(lhPart.sets.length ? { chordSets: lhPart.sets } : {}),
      ...(free ? { free: { windows, scale: scales.map((x) => ({ from: x.at, to: x.at + x.beats, pcs: x.pcs })), minPerBar: st.minPerBar, model: [] } } : {}),
      improv: { cards, spans, ...(st.cardPass ? { pass: { ...st.cardPass } } : {}) },
      ...(st.playRest ? { playRest: { play: st.playRest[0], rest: st.playRest[1] } } : {}),
      ...phrase,
      stage,
    },
    startBpm: s.tempo ?? st.tempo[0],
    chart,
    modes: written ? ['staff'] : listen ? ['ear'] : ['symbol'],
    ...(!written && !listen ? { reveal: 'after' as const } : {}),
    // (no left hand under it: every note played is the line)
    ...(!free ? { freeAbove: split ?? 0 } : {}),
    ...(listen ? { listen } : {}),
    ...bandOf(feel, st.code === '0a'),
  };
}

// ───────────────────────────── the family ─────────────────────────────

/** The spec template of a stage in a mode (an "either" stage has a major and a minor twin). */
function specsOf(st: ImprovStage, i: number): SpecTemplate[] {
  const base = { family: STAGE_FAMILY as FamilyId, kind: 'is-stage', hands: (st.lh === 'none' ? 'R' : 'RL') as 'R' | 'RL', option: i, tempo: st.tempo[0], ...(st.feel === 'swing' ? { swing: true } : {}) };
  if (st.mode === 'major') return [base];
  if (st.mode === 'minor') return [{ ...base, minor: true }];
  return [base, { ...base, minor: true }];
}

/** The spec template of stage `i` in a mode (the step's own template: its item id is the stage's item in a key). */
export function stageSpecOf(i: number, minor: boolean): SpecTemplate {
  const xs = specsOf(STAGES[i], i);
  return xs.find((x) => !!x.minor === minor) ?? xs[0];
}

/** The family: one step per stage (`k-istage-<n>`), all 12 keys, the stage's tempo band as the step's tempo. */
export function improvStageFamily(): FamilyDef {
  return {
    id: STAGE_FAMILY as FamilyId,
    title: { en: 'The improvisation ladder', he: 'סולם האלתור' },
    levels: STAGES.map((st, i): LevelDef => ({ id: stageStepId(i), level: i + 1, title: st.name, specs: specsOf(st, i), keys: ALL12, tempo: st.tempo })),
  };
}

/**
 * SPEC-LH-COMP-AXIS v0.2 §3.1 "Where it is called": THE one place a stage take gets its comping rung — a tune's role take, or a
 * take of Solo piano's own comping row (`take.solo`); in Improvisation it takes a comping hand away, never adds one. Every module's stage
 * take (the key session, by topic, the daily workout's blocks, rounds, assigned challenges, the tune Improvise role) runs
 * through the drill runner's take line (ui/Drills.tsx DrillRun), and the level test's through its probe line; both call
 * this, and nothing else writes `spec.lhComp`. The learner's rung (lhRungFor) is written into the spec (a replay, a
 * transcript or Encore regenerates the take as played) and the comping hand of the take is replaced by the rung's — the
 * take's item id, title, rules and constraints stay as they were (a round's constraint take keeps its constraints). A hand
 * rule's take keeps the rule's left hand (§3.2 row 1); a stage with no comping hand, a tune's written LH pattern, a chart
 * take or a non-stage drill is returned as it is. Pure.
 */
export function lhCompTake(d: Drill, learner: LhLearner, take: LhTakeCtx, profile: LhCompProfile = PIANO_LH): Drill {
  const g0 = d.goal.stage;
  if (d.spec.family !== STAGE_FAMILY || d.spec.kind !== 'is-stage' || !g0) return d;
  // Improvisation: the right hand's line, no comping hand (servesLeftHand) — unless a challenge's rule asks for shells
  const shells = (g0.constraints ?? []).some((c) => c.card === 'lh-shells');
  if (!d.spec.tune && !take.solo && !shells) return d.spec.lhComp ? withComp(d, undefined) : d;
  const st = STAGES[(d.spec.option ?? 0) % STAGES.length];
  if (st.lh === 'none' || d.spec.tune?.lh || (g0.constraints ?? []).some((c) => HAND_CARDS.has(c.card))) return d;
  // (lhRungFor's `frontier` is a boolean beside the rung; the spec keeps the mark only when it is set)
  const { tier: _t, frontier, ...rung } = lhRungFor({ level: stagePlayLevel(st) }, take, learner, profile);
  void _t;
  const comp: LhComp = frontier ? { ...rung, frontier: true } : rung;
  if (d.spec.lhComp && JSON.stringify(d.spec.lhComp) === JSON.stringify(comp)) return d;
  return withComp(d, comp);
}

/** Solo piano's comping row, as its screens name it (ui/LhCompSteps.tsx, the run's title). */
export const LH_COMP_TITLE = { en: 'Left hand under an improvised line', he: 'יד שמאל מתחת לקו מאולתר' };
/**
 * The improvisation stages as that row runs them: the same steps and item ids, each over a comping hand (the first rung;
 * lhCompTake puts the learner's in each take), so the session's plan, goals and glyphs show both hands too.
 */
export function soloCompFamily(f: FamilyDef): FamilyDef {
  const comped = (s: LevelDef['specs'][number]): LevelDef['specs'][number] => {
    const st = STAGES[((s as DrillSpec).option ?? 0) % STAGES.length];
    return st.lh === 'none' ? s : { ...s, lhComp: defaultLhComp(stagePlayLevel(st), PIANO_LH) };
  };
  return { ...f, title: LH_COMP_TITLE, levels: f.levels.map((l) => ({ ...l, specs: l.specs.map(comped) })) };
}

/** The take with its comping hand rebuilt as `comp` says (undefined: none); all else as it was. */
function withComp(d: Drill, comp: LhComp | undefined): Drill {
  const { lhComp: _was, ...spec0 } = d.spec;
  void _was;
  const spec: DrillSpec = comp ? { ...spec0, lhComp: comp } : spec0;
  const g = genImprovStage(spec);
  const { split: _s, lhFree: _l, lh: _h, ...stage0 } = d.goal.stage!;
  void _s;
  void _l;
  void _h;
  const ng = g.goal.stage;
  const stage: StageGoal = { ...stage0, ...(ng?.split !== undefined ? { split: ng.split } : {}), ...(ng?.lhFree ? { lhFree: ng.lhFree } : {}), ...(ng?.lh ? { lh: ng.lh } : {}) };
  const { chordSets: _c, ...goal0 } = d.goal;
  void _c;
  const { freeAbove: _a, ...rest } = d;
  void _a;
  const notes = [...d.notes.filter((n) => n.hand !== 'L'), ...g.notes.filter((n) => n.hand === 'L')].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  return withSig({ ...rest, spec, notes, goal: { ...goal0, ...(g.goal.chordSets?.length ? { chordSets: g.goal.chordSets } : {}), stage }, ...(g.freeAbove !== undefined ? { freeAbove: g.freeAbove } : {}) });
}

/**
 * W5 (§5.4): a stage's lick cards count the learner's own pool only — the licks played at all or chosen (vocab.lickPool),
 * by id; an empty pool counts none (never the whole library). Other drills are returned as they are.
 */
export function withLickPool(d: Drill, poolIds: readonly string[], /** lick-new-key: per lick, its closed keys (vocab.closedKeys, the same source Play-along read). */ closed?: Record<string, number[]>): Drill {
  if (d.spec.family !== STAGE_FAMILY || !d.goal.improv) return d;
  // (B11: a round with the lick duty counts the same pool)
  if (!d.goal.improv.cards.some((c) => /lick/.test(c)) && !d.goal.stage?.constraints?.some((c) => c.id === 'duty-lick')) return d;
  return { ...d, goal: { ...d.goal, improv: { ...d.goal.improv, licks: [...poolIds], ...(closed ? { closed } : {}) } } };
}

/** Is this an unseen / fresh-content stage (its take draws new material from the salt)? */
export const isFreshStage = (option: number | undefined): boolean => !STAGES[(option ?? 0) % STAGES.length]?.given;

/**
 * The take's scale line (the lead sheet's "which scale over which chord"): the first chorus's distinct chords with their
 * scale, [G7, Mixolydian], [Cmaj7, Lydian]; empty on a Harris stage, below Level 5 (the default scale needs no naming).
 */
export function stageScaleLine(g: StageGoal, lang: 'en' | 'he'): { sym: string; name: string }[] {
  if (g.level < MODES_NAMED_FROM) return [];
  const seen = new Set<string>();
  const out: { sym: string; name: string }[] = [];
  for (const x of g.scales) {
    if (x.at >= g.chorusBeats - 1e-6 || !x.mode) continue;
    const k = `${x.sym}|${x.mode}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const name = scaleName(x.mode, lang);
    if (name) out.push({ sym: x.sym, name });
  }
  return out.slice(0, 4);
}

/** The mode name of a scale (the lead sheet's scale line; empty on a Harris stage). */
export const scaleName = (mode: string, lang: 'en' | 'he'): string => {
  const n = (MODE_NAMES as Record<string, { en: string; he: string }>)[mode]?.[lang] ?? '';
  // Hebrew: an alteration with its degree ("♮2", "♭9") is one left-to-right unit inside the right-to-left name
  return lang === 'he' ? isoLatin(n).replace(/[♮♭♯]\d+/g, (m) => `⁦${m}⁩`) : n;
};
