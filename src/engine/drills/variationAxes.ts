// The variation-axis table (piano canon wave 5, owner 2026-12-07; canon-approval §5, memory variation-layer-licks-dynamics):
// ONE table of the axes a take may vary along, in three classes — parameter (dynamics, touch, feel, register), organisation
// (order, rhythm, hands, inversion, the hands' interval) and added material (approach notes, ornaments, passing chords,
// licks) — plus the progression axes (voicing type, substitutions, the dominant colour). The selection engine
// (variation.ts pickVariation) rotates the axes ITSELF, the one used least by this learner first (the use is counted over
// the learner's own items, across keys, so a new key does not restart the plain variations): no axis is a chip only.
//
// An axis is `built` when the engine has a transform for it (axesFor offers it on the drills it fits); the rest are listed
// with the reason they are held, so the table stays the one place that says what varies and what does not yet. Pure.

import { AXIS_INFO, exprMark, isExprId, parseExpr, type ExprValue } from './expr';
import { axisVariantHome, type VarAxisKind } from '../levelReq';
import type { PianoSubId } from '../subAreas';
import type { Drill, ItemState } from './types';
import { generate } from './generate';
import { chartKind, chartRef, colourSet, parseChartKind, type DomColour } from './chartDrills';
import { routeById, routeRef, startName, VOICING_ROUTES, type RouteId, type RouteStart } from './voicingRoutes';
import type { T2 } from './coachPhrases';
import { drillInst } from './tierBounds';
import { constraintName } from '../improv/stageMeasure';
import { tfOffered, type TfState } from '../improv/timeFeel';
import { subAxisFrom } from './pairMatrix';
import { takeSig, withSig } from './exerciseSig';
import { profileOf } from '../registry/owner';

export type AxisClass = 'parameter' | 'organisation' | 'material' | 'progression' | 'memory' | 'constraint';
export type AxisId =
  // parameter
  | 'dynamics' | 'touch' | 'feel' | 'register'
  // organisation
  | 'order' | 'rhythm' | 'hands' | 'hand-split' | 'inversion' | 'hand-interval' | 'texture' | 'comp-rhythm' | 'canon' | 'polyrhythm'
  // added material
  | 'approach' | 'ornaments' | 'passing-chords' | 'licks'
  // progression
  | 'voicing' | 'top-voice' | 'lead-direction' | 'substitution' | 'colour' | 'decoration' | 'pedal' | 'route' | 'start'
  // memory takes
  | 'hidden-notes' | 'start-degree' | 'silent-bar' | 'vanishing-click'
  // improvisation constraints (B11, REVIEW-IMPROV-LADDER §5.3): the rules a stage take is played under
  | 'interval-set' | 'skip-step' | 'density-contrast'
  // SPEC-VARIATION-STEPS §9–§10 (owner 2026-12-14): the next improvisation axes
  | 'note-pool' | 'target' | 'space' | 'sequence' | 'time-feel'
  // SPEC-IMPROV-FOLD Appendix A.2 (leftovers 2026-12-22): the studio challenges' rules on the stage take
  | 'note-choice' | 'rhythm-grid' | 'phrase-start' | 'phrase-shape' | 'left-hand';

export interface Axis {
  id: AxisId;
  cls: AxisClass;
  name: T2;
  /** Built: the engine has a transform and offers it by itself; held: why not yet. */
  built: boolean;
  held?: string;
  /** May stack with another parameter axis in one take (from tier 4 two axes, from tier 6 three: canon-approval §5). */
  stacks?: boolean;
  /** B11: offered on improvisation stage takes as a constraint (CONSTRAINTS below), whatever `built` says for Drills. */
  improv?: true;
}
const A = (id: AxisId, cls: AxisClass, en: string, he: string, built: boolean, o: Partial<Axis> = {}): Axis => ({ id, cls, name: { en, he }, built, ...o });
const NO_TRANSFORM = 'no transform in the engine yet: listed, never offered as a chip';
const NO_SOURCE = 'not built: no source fetched for it yet (only verified theory)';

/** THE table. */
export const VARIATION_AXES: Axis[] = [
  A('dynamics', 'parameter', 'Dynamics (cresc., accents, p, f)', 'דינמיקה (קרשנדו, הטעמות, p, f)', true, { stacks: true, improv: true }),
  A('touch', 'parameter', 'Touch (staccato)', 'מגע (סטקטו)', true, { stacks: true }),
  A('feel', 'parameter', 'Feel (swung 8ths)', 'פיל (שמיניות בסווינג)', true, { stacks: true }),
  A('register', 'parameter', 'Register (an octave away; in improvisation top, low, a switch per phrase, one or two octaves, the left hand alone)', 'רגיסטר (אוקטבה אחרת; באלתור גבוה, נמוך, החלפה בכל משפט, אוקטבה אחת או שתיים, יד שמאל לבד)', true, { stacks: true, improv: true }),
  A('order', 'organisation', 'Order (down first)', 'סדר (קודם למטה)', false, { held: NO_TRANSFORM }),
  A('rhythm', 'organisation', 'Rhythm (dotted, reverse dotted; in improvisation rhythm on one note)', 'ריתמוס (מנוקד, מנוקד הפוך; באלתור ריתמוס על צליל אחד)', true, { improv: true }),
  A('hands', 'organisation', 'Hands (the other hand)', 'ידיים (היד השנייה)', false, { held: 'hands apart is the floor help of the ladder, not a variation' }),
  // owner 2026-12-08 (memory hand-split-axis): the same voicing with another LH / RH split, for hand independence
  A('hand-split', 'organisation', 'Hand split (1+3, 2+2, 3+1)', 'חלוקת הידיים (1+3, 2+2, 3+1)', true),
  A('inversion', 'organisation', 'Inversion (start from another position)', 'היפוך (התחלה ממצב אחר)', false, { held: `${NO_TRANSFORM} (Drills); improvisation: the inversions constraint`, improv: true }),
  A('hand-interval', 'organisation', 'The hands a 3rd / 6th / 10th apart; in improvisation the right hand in dyads, or the line in both hands an octave, a sixth or a tenth apart', 'הידיים בטרצה / סקסטה / דצימה; באלתור יד ימין בצמדים, או הליין בשתי הידיים באוקטבה, בסקסטה או בדצימה', false, { held: 'its own core items (scales-8 / 13 / 35 / 39), not a variation (Drills); improvisation: the RH dyads and the both-hands constraints', improv: true }),
  A('texture', 'organisation', 'Block, broken, Alberti', 'בבת אחת, מפורק, אלברטי', false, { held: `${NO_TRANSFORM} (Drills); improvisation: block chords and arpeggios`, improv: true }),
  A('comp-rhythm', 'organisation', 'Comping rhythm (Charleston, anticipation)', 'ריתמוס קומפינג (צ׳רלסטון, הקדמה)', false, { held: NO_TRANSFORM }),
  A('canon', 'organisation', 'The hands in canon', 'הידיים בקנון', false, { held: NO_TRANSFORM }),
  A('polyrhythm', 'organisation', '2 against 1, 3 against 2', '2 נגד 1, 3 נגד 2', false, { held: NO_TRANSFORM }),
  A('approach', 'material', 'Approach notes; in improvisation the device duty every N bars', 'צלילי גישה; באלתור משימה כל N תיבות', false, { held: 'the approach licks carry it (licks axis) (Drills); improvisation: the device duty', improv: true }),
  A('ornaments', 'material', 'Ornaments', 'קישוטים', false, { held: NO_TRANSFORM }),
  A('passing-chords', 'material', 'Passing chords', 'אקורדים עוברים', false, { held: NO_TRANSFORM }),
  A('licks', 'material', 'Approach licks on the shapes', 'ליקי גישה על הצורות', true),
  A('voicing', 'progression', 'Voicing type', 'סוג ווייסינג', false, { held: 'each voicing is its own core level (k-cadlib shells / rootless / two-hand)' }),
  A('top-voice', 'progression', 'Top voice', 'הקול העליון', false, { held: NO_TRANSFORM }),
  A('lead-direction', 'progression', 'Lead direction', 'כיוון ההובלה', false, { held: NO_TRANSFORM }),
  A('substitution', 'progression', 'Substitutions (tritone, backdoor)', 'תחליפים (טריטון, דלת אחורית)', false, { held: 'its own core levels (k-cadlib-36 … 41)' }),
  A('colour', 'progression', 'Dominant color (♯9 on V7/iii, V7/vi)', 'צבע הדומיננט (♯9 על V7/iii, V7/vi)', true),
  A('decoration', 'progression', 'Harmonic decoration (V7/x, ii–V/x)', 'קישוט הרמוני (V7/x, ii–V/x)', false, { held: NO_TRANSFORM }),
  A('pedal', 'progression', 'Pedal under the progression', 'פדאל מתחת למהלך', false, { held: NO_SOURCE }),
  // owner 2026-12-17 late (SPEC-HARMONY-ORDER, last section): the order of roots inside one rootless take (voicingRoutes.ts
  // VOICING_ROUTES), and on an alternating route the voicing it starts on
  A('route', 'progression', 'Voicing route (chromatic, cycles, through the key)', 'מסלול ווייסינג (כרומטי, מעגלים, דרך הסולם)', true),
  A('start', 'progression', 'Start voicing on an alternating route (A or B)', 'ווייסינג הפתיחה במסלול לסירוגין (A או B)', true),
  A('hidden-notes', 'memory', 'Hidden notes', 'תווים מוסתרים', false, { held: NO_TRANSFORM }),
  A('start-degree', 'memory', 'Start from a degree', 'התחלה מדרגה', false, { held: NO_TRANSFORM }),
  A('silent-bar', 'memory', 'A silent bar', 'תיבה שקטה', false, { held: NO_TRANSFORM }),
  A('vanishing-click', 'memory', 'The click vanishes', 'הקליק נעלם', false, { held: 'the sparse-click thinning carries it' }),
  // B11 (owner 2026-12-13): improvisation constraints, built as rule cards (ruleCards.ts) and measured by stageMeasure
  A('interval-set', 'constraint', 'Interval set (steps, thirds, fourths only)', 'סט מרווחים (רק צעדים, טרצות, קוורטות)', true, { improv: true }),
  A('skip-step', 'constraint', 'Skip up, step down (or the reverse)', 'קפיצה למעלה, צעד למטה (או הפוך)', true, { improv: true }),
  A('density-contrast', 'constraint', 'Dense bars and sparse bars', 'תיבות צפופות ותיבות דלילות', true, { improv: true }),
  // SPEC-VARIATION-STEPS §9–§10 (owner 2026-12-14): improvisation only; every one a lines axis (stageLadder StageSub)
  A('note-pool', 'constraint', 'A limited note pool (chord tones, 3rds and 7ths, three notes)', 'מאגר צלילים מוגבל (צלילי אקורד, טרצות וספטימות, שלושה צלילים)', true, { improv: true }),
  A('target', 'constraint', 'A target note (the 3rd on beat 1)', 'צליל יעד (הטרצה בפעמה 1)', true, { improv: true }),
  A('space', 'constraint', 'Space, and call and response', 'מרחב, ושאלה ותשובה', true, { improv: true }),
  A('sequence', 'constraint', 'A sequence through the chords', 'סקוונצה דרך האקורדים', true, { improv: true }),
  A('time-feel', 'constraint', 'Time feel (behind, ahead, on the beat)', 'תחושת זמן (מאחורי הפעמה, לפניה, עליה)', true, { improv: true }),
  // SPEC-IMPROV-FOLD Appendix A.2 (leftovers 2026-12-22): the axes of the studio challenges' rules (challenge rows below)
  A('note-choice', 'constraint', 'Note choice (the scale, triads, guide tones, a pentatonic, tensions)', 'בחירת צלילים (הסולם, משולשים, צלילים מנחים, פנטטוני, מתחים)', true, { improv: true }),
  A('rhythm-grid', 'constraint', 'One rhythm (quarters, eighths, triplets, long notes, off the beat)', 'קצב אחד (רבעים, שמיניות, טריולות, צלילים ארוכים, בין הפעמות)', true, { improv: true }),
  A('phrase-start', 'constraint', 'Where a phrase starts (an "and", beat 2, the clave)', 'איפה משפט מתחיל (על "וְ", פעמה 2, הקלאבה)', true, { improv: true }),
  A('phrase-shape', 'constraint', 'The shape of a phrase (rises, falls, an arch, its last note)', 'צורת המשפט (עולה, יורד, קשת, הצליל האחרון)', true, { improv: true }),
  A('left-hand', 'constraint', 'The left hand under the line (shells)', 'יד שמאל מתחת לקו (שלדים)', true, { improv: true }),
];
export const axisById = (id: AxisId): Axis => VARIATION_AXES.find((a) => a.id === id)!;
export const BUILT_AXES = VARIATION_AXES.filter((a) => a.built).map((a) => a.id);

// ───────────────────────────── the transforms of the built axes (lens and lick live in keyIndex / variation) ─────────────────────────────

/** An axis variation beyond the lenses and licks: its own item id (suffix), so the plain item's ladder never sees it. */
export type AxisVar =
  | { kind: 'reg'; dir: 'up' | 'down' }
  | { kind: 'rhy'; variant: 'dotted' | 'rev-dotted' }
  | { kind: 'colour'; colour: DomColour }
  | { kind: 'split'; lh: number; rh?: number }
  | { kind: 'con'; id: ConId }
  // a voicing route; `start` (the start axis) only on an alternating route
  | { kind: 'rte'; route: RouteId; start?: RouteStart };
/** The selector axis of one expression value (expr.ts): Touch lengths, the time axes ('feel'), the rest dynamics. */
export const exprAxisId = (v: ExprValue): AxisId => (v.axis === 'artic' || v.axis === 'artic-shape' || v.axis === 'pedal' ? 'touch' : v.axis === 'swing' || v.axis === 'click' || v.axis === 'slow' ? 'feel' : 'dynamics');
export const axisOfVar = (v: AxisVar): AxisId => (v.kind === 'con' ? conById(v.id).axis : v.kind === 'reg' ? 'register' : v.kind === 'rhy' ? 'rhythm' : v.kind === 'split' ? 'hand-split' : v.kind === 'rte' ? 'route' : 'colour');
export const axisVarMark = (v: AxisVar): string => (v.kind === 'con' ? `con:${v.id}` : v.kind === 'reg' ? `reg:${v.dir}` : v.kind === 'rhy' ? `rhy:${v.variant}` : v.kind === 'split' ? `split:${v.lh}` : v.kind === 'rte' ? `rte:${v.route}${v.start ? `/${v.start}` : ''}` : `col:${v.colour}`);
export const axisVarSuffix = (v: AxisVar): string => (v.kind === 'con' ? `:con-${v.id}` : v.kind === 'reg' ? `:reg-${v.dir}` : v.kind === 'rhy' ? `:rhy-${v.variant}` : v.kind === 'split' ? `:split-${v.lh}` : v.kind === 'rte' ? `:rte-${v.route}${v.start ? `:start-${v.start.toLowerCase()}` : ''}` : `:col-${v.colour}`);

// ───────────────────────────── improvisation constraints (B11, owner 2026-12-13) ─────────────────────────────
// docs/REVIEW-IMPROV-LADDER-2026-12-13.md §5.3–§5.4, memory improv-constraint-variety: every improvisation round gets a
// slightly different rule set, a COMBINATION of the constraints open at the stage's level, drawn by the same selector as
// the Drills variety (variation.ts pickVariation: least practised and weakest first, never the same combination twice
// in a row, 1 constraint, 2 from L4, 3 from L6). Each constraint is a rule card (ruleCards.ts) measured by stageMeasure
// on the improvised line; a constraint take is a variation item with its own id (`:con-<id>`): the stage's plain take
// stays the measured item (frozen pass rule), and in shadow until the 2027-01-08 review the constraint never changes a
// verdict. Slots: one constraint per slot; a texture is not a line (no interval or duty rule on block chords or dyads).

export type ConId =
  | 'steps' | 'thirds' | 'fourths' | 'skip-step' | 'skip-step-rev' | 'arpeggio'
  | 'block-triads' | 'block-7ths' | 'dyad-3rds' | 'dyad-6ths' | 'dyad-4ths' | 'dyad-mixed' | 'inversions'
  | 'density' | 'duty-chrom' | 'duty-enc' | 'duty-lick' | 'colour' | 'alt-all'
  // SPEC-VARIATION-STEPS §9–§10
  | 'reg-top' | 'reg-low' | 'reg-switch' | 'reg-octave' | 'reg-wide'
  | 'pool-ct' | 'pool-37' | 'pool-three' | 'target-3' | 'one-note' | 'space-rest' | 'space-call' | 'seq-chords'
  | 'dyn-p' | 'dyn-f' | 'dyn-cresc' | 'dyn-accent-off' | 'tf-behind' | 'tf-ahead' | 'tf-centre'
  // SPEC-IMPROV-FOLD §14 (owner 2026-12-20): the hands
  | 'lh-line' | 'hands-8ve' | 'hands-6th' | 'hands-10th'
  // SPEC-IMPROV-FOLD §15.4 (owner 2026-12-21): ornaments from playing
  | 'orn-blue'
  // SPEC-IMPROV-FOLD Appendix A.2 (leftovers 2026-12-22): the studio challenges' rules (challenge rows: the card's id)
  | 'scale' | 'chord-tones' | 'triad' | 'guide-tones' | 'upper' | 'no-roots' | 'pentatonic' | 'blues-scale' | 'two-notes' | 'five-notes'
  | 'tensions' | 'bebop-scale' | 'pent-5th-up' | 'side-slip' | 'flat9' | 'tritone-sub'
  | 'guide-beats' | 'target-7' | 'target-tension' | 'enclose' | 'connect'
  | 'small' | 'leaps' | 'sixths' | 'chromatic' | 'recover' | 'zigzag' | 'no-repeats' | 'wide'
  | 'quarters' | 'half-notes' | 'eighths' | 'triplets' | 'sixteenths' | 'offbeats' | 'dotted' | 'quarter-triplets' | 'same-rhythm' | 'double-bar' | 'displace'
  | 'no-one' | 'start-and' | 'start-two' | 'clave-two-side' | 'clave-stroke' | 'samba-phrase'
  | 'space' | 'one-on' | 'bars-2' | 'sparse'
  | 'short-phrases' | 'long-lines' | 'rise' | 'fall' | 'arch' | 'motif' | 'peak-once' | 'end-chord-tone' | 'end-guide' | 'chrom-up' | 'fall-chord' | 'clave-even' | 'clave-ponche' | 'motif-dev' | 'repeat-vary'
  | 'fifth' | 'ghost' | 'lh-shells';
export type ConSlot = 'line' | 'texture' | 'density' | 'duty' | 'mode' | 'range' | 'pool' | 'target' | 'touch' | 'feel' | 'ornament' | 'note' | 'rhythm' | 'entry' | 'phrase' | 'comp';
export interface Constraint {
  id: ConId;
  /** The rule card that measures it (ruleCards.ts). */
  card: string;
  axis: AxisId;
  slot: ConSlot;
  /** The stage levels it is drawn at (REVIEW §5.4 plus the owner's additions). */
  from: number;
  to?: number;
  /** SPEC-VARIATION-STEPS §9: the card's items needed to score it at all (fewer: unscored, never a zero; neutral for the
   *  step-down). Absent: any item (the B11 rows). */
  min?: number;
  /** SPEC-IMPROV-FOLD Appendix A.2 (leftovers 2026-12-22): a studio challenge's rule. Served when a challenge asks for it
   *  (ConOpts `challenge`); never drawn by the engine's rotation, the level test's probe or the picker (the owner decides
   *  per rule whether it joins them). */
  challenge?: true;
}
const C = (id: ConId, card: string, axis: AxisId, slot: ConSlot, from: number, to?: number, min?: number): Constraint => ({ id, card, axis, slot, from, ...(to !== undefined ? { to } : {}), ...(min !== undefined ? { min } : {}) });
/** A challenge row: the rule card as its own id, opening at the level of the easiest challenge that asks for it. */
const CH = (card: ConId, axis: AxisId, slot: ConSlot, from: number): Constraint => ({ id: card, card, axis, slot, from, challenge: true });
/** THE constraint table (one row per constraint; the axis it varies along is a row of VARIATION_AXES). */
export const CONSTRAINTS: readonly Constraint[] = [
  C('steps', 'steps', 'interval-set', 'line', 1),
  C('thirds', 'thirds', 'interval-set', 'line', 2),
  C('fourths', 'fourths', 'interval-set', 'line', 3),
  C('skip-step', 'skip-step', 'skip-step', 'line', 2),
  C('skip-step-rev', 'skip-step-rev', 'skip-step', 'line', 2),
  C('density', 'density-contrast', 'density-contrast', 'density', 2),
  C('arpeggio', 'arpeggio', 'texture', 'line', 3),
  C('block-triads', 'block-triads', 'texture', 'texture', 4, 5),
  C('block-7ths', 'block-7ths', 'texture', 'texture', 6),
  C('dyad-3rds', 'dyad-3rds', 'hand-interval', 'texture', 4),
  C('dyad-6ths', 'dyad-6ths', 'hand-interval', 'texture', 5),
  C('dyad-4ths', 'dyad-4ths', 'hand-interval', 'texture', 6),
  C('dyad-mixed', 'dyad-mixed', 'hand-interval', 'texture', 6),
  C('inversions', 'inversions', 'inversion', 'texture', 5),
  C('duty-chrom', 'chrom-below', 'approach', 'duty', 2),
  C('duty-enc', 'enclose-any', 'approach', 'duty', 5),
  C('duty-lick', 'lick-every-4', 'approach', 'duty', 5),
  // a mode constraint: the colour notes of the scale shown over each dominant / tonic span (never on a Harris stage)
  C('colour', 'colour-notes', 'colour', 'mode', 4),
  // the altered scale on EVERY dominant (owner 2026-12-21): easier than switching between two or three dominant scales by
  // function, so it opens where the altered scale is first taught — the rotation's tier 2 (stageGen rotTierOf: Level 5; menus
  // V-maj / V-min `altered`, min 2) and stage 5a's G7alt — and not at the chain's Level 7. An extra rule, never the stage's own
  C('alt-all', 'mm-alt', 'colour', 'mode', 5),
  // SPEC-VARIATION-STEPS §9 (owner 2026-12-14): the next pack. The min counts are guesses calibrated in shadow (§15.17).
  C('reg-top', 'reg-top', 'register', 'range', 2, undefined, 8),
  C('reg-low', 'reg-low', 'register', 'range', 2, undefined, 8),
  C('reg-switch', 'reg-switch', 'register', 'range', 3, undefined, 3),
  C('reg-octave', 'reg-octave', 'register', 'range', 3, undefined, 1),
  C('reg-wide', 'full-range', 'register', 'range', 4, undefined, 1),
  C('pool-ct', 'pool-ct', 'note-pool', 'pool', 1, undefined, 8),
  C('pool-37', 'pool-37', 'note-pool', 'pool', 2, undefined, 8),
  C('pool-three', 'pool-three', 'note-pool', 'pool', 1, undefined, 1),
  C('target-3', 'three-on-one', 'target', 'target', 2, undefined, 4),
  C('one-note', 'one-note-rhythm', 'rhythm', 'line', 1, undefined, 3),
  C('space-rest', 'rest-bar', 'space', 'density', 1, undefined, 2),
  C('space-call', 'call-response', 'space', 'density', 3, undefined, 2),
  C('seq-chords', 'seq-chords', 'sequence', 'line', 4, undefined, 3),
  // MIDI with a velocity calibration only (conInputOk)
  C('dyn-p', 'dyn-p', 'dynamics', 'touch', 2, undefined, 8),
  C('dyn-f', 'dyn-f', 'dynamics', 'touch', 2, undefined, 8),
  C('dyn-cresc', 'dyn-cresc', 'dynamics', 'touch', 3, undefined, 2),
  C('dyn-accent-off', 'accent-off', 'dynamics', 'touch', 4, undefined, 1),
  // §10 time feel: MIDI only, after a valid baseline this session (owner Q3: L4; Q4: improvisation only)
  C('tf-behind', 'behind', 'time-feel', 'feel', 4, undefined, 1),
  C('tf-ahead', 'ahead', 'time-feel', 'feel', 4, undefined, 1),
  C('tf-centre', 'on-beat', 'time-feel', 'feel', 4, undefined, 1),
  // SPEC-IMPROV-FOLD §14 (owner 2026-12-20): the left hand improvises (a register rule: the line from middle C down) from
  // L3; the same line in both hands (a texture: every onset a pair) at the octave from L4, at a sixth or a tenth from L5.
  // Only where the learner's left hand is free (the band comps: no split). The reasons are in the spec, §14.2.
  C('lh-line', 'lh-line', 'register', 'range', 3, undefined, 8),
  C('hands-8ve', 'hands-8ve', 'hand-interval', 'texture', 4, undefined, 8),
  C('hands-6th', 'hands-6th', 'hand-interval', 'texture', 5, undefined, 8),
  C('hands-10th', 'hands-10th', 'hand-interval', 'texture', 5, undefined, 8),
  // SPEC-IMPROV-FOLD §15.4 (owner 2026-12-21): the blue third crushed into the major third, on the blues stages from L2 (the
  // first blues, 2a; the blues returns at L3 and L4). Judged by quality (each attempt crushed or not), no count per bars;
  // scored from two attempts. The bebop grace (a chromatic grace from below into a chord tone on a strong beat, ~L5) is
  // detected (ruleCards bopGraces) but has no row until its source is verified.
  C('orn-blue', 'blue-crush', 'ornaments', 'ornament', 2, undefined, 2),
  // SPEC-IMPROV-FOLD Appendix A.2 (leftovers 2026-12-22): the rules of the studio's challenges, so the one stage take serves
  // every challenge valid on the piano (improv/challengeTake.ts). Each opens at the level of the easiest challenge asking for
  // it (a challenge enters at its own level, challengeLevel); flagged `challenge`: served when a challenge asks, never drawn
  // by the rotation, the level test's probe or the picker. A shadow rule like every constraint: it never changes a verdict.
  CH('scale', 'note-choice', 'note', 1), CH('chord-tones', 'note-choice', 'note', 2), CH('triad', 'note-choice', 'note', 1), CH('guide-tones', 'note-choice', 'note', 2), CH('upper', 'note-choice', 'note', 3), CH('no-roots', 'note-choice', 'note', 2), CH('pentatonic', 'note-choice', 'note', 2), CH('blues-scale', 'note-choice', 'note', 1), CH('two-notes', 'note-choice', 'note', 1), CH('five-notes', 'note-choice', 'note', 4), CH('tensions', 'note-choice', 'note', 4), CH('bebop-scale', 'note-choice', 'note', 3), CH('pent-5th-up', 'note-choice', 'note', 3), CH('side-slip', 'note-choice', 'note', 5), CH('flat9', 'note-choice', 'note', 3), CH('tritone-sub', 'note-choice', 'note', 5),
  CH('guide-beats', 'target', 'target', 5), CH('target-7', 'target', 'target', 3), CH('target-tension', 'target', 'target', 4), CH('enclose', 'target', 'target', 4), CH('connect', 'target', 'target', 3),
  CH('small', 'interval-set', 'line', 2), CH('leaps', 'interval-set', 'line', 2), CH('sixths', 'interval-set', 'line', 4), CH('chromatic', 'interval-set', 'line', 3), CH('recover', 'interval-set', 'line', 3), CH('zigzag', 'interval-set', 'line', 4), CH('no-repeats', 'interval-set', 'line', 1), CH('wide', 'interval-set', 'line', 4),
  CH('quarters', 'rhythm-grid', 'rhythm', 1), CH('half-notes', 'rhythm-grid', 'rhythm', 1), CH('eighths', 'rhythm-grid', 'rhythm', 1), CH('triplets', 'rhythm-grid', 'rhythm', 1), CH('sixteenths', 'rhythm-grid', 'rhythm', 5), CH('offbeats', 'rhythm-grid', 'rhythm', 1), CH('dotted', 'rhythm-grid', 'rhythm', 4), CH('quarter-triplets', 'rhythm-grid', 'rhythm', 4), CH('same-rhythm', 'rhythm-grid', 'rhythm', 3), CH('double-bar', 'rhythm-grid', 'rhythm', 5), CH('displace', 'rhythm-grid', 'rhythm', 4),
  CH('no-one', 'phrase-start', 'entry', 3), CH('start-and', 'phrase-start', 'entry', 3), CH('start-two', 'phrase-start', 'entry', 2), CH('clave-two-side', 'phrase-start', 'entry', 3), CH('clave-stroke', 'phrase-start', 'entry', 3), CH('samba-phrase', 'phrase-start', 'entry', 3),
  CH('space', 'space', 'density', 2), CH('one-on', 'space', 'density', 1), CH('bars-2', 'space', 'density', 3), CH('sparse', 'space', 'density', 4),
  CH('short-phrases', 'phrase-shape', 'phrase', 1), CH('long-lines', 'phrase-shape', 'phrase', 4), CH('rise', 'phrase-shape', 'phrase', 2), CH('fall', 'phrase-shape', 'phrase', 2), CH('arch', 'phrase-shape', 'phrase', 2), CH('motif', 'phrase-shape', 'phrase', 3), CH('peak-once', 'phrase-shape', 'phrase', 3), CH('end-chord-tone', 'phrase-shape', 'phrase', 2), CH('end-guide', 'phrase-shape', 'phrase', 2), CH('chrom-up', 'phrase-shape', 'phrase', 3), CH('fall-chord', 'phrase-shape', 'phrase', 2), CH('clave-even', 'phrase-shape', 'phrase', 3), CH('clave-ponche', 'phrase-shape', 'phrase', 4), CH('motif-dev', 'phrase-shape', 'phrase', 4), CH('repeat-vary', 'phrase-shape', 'phrase', 3),
  CH('fifth', 'register', 'range', 1),
  CH('ghost', 'dynamics', 'touch', 4),
  CH('lh-shells', 'left-hand', 'comp', 4),
];
/** The space constraints: their take's goal lifts the stage's thin-bar and longest-gap measures for the rest they ask
 *  (stageMeasure restBars / restGap: the constraint item's goal only, never the plain stage's frozen pass rule). */
export const SPACE_CONS: readonly ConId[] = ['space-rest', 'space-call', 'space', 'one-on', 'bars-2', 'sparse', 'short-phrases'];
/** SPEC-IMPROV-FOLD §14: the hand rules (the left hand's line, both hands in parallel). */
export const HAND_CONS: readonly ConId[] = ['lh-line', 'hands-8ve', 'hands-6th', 'hands-10th'];
/** The time-feel constraints (§10). */
export const TF_CONS: readonly ConId[] = ['tf-behind', 'tf-ahead', 'tf-centre'];
export const conById = (id: ConId): Constraint => CONSTRAINTS.find((c) => c.id === id)!;
/** The slots the per-session sweep must meet (one each where the level opens it): density, a duty, a texture or interval rule. */
export const CON_SESSION_SLOTS: readonly ('density' | 'duty' | 'shape')[] = ['density', 'duty', 'shape'];
export const sessionSlotOf = (c: Constraint): 'density' | 'duty' | 'shape' | null => (c.slot === 'density' ? 'density' : c.slot === 'duty' ? 'duty' : c.slot === 'line' || c.slot === 'texture' ? 'shape' : null);

/** The constraint parameters at a level: the duty's N (8 at L2–5, 4 at L6, 2 at L7, every chord at L8) and the density blocks. */
export function conParams(level: number): { every: number | 'chord'; density: { block: 1 | 2; dense: number; unbroken?: boolean } } {
  const every = level >= 8 ? 'chord' : level >= 7 ? 2 : level >= 6 ? 4 : 8;
  const density = level >= 6 ? { block: 2 as const, dense: 7, unbroken: true } : level >= 5 ? { block: 2 as const, dense: 5 } : { block: 1 as const, dense: 4 };
  return { every, density };
}
/** May two constraints share a take? One per slot and per axis; a texture takes no line rule and no duty; a duty goes
 *  with steps only among the line rules (its half steps break thirds, fourths, skips and arpeggios); the colour notes
 *  need a line that can reach them (not arpeggios, not a texture). */
export function conFits(a: Constraint, b: Constraint): boolean {
  if (a.slot === b.slot || a.axis === b.axis) return false;
  const has = (s: ConSlot) => a.slot === s || b.slot === s;
  const other = (s: ConSlot) => (a.slot === s ? b : a);
  if (has('texture') && (has('line') || has('duty') || has('mode'))) return false;
  if (has('duty') && has('line') && other('duty').id !== 'steps') return false;
  if (has('mode') && has('line') && other('mode').id === 'arpeggio') return false;
  // SPEC-VARIATION-STEPS §8: a pool is a line rule (no interval or texture rule with it); a chord-tone pool leaves no room
  // for a duty's approach notes or the colour notes
  if (has('pool') && (has('line') || has('texture') || has('duty') || has('mode'))) return false;
  // the 3rd on beat 1 cannot be kept inside three notes of one's own, nor on a texture
  if (has('target') && (has('texture') || (has('pool') && other('target').id === 'pool-three'))) return false;
  // space distorts the on-beat sample; a block chord has one velocity per hand
  if (has('feel') && has('density')) return false;
  // a crushed blue third is a note outside a chord-tone pool, and a texture has no single line to ornament
  if (has('ornament') && (has('pool') || has('texture'))) return false;
  if (has('touch') && has('texture') && /^block-/.test(other('touch').id)) return false;
  // a challenge's note rule is the take's one pitch rule (no pool, no mode colour, no texture with it)
  if (has('note') && (has('pool') || has('mode') || has('texture'))) return false;
  // §14: the left hand's line leaves the right hand silent (no texture); the line in both hands keeps no register rule
  if (a.id === 'lh-line' || b.id === 'lh-line') return !has('texture');
  if (HAND_CONS.includes(a.id) || HAND_CONS.includes(b.id)) return !has('range');
  return true;
}
/** What the take's input and the session allow (§8, §13): velocity rules need MIDI and a velocity calibration; time-feel
 *  rules need MIDI, a baseline this session (`tf` 'due' or 'ok'), a tempo up to ♩220; on the beat only after a behind or
 *  ahead take this session (`tfHad`). Absent inputs: not offered (never shown as "not measured"). */
export interface ConInputs {
  midi?: boolean;
  velCal?: boolean;
  tf?: TfState;
  tfHad?: boolean;
  bpm?: number;
}
export function conInputOk(c: Constraint, o: ConInputs): boolean {
  if (c.axis === 'dynamics') return !!o.midi && !!o.velCal;
  if (c.axis === 'time-feel') {
    if (!o.midi || !(o.tf === 'ok' || o.tf === 'due')) return false;
    if (o.bpm !== undefined && !tfOffered(o.bpm)) return false;
    return c.id !== 'tf-centre' || !!o.tfHad;
  }
  return true;
}
/** The constraints open on a stage take: by the stage's level; never a mode constraint on a Harris stage (owner: Harris
 *  takes no modes); the colour notes only where the take has colour spans; the lick duty only with a lick pool; a
 *  texture only once the plain stage is acquired (REVIEW §5.4 rule of thumb: never block reading the chart first). */
/** A blues form: at least half of its beats on dominant 7th chords (a major 3rd and a minor 7th over the root). */
export const bluesForm = (scales: readonly { beats: number; root: number; cts: readonly number[] }[] | undefined): boolean => {
  if (!scales?.length) return false;
  const all = scales.reduce((a, s) => a + s.beats, 0);
  const dom = scales.filter((s) => s.cts.some((pc) => (((pc - s.root) % 12) + 12) % 12 === 4) && s.cts.some((pc) => (((pc - s.root) % 12) + 12) % 12 === 10)).reduce((a, s) => a + s.beats, 0);
  return all > 0 && dom / all >= 0.5;
};
export type ConGoal = { level: number; colour?: unknown[]; split?: number; checks?: readonly string[]; scales?: readonly { beats: number; root: number; cts: readonly number[] }[] };
/** `known`: the learner's known level of improvisation · lines (SPEC-CONTENT-PREREQ A.2, known.ts) — the learner's own
 *  pick reads max(stage level, known) for a rule's `from`; the engine's rotation passes none (the stage's load stays). */
export type ConOpts = { harris: boolean; licks?: boolean; acquired?: boolean; known?: number | null; /** a challenge's rules are asked (rows flagged `challenge`) */ challenge?: boolean } & ConInputs;
/** One constraint against the take: `fromAt` = the level its `from` is read at; every other filter on the stage as today
 *  (the `to` end, Harris, colour spans, the lick pool, the texture's acquired, the split, given bars, the blues form, inputs). */
function conOpenAt(c: Constraint, g: ConGoal, o: ConOpts, fromAt: number): boolean {
  if (c.challenge && !o.challenge) return false;
  if (fromAt < c.from || (c.to !== undefined && g.level > c.to)) return false;
  if (c.slot === 'mode' && (o.harris || !g.colour?.length)) return false;
  if (c.id === 'duty-lick' && !o.licks) return false;
  if (c.slot === 'texture' && !o.acquired) return false;
  // the bottom register needs room above the left hand
  if (c.id === 'reg-low' && g.split !== undefined && g.split > 60) return false;
  // the hand rules lay out the stage's left-hand part (freeLeftHand); never on a quick study (its given bars are written)
  if (HAND_CONS.includes(c.id) && g.checks?.includes('given')) return false;
  // the blue third is a blues device: only where most of the form is dominant chords
  if (c.id === 'orn-blue' && !bluesForm(g.scales)) return false;
  return conInputOk(c, o);
}
const fromLevelOf = (g: ConGoal, o: ConOpts): number => Math.max(g.level, o.known ?? -1);
export function constraintsFor(g: ConGoal, o: ConOpts): Constraint[] {
  const at = fromLevelOf(g, o);
  return CONSTRAINTS.filter((c) => conOpenAt(c, g, o, at));
}
/**
 * SPEC-CONTENT-PREREQ A.4: the rules closed ONLY by their level — above max(stage level, the known lines level), every
 * other filter met — in `from` order. The picker lists them as one closed group ("Opens at level N").
 */
export function closedRulesFor(g: ConGoal, o: ConOpts): Constraint[] {
  const at = fromLevelOf(g, o);
  return CONSTRAINTS.filter((c) => c.from > at && conOpenAt(c, g, o, Infinity)).sort((a, b) => a.from - b.from);
}
/** What a constraint take adds to the stage goal (stageMeasure measures each on the improvised line). */
export interface StageConstraint {
  id: ConId;
  card: string;
  every?: number | 'chord';
  density?: { block: 1 | 2; dense: number; unbroken?: boolean };
  /** §9: the items needed to score it (absent: any). */
  min?: number;
  /** §10: the session baseline's mean on-beat offset (ms, the stored delay added back), set when the take is built. */
  tfBase?: number;
}
export function stageConstraint(id: ConId, level: number): StageConstraint {
  const c = conById(id);
  const p = conParams(level);
  return { id, card: c.card, ...(c.slot === 'duty' ? { every: p.every } : {}), ...(c.slot === 'density' && c.card === 'density-contrast' ? { density: p.density } : {}), ...(c.min !== undefined ? { min: c.min } : {}) };
}
/** SPEC-IMPROV-FOLD §2 (owner 2026-12-20): a stage take without its extra rules — the plain stage the engine varies. */
export function plainStageDrill(d: Drill): Drill {
  const g = d.goal.stage;
  if (!g?.constraints?.length) return d;
  const { constraints: _c, restGap: _r, ...rest } = g;
  void _c;
  void _r;
  const keepRest = d.goal.improv?.cards.includes('rest-bar') ?? false;
  const stage = keepRest ? rest : (({ restBars: _b, ...x }) => (void _b, x))(rest);
  return { ...d, itemId: d.itemId.replace(/(:con-[a-z0-9-]+)+$/, ''), goal: { ...d.goal, stage } };
}
/** The extra rules the learner may pick on this take: the ones the engine would draw from (open at the stage's level). */
export function pickableRules(d: Drill, o: PickOpts): ConId[] {
  const p = plainStageDrill(d);
  const g = p.goal.stage;
  if (!g) return [];
  const harris = p.goal.improv?.cards.includes('harris') ?? false;
  return pickableFor(g, { ...o, harris, bpm: o.bpm ?? p.startBpm });
}
/** The learner's options for a stage take's pick: the lick pool, the plain stage acquired, the known lines level. */
export type PickOpts = { licks: boolean; acquired?: boolean; known?: number | null; /** a challenge's rules (rows flagged `challenge`) */ challenge?: boolean } & ConInputs;
/** The rules of a stage take closed only by their level (A.4), for the picker's closed group. */
export function closedRules(d: Drill, o: PickOpts): Constraint[] {
  const p = plainStageDrill(d);
  const g = p.goal.stage;
  if (!g) return [];
  const harris = p.goal.improv?.cards.includes('harris') ?? false;
  return closedRulesFor(g, { ...o, harris, bpm: o.bpm ?? p.startBpm });
}
/** The one gate of the pickable rules, on a goal (Drills' stage take): the constraints open by level (the stage's, or the
 *  learner's known lines level, the higher: SPEC-CONTENT-PREREQ A.2), form and the learner's `acquired`. */
export function pickableFor(g: Parameters<typeof constraintsFor>[0], o: Parameters<typeof constraintsFor>[1]): ConId[] {
  return constraintsFor(g, o).map((c) => c.id);
}
/** The learner's pick (owner 2026-12-20: the rule that counts is the stage's; the learner chooses the extra rules only):
 *  the plain stage under exactly these constraints, kept only where open and fitting together (in the picked order). */
export function pickedRulesDrill(d: Drill, ids: readonly ConId[], o: PickOpts): Drill {
  const open = new Set(pickableRules(d, o));
  let x = plainStageDrill(d);
  const kept: Constraint[] = [];
  for (const id of ids) {
    const c = conById(id);
    if (!open.has(id) || !kept.every((k) => conFits(k, c))) continue;
    const y = axisDrill(x, { kind: 'con', id });
    if (y) {
      x = y;
      kept.push(c);
    }
  }
  return x;
}
/** A constraint's name as the take shows it ("Steps only"; a duty with its N: "Enclose a chord tone, every 8 bars"). */
export const conName = (sc: StageConstraint): T2 => constraintName(sc);

const onsetSizes = (d: Drill): number[] => {
  const m = new Map<number, number>();
  for (const n of d.notes) m.set(n.beat, (m.get(n.beat) ?? 0) + 1);
  return [...m.values()];
};
const singleLine = (d: Drill): boolean => d.notes.length > 4 && onsetSizes(d).every((c) => c <= 2);

/** An octave away: the right hand an octave up, the left an octave down, while every note stays inside C2–C7. */
function regDir(d: Drill): 'up' | 'down' | null {
  if (!singleLine(d) || d.spec.kind === 'octaves') return null;
  const ps = d.notes.map((n) => n.pitch);
  if (d.spec.hands === 'R' && Math.max(...ps) + 12 <= 96) return 'up';
  if (d.spec.hands === 'L' && Math.min(...ps) - 12 >= 36) return 'down';
  return null;
}
/** The approach-lick family (keyLicks.ts): its items are the licks axis. */
const LICK_FAMILY = 'k-keylick';
const COLOUR_REF = /^set:w4-(v|iiv)-(iii|vi)$/;

// ── the hand split (owner 2026-12-08, memory hand-split-axis) ──
// THE SAME voicing with another fingering: the written notes stay exactly as in the item; only which hand takes which
// note changes — the chord's lowest `lh` notes in the left hand (the bass staff), the rest in the right (the treble).
// The staff shows the split and the brief names it. The notes are graded as usual: a MIDI keyboard cannot tell which
// hand played a key, so the split itself is never graded (and nothing claims it is). Offered where every chord fits
// each hand's reach in the asked split; T0–T2 keep the natural split only.

/** The level from which the hand split rotates on a base of sub-area `sub` (below it the natural split only): the pair
 *  table's sub-area × hand-split cell (SPEC-VARIATION-LOAD §18.3: build / connect △3, comping △7 on two-hand voicings,
 *  arpeggios △8 the blocked form only; scales, fingers, hands, the left hand, melody with chords ✗). null = never. An
 *  unknown sub-area (a test drill, another instrument) reads the axis's home row, build. */
export const splitFrom = (sub?: string): number | null => subAxisFrom(sub ?? 'build', 'hand-split');
/** One hand's part of a chord spans at most an octave. */
const SPLIT_REACH = 12;

interface SplitChord {
  /** The chord's note indexes, low to high. */
  idx: number[];
  /** The natural split: its notes written in the left hand. */
  nat: number;
}
/** The drill's chords for a hand split, or null when it is not a chord item that takes one (every note in a chord set,
 *  each chord at least 3 different notes struck together, on piano). */
export function splitChords(d: Drill): SplitChord[] | null {
  // (an improvised part or a free window, a voicing checked by shape or by its held tone: not a plain block voicing)
  const g = d.goal;
  // (voice-leading choice items and free comping are graded by their own engines, not the chord sets)
  // (playing back what was heard — k-ear — any voicing answers: a written split would grade the ear on a shape)
  if (profileOf(drillInst(d)).hands !== 2 || d.spec.family === 'k-ear' || d.spec.ear || d.freeAbove !== undefined || d.phrase || g.improv || g.free || g.pairVoicing || g.ct || g.vl || g.freeComp) return null;
  const sets = new Set((d.goal.chordSets ?? []).map((c) => c.chordId));
  if (!sets.size) return null;
  const by = new Map<number, number[]>();
  for (let i = 0; i < d.notes.length; i++) {
    const n = d.notes[i];
    if (n.chordId === undefined || !sets.has(n.chordId) || n.hold) return null;
    by.set(n.chordId, [...(by.get(n.chordId) ?? []), i]);
  }
  const out: SplitChord[] = [];
  for (const idx of by.values()) {
    const ps = idx.map((i) => d.notes[i].pitch);
    if (idx.length < 3 || new Set(ps).size !== ps.length || idx.some((i) => Math.abs(d.notes[i].beat - d.notes[idx[0]].beat) > 1e-6)) return null;
    idx.sort((a, b) => d.notes[a].pitch - d.notes[b].pitch);
    out.push({ idx, nat: idx.filter((i) => d.notes[i].hand === 'L').length });
  }
  return out.length ? out : null;
}
const spanOf = (ps: number[]) => (ps.length ? Math.max(...ps) - Math.min(...ps) : 0);

/** The hands of a split (note index → hand; the pitches never change), or null when it does not fit the hands here. */
export function splitPlan(d: Drill, lh: number): Map<number, 'L' | 'R'> | null {
  const cs = splitChords(d);
  if (!cs || lh < 1) return null;
  const P = (i: number) => d.notes[i].pitch;
  for (const c of cs) {
    if (lh > c.idx.length - 1 || lh === c.nat) return null;
    if (spanOf(c.idx.slice(0, lh).map(P)) > SPLIT_REACH || spanOf(c.idx.slice(lh).map(P)) > SPLIT_REACH) return null;
  }
  const out = new Map<number, 'L' | 'R'>();
  for (const c of cs) c.idx.forEach((i, j) => out.set(i, j < lh ? 'L' : 'R'));
  return out;
}
/** The hand splits an item takes (beyond its natural one), fewest LH notes first. */
export function splitsFor(d: Drill): AxisVar[] {
  const cs = splitChords(d);
  if (!cs) return [];
  const max = Math.max(...cs.map((c) => c.idx.length));
  const sizes = new Set(cs.map((c) => c.idx.length));
  const out: AxisVar[] = [];
  for (let lh = 1; lh < max; lh++) if (splitPlan(d, lh)) out.push(sizes.size === 1 ? { kind: 'split', lh, rh: max - lh } : { kind: 'split', lh });
  return out;
}

/** The axis variations a plain drill takes (beyond the lenses and licks), in table order. `tier`: the learner's level in
 *  the hand split's OWN sub-area (Hands; owner 2026-12-14: an axis opens by its own sub-area, never the course level or
 *  the material's area) — the item's content tier only where no level is known; `sub` the base's sub-area — the hand
 *  split rotates from splitFrom(sub) (unknown level: the natural split only). */
export function axesFor(d: Drill, tier?: number, o: { acquired?: boolean; sub?: string; subLevel?: (sub: PianoSubId) => number | undefined } & ConInputs = {}): AxisVar[] {
  const out: AxisVar[] = [];
  // B11: an improvisation stage take varies by its constraints only (the stage's level opens them)
  const g = d.goal.stage;
  if (g) {
    if (g.constraints?.length) return [];
    const harris = d.goal.improv?.cards.includes('harris') ?? false;
    return constraintsFor(g, { harris, licks: !!d.goal.improv?.licks?.length, acquired: o.acquired, midi: o.midi, velCal: o.velCal, tf: o.tf, tfHad: o.tfHad, bpm: o.bpm ?? d.startBpm }).map((c) => ({ kind: 'con', id: c.id }));
  }
  const sf = splitFrom(o.sub);
  if (tier !== undefined && sf !== null && tier >= sf) out.push(...splitsFor(d));
  const r = regDir(d);
  if (r) out.push({ kind: 'reg', dir: r });
  if (d.spec.kind === 'scale' && !d.spec.variant && !d.spec.perBeat && (d.spec.motion ?? 'parallel') === 'parallel' && singleLine(d)) out.push({ kind: 'rhy', variant: 'dotted' });
  const ck = parseChartKind(d.spec.kind);
  if (ck && COLOUR_REF.test(ck.ref) && ck.voicing !== 'shell' && colourSet(ck.ref.slice(4), 's9')) out.push({ kind: 'colour', colour: 's9' });
  if (o.subLevel) out.push(...routesFor(d, o.subLevel));
  return out;
}

/**
 * The voicing routes a rootless take may vary along (owner 2026-12-17 late; voicingRoutes.ts): only on a plain rootless
 * base (the voicings family's rootless item, or a rootless chart comped in whole notes), each route whose level is open
 * in ITS sub-area (`subLevel`, the learner's level there: an axis opens by its own sub-area), in the base's mode (the key
 * and secondary routes have no minor chart). An alternating route comes once per start voicing (the start axis).
 */
export function routesFor(d: Drill, subLevel: (sub: PianoSubId) => number | undefined): AxisVar[] {
  if (/:(rte|start)-/.test(d.itemId)) return [];
  const ck = parseChartKind(d.spec.kind);
  const rootless = ck ? /^rootless(-a|-b)?$/.test(ck.voicing) && ck.mode === 'comp' && !ck.ref.startsWith('rte:') : d.spec.family === 'voicings' && d.spec.kind === 'rootless';
  if (!rootless) return [];
  const minor = !!(ck && chartRef(ck.ref)?.home?.minor);
  const out: AxisVar[] = [];
  for (const r of VOICING_ROUTES) {
    if (!(minor ? r.chart.minor : r.chart.major) || (subLevel(r.sub) ?? -1) < r.level) continue;
    if (r.form === 'alt') out.push({ kind: 'rte', route: r.id, start: 'A' }, { kind: 'rte', route: r.id, start: 'B' });
    else out.push({ kind: 'rte', route: r.id });
  }
  return out;
}

/** A constraint's name (its card's, with the level's N or blocks). */
const conVarName = (v: AxisVar, level = 0): T2 => conName(stageConstraint((v as { id: ConId }).id, level));
const NAME: Record<AxisVar['kind'], (v: AxisVar) => T2> = {
  con: (v) => conVarName(v),
  reg: (v) => ((v as { dir: string }).dir === 'up' ? { en: '8va', he: 'אוקטבה למעלה' } : { en: '8vb', he: 'אוקטבה למטה' }),
  rhy: (v) => ((v as { variant: string }).variant === 'dotted' ? { en: 'Dotted', he: 'מנוקד' } : { en: 'Reverse dotted', he: 'מנוקד הפוך' }),
  colour: () => ({ en: '♯9', he: '♯9' }),
  rte: (v) => routeVarName(v as Extract<AxisVar, { kind: 'rte' }>),
  split: (v) => {
    const s = v as { lh: number; rh?: number };
    const x = s.rh ? `${s.lh}+${s.rh}` : `${s.lh}+`;
    return { en: `Split ${x}`, he: `חלוקה ${x}` };
  },
};
const LONG: Record<AxisVar['kind'], (v: AxisVar) => T2> = {
  con: (v) => {
    const n = conVarName(v);
    return { en: n.en.charAt(0).toLowerCase() + n.en.slice(1), he: n.he };
  },
  reg: (v) => ((v as { dir: string }).dir === 'up' ? { en: 'an octave higher', he: 'אוקטבה גבוה יותר' } : { en: 'an octave lower', he: 'אוקטבה נמוך יותר' }),
  rhy: () => ({ en: 'in dotted rhythm', he: 'בריתמוס מנוקד' }),
  colour: () => ({ en: 'the dominant with its ♯9', he: 'הדומיננט עם ה־♯9' }),
  rte: (v) => {
    const n = routeVarName(v as Extract<AxisVar, { kind: 'rte' }>);
    return { en: n.en.charAt(0).toLowerCase() + n.en.slice(1), he: n.he };
  },
  // the brief's one line naming the split (owner 2026-12-08)
  split: (v) => {
    const s = v as { lh: number; rh?: number };
    return s.rh
      ? { en: `split: left hand ${s.lh}, right hand ${s.rh}`, he: `חלוקה: יד שמאל ${s.lh}, יד ימין ${s.rh}` }
      : { en: `split: left hand ${s.lh}, right hand the rest`, he: `חלוקה: יד שמאל ${s.lh}, יד ימין השאר` };
  },
};
/** A route's name, with its start voicing on an alternating route ("Cycle of fourths, A and B alternating, starting on B"). */
function routeVarName(v: Extract<AxisVar, { kind: 'rte' }>): T2 {
  const r = routeById(v.route);
  const n = r ? r.name : { en: v.route, he: v.route };
  if (!v.start) return n;
  const s = startName(v.start);
  return { en: `${n.en}, ${s.en}`, he: `${n.he}, ${s.he}` };
}
export const axisVarName = (v: AxisVar, level?: number): T2 => (v.kind === 'con' && level !== undefined ? conVarName(v, level) : NAME[v.kind](v));
export const axisVarLong = (v: AxisVar, level?: number): T2 => {
  if (v.kind !== 'con' || level === undefined) return LONG[v.kind](v);
  const n = conVarName(v, level);
  return { en: n.en.charAt(0).toLowerCase() + n.en.slice(1), he: n.he };
};

/** SPEC-IMPROV-FOLD §14: a hand rule's take frees the left hand — the stage's written left-hand part (its comping notes,
 *  their chord sets, the split above them) is laid out; the band's piano comps as on every stage take. The rule says what the left hand
 *  plays (the line alone, or the line under the right hand). */
export function freeLeftHand(d: Drill): Drill {
  const g = d.goal.stage;
  if (!g) return d;
  const { split: _s, ...stage } = g;
  void _s;
  const { chordSets: _c, ...goal } = d.goal;
  void _c;
  const { freeAbove: _f, ...rest } = d;
  void _f;
  // (every note is the line: without it each one was graded as a wrong note of a written part that is not there)
  return { ...rest, ...(goal.free ? {} : { freeAbove: 0 }), notes: d.notes.filter((n) => n.hand !== 'L'), goal: { ...goal, stage } };
}
/** The plain drill through an axis variation, on its own item id; null when it cannot be built here. */
export function axisDrill(d: Drill, v: AxisVar): Drill | null {
  const suffix = axisVarSuffix(v);
  const name = axisVarLong(v);
  const titled = (x: Drill): Drill => ({ ...x, itemId: `${d.itemId}${suffix}`, title: { en: `${d.title.en} · ${name.en}`, he: `${d.title.he} · ${name.he}` } });
  switch (v.kind) {
    case 'con': {
      // the stage take under one more constraint (stacked ones each add their own suffix: the item stays apart)
      const g = d.goal.stage;
      if (!g || g.constraints?.some((c) => c.id === v.id)) return null;
      // (the title stays the stage's: the entry names the round's rules as chips under it, B11f)
      const sc = stageConstraint(v.id, g.level);
      // §9.5: a space rule's take lets the line rest a bar more (this item's goal only, never the plain stage's)
      const space = SPACE_CONS.includes(v.id) ? { restBars: true as const, restGap: true as const } : {};
      const x: Drill = { ...d, itemId: `${d.itemId}${suffix}`, goal: { ...d.goal, stage: { ...g, ...space, constraints: [...(g.constraints ?? []), sc] } } };
      // (the glyph follows: the left hand alone, or both on one line)
      return HAND_CONS.includes(v.id) ? withSig(freeLeftHand(x)) : x;
    }
    case 'reg': {
      if (regDir(d) !== v.dir) return null;
      const sh = v.dir === 'up' ? 12 : -12;
      return titled({ ...d, ...(d.sig ? { sig: takeSig(d.sig, { register: v.dir }) } : {}), notes: d.notes.map((n) => ({ ...n, pitch: n.pitch + sh })) });
    }
    case 'rhy': {
      try {
        return titled(generate({ ...d.spec, variant: v.variant }));
      } catch {
        return null;
      }
    }
    case 'split': {
      const plan = splitPlan(d, v.lh);
      if (!plan) return null;
      // the same notes; each on its hand's staff (the written fingers belonged to the old split)
      const notes = d.notes.map((n, i) => {
        const hand = plan.get(i);
        if (!hand) return n;
        const { finger: _f, ...rest } = n;
        return { ...rest, hand };
      });
      return withSig(titled({ ...d, notes, spec: { ...d.spec, hands: 'RL' } }));
    }
    case 'colour': {
      const ck = parseChartKind(d.spec.kind);
      if (!ck || !colourSet(ck.ref.slice(4), v.colour)) return null;
      try {
        return titled(generate({ ...d.spec, kind: chartKind(`${ck.ref}@${v.colour}`, ck.voicing, ck.rhythm, ck.mode) }));
      } catch {
        return null;
      }
    }
    case 'rte': {
      // the route's chart in the base's key and mode, rootless in whole notes (the chord changes on the beat), voiced by the
      // one chart engine: the route's form rule (one form, or A / B alternating from the start voicing)
      const r = routeById(v.route);
      const ck = parseChartKind(d.spec.kind);
      const minor = !!(ck && chartRef(ck.ref)?.home?.minor);
      if (!r || !(minor ? r.chart.minor : r.chart.major) || (r.form === 'alt') !== !!v.start) return null;
      const voicing = (r.form === 'alt' ? v.start : r.form) === 'B' ? 'rootless-b' : 'rootless-a';
      try {
        const { option: _o, ...spec } = d.spec;
        const g = generate({ ...spec, kind: chartKind(routeRef(r.id, minor), voicing, 'whole', 'comp') });
        return { ...g, ...(g.sig ? { sig: takeSig(g.sig, { route: true }) } : {}), itemId: `${d.itemId}${suffix}`, title: { en: `${r.name.en}${v.start ? `, ${startName(v.start).en}` : ''}`, he: `${r.name.he}${v.start ? `, ${startName(v.start).he}` : ''}` } };
      } catch {
        return null;
      }
    }
  }
}

/**
 * The learner's use of each axis: takes on the variation items of every key (their own item ids carry the axis), so the
 * least-used axis comes first and a new key does not restart from the plain variation (canon-approval §5).
 */
export function axisUse(items: Record<string, ItemState>): Partial<Record<AxisId, number>> {
  const out: Partial<Record<AxisId, number>> = {};
  const add = (a: AxisId, n: number) => (out[a] = (out[a] ?? 0) + n);
  for (const [id, st] of Object.entries(items)) {
    const n = st?.takes ?? st?.history?.length ?? 0;
    if (!n) continue;
    // an expression combination counts once for each of its axes (a stacked take practises each)
    for (const a of new Set(parseExpr(id).map(exprAxisId))) add(a, n);
    if (id.includes(':reg-')) add('register', n);
    if (id.includes(':rhy-')) add('rhythm', n);
    if (id.includes(':col-')) add('colour', n);
    if (id.includes(':rte-')) add('route', n);
    if (id.includes(':start-')) add('start', n);
    if (id.includes(':split-')) add('hand-split', n);
    // B11: a constraint item counts once for each constraint it carries (a stacked take practises each)
    for (const m of id.matchAll(/:con-([a-z0-9-]+)/g)) {
      const c = CONSTRAINTS.find((x) => x.id === m[1]);
      if (c) add(c.axis, n);
    }
    if (id.split(':')[0] === LICK_FAMILY) add('licks', n);
  }
  return out;
}

/** The cell kind (levelReq.ts VarAxisKind) of an axis variation: the one home rule (axisVariantHome) reads it. */
export const varKindOf = (v: AxisVar): VarAxisKind => (v.kind === 'colour' ? 'col' : v.kind);

/**
 * The level-gap term per selector axis (owner 2026-12-17 late; variation/rank.ts RankEvidence.gap): each candidate axis
 * takes the share of the sub-area its take credits — an expression value its own sub-area (expr.ts AXIS_INFO), an axis
 * variation its home (levelReq.ts axisVariantHome on the base's sub-area), a lick Improvisation · vocabulary — the
 * largest when an axis credits several. `subGap`: practice/subGate.ts subGapShares. Absent shares: none.
 */
export function axisGaps(subGap: Partial<Record<PianoSubId, number>> | undefined, xs: readonly ExprValue[], axs: readonly AxisVar[], baseSub?: PianoSubId, lick = false): Partial<Record<AxisId, number>> {
  const out: Partial<Record<AxisId, number>> = {};
  if (!subGap) return out;
  const put = (a: AxisId, sub: PianoSubId | null | undefined) => {
    const g = sub ? subGap[sub] ?? 0 : 0;
    if (g > (out[a] ?? 0)) out[a] = g;
  };
  for (const v of xs) put(exprAxisId(v), AXIS_INFO[v.axis]?.sub);
  for (const v of axs) put(axisOfVar(v), axisVariantHome(varKindOf(v), { sub: baseSub }, v.kind === 'rte' ? v.route : undefined));
  if (lick) put('licks', 'vocabulary');
  return out;
}

/**
 * B11 (owner 2026-12-13): the learner's measured success on each axis, 0..1 (absent: no evidence yet) — the selector
 * favours the weakest with the least practised. A constraint's own marks (ItemState.con: kept / measured per constraint,
 * written by every constraint take) for the improvisation constraints; the clean share of the variation items for the
 * Drills axes (their channel tallies).
 */
export function axisWeak(items: Record<string, ItemState>): Partial<Record<AxisId, number>> {
  const sum: Partial<Record<AxisId, [number, number]>> = {};
  const add = (a: AxisId, ok: number, n: number) => {
    const s = (sum[a] ??= [0, 0]);
    s[0] += ok;
    s[1] += n;
  };
  for (const [id, st] of Object.entries(items)) {
    if (!st) continue;
    // an expression combination: each value's own verdicts (ItemState.ax, axisGrade applyAxes), never the take's
    if (st.ax && isExprId(id)) {
      for (const v of parseExpr(id)) {
        const r = st.ax[exprMark(v)];
        if (r && r[1] > 0) add(exprAxisId(v), r[0], r[1]);
      }
      continue;
    }
    if (st.con) {
      for (const [cid, [ok, n]] of Object.entries(st.con)) {
        const c = CONSTRAINTS.find((x) => x.id === cid);
        if (c && n > 0) add(c.axis, ok, n);
      }
      continue;
    }
    const ch = Object.values(st.channels ?? {});
    const n = ch.reduce((a, x) => a + (x?.n ?? 0), 0);
    if (!n) continue;
    const ok = ch.reduce((a, x) => a + (x?.clean ?? 0), 0);
    const axes = new Set<AxisId>();
    for (const v of parseExpr(id)) axes.add(exprAxisId(v));
    if (id.includes(':reg-')) axes.add('register');
    if (id.includes(':rhy-')) axes.add('rhythm');
    if (id.includes(':col-')) axes.add('colour');
    if (id.includes(':rte-')) axes.add('route');
    if (id.includes(':start-')) axes.add('start');
    if (id.includes(':split-')) axes.add('hand-split');
    if (id.split(':')[0] === LICK_FAMILY) axes.add('licks');
    for (const a of axes) add(a, ok, n);
  }
  const out: Partial<Record<AxisId, number>> = {};
  for (const [a, [ok, n]] of Object.entries(sum) as [AxisId, [number, number]][]) if (n > 0) out[a] = ok / n;
  return out;
}
