// SPEC-PIECE-TOUCH: "From here the music counts too" was said after a missed take at the music tempo while the next step was
// an untimed pass (stage 4/10, "17 wrong notes. From here the music counts too…"). The line belongs to the start of the
// music stage only: stages.ts withNextUp keeps a `musicOn` event only when the next flow task is the music stage.
import { describe, expect, it } from 'vitest';
import { initPlan } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet, MUSIC_FROM, recordFlowRep, recordPre, withNextUp, type FlowEvent } from '../src/engine/piece/stages';
import { flowLine } from '../src/ui/Pieces';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';

const p0 = pdToPiece(pdPiece('minuet-g')!);
const marked = { ...p0, notes: p0.notes.map((n) => ({ ...n, dyn: 'mf' as const })) };
const now = new Date('2026-12-01T10:00:00Z');

/** Play clean until the first task at the music tempo, then take it with `res`: the events the screen would turn into a line. */
function musicTake(res: { acc: number; timingOk: boolean; errorBar?: number; barErrors?: Record<number, number> }) {
  let plan = initPlan(marked, { target: 112 }, 'd1');
  let flow = initFlow(marked, plan);
  for (let i = 0; i < 1500; i++) {
    const ft = flowTask(plan, flow, marked);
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
    if (ft.task.tempo >= MUSIC_FROM * plan.target) {
      const r = recordFlowRep(plan, flow, ft.task, res as never, now, { ok: false }, 5);
      const events = withNextUp(r.plan, r.flow, marked, r.events, ft.task);
      return { events, next: flowTask(r.plan, r.flow, marked), raw: r.events };
    }
    const r = recordFlowRep(plan, flow, ft.task, { acc: 1, timingOk: true }, now, { ok: false }, 5);
    plan = r.plan;
    flow = r.flow;
  }
  throw new Error('never reached the music tempo');
}

describe('the "music counts too" line', () => {
  it('a heavy miss at the music tempo sends the learner to an untimed pass: no music line over it', () => {
    const t = musicTake({ acc: 0.4, timingOk: false, errorBar: 1, barErrors: { 1: 10 } });
    expect(t.raw.some((e) => e.k === 'musicOn')).toBe(true); // the engine did see a take at the music tempo...
    expect(t.next.stage).not.toBe('music'); // ...but the next step is not the music stage (here an untimed pass)
    expect(t.events.some((e) => e.k === 'musicOn')).toBe(false);
    expect(flowLine(t.events as FlowEvent[], 'en') ?? '').not.toMatch(/music counts/);
    expect(flowLine(t.events as FlowEvent[], 'he') ?? '').not.toMatch(/המוזיקה נמדדת/);
  });
  it('the first take of the music stage still says it when the music stage is what comes next', () => {
    const t = musicTake({ acc: 1, timingOk: true });
    expect(t.next.stage).toBe('music');
    expect(t.events.some((e) => e.k === 'musicOn')).toBe(true);
    expect(flowLine(t.events as FlowEvent[], 'en')).toMatch(/music counts/);
  });
});
