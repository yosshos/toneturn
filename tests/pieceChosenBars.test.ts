// SPEC-PRACTICE-LOOP P5 (§7, the two layers): "Practise these bars" on a balanced plan goes through the one scheduler as a
// learner-chosen spot visit (Bps.choose). Before P5 it flagged the units holding the bars as "parked yesterday": the whole
// unit came under the line "first, as planned — sleep helps", and a bar in a repeat's later pass (half the Minuet's played
// bars) was no open segment, so the choice was silently dropped.
import { describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { initPlan, nextTask, recordRep, recordSpotFree, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced, balancedChoose } from '../src/engine/piece/balanced';
import { flowTask, initFlow, meet, practiseFirst } from '../src/engine/piece/stages';

describe('Practise these bars on the scheduler (P5)', async () => {
  const item = libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!;
  const p = await loadLibraryPiece(item);
  const target = libraryTarget(item, p);
  let clock = Date.parse('2026-12-10T10:00:00Z');
  const at = () => new Date((clock += 20_000));
  // a plan some way in: a learner clean at 80 % accuracy on every 3rd take
  let plan0 = adoptBalanced(initPlan(p, { target }, '2026-12-10'), p, 'piece:lib:minuet');
  for (let i = 0; i < 150; i++) {
    const t = nextTask(plan0)!;
    plan0 = t.spot === 'free' ? recordSpotFree(plan0, { acc: 1 }).state : recordRep(plan0, t, { acc: i % 3 ? 1 : 0.8, timingOk: true }, at()).state;
  }
  const openEnd = (s: PlanState) => s.bps!.units[s.bps!.opened - 1].to;

  it('choosing bars N–M makes the next task exactly those bars, named as the learner’s choice', () => {
    expect(openEnd(plan0)).toBeGreaterThanOrEqual(11);
    for (const [a, b] of [[5, 6], [9, 11], [2, 2]] as [number, number][]) {
      const s = balancedChoose(plan0, [[a, b]]);
      const t = nextTask(s)!;
      expect([t.from, t.to, t.bps?.why]).toEqual([a, b, 'chosen']);
      expect(flowTask(s, meet(initFlow(p, s)), p).stage).toBe('ladder');
      // the visit stays on them after a miss (never back to the coach's pick in between)
      const s2 = recordRep(s, t, { acc: 0.5, timingOk: true }, at()).state;
      const t2 = nextTask(s2)!;
      expect([t2.from, t2.to]).toEqual([a, b]);
    }
  });

  it('a bar in a repeat’s later pass is chosen too (it was dropped), and its evidence lands on the written bar in the same scheduler state', () => {
    const s = balancedChoose(plan0, [[17, 18]]);
    expect(openEnd(plan0)).toBeGreaterThanOrEqual(18);
    expect(s).not.toBe(plan0);
    const t = nextTask(s)!;
    expect([t.from, t.to, t.bps?.why]).toEqual([17, 18, 'chosen']);
    const w = s.bps!.canon![18];
    expect(w).toBe(2);
    const before = s.bps!.est[w].mu;
    const s2 = recordRep(s, t, { acc: 0.5, timingOk: true, barErrors: { 17: 0, 18: 3 }, barNotes: { 17: 4, 18: 4 } }, at()).state;
    expect(s2.bps!.est[w].mu).toBeLessThan(before);
    expect(s2.bps!.est[18].mu).toBe(s.bps!.est[18].mu);
    // one source of truth: nothing of the classic coach is written
    expect(s2.troubleQueue ?? []).toEqual([]);
    expect(s2.spot ?? null).toBeNull();
  });

  it('two chosen bars: one visit each, in order; a bar that stopped goes untimed first', () => {
    const flow = meet(initFlow(p, plan0));
    const x = practiseFirst(plan0, flow, [6, 10], [10]);
    expect(x.flow.slow ?? {}).toEqual({});
    let s = x.plan;
    let t = nextTask(s)!;
    expect([t.from, t.to, t.bps?.why, t.spot]).toEqual([5, 6, 'chosen', undefined]);
    for (let i = 0; i < 12 && nextTask(s)!.from === 5; i++) s = recordRep(s, nextTask(s)!, { acc: 1, timingOk: true }, at()).state;
    // (a run may come between the two visits, as after any visit)
    for (let i = 0; i < 3 && nextTask(s)!.bps?.zoom; i++) s = recordRep(s, nextTask(s)!, { acc: 1, timingOk: true }, at()).state;
    t = nextTask(s)!;
    // (the untimed pass's own line: "Bars 10–11 without the click first.")
    expect([t.from, t.to, t.bps?.why, t.spot]).toEqual([9, 10, 'untimed', 'free']);
    expect(flowTask(s, x.flow, p).stage).toBe('rubato');
  });

  it('bars not open yet are left out; nothing open among them leaves the plan as it is', () => {
    const end = openEnd(plan0);
    if (end + 2 < p.bars.length) expect(balancedChoose(plan0, [[end + 1, end + 2]])).toBe(plan0);
    const s = balancedChoose(plan0, [[end - 1, end + 3]]);
    const t = nextTask(s)!;
    expect([t.from, t.to]).toEqual([end - 1, end]);
  });
});
