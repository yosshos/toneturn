// PM phase E0 writers for the Ear level runtime (docs/SPEC-PROGRESS-MODEL.md v12.18 §3.2a, §3.3, §3A.1). Pure: they turn
// a lesson session into `EarTrial`s, a promotion round into a lesson and its answers into SPRT steps, and keep this
// device's round records honest (stale open rounds, the 7-offerable-day close). The store writes live in
// ui/axisWriters.ts.
//
// API:
//   • `earTrialsOfSession(s, o)`: one trial per answered question whose `topic:level` is placed in EAR_TIER, with its flags
//     (aided = an AI hint or an aid on screen; two-choice; `inRound` = the entry's flag and a quick-answer item; round
//     answers flagged). Ids are deterministic per (device, session, question), so writing after every answer and again at
//     the end (or on a resumed session) is idempotent. Level tests, games, self-reports and rewards write none (§3.2).
//   • `srcOfResult(sessionId, lessonId)`: the §3A.1 `src` a result row's events carry (`lesson` / `drill` pass the
//     allow-list; `game`, `chart`, `mysong` never do).
//   • `earRoundLesson(...)`, `roundAnswerOf(q, r)`, `roundAfter(base, s)`: the round's items (fresh, equal shares from
//     E(t), interleaved, quick answers only, no aids), each answer's SPRT input, and the round folded over the lesson.
//   • `earRoundHousekeeping(rounds, me, o)`: this device's stale open rounds become abandoned (a crash or a closed tab is
//     an abandonment), a resumed round left again fails, and open / abandoned rounds age once per offerable day.

import { EAR_TIER, quickAnswer, roundEligible, type EarTierEntry as ContentTierEntry } from '../content/earTier';
import { abandonRound, ageRound, answerRound, eligibleSet, MAX_ITEMS, OPEN_CORRECT, type EarArea, type EarRound, type EarTierEntry, type EarTrial } from './earLevel';
import { levelEvidence } from './progressSources';
import { genTopic, TOPIC_GEN, type TopicItem } from './topicKit';
import { mulberry32, type LessonDef, type Question } from './lesson';
import type { QuestionRecord, SessionState } from './session';

/** A promotion round's lesson session ids start with this (its answers are round answers, never readiness: m9). */
export const ROUND_SESSION_PREFIX = 'ear-round-';
export const isRoundSession = (sessionId: string): boolean => sessionId.startsWith(ROUND_SESSION_PREFIX);

/** A question's Ear exercise (`topic:level`) when it is a topic item. */
export function exerciseOf(q: Question): { topic: string; level: number; key: string } | null {
  const x = q as { topic?: unknown; level?: unknown };
  if (typeof x.topic !== 'string' || typeof x.level !== 'number') return null;
  return { topic: x.topic, level: x.level, key: `${x.topic}:${x.level}` };
}

/** Choices of a question (0 = an open answer: placing notes, tapping a rhythm). */
export const choicesOf = (q: Question): number => (q.kind === 'choice' ? q.choices.length : 0);

/** The first attempt's score 0..1 (graded accuracy for open answers). */
function firstScore(q: Question, r: QuestionRecord): number {
  const a = r.attempts[0];
  if (!a) return 0;
  if (choicesOf(q) > 0) return a.correct ? 1 : 0;
  return Math.max(0, Math.min(1, a.accuracy ?? (a.correct ? 1 : 0)));
}

/**
 * §3.2a: the trials of a lesson session. `now` stamps answers not stamped before (`stamped` = question indexes already
 * written, whose ids the store keeps on merge: union by id, the first copy wins).
 */
export function earTrialsOfSession(
  s: Pick<SessionState, 'lesson' | 'records'>,
  o: { sessionId: string; deviceId: string; now: number; table?: Readonly<Record<string, ContentTierEntry>> },
): EarTrial[] {
  if (s.lesson.id === 'placement' || levelEvidence({ sessionId: o.sessionId, lessonId: s.lesson.id }) !== 'level') return [];
  const table = o.table ?? EAR_TIER;
  const round = isRoundSession(o.sessionId);
  const picked: { i: number; q: Question; r: QuestionRecord; e: ContentTierEntry; key: string }[] = [];
  s.records.forEach((r, i) => {
    const q = s.lesson.questions[i];
    if (!q || !r || !r.attempts.length || r.outcome === 'pending') return;
    const ex = exerciseOf(q);
    const e = ex ? table[ex.key] : undefined;
    if (!ex || !e) return;
    picked.push({ i, q, r, e, key: ex.key });
  });
  return picked.map(({ i, q, r, e, key }, n) => {
    const k = choicesOf(q);
    return {
      id: `${o.deviceId}:${o.sessionId}:${i}`,
      area: e.area,
      t: e.t,
      ex: key,
      k,
      s: firstScore(q, r),
      v: 1,
      aided: !!r.hinted || !!q.aid,
      twoChoice: k === 2,
      inRound: e.inRound && quickAnswer(q as TopicItem),
      roundAnswer: round,
      cold: false,
      ch: 'lesson',
      ts: o.now - (picked.length - 1 - n),
      deviceId: o.deviceId,
    };
  });
}

export { srcOfResult } from './eventSource';

// ---------------------------------------------------------------------------------------------------------------------
// The promotion round (§3.3)

/** The content table in the engine's shape; round-eligible = `inRound` and a quick answer on every sampled item. */
export const engineTable = (table: Readonly<Record<string, ContentTierEntry>> = EAR_TIER): EarTierEntry[] =>
  Object.entries(table).map(([k, e]) => {
    const i = k.lastIndexOf(':');
    return { area: e.area, topic: k.slice(0, i), level: Number(k.slice(i + 1)), tier: e.t, inRound: table === EAR_TIER ? roundEligible(k) : e.inRound };
  });

/**
 * §3.3 Items: `n` fresh items at tier t, in equal shares from every exercise of E(t) with no check due today, interleaved
 * (each cycle in a new order), quick answers only (a generated item that is not one is drawn again), no aids, no hints,
 * one attempt each. Null when E(t) has nothing to draw from.
 */
export function earRoundLesson(i: { table: readonly EarTierEntry[]; area: EarArea; t: number; seed: number; n?: number; dueToday?: (ex: string) => boolean }): LessonDef | null {
  const due = i.dueToday ?? (() => false);
  const all = eligibleSet(i.table, i.area, i.t).filter((e) => TOPIC_GEN[e.slice(0, e.lastIndexOf(':'))]);
  const E = all.filter((e) => !due(e)).length ? all.filter((e) => !due(e)) : [];
  if (!E.length) return null;
  const rnd = mulberry32(i.seed);
  const n = Math.max(1, Math.min(MAX_ITEMS, i.n ?? MAX_ITEMS));
  const order: string[] = [];
  while (order.length < n) {
    const cycle = [...E];
    for (let j = cycle.length - 1; j > 0; j--) {
      const k = Math.floor(rnd() * (j + 1));
      [cycle[j], cycle[k]] = [cycle[k], cycle[j]];
    }
    order.push(...cycle);
  }
  const questions: Question[] = order.slice(0, n).map((ex, j) => {
    const topic = ex.slice(0, ex.lastIndexOf(':'));
    const level = Number(ex.slice(ex.lastIndexOf(':') + 1));
    let q = genTopic(topic, Math.floor(rnd() * 2 ** 31), level, `round-${j + 1}`);
    for (let tries = 0; tries < 6 && !quickAnswer(q); tries++) q = genTopic(topic, Math.floor(rnd() * 2 ** 31), level, `round-${j + 1}`);
    return q as Question;
  });
  const first = E[0].slice(0, E[0].lastIndexOf(':'));
  return { id: 'topic', version: 1, skill: TOPIC_GEN[first].skill, scoring: { xpPerCorrect: 10, attemptLimit: 1 }, intro: [], questions, exam: true, noAids: true };
}

/** One answer's SPRT input: k choices (0 = open) and correct (open answers: aligned score ≥ 0.8). */
export function roundAnswerOf(q: Question, r: QuestionRecord): { k: number; correct: boolean } | null {
  const a = r.attempts[0];
  const k = choicesOf(q);
  // a skipped or revealed item in a round is a wrong answer (no item can be passed over)
  if (!a) return r.outcome === 'skipped' || r.outcome === 'revealed' ? { k, correct: false } : null;
  return { k, correct: k > 0 ? a.correct : (a.accuracy ?? (a.correct ? 1 : 0)) >= OPEN_CORRECT };
}

/** The round after the lesson's answers so far (`base` = the round as it stood when this lesson started). */
export function roundAfter(base: EarRound, s: Pick<SessionState, 'lesson' | 'records'>, now: number): EarRound {
  let r: EarRound = { ...base, status: base.status === 'abandoned' ? 'open' : base.status };
  s.records.forEach((rec, i) => {
    const q = s.lesson.questions[i];
    const a = q && rec ? roundAnswerOf(q, rec) : null;
    if (a) r = answerRound(r, a, now);
  });
  return r;
}

/**
 * This device's round records at the start of an Ear session (§3.3 Abandoned, the 7-day close): an `open` round that is
 * not running now was left by a crash or a closed tab (an abandonment); an abandoned round already resumed once was left
 * again (a fail); open and abandoned rounds age once per offerable day. Returns only the records that changed.
 */
export function earRoundHousekeeping(rounds: readonly EarRound[], me: string, o: { now: number; today: string; offerable: boolean; running?: string | null }): EarRound[] {
  const out: EarRound[] = [];
  for (const r0 of rounds) {
    if (r0.deviceId !== me || r0.id === o.running) continue;
    let r = r0;
    if (r.status === 'open') r = abandonRound(r, o.now);
    else if (r.status === 'abandoned' && r.resumed) r = { ...r, status: 'failed', abandonCount: r.abandonCount + 1, closedAt: o.now };
    r = ageRound(r, o.offerable, o.now, o.today);
    if (r !== r0) out.push(r);
  }
  return out;
}
