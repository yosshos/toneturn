import { describe, expect, it } from 'vitest';
import { refresherFor } from '../src/content/refresher';
import { TOPIC_GEN } from '../src/engine/topics';
import { LESSON_ORDER, makeLesson } from '../src/engine/lesson';

// SPEC-LESSONS-PASS §2.1 (owner 2026-12-18): no sub-skill / skill fallback any more. These topics have no lesson of their
// own and so show no Recap (a wrong-topic lesson is worse than none); each leaves this list when its lesson lands (C6).
const TOPICS_WITHOUT_RECAP = ['chord-read-alt', 'interval-cells', 'mm-modes', 'name-standard', 'sight-modulate'];

describe('concept refresher (owner, 2026-11-07)', () => {
  it('every practice topic and every hand-made lesson finds its own mini-lesson to refresh', () => {
    const missing: string[] = [];
    for (const [topic, T] of Object.entries(TOPIC_GEN)) {
      for (let level = 1; level <= T.levels.length; level++) {
        const q = T.gen(11, level, 'r');
        if (!refresherFor(q) && !TOPICS_WITHOUT_RECAP.includes(topic)) missing.push(`${topic} L${level}`);
      }
    }
    for (const id of LESSON_ORDER) for (const q of makeLesson(id, 3).questions.slice(0, 3)) if (!refresherFor(q, id)) missing.push(`${id}:${q.kind}`);
    expect(Object.keys(TOPIC_GEN).length).toBeGreaterThan(80);
    expect(missing).toEqual([]);
    // a listed topic that gets a lesson leaves the list
    for (const t of TOPICS_WITHOUT_RECAP) expect(refresherFor(TOPIC_GEN[t].gen(11, 1, 'r')), t).toBeNull();
  });
});
