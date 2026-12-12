// SPEC-REPERTOIRE-READING §2.9 (b), P4: clean passages inside piece runs as transfer records, with the caps
// (rr-transfer-cap, §7.1): one cell per family per tier, 0.5 of a drill pass, never alone at a tier, never alone a rank.
//   TZ=UTC npx vitest run tests/techTransfer.test.ts
import { describe, expect, it } from 'vitest';
import { passageTier, passageTransfers, xferFamily, xferId, XFER_WEIGHT, type PassageTake } from '../src/engine/library/transfer';
import { axisRankStageA, mergePassRecords, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { rateTier, type Figure } from '../src/engine/piece/passageFigures';
import { axisOfFamily } from '../src/engine/axes';
import { techSubOf } from '../src/engine/techniqueAreas';
import { transferPasses, type RepPieceLike } from '../src/engine/repertoireArea';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import type { PlanState, RepLog } from '../src/engine/piece/coach';

const fig = (o: Partial<Figure> = {}): Figure => ({ from: 0, to: 3, hand: 'L', tag: 'alberti', family: 'accomp', nps: 3.33, key: 0, minor: false, tier: 3, conf: 1, ...o });
const take = (o: Partial<PassageTake> = {}): PassageTake => ({ at: '2026-12-01T10:00:00Z', from: 0, to: 7, u: 1, clean: true, ...o });

describe('passageTransfers: a clean passage inside a clean run', () => {
  it('gives one record of its family at the tier its played speed reaches, in its key', () => {
    const r = passageTransfers([fig({ key: 7 })], [take()]);
    expect(r).toEqual([{ exerciseId: 'xfer:accomp:4', tier: rateTier(3.33, 'piano') /* 3.33 n/s = Level 4 on the ABRSM table (was 3), CALIBRATION-PIANO-GRADES */, key: 7, at: Date.parse('2026-12-01T10:00:00Z'), transfer: true, src: 'piece', hand: 'L' /* the figure's hand (per-hand tracking) */ }]);
  });
  it('slower takes reach a lower tier (rate figures by the drills’ own speed table)', () => {
    expect(passageTransfers([fig()], [take({ u: 0.6 })])[0].tier).toBe(rateTier(3.33 * 0.6, 'piano'));
    expect(passageTier(fig({ tag: 'arpeggios', family: 'arpeggios', nps: 5 }), 1, 'piano')).toBe(rateTier(5, 'piano', 0.78));
  });
  it('nothing from an unclean run, a run that does not cover the span, or a slip inside the span', () => {
    expect(passageTransfers([fig()], [take({ clean: false })])).toEqual([]);
    expect(passageTransfers([fig({ from: 2, to: 9 })], [take()])).toEqual([]);
    expect(passageTransfers([fig()], [take({ be: { 2: 1 } })])).toEqual([]);
    // a slip outside the span does not matter
    expect(passageTransfers([fig()], [take({ be: { 6: 2 } })])).toHaveLength(1);
  });
  it('shape figures: the window tier less the model’s drop at u; none below the model’s floor', () => {
    const oct = fig({ tag: 'octaves', family: 'advanced', tier: 5, nps: 2 });
    expect(passageTier(oct, 1, 'piano')).toBe(5);
    expect(passageTier(oct, 0.7, 'piano', () => 1.4)).toBe(3);
    expect(passageTier(oct, 0.3, 'piano', () => null)).toBeNull();
    expect(passageTier(oct, 0.7, 'piano')).toBeNull();
  });
  it('one record per (family, tier, key): the earliest of many clean runs', () => {
    const r = passageTransfers([fig()], [take({ at: '2026-12-03T10:00:00Z' }), take({ at: '2026-12-02T10:00:00Z' }), take({ at: '2026-12-04T10:00:00Z' })]);
    expect(r).toHaveLength(1);
    expect(r[0].at).toBe(Date.parse('2026-12-02T10:00:00Z'));
  });
});

describe('rr-transfer-cap (§7.1): 20 Alberti pieces give ≤ 1 transfer cell per tier; a transfer cell alone never makes a rank', () => {
  it('20 Alberti sonatinas → one exercise id per tier', () => {
    const all: AxisPass[] = [];
    for (let i = 0; i < 20; i++) all.push(...passageTransfers([fig({ key: (i * 7) % 12, nps: 3.33 + (i % 3) * 0.1 })], [take({ at: `2026-11-${String(i + 1).padStart(2, '0')}T10:00:00Z` })]));
    const merged = mergePassRecords([], all);
    const byTier = new Map<number, Set<string>>();
    for (const p of merged) byTier.set(p.tier, (byTier.get(p.tier) ?? new Set()).add(p.exerciseId));
    for (const ids of byTier.values()) expect(ids.size).toBe(1);
    expect(merged.every((p) => (p as AxisPass).transfer)).toBe(true);
  });
  const ex = (n: number, tier = 1): AxisExercise[] => Array.from({ length: n }, (_, i) => ({ id: `solo-${i + 1}`, tier, available: true, keys: 12 }));
  const drill = (id: string, key: number, tier = 1): AxisPass => ({ exerciseId: id, tier, key, at: 1 });
  const xfer = (fam: string, key: number, tier = 1): AxisPass => ({ exerciseId: xferId(fam, tier), tier, key, at: 2, transfer: true, src: 'piece' });
  const rank = (passes: AxisPass[]) => axisRankStageA({ exercises: ex(4), passes, rankHW: null, placedTier: null, courseTop: 8, started: true }).rank;
  it('transfer cells alone: no rank, whatever their number of families and keys', () => {
    expect(rank([xfer('accomp', 0), xfer('accomp', 7), xfer('scales', 0), xfer('fingers', 5), xfer('advanced', 2), xfer('k-indep', 9)])).toBeNull();
  });
  it('a transfer cell counts half a drill pass: 2 drills + 1 cell is short of 3; 2 drills + 2 families is 3', () => {
    expect(XFER_WEIGHT).toBe(0.5);
    expect(rank([drill('solo-1', 0), drill('solo-2', 7)])).toBeNull();
    expect(rank([drill('solo-1', 0), drill('solo-2', 7), xfer('accomp', 0)])).toBeNull();
    expect(rank([drill('solo-1', 0), drill('solo-2', 7), xfer('accomp', 0), xfer('control', 5)])).toBe(1);
    expect(rank([drill('solo-1', 0), drill('solo-2', 7), drill('solo-3', 5)])).toBe(1);
  });
  it('the bar never shows half an exercise', () => {
    const core = axisRankStageA({ exercises: ex(4), passes: [drill('solo-1', 0), xfer('accomp', 7)], rankHW: null, placedTier: null, courseTop: 8, started: true });
    if (core.bar) expect(Number.isInteger(core.bar.have)).toBe(true);
  });
});

describe('transfer records sit on the tag’s own axis', () => {
  it('Alberti → Solo piano, voicing → Touch, scales / independence → Technique sub-areas', () => {
    expect(axisOfFamily('keys', 'accomp')).toBe('solo');
    expect(axisOfFamily('keys', 'control')).toBe('touch');
    expect(axisOfFamily('keys', 'scales')).toBe('technique');
    expect(xferFamily('xfer:k-indep:4')).toBe('k-indep');
    expect(techSubOf('keys', 'xfer:scales:3')).toBe('scales');
    expect(techSubOf('keys', 'xfer:arpeggios:3')).toBe('arpeggios');
    expect(techSubOf('keys', 'xfer:advanced:5')).toBe('independence');
    expect(techSubOf('keys', 'xfer:k-indep:2')).toBe('independence');
  });
});

describe('transferPasses: a learner’s library piece (Mozart K. 545 i, the generated table)', () => {
  const facts = PIECE_FACTS['mozart-545-i'];
  const run = (o: Partial<RepLog>): RepLog => ({ at: '2026-12-05T09:00:00Z', chunk: 'all', tempo: 100, acc: 0.99, clean: true, from: 0, to: (facts?.b ?? 1) - 1, u: 1, stops: 0, restarts: 0, ...o });
  const sp = (log: RepLog[]): RepPieceLike => ({ id: 'lib:mozart-545-i', libId: 'mozart-545-i', plan: { target: 100, chunks: [], order: [], log, fullRuns: [], done: false } as unknown as PlanState });
  it('a clean full run credits its Alberti bass (Solo piano) and its scales (Technique)', () => {
    if (!facts) return;
    const r = transferPasses('keys', [sp([run({})])]);
    const fams = new Set(r.map((p) => xferFamily(p.exerciseId)));
    expect(fams.has('accomp')).toBe(true);
    expect(fams.has('scales')).toBe(true);
    expect(r.every((p) => p.transfer && p.src === 'piece')).toBe(true);
  });
  it('a run with a stop, a first contact or a section that misses the figures credits nothing', () => {
    if (!facts) return;
    expect(transferPasses('keys', [sp([run({ stops: 1 })])])).toEqual([]);
    expect(transferPasses('keys', [sp([run({ fc: true })])])).toEqual([]);
    expect(transferPasses('keys', [sp([run({ clean: false })])])).toEqual([]);
  });
  it('another course reads none of it', () => {
    if (!facts) return;
    expect(transferPasses('guitar', [sp([run({})])])).toEqual([]);
  });
});
