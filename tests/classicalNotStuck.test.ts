// Owner 2026-12-25: shells, swing, odd metres as comping and other jazz steps left the shared core. A classical-only player who has passed
// everything he is offered up to a level is never held by a sub-area whose only steps at that level are jazz (Odd meters at 7 and 8), and
// the jazz steps he passed before still count.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { courseView, subAskedAt } from '../src/engine/progressView';
import { contentTier } from '../src/engine/contentTier';
import { firstLevelOf, scopeOf, STEP_SUB, SUB_AREAS, type SubId } from '../src/engine/subAreas';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { itemInTrack, itemTrack, offeredInTrack, stepInTracks } from '../src/engine/tracks';
import { MOVED_TAGS } from '../src/engine/styles';
import type { AxisPass } from '../src/engine/axisRank';

const NOW = Date.UTC(2026, 11, 25, 9);
const DRILL = ['technique', 'touch', 'time', 'harmony', 'solo'];
const his = (id: string) => stepInTracks(id, ['classical']) && offeredInTrack(id, 'classical');
/** Passes of these steps in every key, both hands, each on its own day. */
const passed = (ids: string[]): AxisPass[] => ids.flatMap((id, i) => Array.from({ length: 12 }, (_, key) => ({ exerciseId: id, tier: contentTier(id)!, key, at: NOW - (i % 60 + 2) * 86_400_000, hand: 'RL' as const })));
describe('a classical-only player is not stuck', () => {
  it('a level of a sub-area asks him for it only where he is offered a step there (Odd meters at 7 and 8: none); a jazz player is asked', () => {
    expect([7, 8].map((t) => subAskedAt('oddmeter', t, 'classical'))).toEqual([false, false]);
    expect([7, 8].map((t) => subAskedAt('oddmeter', t, 'jazz'))).toEqual([true, true]);
    for (const s of SUB_AREAS.filter((x) => DRILL.includes(x.area) && x.gates))
      for (let t = 0; t <= 8; t++) expect(subAskedAt(s.id as SubId, t, 'classical'), `${s.id} ${t}`).toBe(stepsOfSub(s.id as SubId, t).some(his));
  });
  it('the cells with none of his steps are known, and only these', () => {
    const empty: string[] = [];
    for (const s of SUB_AREAS.filter((x) => DRILL.includes(x.area) && x.gates)) {
      const f = firstLevelOf(s.id as SubId, 'classical');
      if (f === null) continue;
      for (let L = Math.max(1, f); L <= 8; L++) if (stepsOfSub(s.id as SubId, L).length > 0 && !stepsOfSub(s.id as SubId, L).some(his)) empty.push(`${s.id} ${L}`);
    }
    expect(empty).toEqual(['oddmeter 7', 'oddmeter 8']);
  });
  it('a pass he had before the change counts: every step that moved sits in a sub-area shared at its level', () => {
    for (const id of ['arpeggios-7', 'k-sharm-65', 'k-sharm-66', 'k-sharm-71', 'k-sharm-72', 'k-sharm-74', 'voicings-3', 'k-gospel-12', 'k-vocab-1', 'k-vocab-10', 'k-indep-13', 'k-odd-1', 'k-odd-7']) {
      expect(scopeOf(STEP_SUB[id] as SubId, contentTier(id)!), id).toBe('S');
      expect(itemInTrack(id, 'classical'), id).toBe(true);
    }
  });
  it('voicings-18 (rootless, Level 3: a per-track sub-area) is jazz; a pass from before the change counts for him, a later one does not', () => {
    const { until } = MOVED_TAGS['voicings-18'];
    expect(his('voicings-18')).toBe(false);
    expect(itemTrack('voicings-18')).toBe('jazz');
    expect(itemInTrack('voicings-18', 'classical')).toBe(false);
    expect(itemInTrack('voicings-18', 'classical', until - 1)).toBe(true);
    expect(itemInTrack('voicings-18', 'classical', until)).toBe(false);
    for (const at of [undefined, until - 1, until]) expect(itemInTrack('voicings-18', 'jazz', at)).toBe(true);
    // his Harmony at Level 2, working toward 3: voicings-18 played in every key covers Building's Level 3 keys only when played before
    const keysCovered = (at: number) => {
      const ps = passed(['voicings-18']).map((p, i) => ({ ...p, at: at + i }));
      const stub = { passes: (_c: string, a: string) => (a === 'harmony' ? ps : []), rankHW: () => 2, shownHW: () => 2, barHW: () => null, placedTier: () => null, courseHW: () => null } as never;
      const h = courseView('keys', { items: {}, axis: stub, track: 'classical', now: until + 86_400_000 } as never).areas.find((a) => a.area === 'harmony')!;
      return (h.levelBar?.segs.find((s) => s.sub === 'build')?.cells ?? []).filter((c) => c.mark !== 'left').length;
    };
    expect(keysCovered(until - 86_400_000 * 2)).toBeGreaterThan(0);
    expect(keysCovered(until + 1000)).toBe(0);
  });
});
