// The piece coach's words after a take and the rest prompt. Pure.
//
// Owner 2026-12-04: "the feedback after a take is too long — the staff already marks the wrong notes". After a take:
// ONE short line (the count of wrong notes, never the notes themselves), then straight on to the next count-in; no
// second phrase after a pause. The long debrief (what improved, which bars to work on) comes once, at the end of the
// session. A rest recommendation is a question that stops everything until it is answered (Continue / Stop here).

import { countLine, NOT_CLEAN, NOT_CLEAN_MOVE, PASSED } from '../drills/coachPhrases';

type Lang = 'en' | 'he';

// the words live in the one phrase source (coachPhrases.ts, AUDIT-UNIFY step 4); re-exported for the piece screens
export { countLine, NOT_CLEAN, NOT_CLEAN_MOVE, PASSED };

export interface TakeWords {
  /** Wrong + missed notes the staff marks in pink. */
  wrong: number;
  clean: boolean;
  /** What else went wrong when every note was right (timing, a stop): one line, or null. */
  issue: string | null;
  /** The coach / flow line (a tempo step, a new passage, a stage done), or null. */
  result: string | null;
  /** The next take is the same passage again (so "again" is true). */
  same: boolean;
  /** Owner 2026-12-23: the result is the only word on what comes next (the same passage slower, the bars that broke): it is said beside
   *  the one issue. */
  step?: boolean;
  /** Owner 2026-12-07: every slip recovered at once, kept going ("Two slips, back on the beat both times."; recovery.ts),
   *  said in place of the wrong-note count; null / absent otherwise. */
  recovery?: string | null;
  /** Owner 2026-12-21 ("7 notes wrong" and the coach moved on, no verdict): what the take measured against the target. `total` the
   *  graded notes, `acc` the take's accuracy, `bar` the pass bar (CLEAN_ACC, read from the one verdict profile: never restated
   *  here). With it a take that has wrong notes says the count of the total, the percent, the verdict against the bar and what
   *  happens next (again, or where it comes back). Absent: the plain count (a take with no measure to name). */
  measure?: { total: number; acc: number; bar: number };
  /** The passage that comes back later (the coach moved on from it without a clean take: a park / rotate): "bars 12–14". */
  back?: string | null;
}

/** The percent of a take, floored: 94.6 % is 94 against a 95 % bar, never 95. */
const pctOf = (x: number): number => Math.floor(x * 100 + 1e-9);

/**
 * "7 of 212 notes wrong, 97% — clean enough, moving on." / "11 of 212 notes wrong, 94% — under the 95% bar, again." /
 * "... — under the 95% bar, we'll return to bars 12–14 later." Names what was measured, the verdict and what follows (memory:
 * never-bare-not-yet, practice-feedback-short). The bar is the pass rule's (frozen); only read here.
 */
export function measureLine(t: Pick<TakeWords, 'wrong' | 'clean' | 'issue' | 'same' | 'back'> & { measure: NonNullable<TakeWords['measure']> }, lang: Lang): string {
  const he = lang === 'he';
  const { total, acc, bar } = t.measure;
  const w = Math.min(Math.max(1, Math.round(t.wrong)), Math.max(1, total));
  const head = he ? `${w} מתוך ${total} ${w === 1 ? 'צליל שגוי' : 'צלילים שגויים'}, ${pctOf(acc)}% נכונים` : `${w} of ${total} ${w === 1 ? 'note' : 'notes'} wrong, ${pctOf(acc)}% right`;
  const under = acc < bar - 1e-9;
  const verdict = t.clean
    ? he ? 'נקי מספיק' : 'clean enough'
    : under
      ? he ? `מתחת לרף ה־${pctOf(bar)}%` : `under the ${pctOf(bar)}% bar`
      : (t.issue ?? '').replace(/[.]$/, '') || (he ? 'עוד לא נקי' : 'not clean yet');
  const tail = t.clean
    ? t.same ? '' : he ? 'ממשיכים' : 'moving on'
    : t.same ? (he ? 'שוב' : 'again') : t.back ? (he ? `נחזור אל ${t.back} בהמשך` : `we'll return to ${t.back} later`) : '';
  return `${head} — ${verdict}${tail ? `, ${tail}` : ''}.`;
}


/**
 * The one line after a take, as its parts (each part is its own utterance, so a fixed part such as "2 wrong notes."
 * or "Passed." can play from a recording even when the rest of the line is new). Wrong notes: their count (the staff
 * shows which), with the coach's step if any. All notes right but not clean: the one issue line. Otherwise the coach's
 * result line (a step up, a stage passed) — or "Passed." / "Not clean yet — again.". Never empty (owner 2026-12-05:
 * Toni was silent after a clean take with no coach event — every take now gets its one short line).
 * What comes NEXT (the instruction) is not here: speech/takeSpeech.ts composes it with this line into one sentence.
 */
export function takeFeedbackParts(t: TakeWords, lang: Lang): string[] {
  // the count, and the coach's step with it when there is one ("2 wrong notes. A touch slower: ♩ = 58.") — one line
  if (t.wrong > 0) {
    // (a recovered take says its recovery; a take with a measure says what it measured, the verdict and what follows)
    const count = t.recovery ?? (t.measure && t.measure.total > 0 ? measureLine({ ...t, measure: t.measure }, lang) : null);
    if (count) return t.result ? [count, t.result] : [count];
    return t.result ? [countLine(t.wrong, lang, false), t.result] : [countLine(t.wrong, lang, t.same)];
  }
  if (!t.clean && t.issue) return t.step && t.result ? [t.issue, t.result] : [t.issue];
  if (t.result) return [t.result];
  return [t.clean ? PASSED[lang] : t.same ? NOT_CLEAN[lang] : NOT_CLEAN_MOVE[lang]];
}
/** The one line after a take, as shown (its parts in one line). */
export const takeFeedback = (t: TakeWords, lang: Lang): string => takeFeedbackParts(t, lang).join(' ');

/** The rest prompt: closed → open (the coach said rest) → closed (Continue) or ended (Stop here). */
export type RestState = 'closed' | 'open' | 'ended';
export type RestAction = 'rest' | 'continue' | 'stop';
export function restStep(s: RestState, a: RestAction): RestState {
  if (s === 'ended') return 'ended';
  if (a === 'rest') return 'open';
  if (a === 'continue') return s === 'open' ? 'closed' : s;
  return 'ended';
}
/** Nothing plays or moves on while the prompt is open or the session has ended. */
export const restHolds = (s: RestState) => s !== 'closed';

// The end-of-session summary lives in engine/piece/summary.ts (docs/SPEC-SESSION-SUMMARY.he.md).
