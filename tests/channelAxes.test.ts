import { describe, expect, it, vi } from 'vitest';
import { channelCounts } from '../src/engine/drills/channel';
import type { ItemState } from '../src/engine/drills/types';
// Sweeps the whole catalogue: slower than the 30 s default on a loaded machine or CI.
vi.setConfig({ testTimeout: 180_000 });

// Phase 6 (BUILD-PLAN-2026-11 §0.2, SPEC-EAR-AND-READING §4): the "by ear" and "reading" axes from take channels.
const item = (id: string, family: string, channels: ItemState['channels']): ItemState => ({ itemId: id, family: family as ItemState['family'], key: 0, hands: 'R', cleanBpm: 0, goalBpm: 60, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: '', history: [], channels });

describe('skill map axes from channels', () => {
  it('counts fresh ear takes and sight takes only', () => {
    const items = { a: item('a', 'k-ear', { 'ear-fresh': { n: 4, clean: 3, best: 80 }, 'ear-known': { n: 9, clean: 9, best: 90 } }), b: item('b', 'scales', { 'page-known': { n: 20, clean: 20, best: 100 } }) };
    expect(channelCounts(items)).toEqual({ ear: 4, reading: 0 });
  });
  // SKILLS-FIX K2: the old radar's blend (courseSections.ts channelAxisValue / sectionAxes, no src reader since the
  // one engine's areas) was deleted with that file; By ear and Sight-reading rank through progressView.
});
