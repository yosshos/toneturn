// SPEC-DESIGN-PASS §8.2: the library sorts by level, essential, composer, then the catalogue and title in natural order —
// "No. 2" comes before "No. 10" (it read "No. 1, 10, 13 … 2" when titles were compared as text).

import { describe, expect, it } from 'vitest';
import { browseLibrary, libraryOrder } from '../src/engine/library/browse';
import { libraryFor } from '../src/content/classicalLibrary';
import { dAtTarget, posInLevel } from '../src/engine/library/levelStep';
import type { LibraryItem } from '../src/engine/library/schema';

const item = (id: string, catalogue: string, title: string, extra: Partial<LibraryItem> = {}): LibraryItem => ({ id, composerKey: 'Czerny', catalogue, title: { en: title, he: title }, level: 0, essential: false, ...extra }) as LibraryItem;

describe('library natural order (§8.2)', () => {
  it('numbers in catalogues and titles sort by value', () => {
    const xs = [item('a', 'Op. 599 No. 10', 'Exercise No. 10'), item('b', 'Op. 599 No. 2', 'Exercise No. 2'), item('c', 'Op. 599 No. 13', 'Exercise No. 13'), item('d', 'Op. 599 No. 1', 'Exercise No. 1')];
    expect([...xs].sort((a, b) => libraryOrder(a, b, 'en')).map((x) => x.id)).toEqual(['d', 'b', 'a', 'c']);
    // same catalogue stem missing: the title decides, still numeric
    const ys = [item('a', '', 'Study 10'), item('b', '', 'Study 9')];
    expect([...ys].sort((a, b) => libraryOrder(a, b, 'he')).map((x) => x.id)).toEqual(['b', 'a']);
  });

  it('level first, then essential, then composer', () => {
    const xs = [item('a', 'Op. 1', 'A', { level: 1 }), item('b', 'Op. 2', 'B', { level: 0 }), item('c', 'Op. 3', 'C', { level: 0, essential: true }), item('d', 'Op. 1', 'D', { level: 0, composerKey: 'Bach' })];
    expect([...xs].sort((a, b) => libraryOrder(a, b, 'en')).map((x) => x.id)).toEqual(['c', 'd', 'b', 'a']);
  });

  // owner 2026-12-13: the lists run easiest first inside a level (levelStep.ts); the number order decides only between
  // pieces the model places alike, so a set (Czerny Op. 599) is in number order where its numbers sit at one place
  it('the real Czerny Op. 599 rows of one level and one place come in number order', () => {
    for (const lang of ['en', 'he'] as const) {
      const rows = browseLibrary(libraryFor('piano'), {}, lang);
      const byLevel = new Map<string, number[]>();
      for (const x of rows) {
        const m = /^Op\. 599 No\. (\d+)$/.exec(x.catalogue);
        if (x.composerKey !== 'Czerny' || !m) continue;
        const k = `${x.level}|${posInLevel(x)}|${dAtTarget(x.id)}|${x.essential}`;
        byLevel.set(k, [...(byLevel.get(k) ?? []), +m[1]]);
      }
      expect(byLevel.size).toBeGreaterThan(0);
      for (const ns of byLevel.values()) expect(ns).toEqual([...ns].sort((a, b) => a - b));
    }
  });
});
