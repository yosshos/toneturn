// Owner 2026-12-09: approach lick 1 in A major repeated Cג™¯ and Gג™¯ ג€” no lick run may play the same pitch twice in a row
// (Barry Harris's chromatic scale: at a half step, the note above leads in). Sweep: every lick ֳ— shape ֳ— dir ֳ— key.
import { describe, expect, it } from 'vitest';
import { lickRun, LICKS, SHAPES } from '../src/engine/drills/keyLicks';
import { H_SCALES as HSCALES } from '../src/engine/drills/harmLadder';

describe('lick runs never repeat a note back to back', () => {
  it.todo('enclosure licks 2ba / 2ab / 3: no back-to-back repeat (Harris form pending the owner)');
  it('approach lick 1, A major, up: Cג™¯ E D and Gג™¯ B A', () => {
    const sc = HSCALES.find((x) => x.id === 'ionian')!;
    const run = lickRun(9, sc, '1', '1', 'up', 57).flatMap((g) => [...g.lick, ...g.shape]).map((n) => n.name);
    expect(run.join(' ')).toContain('Cג™¯ E D');
    expect(run.join(' ')).toContain('Gג™¯ B A');
  });
  // lick 1 is Harris's chromatic scale (owner-confirmed); the enclosures (2ba, 2ab, 3) also repeat a note at some half
  // steps — owner 2026-12-09: the chromatic-scale rule does NOT apply to enclosures; they stay as written
  for (const lick of LICKS.filter((l) => l === '1'))
    for (const shape of SHAPES)
      it(`${lick} into ${shape}: no repeated pitch in any key, up or down`, () => {
        const bad: string[] = [];
        for (const sc of HSCALES)
          for (let key = 0; key < 12; key++)
            for (const dir of ['up', 'down'] as const) {
              const ps = lickRun(key, sc, lick, shape, dir, 48 + key).flatMap((g) => [...g.lick, ...g.shape]);
              for (let i = 1; i < ps.length; i++) if (ps[i].p === ps[i - 1].p) bad.push(`${sc.id} ${key} ${dir} @${i} ${ps[i].name}`);
            }
        expect(bad.slice(0, 6)).toEqual([]);
      });
});
