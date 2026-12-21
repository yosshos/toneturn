// Owner 2026-12-21 (Clementi, 76 bars): Toni said "all bars are in, from now the whole piece goes to 156", then served bars
// 36-38 at 112. The announcement comes from the same plan object that serves the next take: "every bar is in" is said only
// with a take that IS the whole piece, at the tempo that take asks.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, nextTask, recordRep, startDay, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const clean = (t: Task): RepResult => {
  const barNotes: Record<number, number> = {};
  for (let b = t.from; b <= t.to; b++) barNotes[b] = minuet.notes.filter((n) => n.bar === b).length;
  return { acc: 1, timingOk: true, barErrors: {}, barNotes, errorBar: null };
};

describe('allOpen is announced with the take it names', () => {
  it('every allOpen comes with a whole-piece next take at the tempo named; never with a passage', () => {
    let plan: PlanState = adoptBalanced(startDay(initPlan(minuet, { target: 140 }, '2026-12-21', 'piece:lib:minuet-g-anh114'), '2026-12-21', { now: new Date('2026-12-21T09:00:00Z') }), minuet, 'piece:lib:minuet-g-anh114');
    let at = Date.parse('2026-12-21T09:00:00Z');
    const lastBar = minuet.bars.length - 1;
    const said: { i: number; ev: Extract<CoachEvent, { k: 'allOpen' }>; next: Task }[] = [];
    let anyPassageNext = false;
    for (let i = 0; i < 160 && !plan.done; i++) {
      const t = nextTask(plan);
      if (!t) break;
      at += 40_000;
      const r = recordRep(plan, t, t.bps?.chal ? { ...clean(t), acc: 0.5 } : clean(t), new Date(at));
      plan = r.state;
      const next = nextTask(plan);
      const ev = r.events.find((e): e is Extract<CoachEvent, { k: 'allOpen' }> => e.k === 'allOpen');
      if (ev && next) said.push({ i, ev, next });
      if (!ev && next && !(next.from === 0 && next.to === lastBar)) anyPassageNext = true;
    }
    expect(anyPassageNext).toBe(true);
    expect(said.length).toBe(1);
    for (const s of said) {
      expect([s.next.from, s.next.to]).toEqual([0, lastBar]);
      expect(s.ev.tempo).toBe(s.next.tempo);
    }
  });
});
