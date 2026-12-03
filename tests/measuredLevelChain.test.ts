// Audit 2026-12-03 (AUDIT-VOICE-LADDER F1.1): licks / transcribe steps chained only their level 1, so on the voice path
// licks:voice:2 came in unit 6 and licks:voice:1 in unit 50: level 2 never waited for level 1's own prerequisites. A
// lower level the frontier has passed by (known, it comes back as a quick check at the end) may still trail by design
// (transcribe:voice:1/3 on the steady walk), so this guards licks, whose level 1 carries the prerequisites.
import { describe, expect, it } from 'vitest';
import { walkPath } from './helpers/flowWalk';

describe('measured steps come in level order', () => {
  for (const course of ['voice', 'keys'] as const) {
    it(`${course}: every licks level comes after its lower levels`, () => {
      const w = walkPath(course, 'explorer', 'steady', 80, { jazz: 'on' });
      const unitOf = new Map<string, number>();
      w.units.forEach((u, i) => u.ids.forEach((id) => unitOf.has(id) || unitOf.set(id, i)));
      const bad: string[] = [];
      for (const [id, u] of unitOf) {
        const m = /^(licks):([a-z]+):(\d+)$/.exec(id);
        if (!m) continue;
        for (const [id2, u2] of unitOf) {
          const m2 = /^(licks):([a-z]+):(\d+)$/.exec(id2);
          if (m2 && m2[1] === m[1] && m2[2] === m[2] && Number(m2[3]) < Number(m[3]) && u2 > u) bad.push(`${id2}@${u2} after ${id}@${u}`);
        }
      }
      expect(bad).toEqual([]);
    });
  }
});
