// The piece coach's words after a take, the rest prompt and the end-of-session debrief. Pure.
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
    const head = t.wrong > 0 ? countLine(t.wrong, lang, false) : !t.clean && t.issue ? t.issue : t.clean ? PASSED[lang] : null;
    return head ? [head, t.next] : [t.next];
  }
  // the count, and the coach's step with it when there is one ("2 wrong notes. A touch slower: ♩ = 58.") — one line
  if (t.wrong > 0) return t.result ? [countLine(t.wrong, lang, false), t.result] : [countLine(t.wrong, lang, t.same)];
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

/** One take as the session debrief keeps it. */
export interface SessionTake {
  from: number;
  to: number;
  /** The take's tempo (quarter bpm); untimed passes count with their slow tempo. */
  tempo: number;
  clean: boolean;
  wrong: number;
  /** Piece bar index → wrong / missed notes in it. */
  wrongBars: Record<number, number>;
}

export interface Debrief {
  takes: number;
  clean: number;
  /** Tempo of the first and the last timed take (null without timed takes). */
  tempo: { from: number; to: number } | null;
  /** Passages that turned clean this session (were not clean on their first take). */
  improved: { from: number; to: number }[];
  /** Up to three bars with the most wrong notes (piece bar indexes), worst first. */
  focus: number[];
}

export function sessionDebrief(takes: readonly SessionTake[]): Debrief {
  const timed = takes.filter((t) => t.tempo > 0);
  const byPassage = new Map<string, SessionTake[]>();
  for (const t of takes) byPassage.set(`${t.from}-${t.to}`, [...(byPassage.get(`${t.from}-${t.to}`) ?? []), t]);
  const improved = [...byPassage.values()].filter((ts) => !ts[0].clean && ts.some((t) => t.clean)).map((ts) => ({ from: ts[0].from, to: ts[0].to }));
  const bad = new Map<number, number>();
  for (const t of takes) for (const [b, n] of Object.entries(t.wrongBars)) bad.set(Number(b), (bad.get(Number(b)) ?? 0) + n);
  const focus = [...bad.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([b]) => b);
  return {
    takes: takes.length,
    clean: takes.filter((t) => t.clean).length,
    tempo: timed.length ? { from: timed[0].tempo, to: timed[timed.length - 1].tempo } : null,
    improved,
    focus,
  };
}

/** The debrief as lines (the end card, and Toni's summary = the first two). `bars` names a piece bar range. */
export function debriefLines(d: Debrief, lang: Lang, bars: (from: number, to: number) => string): string[] {
  const he = lang === 'he';
  const out: string[] = [];
  out.push(he ? `${d.takes} ניגונים, ${d.clean} נקיים.` : `${d.takes} takes, ${d.clean} clean.`);
  if (d.tempo && d.tempo.to !== d.tempo.from) out.push(he ? `הטמפו: ${d.tempo.from} ← ${d.tempo.to}.` : `Tempo: ${d.tempo.from} → ${d.tempo.to}.`);
  if (d.improved.length) out.push(he ? `נעשה נקי היום: ${d.improved.map((x) => bars(x.from, x.to)).join(', ')}.` : `Clean today: ${d.improved.map((x) => bars(x.from, x.to)).join(', ')}.`);
  if (d.focus.length) out.push(he ? `לעבוד עליהן בפעם הבאה: ${d.focus.map((b) => bars(b, b)).join(', ')}.` : `Work on next time: ${d.focus.map((b) => bars(b, b)).join(', ')}.`);
  else if (d.takes) out.push(he ? 'בלי צלילים שגויים היום.' : 'No wrong notes today.');
  return out;
}

/**
 * The end-of-session summary (End session, Back after a take, Stop here on the rest question). One boundary: the richer
 * summary being designed (a separate spec) replaces this function and the screen that shows its lines.
 */
export function sessionSummaryLines(takes: readonly SessionTake[], lang: Lang, bars: (from: number, to: number) => string): string[] {
  return debriefLines(sessionDebrief(takes), lang, bars);
}
