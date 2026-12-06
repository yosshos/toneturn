// Owner 2026-12-06: "the blue bar that appears after the notes is still there" (0.172 had removed a bar from the
// keyboard strip). The bar was the late timing tick, drawn after every note of a take that sat steadily behind the
// click. Principle, swept over offsets, tempos' windows and lengths: a steady offset never marks every note; a note
// uneven against it keeps its tick; wrong / missed heads are untouched. All staff and tab marks go through drawMarks,
// which applies this (source check below).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { softTick, steadyOffset, steadyResults } from '../src/engine/noteMarks';
import { steadied, type MarkSpot } from '../src/ui/markLayer';

const take = (n: number, lag: number, win: number, jitter = 8): MarkSpot[] =>
  Array.from({ length: n }, (_, i) => {
    const dev = lag + ((i * 37) % (2 * jitter + 1)) - jitter;
    return { mark: Math.abs(dev) > win ? (dev < 0 ? 'early' : 'late') : 'ok', x: i * 20, y: 0, hw: 5, dev, win };
  });

const ticked = (ss: MarkSpot[]) => ss.filter((s) => s.mark === 'early' || s.mark === 'late' || (s.mark === 'ok' && softTick(s.dev, s.win))).length;

describe('a steady offset is not a bar after every note', () => {
  for (const win of [30, 45, 70])
    for (const lag of [-180, -90, 60, 110, 250])
      for (const n of [8, 15, 29])
        it(`win ${win}, offset ${lag} ms, ${n} notes`, () => {
          const raw = take(n, lag, win);
          const out = steadied(raw);
          if (Math.abs(lag) > win / 2 + 8) expect(ticked(raw)).toBeGreaterThan(n / 2);
          expect(ticked(out)).toBe(0);
          // one note further off against the offset keeps its tick, alone
          const odd = raw.map((s, i) => (i === 3 ? { ...s, dev: (s.dev as number) + Math.sign(lag) * 3 * win, mark: lag < 0 ? 'early' : 'late' } as MarkSpot : s));
          const o2 = steadied(odd);
          expect(ticked(o2)).toBe(1);
          expect(o2[3].mark).toBe(lag < 0 ? 'early' : 'late');
        });

  it('an uneven take (no steady side) is marked as it is', () => {
    const devs = [-80, 90, -70, 85, -60, 100, 5, -90];
    expect(steadyOffset(devs, 40)).toBe(0);
    const ss = devs.map((dev, i): MarkSpot => ({ mark: Math.abs(dev) > 40 ? (dev < 0 ? 'early' : 'late') : 'ok', x: i, y: 0, hw: 5, dev, win: 40 }));
    expect(steadied(ss)).toEqual(ss);
  });

  it('too few timed notes, or an offset inside half the window: nothing changes', () => {
    expect(steadyOffset([120, 130, 110], 40)).toBe(0);
    expect(steadyOffset([15, 18, 12, 16, 14], 40)).toBe(0);
    expect(steadyOffset([120, 130, 110, 125], 40)).toBe(125);
  });

  it('wrong, missed and extra heads are never moved or recoloured', () => {
    const ss: MarkSpot[] = [...take(10, 120, 40), { mark: 'wrong', x: 1, y: 2, hw: 5, dev: 130, win: 40, ghostY: 9 }, { mark: 'missed', x: 3, y: 2, hw: 5 }, { mark: 'extra', x: 4, y: 2, hw: 5, dev: 300, win: 40 }];
    const out = steadied(ss);
    expect(out.slice(10)).toEqual(ss.slice(10));
  });

  it('the result staff reads each note against the offset too: heads, ticks and "+110" labels (steadyResults)', () => {
    const exp = (b: number) => ({ pitch: 60 + b, beat: b, dur: 1, hand: 'R' as const });
    const per = Array.from({ length: 8 }, (_, b) => ({ exp: exp(b), played: { pitch: 60 + b, on: b * 500 + 110, off: null, vel: 64 }, dev: b === 3 ? 410 : 110 + (b % 2) * 6, ok: true }));
    per.push({ exp: exp(8), played: { pitch: 70, on: 0, off: null, vel: 64 }, dev: 300, ok: false });
    const out = steadyResults(per, 40);
    expect(out.filter((r) => r.ok && Math.abs(r.dev as number) > 40).map((r) => r.exp.beat)).toEqual([3]);
    expect(out[8]).toEqual(per[8]); // a wrong note keeps its own offset
    expect(per[0].dev).toBe(110); // display only: the take is not changed
    const src = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(src.match(/steadyResults\(result\.perNote, timingMs\)/g)?.length).toBe(2);
  });

  it('every staff and tab mark layer goes through the steadied spots', () => {
    const s = readFileSync('src/ui/markLayer.ts', 'utf8');
    expect(s).toMatch(/const spots = steadied\(spots0\);/);
    // no other module draws a staff tick of its own
    for (const f of ['src/ui/NoteViews.tsx', 'src/ui/DrillStaff.tsx', 'src/ui/Drills.tsx']) {
      let src = '';
      try {
        src = readFileSync(f, 'utf8');
      } catch {
        continue;
      }
      expect(src, f).not.toMatch(/className=\{?["'`]mk-tick/);
    }
  });
});
