// What Toni says between two takes of the piece coach, decided in one place (owner 2026-12-17: "he says the next step
// twice, in two wordings, with a pause"). ONE sentence per transition: what the take earned (the count of wrong notes,
// "Passed", the one issue, or the coach's result) and the instruction for the next take — "2 wrong notes — right hand
// alone, bars 21–24, no tempo." / "Passed — now bars 25–28, ♩ = 60." The same words are shown on screen. Pure.

import { composeTake } from '../../speech/takeSpeech';
import { takeFeedbackParts } from './feedback';
import { ltrRuns } from '../drills/isoLatin';
import type { FlowTask } from './stages';

/** Why the next take is slower than the one just played (owner 2026-12-23: "he said he is lowering the tempo and gave no
 *  reason"): the take missed, a longer stretch, the hard bars of it alone, or another part with a tempo of its own. */
export type DownWhy = 'miss' | 'run' | 'spot' | 'part';
/** The reason in one short sentence. A miss is named by the take's own line (its count or its one issue). */
export const DOWN_LINES: Record<Exclude<DownWhy, 'miss'>, { en: string; he: string }> = {
  run: { en: 'A longer stretch, so slower.', he: 'קטע ארוך יותר, לכן לאט יותר.' },
  spot: { en: 'The hard bars alone, slower.', he: 'רק התיבות הקשות, לאט יותר.' },
  part: { en: 'Another part, its own tempo.', he: 'קטע אחר, בטמפו שלו.' },
};
/**
 * Why the take of `next` is slower than the timed take of `prev` just played; null when it is not slower, when a side is
 * untimed, or when the next take is declared by its own line (a warm-up, a challenge). The same bars after a clean take
 * are never slower (bps.ts cleanAt), but for the way back from above the target, which its line names. Pure.
 */
export function downWhy(prev: Pick<FlowTask, 'task' | 'pre' | 'memory'>, next: Pick<FlowTask, 'task' | 'pre' | 'memory'>, clean: boolean): DownWhy | null {
  const a = prev.task;
  const b = next.task;
  if (!a || !b || prev.pre || next.pre || prev.memory || next.memory || b.tempo >= a.tempo || b.bps?.warmTo || b.bps?.chal) return null;
  if (a.from === b.from && a.to === b.to) return clean ? null : 'miss';
  if (b.bps?.zoom || (b.from <= a.from && b.to >= a.to)) return 'run';
  return !clean && b.from >= a.from && b.to <= a.to ? 'spot' : 'part';
}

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
  /** Nothing of the piece comes after this take (the workout's block is over): only how it went, no step and no next take. */
  last?: boolean;
  /** The next take is slower, and why (downWhy); `downNamed`: the coach's own line already says why. */
  down?: DownWhy | null;
  downNamed?: boolean;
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
   *  shows its line. Owner 2026-12-23: a slower next take always shows its reason here too, voice or not. */
  toast: string | null;
}

const he = (l: string, lang: 'en' | 'he') => (lang === 'he' ? ltrRuns(l) : l);

/** A coach line that tells what the take earned (the piece learned, a new level), not what is asked next. */
const EARNED = /\blearned\.$|\byour level (?:here )?now\b|נלמדה|הרמה שלך/i;

export const earnedLine = (l: string | null): string | null => (l && EARNED.test(l) && !/ייחשב|נחשב|counts for/i.test(l) ? l.replace(/ (?:Next|הבא): .*$/, '') : null);

export function takeTransition(i0: TransitionIn): TransitionOut {
  const i: TransitionIn = i0.last ? { ...i0, rest: false, short: null, brief: null, ahead: false, same: false, flowOn: true, stepLine: false, twice: false, back: null, down: null, coachLine: earnedLine(i0.coachLine) } : i0;
  const next = i.take && !i.rest ? i.short : null;
  // (a plan change with no take — the chosen bars, a skipped offer — says its task's brief)
  const instr = i.rest ? null : i.take ? (next ?? ((!i.flowOn || i.ahead) && i.brief ? i.brief : null)) : i.brief;
  // the coach's own line is dropped when the instruction already says what it announces
  const result = i.rest || next || i.twice || (instr && i.stepLine) ? null : i.coachLine;
  const parts = i.take ? takeFeedbackParts({ wrong: i.wrong, clean: i.clean, issue: i.issue, recovery: i.recovery, result, same: i.same, ...(i.down === 'miss' || (!instr && !i.same) ? { step: true } : {}), ...(i.measure ? { measure: i.measure } : {}), ...(i.back ? { back: i.back } : {}) }, i.lang) : i.coachLine ? [i.coachLine] : [];
  // a slower next take names its reason: beside the instruction, or beside the coach's own line when that is the instruction
  const reason = i.take && !i.rest && i.down && i.down !== 'miss' && !(i.downNamed && result && parts.includes(result)) ? DOWN_LINES[i.down][i.lang] : null;
  const line = he(composeTake({ feedback: instr ? parts : [...parts, reason], next: instr ? [instr, reason] : [] }, { sentence: true }).line, i.lang) || null;
  const question = i.lang === 'he' ? 'הפסקה קצרה?' : 'Take a break?';
  const restLine = i.rest ? he(composeTake({ feedback: parts, question }).line, i.lang) : null;
  const toast = i.take && parts.length ? he(composeTake({ feedback: [...(i.voiced === false || i.down === 'miss' ? parts : [parts[0]]), reason] }, { sentence: true }).line, i.lang) || null : line;
  return { parts, instr, line, restLine, toast };
}
