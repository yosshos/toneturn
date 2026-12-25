// Diagnostic feedback (docs/SPEC-DIAGNOSTIC-FEEDBACK.md §2, §3.1, §4): the case ids, the two classes and the §4 case
// table as data. Pure; no imports from the UI.

export type CaseId =
  | 'motion' | 'hands-missing' | 'hands-extra' | 'hands-other' | 'octaves-fewer' | 'octaves-more' | 'apart'
  | 'key' | 'relative' | 'mode' | 'scale-type' | 'kind' | 'direction' | 'broken-block' | 'articulation' | 'rhythm-variant'
  | 'subdivision-slower' | 'subdivision-faster' | 'swing' | 'beat-offset' | 'previous-item' | 'inversion' | 'voicing'
  | 'cadence-key' | 'progression' | 'comp-pattern' | 'lick-key' | 'line-scale' | 'read-octave' | 'read-clef'
  | 'read-accidental' | 'section' | 'string' | 'position' | 'shape' | 'bass-role' | 'sung-octave' | 'sung-interval'
  | 'sung-start' | 'ear-concept' | 'drum-voice' | 'groove'
  // SPEC-VOICING-ENGINE §8.1: the voicing engine's verdict lines
  | 'vx-avoid' | 'vx-outside' | 'vx-contradiction' | 'vx-missing' | 'vx-thin' | 'vx-type' | 'vx-colour' | 'vx-extra-hit';

/** §2: void (V) for a genuine misunderstanding only; everything else is graded + line ("נבדק + הסבר"). */
export type DiagClass = 'void' | 'graded';

/** The §4 class column: V void, V* void under the stated condition (otherwise G), G graded + line. */
export type TableClass = 'V' | 'V*' | 'G';
/** Detectability: ✓ yes, ~ partial or shadow only, ✗ no, n/a not an input of this kind. */
export type Detect = 'yes' | 'partial' | 'no' | 'na';

export interface CaseRow {
  case: CaseId;
  /** The §4 row's course / activity. */
  area: 'piano' | 'rhythm' | 'harmony' | 'lines' | 'reading' | 'pieces' | 'guitar' | 'bass' | 'voice' | 'ear' | 'drums' | 'games';
  cls: TableClass;
  midi: Detect;
  mic: Detect;
  /** On the piano mic, hands-together takes of this case stay shadow only (§3.2: HT contrary and apart). */
  micHtShadow?: boolean;
  pri: 1 | 2 | 3;
  /** The build phase that makes the case live (1a builds the phase-1 note matcher and the phase-2 rhythm matcher, shadow). */
  phase: number;
  /** The V* condition, as the §4 table states it. */
  cond?: string;
}

/** §4, as data. One row per case id (the first row of a case where the table repeats it for another course). */
export const CASES: readonly CaseRow[] = [
  { case: 'motion', area: 'piano', cls: 'V', midi: 'yes', mic: 'partial', micHtShadow: true, pri: 1, phase: 1 },
  { case: 'hands-extra', area: 'piano', cls: 'V', midi: 'yes', mic: 'no', pri: 1, phase: 1 },
  { case: 'hands-other', area: 'piano', cls: 'V', midi: 'yes', mic: 'yes', pri: 1, phase: 1 },
  { case: 'hands-missing', area: 'piano', cls: 'V*', midi: 'yes', mic: 'no', pri: 1, phase: 1, cond: 'the missing part absent throughout, or the played variant is the previous item; a dropout is G' },
  { case: 'octaves-more', area: 'piano', cls: 'V', midi: 'yes', mic: 'yes', pri: 1, phase: 1 },
  { case: 'octaves-fewer', area: 'piano', cls: 'V*', midi: 'yes', mic: 'yes', pri: 1, phase: 1, cond: 'the complete fewer-octave item, or the previous item; a stop is G' },
  { case: 'apart', area: 'piano', cls: 'V', midi: 'yes', mic: 'partial', micHtShadow: true, pri: 1, phase: 1 },
  { case: 'key', area: 'piano', cls: 'V*', midi: 'yes', mic: 'yes', pri: 1, phase: 1, cond: "only the previous item's key or the previous rotation key; any other transposition is G" },
  { case: 'relative', area: 'piano', cls: 'V*', midi: 'yes', mic: 'yes', pri: 2, phase: 1, cond: 'as key (only when it is the previous item), else G' },
  { case: 'kind', area: 'piano', cls: 'V', midi: 'yes', mic: 'yes', pri: 1, phase: 1 },
  { case: 'previous-item', area: 'piano', cls: 'V', midi: 'yes', mic: 'partial', pri: 1, phase: 1 },
  { case: 'mode', area: 'piano', cls: 'G', midi: 'yes', mic: 'yes', pri: 1, phase: 1 },
  { case: 'scale-type', area: 'piano', cls: 'G', midi: 'yes', mic: 'yes', pri: 1, phase: 1 },
  { case: 'direction', area: 'piano', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 1 },
  // block played for broken (V) and broken played for block (G) share one id; the class is resolved by direction
  { case: 'broken-block', area: 'piano', cls: 'V*', midi: 'yes', mic: 'no', pri: 2, phase: 1, cond: 'block played for broken is V; broken played for block is G' },
  { case: 'articulation', area: 'piano', cls: 'G', midi: 'yes', mic: 'partial', pri: 3, phase: 4 },
  { case: 'rhythm-variant', area: 'piano', cls: 'G', midi: 'yes', mic: 'partial', pri: 2, phase: 2 },
  { case: 'subdivision-faster', area: 'rhythm', cls: 'V', midi: 'yes', mic: 'yes', pri: 1, phase: 2 },
  { case: 'subdivision-slower', area: 'rhythm', cls: 'G', midi: 'yes', mic: 'yes', pri: 1, phase: 2 },
  { case: 'swing', area: 'rhythm', cls: 'G', midi: 'yes', mic: 'yes', pri: 1, phase: 2 },
  { case: 'beat-offset', area: 'rhythm', cls: 'G', midi: 'yes', mic: 'yes', pri: 1, phase: 2 },
  { case: 'inversion', area: 'harmony', cls: 'G', midi: 'yes', mic: 'no', pri: 2, phase: 4 },
  { case: 'voicing', area: 'harmony', cls: 'G', midi: 'yes', mic: 'no', pri: 2, phase: 4 },
  { case: 'cadence-key', area: 'harmony', cls: 'V*', midi: 'yes', mic: 'no', pri: 2, phase: 4, cond: 'as key' },
  { case: 'progression', area: 'harmony', cls: 'V', midi: 'yes', mic: 'no', pri: 2, phase: 4 },
  { case: 'comp-pattern', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 3, phase: 4 },
  { case: 'lick-key', area: 'lines', cls: 'V*', midi: 'yes', mic: 'yes', pri: 2, phase: 4, cond: 'the source key (heard or shown) in a transpose-by-ear drill, or the previous rotation key; otherwise G' },
  { case: 'line-scale', area: 'lines', cls: 'G', midi: 'yes', mic: 'yes', pri: 3, phase: 4 },
  { case: 'read-octave', area: 'reading', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 4 },
  { case: 'read-clef', area: 'reading', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 4 },
  { case: 'read-accidental', area: 'reading', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 4 },
  { case: 'section', area: 'pieces', cls: 'V', midi: 'yes', mic: 'partial', pri: 2, phase: 4 },
  { case: 'string', area: 'guitar', cls: 'V*', midi: 'yes', mic: 'no', pri: 2, phase: 5, cond: 'an equally hard alternative; open strings or a lower position is G' },
  { case: 'position', area: 'guitar', cls: 'V*', midi: 'partial', mic: 'partial', pri: 2, phase: 5, cond: 'an equally hard alternative; open strings or a lower position is G' },
  { case: 'shape', area: 'guitar', cls: 'V*', midi: 'yes', mic: 'no', pri: 2, phase: 5, cond: 'an equally hard alternative; open strings or a lower position is G' },
  { case: 'bass-role', area: 'bass', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
  { case: 'sung-octave', area: 'voice', cls: 'G', midi: 'na', mic: 'yes', pri: 1, phase: 3 },
  { case: 'sung-interval', area: 'voice', cls: 'G', midi: 'na', mic: 'yes', pri: 1, phase: 3 },
  { case: 'sung-start', area: 'voice', cls: 'G', midi: 'na', mic: 'yes', pri: 2, phase: 3 },
  { case: 'ear-concept', area: 'ear', cls: 'G', midi: 'na', mic: 'na', pri: 1, phase: 3 },
  { case: 'drum-voice', area: 'drums', cls: 'V*', midi: 'yes', mic: 'partial', pri: 2, phase: 5, cond: 'ride ↔ hat; a hand hi-hat (42) for the pedal (44) is G' },
  { case: 'groove', area: 'drums', cls: 'V*', midi: 'yes', mic: 'partial', pri: 3, phase: 5, cond: 'within the same feel; straight ↔ swung is G (V14)' },
  // SPEC-VOICING-ENGINE §8.1 (graded lines of the voicing engine; never a variant of the item)
  { case: 'vx-avoid', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
  { case: 'vx-outside', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
  { case: 'vx-contradiction', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
  { case: 'vx-missing', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
  { case: 'vx-thin', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
  { case: 'vx-type', area: 'harmony', cls: 'G', midi: 'yes', mic: 'no', pri: 2, phase: 5 },
  { case: 'vx-colour', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
  { case: 'vx-extra-hit', area: 'harmony', cls: 'G', midi: 'yes', mic: 'yes', pri: 2, phase: 5 },
];

const BY_ID = new Map(CASES.map((r) => [r.case, r]));
export const caseRow = (c: CaseId): CaseRow => BY_ID.get(c)!;

/** The cases whose matchers Phase 1a runs (in shadow): the phase-1 note cases and the phase-2 rhythm cases. */
export const PHASE_1A = new Set<CaseId>(CASES.filter((r) => r.phase <= 2 && r.case !== 'rhythm-variant' && r.case !== 'articulation').map((r) => r.case));

/** §4 detectability on an input (G7). `ht` = a hands-together intended item. */
export function detectable(c: CaseId, src: 'midi' | 'mic', ht: boolean): { ok: boolean; shadowOnly: boolean } {
  const r = caseRow(c);
  const d = src === 'midi' ? r.midi : r.mic;
  if (d === 'no' || d === 'na') return { ok: false, shadowOnly: false };
  // §3.2 piano mic: single-hand cases are enabled; hands together, contrary and apart (micHtShadow) run in shadow only,
  // and everything else is ✗ — parallel octaves sound as one pitch-class stream, so no other HT case can be told
  if (src === 'mic' && ht) return r.micHtShadow ? { ok: true, shadowOnly: true } : { ok: false, shadowOnly: false };
  return { ok: true, shadowOnly: src === 'mic' && d === 'partial' };
}

/**
 * §9 the Line stage (Phase 1b): the matcher-path cases whose calibration met the Line-stage entry — scripted 18 / 20,
 * ≥ 150 labelled candidate takes with 0 false fires, precision ≥ 90 % over ≥ 20 labelled fires. Only these show the
 * line in place of "Not yet" (every take still graded normally). EMPTY until the calibration counts say so: no case has
 * passed yet, so the matcher path stays shadow. (Eighths swung on a straight item are said by the grader itself, analyze.ts `swung`: there the
 * take graded as swung proves it.) The exact-match fast path (§5.5) is outside the stages.
 */
export const LINE_LIVE: ReadonlySet<CaseId> = new Set<CaseId>([]);

/** Is a diagnosis's line shown? A fast-path one always; a matcher-path one only for a case at the Line stage (and never
 *  a piano-mic shadow-only case). */
export function lineShown(d: { case: CaseId; fast?: true; micShadow?: true } | null | undefined, live: ReadonlySet<CaseId> = LINE_LIVE): boolean {
  if (!d) return false;
  if (d.fast) return true;
  return !d.micShadow && live.has(d.case);
}
