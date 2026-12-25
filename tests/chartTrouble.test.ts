// SPEC-CHART-PLAYER T7: the hard-bar coach on a chart. Faults in bars 5–6 on two days write `be` and `cf`, and
// troubleBars returns 5–6; the loop then visits a spot holding them without lowering the tune's target; the stored verdict
// is the take's own `timed` one, never the piece profile's (a 96 % take that the timed profile misses stays a miss).
// Constants are read from coach.ts and compCaller.ts.
import { describe, expect, it } from 'vitest';
import { initPlan, nextTask, recordRep, recordSpotFree, troubleBars, troubleOf, CLEAN_ACC, repVerdict, barDifficulty, segment, type PlanState, type Task } from '../src/engine/piece/coach';
import { chartCompHits, chartFaults, chartRepResult, gradeChartComp, spotReason, type ChangeSeen } from '../src/engine/piece/chartTake';
import { gradeComp, compItem } from '../src/engine/compCaller';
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

  it('a comping take on the chart grades through the one matcher: a missing 3rd in bar 8 is a voicing fault named in the key', () => {
    const p = pieceFromChart({ kind: 'text', src: 'txt:t', title: 't', text: 'Am7 | D7 | Gmaj7 | Cmaj7 | F#m7b5 | B7 | Em6 | Bm7b5 E7b9', orig: { key: 4, minor: true } }, { key: { key: 4, minor: true }, variant: { kind: 'ladder', step: 'V0' }, part: 'comp', bpm: 112 });
    const hits = chartCompHits(p, 0, 7, 'charleston');
    // bar 8 has two changes: Charleston reaches Bm7b5 (beat 1) and its "and of 2"; E7b9 on beat 3 gets its own hit
    expect(hits.filter((h) => h.pbar === 7).map((h) => [h.beat, h.sym, h.change])).toEqual([[28, 'Bm7b5', true], [29.5, 'Bm7b5', false], [30, 'E7b9', true]]);
    const attacks = hits.map((h) => ({ beat: h.beat + 0.05, pcs: h.sym === 'E7b9' ? [2] : h.guide }));
    const g = gradeChartComp(p, 0, 7, 'charleston', attacks, { win: COMP_WIN, bpm: 112, key: { key: 4, minor: true } });
    expect(g.clean).toBe(false);
    expect(g.faults.cf).toEqual({ 7: ['voicing'] });
    expect(g.barMarks[6]).toBe('ok');
    expect(g.barMarks[7]).toBe('bad');
    expect(g.worst).toEqual({ bar: 7, sym: 'E7b9', fault: 'voicing', missing: { tone: '3rd', name: 'G♯' } });
    // a late change: 0.45 beat after its place
    const late = gradeChartComp(p, 0, 7, 'charleston', hits.map((h) => ({ beat: h.beat + (h.pbar === 5 ? 0.45 : 0), pcs: h.guide })), { win: COMP_WIN, bpm: 96, key: { key: 4, minor: true } });
    expect(late.faults.cf[5]).toContain('late');
    expect(Math.round(late.worst!.ms!)).toBe(Math.round(0.45 * 625));
    // every change on time with its guide tones: clean (the timed profile: all hits, no extras), once the ♭9 the E7b9 names sounds too (SPEC-FOCUS-NOTES)
    const take = (flat9: boolean) => gradeChartComp(p, 0, 7, 'charleston', hits.map((h) => ({ beat: h.beat, pcs: flat9 && h.sym === 'E7b9' ? [...h.guide, 5] : h.guide })), { win: COMP_WIN, bpm: 112, key: { key: 4, minor: true } });
    expect(take(true).clean).toBe(true);
    expect([take(false).verdict, take(false).worst, take(false).key.line!.en]).toEqual(['almost', { bar: 7, sym: 'E7b9', fault: 'colour' }, '♭9 of E7♭9 missing, bar 8']);
  });

  it('Comp Caller grades as before through the shared matcher', () => {
    for (let i = 0; i < 6; i++) {
      const it = compItem(99, i, 1 + (i % 6));
      const g = gradeComp(it, [{ beat: 0.05, pcs: [] }, { beat: 1.5 }, { beat: 4.6 }, { beat: 9 }]);
      expect(g.marks.length).toBeGreaterThan(0);
      expect(g.barMarks.length).toBe(it.chords.length);
    }
  });
});

describe('why a spot is looped, in words that are true of it (played review 2026-12-24)', () => {
  const count = (b: number) => piece.chords!.filter((c) => c.bar === b).length;
  const one = piece.bars.findIndex((_, b) => count(b) === 1);
  const two = piece.bars.findIndex((_, b) => count(b) > 1);
  const said = (bars: number[], from: number, to: number) => spotReason([{ cf: Object.fromEntries(bars.map((b) => [b, ['missed-change']])) }], piece, from, to).en;
  it('"two changes in a bar" only where the bar that got no chord has two', () => {
    expect([one, two].every((b) => b >= 0)).toBe(true);
    expect(said([two], two, two)).toBe('two changes in a bar');
    expect(said([one], one, one)).toBe('a change with no chord');
    // (a bar with two in the spot, the missed one has one chord)
    expect(said([one], 0, piece.bars.length - 1)).toBe('a change with no chord');
    expect(said([one, two], 0, piece.bars.length - 1)).toBe('a change with no chord');
  });
  it('a take with nothing played on one chord a bar never says it; the other reasons are as they were', () => {
    const g = gradeChartComp(piece, one, one, 'charleston', [], { win: COMP_WIN, bpm: 100, key: { key: 4, minor: true } });
    expect(spotReason([g.faults], piece, one, one).en).toBe('a change with no chord');
    expect([['late'], ['voicing'], ['rule'], []].map((f) => spotReason([{ cf: { 0: f } }], piece, 0, 1).en)).toEqual(['fast change', 'guide tones', 'stage rule', 'next part']);
    expect(spotReason(null, piece, 0, 1).he).toBe('כל השיר');
  });
});
