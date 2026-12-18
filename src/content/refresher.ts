// "Refresh the concept" (owner, 2026-11-07): during any exercise the player can open the short mini-lesson behind the
// current question, then come back to the same question. SPEC-LESSONS-PASS §2.1 (owner 2026-12-18): through lessonFor
// only — the question's topic level, else the hand-made lesson it belongs to. No sub-skill or skill fallback: a question
// with no concept lesson shows no Recap (a wrong-topic lesson is worse than none; C6 lists the gaps).

import type { Question } from '../engine/lesson';
import { lessonFor } from './miniStore'; // live: no lesson until the chunk is in (keeps the chunk out of the screens)
import type { MiniLesson } from './miniTypes';

/** The topic a question was generated from, when it carries one. */
export function topicOfQuestion(q: Question): string | null {
  const t = (q as { topic?: unknown }).topic;
  if (typeof t === 'string') return t;
  if (t && typeof t === 'object' && typeof (t as { id?: unknown }).id === 'string') return (t as { id: string }).id;
  return null;
}

/** The item key of a question: its topic level ("topic:<topic>:<level>"), else its topic. */
export function questionItem(q: Question): string | null {
  const topic = topicOfQuestion(q);
  if (!topic) return null;
  const level = (q as { level?: unknown }).level;
  return typeof level === 'number' ? `topic:${topic}:${level}` : `topic:${topic}`;
}

/** The mini-lesson to refresh the concept of this question: its topic level's, else the hand-made lesson's; else none. */
export function refresherFor(q: Question, lessonId?: string | null): MiniLesson | null {
  const item = questionItem(q);
  return (item && lessonFor(item)?.lesson) || (lessonId && lessonFor(lessonId)?.lesson) || null;
}

