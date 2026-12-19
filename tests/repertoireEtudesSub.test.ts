// Owner decision 2026-12-19 (docs/SPEC-ETUDES.md last section): Études is a sub-area of Repertoire on the piano's classical
// track, and the Repertoire level needs BOTH sub-areas at each level — Pieces (the classical piece rules) and Études (one
// étude at Levels 0–2, two of contrasting kind from Level 3). The catalogue latch (owner round 2: Études holds the level
// only once every level 0–8 has its études) is switched on here, so the rule itself is tested whatever the catalogue holds.
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/engine/etudes', async (orig) => ({ ...(await orig<typeof import('../src/engine/etudes')>()), etudesComplete: () => true }));

import { courseAreas, pieceAreaNeeds } from '../src/engine/progressView';
import { etudeExercises } from '../src/engine/repertoireArea';
import type { AxisPass } from '../src/engine/axisRank';

const DAY = (d: number) => Date.UTC(2026, 11, 1 + d, 10);
// three learned classical pieces at Level 1 in two keys, two characters (Repertoire · Pieces: Level 1)
const pieces: AxisPass[] = [
  { exerciseId: 'rep:lib:x-a', tier: 1, key: 0, at: DAY(1), src: 'piece', cls: 'A', period: 'baroque' },
  { exerciseId: 'rep:lib:x-b', tier: 1, key: 7, at: DAY(2), src: 'piece', cls: 'B', period: 'baroque' },
  { exerciseId: 'rep:lib:x-c', tier: 1, key: 2, at: DAY(3), src: 'piece', cls: 'A', period: 'classical' },
];
const etudeAt = (tier: number) => etudeExercises().find((e) => e.tier === tier)!;
const axisOf = (recs: AxisPass[]) =>
  ({
    passes: (_c: string, area: string) => (area === 'repertoire' ? recs : []),
    rankHW: () => null,
    shownHW: () => null,
    barHW: () => null,
    placedTier: () => null,
    courseHW: () => null,
  }) as never;
const repRow = (recs: AxisPass[], track: 'classical' | 'jazz' = 'classical') => courseAreas('keys', { items: {}, pieces: [], axis: axisOf(recs), track, now: DAY(20) }).find((a) => a.area === 'repertoire')!;

describe('Repertoire needs Pieces and Études at each level (classical track)', () => {
  it('three Level 1 pieces and no étude: Pieces is Level 1, Repertoire has no level yet, and the row names the étude it needs', () => {
    const r = repRow(pieces);
    expect(r.pieceSubs!.map((l) => [l.sub, l.level, l.counts])).toEqual([
      ['pieces', 1, true],
      ['etudes', null, true],
    ]);
    expect(r.level).toBeNull();
    expect(r.subs).toEqual({ pieces: 1, etudes: null });
    // the row's one need line is the sub-area that holds the level
    expect(r.need).toBe(r.pieceSubs!.find((l) => l.sub === 'etudes')!.need);
    expect(pieceAreaNeeds('keys', { items: {}, pieces: [], axis: axisOf(pieces), track: 'classical', now: DAY(20) }).map((x) => x.sub)).toEqual(['pieces', 'etudes']);
  });
  it('one learned Level 1 étude completes it: Repertoire Level 1 (and never above the lower sub-area)', () => {
    const e = etudeAt(1);
    const r = repRow([...pieces, { exerciseId: e.id, tier: 1, key: e.keySet?.[0] ?? null, at: DAY(4), src: 'piece' }]);
    expect(r.pieceSubs!.find((l) => l.sub === 'etudes')!.level).toBe(1);
    expect(r.level).toBe(1);
  });
  it('a high étude alone never lifts Repertoire past Pieces', () => {
    const e = etudeAt(2);
    const r = repRow([pieces[0], { exerciseId: e.id, tier: 2, key: e.keySet?.[0] ?? null, at: DAY(4), src: 'piece' }]);
    expect(r.pieceSubs!.find((l) => l.sub === 'etudes')!.level).toBe(2);
    expect(r.level).toBeNull();
  });
  it('the bar to the next level holds both sub-areas: the piece slots and the étude slots', () => {
    const r = repRow(pieces);
    expect(r.levelBar?.segs.map((s) => s.id)).toEqual(['pieces', 'etudes']);
    // Level 0 asks one étude of any kind
    expect(r.levelBar!.segs[1].cells).toHaveLength(1);
  });
  it('the jazz track keeps Repertoire as it was: no Études line, no étude slot', () => {
    const r = repRow(pieces, 'jazz');
    expect(r.pieceSubs).toBeUndefined();
    expect(r.levelBar?.segs.map((s) => s.id) ?? []).not.toContain('etudes');
  });
});
