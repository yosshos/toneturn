// The owner's first session of Melody in F (Köhler Op. 190 No. 27, target ♩120) on 2026-12-13
// (docs/OWNER-SESSION-2026-12-13-MELODY.md). Owner:
//   6. he read bars 1–4 untimed; the coach said "now with tempo" and gave bars 5–8, never read; then "from the start" over
//      bars 1–16, half of them never played.
//   7. "now I'll add the next part, measures 17 to 20" — while the bars marked and graded were others.
//   + (coordinator) the coach asked ♩110, he raised it by hand to ♩120 (the target) clean; the next ask was ♩138, above
//      the target (the carried-marks bug, fixed in ownAnchor/anchoredSteps), and his tempo was never acknowledged.
// Causes: (6) stages.preStageOf skipped a chunk still "locked" on the plan (the plan's statuses follow the scheduler only
// after a timed take), and nothing kept a join or a run off bars whose untimed stages were owed — a clean join then set
// their best and the untimed stages were skipped for good. (7) the scheduler's newChunk was said whenever a unit opened,
// whatever the next take was. Fixes: stages.unmetFirst (untimed stages first, in a row), withNextUp (the line names the
// bars the screen marks), balancedRep says newChunk only when the next take is that part; bps ownAt / ownStep and
// ownReachedLine for the hand-set tempo.
// The fixture is the session's takes as stored (tests/fixtures/kohlerSession-2026-12-13.json, no personal ids).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, nextTask, promoteLearned, startDay, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { pieceOwnTask } from '../src/engine/piece/balanced';
import { cloneBps } from '../src/engine/piece/bps';
import { flowTask, initFlow, meet, preStageOf, recordFlowRep, recordPre, withNextUp, type FlowEvent, type FlowState } from '../src/engine/piece/stages';
import { coachBars, coachLine, flowLine } from '../src/ui/Pieces';
import { anchoredSteps, ownAnchor } from '../src/ui/OwnTempo';
import { ownReachedLine } from '../src/engine/challenge';

const piece = parseMusicXml(readFileSync('src/content/library/kohler-190-27.musicxml', 'utf8'));
type Take = { at: string; kind: 'pre' | 'rep'; chunk: string; from: number; to: number; tempo: number; clean: boolean; acc: number };
const FIX = JSON.parse(readFileSync('tests/fixtures/kohlerSession-2026-12-13.json', 'utf8')) as { target: number; prior: { bpm: number; basis: 'both'; share: number }; takes: Take[] };

function fresh(): { plan: PlanState; flow: FlowState } {
  let plan: PlanState = { ...initPlan(piece, { target: FIX.target, startPct: FIX.prior.share }, '2026-12-13'), prior: FIX.prior };
  plan = startDay(plan, '2026-12-13', { now: new Date(FIX.takes[0].at) });
  return { plan, flow: meet(initFlow(piece, plan, 'strict'), true) };
}
const FLOWK = new Set(['newFirst', 'probe', 'handDone', 'rubatoDone', 'prePass', 'preMiss', 'freeStart', 'musicOn', 'musicDone', 'musicFirst']);
const PRINT = !!process.env.REPLAY_PRINT;
const bases = (plan: PlanState) => plan.order.map((id) => plan.chunks.find((c) => c.id === id)!);
/** Bars whose untimed stages are owed (never read, or read but not yet clean untimed). */
const owedBars = (plan: PlanState, flow: FlowState): Set<number> => {
  const out = new Set<number>();
  for (const c of bases(plan)) if (preStageOf(plan, flow, piece, c.id) !== null) for (let b = c.from; b <= c.to; b++) out.add(b);
  return out;
};

describe('Melody in F 12-13: new material untimed first (owner #6)', () => {
  it('his real first take (bars 1–4 read, 100 %, ♩93 free): next is bars 1–4 slowly untimed, never bars 5–8 with the click', () => {
    let { plan, flow } = fresh();
    const ft0 = flowTask(plan, flow, piece);
    expect([ft0.pre, ft0.task!.from, ft0.task!.to]).toEqual(['probe', 0, 3]);
    const r = recordPre(plan, flow, 'c0', 'probe', { acc: 1, stopped: false, bpm: 93 });
    plan = r.plan;
    flow = r.flow;
    // HEAD before the fix: { stage: 'ladder', task: bars 5–8 at ♩96 } — the scheduler had opened unit 2 (still "locked" on the plan)
    const ft = flowTask(plan, flow, piece);
    expect(ft.pre).toBe('rubato');
    expect([ft.task!.from, ft.task!.to]).toEqual([0, 3]);
  });

  it('a learner who plays every ask clean: no timed take, join or run ever covers a bar not yet met untimed; every announced range is the range played next', () => {
    let { plan, flow } = fresh();
    const met = new Set<number>();
    let said: { from: number; to: number } | null = null;
    let joins = 0;
    for (let i = 0; i < 120 && !plan.done; i++) {
      const ft = flowTask(plan, flow, piece);
      const t = ft.task!;
      expect(t).toBeTruthy();
      // announced == marked: the last line's bars (a coach move or a newFirst) are the bars of this take
      if (said) expect([t.from, t.to]).toEqual([said.from, said.to]);
      const at = new Date(Date.parse(FIX.takes[0].at) + i * 30_000);
      let evs: (CoachEvent | FlowEvent)[];
      if (ft.pre) {
        const r = recordPre(plan, flow, t.chunk, ft.pre, { acc: 1, stopped: false, bpm: 96 });
        evs = withNextUp(r.plan, r.flow, piece, r.events, t);
        plan = r.plan;
        flow = r.flow;
        if (ft.pre === 'rubato' && !preStageOf(plan, flow, piece, t.chunk)) for (let b = t.from; b <= t.to; b++) met.add(b);
      } else {
        // never with the click over bars not yet met untimed (the stage before, in this very session)
        const owed = owedBars(plan, flow);
        for (let b = t.from; b <= t.to; b++) expect(owed.has(b)).toBe(false);
        if (t.kind === 'join' || t.bps?.zoom) joins++;
        const res: RepResult = { acc: 1, timingOk: true };
        const r = recordFlowRep(plan, flow, t, res, at);
        evs = withNextUp(r.plan, r.flow, piece, r.events, t);
        plan = r.plan;
        flow = r.flow;
      }
      // what the screen says next: a flow line first (newFirst names its bars), else the coach's move
      const nf = evs.find((e): e is Extract<FlowEvent, { k: 'newFirst' }> => e.k === 'newFirst');
      const coachEvs = evs.filter((e): e is CoachEvent => !FLOWK.has(e.k));
      const cb = coachEvs.some((e) => e.k === 'park' || e.k === 'own' || e.k === 'challenge' || e.k === 'chalDone') ? null : coachBars(coachEvs, plan);
      said = nf ? { from: nf.from, to: nf.to } : cb;
    }
    expect(met.size).toBeGreaterThan(4);
    expect(joins).toBeGreaterThan(0);
  });

  it('the newFirst line names the bars and the untimed stage, he + en', () => {
    const en = flowLine([{ k: 'newFirst', chunk: 'c1', from: 4, to: 7, pre: 'probe' }], 'en', undefined, 0, piece);
    const he = flowLine([{ k: 'newFirst', chunk: 'c1', from: 4, to: 7, pre: 'probe' }], 'he', undefined, 0, piece);
    expect(en).toMatch(/5–8 are new: first a read-through, no tempo/);
    expect(he).toMatch(/חדשות: קודם קריאה ראשונה, בלי טמפו/);
  });
});

describe('Melody in F 12-13: a hand-set clean tempo above the ask is his level there (coordinator case)', () => {
  /** The plan at the take where the coach's ask on a passage is under the target: bars 1–4 opened and climbing. */
  function atAsk(): { plan: PlanState; flow: FlowState; ask: Task } {
    let { plan, flow } = fresh();
    for (let i = 0; i < 60; i++) {
      const ft = flowTask(plan, flow, piece);
      const t = ft.task!;
      if (!ft.pre && t.tempo < FIX.target && !t.bps?.chal && t.bps?.why !== 'cold') return { plan, flow, ask: t };
      if (ft.pre) {
        const r = recordPre(plan, flow, t.chunk, ft.pre, { acc: 1, stopped: false, bpm: 96 });
        plan = r.plan;
        flow = r.flow;
      } else {
        const r = recordFlowRep(plan, flow, t, { acc: 1, timingOk: true }, new Date(Date.parse(FIX.takes[0].at) + i * 30_000));
        plan = r.plan;
        flow = r.flow;
      }
    }
    throw new Error('no ask under the target');
  }

  it('his own ♩120 (target) over the coach’s ask, clean: said in one line, and the next ask on those bars is ♩120 — never ♩138', () => {
    const { plan, flow, ask } = atAsk();
    const marks = Array.from({ length: 30 }, (_, k) => k + 1).find((k) => pieceOwnTask(plan, ask, k).task.tempo >= FIX.target)!;
    const own = pieceOwnTask(plan, ask, marks).task;
    expect(own.tempo).toBe(FIX.target);
    const r = recordFlowRep(plan, flow, own, { acc: 1, timingOk: true }, new Date(Date.parse(FIX.takes[0].at) + 3_600_000));
    const e = r.events.find((x): x is Extract<CoachEvent, { k: 'own' }> => x.k === 'own')!;
    expect(e).toMatchObject({ kind: 'fast', clean: true, tempo: 120, ask: ask.tempo, reached: true });
    expect(e.back).toBeLessThanOrEqual(FIX.target);
    const ln = coachLine(r.events as CoachEvent[], 'en', piece, r.plan)!;
    expect(ln.startsWith(`Clean at ♩120, your own tempo, above the ♩${ask.tempo} asked. That's your level here now.`)).toBe(true);
    if (PRINT) console.log(ln);
    expect(coachLine(r.events as CoachEvent[], 'he', piece, r.plan)).toContain('זו הרמה שלכם כאן עכשיו');
    // the next ask on the same bars starts from his tempo, capped at the target (never above it)
    const n = nextTask(r.plan)!;
    if (n.from === ask.from && n.to === ask.to && !n.bps?.chal) expect(n.tempo).toBe(FIX.target);
    // the carried-marks bug (live 0.203.0: the coach's next ask + his marks = ♩138 / ♩144): the marks were set on the old
    // ask and drop on the next one (ownAnchor / anchoredSteps, HEAD)
    expect(anchoredSteps(marks, ownAnchor(ask)!, ownAnchor(n))).toBe(ownAnchor(n) === ownAnchor(ask) ? marks : 0);
  });

  it('his real sequence (16:03 own ♩120 run, then bars 21–24 at ♩144 = his marks carried, 120 % of the target): the marks never ride onto a new ask', () => {
    const run = FIX.takes.find((t) => t.at.startsWith('2026-12-13T16:03:00'))!;
    const next = FIX.takes.find((t) => t.at.startsWith('2026-12-13T16:04:34'))!;
    expect([run.tempo, next.tempo]).toEqual([120, 144]);
    const a = ownAnchor({ from: run.from, to: run.to, tempo: 110 })!;
    const b = ownAnchor({ from: next.from, to: next.to, tempo: 120 })!;
    expect(anchoredSteps(4, a, b)).toBe(0);
  });

  it('the acknowledgement line: he + en, with the next ask when it is higher', () => {
    expect(ownReachedLine(138, 110, 140, 'en')).toBe("Clean at ♩138, your own tempo, above the ♩110 asked. That's your level here now. Next: ♩140.");
    expect(ownReachedLine(138, 110, 140, 'he')).toContain('הבא:');
  });

  it('a challenge above the target (♩144 on a ♩120 piece), passed: a bonus, never "your level"; the next ask on those bars is the target, and the line says so', () => {
    const { plan, flow, ask } = atAsk();
    // the challenge the scheduler queued on the passage (the live sequence: clean at ♩120, then a challenge at ♩144)
    const st = cloneBps(plan.bps!);
    st.sess = { ...st.sess, queue: [{ from: ask.from, to: ask.to, bpm: 144, ctx: false, zoom: false, seg: ask.bps!.seg, why: 'challenge', chal: { base: 120 } }, ...st.sess.queue] };
    const p1 = { ...plan, bps: st };
    const t = nextTask(p1)!;
    expect([t.tempo, !!t.bps?.chal]).toEqual([144, true]);
    const r = recordFlowRep(p1, flow, t, { acc: 1, timingOk: true }, new Date(Date.parse(FIX.takes[0].at) + 3_600_000));
    const e = r.events.find((x): x is Extract<CoachEvent, { k: 'chalDone' }> => x.k === 'chalDone')!;
    expect([e.clean, e.tempo]).toEqual([true, 144]);
    const en = coachLine(r.events as CoachEvent[], 'en', piece, r.plan)!;
    expect(en).toBe('Challenge passed. Clean at ♩144, above the ♩120 target — a bonus. Your level here is the target: on at ♩120.');
    expect(en).not.toMatch(/That's your level now/);
    expect(coachLine(r.events as CoachEvent[], 'he', piece, r.plan)).toContain('בונוס');
    // the reached tempo is capped at the target: the next ask on the passage is ♩120 (never above, and the line said why)
    expect(r.plan.bps!.sess.ownAt?.[`${ask.from}-${ask.to}`]).toBe(FIX.target);
    const n = nextTask(r.plan)!;
    if (n.from === ask.from && n.to === ask.to && !n.bps?.chal) expect(n.tempo).toBe(FIX.target);
    expect(n.tempo).toBeLessThanOrEqual(FIX.target);
  });

  it('his own ♩144 clean on bars 21–24 (16:04:34, 120 % of the ♩120 target): a bonus, the level stays ♩120', () => {
    const { plan, flow, ask } = atAsk();
    const marks = Array.from({ length: 40 }, (_, k) => k + 1).find((k) => pieceOwnTask(plan, ask, k).task.tempo >= 144)!;
    const own = pieceOwnTask(plan, ask, marks).task;
    expect(own.tempo).toBe(144);
    const r = recordFlowRep(plan, flow, own, { acc: 1, timingOk: true }, new Date(Date.parse(FIX.takes[0].at) + 3_600_000));
    const ln = coachLine(r.events as CoachEvent[], 'en', piece, r.plan)!;
    expect(ln.startsWith('Clean at ♩144, above the ♩120 target — a bonus. Your level here is the target: on at ♩120.')).toBe(true);
    expect(r.plan.bps!.sess.ownAt?.[`${ask.from}-${ask.to}`]).toBe(FIX.target);
    expect(nextTask(r.plan)!.tempo).toBeLessThanOrEqual(FIX.target);
  });
});

describe('Melody in F 12-13: the whole run at the target with a slip in bar 29 (owner 2026-12-14: learned, credited on open)', () => {
  it('the stored plan with that take (♩120 against 120, clean by the share, bar 29 slips) is learned on the next load, once', () => {
    const { plan } = fresh();
    const end = Math.max(...plan.chunks.map((c) => c.to));
    // the take as stored under the old no-wrong-bar guard: whole, clean, no stop, a slip in bar 29 (index 28), no `full` mark
    const run = { at: '2026-12-13T16:30:00.000Z', chunk: `j0-${end}`, tempo: 120, acc: 0.975, clean: true, from: 0, to: end, be: { 28: 1 }, cold: true, stops: 0, u: 1 };
    const stored: PlanState = { ...plan, log: [...plan.log, run] };
    expect(stored.done).toBe(false);
    const pr = promoteLearned(stored);
    expect(pr.state.done).toBe(true);
    expect(pr.events).toEqual([{ k: 'pieceDone', tempo: 120, target: 120 }]);
    expect(promoteLearned(pr.state).events).toEqual([]);
  });
});
