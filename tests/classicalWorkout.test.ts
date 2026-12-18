// The daily workout's Repertoire block offers the learner's current classical-library piece (through the offer gate).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { daPlan } from '../src/ui/dailyPlan';
import { repStateOf } from '../src/engine/piece/repState';
import { repCtxOf, transferPasses } from '../src/engine/repertoireArea';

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

/** SPEC-ETUDES §4.2: the étude's Technique credit is the passage transfer only (`xfer:` cells, transferPasses), and its
 *  "learned" is the one-performance rule (repStateOf): one clean whole run, not two runs on two days (the old étude layer,
 *  etudeTransfers, is gone). */
const etudePlan = (u: number) => ({ target: 100, backward: false, chunks: [{ id: 'all', from: 0, to: 23 }], order: ['all'], day: '2026-12-01', done: false, log: [{ at: '2026-12-01T10:00:00.000Z', chunk: 'all', tempo: 100 * u, u, acc: 1, clean: true, from: 0, to: 23 }] }) as never;
describe('an étude feeds Technique through the passage transfer only', () => {
  it('one clean whole run learns the étude (no second day); its Technique records are xfer: cells only', () => {
    const sp = { id: 'lib:la-candeur', libId: 'la-candeur', plan: etudePlan(1) };
    expect(repStateOf(sp.plan, repCtxOf(sp)).u).toBe(1);
    expect(repStateOf(sp.plan, repCtxOf(sp)).state).not.toBe('learning');
    for (const x of transferPasses('keys', [sp])) expect(x.exerciseId.startsWith('xfer:')).toBe(true);
  });
});
