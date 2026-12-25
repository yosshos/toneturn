// Walk 2026-12-20, finding 3: the Repertoire block opens a piece, étude or standard in progress at once, like every other
// block; the picker shows only when nothing is in progress.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { repertoireOpens } from '../src/engine/workout2';
import { daPlan } from '../src/ui/dailyPlan';

const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
const plan = (main: string, cur: { currentPiece?: string | null; currentTune?: { id: string; role: string } | null }) =>
  daPlan({ s: { courseStart: { keys: { report: 'well' } }, drillStart: {}, styleFocus: { keys: { main, also: [] } } } as unknown as Settings, ds, items: {}, course: 'keys', day: '2026-12-01', T: 30, reviewsDue: 0, view, midi: true, input: true, cover: {}, ...cur })!.blocks.find((b) => b.id === 'da-repertoire')!.target as { piece?: string; tune?: { id: string; role: string } };

describe('the Repertoire block and what is in progress', () => {
  it('the plan carries a piece, an étude or a standard in progress (every main style); nothing in progress = no target, the picker', () => {
    for (const main of ['jazz', 'classical', 'pop']) {
      expect(plan(main, { currentPiece: 'lib:minuet-g' }).piece, main).toBe('lib:minuet-g');
      expect(plan(main, { currentTune: { id: 'autumn-leaves', role: 'solo' } }).tune, main).toEqual({ id: 'autumn-leaves', role: 'solo' });
      const none = plan(main, {});
      expect(none.piece ?? none.tune, main).toBeUndefined();
    }
  });
  it('a run saved before the piece was chosen still opens it: the block takes the piece or tune in progress now', () => {
    expect(repertoireOpens({}, { piece: 'lib:minuet-g' })).toEqual({ piece: 'lib:minuet-g' });
    expect(repertoireOpens({}, { tune: { id: 'autumn-leaves', role: 'solo' } })).toEqual({ tune: { id: 'autumn-leaves', role: 'solo' } });
    expect(repertoireOpens({}, { piece: 'p', tune: { id: 't', role: 'r' } })).toEqual({ piece: 'p' });
    expect(repertoireOpens({ piece: 'own' }, { piece: 'later' })).toEqual({ piece: 'own' });
    expect(repertoireOpens({ tune: { id: 'a', role: 'solo' } }, { piece: 'later' })).toEqual({ tune: { id: 'a', role: 'solo' } });
  });
  it('nothing in progress: the picker (empty pick)', () => {
    expect(repertoireOpens({}, null)).toEqual({});
    expect(repertoireOpens({}, {})).toEqual({});
  });
  it('App opens the block through that one rule, today\'s easy song at Level 0, and the picker only for the empty pick', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/repResolved = \(t: RepPick\): RepPick => repertoireOpens\(t, repTarget\)/);
    expect(app).toMatch(/if \(repNow && !repNow\.piece\) \{\s+if \(repNow\.tune\) return startRepTune\(repNow\.tune\.id, repNow\.tune\.role, b\.id\);\s+\/\/[^\n]*easy song[^\n]*\s+if \(b\.target\.kind === 'improv' && b\.target\.song && runTargetBlock\(b\)\) return;\s+return setRepPick\(\{ block: b\.id \}\);/);
    expect(app).toMatch(/engineArgNext\.current = repNow\?\.piece \?\? b\.target\.piece \?\? null/);
  });
});
