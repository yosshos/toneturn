import { describe, expect, it } from 'vitest';
import { floorOf, fullRunsOf, initPlan, type PlanState } from '../src/engine/piece/coach';
import { cuePoints, flowFor, flowTask, initFlow, meet, MEMORY_STARTS, musicReady, recordFlowRep, recordMemory, recordPre, stageOf, startMemory, type FlowState } from '../src/engine/piece/stages';
import type { Piece } from '../src/engine/piece/score';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';

const piece = (): Piece => pdToPiece(pdPiece('minuet-g')!);
const marked = (): Piece => {
  const p = piece();
  return { ...p, notes: p.notes.map((n) => ({ ...n, dyn: 'mf' })) };
};
const clean = { acc: 1, timingOk: true };
const now = new Date('2026-12-01T10:00:00Z');

/** Drive the flow with clean reps until `stop` says so (or a cap). */
function drive(p: Piece, plan: PlanState, flow: FlowState, stop: (st: ReturnType<typeof flowTask>, plan: PlanState, flow: FlowState) => boolean, touchOk = true, cap = 3000, level?: number) {
  for (let i = 0; i < cap; i++) {
    const ft = flowTask(plan, flow, p);
    if (stop(ft, plan, flow)) break;
    if (ft.stage === 'meet') {
      flow = meet(flow);
      continue;
    }
    if (!ft.task) break;
    if (ft.pre) {
      const r = recordPre(plan, flow, ft.task.chunk, ft.pre, { acc: 1 });
      plan = r.plan;
      flow = r.flow;
      continue;
    }
    const r = recordFlowRep(plan, flow, ft.task, clean, now, { ok: touchOk }, level);
    plan = r.plan;
    flow = r.flow;
  }
  return { plan, flow };
}

describe('the staged flow (stages 0–3 before the ladder)', () => {
  it('opens on the meet page, then a read-through, then rubato before any tempo', () => {
    const p = piece();
    const plan = initPlan(p, { target: 112 }, 'd1');
    let flow = initFlow(p, plan);
    expect(flowTask(plan, flow, p).stage).toBe('meet');
    flow = meet(flow);
    const t1 = flowTask(plan, flow, p);
    expect(t1.stage).toBe('probe');
    expect(t1.pre).toBe('probe');
    // a fluent read-through: no hands separate, a little higher start tempo, then rubato (required)
    const r = recordPre(plan, flow, t1.task!.chunk, 'probe', { acc: 1 });
    expect(r.plan.chunks[0].tempo).toBeGreaterThan(plan.chunks[0].tempo);
    const t2 = flowTask(r.plan, r.flow, p);
    expect(t2.pre).toBe('rubato');
    // after a fluent read-through one clean untimed pass opens the ladder (owner 2026-12-02: no grinding); a miss or a
    // stop doesn't count
    let f = recordPre(r.plan, r.flow, t2.task!.chunk, 'rubato', { acc: 0.9 }).flow;
    expect(flowTask(r.plan, f, p).pre).toBe('rubato');
    f = recordPre(r.plan, f, t2.task!.chunk, 'rubato', { acc: 1, stopped: true }).flow;
    expect(flowTask(r.plan, f, p).pre).toBe('rubato');
    f = recordPre(r.plan, f, t2.task!.chunk, 'rubato', { acc: 1 }).flow;
    expect(flowTask(r.plan, f, p).stage).toBe('ladder');
    expect(flowTask(r.plan, f, p).pre).toBeUndefined();
  });

  it('a rough read-through brings hands separate (each hand once), two rubato passes and a lower start tempo', () => {
    const p = piece();
    const plan = initPlan(p, { target: 112 }, 'd1');
    const flow = meet(initFlow(p, plan));
    const id = flowTask(plan, flow, p).task!.chunk;
    const r = recordPre(plan, flow, id, 'probe', { acc: 0.6 });
    // owner 2026-12-09: an inaccurate free pass starts at the passage's floor or the old start share, whichever is higher
    // (no lower: under the floor slowing makes it harder)
    expect(r.plan.chunks[0].tempo).toBe(Math.max(floorOf(plan, plan.chunks[0]), Math.round(112 * 0.55)));
    expect(flowTask(r.plan, r.flow, p).pre).toBe('hands-R');
    let f = r.flow;
    f = recordPre(r.plan, f, id, 'hands-R', { acc: 1 }).flow;
    expect(flowTask(r.plan, f, p).pre).toBe('hands-L');
    f = recordPre(r.plan, f, id, 'hands-L', { acc: 1 }).flow;
    expect(flowTask(r.plan, f, p).pre).toBe('rubato');
    f = recordPre(r.plan, f, id, 'rubato', { acc: 1 }).flow;
    expect(flowTask(r.plan, f, p).pre).toBe('rubato');
    f = recordPre(r.plan, f, id, 'rubato', { acc: 1 }).flow;
    expect(flowTask(r.plan, f, p).stage).toBe('ladder');
  });

  it('a plan from before the flow keeps its progress (started chunks skip stages 1–3)', () => {
    const p = piece();
    let plan = initPlan(p, { target: 112 }, 'd1');
    plan = { ...plan, chunks: plan.chunks.map((c, i) => (i === 0 ? { ...c, best: 70 } : c)), log: [{ at: now.toISOString(), chunk: 'c0', tempo: 70, acc: 1, clean: true }] };
    const flow = flowFor(p, plan, undefined);
    expect(flow.met).toBe(true);
    expect(flowTask(plan, flow, p).stage).toBe('ladder');
  });
});

describe('the music layer and the full runs (stages 6–7)', () => {
  it('an unmarked piece needs no music layer and finishes on its one clean whole run (owner 2026-12-13)', () => {
    const p = piece();
    let plan = initPlan(p, { target: 112 }, 'd1');
    let flow = initFlow(p, plan);
    expect(flow.marked).toEqual([]);
    ({ plan, flow } = drive(p, plan, flow, (_t, pl) => fullRunsOf(pl).length > 0));
    expect(fullRunsOf(plan)).toEqual(['d1']);
    expect(plan.done).toBe(true);
    expect(stageOf(plan, flow)).toBe('review');
  });

  it('full runs wait for the music layer from Level 4 (W6): a clean run at tempo without the touch passed does not count', () => {
    const p = marked();
    let plan = initPlan(p, { target: 112 }, 'd1');
    let flow = initFlow(p, plan);
    expect(flow.marked.length).toBe(plan.order.length);
    let sawMusic = false;
    let sawFirst = false;
    ({ plan, flow } = drive(p, plan, flow, (t) => {
      if (t.stage === 'music') sawMusic = true;
      return false;
    }, false, 1500, 5));
    expect(sawMusic).toBe(true);
    expect(fullRunsOf(plan)).toEqual([]);
    expect(musicReady(flow)).toBe(false);
    // the same takes with every touch line passed: the music layer passes and the next clean run at tempo counts
    // (SPEC-PRACTICE-LOOP P5: the loop decides which take comes next — the whole run comes when its cadence says)
    let r = { plan, flow, events: [] as { k: string }[] };
    for (let i = 0; i < 400 && !fullRunsOf(r.plan).length; i++) {
      const ft = flowTask(r.plan, r.flow, p);
      if (ft.pre) {
        const x = recordPre(r.plan, r.flow, ft.task!.chunk, ft.pre, { acc: 1 });
        r = { plan: x.plan, flow: x.flow, events: [] };
        continue;
      }
      r = recordFlowRep(r.plan, r.flow, ft.task!, clean, now, { ok: !sawFirst ? false : true }, 5);
      if (r.events.some((e) => e.k === 'musicFirst')) sawFirst = true;
      if (fullRunsOf(r.plan).length) expect(musicReady(r.flow)).toBe(true);
    }
    expect(sawFirst).toBe(true);
    expect(musicReady(r.flow)).toBe(true);
    expect(fullRunsOf(r.plan)).toEqual(['d1']);
  });
});

describe('memory (stage 8): an optional mark, never a gate', () => {
  const learned = () => {
    const p = piece();
    let plan = initPlan(p, { target: 112 }, 'd1');
    let flow = initFlow(p, plan);
    ({ plan, flow } = drive(p, plan, flow, (_t, pl) => fullRunsOf(pl).length > 0));
    return { p, plan, flow };
  };
  const seq = (xs: number[]) => {
    let i = 0;
    return () => xs[i++ % xs.length];
  };

  it('cue points are section and chunk starts', () => {
    const { p, plan } = learned();
    const cs = cuePoints(p, plan);
    expect(cs[0]).toBe(0);
    for (const c of plan.order) expect(cs).toContain(plan.chunks.find((x) => x.id === c)!.from);
  });

  it('a cold session: 3 random starts clean + a clean full run earn the mark', () => {
    const { p, plan, flow } = learned();
    const later = new Date(now.getTime() + 9 * 3600000);
    let f = startMemory(p, plan, flow, later, seq([0.3, 0.7, 0.1]));
    expect(f.memory.session!.cold).toBe(true);
    for (let i = 0; i < Math.min(MEMORY_STARTS, f.memory.session!.cues.length); i++) {
      const t = flowTask(plan, f, p);
      expect(t.memory).toBe('start');
      f = recordMemory(f, 'start', true, 'd2').flow;
    }
    const run = flowTask(plan, f, p);
    expect(run.memory).toBe('run');
    expect(run.task!.from).toBe(0);
    const r = recordMemory(f, 'run', true, 'd2');
    expect(r.events.some((e) => e.k === 'memoryEarned')).toBe(true);
    expect(r.flow.memory.earned).toBe('d2');
    expect(r.flow.memory.session).toBeUndefined();
  });

  it('a warm session is practice, not the mark; too many misses end the session', () => {
    const { p, plan, flow } = learned();
    let f = startMemory(p, plan, flow, new Date(now.getTime() + 3600000));
    expect(f.memory.session!.cold).toBe(false);
    while (flowTask(plan, f, p).memory === 'start') f = recordMemory(f, 'start', true, 'd1').flow;
    const r = recordMemory(f, 'run', true, 'd1');
    expect(r.events.some((e) => e.k === 'memoryWarm')).toBe(true);
    expect(r.flow.memory.earned).toBeUndefined();
    let g = startMemory(p, plan, flow, new Date(now.getTime() + 9 * 3600000));
    let ev: string[] = [];
    for (let i = 0; i < 6 && g.memory.session; i++) {
      const x = recordMemory(g, 'start', false, 'd2');
      g = x.flow;
      ev = [...ev, ...x.events.map((e) => e.k)];
    }
    expect(ev).toContain('memoryRetry');
    expect(g.memory.session).toBeUndefined();
  });

  it('the piece is learned without the memory mark', () => {
    const { plan, flow } = learned();
    // owner 2026-12-13, the one-performance rule: the one clean whole run learned it — memory never blocks it
    expect(plan.done).toBe(true);
    expect(flow.memory.earned).toBeUndefined();
  });
});
