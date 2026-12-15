// SPEC-LEVELS-BY-COMBINATION §6.2–§6.7, test P3 (+ the P1 guards that live in the engine): the soundness filter on the
// real library, the offer order, the owner's Minuet example ("swing feel · ♩66 start"), the record ids and the history.
import { describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import type { Piece } from '../src/engine/piece/score';
import type { ItemState } from '../src/engine/drills/types';
import type { LibraryItem } from '../src/engine/library/schema';
import { materialOf, pieceVariantOffer, playedVariants, pvId, pvPrefix, sectionDrill, variantCandidates, variantDrill, variantHow, variantSection, variantShort, type VariantLearner, type VariantPiece } from '../src/engine/piece/pieceVariants';
import { exprMark, parseExpr } from '../src/engine/drills/expr';

const lib = (id: string): LibraryItem => libraryFor('piano').find((x) => x.id === id)!;
const load = async (id: string): Promise<{ item: LibraryItem; p: Piece }> => {
  const item = lib(id);
  return { item, p: await loadLibraryPiece(item) };
};
const vpOf = (item: LibraryItem, p: Piece, o: Partial<VariantPiece> = {}): VariantPiece => ({ key: item.id, piece: p, style: item.style, timing: item.timing, technique: item.technique, learned: true, target: 112, learnedBpm: 112, ...o });
/** A learner at Level `w` in every Touch and Time sub-area (no records). */
const learner = (w: number, o: Partial<VariantLearner> = {}): VariantLearner => ({ W: { dynamics: w, articulation: w, balance: w, pedal: w, pulse: w, subdivision: w }, items: {}, mic: false, midi: true, now: Date.parse('2026-12-15T10:00:00Z'), ...o });
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

const H = (at: string, bpm: number) => ({ at, bpm, cv: 0 });
const rec = (id: string, o: Partial<ItemState>): ItemState => ({ itemId: id, family: id.split(':')[0], key: 0, hands: 'RL', cleanBpm: 0, goalBpm: 0, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: '2026-12-10T10:00:00Z', history: [], passLog: [], ...o }) as ItemState;

describe('P3 the soundness filter on the real library', () => {
  it('Minuet in G: swing as a feel exercise, no sparse click (3/4)', async () => {
    const { item, p } = await load('minuet-g-anh114');
    const { cands, refused } = variantCandidates(vpOf(item, p), learner(6));
    const sw = cands.find((c) => c.id === 'V-swing')!;
    expect(sw).toBeTruthy();
    expect(sw.feel).toBe(true);
    expect(sw.credits).toEqual(['subdivision']);
    expect(ids(cands)).not.toContain('V-click');
    expect(refused.find((r) => r.id === 'V-click')?.why).toBe('material');
    // the score's own marks never refuse a variant (§6.1 rule 4): staccato over the written minuet is offered
    expect(ids(cands)).toContain('V-stac');
    // no pedal variant (not built in the shared engine; never offered)
    expect(cands.some((c) => c.combo.some((v) => v.axis === 'pedal'))).toBe(false);
    // V-behind: a classical piece has no feel
    expect(refused.find((r) => r.id === 'V-behind')?.why).toBe('feel');
  });
  it('Für Elise: no swing (16ths in 3/8)', async () => {
    const { item, p } = await load('fur-elise-full');
    const { cands } = variantCandidates(vpOf(item, p, { target: 66, learnedBpm: 66 }), learner(6));
    expect(ids(cands)).not.toContain('V-swing');
  });
  it('a chorale: swing only by the rule (8th pairs on ≥ 3 beats in one hand), never by its style label', async () => {
    const { item, p } = await load('bach-chorale-001');
    const { cands } = variantCandidates(vpOf(item, p, { target: 60, learnedBpm: 60 }), learner(6));
    const sec = variantSection(p);
    const m = materialOf(sectionDrill(p, item.id, sec.from, sec.to, 60));
    expect(ids(cands).includes('V-swing')).toBe(m.eighthPairs);
  });
  it('a flexible (rubato) piece takes no time variant', async () => {
    const { item, p } = await load('minuet-g-anh114');
    const { cands, refused } = variantCandidates(vpOf(item, p, { timing: 'flexible' }), learner(6));
    expect(cands.some((c) => c.combo.some((v) => ['swing', 'click', 'place', 'slow'].includes(v.axis)))).toBe(false);
    expect(refused.find((r) => r.id === 'V-swing')?.why).toBe('timing');
  });
  it('never on a piece that is not learned', async () => {
    const { item, p } = await load('minuet-g-anh114');
    expect(variantCandidates(vpOf(item, p, { learned: false }), learner(8)).cands).toEqual([]);
    expect(pieceVariantOffer(vpOf(item, p, { learned: false }), learner(8))).toEqual([]);
  });
  it('every value opens by the level of its OWN sub-area', async () => {
    const { item, p } = await load('minuet-g-anh114');
    // Subdivision 0: no swing (the pieces × swing cell opens at 1); Articulation 8: staccato
    const L = learner(0, { W: { subdivision: 0, articulation: 8, dynamics: 0, balance: 0, pulse: 0, pedal: 0 } });
    const { cands, refused } = variantCandidates(vpOf(item, p), L);
    expect(ids(cands)).toContain('V-stac');
    expect(ids(cands)).not.toContain('V-swing');
    expect(refused.find((r) => r.id === 'V-swing')?.why).toBe('level');
  });
  it('a microphone learner gets only what the microphone measures', async () => {
    const { item, p } = await load('minuet-g-anh114');
    const { cands } = variantCandidates(vpOf(item, p), learner(6, { mic: true, midi: false }));
    expect(cands.length).toBeGreaterThan(0);
    expect(cands.some((c) => c.combo.some((v) => v.axis === 'balance' || v.axis === 'accent'))).toBe(false);
  });
});

describe('§6.4 the offer', () => {
  it("the owner's example: weakest Time · Subdivision, the Minuet learned at ♩112 → swing feel · ♩66 start", async () => {
    const { item, p } = await load('minuet-g-anh114');
    // staccato is strong (a drill combination met 9 of 10), swing weak (1 of 4): the weakest axis leads
    const items: Record<string, ItemState> = {
      'scales:scale:0:RL:o2:x-artic-staccato': rec('scales:scale:0:RL:o2:x-artic-staccato', { ax: { 'x:artic-staccato': [9, 10] } }),
      'scales:scale:0:RL:o2:x-swing-triplet': rec('scales:scale:0:RL:o2:x-swing-triplet', { ax: { 'x:swing-triplet': [1, 4] } }),
    };
    const offer = pieceVariantOffer(vpOf(item, p), learner(1, { W: { subdivision: 1, articulation: 4, dynamics: 2, balance: 2, pulse: 2, pedal: 0 }, items }));
    expect(offer[0].id).toBe('V-swing');
    expect(offer[0].bpm).toBe(66);
    expect(offer[0].ceil).toBe(112);
    expect(offer[0].recordId).toBe('pv:minuet-g-anh114#b1-8:x-swing-triplet');
    expect(`Play it ${variantHow(offer[0].combo).en} · ♩${offer[0].bpm} start`).toBe('Play it in swing feel · ♩66 start');
    expect(offer.length).toBeLessThanOrEqual(3);
  });
  it('every single-value offer line fits 44 characters in English', async () => {
    const { item, p } = await load('minuet-g-anh114');
    for (const o of pieceVariantOffer(vpOf(item, p), learner(8), 20)) {
      if (o.combo.length > 1) continue;
      expect(`Play it ${variantHow(o.combo).en} · ♩${o.bpm} start`.length).toBeLessThanOrEqual(44);
    }
  });
  it('the least-used variant comes first among equals; its own record keeps its own tempo', async () => {
    const { item, p } = await load('minuet-g-anh114');
    const W = { subdivision: 4, articulation: 4, dynamics: 4, balance: 4, pulse: 4, pedal: 0 };
    const sw = pvId('minuet-g-anh114', 0, 7, [{ axis: 'swing', value: 'triplet' }]);
    const a = pieceVariantOffer(vpOf(item, p), learner(4, { W }), 20);
    const b = pieceVariantOffer(vpOf(item, p), learner(4, { W, items: { [sw]: rec(sw, { takes: 6, goalBpm: 80, cleanBpm: 76 }) } }), 20);
    const ia = ids(a).indexOf('V-swing');
    const ib = ids(b).indexOf('V-swing');
    expect(ib).toBeGreaterThan(ia);
    expect(b.find((o) => o.id === 'V-swing')?.bpm).toBe(80);
  });
  it('a two-value variant only once the other value is mastered, and the count cap of the weaker area allows it', async () => {
    const { item, p } = await load('minuet-g-anh114');
    const st = pvId('minuet-g-anh114', 0, 7, [{ axis: 'artic', value: 'staccato' }]);
    // staccato mastered on this piece: clean at the ceiling (♩112) in 2 sessions ≥ 2 h apart
    const mastered = rec(st, { takes: 4, cleanBpm: 112, history: [H('2026-12-12T10:00:00Z', 110), H('2026-12-13T10:00:00Z', 112)] });
    // K = 1 while the weaker credited area is under Level 3 (here: everything but Articulation at 2)
    const low = pieceVariantOffer(vpOf(item, p), learner(2, { W: { articulation: 6, dynamics: 2, balance: 2, pulse: 2, subdivision: 2 }, items: { [st]: mastered } }), 30);
    expect(low.some((o) => o.combo.length > 1)).toBe(false);
    const hi = pieceVariantOffer(vpOf(item, p), learner(6, { items: { [st]: mastered } }), 30);
    const two = hi.filter((o) => o.combo.length === 2);
    expect(two.length).toBeGreaterThan(0);
    for (const o of two) expect(o.combo.some((v) => exprMark(v) === 'x:artic-staccato')).toBe(true);
    // nothing mastered: never two
    expect(pieceVariantOffer(vpOf(item, p), learner(8), 30).some((o) => o.combo.length > 1)).toBe(false);
  });
});

describe('§6.7 the record and the take', () => {
  it('the id is pv: + piece + section + sorted suffixes; never rep:', () => {
    const id = pvId('minuet-g-anh114', 0, 7, [{ axis: 'swing', value: 'triplet' }, { axis: 'artic', value: 'staccato' }]);
    expect(id).toBe('pv:minuet-g-anh114#b1-8:x-artic-staccato:x-swing-triplet');
    expect(id.startsWith('rep:')).toBe(false);
    expect(parseExpr(id).length).toBe(2);
  });
  it('the variant drill plays the section with its values laid on, under the pv: id, the written marks replaced', async () => {
    const { item, p } = await load('minuet-g-anh114');
    const sec = variantSection(p);
    expect(sec).toEqual({ from: 0, to: 7 });
    const d = variantDrill({ key: item.id, piece: p }, { combo: [{ axis: 'artic', value: 'staccato' }], from: 0, to: 7, bpm: 84, recordId: 'pv:minuet-g-anh114#b1-8:x-artic-staccato' })!;
    expect(d.itemId).toBe('pv:minuet-g-anh114#b1-8:x-artic-staccato');
    expect(d.spec.family).toBe('pv');
    expect(d.goal.expr?.[0].axis).toBe('artic');
    // a note longer than a beat keeps its value; every other note goes short
    expect(d.notes.filter((n) => n.dur <= 1).every((n) => n.stac)).toBe(true);
    expect(d.notes.some((n) => n.dur > 1 && n.stac)).toBe(false);
    expect(d.goal.marks).toBeUndefined();
    const sw = variantDrill({ key: item.id, piece: p }, { combo: [{ axis: 'swing', value: 'triplet' }], from: 0, to: 7, bpm: 66, recordId: 'x' })!;
    expect(sw.spec.swing).toBe(true);
    expect(sw.swingRatio).toBeCloseTo(0.67, 2);
  });
  it('the history: one mark per axis set, filled when mastered, absent when none played', () => {
    expect(playedVariants({}, 'minuet-g-anh114', 112)).toEqual([]);
    const a = pvId('minuet-g-anh114', 0, 7, [{ axis: 'artic', value: 'staccato' }]);
    const b = pvId('minuet-g-anh114', 0, 7, [{ axis: 'loud-shape', value: 'cresc', from: 'p' }]);
    const other = pvId('other-piece', 0, 7, [{ axis: 'swing', value: 'triplet' }]);
    const items = {
      [a]: rec(a, { takes: 4, cleanBpm: 112, history: [H('2026-12-12T10:00:00Z', 110), H('2026-12-13T10:00:00Z', 112)] }),
      [b]: rec(b, { takes: 1, history: [H('2026-12-14T10:00:00Z', 70)] }),
      [other]: rec(other, { takes: 1, history: [H('2026-12-14T10:00:00Z', 70)] }),
    };
    const pv = playedVariants(items, 'minuet-g-anh114', 112);
    expect(pv.map((x) => [x.glyphs.join(), x.mastered])).toEqual([
      ['stac', true],
      ['cresc', false],
    ]);
    expect(pv.map((x) => variantShort(x.combo).en).join(' · ')).toBe('staccato · crescendo');
    expect(pvPrefix('minuet-g-anh114')).toBe('pv:minuet-g-anh114#');
  });
});
