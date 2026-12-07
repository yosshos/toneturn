// The piece coach's words after a take and the rest prompt. Pure.
//
// Owner 2026-12-04: "the feedback after a take is too long — the staff already marks the wrong notes". After a take:
// ONE short line (the count of wrong notes, never the notes themselves), then straight on to the next count-in; no
// second phrase after a pause. The long debrief (what improved, which bars to work on) comes once, at the end of the
// session. A rest recommendation is a question that stops everything until it is answered (Continue / Stop here).

type Lang = 'en' | 'he';

/** "3 wrong notes — again." / "3 צלילים שגויים — שוב." (one: "1 wrong note"). */
export function countLine(wrong: number, lang: Lang, again = true): string {
  const he = lang === 'he';
  const n = Math.max(1, Math.round(wrong));
  const what = he ? (n === 1 ? 'צליל שגוי אחד' : `${n} צלילים שגויים`) : n === 1 ? '1 wrong note' : `${n} wrong notes`;
  return again ? (he ? `${what} — שוב.` : `${what} — again.`) : `${what}.`;
}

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
  /** Owner 2026-12-07: every slip recovered at once, kept going ("Two slips, back on the beat both times."; recovery.ts),
   *  said in place of the wrong-note count; null / absent otherwise. */
  recovery?: string | null;
  /** The same kind of take moves to a new passage: "Next: bars 5–8, ♩ = 60." — replaces the result (review 2 S3). */
  next?: string | null;
}

/** A take with nothing else to say (owner 2026-12-05: "X wrong notes, again" or "passed" — never silence). */
export const PASSED = { en: 'Passed.', he: 'עבר.' } as const;
export const NOT_CLEAN = { en: 'Not clean yet — again.', he: 'עוד לא נקי — שוב.' } as const;

/**
 * The one line after a take, as its parts (each part is its own utterance, so a fixed part such as "2 wrong notes."
 * or "Passed." can play from a recording even when the rest of the line is new). Wrong notes: their count (the staff
 * shows which), with the coach's step if any. All notes right but not clean: the one issue line. Otherwise the coach's
 * result line (a step up, a stage passed) — or "Passed." / "Not clean yet — again.". Never empty (owner 2026-12-05:
 * Toni was silent after a clean take with no coach event — every take now gets its one short line).
 */
export function takeFeedbackParts(t: TakeWords, lang: Lang): string[] {
  // a new passage of the same kind: the count (or the one issue) and where it goes next — never the coach's line too
  if (t.next) {
    const head = t.wrong > 0 ? (t.recovery ?? countLine(t.wrong, lang, false)) : !t.clean && t.issue ? t.issue : t.clean ? PASSED[lang] : null;
    return head ? [head, t.next] : [t.next];
  }
  // the count, and the coach's step with it when there is one ("2 wrong notes. A touch slower: ♩ = 58.") — one line
  if (t.wrong > 0) return t.result ? [t.recovery ?? countLine(t.wrong, lang, false), t.result] : [t.recovery ?? countLine(t.wrong, lang, t.same)];
  if (!t.clean && t.issue) return [t.issue];
  if (t.result) return [t.result];
  return [t.clean ? PASSED[lang] : NOT_CLEAN[lang]];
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
