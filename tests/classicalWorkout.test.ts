// The daily workout's Repertoire block offers the learner's current classical-library piece (through the offer gate).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { daPlan } from '../src/ui/dailyPlan';
import { etudeTransfers, transferOf } from '../src/engine/library/transfer';
import { LIBRARY_ALL as LIBRARY } from '../src/content/classicalLibrary';

const DAY = '2026-12-01';
const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
const settings = (main: string) => ({ courseStart: { keys: { report: 'well' } }, drillStart: {}, styleFocus: { keys: { main, also: [] } } }) as unknown as Settings;
const plan = (main: string, currentPiece: string | null, T = 60) => daPlan({ s: settings(main), ds, items: {}, course: 'keys', day: DAY, T, reviewsDue: 0, view, midi: true, input: true, cover: {}, currentPiece });

describe('the Repertoire block and the current piece', () => {
  it('with classical as the main style the Repertoire block opens the current library piece', () => {
    const p = plan('classical', 'lib:minuet-g')!;
    const rep = p.blocks.find((b) => b.id === 'da-repertoire');
    expect(rep).toBeTruthy();
    expect(rep!.target).toMatchObject({ kind: 'improv', mode: 'repertoire', piece: 'lib:minuet-g' });
  });
  it('without a current piece the block stays the plain Repertoire block', () => {
    const rep = plan('classical', null)!.blocks.find((b) => b.id === 'da-repertoire');
    expect(rep).toBeTruthy();
    expect((rep!.target as { piece?: string }).piece).toBeUndefined();
  });
});

describe('études count as transfer for their technique family', () => {
  it('a clean full run of an étude at tempo is a transfer record of its family; a piece is not', () => {
    const xs = etudeTransfers(
      [
        { libId: 'la-candeur', plan: { fullRuns: ['2026-12-01'], done: false } },
        { libId: 'minuet-g', plan: { fullRuns: ['2026-12-01'], done: false } },
        { libId: 'la-candeur-x', plan: { fullRuns: ['2026-12-01'], done: false } },
        { plan: { fullRuns: ['2026-12-01'], done: true } },
      ],
      LIBRARY,
    );
    expect(xs).toEqual([{ family: 'arpeggios', etude: 'la-candeur', days: ['2026-12-01'], learned: false }]);
    expect(transferOf(xs, 'arpeggios')).toHaveLength(1);
    expect(transferOf(xs, 'scales')).toHaveLength(0);
    expect(etudeTransfers([{ libId: 'la-candeur', plan: { fullRuns: [], done: false } }], LIBRARY)).toEqual([]);
  });
});
