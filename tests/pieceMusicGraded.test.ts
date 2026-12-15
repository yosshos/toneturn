// Owner 2026-12-15: the music stage showed lines it does not grade (melody: the hands' balance, finger, roll, lengths) and said
// "now the music too" on every take. The screen shows the graded lines only (take.ts gradedTouch = the ids pieceTake grades;
// melody only on a voicing piece), and the hint once per chunk (stages.ts FlowTask.musicNew).
import { describe, expect, it } from 'vitest';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { Drill, ExpNote, PlayedNote } from '../src/engine/drills/types';
import { initPlan } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet, recordFlowRep, recordPre } from '../src/engine/piece/stages';
import { briefOf } from '../src/ui/Pieces';
import { gradedTouch, MUSIC_LINES } from '../src/engine/piece/take';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };
const notes: ExpNote[] = [];
for (let b = 0; b < 8; b++) {
  for (let q = 0; q < 4; q++) notes.push({ pitch: 72 + ((b + q) % 5), beat: b * 4 + q, dur: 1, hand: 'R' });
  for (let e = 0; e < 8; e++) notes.push({ pitch: [48, 55, 52, 55][e % 4], beat: b * 4 + e / 2, dur: 0.5, hand: 'L' });
}
const d = {
  spec: { family: 'custom', kind: 'piece:test:0-3', key: 0, hands: 'RL' },
  itemId: 'piece:test:0-3',
  title: { en: 'Test', he: 'Test' },
  notes: notes.sort((a, b) => a.beat - b.beat || a.pitch - b.pitch),
  beats: 32,
  meter: 4,
  keySig: 'C',
  goal: { evenness: false, hands: true, marks: true },
  startBpm: 80,
} as unknown as Drill;
const played = (): PlayedNote[] =>
  d.notes.map((n) => {
    const on = expTimeMs(d, n.beat, 80);
    // the right hand far too soft under the left: the hands' balance fails
    return { pitch: n.pitch, on, off: on + n.dur * 750 + 15, vel: n.hand === 'R' ? 62 : 80 };
  });

describe('the music stage shows the graded lines only', () => {
  const m = analyzeTake(d, 80, played(), CAL);
  it('the analyzer does report a failed melody line (so the filter has work to do)', () => {
    expect(m.touch!.lines.some((l) => l.id === 'melody' && !l.ok)).toBe(true);
  });
  it('a non-voicing piece: a hand-velocity gap produces no melody line, and nothing outside the written marks', () => {
    const g = gradedTouch(m.touch, false)!;
    expect(g.lines.some((l) => l.id === 'melody')).toBe(false);
    expect(g.lines.every((l) => MUSIC_LINES.includes(l.id))).toBe(true);
  });
  it('a voicing piece keeps the melody line', () => {
    expect(gradedTouch(m.touch, true)!.lines.some((l) => l.id === 'melody')).toBe(true);
  });
});

describe('"now the music too" once per chunk', () => {
  const p = pdToPiece(pdPiece('minuet-g')!);
  const marked = { ...p, notes: p.notes.map((n) => ({ ...n, dyn: 'mf' as const })) };
  it('on the first music take of a chunk, not on the next', () => {
    let plan = initPlan(marked, { target: 112 }, 'd1');
    let flow = initFlow(marked, plan);
    const now = new Date('2026-12-01T10:00:00Z');
    let first: ReturnType<typeof flowTask> | null = null;
    for (let i = 0; i < 1500 && !first; i++) {
      const ft = flowTask(plan, flow, marked);
      if (ft.stage === 'meet') { flow = meet(flow); continue; }
      if (!ft.task) break;
      if (ft.stage === 'music') { first = ft; break; }
      if (ft.pre) {
        
        const r = recordPre(plan, flow, ft.task.chunk, ft.pre, { acc: 1 });
        plan = r.plan; flow = r.flow; continue;
      }
      const r = recordFlowRep(plan, flow, ft.task, { acc: 1, timingOk: true }, now, { ok: false, worst: 'zones' }, 5);
      plan = r.plan; flow = r.flow;
    }
    expect(first?.musicNew).toBe(true);
    expect(briefOf(first!, marked, 'en')).toMatch(/Now the music too/);
    // the take that follows on the same chunk: no hint, no spoken line about it
    const r = recordFlowRep(plan, flow, first!.task!, { acc: 1, timingOk: true }, now, { ok: false, worst: 'zones' }, 5);
    const again = flowTask(r.plan, r.flow, marked);
    if (again.stage === 'music' && again.task?.chunk === first!.task!.chunk) {
      expect(again.musicNew).toBeUndefined();
      expect(briefOf(again, marked, 'en') ?? '').not.toMatch(/Now the music too/);
    }
  });
});
