// What Toni says between two takes of the piece coach, decided in one place (owner 2026-12-17: "he says the next step
// twice, in two wordings, with a pause"). ONE sentence per transition: what the take earned (the count of wrong notes,
// "Passed", the one issue, or the coach's result) and the instruction for the next take — "2 wrong notes — right hand
// alone, bars 21–24, no tempo." / "Passed — now bars 25–28, ♩ = 60." The same words are shown on screen. Pure.

import { composeTake } from '../../speech/takeSpeech';
import { takeFeedbackParts } from './feedback';
import { ltrRuns } from '../drills/isoLatin';

export interface TransitionIn {
  lang: 'en' | 'he';
  /** After a take (false: a plan change — the chosen bars, a skipped offer — no take to speak of). */
  take: boolean;
  /** The coach asks for a break: the line closes with the question and nothing is announced yet. */
  rest: boolean;
  wrong: number;
  clean: boolean;
  issue: string | null;
  recovery: string | null;
  /** The coach's / flow's own line for what just happened (a tempo step, a stage done), or null. */
  coachLine: string | null;
  /** The next take is the same passage and kind again (so "again" is true). */
  same: boolean;
  /** The next take is the same kind of task (a tempo step or a new passage), not a new kind or stage. */
  flowOn: boolean;
  /** The next task's brief (one sentence), or null when the task did not change. */
  brief: string | null;
  /** The next task is on other bars than this one. */
  ahead: boolean;
  /** The short "Now bars 5–8, ♩ = 60." of the same kind on a new passage, or null. */
  short: string | null;
  /** The coach line names bars the brief names too. */
  twice: boolean;
  /** The flow line only announces the next step (the hand, the stage): the brief says it instead. */
  stepLine: boolean;
  /** Toni's voice will say this line (English with the voice ready). False (Hebrew is never spoken, the talk switch off, the
   *  voice still loading): the line is only read, so the toast carries all of what the take earned, the coach's step too —
   *  never a first phrase alone (owner 2026-12-21: "Toni said nothing at the start and was inconsistent through the session").
   *  Default true. */
  voiced?: boolean;
  /** Owner 2026-12-21: what the take measured (total notes, accuracy, the pass bar) and the passage that comes back later. */
  measure?: { total: number; acc: number; bar: number };
  back?: string | null;
}
export interface TransitionOut {
  /** What the take earned, in the line. */
  parts: string[];
  /** The instruction for the next take (the short "Now…" or the brief), or null. */
  instr: string | null;
  /** The line: shown on screen and said, once. */
  line: string | null;
  /** The same line closed with the break question (the rest prompt). */
  restLine: string | null;
  /** The floating toast over the score (owner 2026-12-20): ONE short phrase — what the take earned (the count of wrong notes,
   *  "Passed.", the one issue); never the instruction for the next take (the task line and Toni say that). The coach's step
   *  ("A little slower: ♩ = 58.") rides in the toast when Toni does not say it (`voiced` false); a plan change with no take
   *  shows its line. */
  toast: string | null;
}

const he = (l: string, lang: 'en' | 'he') => (lang === 'he' ? ltrRuns(l) : l);

export function takeTransition(i: TransitionIn): TransitionOut {
  const next = i.take && !i.rest ? i.short : null;
  // (a plan change with no take — the chosen bars, a skipped offer — says its task's brief)
  const instr = i.rest ? null : i.take ? (next ?? ((!i.flowOn || i.ahead) && i.brief ? i.brief : null)) : i.brief;
  // the coach's own line is dropped when the instruction already says what it announces
  const result = i.rest || next || i.twice || (instr && i.stepLine) ? null : i.coachLine;
  const parts = i.take ? takeFeedbackParts({ wrong: i.wrong, clean: i.clean, issue: i.issue, recovery: i.recovery, result, same: i.same, ...(i.measure ? { measure: i.measure } : {}), ...(i.back ? { back: i.back } : {}) }, i.lang) : i.coachLine ? [i.coachLine] : [];
  const line = he(composeTake({ feedback: parts, next: instr ? [instr] : [] }, { sentence: true }).line, i.lang) || null;
  const question = i.lang === 'he' ? 'הפסקה קצרה?' : 'Take a break?';
  const restLine = i.rest ? he(composeTake({ feedback: parts, question }).line, i.lang) : null;
  const toast = i.take && parts.length ? he(composeTake({ feedback: i.voiced === false ? parts : [parts[0]] }, { sentence: true }).line, i.lang) || null : line;
  return { parts, instr, line, restLine, toast };
}
