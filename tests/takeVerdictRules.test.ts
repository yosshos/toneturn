// SPEC-TAKE-VERDICT §1b (owner decisions 2026-12-23, round 2): one error in a short exercise is "almost"; a whole chord at the
// wrong moment is one error; starting again in free time is one error; a wrong key in a free-time take shows as a wrong note.
import { describe, expect, it } from 'vitest';
import { analyzeTake } from '../src/engine/drills/analyze';
import { analyzeFree } from '../src/engine/drills/rubato';
import type { Drill, ExpNote, PlayedNote } from '../src/engine/drills/types';
import { markCounts, markOf, markWin } from '../src/engine/noteMarks';
import { verdictOf } from '../src/engine/verdict/bar';
import { countErrors, type CountNote } from '../src/engine/verdict/count';
import { recount } from '../src/engine/verdict/take';
import { takeMarks } from '../src/ui/TakeStaff';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { drillOf, faulty, lineNotes, MODULES, perfect } from './takeVerdictSweep.test';

const BPM = 80;

describe('1. one error in fewer than 20 written notes is almost, never not and never clean', () => {
  it('the bar: one error under 20 notes is almost; two follow the share; a stop and a late take still count', () => {
    for (const of of [3, 5, 8, 9, 12, 19]) expect([of, verdictOf({ right: 1 - 1 / of, errors: { n: 1, of } })]).toEqual([of, 'almost']);
    expect(verdictOf({ right: 1 - 1 / 20, errors: { n: 1, of: 20 } })).toBe('clean');
    expect(verdictOf({ right: 1 - 2 / 19, errors: { n: 2, of: 19 } })).toBe('not');
    expect(verdictOf({ right: 0.8, errors: { n: 2, of: 10 } })).toBe('not');
    expect(verdictOf({ right: 1 - 1 / 8, errors: { n: 1, of: 8 }, stopped: true })).toBe('not');
    expect(verdictOf({ right: 1 - 1 / 8, errors: { n: 1, of: 8 }, worst: 1.6 })).toBe('not');
    expect(verdictOf({ right: 1 - 1 / 8, errors: { n: 1, of: 8 }, worst: 1.2 })).toBe('almost');
    // no counted errors handed over: the share alone, as before
    expect(verdictOf({ right: 1 - 1 / 8 })).toBe('not');
    // reading at sight keeps its own bar (SPEC §5)
    expect(verdictOf({ right: 1 - 1 / 8, errors: { n: 1, of: 8 }, profile: 'sight' })).toBe('clean');
  });
  for (const [name, grade] of Object.entries(MODULES)) {
    if (name === 'reading at sight') continue;
    it(`${name}: one error in 5, 8 and 9 notes is almost, two are not`, () => {
      const bad: string[] = [];
      for (const n of [5, 8, 9]) {
        for (const f of ['left out', 'another key', 'added'] as const) {
          const one = grade(lineNotes(n), faulty(lineNotes(n), f, 1));
          if (one.verdict !== 'almost') bad.push(`${n} notes, ${f}: ${one.verdict} at ${(one.acc * 100).toFixed(1)} %`);
          const two = grade(lineNotes(n), faulty(lineNotes(n), f, 2));
          if (two.verdict !== 'not') bad.push(`${n} notes, 2 x ${f}: ${two.verdict}`);
        }
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });
  }
});

describe('2. a whole chord at the wrong moment is one error', () => {
  const chords = (k: number, over: Partial<Drill> = {}): Drill => {
    const notes: ExpNote[] = [];
    for (let c = 0; c < k; c++) [48, 52, 55, 59].forEach((p) => notes.push({ beat: c * 2, dur: 2, pitch: p + [0, 2, 4, 5, 7, 5, 4, 2][c % 8], hand: 'R', chordId: c }));
    return drillOf(notes, { goal: { hands: false, evenness: false }, ...over });
  };
  const shift = (pl: PlayedNote[], from: number, to: number, ms: number, roll = 0): PlayedNote[] => pl.map((p, i) => (i >= from && i < to ? { ...p, on: p.on + ms + (i - from) * roll, off: p.off! + ms + (i - from) * roll } : p));
  it('four notes of one chord, all right and moved together: one error', () => {
    for (const ms of [250, 375, -300]) for (const roll of [0, 20]) {
      const d = chords(10);
      const m = analyzeTake(d, BPM, shift(perfect(d.notes), 12, 16, ms, roll));
      expect([ms, roll, m.errors!.n, m.errors!.list[0].kind, m.errors!.list[0].with?.length, m.accuracy.toFixed(4), m.verdict]).toEqual([ms, roll, 1, 'time', 3, (1 - 1 / 40).toFixed(4), 'clean']);
    }
  });
  it('a wrong or missing chord tone still counts each, and notes that did not move together count each', () => {
    const d = chords(10);
    const base = perfect(d.notes);
    const wrong = shift(base, 12, 16, 375).map((p, i) => (i === 13 ? { ...p, pitch: p.pitch + 1 } : p));
    expect(analyzeTake(d, BPM, wrong).errors!.n).toBe(4); // 3 late + 1 another key
    const less = shift(base, 12, 16, 375).filter((_, i) => i !== 13);
    expect(analyzeTake(d, BPM, less).errors!.n).toBe(4);
    const apart = shift(base, 12, 16, 375, 150); // each 150 ms after the one before: not one chord
    expect(analyzeTake(d, BPM, apart).errors!.n).toBe(4);
  });
  it('two chords at the wrong moment are two errors; the count unit: the voicing engine window is the one constant', () => {
    const d = chords(10);
    const m = analyzeTake(d, BPM, shift(shift(perfect(d.notes), 12, 16, 375), 24, 28, -375));
    expect(m.errors!.n).toBe(2);
    const n = (beat: number, pitch: number, on: number, late = 300): CountNote => ({ beat, pitch, hand: 'R', ok: true, late, played: { pitch, on, vel: 70 } });
    const notes = [n(0, 60, 0, 0), n(2, 60, 1300), n(2, 64, 1310), n(2, 67, 1325)].map((x, i) => (i === 0 ? { ...x, late: undefined } : x));
    expect(countErrors(notes, []).n).toBe(1);
    expect(countErrors([n(2, 60, 1300), n(2, 64, 1500)], []).n).toBe(2);
  });
});

describe('3. starting again in free time is one error', () => {
  const at = (ps: number[]): PlayedNote[] => ps.map((pitch, i) => ({ pitch, on: i * 400, off: i * 400 + 300, vel: 70 }));
  const pitches = (n: number) => lineNotes(n).map((x) => x.pitch);
  it('a run repeated from the start, of any length, then carrying on: one error', () => {
    for (const back of [3, 5, 9, 14]) {
      const line = pitches(24);
      const m = analyzeFree(drillOf(lineNotes(24)), at([...line.slice(0, back), ...line]));
      expect([back, m.errors!.n, m.errors!.list[0]?.kind, m.errors!.list[0]?.len, m.verdict]).toEqual([back, 1, 'restart', back, 'clean']);
    }
  });
  it('a restart in the middle, and a short line: one error, almost', () => {
    const line = pitches(12);
    const m = analyzeFree(drillOf(lineNotes(12)), at([...line.slice(0, 8), ...line.slice(4)]));
    expect([m.errors!.n, m.errors!.list[0].kind, m.verdict]).toEqual([1, 'restart', 'almost']);
  });
  it('random extra keys still count each, and two notes repeated are no restart', () => {
    const line = pitches(24);
    const rnd = analyzeFree(drillOf(lineNotes(24)), at([...line.slice(0, 10), 31, 91, 33, ...line.slice(10)]));
    expect([rnd.errors!.n, rnd.errors!.list.map((e) => e.kind)]).toEqual([3, ['added', 'added', 'added']]);
    const two = analyzeFree(drillOf(lineNotes(24)), at([...line.slice(0, 10), ...line.slice(8, 10), ...line.slice(10)]));
    expect(two.errors!.n).toBe(2);
  });
  it('the words: "started again"', () => {
    const line = pitches(12);
    const m = analyzeFree(drillOf(lineNotes(12)), at([...line.slice(0, 5), ...line]));
    expect(m.errors!.say!.first.en).toMatch(/started again/);
    expect(m.errors!.say!.first.he).toMatch(/התחלה מחדש/);
  });
});

describe('4. a wrong key in a free-time take shows as a wrong note, as in a timed take', () => {
  const ns = lineNotes(16);
  const swapped = (take: PlayedNote[]) => take.map((p, i) => (i === 5 ? { ...p, pitch: p.pitch + 1 } : p));
  it('the staff marks it wrong with the key played, never "not played"; the legend follows the marks', () => {
    const d = drillOf(ns, { keySig: 'C' } as Partial<Drill>);
    const m = analyzeFree(d, swapped(perfect(ns)));
    expect(m.errors!.list.map((e) => e.kind)).toEqual(['replaced']);
    expect(m.perNote[5].err).toBe('replaced');
    expect(m.perNote[5].got).toBe(m.perNote[5].exp.pitch + 1);
    const win = markWin(m);
    expect(markOf(m.perNote[5], win)).toBe('wrong');
    expect(markCounts(m, win)).toMatchObject({ wrong: 1, missed: 0 });
    // the staff's own reading (what it draws and what its legend lists)
    const dp = drillPiece(d, 0);
    const t = takeMarks(d, dp, m.perNote, win);
    const kinds = new Set(t.marks.values());
    expect([...kinds].sort()).toEqual(['ok', 'wrong']);
    expect([...t.played.values()]).toEqual([[m.perNote[5].exp.pitch + 1]]);
    // the same take timed marks the same way, and its key is not drawn a second time as an extra head
    const timed = analyzeTake(d, BPM, swapped(perfect(ns)));
    expect(markCounts(timed, markWin(timed))).toMatchObject({ wrong: 1, missed: 0 });
    const tt = takeMarks(d, dp, timed.perNote, markWin(timed));
    expect([[...tt.marks.values()].sort(), [...tt.played.values()]]).toEqual([[...t.marks.values()].sort(), [...t.played.values()]]);
    expect(timed.errors!.list.filter((e) => e.kind === 'replaced').map((e) => `${e.got}:${e.on}`)).toEqual(timed.extras!.map((e) => `${e.pitch}:${e.on}`));
  });
  it('a note truly left out stays "not played"; counting the take again gives the same errors', () => {
    const m = analyzeFree(drillOf(ns), perfect(ns).filter((_, i) => i !== 5));
    expect(markCounts(m, markWin(m))).toMatchObject({ wrong: 0, missed: 1 });
    const w = analyzeFree(drillOf(ns), swapped(perfect(ns)));
    expect(recount(w).n).toBe(w.errors!.n);
  });
});
