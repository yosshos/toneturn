// Owner 2026-12-21 (piece-coach design harvest, item 6): a degree tile shows its number only, app-wide — no name
// ("Home", "Third", "Five" / בית, טרצה, חמש) under the number. Every answer tile (lessons, games, Online, Tournament)
// takes its words from choiceLabel, so this is the one place.
import { describe, expect, it } from 'vitest';
import { choiceLabel } from '../src/game/content';

describe('degree tiles: the number only', () => {
  const q = { kind: 'degree' } as unknown as Parameters<typeof choiceLabel>[0];
  for (const l of ['en', 'he'] as const)
    for (const d of [1, 2, 3, 4, 5, 6, 7])
      it(`${l} ${d}`, () => {
        const lb = choiceLabel(q, d, l);
        expect(lb.big).toBe(String(d));
        expect(lb.small).toBe('');
      });
});
