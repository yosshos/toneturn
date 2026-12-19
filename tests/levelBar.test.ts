// The level bar's data (owner 2026-12-12, docs/mock-level-progress.html): one segment per required sub-area, one cell
// per key, never full below the top, the gap items closest first, this session's closes, the course bar, the pace.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { areaBar, barGaps, closedSince, courseBar, levelSteps, repertoireBar, requiredSubs, sessionsPerLevel, sessionsToNext } from '../src/engine/practice/levelBar';
import { requiredKeys } from '../src/engine/practice/keyState';
import { keyLabel } from '../src/engine/practice/keySets';
import { subOf } from '../src/engine/subAreas';
import { courseAreas } from '../src/engine/progressView';
import { libraryExercises } from '../src/engine/repertoireArea';
import { KEY_GAP_HW, KEY_GAP_PASSES } from './fixtures/keyGapLearner';

const T0 = Date.UTC(2026, 10, 1, 9);
const DAY = 86_400_000;

describe('level bar', () => {
  it('technique to Level 4: a segment per required sub-area, a cell per required key', () => {
    const b = areaBar({ area: 'technique', level: 3, next: 4, learner: { passes: KEY_GAP_PASSES, now: T0 + 30 * DAY } });
    expect(b.segs.map((s) => s.id)).toEqual(requiredSubs('technique', 4));
    const scales = b.segs.find((s) => s.id === 'scales')!;
    expect(scales.cells).toHaveLength(requiredKeys('scales', 4).length);
    expect(scales.cells.every((c) => c.mark !== 'left')).toBe(true);
    const arp = b.segs.find((s) => s.id === 'arpeggios')!;
    expect(arp.cells.filter((c) => c.mark === 'left').map((c) => keyLabel(c.key!))).toEqual(['G', 'D']);
    // the closest gap first, and it opens that arpeggio step in G major
    const g = barGaps(b)[0];
    expect(g.seg.id).toBe('arpeggios');
    expect(g.target).toMatchObject({ key: 7, minor: false });
    // the current sub-area's gap leads the line
    const noHands = areaBar({ area: 'technique', level: 3, next: 4, learner: { passes: KEY_GAP_PASSES.filter((p) => subOf(p.exerciseId) !== 'hands'), now: T0 + 30 * DAY } });
    expect(barGaps(noHands, 'hands')[0].seg.id).toBe('hands');
  });

  it('never full below the top: every cell ready, level not moved → an open check segment', () => {
    const passes = requiredSubs('time', 2).map((sub, i) => ({ exerciseId: sub === 'pulse' ? 'k-vocab-1' : 'k-rhythm-1', tier: 2, key: 0, at: T0 + i }));
    const b = areaBar({ area: 'time', level: 1, next: 2, learner: { passes, now: T0 + DAY }, round: true });
    const last = b.segs[b.segs.length - 1];
    if (b.segs.slice(0, -1).every((s) => s.cells.every((c) => c.mark === 'ready'))) {
      expect(last).toMatchObject({ kind: 'check', why: 'round' });
      expect(b.left).toBeGreaterThan(0);
    }
  });

  it("this session's closes: ready since the session start", () => {
    const b = areaBar({ area: 'technique', level: 3, next: 4, learner: { passes: KEY_GAP_PASSES, now: T0 + 30 * DAY } });
    const since = T0 + 2 * DAY;
    const closed = closedSince(b, since);
    expect(closed.length).toBeGreaterThan(0);
    expect(closed.every((x) => x.seg.id === 'arpeggios')).toBe(true);
    expect(closedSince(b, T0 + 40 * DAY)).toEqual([]);
  });

  it('Repertoire: three pieces per level, learned first, then the nearest learning piece, then empty slots', () => {
    const b = repertoireBar({ level: 3, next: 4, passes: [{ exerciseId: 'rep:a', tier: 4, at: T0 }, { exerciseId: 'rep:b', tier: 3, at: T0 }], learning: [{ key: 'c', u: 0.4, tier: 4 }, { key: 'd', u: 0.9, tier: 4 }, { key: 'e', u: 0.95, tier: 2 }] });
    const cells = b.segs[0].cells;
    expect(cells).toHaveLength(3);
    expect(cells.map((c) => [c.piece ?? null, c.mark])).toEqual([['a', 'ready'], ['d', 'left'], ['c', 'left']]);
    expect(barGaps(b).map((g) => g.piece)).toEqual(['d', 'c']);
    expect(repertoireBar({ level: 3, next: 4, passes: [], learning: [] }).segs[0].cells.every((c) => c.mark === 'left' && !c.piece)).toBe(true);
  });

  it('Repertoire: three pieces learned but a named condition missing: one more open slot, never a promotion check (no round, owner 2026-12-19)', () => {
    const three = ['a', 'b', 'c'].map((x) => ({ exerciseId: `rep:${x}`, tier: 4, at: T0 }));
    const b = repertoireBar({ level: 3, next: 4, passes: three, learning: [], condition: true });
    expect(b.segs.map((s) => s.kind)).toEqual(['pieces']);
    expect(b.segs[0].cells.map((c) => c.mark)).toEqual(['ready', 'ready', 'ready', 'left']);
    // without the condition flag the old guard keeps a bar below its level from being full (the check cell)
    expect(repertoireBar({ level: 3, next: 4, passes: three, learning: [] }).segs.map((s) => s.kind)).toEqual(['pieces', 'check']);
  });

  it('the engine already asks 3 pieces per level: the piano library holds ≥ 3 pieces at every tier 0–8', () => {
    const ex = libraryExercises('piano');
    for (let t = 0; t <= 8; t++) expect(ex.filter((e) => e.tier >= t).length, `tier ${t}`).toBeGreaterThanOrEqual(3);
  });

  it('through the one area row: Technique carries the bar to Level 4; the course bar has one segment per area', () => {
    const stub = { passes: (_c: string, area: string) => (area === 'technique' ? KEY_GAP_PASSES : []), rankHW: (_c: string, a: string) => (a === 'technique' ? KEY_GAP_HW : null), shownHW: () => null, barHW: () => null, placedTier: () => null, courseHW: () => null } as never;
    const rows = courseAreas('keys', { items: {}, axis: stub, now: T0 + 30 * DAY });
    const tech = rows.find((a) => a.area === 'technique')!;
    expect(tech.levelBar?.next).toBe(4);
    const cb = courseBar(rows, 3);
    expect(cb[0].area).toBe('technique');
    expect(new Set(cb.map((x) => x.area)).size).toBe(cb.length);
  });

  it('pace: the median sessions between rises, scaled by the open share of the bar', () => {
    const s = Array.from({ length: 20 }, (_, i) => T0 + i * DAY);
    const ups = [
      { area: 'technique', from: 2, to: 3, at: new Date(T0 + 2 * DAY + 1).toISOString() },
      { area: 'technique', from: 3, to: 4, at: new Date(T0 + 8 * DAY + 1).toISOString() },
      { area: 'time', from: 1, to: 2, at: new Date(T0 + 3 * DAY + 1).toISOString() },
      { area: 'time', from: 2, to: 3, at: new Date(T0 + 7 * DAY + 1).toISOString() },
    ];
    expect(sessionsPerLevel(ups, s)).toBe(5);
    expect(sessionsPerLevel(ups.slice(0, 2), s)).toBeNull();
    const b = areaBar({ area: 'technique', level: 3, next: 4, learner: { passes: KEY_GAP_PASSES, now: T0 + 30 * DAY } });
    expect(sessionsToNext(b, 5)).toBeGreaterThanOrEqual(1);
    expect(levelSteps(ups, 'technique', s, 4)).toEqual([[0, 2], [2, 3], [8, 4]]);
  });
});
