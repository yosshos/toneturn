// Written bars (owner 2026-12-09, the Minuet: "no new bars opened, I played nothing new"). The piece is stored in playing
// order with its repeats unrolled; the learning material is the WRITTEN bars. A unit of later passes opens with its
// originals at once and shares their estimates; the condition line, the new-bar counts and "playable" count written bars.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { firstCopies } from '../src/engine/piece/repeats';
import { Bps, BPS_TUNED, type BpsState } from '../src/engine/piece/bps';
import { adoptBalanced, balancedGate, balancedTask } from '../src/engine/piece/balanced';
import { barMastery, initPlan, troubleBars, writtenMap, type Chunk, type PlanState, planSeed, type LegacyPlanFields } from '../src/engine/piece/coach';
import { playableOf } from '../src/engine/piece/summary';
import { gateLine } from '../src/ui/Pieces';

/** A minuet-shaped piece: A (written bars 1–8) twice, B (9–16) twice — 32 played bars; `volta`: B's 2nd time ends on its
 *  own written bar (a 2nd ending, w 16) instead of bar 16. */
function minuetShape(volta = false): Piece {
  const order = [...Array(8).keys(), ...Array(8).keys(), ...Array.from({ length: 8 }, (_, i) => 8 + i), ...Array.from({ length: 8 }, (_, i) => (volta && i === 7 ? 16 : 8 + i))];
  const bars = order.map((w, k) => ({ number: String(w === 16 ? 16 : w + 1), start: k * 3, beats: 3, sig: [3, 4] as [number, number], w, ...(k % 8 === 0 ? { boundary: true } : {}) }));
  // (every written bar its own notes: identity is by notes, practice/material.ts — a pitch cycle of 4 bars made bars 1 and 5
  // the same material)
  const notes = order.flatMap((w, k) => [0, 1, 2].map((i) => ({ midi: 48 + w * 3 + i, start: k * 3 + i, dur: 1, bar: k, hand: 'R' as const })));
  return { title: 'Minuet shape', bars, notes, fifths: 1, source: 'musicxml' };
}
const units = Array.from({ length: 8 }, (_, i) => ({ from: i * 4, to: i * 4 + 3 }));
const clean = (from: number, to: number, n = 3) => {
  const barNotes: Record<number, number> = {};
  for (let b = from; b <= to; b++) barNotes[b] = n;
  return { barErrors: {}, barNotes, acc: 1, clean: true, dur: 20 };
};

describe('written bars: the map', () => {
  it('a later pass maps to its first copy; a 2nd ending is its own bar', () => {
    const c = firstCopies(minuetShape());
    expect(c.slice(8, 16)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(c.slice(24, 32)).toEqual([16, 17, 18, 19, 20, 21, 22, 23]);
    const v = firstCopies(minuetShape(true));
    expect(v[31]).toBe(31);
    expect(v[30]).toBe(22);
  });
});

describe('written bars: the scheduler (synthetic minuet, A ×2, B ×2)', () => {
  const learned = (eng: Bps, upTo: number) => {
    for (let b = 0; b <= upTo; b++) Object.assign(eng.st.est[eng.c(b)], { mu: Math.log(0.85), v: 0.0004, t: 0 });
  };
  it('the 2nd pass of A opens with A at once; with B learned the 2nd pass of B opens too and the line names no repeat as new', () => {
    const p = minuetShape();
    const eng = new Bps(units, [0, 16], 100, BPS_TUNED, undefined, firstCopies(p));
    eng.startSession(0, 1500);
    expect(eng.opened).toBe(1);
    // A's 2nd unit opens → A's 2nd pass (units 2, 3) opens with it, no opening of its own
    learned(eng, 3);
    eng.opened = 2;
    eng.syncRepeats();
    expect(eng.opened).toBe(4);
    expect(eng.isCopyUnit(2) && eng.isCopyUnit(3)).toBe(true);
    expect(eng.openSegs().map((s) => s.id)).not.toContain('U2');
    // the 2nd pass is never a visit of its own, and never "new"
    for (let n = 0; n < 30; n++) {
      const t = eng.next(1500);
      if (!t.zoom) expect(Array.from({ length: t.to - t.from + 1 }, (_, i) => t.from + i).some((b) => eng.c(b) === b)).toBe(true);
      expect(t.why).not.toBe(t.from >= 8 && t.to <= 15 ? 'new' : '-');
      eng.record(t, clean(t.from, t.to));
    }
    // B: its 1st pass opens unit by unit (new material) …
    learned(eng, 23);
    eng.opened = 5;
    eng.syncRepeats();
    expect(eng.opened).toBe(5);
    const g5 = eng.gate();
    expect(g5.k).not.toMatch(/^tempo/);
    // … and once B is open, its 2nd pass is open with it: every written bar is open, the line is about tempo, not new bars
    eng.opened = 6;
    eng.syncRepeats();
    expect(eng.opened).toBe(8);
    const g = eng.gate();
    expect(['tempoRuns', 'tempoNext']).toContain(g.k);
    expect(gateLine(g, p, 'en')).not.toMatch(/New bars/);
    expect(gateLine(g, p, 'he')).not.toMatch(/תיבות חדשות/);
  });

  it('a take of either pass updates the shared written bar; a run over both passes is one observation per written bar', () => {
    const p = minuetShape();
    const eng = new Bps(units, [0, 16], 100, BPS_TUNED, undefined, firstCopies(p));
    eng.startSession(0, 1500);
    learned(eng, 15);
    eng.opened = 4;
    const before = eng.st.est[1].mu;
    eng.observe({ from: 8, to: 11, bpm: 95, ctx: false }, clean(8, 11));
    expect(eng.st.est[1].mu).toBeGreaterThan(before);
    expect(eng.E(9)).toBe(eng.st.est[1]);
    expect(eng.L(9)).toBe(eng.L(1));
    // a miss in the 2nd pass lowers the written bar
    const mid = eng.st.est[2].mu;
    eng.observe({ from: 8, to: 11, bpm: 80, ctx: false }, { barErrors: { 10: 3 }, barNotes: { 8: 3, 9: 3, 10: 3, 11: 3 } });
    expect(eng.st.est[2].mu).toBeLessThan(mid);
  });

  it('a 2nd ending that differs is new material: its unit opens as new', () => {
    const p = minuetShape(true);
    const eng = new Bps(units, [0, 16], 100, BPS_TUNED, undefined, firstCopies(p));
    expect(eng.isCopyUnit(6)).toBe(true);
    expect(eng.isCopyUnit(7)).toBe(false);
    eng.opened = 6;
    eng.syncRepeats();
    expect(eng.opened).toBe(7);
    expect(eng.gate().k).not.toMatch(/^tempo/);
  });

  it('whole-piece runs still play every played bar (repeats included)', () => {
    const p = minuetShape();
    const eng = new Bps(units, [0, 16], 100, BPS_TUNED, undefined, firstCopies(p));
    eng.startSession(0, 1500);
    learned(eng, 31);
    eng.opened = 6;
    eng.syncRepeats();
    let whole = false;
    for (let n = 0; n < 60 && !whole; n++) {
      const t = eng.next(1500);
      if (t.zoom && t.from === 0 && t.to === 31) whole = true;
      eng.record(t, clean(t.from, t.to));
    }
    expect(whole).toBe(true);
  });

  it('counts are written bars: playable, mastery folds the passes, trouble names a written bar once', () => {
    const p = minuetShape();
    const plan0 = initPlan(p, { target: 100 }, '2026-12-01');
    const s = adoptBalanced(plan0, p, 'piece:x');
    expect(s.bps!.canon).toBeDefined();
    const w = writtenMap(s, 32);
    const chunks = s.chunks.map((c) => (c.from === 0 && c.to === 3 ? { ...c, best: 80 } : c));
    const m = barMastery({ ...s, chunks }, 32);
    expect(m[8]).toBe(m[0]);
    expect(m[0]).toBeGreaterThan(0);
    expect(playableOf(m, w)).toBeCloseTo(4 / 16);
    // (on the scheduler the trouble memory is derived from the log, SPEC-PRACTICE-LOOP P5: bar 1 and its 2nd pass, bar 9,
    //  missed on two days)
    const miss = (day: string, bar: number) => ({ at: `${day}T10:00:00.000Z`, chunk: s.chunks[0].id, tempo: 60, acc: 0.5, clean: false, bar, from: bar - 1, to: bar });
    const t = troubleBars({ ...s, log: [miss('2026-12-01', 1), miss('2026-12-02', 1), miss('2026-12-01', 9), miss('2026-12-02', 9)] });
    expect(t).toEqual([1]);
  });
});

describe('written bars: the owner’s Minuet state of 2026-12-09 (anonymised fixture)', () => {
  const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
  const FIX = JSON.parse(readFileSync('tests/fixtures/minuetWritten-2026-12-09.json', 'utf8')) as { target: number; order: string[]; chunks: Chunk[]; trouble: LegacyPlanFields['trouble']; bps: BpsState };
  const stored = (): PlanState & LegacyPlanFields => {
    const p0 = planSeed(minuet, { target: FIX.target }, '2026-12-09');
    return { ...p0, chunks: FIX.chunks.map((c) => ({ ...c })), order: [...FIX.order], trouble: JSON.parse(JSON.stringify(FIX.trouble)), warm: [], log: [], troubleQueue: [], bps: JSON.parse(JSON.stringify(FIX.bps)) };
  };
  it('as stored: c12 (bars 48–51, the 2nd pass of printed 17–20) was opened as new; the rest of the 2nd pass locked', () => {
    const s = stored();
    expect(s.bps!.opened).toBe(13);
    expect(s.bps!.canon).toBeUndefined();
    expect(minuet.bars[48].number).toBe('17');
  });
  it('read: the 2nd pass of B opens with B, it shares B’s estimates, the next pick and the line promise no new bars', () => {
    const raw = stored();
    const s = adoptBalanced(raw, minuet, 'piece:x');
    const st = s.bps!;
    expect(st.canon).toBeDefined();
    expect(st.opened).toBe(16);
    // history is not rewritten: the stored per-bar records stay as they were
    expect(st.est[48].mu).toBe(raw.bps!.est[48].mu);
    expect(st.stats.opens).toBe(raw.bps!.stats.opens);
    // the estimate of printed 17 is its 1st pass's
    const eng = Bps.of(st, BPS_TUNED);
    expect(eng.E(48)).toBe(st.est[32]);
    expect(s.chunks.filter((c) => s.order.includes(c.id)).every((c) => c.status !== 'locked')).toBe(true);
    const g = balancedGate(s)!;
    expect(['tempoRuns', 'tempoNext']).toContain(g.k);
    const line = gateLine(g, minuet, 'en')!;
    expect(line).not.toMatch(/New bars/);
    const t = balancedTask(s);
    expect(t.bps?.why).not.toBe('new');
    // the next visit is written material (a whole run may cover the repeats; a visit never is a 2nd pass on its own)
    if (!t.bps?.zoom) expect(t.from).toBeLessThan(48);
    // reading twice changes nothing more
    const again = adoptBalanced(s, minuet, 'piece:x');
    expect(again.bps).toBe(s.bps);
  });
});
