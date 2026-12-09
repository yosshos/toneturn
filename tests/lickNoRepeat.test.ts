// Owner 2026-12-09: approach lick 1 in A major repeated C♯ and G♯. No lick-1 run may play the same pitch twice in a row
// (Barry Harris's chromatic scale: at a half step, the scale note above leads in). Sweep: every shape × dir × key × scale.
// The enclosures (2ba, 2ab, 3) stay as written: owner 2026-12-09, the chromatic-scale rule does not apply to them.
import { describe, expect, it } from 'vitest';
import { lickRun, SHAPES } from '../src/engine/drills/keyLicks';
import { H_SCALES as HSCALES } from '../src/engine/drills/harmLadder';

describe('approach lick 1 never repeats a note back to back', () => {
  it('A major, up: C♯ E D and G♯ B A', () => {
    const sc = HSCALES.find((x) => x.id === 'ionian')!;
    const run = lickRun(9, sc, '1', '1', 'up', 57).flatMap((g) => [...g.lick, ...g.shape]).map((n) => n.name);
    expect(run.join(' ')).toContain('C♯ E D');
    expect(run.join(' ')).toContain('G♯ B A');
  });
  for (const shape of SHAPES)
    it(`lick 1 into ${shape}: no repeated pitch in any key, up or down`, () => {
      const bad: string[] = [];
      for (const sc of HSCALES)
        for (let key = 0; key < 12; key++)
          for (const dir of ['up', 'down'] as const) {
            const ps = lickRun(key, sc, '1', shape, dir, 48 + key).flatMap((g) => [...g.lick, ...g.shape]);
            for (let i = 1; i < ps.length; i++) if (ps[i].p === ps[i - 1].p) bad.push(`${sc.id} ${key} ${dir} @${i} ${ps[i].name}`);
          }
      expect(bad.slice(0, 6)).toEqual([]);
    });
});
