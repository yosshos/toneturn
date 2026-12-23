// The owner's practice of Czerny Op. 599 No. 89 (2026-12-20 to 12-23), replayed take by take through the app's own path. Read by
// tests/pieceReplayCzerny1223.test.ts and, in the page, by e2e/pieceTempoSaid.spec.ts. The fixture holds his takes as stored
// (tests/fixtures/czernySession-2026-12-23.json, no personal ids).
import type { Piece } from '../src/engine/piece/score';
import { initPlan, startDay, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { withPace } from '../src/engine/piece/balanced';
import { flowTask, initFlow, meet, recordFlowRep, recordPre, recordPreBoth, recordSpotPre, seedRepeatTempo, type FlowState } from '../src/engine/piece/stages';

export interface CzernyTake { at: string; from: number; to: number; tempo: number | null; clean: boolean; acc: number; pre?: string; stopped?: boolean; stops?: number; be?: Record<number, number>; /** The bars he stopped in (the stored line). */ sb?: number[]; timingOk?: boolean; chal?: boolean }
export interface CzernyFixture { target: number; startPct: number; pace: number; free: Record<string, number>; takes: CzernyTake[] }
export interface CzernyStep { x: CzernyTake; ask: Task; next: Task; events: CoachEvent[] }

/** Every take as played, up to `until` (the fixture's time); the ask is the coach's own when it lands on the same bars, else those
 *  bars at the tempo played. `shiftMs` moves every take in time (the page: his session as if it were running now). */
export function replayCzerny(p: Piece, F: CzernyFixture, o: { until?: string; shiftMs?: number } = {}): { plan: PlanState; flow: FlowState; steps: CzernyStep[] } {
  const notes = (b: number) => p.notes.filter((n) => n.bar === b).length;
  // (the earlier days move by whole days: moved with the last one, an evening ran past midnight into the morning's day, and the two
  // sessions were one — the page asked other bars whenever the test ran later than his practice)
  const DAY = 86_400_000;
  const last = F.takes.filter((x) => !o.until || x.at <= o.until).pop()!.at;
  const shift = o.shiftMs ?? 0;
  const days = Math.floor((Date.parse(last) + shift) / DAY) - Math.floor(Date.parse(last) / DAY);
  const when = (x: CzernyTake) => new Date(Date.parse(x.at) + (x.at.slice(0, 10) === last.slice(0, 10) ? shift : days * DAY));
  const dayOf = (d: Date) => d.toISOString().slice(0, 10);
  let plan = initPlan(p, { target: F.target, startPct: F.startPct }, dayOf(when(F.takes[0])), 'piece:lib:czerny-599-89');
  let flow: FlowState = meet(initFlow(p, plan), true);
  const steps: CzernyStep[] = [];
  for (const x of F.takes) {
    if (o.until && x.at > o.until) break;
    if (x.stopped) continue; // left before the end: the coach's state never moved
    const now = when(x);
    plan = seedRepeatTempo(withPace(startDay(plan, dayOf(now), { pace: F.pace, now }), F.pace), p);
    const ft = flowTask(plan, flow, p);
    const t = ft.task!;
    if (x.pre) {
      const r = { acc: x.acc, stopped: (x.stops ?? 0) > 0, bpm: x.clean ? (F.free[t.chunk] ?? null) : null };
      // (12-22 20:26:32: the hand-separate pass was played with both hands: it passed every hand stage)
      const out = t.spot === 'free' ? recordSpotPre(plan, flow, r) : x.at.startsWith('2026-12-22T20:26:32') ? recordPreBoth(plan, flow, t.chunk, 'hands-R', r, { bpm: F.free[t.chunk] }) : recordPre(plan, flow, t.chunk, ft.pre!, r);
      plan = out.plan;
      flow = out.flow;
      continue;
    }
    const barNotes = Object.fromEntries(Array.from({ length: x.to - x.from + 1 }, (_, i) => [x.from + i, notes(x.from + i)]));
    const res: RepResult = { acc: x.acc, timingOk: x.timingOk ?? true, barErrors: x.be ?? {}, barNotes, verdict: x.clean ? 'clean' : 'not', errorBar: null, ...(x.sb ? { stopBars: x.sb } : {}) };
    const same = t.from === x.from && t.to === x.to;
    const task: Task = same ? { ...t, tempo: x.tempo! } : { ...t, from: x.from, to: x.to, tempo: x.tempo! };
    const out = recordFlowRep(plan, flow, task, res, now, undefined, 2);
    plan = out.plan;
    flow = out.flow;
    steps.push({ x, ask: t, next: flowTask(plan, flow, p).task!, events: out.events as CoachEvent[] });
  }
  return { plan, flow, steps };
}
