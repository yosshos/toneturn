import { describe, expect, it } from 'vitest';

import { thenAndNow } from '../src/storage/takes';

describe('then and now', () => {
  it('pairs the oldest and newest take of items kept in two weeks', () => {
    const b = new Blob();
    const rows = thenAndNow([
      { item: 'a', week: '2026-W40', score: 0.5, at: '1', blob: b },
      { item: 'a', week: '2026-W44', score: 0.8, at: '2', blob: b },
      { item: 'b', week: '2026-W44', score: 0.8, at: '3', blob: b },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].then.week).toBe('2026-W40');
  });
});
