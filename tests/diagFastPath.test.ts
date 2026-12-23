// SPEC-DIAGNOSTIC-FEEDBACK §5.5 / §10 diag-fast-path rows (a)–(ee): the exact-match fast path on the real generators,
// candidates, subDrill and analyzeTake. A take re-grades clean, exactly and uniquely, against one sibling (F1–F10, F8′,
// F8″, F8‴, F8⁗), or it takes the matcher path.

import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { subDrill } from '../src/engine/drills/stages';
import type { DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { candidates, expClusters, type Cand } from '../src/engine/diagnose/notes';
import { F3_PIN, fastPath, MIC_FAST_LIVE, type FastIn } from '../src/engine/diagnose/fast';
import { creditBpm } from '../src/engine/diagnose/credit';
import { fastOutcome, fastResult, siblingSpecOf, voidWrites } from '../src/ui/diagFast';
import type { ItemState } from '../src/engine/drills/types';
import { poolable } from '../src/ui/diagPolicy';
import { CAL, precise, verdictOf } from './diagGen';

const BPM = 80;
const S = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', ...o }) as DrillSpec;
const H = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'k-sharm', kind: 'hl-tb', key: 9, hands: 'RL', option: 0, ...o }) as DrillSpec;
const shift = (p: PlayedNote[], s: number, only?: (x: PlayedNote) => boolean): PlayedNote[] => p.map((x) => (!only || only(x) ? { ...x, pitch: x.pitch + s } : x));

/** One take through the fast path: the intended spec, the take (played against `sub(sibling, per)`), options. */
function run(I: DrillSpec, take: PlayedNote[], o: Partial<FastIn> = {}) {
  const Id = generate(I);
  const per = o.per ?? notesPerBeat(Id);
  const clickBpm = o.clickBpm ?? BPM;
  const m = o.m ?? verdictOf(subDrill(Id, per), clickBpm, take);
  return { Id, m, out: fastPath({ drill: Id, m, played: take, per, clickBpm, cal: CAL, src: 'midi', timed: true, site: 'drill', ...o }) };
}
const takeOf = (spec: DrillSpec, per?: number, bpm = BPM): PlayedNote[] => {
  const d = generate(spec);
  return precise(subDrill(d, per ?? notesPerBeat(d)), bpm);
};
const idOf = (s: DrillSpec) => generate(s).itemId;
/** A precise take of `spec` played in the intended item's note value (as the take is offered). */
const tk = (I: DrillSpec, spec: DrillSpec): PlayedNote[] => takeOf(spec, notesPerBeat(generate(I)));

const A6 = S({ octaves: 2 });
const A5 = S({ octaves: 2, motion: 'contrary' });

describe('diag-fast-path', () => {
  it('(a) a clean 2-octave contrary on an A-major HT parallel item: the line, a minimal void, one side entry, toCell', () => {
    const sib = idOf(A5);
    const { out, Id } = run(A6, takeOf(A5), { hasState: (id) => id === sib });
    expect(out.stop).toBe('fire');
    const f = out.fire!;
    expect(f.case).toBe('motion');
    expect(f.cls).toBe('void');
    expect(f.to).toBe(sib);
    expect(f.toCell).toBeTruthy();
    expect(f.credit).toEqual({ itemId: sib, bpm: creditBpm(BPM, notesPerBeat(Id), generate(A5)) });
    const r = fastResult(f, Id.itemId, 'midi');
    expect(r.diag?.line.en).toBe('You played contrary motion. This one is parallel.');
    expect(r.wv?.fast).toBe(true);
    // not pooled even while DIAG_VOID_LIVE is off
    expect(poolable({ wv: r.wv! }, false)).toBe(false);
    // the call site's outcome: live on MIDI, sounding toCell
    const o = fastOutcome(out, Id.itemId, 'midi')!;
    expect(o.fire?.cls).toBe('void');
    expect(o.soundTo).toBe(true);
    // the void's writes: the intended item's marks only (takes, last, logs untouched), one void op, one side entry
    const st = (id: string, o2: Partial<ItemState> = {}): ItemState => ({ itemId: id, family: 'scales', key: 9, hands: 'RL', cleanBpm: 60, goalBpm: 63, streak: 1, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 4, last: '2026-11-28T10:00:00Z', history: [], passLog: [{ at: '2026-11-28T10:00:00Z', bpm: 60 }], ...o2 });
    const at = '2026-11-29T10:00:00.000Z';
    const w = voidWrites({ fire: f, intendedId: Id.itemId, intended: st(Id.itemId), sibling: st(sib), at });
    expect(w.ops).toEqual([{ k: 'void', id: Id.itemId, at }]);
    expect(w.intended).toEqual({ ...st(Id.itemId), lastSoundAt: at, lookedAt: at });
    expect(w.sibling?.sideLog).toEqual([{ at, bpm: f.credit!.bpm, v: 'clean' }]);
    expect({ ...w.sibling, sideLog: undefined }).toEqual({ ...st(sib), sideLog: undefined });
    // an intended item with no state gets no state (no takes: 0 row)
    expect(voidWrites({ fire: f, intendedId: Id.itemId, at }).intended).toBeUndefined();
  });

  it('(b) a sloppy contrary take takes no fast path', () => {
    const t = takeOf(A5);
    const sloppy = t.filter((_, i) => i !== 9 && i !== 20).map((x, i) => ({ ...x, on: x.on + (i % 3 ? 70 : -60) }));
    expect(run(A6, sloppy).out.fire).toBeUndefined();
  });

  // the injected pair (rows c and k): a one-hand take on hl-tb RL; R sibling D 0, L sibling D ≈ 0.46 (absorption)
  const I_TB = H({});
  const pair = (): Cand[] => {
    const Id = generate(I_TB);
    return candidates(I_TB, Id, { playedPcs: [] }).filter((c) => c.spec && (c.spec.hands === 'R' || c.spec.hands === 'L') && c.case.startsWith('hands'));
  };

  it('(c) clean against two siblings: no fast path (injected candidate set)', () => {
    const R = pair().find((c) => c.spec!.hands === 'R')!;
    // the same clean drill twice under two content slots: two clean re-grades inside F3
    const twin: Cand = { ...R, hash: R.hash + ':twin' };
    const out = run(I_TB, takeOf(R.spec!), { candidatesOf: () => [R, twin] }).out;
    expect(out.stop).toBe('F2-multi');
    expect(out.fire).toBeUndefined();
  });

  it('(k) F3 is pinned at 0.15; lifted to ≥ 0.47 the injected R / L pair becomes F2-multi', () => {
    expect(F3_PIN).toBe(0.15);
    const cs = pair();
    const R = cs.find((c) => c.spec!.hands === 'R')!;
    const t = takeOf(R.spec!);
    const pinned = run(I_TB, t, { candidatesOf: () => cs }).out;
    expect(pinned.stop).not.toBe('F2-multi');
    const lifted = run(I_TB, t, { candidatesOf: () => cs, f3: 0.5 }).out;
    expect(lifted.stop).toBe('F2-multi');
  });

  it('(d) D4: a measured channel, a measured section and an ear / memory take are graded + line, no credit', () => {
    const sib = idOf(A5);
    for (const d4 of [{ channel: 'page-sight' }, { measuredSection: true }, { channel: 'ear-known' }, { channel: 'unaided' }]) {
      const f = run(A6, takeOf(A5), { hasState: (id) => id === sib, d4 }).out.fire!;
      expect(f.cls).toBe('graded');
      expect(f.credit).toBeNull();
    }
  });

  it('(e) mic: behind its flag (on after the probe); a clean HT contrary does not qualify; a single-hand octaves-fewer at heard ≥ 60 % does', () => {
    // the flag is on since 0.179 (the probe showed 0 false fires, the spec's only gate); with it off nothing on the mic qualifies
    expect(MIC_FAST_LIVE).toBe(true);
    expect(run(A6, takeOf(A5), { src: 'mic', heard: 0.9, micLive: false }).out.stop).toBe('F7-flag');
    expect(run(A6, takeOf(A5), { src: 'mic', heard: 0.9, micLive: true }).out.fire).toBeUndefined();
    const R2 = S({ hands: 'R', octaves: 2 });
    const R1 = S({ hands: 'R', octaves: 1 });
    const ok = run(R2, takeOf(R1), { src: 'mic', heard: 0.8, micLive: true }).out;
    expect(ok.fire?.case).toBe('octaves-fewer');
    expect(run(R2, takeOf(R1), { src: 'mic', heard: 0.5, micLive: true }).out.stop).toBe('F7-heard');
    // live by default: the mic fire is shown like a MIDI one
    const live = fastOutcome(ok, 'x', 'mic')!;
    expect(live.fire?.case).toBe('octaves-fewer');
    expect(live.r.wv?.shown).not.toBe(false);
    // with the flag off at the call site, the outcome is shadow: traced fast, not shown, no void, no credit, no sounding
    const sh = fastOutcome(ok, 'x', 'mic', 0, false)!;
    expect(sh.fire).toBeNull();
    expect(sh.soundTo).toBe(false);
    expect(sh.r.wv?.fast).toBe(true);
    expect(sh.r.wv?.shown).toBe(false);
    expect(sh.r.wv?.credited).toBeUndefined();
    expect(sh.r.diag?.fast).toBeUndefined();
    // a shadow void is pooled as any graded take
    expect(poolable({ wv: sh.r.wv! }, false)).toBe(true);
  });

  it('(f) G class: broken for block and a non-previous key are graded + line with toCell; natural for harmonic: none', () => {
    const ta = run(H({ hands: 'R' }), tk(H({ hands: 'R' }), H({ hands: 'R', kind: 'hl-ta' }))).out.fire!;
    expect(ta.case).toBe('broken-block');
    expect(ta.cls).toBe('graded');
    expect(ta.toCell).toBeTruthy();
    const R = S({ hands: 'R', octaves: 1 });
    const g = run(R, takeOf(S({ hands: 'R', octaves: 1, key: 2 })), { hasState: () => true }).out.fire;
    expect(g?.case).toBe('key');
    expect(g?.cls).toBe('graded');
    expect(g?.credit).toBeNull();
    const harm = S({ hands: 'R', octaves: 1, minor: true, scale: 'harmonic' });
    expect(run(harm, takeOf(S({ hands: 'R', octaves: 1, minor: true, scale: 'natural' }))).out.fire).toBeUndefined();
  });

  it('(g) the 4th void of an item in a day is graded + line (R7); the 4th credit to a sibling writes nothing', () => {
    const sib = idOf(A5);
    const capped = run(A6, takeOf(A5), { hasState: () => true, voidsSpent: true }).out.fire!;
    expect(capped.cls).toBe('graded');
    expect(capped.capped).toBe(true);
    expect(capped.credit).toBeNull();
    const noCap = run(A6, takeOf(A5), { hasState: (id) => id === sib, creditCapLeft: () => false }).out.fire!;
    expect(noCap.cls).toBe('void');
    expect(noCap.credit).toBeNull();
    expect(noCap.creditWhy).toBe('cap');
  });

  it('(h) the level-test strand: graded + line, no credit, toCell named', () => {
    const f = run(A6, takeOf(A5), { site: 'level', hasState: () => true }).out.fire!;
    expect(f.cls).toBe('graded');
    expect(f.credit).toBeNull();
    expect(f.toCell).toBeTruthy();
  });

  it('(i) untimed takes (free / quarters stage, rubato-only, untimed drill): no fast path', () => {
    expect(run(A6, takeOf(A5), { timed: false }).out.stop).toBe('F10');
    const Id = generate(A6);
    const t = takeOf(A5);
    expect(fastPath({ drill: { ...Id, untimed: { maxMs: 4000 } }, m: verdictOf(Id, BPM, t), played: t, per: 2, clickBpm: BPM, cal: CAL, src: 'midi', timed: true, site: 'drill' }).stop).toBe('F10');
    expect(fastPath({ drill: { ...Id, rubatoOnly: true }, m: verdictOf(Id, BPM, t), played: t, per: 2, clickBpm: BPM, cal: CAL, src: 'midi', timed: true, site: 'drill' }).stop).toBe('F10');
  });

  it('(j) ks.per ≠ notesPerBeat: the re-grade and the credit use clickBpm (♩116 quarters on an eighths item → ♩58)', () => {
    const Id = generate(A6);
    expect(notesPerBeat(Id)).toBe(2);
    const sib = idOf(A5);
    const t = takeOf(A5, 1, 116);
    const f = run(A6, t, { per: 1, clickBpm: 116, hasState: (id) => id === sib }).out.fire!;
    expect(f.cls).toBe('void');
    expect(f.credit?.bpm).toBe(58);
    // 16ths on an eighths item never credits double
    const t4 = takeOf(A5, 4, 60);
    const f4 = run(A6, t4, { per: 4, clickBpm: 60, hasState: (id) => id === sib }).out.fire!;
    expect(f4.credit?.bpm).toBe(120);
  });

  it('(l) register is not hand: an R scale an octave or two low; hl-3t RL with both hands an octave low', () => {
    const R = S({ hands: 'R', octaves: 1 });
    for (const s of [-12, -24]) {
      const f = run(R, shift(takeOf(R), s), { hasState: () => true }).out.fire;
      expect(f === undefined || (f.case !== 'hands-other' && f.credit === null)).toBe(true);
    }
    const t3 = H({ kind: 'hl-3t' });
    const f = run(t3, shift(takeOf(t3), -12)).out.fire;
    expect(f?.case === 'hands-missing').toBe(false);
  });

  it('(m) exactness: a late or dropped LH on hl-tb / hl-7b gives none; a perfect R-only hl-tb take is graded; R-only contrary is void', () => {
    for (const kind of ['hl-tb', 'hl-7b'] as const) {
      const I = H({ kind, octaves: 2 });
      const t = takeOf(I);
      const lh = (x: PlayedNote) => x.pitch < 60;
      for (const lag of [90, 160]) {
        const late = t.map((x) => (lh(x) ? { ...x, on: x.on + lag, off: (x.off ?? x.on) + lag } : x));
        expect(run(I, late).out.fire?.cls === 'void').toBe(false);
      }
      const dropped = t.filter((x, i) => !(lh(x) && i % 2 === 0));
      expect(run(I, dropped).out.fire?.cls === 'void').toBe(false);
    }
    const tbR = run(H({}), takeOf(H({ hands: 'R' }))).out.fire!;
    expect(tbR.case).toBe('hands-missing');
    expect(tbR.cls).toBe('graded');
    expect(tbR.credit).toBeNull();
    const cR = run(A5, takeOf(S({ octaves: 2, motion: 'contrary', hands: 'R' }))).out.fire!;
    expect(cR.case).toBe('hands-missing');
    expect(cR.cls).toBe('void');
  });

  it('(n) trailing notes after the sibling plus ½ beat: no fast path', () => {
    const t = takeOf(A5);
    const last = t[t.length - 1];
    const tail = [...t, { ...last, pitch: last.pitch + 2, on: last.on + 60000 / BPM, off: (last.off ?? last.on) + 60000 / BPM }];
    expect(run(A6, tail).out.fire).toBeUndefined();
  });

  it('(o) after "Slower": the void yes, the credit no', () => {
    const f = run(A6, takeOf(A5), { hasState: () => true, slower: true }).out.fire!;
    expect(f.cls).toBe('void');
    expect(f.credit).toBeNull();
    expect(f.creditWhy).toBe('slower');
  });

  it('(p) a sibling without an ItemState: the void, no credit', () => {
    const f = run(A6, takeOf(A5), { hasState: () => false }).out.fire!;
    expect(f.cls).toBe('void');
    expect(f.creditWhy).toBe('no-state');
  });

  it('(q) a key-session challenge or probe: held by the void, no side entry', () => {
    const f = run(A6, takeOf(A5), { hasState: () => true, creditBlocked: true }).out.fire!;
    expect(f.cls).toBe('void');
    expect(f.credit).toBeNull();
  });

  it('(r) H2 fallback: a pending due check on either cell (without §5.4 items 1–7) is graded + line, no credit', () => {
    const out = run(A6, takeOf(A5), { hasState: () => true, pendingDue: () => true }).out;
    const f = out.fire!;
    expect(f.cls).toBe('graded');
    expect(f.credit).toBeNull();
    expect(f.pending).toBe(true);
    // and no toCell sounding
    expect(fastOutcome(out, 'x', 'midi')!.soundTo).toBe(false);
    expect(fastOutcome(run(A6, takeOf(A5)).out, 'x', 'midi')!.soundTo).toBe(true);
  });

  it('(s) a sibling with a pedal goal before the opts plumbing: skipped (F2)', () => {
    const Id = generate(A6);
    const C = candidates(A6, Id, { playedPcs: [] }).find((c) => c.case === 'motion' && c.spec?.motion === 'contrary')!;
    const pedalled: Cand = { ...C, drill: { ...C.drill!, goal: { ...C.drill!.goal, pedal: { style: 'direct', changes: [0] } } } };
    expect(run(A6, takeOf(A5), { candidatesOf: () => [pedalled] }).out.stop).toBe('F2-none');
  });

  it("(l′) intended R 2 octaves, previous L 1 octave, a perfect L 1-octave take: no fast path", () => {
    const I = S({ hands: 'R', octaves: 2 });
    const P = S({ hands: 'L', octaves: 1 });
    expect(run(I, takeOf(P), { prevSpec: P, hasState: () => true }).out.fire).toBeUndefined();
    const P2 = S({ hands: 'L', octaves: 2, key: 2 });
    expect(run(I, takeOf(P2), { prevSpec: P2, hasState: () => true }).out.fire).toBeUndefined();
  });

  it('(t) tenths with R −12 (or L +12) equals thirds: no fast path; F♯ sixths via R −24 the same', () => {
    const ten = S({ octaves: 1, motion: 'tenth' });
    const t = takeOf(ten);
    const hi = Math.min(...t.map((x) => x.pitch)) + 14;
    expect(run(ten, shift(t, -12, (x) => x.pitch >= hi)).out.fire).toBeUndefined();
    const six = S({ octaves: 1, motion: 'sixth', key: 6 });
    const t6 = takeOf(six);
    const hi6 = Math.min(...t6.map((x) => x.pitch)) + 9;
    expect(run(six, shift(t6, -24, (x) => x.pitch >= hi6)).out.fire?.cls === 'void').toBe(false);
  });

  it('(u) playedSpec is the sibling\'s SiblingSpec; a G key take with the intended item as previous stays G', () => {
    const sp = siblingSpecOf(A5);
    expect(sp).toMatchObject({ hands: 'RL', motion: 'contrary', octaves: 2, kind: 'scale' });
    const R = S({ hands: 'R', octaves: 1 });
    // playedFull = the intended (presented) item: the previous item is R in A, not the played D major
    const g = run(R, takeOf(S({ hands: 'R', octaves: 1, key: 2 })), { prevSpec: R }).out.fire;
    expect(g?.cls).toBe('graded');
  });

  it('(v) a contrary item played R-only: the void, no credit (no catalogue id); hl-3t RL ≡ R twin with a state: none; without: credit', () => {
    const cR = run(A5, takeOf(S({ octaves: 2, motion: 'contrary', hands: 'R' })), { hasState: (id) => id.startsWith('scales:') && !id.includes(':R:contrary') }).out.fire!;
    expect(cR.cls).toBe('void');
    expect(cR.credit).toBeNull();
    // the planted twin: hl-3t R ≡ hl-3t RL (genHarmPiano adds an LH to chord events only — the line forms are R ≡ RL)
    const I = H({ kind: 'hl-3b', hands: 'R' });
    const target = H({ kind: 'hl-3t', hands: 'R' });
    const twin = H({ kind: 'hl-3t', hands: 'RL' });
    const tId = idOf(target);
    const wId = idOf(twin);
    const planted = run(I, tk(I, target), { hasState: (id) => id === tId || id === wId }).out.fire;
    const converse = run(I, tk(I, target), { hasState: (id) => id === tId }).out.fire;
    expect(planted?.cls).toBe('void');
    expect(planted?.credit).toBeNull();
    expect(planted?.creditWhy).toBe('ambiguous');
    expect(converse?.credit?.itemId).toBe(tId);
  });

  it('(w) m.octaveShift defined: no fast path', () => {
    const t = takeOf(A5);
    const Id = generate(A6);
    const m = { ...verdictOf(Id, BPM, t), octaveShift: -12 };
    expect(run(A6, t, { m }).out.stop).toBe('F8‴');
  });

  it('(x) a score-informed mic take (hl-tb on the mic): no fast path', () => {
    const I = H({ hands: 'R' });
    expect(run(I, tk(I, H({ hands: 'R', kind: 'hl-ta' })), { src: 'mic', heard: 0.9, micLive: true, scoreInformed: true }).out.stop).toBe('F7-score');
  });

  it('(y) an RL scale played as R-only broken thirds: no fast path as a void; on a measured channel, graded + line', () => {
    const I = S({ octaves: 2 });
    const t = tk(I, { family: 'k-sharm', kind: 'hl-3b', key: 9, hands: 'R', octaves: 2, option: 0 } as DrillSpec);
    expect(run(I, t).out.stop).toBe('F8″');
    const g = run(I, t, { d4: { channel: 'page-sight' } }).out.fire!;
    expect(g.case).toBe('kind');
    expect(g.cls).toBe('graded');
    expect(g.credit).toBeNull();
  });

  it('(aa) a G-class fast path writes no side entry', () => {
    const f = run(H({ hands: 'R' }), tk(H({ hands: 'R' }), H({ hands: 'R', kind: 'hl-ta' })), { hasState: () => true }).out.fire!;
    expect(f.cls).toBe('graded');
    expect(f.credit).toBeNull();
    expect(f.creditWhy).toBe('graded');
  });

  it('(bb) the previous item explains the notes by register: the line and the void, no side entry; hands-* none at all', () => {
    const I1 = S({ hands: 'R', octaves: 1 });
    const P1 = S({ hands: 'L', octaves: 1, key: 2 });
    const D = S({ hands: 'R', octaves: 1, key: 2 });
    const f1 = run(I1, takeOf(D), { prevSpec: P1, rotationKey: 2, hasState: () => true }).out.fire;
    expect(f1?.case).toBe('key');
    expect(f1?.cls).toBe('void');
    expect(f1?.creditWhy).toBe('prev-register');
    const I2 = S({ hands: 'R', octaves: 2 });
    const P2 = S({ hands: 'L', octaves: 1 });
    const f2 = run(I2, takeOf(S({ hands: 'R', octaves: 1 })), { prevSpec: P2, hasState: () => true }).out.fire;
    expect(f2?.case).toBe('octaves-fewer');
    expect(f2?.cls).toBe('void');
    expect(f2?.credit).toBeNull();
    expect(f2?.creditWhy).toBe('prev-register');
    const I3 = S({ octaves: 1, motion: 'third' });
    const P3 = S({ octaves: 1, motion: 'third', hands: 'R' });
    const t3 = shift(takeOf(P3), -12);
    const f3 = run(I3, t3, { prevSpec: P3, hasState: () => true }).out;
    expect(f3.fire?.case.startsWith('hands-') ?? false).toBe(false);
  });

  it('(cc) a clean relative-key take is graded + line (two axes, G)', () => {
    const I = S({ hands: 'R', octaves: 1 });
    const rel = S({ hands: 'R', octaves: 1, key: 6, minor: true, scale: 'harmonic' });
    const f = run(I, takeOf(rel), { hasState: () => true }).out.fire!;
    expect(f.case).toBe('relative');
    expect(f.cls).toBe('graded');
    expect(f.credit).toBeNull();
  });

  it('(dd) F6b: a sibling indistinguishable from the intended item (e < 0.05) takes no fast path', () => {
    const Id = generate(A6);
    const C = candidates(A6, Id, { playedPcs: [] })[0];
    const same: Cand = { ...C, drill: Id, spec: A6, clusters: expClusters(Id), hash: 'same' };
    // (missing enough of its notes to be a miss: 90 % of them is "almost", SPEC-TAKE-VERDICT §2)
    expect(run(A6, takeOf(A6).slice(0, -Math.ceil(0.15 * Id.notes.length)), { candidatesOf: () => [same] }).out.stop).toBe('F2-none');
  });

  it('(ee) a clean R-only broken-thirds take on an RL scale credits nothing (the k-sharm id carries octaves)', () => {
    const I = S({ octaves: 2 });
    const k = { family: 'k-sharm', kind: 'hl-3b', key: 9, hands: 'R', octaves: 2, option: 0 } as DrillSpec;
    const f = run(I, tk(I, k), { hasState: (id) => !id.includes(':o2:') }).out.fire;
    expect(f?.credit ?? null).toBeNull();
  });

  it('diag-perf: the fast path of a 4-octave HT take stays within the 50 ms cap (median of 5)', () => {
    const I = S({ octaves: 4 });
    const C = S({ octaves: 4, motion: 'contrary' });
    const t = takeOf(C);
    run(I, t);
    const ms: number[] = [];
    for (let k = 0; k < 5; k++) {
      const t0 = performance.now();
      run(I, t);
      ms.push(performance.now() - t0);
    }
    ms.sort((a, b) => a - b);
    expect(ms[2]).toBeLessThan(50);
  });

  it('§3.5 deadline: past it the fast path stops (timeout)', () => {
    let t = 0;
    const out = run(A6, takeOf(A5), { now: () => (t += 100), deadline: 50 }).out;
    expect(out.stop).toBe('timeout');
  });
});
