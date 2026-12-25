// What an improvisation take actually played against its stage's target (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §5.2,
// chunk B5). Pure: the analyzer (analyze.ts) calls `measureStage` on every take of a stage and turns `stageFactors`
// into the take's factors; the one-line "why" is the worst factor (diagnostic feedback, owner 2026-11-29 / 2026-12-11:
// every non-pass names what was measured, the target and how to fix it).
//
// Measures (each on the improvised line: the right hand above the left hand's comp, inside the learner's windows):
//   • strong beats: chord tones on beats 1 and 3 (1 in 3/4; 1 and 4 in 6/8 and 5/4 groupings: 1 and 3 of 5);
//   • target hits: the note landed on at each change against the targets of the stage's target card (a guide tone,
//     the 3rd, a chord tone) — the cards themselves stay the rule-card checks (analyze.improvChecks);
//   • in scale: the share of the line's time in the scale shown over each chord (the lead sheet's rotating scale per
//     chord, rotation.ts assignScales; a half step into the next note counts as inside, as freeStats does);
//   • continuity: thin bars (fewer notes than the stage's minPerBar) and the longest silence inside the windows;
//   • time feel: the tempo the line ran at against the click (rushing / dragging), its steadiness on the eighth grid,
//     and the swing ratio against the stage's feel;
//   • chorus variety (≥ 2 choruses), continuation gap (quick study, call and response), answer-the-call, motif
//     recurrence, ends on a chord tone, novelty against reference lines.
// The constants marked "guess" are §11 #17's: calibrated on recorded takes later (B5h), never pass-rule constants.

import { playingProfile, type PlayingProfile } from './profile';
import type { Drill, PlayedNote } from '../drills/types';
import { playRestBars } from '../phraseOrg';
import { isoLatin, tempoMark, FSI, LRI, PDI } from '../drills/isoLatin';
import type { HarmonySpan } from '../rotation';
import { MODE_SHARE } from '../verdict/keyNotes';
import { EARLY_BEATS, LH_LINE_TOP, RULE_CARDS, cardKept, checkCard } from '../ruleCards';
import type { ModeId } from '../modes';
import { countNoun } from '../plural';
import { tfChip, tfTake, type TfRule } from './timeFeel';

const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
const EPS = 1e-6;

export type StageCheckId = 'playRest' | 'phrase' | 'endsCt' | 'contGap' | 'variety' | 'feel' | 'answerCall' | 'motif' | 'given' | 'strongCt' | 'form';

/** What the generator writes into drill.goal.stage. */
export interface StageGoal {
  code: string;
  level: number;
  checks: StageCheckId[];
  /** The take's feel (a rotating stage: this take's). */
  feel: 'swing' | 'straight' | 'rock' | 'latin' | 'waltz';
  minPerBar: number;
  /**
   * The `rest-bar` card is in force (1a, 2b, 3a): a bar with no note at all, right after a bar with notes (a phrase end),
   * is the rest the card asks for, not a thin bar. At most 1 bar in 4 of the windows (more silence is still thin), and
   * never two in a row. (0a's `playRest` check exempts its own play / rest pattern wholesale.)
   */
  restBars?: true;
  /**
   * SPEC-VARIATION-STEPS §9.5: a space constraint take (space-rest, space-call): the longest silence the line may hold
   * grows by one bar (with `restBars`, the rest the rule asks for is never a broken line). The constraint item's goal
   * only: the plain stage keeps its frozen pass rule.
   */
  restGap?: true;
  /** SPEC-VARIATION-STEPS §10.2: the session's on-the-beat baseline take (4 bars, "improvise as usual, right on the
   *  beat"): a reference, never practice — TAKE_KIND `baseline`, no step-down, no calibration nudge. */
  tfBaseline?: true;
  /** The improvised line is the notes at or above this pitch (the LH comps below); absent = every note in the windows. */
  split?: number;
  /**
   * SPEC-LH-COMP-AXIS §3.3 (Q3, red team H2): a walking rung — the comping hand is the learner's own line under the split
   * (no written LH notes), graded by lhAccomp ('line': bass in 2, strong beats; 'line4': walking in 4).
   */
  lhFree?: 'line' | 'line4';
  /**
   * SPEC-LH-COMP-AXIS §3.1–§3.2: the comping hand this take serves, after the stage's own constraints — the rung or form
   * voicing (`v`), the rhythm rung, the tier (the voicing's level), why it was chosen ('level': the learner's level in
   * `by`; 'stage': the stage's level stood in, Q1; 'form': the stage's form fixed or capped it), the frontier mark and the
   * session step-down. Absent: no comping hand (lh none, a tune's written pattern, a hand rule).
   */
  lh?: { v: string; r: import('./lhRung').LhRhythmRung; tier: number; why: 'level' | 'stage' | 'form'; by?: { sub: string; level: number }; frontier?: true; down?: true; mix?: string[]; mic?: true };
  /** Where the learner improvises (beats). */
  windows: [number, number][];
  /** The scale shown over each chord (the lead sheet; rotation.ts), with the chord's tones. */
  scales: {
    at: number; beats: number; root: number; pcs: number[]; cts: number[]; sym: string; mode: string;
    /** Notes outside the scale that the app itself gave over this chord, in the motif or the call the learner is to bring back, vary or
     *  answer: never outside in this take (insidePcs). The scale shown stays `pcs`. */
    given?: number[];
  }[];
  /** Beats per chorus and the number of choruses (chorus variety). */
  chorusBeats: number;
  choruses: number;
  /** App calls (0b, 1c): the call's notes and the answer window that follows. */
  calls?: { notes: { beat: number; midi: number }[]; answer: [number, number] }[];
  /** The motif to develop (2c, 6d). */
  motif?: { beat: number; midi: number; dur: number }[];
  /** Targets per change for the target card (pitch classes), from the stage's cards. */
  targets?: { at: number; pcs: number[] }[];
  /**
   * The line rule in force on the improvised line (A5 M1, M1b; stageGen lineRuleOf): 'steps' = a singing line (most moves by step, a big
   * leap answered by a step back); 'figure' = one figure kept in every bar (for a step whose rule is an arpeggio). Absent: none (Level 0,
   * the vocabulary steps, a chart's block, a take under an interval, rhythm, arpeggio or lick card). Judged only in a take that counts (`scored`).
   */
  line?: 'steps' | 'figure';
  /** The take's tonic (pitch class 0-11): the novelty check reads a line by the degree of each note, in any key. Absent: 0. */
  tonic?: number;
  /** Reference lines for the novelty check: the step's last clean takes (at most `STAGE_LIMITS.noveltyTakes`, newest last), each as `stageLineRef` leaves it. */
  refs?: LineRef[];
  /**
   * The modes the task names or the sheet shows over the chords (docs/SPEC-FOCUS-NOTES.md; graded by verdict/keyNotes.ts
   * modeFault): absent on a Harris stage and where no mode is named.
   */
  modes?: import('../verdict/keyNotes').ModeSpan[];
  /**
   * B6, for the trial rule "play the color notes" only: the rotating scale over each dominant span and each I span of 2+ beats that has colour notes (the pitch
   * classes the scale adds over its function's plain scale: Mixolydian over V, Ionian over I; rotation.ts colourNotes).
   * Absent on a Harris stage (no modes) and where the scale shown is the plain one.
   */
  colour?: { pcs: number[]; mode: ModeId; span: Omit<HarmonySpan, 'key'> }[];
  /**
   * B11, SHADOW: the round's constraints (a constraint take: variationAxes.ts stageConstraint), each a rule card measured
   * on the improvised line with its parameters (the duty's N, the density blocks). Shown with a legend; they never change
   * a verdict until the 2027-01-08 review, and they never enter stageFactors.
   */
  constraints?: StageConstraintGoal[];
  /** SPEC-VARIATION-STEPS §6: the step-down took these rules off for now (shown struck through, with a legend; they
   *  come back after the clean easier takes). */
  stepOff?: StageConstraintGoal[];
  /**
   * Q18, SHADOW (6g, the `form` check): the AABA's sections, every chorus (beats), the bridge marked. The form check reads
   * whether each section was played inside its own changes and whether the bridge entry landed on the bridge's first
   * chord. Never a factor or a pass until the 2027-01-08 review.
   */
  sections?: { at: number; beats: number; bridge: boolean }[];
  /**
   * SPEC-IMPROV-FOLD §6.2 (owner 2026-12-20): a take over one of the ladder's charts (charts.ts IMPROV_LEVELS n, the
   * `is-chart` takes): the chart, its key (semitones above the chart as written), the chart's own rules (improvRules
   * ids, graded by the one block writer through the take adapter) and the choruses. Its result is the block verdict.
   */
  block?: { n: number; key: number; rules: string[]; choruses: number };
}
/** One constraint of a round (the same shape as variationAxes StageConstraint; kept here so the measure needs no Drills import). */
export interface StageConstraintGoal {
  id: string;
  card: string;
  every?: number | 'chord';
  density?: { block: 1 | 2; dense: number; unbroken?: boolean };
  /** SPEC-VARIATION-STEPS §9: the items needed to score it (absent: any). */
  min?: number;
  /** §10: the session baseline's mean on-beat offset (ms, the stored delay added back). */
  tfBase?: number;
}
/** One constraint's result: the card's items kept of measured, and whether the card's pass share was met. */
export interface ConstraintResult {
  id: string;
  card: string;
  ok: number;
  total: number;
  kept: boolean;
  /** Fewer items than the constraint's `min` (SPEC-VARIATION-STEPS §9): not scored — no chip, no mark, neutral for the
   *  step-down; never a zero shown. */
  unscored?: true;
  /** §10 time feel: the measured shift against the baseline (ms), its spread and the on-beat notes read. */
  tf?: { delta: number; sd: number; n: number };
}
/** Inputs measureStage reads beyond the played notes (SPEC-VARIATION-STEPS §9.7, §10.5). */
export interface StageMeasureOpts {
  /** The device's velocity bands for p and f (analyze.ts velocityBand on the calibration): dyn-p / dyn-f. */
  velBand?: { p: [number, number]; f: [number, number] };
  /** §10.5 guard 1: the take's notes unshifted, with the route's stored delay added back — the time-feel cards read only
   *  these, on the first grading and on a steadyOffset regrade alike. */
  rawPlayed?: readonly PlayedNote[];
  /** The take's named lick where it was heard: its span and its written onsets (beats). A bar it fills asks for the lick's own
   *  notes there, not for the stage's count (a whole note in the lick's last bar, 2026-12-23). */
  lick?: readonly { from: number; to: number; on: readonly number[] }[];
}

export interface StageMeasure {
  /** Notes in the improvised line. */
  notes: number;
  /** Chord tones on the strong beats / strong-beat notes. */
  strong: { ok: number; of: number };
  /** The improvised bars of the take (the windows, rest bars included). */
  bars: number;
  /** The take counts for the line's rules (A5 M10): STAGE_LIMITS.scoredBars improvised bars or more, in answers of STAGE_LIMITS.answerBars or more (two-bar answers are practice). */
  scored: boolean;
  /** The singing line / one figure kept (goal.line), measured only in a take that counts; null otherwise. */
  line: LineMeasure | null;
  /** Changes landed on a target / changes with a note (target cards only). */
  targets: { hit: number; of: number } | null;
  /** Share of the line's time inside the scale shown over each chord (0..1); worst chord by notes outside. */
  inScale: number;
  worstChord: string | null;
  /** Bars below minPerBar; the longest silence inside the windows (beats). */
  thinBars: number;
  /** The thin bars by number (from 1). */
  thinAt?: number[];
  longestGap: number;
  /** Tempo the line ran at ÷ the click (1 = with it); steadiness on the eighth grid (beat SD); null under 6 notes. */
  tempoRatio: number | null;
  steadiness: number | null;
  /** Median swing ratio of on-beat / off-beat eighth pairs (null under 3 pairs). */
  swing: number | null;
  /**
   * SHADOW (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §3, B2 / B3): onsets of the top line per beat of the windows (allowed rest
   * bars left out); the share of onsets on an eighth (beat fraction 0.35–0.65, swung eighths straightened); the longest
   * silence with the allowed rest bars taken out; bars under the LEVEL's minPerBar (the table's, not the stage's); and
   * the items checked against the level's row. Nothing here is a factor: it never changes a verdict (until the 2027-01-08 review).
   */
  npb: number | null;
  eighthShare: number | null;
  gapShadow: number;
  thinShadow: number;
  shadow: ShadowItem[];
  /** Share of chorus 2's 4-note interval patterns already in chorus 1 (null with one chorus or too few notes). */
  repeatShare: number | null;
  /** Worst beats from a window's start to its first note (quick study, calls). */
  contGap: number | null;
  /** Answers that answered the call / calls. */
  answers: { ok: number; of: number } | null;
  /** Times the motif's interval or rhythm cell came back. */
  motifBack: number | null;
  /** The line ends on a chord tone of the last chord. */
  endsCt: boolean | null;
  /** The highest aligned share (`alignedShare`: notes on the same beat and degree) of the line in one of the reference lines; null without references or under 6 notes. */
  novelty: number | null;
  /** B11, SHADOW: the round's constraints and their results (absent on a plain take). */
  constraints?: ConstraintResult[];
}

/** One level's density row (REVIEW-IMPROV-LADDER §3.2; guesses [I], calibrated in B15 on the owner's takes). */
export interface LevelRow {
  /** Onsets of the top line per beat. */
  npb: number;
  /** Share of onsets on an eighth (null: not asked at this level). */
  eighth: number | null;
  /** The longest silence, beats. */
  gap: number;
  /** Notes in every bar (the pass rule's floor is the stage's own `minPerBar`, which stays as it was: pass rules are frozen). */
  minPerBar: number;
}
/** What a shadow measure checks: id, the value played, the target and whether it was met. */
export interface ShadowItem {
  id: 'npb' | 'eighth' | 'gap' | 'bars' | 'swing' | 'form' | 'bridge';
  value: number;
  target: number;
  ok: boolean;
  /** bars: the bars of the windows (rest bars the stage allows left out), so the count reads as a share. */
  of?: number;
  /** npb only: the target was eased for a tempo above ♩180. */
  eased?: true;
  /** bridge only: the bar the (first) bridge starts on, 1-based (bar 17 of a 32-bar AABA). */
  bar?: number;
}
const BY_LEVEL: readonly LevelRow[] = [
  { npb: 0.25, eighth: null, gap: 8, minPerBar: 1 },
  { npb: 0.5, eighth: null, gap: 4, minPerBar: 2 },
  { npb: 0.75, eighth: null, gap: 3, minPerBar: 3 },
  { npb: 1.0, eighth: null, gap: 2, minPerBar: 4 },
  { npb: 1.25, eighth: 0.25, gap: 2, minPerBar: 4 },
  { npb: 1.5, eighth: 0.35, gap: 2, minPerBar: 5 },
  { npb: 1.5, eighth: 0.45, gap: 1.5, minPerBar: 6 },
  { npb: 1.6, eighth: 0.5, gap: 1.5, minPerBar: 6 },
  { npb: 1.75, eighth: 0.55, gap: 1.5, minPerBar: 7 },
];

/** §5.2 / §11 #17 constants (guesses; calibrated in B5h). */
export const STAGE_LIMITS = {
  /** The §3.2 table by level (shadow only). */
  byLevel: BY_LEVEL,
  /** Above this tempo the npb target is scaled by 180/♩ and never goes under `npbFloor` (a physical limit). */
  npbReliefAbove: 180,
  npbFloor: 1.25,
  /** A beat fraction inside this band is an eighth. */
  eighthBand: [0.35, 0.65] as readonly [number, number],
  /** The swing ratio is asked on swing stages from this level (B3, shadow; lower bound only). */
  swingFrom: 3,
  inScale: 0.85,
  strongCt: 0.5,
  strongCtStrict: 0.8,
  tempoRush: 0.04,
  steadiness: 0.12,
  swingLo: 1.3,
  /** The share of the spans of a named mode that need its telling note (SPEC-FOCUS-NOTES, judged since 2026-12-23). */
  colour: MODE_SHARE,
  /** Q18 (shadow, guess): a section of the form is kept when this share of its line's time is inside its own changes. */
  formSection: 0.75,
  swingHi: 3.2,
  straightHi: 1.25,
  repeatShare: 0.6,
  contGap: 1,
  answerShare: 0.75,
  echo: 0.7,
  answerNotes: 3,
  motifBack: 2,
  /** M9: a take this much like one of the last `noveltyTakes` clean takes (note by note, `alignedShare`) is practice only; a line of fewer than `noveltyNotes` notes is not judged. */
  novelty: 0.6,
  noveltyTakes: 10,
  noveltyNotes: 6,
  /** The longest silence (bars) before it reads as a broken line (rest bars of the stage excepted). */
  gapBars: 3,
  /** A take counts for the line's rules (strong beats however few, the singing line) with this many improvised bars (A5 M10), in answers of `answerBars` or more; a shorter one is practice. */
  scoredBars: 8,
  answerBars: 4,
  /** M1, the singing line: the share of pitch-changing moves that are a half or whole step; a leap of `leapSemis` or more (a minor 6th) is answered by a step back (one fault allowed in 8 bars); nothing over an octave; under `lineMoves` moves it is not judged. */
  stepShare: 0.4,
  leapSemis: 8,
  lineMoves: 6,
  /** M1b, one figure kept: the share of the bars (after the first, cadence bars out) that keep bar 1's rhythm, directions and chord tones; under `figureBars` such bars it is not judged. */
  figureShare: 0.75,
  figureBars: 3,
  /** A last bar whose last note is held this long (beats; at most the bar) is the ending, not a thin bar (A5 §5 fault 4, M5: two beats to the end). */
  finalLong: 2,
} as const;

/** The pitch classes that count as inside over a chord: the scale shown, and what the app itself gave over it. The one list the measure,
 *  the rule card (analyze.ts improvChecks), the colours and the words read. */
export const insidePcs = (s: Pick<StageGoal['scales'][number], 'pcs' | 'given'>): number[] => (s.given?.length ? [...s.pcs, ...s.given] : s.pcs);

type N = { beat: number; raw: number; dur: number; midi: number; vel?: number };

/** The level's row (levels past the table use the top row). */
export const levelRow = (level: number): LevelRow => BY_LEVEL[Math.max(0, Math.min(BY_LEVEL.length - 1, Math.round(level)))];
/** The npb target at a tempo: the row's, eased above ♩180 by 180/♩ (never under 1.25, and never raised above the row's own). */
export function npbTarget(level: number, bpm: number): { target: number; eased: boolean } {
  const row = levelRow(level).npb;
  if (!(bpm > STAGE_LIMITS.npbReliefAbove)) return { target: row, eased: false };
  const scaled = Math.max(Math.min(row, STAGE_LIMITS.npbFloor), (row * STAGE_LIMITS.npbReliefAbove) / bpm);
  return { target: Math.round(scaled * 100) / 100, eased: scaled < row - EPS };
}

const inWin = (wins: [number, number][], b: number): boolean => wins.some(([a, z]) => b >= a - 0.25 && b < z - 0.25 + EPS);

/** The improvised line in beats: raw (as played) and straight (swung 8ths straightened when the feel swings). */
export function stageLine(g: StageGoal, bpm: number, played: readonly PlayedNote[]): N[] {
  const beatMs = 60000 / bpm;
  const swing = g.feel === 'swing';
  const straight = (b: number) => {
    if (!swing) return b;
    const f = b - Math.floor(b);
    return Math.floor(b) + (f <= 2 / 3 ? f * 0.75 : 0.5 + (f - 2 / 3) * 1.5);
  };
  return played
    .filter((p) => g.split === undefined || p.pitch >= g.split)
    .map((p) => {
      const raw = p.on / beatMs;
      const end = p.off !== null && p.off > p.on ? p.off / beatMs : raw + 0.45;
      return { raw, beat: straight(raw), dur: Math.max(0.05, straight(end) - straight(raw)), midi: p.pitch, ...(Number.isFinite(p.vel) ? { vel: p.vel } : {}) };
    })
    .filter((n) => inWin(g.windows, n.beat))
    .sort((a, b) => a.beat - b.beat || a.midi - b.midi);
}

/**
 * SPEC-IMPROV-FOLD (owner 2026-12-20): every note of a take as captured — pitch, onset and length in beats from the form's
 * first beat (the raw clock, swing not straightened), velocity, the hand (below the take's split: the left hand; a take
 * with no split: inferred by register, improv/transcript.ts inferHands) — with what the take's rules say of it. Kept on the
 * take's result for the played-line transcript (docs/mockups/improv-transcript.html, owner 2026-12-21) and the two-hand
 * takes. Owner 2026-12-20, two verdicts only:
 *   rule 'in'   by this take's rules (the note pool in force: a 3rd-and-7th or chord-tone pool, a chart's chord-tone rule,
 *               else the scale shown over the chord — where a chromatic note resolving by a half step into the pool within a
 *               beat is inside too, `appr`, as the stage's own in-scale measure counts it);
 *   rule 'out'  not by the rules (shown red; nothing in between).
 * `elsewhere` is information for a "Why?" line only, never a third state: an 'out' note that is sound jazz in general (a
 * chromatic approach resolving by a half step into an allowed note within a beat, or a note of the chord's scale under a
 * stricter pool). `ct`: a chord tone of the chord sounding — the one class an open take (no rules, Play-along) shows.
 * INFORMATION ONLY: no grade reads this list (the stage's measures and pass rules are unchanged).
 */
export interface CapturedNote {
  beat: number;
  dur: number;
  midi: number;
  vel?: number;
  hand: 'L' | 'R' | 'unknown';
  rule: 'in' | 'out';
  elsewhere?: true;
  /** A chromatic approach resolved by a half step into the pool within a beat, where the rules allow approach notes (the
   *  scale pool): 'in', drawn with an arc to its target. */
  appr?: true;
  /** Played in a bar the task rests (goal.playRest): 'out', whatever its pitch. */
  rest?: true;
  ct: boolean;
}
/** The note pool a take's rules allow: a 3rd-and-7th pool, chord tones only, or the scale shown over each chord. */
export type PoolKind = '37' | 'ct' | 'scale';
export function poolKindOf(g: Pick<StageGoal, 'constraints' | 'block'>): PoolKind {
  const ids = new Set((g.constraints ?? []).map((c) => c.id));
  if (ids.has('pool-37')) return '37';
  if (ids.has('pool-ct') || (g.block?.rules ?? []).includes('chord-tones')) return 'ct';
  return 'scale';
}
/** One note on the form's beat clock (a take's raw notes, or the live notes heard so far). */
export interface BeatNoteIn {
  beat: number;
  dur: number;
  midi: number;
  vel?: number;
  hand?: 'L' | 'R' | 'unknown';
}
/**
 * The left / right hand of notes with no hand: by register — two clusters of pitch with a gap of a 4th or more between
 * them and at least three notes each, the lower one the left hand; else every note is the right hand. A lower cluster that
 * never sounds with the upper one is one hand's line that goes down (owner 2026-12-22: no left hand is asked for). Pure.
 */
export function inferHands<T extends { midi: number; beat?: number; dur?: number }>(ns: readonly T[]): ('L' | 'R')[] {
  if (ns.length < 6) return ns.map(() => 'R');
  const ps = [...new Set(ns.map((n) => n.midi))].sort((a, b) => a - b);
  let best: { gap: number; at: number } | null = null;
  for (let k = 1; k < ps.length; k++) {
    const gap = ps[k] - ps[k - 1];
    const lo = ns.filter((n) => n.midi < ps[k]).length;
    const hi = ns.length - lo;
    if (gap >= 5 && lo >= 3 && hi >= 3 && ps[k - 1] <= 67 && (!best || gap > best.gap)) best = { gap, at: ps[k] };
  }
  if (best) {
    const at = best.at;
    const lows = ns.filter((n) => n.midi < at);
    const highs = ns.filter((n) => n.midi >= at);
    const timed = ns.every((n) => n.beat !== undefined && n.dur !== undefined);
    const sounds = (l: T) => highs.some((h) => Math.min(l.beat! + l.dur!, h.beat! + h.dur!) - Math.max(l.beat!, h.beat!) >= 0.2);
    if (timed && 2 * lows.filter(sounds).length < lows.length) best = null;
  }
  if (best) return ns.map((n) => (n.midi < best!.at ? 'L' : 'R'));
  // (no such gap: the chords held under the moving line)
  const held = heldVoicings(ns);
  return ns.map((_, i) => (held.has(i) ? 'L' : 'R'));
}
/** Two notes struck this near each other are one chord (beats). */
const TOGETHER = 0.13;
/**
 * The left hand's voicings where no gap of the whole take parts the hands: over a long solo the line comes down to where the voicings
 * reach (Cherokee, played review 2026-12-24: every chord was drawn into the treble staff). A voicing is two notes or more struck together,
 * the lowest under middle C, that ring while the line moves on above them; a short stab is one too, where it lies no higher than they do.
 * At least two that ring are needed, and no fewer than half of all such chords. Indexes into `ns`.
 */
function heldVoicings<T extends { midi: number; beat?: number; dur?: number }>(ns: readonly T[]): Set<number> {
  const out = new Set<number>();
  if (!ns.every((n) => n.beat !== undefined && n.dur !== undefined)) return out;
  const order = ns.map((_, i) => i).sort((a, b) => ns[a].beat! - ns[b].beat!);
  const groups: number[][] = [];
  for (const i of order) {
    const g = groups[groups.length - 1];
    if (g && ns[i].beat! - ns[g[0]].beat! <= TOGETHER) g.push(i);
    else groups.push([i]);
  }
  const chords = groups.filter((g) => g.length >= 2 && Math.min(...g.map((i) => ns[i].midi)) < 60);
  const under = new Map<number[], number[]>();
  for (const g of chords) {
    const mine = g.filter((i) => {
      const c = ns[i];
      const end = c.beat! + c.dur! - 0.1;
      return groups.some((o) => ns[o[0]].beat! > c.beat! + TOGETHER && ns[o[0]].beat! < end && o.every((k) => ns[k].midi > c.midi));
    });
    if (mine.length >= 2) under.set(g, mine);
  }
  if (under.size < 2 || under.size * 2 < chords.length) return out;
  const top = Math.max(...[...under.values()].flat().map((i) => ns[i].midi));
  for (const g of chords) {
    const mine = under.get(g) ?? g.filter((i) => ns[i].midi <= top);
    if (mine.length >= 2) for (const i of mine) out.add(i);
  }
  return out;
}
/** SPEC-IMPROV-FOLD §14: the hands a take's hand rule names (no split: the left hand is free) — the left hand's line
 *  (from middle C down: the left hand), or the line in both hands (each onset's lowest note the left hand's). Null: no
 *  hand rule (the register decides, inferHands). */
export function ruleHands<T extends { beat: number; midi: number }>(g: Pick<StageGoal, 'constraints' | 'split'>, ns: readonly T[]): ('L' | 'R')[] | null {
  if (g.split !== undefined) return null;
  const cards = new Set((g.constraints ?? []).map((c) => c.card));
  if (cards.has('lh-line')) return ns.map((n) => (n.midi <= LH_LINE_TOP ? 'L' : 'R'));
  if (!['hands-8ve', 'hands-6th', 'hands-10th'].some((c) => cards.has(c))) return null;
  return ns.map((n) => (ns.some((o) => o !== n && Math.abs(o.beat - n.beat) <= 0.1 && o.midi > n.midi) ? 'L' : 'R'));
}
/** A note the take writes out (a tune's left-hand part, a given bar): Drill.notes. */
export type WrittenNote = { beat: number; pitch: number };
/** A played note this near a written one of its pitch is that note (beats: an eighth, so a swung off-beat still is). */
const WRITTEN_BEATS = 0.5;
/** `comp`: the learner's own comping under the line (ownComp.ts): the left hand's, never read against a rule. `written`: the notes the
 *  take writes out: played as written they are by the rules, whatever the pool (played run 2026-12-23: a written E♭, green in two
 *  bars and red in a third, by how early the next note came). */
export function capturedNotes(g: StageGoal, bpm: number, played: readonly PlayedNote[], comp?: ReadonlySet<PlayedNote>, written?: readonly WrittenNote[]): CapturedNote[] {
  if (comp) {
    const free = capturedNotes({ ...g, split: 0 }, bpm, [...comp]).map((n) => ({ beat: n.beat, dur: n.dur, midi: n.midi, ...(n.vel !== undefined ? { vel: n.vel } : {}), hand: 'L' as const, rule: 'in' as const, ct: n.ct }));
    return [...capturedNotes({ ...g, split: 0 }, bpm, played.filter((p) => !comp.has(p)), undefined, written), ...free].sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  }
  const beatMs = 60000 / Math.max(1, bpm);
  const ns = [...played]
    .map((p) => ({ beat: p.on / beatMs, dur: Math.max(0.05, (p.off !== null && p.off > p.on ? p.off - p.on : 0.45 * beatMs) / beatMs), midi: p.pitch, vel: p.vel, ...(g.split === undefined ? {} : { hand: p.pitch >= g.split ? ('R' as const) : ('L' as const) }) }))
    .sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  return classifyNotes(g, ns, written);
}
/** The whole bars a take under the rest-bar card may leave silent: one in four of the bars to improvise in (0: no such card). The
 *  measure and the words (stageTask, stageSay) read this one number. */
export const restsAllowed = (g: Pick<StageGoal, 'restBars' | 'windows'>, meter: number): number =>
  g.restBars ? Math.floor(g.windows.reduce((s, [a, z]) => s + Math.ceil((z - a - EPS) / meter), 0) / 4) : 0;
/** The captured notes with those played in the rest bars marked (the bars the check itself found: phraseOrg.ts playRestBars). */
export function restMarked(d: Pick<Drill, 'goal' | 'meter' | 'beats'>, ns: CapturedNote[]): CapturedNote[] {
  const pr = d.goal.playRest;
  if (!pr) return ns;
  const meter = d.meter || 4;
  // (a left hand of its own, under the split, does not rest with the line; without a split every note is the line's)
  const mine = (n: CapturedNote): boolean => d.goal.stage?.split === undefined || n.hand !== 'L';
  const line = ns.filter(mine);
  const filled = new Set(playRestBars(line.map((n) => ({ beat: n.beat, dur: n.dur, midi: n.midi })), { play: pr.play, rest: pr.rest, meter, totalBeats: d.beats }).filled);
  return ns.map((n) => (mine(n) && filled.has(Math.floor((n.beat + 0.15) / meter) + 1) ? { ...n, rule: 'out' as const, rest: true as const } : n));
}
/** What the take's rules say of each note (capturedNotes' verdicts) — the take's notes, or the live notes heard so far. */
export function classifyNotes(g: StageGoal, notes: readonly BeatNoteIn[], written: readonly WrittenNote[] = []): CapturedNote[] {
  const asWritten = (n: { beat: number; midi: number }) => written.some((w) => w.pitch === n.midi && Math.abs(w.beat - n.beat) <= WRITTEN_BEATS);
  const inferred = ruleHands(g, notes) ?? inferHands(notes);
  const ns = notes.map((n, k) => ({ beat: n.beat, dur: n.dur, midi: n.midi, ...(Number.isFinite(n.vel) ? { vel: n.vel } : {}), hand: n.hand && n.hand !== 'unknown' ? n.hand : inferred[k] }));
  const kind = poolKindOf(g);
  const poolOf = (sc: StageGoal['scales'][number]): number[] => (kind === '37' ? sc.cts.filter((pc) => [3, 4, 10, 11].includes(mod12(pc - sc.root))) : kind === 'ct' ? sc.cts : insidePcs(sc));
  return ns.map((n, k) => {
    const sc = scaleOfNote(g, n.beat);
    const pc = mod12(n.midi);
    const base = { ...n, ct: !!sc && sc.cts.includes(pc) };
    if (!sc || (written.length > 0 && asWritten(n))) return { ...base, rule: 'in' as const };
    // the left hand comps: its notes are read against the chord's scale (a voicing's colour tones are its own)
    const scalePool = n.hand === 'L' || kind === 'scale';
    const pool = n.hand === 'L' ? insidePcs(sc) : poolOf(sc);
    // (what the app gave is by the rules under a narrower pool too)
    if (pool.includes(pc) || sc.given?.includes(pc)) return { ...base, rule: 'in' as const };
    const nx = ns.slice(k + 1).find((x) => x.hand === n.hand && x.beat > n.beat + 0.01);
    const sc2 = nx ? scaleOfNote(g, nx.beat) : null;
    const resolves = !!nx && !!sc2 && nx.beat - n.beat <= 1.05 && Math.abs(nx.midi - n.midi) === 1 && (n.hand === 'L' ? insidePcs(sc2) : poolOf(sc2)).includes(mod12(nx.midi));
    if (resolves && scalePool) return { ...base, rule: 'in' as const, appr: true as const };
    return { ...base, rule: 'out' as const, ...(resolves || sc.pcs.includes(pc) ? { elsewhere: true as const } : {}) };
  });
}

const scaleAt = (g: Pick<StageGoal, 'scales'>, b: number) => g.scales.find((s) => b >= s.at - EPS && b < s.at + s.beats - EPS) ?? null;
/** The scale a note played at `b` is read against: the next chord's when it is up to EARLY_BEATS early, as the pass rules read it. */
export const scaleOfNote = (g: Pick<StageGoal, 'scales'>, b: number) => scaleAt(g, b + EARLY_BEATS) ?? scaleAt(g, b);
/** The chord a note belongs to (an anticipation up to an eighth early belongs to the next chord when it fits it). */
function chordOfNote(g: StageGoal, n: N) {
  const here = scaleAt(g, n.beat);
  const ahead = scaleAt(g, n.beat + 0.5);
  const pc = mod12(n.midi);
  // (a note the app gave over the next chord comes early too; one it gave over this chord stays here)
  if (ahead && ahead !== here && (ahead.pcs.includes(pc) || (ahead.given?.includes(pc) && !here?.given?.includes(pc))) && !(here?.pcs.includes(pc) ?? false)) return ahead;
  return here;
}

/** One line per onset (the top note of a chord): the line's shape. */
function topLine(ns: N[]): N[] {
  const out: N[] = [];
  for (const n of ns) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.beat - n.beat) < 0.08) {
      if (n.midi > last.midi) out[out.length - 1] = n;
    } else out.push(n);
  }
  return out;
}

/** Does a take of this stage count for the line's rules (A5 M10)? 8 improvised bars or more, in answers of 4 bars or more: the two-bar answers of "Answer the phrase" and the short quick studies are practice. */
export function scoredTake(g: Pick<StageGoal, 'windows'>, meter: number): boolean {
  return g.windows.reduce((s, [a, z]) => s + Math.ceil((z - a - EPS) / meter), 0) >= STAGE_LIMITS.scoredBars && g.windows.every(([a, z]) => (z - a) / meter >= STAGE_LIMITS.answerBars - EPS);
}
/** The shape of the line (A5 M1 / M1b): for 'steps', `ok` of `of` moves are steps and `leaps` big leaps went unanswered (`allowed` forgiven); for 'figure', `ok` of `of` bars kept bar 1's figure. */
export interface LineMeasure {
  kind: 'steps' | 'figure';
  ok: number;
  of: number;
  leaps: number;
  allowed: number;
}
/**
 * The line's shape, on the improvised line (the top note of each onset), phrase by phrase: a move links two notes of one window, the next
 * starting within a beat of the last one ending (as the interval cards read a line, ruleCards moves). 'steps': the moves that change pitch, the
 * share that are a half or whole step; a leap of STAGE_LIMITS.leapSemis or more is answered by a step the other way, or the three notes are
 * chord tones of one chord; nothing over an octave. 'figure': every bar but bar 1 and the cadence bars (the last, and every 4th) keeps bar 1's
 * onsets on the quarter-beat grid and its directions, all on chord tones.
 */
function lineShape(g: StageGoal, line: N[], meter: number, bars: number): LineMeasure {
  const L = STAGE_LIMITS;
  const winOf = (n: N) => g.windows.findIndex(([a, z]) => n.beat >= a - 0.25 && n.beat < z - 0.25 + EPS);
  const linked = (a: N, b: N) => winOf(a) === winOf(b) && b.beat - (a.beat + a.dur) <= 1 + EPS;
  const isCt = (n: N) => !!chordOfNote(g, n)?.cts.includes(mod12(n.midi));
  if (g.line === 'figure') {
    const barsOf: N[][] = [];
    for (const [a, z] of g.windows) for (let b = a; b < z - EPS; b += meter) barsOf.push(line.filter((n) => n.beat >= b - 0.15 && n.beat < b + meter - 0.15).map((n) => ({ ...n, raw: b })));
    const sig = (ns: N[]) => ({ on: ns.map((n) => Math.round((n.beat - n.raw) * 4)).join(), dir: ns.slice(1).map((n, i) => Math.sign(n.midi - ns[i].midi)).join() });
    const first = barsOf[0] ?? [];
    const f = sig(first);
    const body = barsOf.map((ns, i) => ({ ns, i })).filter(({ i }) => i > 0 && i < barsOf.length - 1 && (i + 1) % 4 !== 0);
    const kept = first.length >= 3 && first.every(isCt) ? body.filter(({ ns }) => { const s = sig(ns); return ns.length > 0 && s.on === f.on && s.dir === f.dir && ns.every(isCt); }).length : 0;
    return { kind: 'figure', ok: kept, of: body.length, leaps: 0, allowed: 0 };
  }
  let moves = 0, steps = 0, leaps = 0;
  line.forEach((b, i) => {
    const a = line[i - 1];
    if (!a || !linked(a, b)) return;
    const d = b.midi - a.midi;
    if (d !== 0) {
      moves++;
      if (Math.abs(d) <= 2) steps++;
    }
    if (Math.abs(d) <= L.leapSemis - 1) return;
    if (Math.abs(d) > 12) return void leaps++;
    const c = line[i + 1];
    if (!c || !linked(b, c)) return;
    const back = Math.sign(c.midi - b.midi) === -Math.sign(d) && Math.abs(c.midi - b.midi) >= 1 && Math.abs(c.midi - b.midi) <= 2;
    const ca = chordOfNote(g, a);
    const oneChord = !!ca && ca === chordOfNote(g, b) && ca === chordOfNote(g, c) && [a, b, c].every(isCt);
    if (!back && !oneChord) leaps++;
  });
  return { kind: 'steps', ok: steps, of: moves, leaps, allowed: Math.floor(bars / 8) };
}

/**
 * One line as the novelty check reads it (docs/research/classical-2026-12-25 ANSWER-5 M9): every note a pair, its place on a
 * quarter-beat grid from the take's first beat and its pitch above the take's tonic (the tonic nearest middle C, octave kept), so
 * the same line in another key is the same line and a line moved off its beats is not.
 */
export type LineRef = readonly (readonly [number, number])[];
/** The tonic as a MIDI note near middle C (54-65). */
const tonicMidi = (tonic: number): number => 60 + ((mod12(tonic) + 6) % 12) - 6;
const refOfLine = (g: Pick<StageGoal, 'tonic'>, line: readonly { beat: number; midi: number }[]): LineRef => {
  const t = tonicMidi(g.tonic ?? 0);
  return line.map((n) => [Math.round(n.beat * 4), Math.round(n.midi) - t] as const);
};
/**
 * The step a take's line is kept under for the novelty check (storage/stageLines.ts): the stage, in any key. None for a chart's block take (its own
 * evidence) and a tune's Role take (the tune's own form).
 */
export function stageLineKey(d: Pick<Drill, 'spec' | 'goal'>): string | null {
  const g = d.goal.stage;
  return g && !g.block && !d.spec.tune ? `${d.spec.family}:${d.spec.option ?? 0}` : null;
}
/** What a clean take leaves for the novelty check of the takes after it: its improvised line, by `refOfLine`. */
export function stageLineRef(g: StageGoal, bpm: number, played: readonly PlayedNote[]): LineRef {
  return refOfLine(g, topLine(stageLine(g, bpm, played)));
}
/** How much of the longer line is in the other, note by note: the longest common run of (place, degree) pairs in order, over the longer line's length (0..1). */
export function alignedShare(a: LineRef, b: LineRef): number {
  if (!a.length || !b.length) return 0;
  const key = (x: readonly [number, number]) => x[0] * 512 + (x[1] + 256);
  const A = a.map(key), B = b.map(key);
  let prev = new Int32Array(B.length + 1);
  let cur = new Int32Array(B.length + 1);
  for (let i = 1; i <= A.length; i++) {
    for (let j = 1; j <= B.length; j++) cur[j] = A[i - 1] === B[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    [prev, cur] = [cur, prev];
  }
  return prev[B.length] / Math.max(A.length, B.length);
}

const grams = (ms: number[]): string[] => {
  const iv = ms.slice(1).map((m, i) => m - ms[i]);
  const out: string[] = [];
  for (let i = 0; i + 3 <= iv.length; i++) out.push(iv.slice(i, i + 3).join(','));
  return out;
};
/** Share of a line's 4-note interval patterns that appear in another (0 when the line has none). */
export function sharedShare(line: number[], ref: number[]): number {
  const a = grams(line);
  if (!a.length) return 0;
  const b = new Set(grams(ref));
  return a.filter((x) => b.has(x)).length / a.length;
}

/** The tempo ratio that puts the onsets best on the eighth grid (0.85–1.15), and the steadiness there. */
function tempoFit(raws: number[]): { k: number; sd: number } | null {
  if (raws.length < 6) return null;
  const t0 = raws[0];
  let best = { k: 1, cost: Infinity, sd: 0 };
  for (let k = 0.85; k <= 1.15 + EPS; k += 0.0025) {
    const devs = raws.map((r) => {
      const x = (r - t0) * k * 2;
      return (x - Math.round(x)) / 2;
    });
    const mean = devs.reduce((a, b) => a + b, 0) / devs.length;
    const cost = devs.reduce((a, d) => a + (d - mean) ** 2, 0);
    // ties keep the ratio nearest 1 (a line exactly on the click is never called rushed)
    if (cost < best.cost - 1e-9 || (Math.abs(cost - best.cost) < 1e-9 && Math.abs(k - 1) < Math.abs(best.k - 1))) best = { k, cost, sd: Math.sqrt(cost / devs.length) };
  }
  return { k: best.k, sd: best.sd };
}

/**
 * B11: the round's constraints on the improvised line (the windows, above the split), each by its rule card with the
 * constraint's parameters; the chords are the lead sheet's (the scale per chord's root and chord tones). Shadow only.
 */
export function measureConstraints(g: StageGoal, bpm: number, ns: readonly { beat: number; dur: number; midi: number; vel?: number }[], meter: number, licks?: string[], o: { velBand?: StageMeasureOpts['velBand']; raw?: number[] } = {}): ConstraintResult[] {
  if (!g.constraints?.length) return [];
  const spans = g.scales.map((s) => ({ at: s.at, beats: s.beats, root: s.root, iv: [...new Set(s.cts.map((pc) => mod12(pc - s.root)))].sort((a, b) => a - b) }));
  const colour = g.colour?.map((c) => ({ at: c.span.at, beats: c.span.beats, pcs: c.pcs }));
  return g.constraints.map((c) => {
    const feel = TF_CARD[c.card];
    const ctx = {
      notes: ns.map((n) => ({ beat: n.beat, dur: n.dur, midi: n.midi, ...(n.vel !== undefined ? { vel: n.vel } : {}) })),
      spans,
      meter,
      bpm,
      opt: {
        ...(c.every !== undefined ? { every: c.every } : {}),
        ...(c.density ? { density: c.density } : {}),
        ...(licks ? { lickIds: licks } : {}),
        ...(colour?.length ? { colour } : {}),
        chorusBeats: g.chorusBeats,
        // §14: the both-hands cards count a sixth or a tenth inside the scale shown over the chord
        scales: g.scales.map((s) => ({ at: s.at, beats: s.beats, pcs: s.pcs })),
        ...(o.velBand ? { velBand: o.velBand } : {}),
        // §10: the time-feel cards read the raw onsets against the session's baseline (no raw notes: not measured)
        ...(feel ? { tfBase: c.tfBase ?? 0, raw: o.raw ?? [] } : {}),
      },
    };
    const r = checkCard(c.card, ctx);
    const out: ConstraintResult = { id: c.id, card: c.card, ok: r.ok, total: r.total, kept: cardKept(c.card, r) };
    if (feel && o.raw) {
      const t = tfTake(o.raw, bpm, c.tfBase ?? 0, feel);
      out.tf = { delta: t.delta, sd: t.sd, n: t.n };
    }
    if (c.min !== undefined && r.total < c.min) return { ...out, kept: false, unscored: true };
    return out;
  });
}
/** The time-feel cards and their rule. */
const TF_CARD: Record<string, TfRule> = { behind: 'behind', ahead: 'ahead', 'on-beat': 'centre' };

/** The share of a line's time inside the scale over each chord (a half step into the next note counts as inside). */
function inScaleTime(g: StageGoal, ns: readonly N[]): { ok: number; dur: number } {
  let dur = 0, ok = 0;
  ns.forEach((n, k) => {
    const c = chordOfNote(g, n);
    const d = Math.min(n.dur, 2);
    dur += d;
    if (c && insidePcs(c).includes(mod12(n.midi))) return void (ok += d);
    const nx = ns[k + 1];
    if (nx && nx.beat - n.beat <= 1.05 && Math.abs(nx.midi - n.midi) === 1) {
      const c2 = chordOfNote(g, nx);
      if (c2 && insidePcs(c2).includes(mod12(nx.midi))) ok += d;
    }
  });
  return { ok, dur };
}

/** Measure one take of a stage. `played` = the take's notes (ms from beat 0); `licks`: the learner's lick pool (the lick duty). */
export function measureStage(g: StageGoal, bpm: number, played: readonly PlayedNote[], meter = 4, licks?: string[], opts: StageMeasureOpts = {}): StageMeasure {
  const ns = stageLine(g, bpm, played);
  const line = topLine(ns);
  // strong beats: 1 and 3 in 4/4; 1 in 3/4; 1 and 4 in 5/4 (3+2)
  const strongIn = meter === 4 ? [0, 2] : meter === 5 ? [0, 3] : [0];
  let sOk = 0, sOf = 0;
  for (const n of line) {
    const inBar = ((n.beat % meter) + meter) % meter;
    if (!strongIn.some((x) => Math.abs(inBar - x) < 0.15 || Math.abs(inBar - meter - x) < 0.15)) continue;
    const c = chordOfNote(g, n);
    if (!c) continue;
    sOf++;
    if (c.cts.includes(mod12(n.midi))) sOk++;
  }
  // targets at each change
  let targets: StageMeasure['targets'] = null;
  if (g.targets?.length) {
    let hit = 0, of = 0;
    for (const t of g.targets) {
      const near = line.filter((n) => Math.abs(n.beat - t.at) <= 0.25).sort((a, b) => Math.abs(a.beat - t.at) - Math.abs(b.beat - t.at))[0] ?? line.find((n) => n.beat < t.at && n.beat + n.dur > t.at + 0.1);
      if (!near) continue;
      of++;
      if (t.pcs.includes(mod12(near.midi))) hit++;
    }
    targets = { hit, of };
  }
  // in scale (by time), a half step into the next note inside
  let dur = 0, ok = 0;
  const outBy = new Map<string, number>();
  ns.forEach((n, k) => {
    const c = chordOfNote(g, n);
    const d = Math.min(n.dur, 2);
    dur += d;
    if (c && insidePcs(c).includes(mod12(n.midi))) return void (ok += d);
    const nx = ns[k + 1];
    if (nx && nx.beat - n.beat <= 1.05 && Math.abs(nx.midi - n.midi) === 1) {
      const c2 = chordOfNote(g, nx);
      if (c2 && insidePcs(c2).includes(mod12(nx.midi))) return void (ok += d);
    }
    if (c) outBy.set(c.sym, (outBy.get(c.sym) ?? 0) + 1);
  });
  const worstChord = [...outBy].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  // continuity
  let thinBars = 0;
  const thinAt: number[] = [];
  let thinShadow = 0;
  let longestGap = 0;
  let gapShadow = 0;
  const row = levelRow(g.level);
  const shadowMin = Math.max(row.minPerBar, g.minPerBar);
  const restStarts: number[] = [];
  const allBars = g.windows.reduce((s, [a, z]) => s + Math.ceil((z - a - EPS) / meter), 0);
  let restLeft = restsAllowed(g, meter);
  let prevCnt = -1;
  let prevEnd0 = -1;
  const lastEnd = g.windows.length ? g.windows[g.windows.length - 1][1] : 0;
  for (const [a, z] of g.windows) {
    if (Math.abs(a - prevEnd0) > EPS) prevCnt = -1;
    for (let b = a; b < z - EPS; b += meter) {
      const inBar = ns.filter((n) => n.beat >= b - 0.25 && n.beat < b + meter - 0.25);
      const cnt = inBar.length;
      // the take's last bar may hold one long note (a held tonic): it is the ending, never a thin bar (fault 4, 2026-12-25)
      const finalLong = b + meter >= lastEnd - EPS && cnt > 0 && inBar[inBar.length - 1].dur >= Math.min(STAGE_LIMITS.finalLong, meter) - EPS;
      // a rest bar: fully silent, right after a phrase (a bar with notes), within the 1-in-4 allowance
      const rest = cnt === 0 && cnt < g.minPerBar && prevCnt > 0 && restLeft > 0;
      const own = opts.lick?.find((l) => l.from <= b + EPS && l.to >= b + meter - EPS);
      const min = Math.min(own ? Math.min(g.minPerBar, own.on.filter((x) => x >= b - 0.25 && x < b + meter - 0.25).length) : g.minPerBar, finalLong ? 1 : Infinity);
      if (cnt < min) {
        if (rest) restLeft--;
        else (thinBars++, thinAt.push(Math.round(b / meter) + 1));
      }
      if (rest) restStarts.push(b);
      else if (cnt < (finalLong ? Math.min(shadowMin, 1) : shadowMin)) thinShadow++;
      prevCnt = cnt;
    }
    prevEnd0 = z;
    const inside = line.filter((n) => n.beat >= a - 0.25 && n.beat < z);
    let prevEnd = a;
    /** A gap with the allowed rest bars inside it taken out (the shadow gap). */
    const net = (from: number, to: number) => Math.max(0, to - from - meter * restStarts.filter((s) => s >= from - 0.25 && s + meter <= to + 0.25).length);
    for (const n of inside) {
      longestGap = Math.max(longestGap, n.beat - prevEnd);
      gapShadow = Math.max(gapShadow, net(prevEnd, n.beat));
      prevEnd = Math.max(prevEnd, n.beat + n.dur);
    }
    longestGap = Math.max(longestGap, z - prevEnd);
    gapShadow = Math.max(gapShadow, net(prevEnd, z));
  }
  // time feel
  const fit = tempoFit(line.map((n) => n.raw));
  const pairs: number[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1];
    const fa = a.raw - Math.round(a.raw);
    if (Math.abs(fa) > 0.12) continue;
    const off = b.raw - Math.round(a.raw);
    if (off < 0.35 || off > 0.85) continue;
    const c = line[i + 2];
    const next = c && c.raw - Math.round(a.raw) <= 1.12 && c.raw - Math.round(a.raw) >= 0.88 ? c.raw : null;
    if (next === null) continue;
    pairs.push((b.raw - a.raw) / Math.max(0.05, next - b.raw));
  }
  pairs.sort((a, b) => a - b);
  const swing = pairs.length >= 3 ? pairs[Math.floor(pairs.length / 2)] : null;
  // SHADOW (B2, B3): density, eighth share, gap and bars against the level's row; the swing ratio's lower bound
  const winBeats = g.windows.reduce((s, [a, z]) => s + (z - a), 0) - restStarts.length * meter;
  const npb = line.length && winBeats > EPS ? line.length / winBeats : null;
  const eighthN = line.filter((n) => {
    const f = n.beat - Math.floor(n.beat + 1e-9);
    return f >= STAGE_LIMITS.eighthBand[0] - EPS && f <= STAGE_LIMITS.eighthBand[1] + EPS;
  }).length;
  const eighthShare = line.length >= 4 ? eighthN / line.length : null;
  const shadow: ShadowItem[] = [];
  // the play / rest stage (0a) has its own pattern of silence: the density measures skip it
  if (line.length && !g.checks.includes('playRest')) {
    if (npb !== null) {
      const t = npbTarget(g.level, bpm);
      shadow.push({ id: 'npb', value: Math.round(npb * 100) / 100, target: t.target, ok: npb >= t.target - EPS, ...(t.eased ? { eased: true as const } : {}) });
    }
    if (eighthShare !== null && row.eighth !== null) shadow.push({ id: 'eighth', value: Math.round(eighthShare * 100) / 100, target: row.eighth, ok: eighthShare >= row.eighth - EPS });
    shadow.push({ id: 'gap', value: Math.round(gapShadow * 10) / 10, target: row.gap, ok: gapShadow <= row.gap + EPS });
    shadow.push({ id: 'bars', value: thinShadow, target: shadowMin, ok: thinShadow === 0, of: Math.max(0, allBars - restStarts.length) });
  }
  // B3: swing stages from L3 that do not already check the feel (1a, 4d, 5c do, and keep their own pass rule)
  if (line.length && g.feel === 'swing' && g.level >= STAGE_LIMITS.swingFrom && !g.checks.includes('feel') && swing !== null) shadow.push({ id: 'swing', value: Math.round(swing * 100) / 100, target: STAGE_LIMITS.swingLo, ok: swing >= STAGE_LIMITS.swingLo - EPS });
  // Q18 (6g, the `form` check): the form kept, section by section: a section counts when the line has notes in it, their
  // time is inside the section's own changes (formSection) and its strong beats land on the section's chord tones (the
  // strongCt share: a rich dominant scale holds much of another key, its chord tones do not). Playing the A's material
  // over the bridge is lost in the form. The bridge entry: the first note on or after the bridge's downbeat, inside its
  // first 2 beats, is a guide tone (the 3rd or the 7th) of the bridge's first chord, the notes that say the bridge has come
  // (rhythm changes: the I chord's 3rd is the bridge chord's root, so a chord tone alone would pass a line still in A);
  // an anticipation (from half a beat early, held over the bar line) counts as that note.
  if (g.sections?.length && ns.length) {
    const strongIn = meter === 4 ? [0, 2] : meter === 5 ? [0, 3] : [0];
    let kept = 0;
    for (const s of g.sections) {
      const inSec = ns.filter((n) => n.beat >= s.at - 0.25 && n.beat < s.at + s.beats - 0.25);
      const t = inScaleTime(g, inSec);
      let ctOk = 0, ctOf = 0;
      for (const n of line) {
        if (n.beat < s.at - 0.15 || n.beat >= s.at + s.beats - 0.15) continue;
        const inBar = ((n.beat % meter) + meter) % meter;
        if (!strongIn.some((x) => Math.abs(inBar - x) < 0.15 || Math.abs(inBar - meter - x) < 0.15)) continue;
        const c = chordOfNote(g, n);
        if (!c) continue;
        ctOf++;
        if (c.cts.includes(mod12(n.midi))) ctOk++;
      }
      const ctFine = ctOf < 2 || ctOk / ctOf >= STAGE_LIMITS.strongCt - EPS;
      if (inSec.length && t.dur > EPS && t.ok / t.dur >= STAGE_LIMITS.formSection - EPS && ctFine) kept++;
    }
    shadow.push({ id: 'form', value: kept, target: g.sections.length, ok: kept === g.sections.length, of: g.sections.length });
    const bridges = g.sections.filter((s) => s.bridge);
    let landed = 0;
    for (const s of bridges) {
      const c = scaleAt(g, s.at);
      const ant = line.find((n) => n.beat >= s.at - 0.65 && n.beat < s.at - 0.15 && n.beat + n.dur >= s.at - 0.05);
      const on = line.find((n) => n.beat >= s.at - 0.15 && n.beat < s.at + 2 - EPS);
      const first = ant && (!on || ant.beat + ant.dur > on.beat - 0.05) ? ant : on;
      const guide = c ? c.cts.filter((pc) => [3, 4, 10, 11].includes(mod12(pc - c.root))) : [];
      const want = guide.length ? guide : c?.cts ?? [];
      if (first && want.includes(mod12(first.midi))) landed++;
    }
    if (bridges.length) shadow.push({ id: 'bridge', value: landed, target: bridges.length, ok: landed === bridges.length, of: bridges.length, bar: Math.round(bridges[0].at / meter) + 1 });
  }
  // chorus variety
  let repeatShare: number | null = null;
  if (g.choruses >= 2) {
    const ch = (c: number) => line.filter((n) => n.beat >= c * g.chorusBeats - 0.25 && n.beat < (c + 1) * g.chorusBeats - 0.25).map((n) => n.midi);
    const shares: number[] = [];
    for (let c = 1; c < g.choruses; c++) {
      const cur = ch(c);
      if (grams(cur).length >= 3) shares.push(Math.max(...Array.from({ length: c }, (_, p) => sharedShare(cur, ch(p)))));
    }
    if (shares.length) repeatShare = Math.max(...shares);
  }
  // continuation gap: from each window's start to its first note (only where the stage checks it)
  let contGap: number | null = null;
  if (g.checks.includes('contGap')) {
    const wins = g.calls ? g.calls.map((c) => c.answer) : g.windows;
    for (const [a] of wins) {
      const first = line.find((n) => n.beat >= a - 0.25);
      const gap = first ? Math.max(0, first.beat - a) : Infinity;
      contGap = Math.max(contGap ?? 0, gap);
    }
  }
  // answer the call: starts within a beat, ≥ 1 bar, ≥ 3 notes, not an echo
  let answers: StageMeasure['answers'] = null;
  if (g.calls?.length) {
    let okA = 0;
    for (const c of g.calls) {
      const [a, z] = c.answer;
      const ans = line.filter((n) => n.beat >= a - 0.25 && n.beat < z - 0.25);
      if (ans.length < STAGE_LIMITS.answerNotes) continue;
      if (ans[0].beat - a > STAGE_LIMITS.contGap + EPS) continue;
      const span = ans[ans.length - 1].beat + ans[ans.length - 1].dur - ans[0].beat;
      if (span < meter - 0.5) continue;
      const callPcs = c.notes.map((n) => n.midi);
      const same = ans.slice(0, callPcs.length).filter((n, i) => n.midi === callPcs[i]).length / Math.max(1, Math.min(callPcs.length, ans.length));
      if (same >= STAGE_LIMITS.echo) continue;
      okA++;
    }
    answers = { ok: okA, of: g.calls.length };
  }
  // motif recurrence: its interval cell (any transposition) or its rhythm cell, in the learner's bars
  let motifBack: number | null = null;
  if (g.motif && g.motif.length >= 3) {
    const mIv = g.motif.slice(1, 3).map((n, i) => n.midi - g.motif![i].midi);
    const mRh = g.motif.slice(1, 3).map((n, i) => Math.round((n.beat - g.motif![i].beat) * 4));
    let back = 0;
    for (let i = 0; i + 2 < line.length; i++) {
      const iv = [line[i + 1].midi - line[i].midi, line[i + 2].midi - line[i + 1].midi];
      const rh = [Math.round((line[i + 1].beat - line[i].beat) * 4), Math.round((line[i + 2].beat - line[i + 1].beat) * 4)];
      const ivSame = iv[0] === mIv[0] && iv[1] === mIv[1];
      const ivInv = iv[0] === -mIv[0] && iv[1] === -mIv[1];
      const rhSame = rh[0] === mRh[0] && rh[1] === mRh[1];
      if (ivSame || ivInv || rhSame) {
        back++;
        i += 2;
      }
    }
    motifBack = back;
  }
  // ends on a chord tone of the chord under the last note
  let endsCt: boolean | null = null;
  if (g.checks.includes('endsCt') && line.length) {
    const last = line[line.length - 1];
    const c = chordOfNote(g, last);
    endsCt = !!c && c.cts.includes(mod12(last.midi));
  }
  // novelty (M9): against each of the step's last ten clean takes, note by note on the same beat and degree; judged in a take that counts, and a line under six notes is not judged alone (M10)
  const scored = scoredTake(g, meter);
  const mine = scored && line.length >= STAGE_LIMITS.noveltyNotes ? refOfLine(g, line) : null;
  const novelty = mine && g.refs?.length ? Math.max(...g.refs.slice(-STAGE_LIMITS.noveltyTakes).map((r) => alignedShare(mine, r))) : null;
  return {
    notes: ns.length,
    strong: { ok: sOk, of: sOf },
    bars: allBars,
    scored,
    line: g.line && scored ? lineShape(g, line, meter, allBars) : null,
    targets,
    inScale: dur ? ok / dur : 0,
    worstChord,
    thinBars,
    ...(thinAt.length ? { thinAt } : {}),
    longestGap,
    tempoRatio: fit ? Math.round(fit.k * 1000) / 1000 : null,
    steadiness: fit ? Math.round(fit.sd * 1000) / 1000 : null,
    swing: swing === null ? null : Math.round(swing * 100) / 100,
    npb: npb === null ? null : Math.round(npb * 100) / 100,
    eighthShare: eighthShare === null ? null : Math.round(eighthShare * 100) / 100,
    gapShadow: Math.round(gapShadow * 10) / 10,
    thinShadow,
    shadow,
    repeatShare,
    contGap: contGap === Infinity ? 99 : contGap,
    answers,
    motifBack,
    endsCt,
    novelty,
    ...(g.constraints?.length ? { constraints: measureConstraints(g, bpm, ns, meter, licks, { velBand: opts.velBand, ...(opts.rawPlayed ? { raw: topLine(stageLine(g, bpm, opts.rawPlayed)).map((n) => n.raw) } : {}) }) } : {}),
  };
}

/** A take factor (analyze.ts Factor): severity ≥ 1 keeps the take from clean; `aim` = the target. */
/** The stage's own measures that can keep a take from clean (stageFactors), by name. */
export type StageFactorId = 'notes' | 'scale' | 'strong' | 'thin' | 'gap' | 'tempo' | 'steady' | 'feel' | 'variety' | 'cont' | 'answers' | 'motif' | 'ends' | 'novelty' | 'shape';
export interface StageFactor {
  id: StageFactorId;
  sev: number;
  en: string;
  he: string;
  aim: { en: string; he: string };
}

const pct = (x: number) => Math.round(x * 100);
const he = (s: string) => isoLatin(s);

/** The take's factors from a stage's measures: each says what was played, the target and how to fix it. */
export function stageFactors(m: StageMeasure, g: StageGoal, bpm: number): StageFactor[] {
  const F: StageFactor[] = [];
  const L = STAGE_LIMITS;
  if (m.notes === 0) {
    F.push({ id: 'notes', sev: 3, en: 'No improvised notes heard: play your own line in your bars', he: 'לא נשמעו צלילים מאולתרים: נגנו קו משלכם בתיבות שלכם', aim: { en: 'a line in every bar', he: 'קו בכל תיבה' } });
    return F;
  }
  if (m.notes >= 4 && m.inScale < L.inScale) {
    const over = m.worstChord ? { en: ` (most over ${m.worstChord})`, he: ` (רובם מעל ${he(m.worstChord)})` } : { en: '', he: '' };
    F.push({
      id: 'scale', sev: 1 + (L.inScale - m.inScale) / 0.15,
      en: `In the scales: ${pct(m.inScale)}% of your line${over.en}, aim ${pct(L.inScale)}%. Stay in the scale shown over each chord`,
      he: `בתוך הסולמות: ${pct(m.inScale)}% מהקו שלכם${over.he}, היעד ${pct(L.inScale)}%. הישארו בסולם שמעל כל אקורד`,
      aim: { en: `${pct(L.inScale)}% inside`, he: `${pct(L.inScale)}% בפנים` },
    });
  }
  const strict = g.checks.includes('strongCt');
  // A take of 8 improvised bars or more is judged on its strong beats however few notes land on them (A5 §5 fault 3, M10: "fewer than
  // four" let a line that kept off the strong beats, or kept 3 wrong notes there, pass); a shorter take keeps the floor of four notes.
  if ((strict || g.level >= 3) && (m.strong.of >= 4 || m.scored)) {
    const need = strict ? L.strongCtStrict : L.strongCt;
    const share = m.strong.of ? m.strong.ok / m.strong.of : 0;
    if (share < need) {
      const want = Math.ceil(need * m.strong.of);
      F.push({
        id: 'strong', sev: 1 + (need - share) * 4,
        en: m.strong.of ? `Strong beats: ${m.strong.ok} of ${m.strong.of} chord tones, aim ${want}. Land a chord tone on each strong beat` : 'Strong beats: no note on a strong beat. Land a chord tone on each strong beat',
        he: m.strong.of ? `פעמות חזקות: ${m.strong.ok} מתוך ${m.strong.of} צלילי אקורד, היעד ${want}. נחתו על צליל אקורד בכל פעמה חזקה` : 'פעמות חזקות: אין צליל על פעמה חזקה. נחתו על צליל אקורד בכל פעמה חזקה',
        aim: { en: `${pct(need)}% chord tones`, he: `${pct(need)}% צלילי אקורד` },
      });
    }
  }
  if (m.thinBars > 0 && !g.checks.includes('playRest'))
    F.push({
      id: 'thin', sev: 1 + m.thinBars * 0.5,
      en: `Gaps: ${m.thinBars} bar${m.thinBars === 1 ? '' : 's'} under ${g.minPerBar} note${g.minPerBar === 1 ? '' : 's'}. Keep the line going in every bar`,
      he: `חורים: ${countNoun(m.thinBars, 'תיבות', 'he')} עם פחות מ־${g.minPerBar} צלילים. המשיכו את הקו בכל תיבה`,
      aim: { en: `${g.minPerBar}+ notes a bar`, he: `${g.minPerBar}+ צלילים בתיבה` },
    });
  else if (m.longestGap >= L.gapBars * 4 + (g.restGap ? 4 : 0) && !g.checks.includes('playRest'))
    F.push({ id: 'gap', sev: 1.1, en: `The line stopped for ${Math.round(m.longestGap)} beats. Keep it going`, he: `הקו נעצר ל־${Math.round(m.longestGap)} פעמות. המשיכו לנגן`, aim: { en: `under ${countNoun(L.gapBars, 'bars', 'en')} of silence`, he: `פחות ${countNoun(L.gapBars, 'תיבות', 'he', 'מ')} שקט` } });
  if (m.tempoRatio !== null && Math.abs(m.tempoRatio - 1) >= L.tempoRush) {
    const ran = Math.round(bpm * m.tempoRatio);
    const rush = m.tempoRatio > 1;
    F.push({
      id: 'tempo', sev: 1 + (Math.abs(m.tempoRatio - 1) - L.tempoRush) * 20,
      en: `${rush ? 'Rushing' : 'Dragging'}: your line ran at ${tempoMark(ran, 'en')}, the click ${tempoMark(bpm, 'en')}. Lock to the click`,
      he: `${rush ? 'ממהרים' : 'נגררים'}: הקו שלכם רץ ב־${tempoMark(ran, 'he')}, המטרונום ב־${tempoMark(bpm, 'he')}. היצמדו למטרונום`,
      aim: { en: `${tempoMark(bpm, 'en')} ±${pct(L.tempoRush)}%`, he: `${tempoMark(bpm, 'he')} ±${pct(L.tempoRush)}%` },
    });
  } else if (m.steadiness !== null && m.steadiness > L.steadiness)
    F.push({ id: 'steady', sev: 1 + (m.steadiness - L.steadiness) * 8, en: `Uneven time: your eighths wander ${Math.round(m.steadiness * 60000 / bpm)} ms off the grid. Feel the click`, he: `זמן לא יציב: השמיניות סוטות ${Math.round(m.steadiness * 60000 / bpm)} מילישניות מהרשת. הרגישו את המטרונום`, aim: { en: `under ${Math.round(L.steadiness * 60000 / bpm)} ms`, he: `מתחת ל־${Math.round(L.steadiness * 60000 / bpm)} מילישניות` } });
  if (g.checks.includes('feel') && m.swing !== null) {
    const swingFeel = g.feel === 'swing';
    if (swingFeel && m.swing < L.swingLo)
      F.push({ id: 'feel', sev: 1.3, en: `Straight eighths (${m.swing.toFixed(1)} : 1) in a swing feel. Swing them long–short`, he: `שמיניות ישרות (${m.swing.toFixed(1)} : 1) בפיל של סווינג. נגנו ארוך–קצר`, aim: { en: `${L.swingLo} : 1 or more`, he: `${L.swingLo} : 1 ומעלה` } });
    if (!swingFeel && m.swing > L.straightHi)
      F.push({ id: 'feel', sev: 1.3, en: `Swung eighths (${m.swing.toFixed(1)} : 1) in a ${g.feel} feel. Play them even`, he: `שמיניות מסווינגות (${m.swing.toFixed(1)} : 1) בפיל ${g.feel === 'latin' ? 'לטיני' : g.feel === 'rock' ? 'רוק' : 'ישר'}. נגנו אותן שוות`, aim: { en: `under ${L.straightHi} : 1`, he: `מתחת ל־${L.straightHi} : 1` } });
  }
  if (g.checks.includes('variety') && m.repeatShare !== null && m.repeatShare >= L.repeatShare)
    F.push({ id: 'variety', sev: 1.2 + (m.repeatShare - L.repeatShare) * 3, en: `Chorus 2 repeats chorus 1 (${pct(m.repeatShare)}% the same shapes). Develop new ideas`, he: `הסבב השני חוזר על הראשון (${pct(m.repeatShare)}% אותן צורות). פתחו רעיונות חדשים`, aim: { en: `under ${pct(L.repeatShare)}%`, he: `מתחת ל־${pct(L.repeatShare)}%` } });
  if (m.contGap !== null && m.contGap > L.contGap + EPS)
    F.push({ id: 'cont', sev: 1.2, en: m.contGap >= 99 ? 'A continuation was missing. Go on without a pause' : `A pause of ${Math.round(m.contGap * 10) / 10} beats before your bars. Go on without a pause`, he: m.contGap >= 99 ? 'חסר המשך. המשיכו בלי הפסקה' : `הפסקה של ${Math.round(m.contGap * 10) / 10} פעמות לפני התיבות שלכם. המשיכו בלי הפסקה`, aim: { en: 'within 1 beat', he: 'תוך פעמה אחת' } });
  if (m.answers && m.answers.ok / Math.max(1, m.answers.of) < L.answerShare)
    F.push({ id: 'answers', sev: 1.3, en: `Answered ${m.answers.ok} of ${m.answers.of} calls. Answer each in time: a bar or more, 3+ notes, your own notes`, he: `עניתם ל־${m.answers.ok} מתוך ${m.answers.of} קריאות. ענו לכל אחת בזמן: תיבה או יותר, 3 צלילים ומעלה, צלילים שלכם`, aim: { en: `${Math.ceil(L.answerShare * m.answers.of)} of ${m.answers.of}`, he: `${Math.ceil(L.answerShare * m.answers.of)} מתוך ${m.answers.of}` } });
  if (g.checks.includes('motif') && m.motifBack !== null && m.motifBack < L.motifBack)
    F.push({ id: 'motif', sev: 1.2, en: `The motif came back ${m.motifBack} time${m.motifBack === 1 ? '' : 's'}, aim ${L.motifBack}. Bring its shape or rhythm back, varied`, he: `המוטיב חזר ${m.motifBack} פעמים, היעד ${L.motifBack}. החזירו את הצורה או הקצב שלו, בווריאציה`, aim: { en: `${L.motifBack}+ times`, he: `${L.motifBack}+ פעמים` } });
  if (m.endsCt === false)
    F.push({ id: 'ends', sev: 1.1, en: 'The line ended off the chord. End on a chord tone', he: 'הקו נגמר מחוץ לאקורד. סיימו על צליל אקורד', aim: { en: 'a chord tone last', he: 'צליל אקורד בסוף' } });
  // the shape of the line (A5 M1 / M1b): judged in a take that counts, with enough moves to say anything (M10)
  const sh = m.line;
  if (sh && sh.kind === 'steps' && sh.of >= L.lineMoves) {
    const share = sh.ok / sh.of;
    if (share < L.stepShare - EPS)
      F.push({
        id: 'shape', sev: 1 + (L.stepShare - share) * 4,
        // (never a zero shown: a line of no steps says that in words)
        en: sh.ok ? `A singing line: ${sh.ok} of ${sh.of} moves are steps, aim ${pct(L.stepShare)}%. Play steps between your chord tones` : `A singing line: none of your ${sh.of} moves is a step, aim ${pct(L.stepShare)}%. Play steps between your chord tones`,
        he: sh.ok ? `קו שר: ${sh.ok} מתוך ${sh.of} מהלכים הם צעדים, היעד ${bdi(`${pct(L.stepShare)}%`)}. נגנו צעדים בין צלילי האקורד` : `קו שר: אף אחד מ־${sh.of} המהלכים שלכם אינו צעד, היעד ${bdi(`${pct(L.stepShare)}%`)}. נגנו צעדים בין צלילי האקורד`,
        aim: { en: `${pct(L.stepShare)}% steps`, he: `${bdi(`${pct(L.stepShare)}%`)} צעדים` },
      });
    if (sh.leaps > sh.allowed)
      F.push({
        // (below the steps' share in severity: a line of leaps is named by its steps first)
        id: 'shape', sev: 1 + Math.min(3, sh.leaps - sh.allowed) * 0.3,
        en: `${sh.leaps} big leaps (a minor 6th or more) with no step back; ${sh.allowed === 1 ? '1 is' : `${sh.allowed} are`} allowed. Play a step back after a big leap`,
        he: `${sh.leaps} קפיצות גדולות (סקסטה קטנה ומעלה) בלי צעד חזרה; ${sh.allowed === 1 ? 'מותרת אחת' : `מותרות ${sh.allowed}`}. אחרי קפיצה גדולה נגנו צעד חזרה`,
        aim: { en: `a step back after a leap`, he: `צעד חזרה אחרי קפיצה` },
      });
  }
  if (sh && sh.kind === 'figure' && sh.of >= L.figureBars && sh.ok / sh.of < L.figureShare - EPS)
    F.push({
      id: 'shape', sev: 1 + (L.figureShare - sh.ok / sh.of) * 4,
      en: `One figure: ${sh.ok} of ${countNoun(sh.of, 'bars', 'en')} keep the first bar's rhythm and shape on chord tones, aim ${Math.ceil(L.figureShare * sh.of)}. Play the same figure on each chord`,
      he: `דמות אחת: ${sh.ok} מתוך ${countNoun(sh.of, 'תיבות', 'he')} שומרות על הקצב והצורה של התיבה הראשונה בצלילי אקורד, היעד ${Math.ceil(L.figureShare * sh.of)}. נגנו את אותה דמות על כל אקורד`,
      aim: { en: `${pct(L.figureShare)}% of bars`, he: `${bdi(`${pct(L.figureShare)}%`)} מהתיבות` },
    });
  if (m.novelty !== null && m.novelty >= L.novelty)
    F.push({ id: 'novelty', sev: 1.2, en: `${pct(m.novelty)}% the same as a line you played before. Improvise a new one`, he: `${pct(m.novelty)}% זהה לקו שניגנתם קודם. אלתרו קו חדש`, aim: { en: `under ${pct(L.novelty)}%`, he: `מתחת ל־${pct(L.novelty)}%` } });
  return F;
}

const num = (x: number) => String(Math.round(x * 100) / 100);
const ltr = (s: string) => `${LRI}${s}${PDI}`;
/** A figure as its own isolate in Hebrew (the plain-text form of <bdi>: "33%" never turns into "%33" in a right-to-left line). */
const bdi = (x: string | number) => `${FSI}${x}${PDI}`;

/** The shadow lines' legend: they are measured and shown, and never change the result. */
export const SHADOW_LEGEND = { en: 'Trial, not graded:', he: 'מדידת ניסיון, לא משפיעה על התוצאה:' };
export const SHADOW_MET = { en: 'all met', he: 'הכול התקיים' };

type T2 = { en: string; he: string };

/**
 * One item as a line: what was measured, then the target ("Eighths 33% · target 55%"; he "שמיניות: 33%, יעד 55%", each figure
 * in its own isolate). Never a zero: a measured 0 (no eighths at all) says only the target. A count of bars is a share
 * of the bars played.
 */
function itemText(s: ShadowItem, bpm: number): { measured: T2; target: T2; zero: boolean } {
  const at = (l: 'en' | 'he') => (s.eased ? (l === 'en' ? ` at ${tempoMark(bpm, 'en')}` : ` ב־${tempoMark(bpm, 'he')}`) : '');
  switch (s.id) {
    case 'npb':
      return {
        measured: { en: `Notes a beat ${num(s.value)} · target ${num(s.target)}${at('en')}`, he: `צלילים בפעמה: ${bdi(num(s.value))}, יעד ${bdi(num(s.target))}${at('he')}` },
        target: { en: `Target ${num(s.target)} notes a beat${at('en')}`, he: `יעד: ${bdi(num(s.target))} צלילים בפעמה${at('he')}` },
        zero: num(s.value) === '0',
      };
    case 'eighth':
      return {
        measured: { en: `Eighths ${pct(s.value)}% · target ${pct(s.target)}%`, he: `שמיניות: ${ltr(`${pct(s.value)}%`)}, יעד ${ltr(`${pct(s.target)}%`)}` },
        target: { en: `Target ${pct(s.target)}% eighths`, he: `יעד: ${ltr(`${pct(s.target)}%`)} שמיניות` },
        zero: pct(s.value) === 0,
      };
    case 'gap':
      return {
        measured: { en: `Longest gap ${num(s.value)} beats · target up to ${num(s.target)}`, he: `הפסקה ארוכה: ${bdi(num(s.value))} פעמות, יעד עד ${bdi(num(s.target))}` },
        target: { en: `Target: gaps up to ${num(s.target)} beats`, he: `יעד: הפסקות עד ${bdi(num(s.target))} פעמות` },
        zero: false,
      };
    case 'bars':
      return {
        measured: { en: `Thin bars ${s.value} of ${s.of ?? s.value} · target ${s.target}+ notes a bar`, he: `תיבות דלילות: ${bdi(s.value)} מתוך ${bdi(s.of ?? s.value)}, יעד ${ltr(`${s.target}+`)} צלילים בתיבה` },
        target: { en: `Target ${s.target}+ notes in every bar`, he: `יעד: ${ltr(`${s.target}+`)} צלילים בכל תיבה` },
        zero: s.value === 0 && !s.ok,
      };
    case 'swing':
      return {
        measured: { en: `Swing ${num(s.value)} : 1 · target ${num(s.target)} : 1 or more`, he: `סווינג: ${ltr(`${num(s.value)} : 1`)}, יעד ${ltr(`${num(s.target)} : 1`)} ומעלה` },
        target: { en: `Target swing ${num(s.target)} : 1 or more`, he: `יעד: סווינג ${ltr(`${num(s.target)} : 1`)} ומעלה` },
        zero: num(s.value) === '0',
      };
    case 'form': {
      const of = s.of ?? s.target;
      return {
        measured: { en: `Form: ${s.value} of ${of} sections kept · target all ${of}`, he: `צורה: ${bdi(s.value)} מתוך ${bdi(of)} חלקים נשמרו, יעד כל ${bdi(of)}` },
        target: { en: `Target: keep all ${of} sections of the form`, he: `יעד: לשמור על כל ${bdi(of)} החלקים של הצורה` },
        zero: s.value === 0,
      };
    }
    case 'bridge': {
      const of = s.of ?? s.target;
      const bar = s.bar ?? 17;
      return {
        measured: { en: `Bridge entries ${s.value} of ${of} on a guide tone · target all ${of}`, he: `כניסות לגשר על צליל מנחה: ${bdi(s.value)} מתוך ${bdi(of)}, יעד כל ${bdi(of)}` },
        target: { en: `Target: enter the bridge (bar ${bar}) on a guide tone`, he: `יעד: להיכנס לגשר (תיבה ${bdi(bar)}) על צליל מנחה` },
        zero: s.value === 0,
      };
    }
  }
}

/** How to fix each, one imperative. */
const FIX: Record<ShadowItem['id'], T2> = {
  npb: { en: 'Fill more beats with eighths', he: 'מלאו יותר פעמות בשמיניות' },
  eighth: { en: 'Add eighth runs between beats', he: 'הוסיפו ריצות שמיניות בין הפעמות' },
  gap: { en: 'Keep the line going', he: 'המשיכו את הקו' },
  bars: { en: 'Put more notes in every bar', he: 'הכניסו יותר צלילים בכל תיבה' },
  swing: { en: 'Play the eighths long–short', he: 'נגנו שמיניות ארוך–קצר' },
  form: { en: 'Count the sections: eight bars each', he: 'ספרו את החלקים: שמונה תיבות כל אחד' },
  bridge: { en: 'Count the sections and hear the new key coming', he: 'ספרו את החלקים ושמעו את הסולם החדש מגיע' },
};
/** How far a missed item is from its target, as a share (to name the worst first). */
const far = (s: ShadowItem) => (s.id === 'gap' ? (s.value - s.target) / Math.max(1, s.target) : s.id === 'bars' ? s.value / Math.max(1, s.of ?? s.value) : (s.target - s.value) / Math.max(0.01, s.target));
const worstFirst = (m: StageMeasure): ShadowItem[] => (m.shadow ?? []).filter((s) => !s.ok).sort((a, b) => far(b) - far(a));

/**
 * What the debrief shows, one miss per line and short (an exercise fits one screen): the two worst misses, the first with
 * its fix ("Eighths 33% · target 55% — Add eighth runs between beats"; a measured zero reads "Target 55% eighths: add eighth
 * runs between beats"), or `met` when none missed; null without items.
 */
export function shadowShown(m: StageMeasure, bpm: number): { lines: (T2 & { id: string })[]; met: boolean } | null {
  if (!m.shadow?.length) return null;
  const bad = worstFirst(m);
  if (!bad.length) return { lines: [], met: true };
  const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const lines = bad.slice(0, 2).map((s, k) => {
    const t = itemText(s, bpm);
    if (t.zero) return { id: s.id, en: k === 0 ? `${t.target.en}: ${lower(FIX[s.id].en)}` : t.target.en, he: k === 0 ? `${t.target.he}. ${FIX[s.id].he}` : t.target.he };
    return { id: s.id, en: k === 0 ? `${t.measured.en} — ${FIX[s.id].en}` : t.measured.en, he: k === 0 ? `${t.measured.he} — ${FIX[s.id].he}` : t.measured.he };
  });
  return { lines, met: false };
}

// ───────────────────────────── B11: the round's constraints, named and shown ─────────────────────────────

const EVERY_TXT = (e: number | 'chord'): T2 => (e === 'chord' ? { en: 'on every chord', he: 'בכל אקורד' } : { en: `every ${countNoun(e, 'bars', 'en')}`, he: `כל ${countNoun(e, 'תיבות', 'he')}` });
/** A constraint's name as the round shows it: its card's name, a duty with its N ("Enclose a chord tone, every 8 bars"),
 *  2:2 density blocks named. */
export function constraintName(sc: Pick<StageConstraintGoal, 'id' | 'card' | 'every' | 'density'>): T2 {
  const n = RULE_CARDS[sc.card]?.name ?? { en: sc.id, he: sc.id };
  if (sc.every !== undefined) {
    const e = EVERY_TXT(sc.every);
    // (the lick card's own name carries "every 4 bars": the duty names its own N once, "A lick every 8 bars")
    if (sc.card === 'lick-every-4') return { en: `A lick ${e.en}`, he: `ליק ${e.he}` };
    return { en: `${n.en}, ${e.en}`, he: `${n.he}, ${e.he}` };
  }
  if (sc.density?.block === 2) return { en: `${n.en}, two and two`, he: `${n.he}, שתיים ושתיים` };
  return { en: n.en, he: n.he };
}
/** The extra rules' one heading (SPEC-IMPROV-FOLD §2, owner 2026-12-20: the brief and the result): measured and shown,
 *  never changing the result. */
export const CONSTRAINT_LEGEND = { en: 'This take’s extra rules (trial, not graded)', he: 'כללים נוספים לטייק הזה (ניסיון, לא משפיע על התוצאה)' };
/**
 * The debrief's line per constraint: kept → "Steps only: kept, 18 of 20"; missed → measured and target ("Steps only: 12
 * of 20, aim 85%"); nothing kept → the target only, never a zero ("Dense bars, sparse bars: aim 75%"). Each figure in
 * its own isolate in Hebrew.
 */
export function constraintShown(m: StageMeasure, g: StageGoal, bpm?: number): (T2 & { id: string; kept: boolean })[] {
  // (an unscored constraint says nothing: never a zero, never "not measured")
  return (m.constraints ?? []).filter((r) => !r.unscored).map((r) => {
    const sc = g.constraints?.find((c) => c.id === r.id) ?? { id: r.id, card: r.card };
    const n = constraintName(sc);
    // §10.3: a time-feel rule names the measured shift and the aim ("Behind by 34 ms (aim 10–70)")
    const rule = TF_CARD[r.card];
    const chip = rule && r.tf && bpm ? tfChip({ ...r.tf, scored: r.total > 0, kept: r.kept }, rule) : null;
    // ("Behind by 34 ms" already names the rule: no "Behind the beat:" before it)
    if (chip && /^(Behind|Ahead) by/.test(chip.en)) return { id: r.id, kept: r.kept, ...chip };
    if (chip) return { id: r.id, kept: r.kept, en: `${n.en}: ${chip.en}`, he: `${n.he}: ${chip.he}` };
    const aim = pct(RULE_CARDS[r.card]?.pass ?? 0.8);
    if (r.kept) return { id: r.id, kept: true, en: `${n.en}: kept, ${r.ok} of ${r.total}`, he: `${n.he}: נשמר, ${bdi(r.ok)} מתוך ${bdi(r.total)}` };
    if (r.ok === 0 || r.total === 0) return { id: r.id, kept: false, en: `${n.en}: aim ${aim}%`, he: `${n.he}: היעד ${ltr(`${aim}%`)}` };
    return { id: r.id, kept: false, en: `${n.en}: ${r.ok} of ${r.total}, aim ${aim}%`, he: `${n.he}: ${bdi(r.ok)} מתוך ${bdi(r.total)}, היעד ${ltr(`${aim}%`)}` };
  });
}

/** One compact record per stage take for the shadow log (device only; the 2027-01-08 review reads it). */
export interface StageShadowRecord {
  at: string;
  code: string;
  level: number;
  bpm: number;
  feel: StageGoal['feel'];
  /** The take's real verdict (the shadow never moves it). */
  verdict: string;
  items: { id: ShadowItem['id']; v: number; t: number; ok: boolean; /** bars: of this many */ of?: number }[];
  /** B11: the round's constraints (kept / measured), absent on a plain take. */
  con?: { id: string; ok: number; total: number; kept: boolean }[];
  /** SPEC-IMPROV-FOLD §14.5: the playing-profile seed of the take's line (improv/profile.ts); no screen reads it yet. */
  pf?: PlayingProfile;
}
export const stageShadowRecord = (m: StageMeasure, g: StageGoal, bpm: number, verdict: string, at: string, captured?: readonly CapturedNote[]): StageShadowRecord | null => {
  const pf = captured ? playingProfile(m, captured, bpm) : null;
  return m.shadow?.length || m.constraints?.length || pf
    ? { at, code: g.code, level: g.level, bpm: Math.round(bpm), feel: g.feel, verdict, items: (m.shadow ?? []).map((s) => ({ id: s.id, v: s.value, t: s.target, ok: s.ok, ...(s.of !== undefined ? { of: s.of } : {}) })), ...(m.constraints?.length ? { con: m.constraints.map((c) => ({ id: c.id, ok: c.ok, total: c.total, kept: c.kept })) } : {}), ...(pf ? { pf } : {}) }
    : null;
};

/** The debrief's measure chips: what was played against each target (shown on every take, clean or not). */
/**
 * The debrief's chips. `cards`: the take's rule cards, already counted on their own line — a chip they repeat is left
 * out (the targets under a target card, the in-scale share under "Inside the changes" / Harris's rules).
 */
export function stageChips(m: StageMeasure, g: StageGoal, bpm: number, cards: readonly string[] = []): { id: string; en: string; he: string; ok: boolean }[] {
  const L = STAGE_LIMITS;
  const out: { id: string; en: string; he: string; ok: boolean }[] = [];
  if (m.strong.of) {
    const need = g.checks.includes('strongCt') ? L.strongCtStrict : L.strongCt;
    out.push({ id: 'strong', en: `Strong beats ${m.strong.ok}/${m.strong.of}`, he: `פעמות חזקות ${m.strong.ok}/${m.strong.of}`, ok: m.strong.ok / m.strong.of >= need || (g.level < 3 && !g.checks.includes('strongCt')) });
  }
  if (m.targets?.of && !cards.length) out.push({ id: 'targets', en: `Targets ${m.targets.hit}/${m.targets.of}`, he: `יעדים ${m.targets.hit}/${m.targets.of}`, ok: m.targets.hit / m.targets.of >= 0.8 });
  if (!cards.some((c) => c === 'inside' || c === 'harris')) out.push({ id: 'scale', en: `In scale ${pct(m.inScale)}%`, he: `בסולם ${pct(m.inScale)}%`, ok: m.inScale >= L.inScale });
  out.push({ id: 'line', en: m.thinBars ? `Gaps ${m.thinBars}` : 'Line unbroken', he: m.thinBars ? `חורים ${m.thinBars}` : 'קו רציף', ok: m.thinBars === 0 || g.checks.includes('playRest') });
  if (m.tempoRatio !== null) {
    const ran = Math.round(bpm * m.tempoRatio);
    const ok = Math.abs(m.tempoRatio - 1) < L.tempoRush;
    out.push({ id: 'time', en: ok ? `Time ${tempoMark(bpm, 'en')}` : `Time ${tempoMark(ran, 'en')} of ${tempoMark(bpm, 'en')}`, he: ok ? `זמן ${tempoMark(bpm, 'he')}` : `זמן ${tempoMark(ran, 'he')} מתוך ${tempoMark(bpm, 'he')}`, ok });
  }
  if (m.repeatShare !== null && g.checks.includes('variety')) out.push({ id: 'variety', en: `New ideas ${100 - pct(m.repeatShare)}%`, he: `רעיונות חדשים ${100 - pct(m.repeatShare)}%`, ok: m.repeatShare < L.repeatShare });
  if (m.answers) out.push({ id: 'answers', en: `Answers ${m.answers.ok}/${m.answers.of}`, he: `תשובות ${m.answers.ok}/${m.answers.of}`, ok: m.answers.ok / Math.max(1, m.answers.of) >= L.answerShare });
  if (m.motifBack !== null) out.push({ id: 'motif', en: `Motif back ×${m.motifBack}`, he: `המוטיב חזר ×${m.motifBack}`, ok: m.motifBack >= L.motifBack });
  return out;
}
