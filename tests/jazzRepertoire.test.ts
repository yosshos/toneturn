// Owner 2026-12-20: a jazz-only learner gets a Repertoire (standards) block in the daily plan from Level 1, about a fifth of the
// minutes; at Level 0 the block is an easy song (owner 2026-12-24); the classical column and a learner with a classical track are not gated.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { AREA_MAP } from '../src/engine/areaMap';
import { axesOf } from '../src/engine/dailyAllocation';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { daPlan } from '../src/ui/dailyPlan';

const view = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null } as unknown as PathView;
type Block = { id: string; minutes?: number; m?: number; target: { kind: string; mode?: string } };
/** `report` is the course self-report: 'new' = Level 0 (matrix tier 0), 'bit' = Level 2. */
const planOf = (report: 'new' | 'bit', focus: { main: string; also: string[] }, T: number) => {
  const s = { courseStart: { keys: { report } }, drillStart: {}, styleFocus: { keys: focus } } as unknown as Settings;
  const p = daPlan({ s, ds: { instrument: 'piano', keyOrder: 'fifths-up' } as never, items: {}, course: 'keys', day: '2026-11-30', T, reviewsDue: 0, view, midi: true, input: true, cover: {} } as never) as { blocks: Block[] } | null;
  const blocks = p?.blocks ?? [];
  const rep = blocks.find((b) => b.id === 'da-repertoire');
  const min = (b: Block) => b.minutes ?? b.m ?? 0;
  return { rep, repMin: rep ? min(rep) : 0, total: blocks.reduce((n, b) => n + min(b), 0) };
};

describe('the jazz column has a Repertoire share (owner 2026-12-20)', () => {
  it('the jazz column still totals 100 (the classical column is unchanged: 98 since the Etudes fold)', () => {
    const rows = AREA_MAP.keys;
    expect(rows.reduce((n, a) => n + (a.da.share.jazz ?? 0), 0)).toBe(100);
    expect(rows.reduce((n, a) => n + (a.da.share.classical ?? 0), 0)).toBe(98);
    expect(rows.find((a) => a.id === 'repertoire')!.da.share).toMatchObject({ jazz: 15, classical: 28 });
  });
  it('a jazz-only learner plans Repertoire; the classical share is the one it was', () => {
    expect(axesOf('keys', ['jazz']).find((a) => a.id === 'repertoire')!.share).toBe(15);
    expect(axesOf('keys', ['classical']).find((a) => a.id === 'repertoire')!.share).toBe(28);
    expect(axesOf('keys', ['jazz', 'classical']).find((a) => a.id === 'repertoire')!.share).toBeCloseTo(21.5);
  });
});

describe('the daily plan: Repertoire for a jazz-only learner: an easy song at Level 0 (owner 2026-12-24), a standard from Level 1', () => {
  for (const T of [20, 40, 60]) {
    it(`${T} min: an easy song at Level 0, a standards block of about 20 % at Level 1+`, () => {
      expect(planOf('new', { main: 'jazz', also: [] }, T).rep?.target).toMatchObject({ kind: 'improv', mode: 'repertoire', song: { part: 'melody' } });
      const l1 = planOf('bit', { main: 'jazz', also: [] }, T);
      expect(l1.rep).toBeDefined();
      // the block opens the standard in progress or the picker (no piece, no tune: the picker)
      expect(l1.rep!.target).toMatchObject({ kind: 'improv', mode: 'repertoire' });
      expect(l1.rep!.target).not.toHaveProperty('song');
      expect(l1.repMin / l1.total).toBeGreaterThanOrEqual(0.15);
      expect(l1.repMin / l1.total).toBeLessThanOrEqual(0.25);
    });
    it(`${T} min: a learner with a classical track keeps the block at Level 0 (not gated)`, () => {
      expect(planOf('new', { main: 'classical', also: [] }, T).rep).toBeDefined();
      expect(planOf('new', { main: 'jazz', also: ['classical'] }, T).rep).toBeDefined();
    });
  }
});
