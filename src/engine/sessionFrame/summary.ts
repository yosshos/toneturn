// SPEC-SESSION-FRAME, engine unification wave 1 (OPEN-WORK-2026-12-15 B0.9, memory unified-debrief): the modules that
// have no tempo target and no unit ladder (the daily workout, a path lesson, a game) end on the same EXIT frame. Their
// frame has the `none` layout: the same header, lead slot (kicker, headline, small line), a facts card where the chart
// sits, the Next line and the pinned action bar. Every module's own content (its numbers, what was practised, what is
// next) is data here. Words never show a discouraging zero: a positive count of 0 is dropped, not shown. Pure.

import type { Bi, Frame, FrameFact, FrameTake, FrameTakes } from './model';

export interface SummaryInput {
  module: 'workout' | 'lesson' | 'game' | 'voice' | 'key';
  title: Bi;
  /** The headline: at most three segments. */
  head: Bi[];
  /** The small line under it (minutes, a level line); null = none. */
  small?: Bi | null;
  /** The session's takes: the small line is then the shared effort line ("12 takes · 9 clean", never a zero), unless
   *  `small` is given. */
  effort?: { minutes: number; takes: number; clean: number };
  kicker?: Bi;
  facts?: FrameFact[];
  next?: Bi | null;
  /** The session graph's takes (a lesson: its questions). */
  takes?: Frame['takes'];
  done?: boolean;
}

/** A fact is kept unless it is a positive count of nothing ("0 right", "0 XP"): `keepZero` keeps a 0 that is good news
 *  ("0 wrong"). */
export function fact(id: string, label: Bi, value: number | string, o: { keepZero?: boolean; note?: Bi } = {}): FrameFact | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && (!Number.isFinite(value) || (value === 0 && !o.keepZero))) return null;
  return { id, label, value: String(value), ...(o.note ? { note: o.note } : {}) };
}
export const facts = (xs: readonly (FrameFact | null | undefined | false)[]): FrameFact[] => xs.filter((x): x is FrameFact => !!x);

/** The EXIT frame of a module without a tempo target. */
export function summaryFrame(o: SummaryInput): Frame {
  const head = o.head.filter((x) => x.en || x.he).slice(0, o.module === 'workout' ? 6 : 3);
  return {
    module: o.module,
    mode: 'exit',
    title: o.title,
    scope: o.title,
    target: null,
    layout: { kind: 'none' },
    facts: o.facts ?? [],
    ...(o.kicker ? { kicker: o.kicker } : {}),
    units: [],
    sessions: [],
    totals: { sessions: 0, minutes: 0 },
    session: 0,
    left: null,
    plan: null,
    goals: [],
    today: {
      newUnits: 0,
      tempo: null,
      reached: 0,
      chal: null,
      effort: { minutes: 0, takes: 0, clean: 0, ...(o.effort ?? {}), closest: null },
      fallback: null,
      slower: null,
      head,
      ...(o.effort && o.small === undefined ? {} : { small: o.small ?? null }),
    },
    next: o.next ?? null,
    done: o.done ?? false,
    takes: o.takes ?? null,
  };
}

// ---------------------------------------------------------------- a verdict: passed / almost / not yet

export type VerdictKind = 'passed' | 'almost' | 'open';

const V = {
  level: {
    passed: { en: 'Passed', he: 'עברתם' },
    almost: { en: 'Almost passed', he: 'כמעט עברתם' },
    open: { en: 'Not passed yet', he: 'עוד לא עברתם' },
  },
  puzzle: {
    passed: { en: 'Solved', he: 'נפתר' },
    almost: { en: 'Almost solved', he: 'כמעט נפתר' },
    open: { en: 'Not solved', he: 'לא נפתר' },
  },
} as const satisfies Record<string, Record<VerdictKind, Bi>>;

/** The lead's kicker over a verdict: it says the verdict itself, so "What changed today" never sits above a not-yet. One
 *  rule for every module that ends on a pass mark (a voice set, a puzzle). `noun`: what is passed ("Passed" / "Solved"). */
export const verdictKicker = (v: VerdictKind, noun: keyof typeof V = 'level'): Bi => V[noun][v];

const SV = {
  score: { en: 'Score', he: 'ציון' },
  need: { en: 'needed', he: 'נדרש' },
  oneMore: { en: 'one more different item clean', he: 'עוד תרגיל שונה אחד נקי' },
  warmup: { en: 'Warm-up done', he: 'החימום הושלם' },
  bestCounts: { en: 'The best take of each item counts', he: 'הטייק הטוב ביותר בכל תרגיל נספר' },
} as const;

export interface SetVerdictInput {
  /** The set's mean score 0..1 and the pass mark 0..1. */
  score: number;
  need: number;
  passed: boolean;
  /** The score is reached but one more different item must be clean (a sparse level). */
  oneMore?: boolean;
}

/** A voice set's verdict as the lead's parts (never a bare "not yet": the measured score and the pass mark are the
 *  headline; a score of 0 is not shown). */
export function setVerdict(v: SetVerdictInput): { kind: VerdictKind; kicker: Bi; head: Bi[] } {
  const kind: VerdictKind = v.passed ? 'passed' : v.oneMore ? 'almost' : 'open';
  const pct = Math.round(v.score * 100);
  const need = Math.round(v.need * 100);
  const head: Bi[] = [];
  if (pct > 0) head.push({ en: `${SV.score.en} ${pct}%`, he: `${SV.score.he} ${pct}%` });
  head.push(kind === 'almost' ? SV.oneMore : { en: `${need}% ${SV.need.en}`, he: `${SV.need.he} ${need}%` });
  return { kind, kicker: verdictKicker(kind), head };
}

export interface VoiceSetInput extends SetVerdictInput {
  title: Bi;
  /** A warm-up has no pass mark: "Warm-up done". */
  warmup?: boolean;
  /** The rest note under the headline (SPEC-VOICE-2 rest advice); null = none. */
  rest?: Bi | null;
}

/** A voice set's EXIT (Vocal and VoiceTimed share it): the verdict's kicker and its measured score against the pass mark
 *  as the headline, the rest note as the small line. */
export function voiceSetFrame(v: VoiceSetInput): Frame {
  if (v.warmup) return summaryFrame({ module: 'voice', title: v.title, head: [SV.warmup], small: v.rest ?? null, facts: facts([fact('score', SV.score, `${Math.round(v.score * 100)}%`)]) });
  const r = setVerdict(v);
  // a not-yet says how the set is scored (the best take of each item), unless a rest note has the line
  return summaryFrame({ module: 'voice', title: v.title, kicker: r.kicker, head: r.head, small: v.rest ?? (r.kind === 'open' ? SV.bestCounts : null) });
}

// ---------------------------------------------------------------- games

const G = {
  result: { en: 'Result', he: 'התוצאה' },
  score: { en: 'Score', he: 'ניקוד' },
  best: { en: 'Best', he: 'שיא' },
  newBest: { en: 'New personal best', he: 'שיא אישי חדש' },
  right: { en: 'Right', he: 'נכונות' },
  wrong: { en: 'Wrong', he: 'שגויות' },
} as const;

export interface GameInput {
  title: Bi;
  /** The game's own end words ("Time's up", "Ten rounds done"). */
  heading: Bi;
  score: number;
  /** The best before this run (0 / undefined = none). */
  best?: number;
  newBest?: boolean;
  right?: number;
  wrong?: number;
  /** The game's own cells after right / wrong (best combo, level reached, accuracy …). */
  stats?: { id: string; label: Bi; value: string | number }[];
  /** A line under the headline ("practice run, does not clear a level"). */
  small?: Bi | null;
  next?: Bi | null;
}

/** A game's EXIT: the heading and the score (or the new best) as the headline, its numbers as facts. */
export function gameFrame(g: GameInput): Frame {
  const scoreSeg: Bi = { en: `${G.score.en} ${g.score}`, he: `${G.score.he} ${g.score}` };
  const head: Bi[] = [g.heading];
  if (g.score > 0) head.push(scoreSeg);
  if (g.newBest) head.push(G.newBest);
  return summaryFrame({
    module: 'game',
    title: g.title,
    kicker: G.result,
    head,
    small: g.small ?? null,
    facts: facts([
      fact('score', G.score, g.score),
      !g.newBest && fact('best', G.best, g.best ?? 0),
      g.right !== undefined && fact('right', G.right, g.right),
      g.wrong !== undefined && fact('wrong', G.wrong, g.wrong, { keepZero: (g.right ?? 0) > 0 }),
      ...(g.stats ?? []).map((s) => fact(s.id, s.label, s.value)),
    ]),
    next: g.next ?? null,
  });
}

// ---------------------------------------------------------------- the daily workout

const W = {
  title: { en: 'Daily workout', he: 'האימון היומי' },
  done: { en: 'Practice done', he: 'האימון הושלם' },
  week: { en: 'This week, min', he: 'השבוע, דק׳' },
  momentum: { en: 'Momentum', he: 'מומנטום' },
  days: { en: 'Days', he: 'ימים' },
} as const;

export interface WorkoutInput {
  minutes: number;
  /** What was done (sessionReward parts): the headline after "Practice done", every part. */
  parts: readonly Bi[];
  ring: { nowMin: number; goalMin: number; upMin: number | null; days: number };
  momentum?: number | null;
  /** Tomorrow's line ("Tomorrow: 30 min · starts with …"). */
  next?: Bi | null;
}

/** SPEC-PRACTICE-SESSION §5 in the one frame: "Practice done" and what was done, the minutes, the week against the goal,
 *  Momentum and the practice days as facts, tomorrow as the Next line. */
export function workoutFrame(w: WorkoutInput): Frame {
  return summaryFrame({
    module: 'workout',
    title: W.title,
    head: [W.done, ...w.parts],
    small: w.minutes > 0 ? { en: `${w.minutes} min`, he: `${w.minutes} דק׳` } : null,
    facts: facts([
      { id: 'week', label: W.week, value: `${w.ring.nowMin} / ${w.ring.goalMin}`, ...(w.ring.upMin ? { note: { en: `▲ ${w.ring.upMin} on last week`, he: `▲ ${w.ring.upMin} יותר משבוע שעבר` } } : {}) },
      w.momentum != null && fact('momentum', W.momentum, w.momentum),
      fact('days', W.days, w.ring.days),
    ]),
    next: w.next ?? null,
  });
}

// ---------------------------------------------------------------- a path / Ear lesson

export interface LessonInput {
  title: Bi;
  /** "Lesson complete" (the lesson's own words). */
  done: Bi;
  /** The fluency score 0–100 and its stars (0–3). */
  score: number;
  stars: number;
  /** Right the first time, of the questions. */
  firstTry: number;
  total: number;
  xp: number;
  /** The median answer time (ms), null = none. */
  medianMs: number | null;
  labels: { score: Bi; stars: Bi; accuracy: Bi; xp: Bi; time: Bi };
  /** The pace goal and what lacked ("Pace goal 2.0s · 4/5 on pace"); null = none. */
  small?: Bi | null;
  /** The session graph, question by question (lessonTakes). */
  takes?: FrameTakes | null;
}

/** The lesson debrief's pace line: the goal in seconds and how many answers were on pace ("Your speed goal 2.5s · 3/5 on
 *  pace"). A text for the frame's small line, which SessionFrame shows through HeText: in Hebrew the number with its unit
 *  ("2.5s") is one isolate (isoLatin's RUN_RE), so it never reads "5s.2". */
export const paceGoalLine = (word: string, goalMs: number, onPace: number, total: number, he: boolean): string =>
  `${word} ${(goalMs / 1000).toFixed(1)}s · ${onPace}/${total} ${he ? 'בקצב' : 'on pace'}`;

/** A lesson's questions for the session graph (owner 2026-12-20): right the first time (no hint) = clean, right later or
 *  after a hint = almost ("second try"), else not yet; questions still open are left out. */
export function lessonTakes(records: readonly { outcome: string; hinted?: boolean; attempts: readonly { correct: boolean }[] }[]): FrameTakes | null {
  const list: FrameTake[] = records
    .filter((r) => r.outcome !== 'pending')
    .map((r) => {
      const k = r.attempts.findIndex((a) => a.correct);
      return { res: k === 0 && !r.hinted ? 'clean' : k >= 0 ? 'almost' : 'miss' };
    });
  return list.length ? { axis: 'question', list } : null;
}

/** A lesson's EXIT: "Lesson complete" and its score as the headline, the score, stars, right-first-time, XP and the
 *  answer time as facts. A zero score or XP is not shown (no discouraging zeros); the first-try share is shown only when
 *  something was right. */
export function lessonFrame(l: LessonInput): Frame {
  const head: Bi[] = [l.done];
  if (l.score > 0) head.push({ en: `${l.labels.score.en} ${l.score}`, he: `${l.labels.score.he} ${l.score}` });
  return summaryFrame({
    module: 'lesson',
    title: l.title,
    head,
    small: l.small ?? null,
    takes: l.takes ?? null,
    facts: facts([
      fact('score', l.labels.score, l.score),
      l.stars > 0 && fact('stars', l.labels.stars, `${l.stars} / 3`),
      l.firstTry > 0 && fact('accuracy', l.labels.accuracy, `${l.firstTry}/${l.total}`),
      l.xp > 0 && fact('xp', l.labels.xp, `+${l.xp}`),
      l.medianMs !== null && fact('time', l.labels.time, `${(l.medianMs / 1000).toFixed(1)}s`),
    ]),
  });
}
