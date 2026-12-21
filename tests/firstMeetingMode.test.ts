// Owner 2026-12-21 (live 0.250.1): "Held notes: hold 1 and 3, fingers 2-4-5 move · C · LH" — an item never played — was
// served in the name mode: the title in big letters and no staff, no way to see the notes. A presentation without the
// notation (the name, memory) is only for material already played clean from the notation; a first meeting always gets
// the staff, and every no-notation view has a visible "Show notes" that makes the take a staff take.

import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { families } from '../src/engine/drills/plan';
import { modeHash, playedFromNotation, takeModeOf } from '../src/engine/drills/takeMode';
import { newItem } from '../src/engine/drills/ladder';
import { generate as gen } from '../src/engine/drills/generate';
import type { Drill, ItemState } from '../src/engine/drills/types';
import { NameCard } from '../src/ui/KeysDiagram';

const level = families('piano').flatMap((f) => f.levels).find((l) => l.id === 'k-indep-1')!;
const drillOf = (hands: 'R' | 'L', option: number, key: number): Drill => {
  const i = level.specs.findIndex((s) => s.kind === 'ind-hold' && s.hands === hands && s.option === option);
  expect(i, 'the spec exists').toBeGreaterThanOrEqual(0);
  const { stdKey: _s, ...sp } = level.specs[i] as (typeof level.specs)[number] & { stdKey?: number };
  return gen({ ...sp, key });
};
const clean = (d: Drill, over: Partial<ItemState> = {}): ItemState => ({ ...newItem(d), cleanBpm: 60, takes: 3, ...over });
const asItems = (...xs: ItemState[]): Record<string, ItemState> => Object.fromEntries(xs.map((x) => [x.itemId, x]));
const MODES_SEEN = (d: Drill, items: Record<string, ItemState>, strongestOnly: boolean) => {
  const seen = new Set<string>();
  for (let t = 0; t < 40; t++) seen.add(takeModeOf(d, { items, bpm: 88, hash: modeHash(`x${t}`), strongestOnly }));
  return seen;
};

describe('a first meeting is never served without its notation', () => {
  const first = drillOf('L', 1, 0);
  // the step is "taught" through ANOTHER item of the step (the right hand, another key): that never made this one known
  const other = drillOf('R', 0, 7);
  const items = asItems(clean(other));
  it('the other item is a different item of the same step', () => {
    expect(first.itemId).not.toBe(other.itemId);
  });
  it('no name (symbol without a chart) and no memory take for an item with no clean take of its own', () => {
    expect(playedFromNotation(first, items)).toBe(false);
    for (const so of [true, false]) {
      const seen = MODES_SEEN(first, items, so);
      expect(seen.has('symbol'), `strongestOnly=${so}`).toBe(false);
      expect(seen.has('memory'), `strongestOnly=${so}`).toBe(false);
    }
  });
  it('an item played clean from the staff may be taken from the name', () => {
    const mine = asItems(clean(other), clean(first));
    expect(playedFromNotation(first, mine)).toBe(true);
  });
  it('a clean take that was itself from the name or memory is not evidence (only the staff or the diagram is)', () => {
    const log = [{ m: 'symbol' as const, ok: true, at: '2026-12-20T10:00:00Z' }];
    expect(playedFromNotation(first, asItems(clean(first, { modeLog: log })))).toBe(false);
    const log2 = [{ m: 'staff' as const, ok: true, at: '2026-12-20T10:00:00Z' }];
    expect(playedFromNotation(first, asItems(clean(first, { modeLog: log2 })))).toBe(true);
  });
});

describe('the name view has a Show notes control', () => {
  it('NameCard offers it when it can reveal the staff, and not otherwise', () => {
    const d = drillOf('L', 1, 0);
    const withIt = renderToStaticMarkup(h(NameCard, { drill: d, lang: 'en', onReveal: () => {} }));
    expect(withIt).toContain('data-show-notes="1"');
    expect(withIt).toContain('Show notes');
    const he = renderToStaticMarkup(h(NameCard, { drill: d, lang: 'he', onReveal: () => {} }));
    expect(he).toContain('data-show-notes="1"');
    expect(renderToStaticMarkup(h(NameCard, { drill: d, lang: 'en' }))).not.toContain('data-show-notes');
  });
});
