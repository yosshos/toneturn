// EAR-UNIFY-AUDIT: every Ear topic generates an item at every level (several seeds); choice items name every choice in
// both languages and contain their answer. The guard behind the shared name table and the voicing-engine moves.
import { describe, it, expect } from 'vitest';
import { TOPIC_GEN } from '../../src/engine/topicKit';
import '../../src/engine/topics';
import { EAR_AXIS_SKILLS } from '../../src/engine/areaMap';
import type { Question } from '../../src/engine/lesson';

const EAR_SKILLS = new Set(Object.values(EAR_AXIS_SKILLS).flat());
const topics = Object.entries(TOPIC_GEN).filter(([, T]) => EAR_SKILLS.has(T.skill));

describe('all Ear topics, every level', () => {
  it('covers the Ear topics', () => expect(topics.length).toBeGreaterThan(100));
  it('generates; choice items are named in both languages and hold their answer', () => {
    const bad: string[] = [];
    for (const [id, T] of topics)
      for (let l = 1; l <= T.levels.length; l++)
        for (const seed of [11, 4242, 90001]) {
          let q: Question;
          try {
            q = T.gen(seed, l, `${id}-sw`) as Question;
          } catch (e) {
            bad.push(`${id}:${l} seed ${seed} throws ${(e as Error).message}`);
            continue;
          }
          if (!Number.isFinite(q.difficulty)) bad.push(`${id}:${l} no difficulty`);
          if (q.kind !== 'choice') continue;
          if (!q.choices.includes(q.answer)) bad.push(`${id}:${l} answer not offered`);
          for (const c of q.choices) if (!q.names[c]?.en || !q.names[c]?.he) bad.push(`${id}:${l} ${c} unnamed`);
        }
    expect(bad).toEqual([]);
  });
});
