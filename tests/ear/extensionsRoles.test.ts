// EAR-UNIFY-AUDIT item 1 (extension): the `extensions` L1–L2 choices come from the voicing engine's tension table
// (rolesByInterval), so a choice is always a note the dominant can carry — with the same keys, order and voicings as before.
import { describe, it, expect } from 'vitest';
import { TOPIC_GEN } from '../../src/engine/topicKit';
import '../../src/engine/topics';
import { holds, vchord } from '../../src/engine/voicing';
import type { ChoiceQuestion, Stimulus } from '../../src/engine/lesson';

const tops = (q: ChoiceQuestion) => Object.fromEntries(q.choices.map((k) => [k, (q.choiceStim![k][0] as Extract<Stimulus, { kind: 'chord' }>).midis]));

describe('extensions L1–L2 from rolesByInterval', () => {
  it('same choice keys, order and voicings as the old fixed lists', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q1 = TOPIC_GEN.extensions.gen(seed, 1, 'x') as ChoiceQuestion;
      expect(q1.choices).toEqual(['7', '9', '13']);
      const v1 = tops(q1);
      const root1 = v1['7'][3] - 12;
      const shell1 = [root1 - 12, root1 + 4, root1 + 10];
      expect(v1).toEqual({ '7': [...shell1, root1 + 12], '9': [...shell1, root1 + 14], '13': [...shell1, root1 + 21] });
      const q2 = TOPIC_GEN.extensions.gen(seed, 2, 'x') as ChoiceQuestion;
      expect(q2.choices).toEqual(['b9', 's9', 's11', 'b13']);
      const v2 = tops(q2);
      const root2 = v2.b9[3] - 13;
      const shell2 = [root2 - 12, root2 + 4, root2 + 10];
      expect(v2).toEqual({ b9: [...shell2, root2 + 13], s9: [...shell2, root2 + 15], s11: [...shell2, root2 + 18], b13: [...shell2, root2 + 20] });
      // every top note is one the dominant can carry (never the avoid 11th)
      for (const [v, root] of [[v1, root1], [v2, root2]] as const) for (const k of Object.keys(v)) expect(holds(vchord(root, [0, 4, 7, 10]), v[k][3])).toBe(true);
    }
  });
});
