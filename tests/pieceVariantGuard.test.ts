// SPEC-LEVELS-BY-COMBINATION §6.1 / §6.7, test P1 (the engine side) and the v14 badges F24 / F25 made earnable: a variant
// take — the section with its value laid on, played and graded by the shared take engine (analyzeTake → the axis graders),
// written by ladder.ts applyTake to its own `pv:` record — never writes a piece state, a `rep:` / `xfer:` record or a
// Repertoire credit; a clean one earns "First Variant", and a swing feel on a classical piece "Swing Feel Study".
import { afterEach, describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { setPieceStyles } from '../src/engine/badgeCatalog';
import { creditOf } from '../src/engine/credit';
import { achieved } from '../src/engine/drills/achievement';
import { pieceVariantOffer, variantDrill, type VariantPiece } from '../src/engine/piece/pieceVariants';
import { earnedOf, keysOf } from './badgeV14Fixtures';

afterEach(() => setPieceStyles(() => undefined));

const AT = '2026-12-15T10:00:00.000Z';
/** Every written note on time (the take engine's own expected times: the swing laid on), held 90 % of its length. */
function playClean(d: Drill, bpm: number): PlayedNote[] {
  const ns = [...d.notes].sort((a, b) => a.beat - b.beat);
  return ns.map((n) => {
    const on = expTimeMs(d, n.beat, bpm);
    const end = expTimeMs(d, n.beat + n.dur, bpm);
    return { pitch: n.pitch, on, off: on + (end - on) * 0.9, vel: n.hand === 'R' ? 70 : 52 };
  });
}

async function minuet(): Promise<VariantPiece> {
  const item = libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!;
  const p = await loadLibraryPiece(item);
  return { key: item.id, piece: p, style: item.style, timing: item.timing, technique: item.technique, learned: true, target: 112, learnedBpm: 112 };
}

describe('P1 a variant take writes only its own pv: record', () => {
  it('the swing feel take on the Minuet: graded per axis, recorded under pv:, clean → F24 and F25 earned', async () => {
    const vp = await minuet();
    const offer = pieceVariantOffer(vp, { W: { subdivision: 1, articulation: 2, dynamics: 2, balance: 2, pulse: 2 }, items: {}, mic: false, midi: true, now: Date.parse(AT) }).find((o) => o.id === 'V-swing')!;
    expect(offer.bpm).toBe(66);
    const d = variantDrill(vp, offer)!;
    const m = analyzeTake(d, offer.bpm, playClean(d, offer.bpm));
    expect(m.axes?.find((v) => v.axis === 'swing')?.ok).toBe(true);
    expect(m.verdict).toBe('clean');
    const lad = applyTake(newItem(d), m, offer.bpm, AT);
    const st = lad.state;
    expect(st.itemId).toBe('pv:minuet-g-anh114#b1-8:x-swing-triplet');
    expect(st.family).toBe('pv');
    expect(st.firstClean?.at).toBe(AT);
    // the badges read the record as the app stores it (progress.drillItems[pv:…])
    setPieceStyles((id) => (id === 'minuet-g-anh114' ? 'classical' : undefined));
    expect(keysOf([st])).toEqual(expect.arrayContaining(['F24', 'F25']));
    expect(earnedOf([st], 'F24')?.at).toBe(AT);
  });
  it('a take that misses the swing writes no first clean take: no badge', async () => {
    const vp = await minuet();
    const offer = pieceVariantOffer(vp, { W: { subdivision: 1, articulation: 2, dynamics: 2, balance: 2, pulse: 2 }, items: {}, mic: false, midi: true, now: Date.parse(AT) }).find((o) => o.id === 'V-swing')!;
    const d = variantDrill(vp, offer)!;
    // played straight: the long 8ths at half the beat
    const straight: Drill = { ...d, spec: { ...d.spec, swing: false }, swingRatio: undefined };
    const m = analyzeTake(d, offer.bpm, playClean(straight, offer.bpm));
    expect(m.axes?.find((v) => v.axis === 'swing')?.ok).toBe(false);
    const st = applyTake(newItem(d), m, offer.bpm, AT).state;
    expect(st.firstClean).toBeUndefined();
    setPieceStyles(() => 'classical');
    expect(keysOf([st])).not.toContain('F24');
  });
  it('M18: a pv: take credits only the met axes’ cells, never the piece', () => {
    const cr = creditOf({ module: 'piece-coach', course: 'keys', family: 'pv', key: 0, at: AT, clean: true, timed: true, role: 'prepared', notes: 40, src: 'midi', ax: [{ axis: 'swing', value: 'triplet', ok: true, n: 1, k: 1 }] } as Parameters<typeof creditOf>[0]);
    expect(cr.some((c) => c.kind === 'piece' || c.kind === 'drill-pass')).toBe(false);
    expect(cr.find((c) => c.kind === 'axis-cell')).toMatchObject({ area: 'time', sub: 'subdivision', axis: 'swing' });
  });
  it('M14: a drill never pools a pv: record, and a pv: record never pools a drill', () => {
    const pv = { ...newItem({ itemId: 'pv:x#b1-8:x-artic-staccato', spec: { family: 'pv', key: 0, hands: 'R' }, notes: [], beats: 4, startBpm: 60 } as unknown as Drill), cleanBpm: 100, takes: 3, history: [{ at: AT, bpm: 100, cv: 0 }] };
    const d = { itemId: 'scales:scale:0:R:o1:x-artic-staccato', spec: { family: 'scales', kind: 'scale', key: 0, hands: 'R' }, notes: [{ pitch: 60, beat: 0, dur: 1, hand: 'R' }], beats: 4, startBpm: 60, goal: {} } as unknown as Drill;
    const a = achieved({ [pv.itemId]: pv }, d);
    expect(a.keyBest + a.otherBest).toBe(0);
  });
});
