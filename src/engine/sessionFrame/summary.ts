// SPEC-SESSION-FRAME, engine unification wave 1 (OPEN-WORK-2026-12-15 B0.9, memory unified-debrief): the modules that
// have no tempo target and no unit ladder (the daily workout, a path lesson, a game) end on the same EXIT frame. Their
// frame has the `none` layout: the same header, lead slot (kicker, headline, small line), a facts card where the chart
// sits, the Next line and the pinned action bar. Every module's own content (its numbers, what was practised, what is
// next) is data here. Words never show a discouraging zero: a positive count of 0 is dropped, not shown. Pure.

import type { Bi, Frame, FrameFact } from './model';

export interface SummaryInput {
  module: 'workout' | 'lesson' | 'game';
  title: Bi;
  /** The headline: at most three segments. */
  head: Bi[];
  /** The small line under it (minutes, a level line); null = none. */
  small?: Bi | null;
  kicker?: Bi;
  facts?: FrameFact[];
  next?: Bi | null;
  spark?: Frame['spark'];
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
  const head = o.head.filter((x) => x.en || x.he).slice(0, 3);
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
      effort: { minutes: 0, takes: 0, clean: 0, closest: null },
      fallback: null,
      slower: null,
      head,
      small: o.small ?? null,
    },
    next: o.next ?? null,
    done: o.done ?? false,
    spark: o.spark ?? null,
  };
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
