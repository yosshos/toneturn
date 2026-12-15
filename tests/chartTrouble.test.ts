// SPEC-CHART-PLAYER T7: the hard-bar coach on a chart. Faults in bars 5–6 on two days write `be` and `cf`, and
// troubleBars returns 5–6; the loop then visits a spot holding them without lowering the tune's target; the stored verdict
// is the take's own `timed` one, never the piece profile's (a 96 % take that the timed profile misses stays a miss).
// Constants are read from coach.ts and compCaller.ts.
import { describe, expect, it } from 'vitest';
import { initPlan, nextTask, recordRep, recordSpotFree, troubleBars, troubleOf, CLEAN_ACC, repVerdict, barDifficulty, segment, type PlanState, type Task } from '../src/engine/piece/coach';
import { chartFaults, chartRepResult, type ChangeSeen } from '../src/engine/piece/chartTake';
import { COMP_WIN } from '../src/engine/compCaller';
import { pieceFromChart } from '../src/engine/piece/fromChart';
import { STANDARDS } from '../src/engine/standardsLib';

const std = STANDARDS.find((s) => s.id === 'autumn')!;
const piece = pieceFromChart({ kind: 'std', entry: std }, { key: { key: 4, minor: true }, variant: { kind: 'ladder', step: 'V0' }, part: 'comp', bpm: 112 });
const TARGET = 112;

/** A take of bars from–to: every change on time, except the bars in `bad` (a missed 3rd, and a late change). */
function take(t: Task, bad: number[]) {
  const changes: ChangeSeen[] = [];
  for (const c of piece.chords!) {
    if (c.bar < t.from || c.bar > t.to) continue;
    const hit = bad.includes(c.bar);
    changes.push({ bar: c.bar, change: true, mark: hit ? 'chord' : 'ok', near: 0 });
    if (hit) changes.push({ bar: c.bar, change: true, mark: 'miss', near: 0.45 });
  }
  const faults = chartFaults(changes, { win: COMP_WIN });
  const n = changes.length;
  const wrong = changes.filter((c) => c.mark !== 'ok').length;
  return chartRepResult({ verdict: wrong ? 'not' : 'clean', acc: n ? (n - wrong) / n : 1, timingOk: !wrong, faults, from: t.from, to: t.to, key: 4, step: 'V0', seed: 7 });
}

describe('the hard-bar coach on a chart (T7)', () => {
  it('faults write be and cf; the worst bar is the take’s bar', () => {
    const f = chartFaults(
      [
        { bar: 4, change: true, mark: 'chord', near: 0 },
        { bar: 5, change: true, mark: 'miss', near: 0.4 },
        { bar: 5, change: true, mark: 'chord', near: 0 },
        { bar: 7, change: true, mark: 'miss', near: null },
        { bar: 7, change: false, mark: 'miss', near: null },
      ],
      { win: COMP_WIN, ruleBars: [9] },
    );
    expect(f.cf).toEqual({ 4: ['voicing'], 5: ['late', 'voicing'], 7: ['missed-change'], 9: ['rule'] });
    expect(f.be).toEqual({ 4: 1, 5: 2, 7: 1, 9: 1 });
    expect(f.errorBar).toBe(5);
    expect(chartFaults([{ bar: 2, change: true, mark: 'miss', near: -0.5 }], { win: COMP_WIN }).cf).toEqual({ 2: ['early'] });
  });

  it('bars 5–6 failing on two days become trouble; the loop visits them at the tune’s target', () => {
    let s: PlanState = initPlan(piece, { target: TARGET }, '2026-12-14', 'piece:std:autumn');
    let clock = Date.UTC(2026, 11, 14, 7);
    const BAD = [4, 5];
    const drive = (n: number) => {
      for (let i = 0; i < n; i++) {
        const t = nextTask(s)!;
        if (t.spot === 'free') {
          s = recordSpotFree(s, { acc: 1 }).state;
          continue;
        }
        s = recordRep(s, t, take(t, BAD), new Date((clock += 30_000))).state;
      }
    };
    drive(40);
    clock = Date.UTC(2026, 11, 15, 7);
    s = { ...s, day: '2026-12-15' };
    drive(40);
    const withCf = s.log.filter((x) => x.cf);
    expect(withCf.length).toBeGreaterThan(0);
    expect(withCf.every((x) => Object.keys(x.cf!).every((b) => BAD.includes(Number(b))))).toBe(true);
    expect(withCf.every((x) => x.key === 4 && x.step === 'V0' && x.seed === 7)).toBe(true);
    expect(withCf.every((x) => x.be && Object.keys(x.be).length > 0)).toBe(true);
    const tb = troubleBars(s);
    expect(tb.slice(0, 2).sort()).toEqual([4, 5]);
    expect(troubleOf(s)[4].days.length).toBeGreaterThanOrEqual(2);
    // the tune's target never drops (the spot works under it; piece-spot-fix: never drop the whole tune's tempo)
    expect(s.target).toBe(TARGET);
    const t = nextTask(s)!;
    expect(t.from <= 5 && t.to >= 4).toBe(true);
  });

  it('the stored verdict is the take’s timed one: a 96 % chart take that the timed profile misses stays a miss', () => {
    const s = initPlan(piece, { target: TARGET }, '2026-12-15', 'piece:std:autumn');
    const t = nextTask(s)!;
    const res = { acc: 0.96, timingOk: true, verdict: 'not' as const, barErrors: { [t.from]: 1 }, errorBar: t.from };
    expect(0.96).toBeGreaterThanOrEqual(CLEAN_ACC);
    expect(repVerdict(res)).toBe('clean');
    const r = recordRep(s, t, res, new Date(Date.UTC(2026, 11, 15, 8)));
    expect(r.state.log[r.state.log.length - 1].clean).toBe(false);
  });

  it('a priori difficulty on a chart: a fast change with a jump ranks above a held chord, on the staff scale', () => {
    const p = pieceFromChart({ kind: 'text', src: 'txt:x', title: 'x', text: 'Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Ebm7 Ab7 Dbmaj7 Gb7 | Cmaj7', orig: { key: 0 } }, { key: { key: 0 }, variant: { kind: 'ladder', step: 'V0' }, part: 'comp', bpm: 160 });
    const d = barDifficulty(p, 160);
    expect(d[6]).toBeGreaterThan(d[0] + 1);
    expect(segment(p, 160).some((c) => c.spot && c.from <= 6 && c.to >= 6)).toBe(true);
  });
});
