// Owner 2026-12-22: Clementi op. 36 no. 1 i played clean at ♩113, and the piece still showed the target ♩156. The library
// target became ♩120 (content/library/mutopia.ts), but the plan stored on the device kept the target it was opened with:
// only a plan on the converter's ♩60 was retargeted, and only on the piece screen. A stored LIBRARY piece's plan follows
// the current library target on read (storage/pieceStore.ts loadPieces → coach.ts retarget), so every surface (the piece
// screen, the lists, the repertoire credit, the synced copy) reads the one target, and the past run is re-read against it.
import { describe, expect, it } from 'vitest';
import { initPlan, retarget, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { standingOf } from '../src/engine/piece/continue';
import { repStateOf } from '../src/engine/piece/repState';
import { repCtxOf } from '../src/engine/repertoireArea';
import { libraryItem } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { _resetScoreCache, _setStoredRows, loadPieces, type StoredPiece } from '../src/storage/pieceStore';
import type { Piece } from '../src/engine/piece/score';

const LIB = 'clementi-36-1-i';
const P = {
  title: 'Sonatina',
  tempo: 156,
  bars: Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4 })),
  notes: Array.from({ length: 32 }, (_, i) => ({ midi: 48 + (i % 24), start: i, dur: 1, hand: 'R', bar: Math.floor(i / 4) })),
} as unknown as Piece;
const day = '2026-12-22';
// his run: the whole piece, clean, continuous, at ♩113 with 96% of the notes, logged against the old target ♩156
const run = { at: `${day}T08:00:00.000Z`, chunk: 'j0-7', tempo: 113, acc: 0.96, clean: true, from: 0, to: 7, stops: 0, cold: true, u: Math.round((113 / 156) * 1000) / 1000 };
const plan156 = (log: object[], extra: Partial<PlanState> = {}): PlanState => ({ ...adoptBalanced({ ...initPlan(P, { target: 156 }, day), log: log as never }, P, `piece:lib:${LIB}`), ...extra });
const row = (id: string, plan: PlanState, more: Partial<StoredPiece> = {}) => ({ id, libId: LIB, piece: P, plan, addedAt: `${day}T07:00:00Z`, minutes: {}, ...more }) as StoredPiece;

describe('a stored library piece follows the current library target on read', () => {
  it('the library target of clementi-36-1-i is ♩120', () => {
    expect(libraryTarget(libraryItem(LIB)!, P)).toBe(120);
  });

  it('a plan stored at ♩156 reads at ♩120; its past run is re-read (no replay), the piece is not learned (♩113 < ♩120)', async () => {
    _resetScoreCache();
    const before = plan156([run]);
    const sp0 = row(`lib:${LIB}`, before);
    // before the fix: the run counted at 113/156 = 72% of the tempo, 0.96 × 0.724 = 0.695 < CREDIT_LESS: no credit
    expect(repStateOf(before, repCtxOf(sp0)).tier).toBeNull();
    await _setStoredRows([sp0]);
    const sp = (await loadPieces()).find((x) => x.id === sp0.id)!;
    expect(sp.plan.target).toBe(120);
    expect(sp.plan.done).toBe(false);
    // the logged run keeps its ♩ and its share is now of ♩120
    expect(sp.plan.log[0].tempo).toBe(113);
    expect(sp.plan.log[0].u).toBeCloseTo(113 / 120, 2);
    // rule B: 0.96 × 0.942 = 0.904 ≥ CREDIT_FULL: the piece's full level, at once
    const st = repStateOf(sp.plan, repCtxOf(sp));
    expect(st.tier).not.toBeNull();
    expect(st.tier).toBe(repCtxOf(sp).level);
    expect(standingOf(sp).status).toBe('progress');
    // stored: a second read changes nothing (the share is not scaled twice)
    const again = (await loadPieces()).find((x) => x.id === sp0.id)!;
    expect(again.plan.target).toBe(120);
    expect(again.plan.log[0].u).toBe(sp.plan.log[0].u);
  });

  it('a learned plan keeps its learned status and follows the new target', async () => {
    _resetScoreCache();
    const done = plan156([{ ...run, tempo: 156, acc: 1, u: 1, full: day }], { done: true, maint: { step: 0, due: '2026-12-25', runs: 0, off: true } });
    await _setStoredRows([row(`lib:${LIB}`, done)]);
    const sp = (await loadPieces())[0];
    expect(sp.plan.target).toBe(120);
    expect(sp.plan.done).toBe(true);
    expect(standingOf(sp).status).toBe('learned');
    expect(repStateOf(sp.plan, repCtxOf(sp)).state).not.toBe('learning');
  });

  it('uploads and a teacher’s assigned section keep their own target', async () => {
    _resetScoreCache();
    const up = { ...row('own-1', plan156([run])), libId: undefined, origin: 'import' as const };
    const assigned = row('teach-1', plan156([run]), { libId: undefined, assigned: { id: 'a', scoreId: 's', from: 0, to: 7 } });
    await _setStoredRows([up, assigned]);
    const ps = await loadPieces();
    expect(ps.find((x) => x.id === 'own-1')!.plan.target).toBe(156);
    expect(ps.find((x) => x.id === 'teach-1')!.plan.target).toBe(156);
  });

  it('retarget keeps every logged ♩ and moves the logged shares to the new target', () => {
    const s = plan156([run]);
    const r = retarget(s, 120);
    expect(r.log[0].tempo).toBe(113);
    expect(r.log[0].u).toBeCloseTo(113 / 120, 2);
    expect(retarget(r, 120)).toBe(r);
  });
});
