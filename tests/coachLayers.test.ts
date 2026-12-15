// SPEC-PIECE-TOUCH v0.2 §9 T6: one add-a-layer step for the ornaments and the touch (coach.ts addLayer, the one function —
// no second step); a piece with both layers open needs one whole run with both clean for "Fully learned"; the step visits
// the bars whose touch failed in the last whole run at the target (timed, from ~90 % of their steady tempo).
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { addLayer, initPlan, layersOf, layersOpen, nextTask, recordRep, recordSpotFree, startDay, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { signsOf, type OrnGrade } from '../src/engine/piece/ornTake';

const p = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));
const LAST = p.bars.length - 1;
const target = 72;
const day = (i: number) => `2026-12-${String(10 + i).padStart(2, '0')}`;
const withTouch = (s: PlanState): PlanState => ({ ...s, touch: { lv: 4, ids: ['slur'], bars: [5, 6] } });

/** Every take clean on its notes; the ornaments and the touch as `how` says for the task. */
function run(plan0: PlanState, how: (t: Task, i: number) => { orn: boolean; tOk?: boolean; tf?: RepResult['tf'] }, sessions: number, stop: (s: PlanState) => boolean) {
  let plan = plan0;
  let clock = Date.parse('2026-12-10T08:00:00Z');
  const seen: { t: Task; ev: string[] }[] = [];
  for (let si = 0; si < sessions && !stop(plan); si++) {
    clock += 26 * 3600_000;
    plan = startDay(plan, day(si), { now: new Date(clock) });
    for (let k = 0; k < 160 && !stop(plan); k++) {
      const t = nextTask(plan);
      if (!t) break;
      clock += 30_000;
      const h = how(t, seen.length);
      const gs: OrnGrade[] = signsOf(p).filter((o) => o.bar >= t.from && o.bar <= t.to).map((o) => ({ key: o.key, bar: o.bar, kind: o.kind, mark: h.orn ? 'clean' : 'skip' }));
      const barNotes: Record<number, number> = {};
      for (let b = t.from; b <= t.to; b++) barNotes[b] = 8;
      if (t.spot === 'free') {
        const out = recordSpotFree(plan, { acc: 1, ...(gs.length ? { orn: gs } : {}) });
        plan = out.state;
        seen.push({ t, ev: out.events.map((e) => e.k) });
        continue;
      }
      const out = recordRep(plan, t, { acc: 1, timingOk: true, barErrors: {}, barNotes, ...(gs.length ? { orn: gs } : {}), ...(h.tOk !== undefined ? { tOk: h.tOk } : {}), ...(h.tf ? { tf: h.tf } : {}) }, new Date(clock));
      plan = out.state;
      seen.push({ t, ev: out.events.map((e) => e.k) });
    }
  }
  return { plan, seen };
}
const whole = (t: Task) => t.from === 0 && t.to === LAST;

describe('T6 one add-a-layer step for both layers', () => {
  // learned with neither layer (no ornaments played, the touch failing in bars 6–7)
  const learned = run(withTouch(adoptBalanced(initPlan(p, { target }, day(0)), p, 'piece:t')), (t) => ({ orn: false, tOk: false, ...(whole(t) ? { tf: [{ id: 'slur', from: 5, to: 6 }] } : {}) }), 12, (s) => s.done).plan;
  it('learned, both layers open', () => {
    expect(learned.done).toBe(true);
    expect(learned.full).toBeUndefined();
    expect(layersOf(learned)).toEqual(['orn', 'touch']);
    expect(layersOpen(learned)).toBe(true);
  });
  it("addLayer('orn') and addLayer('touch') are the one step", () => {
    const a = addLayer(learned, 'orn');
    const b = addLayer(learned, 'touch');
    expect(a).not.toBe(learned);
    expect(b).toEqual(a);
    expect(a.bps?.orn?.only).toBe(true);
    // a layer the piece does not have opens nothing
    const noTouch = { ...learned, touch: undefined };
    expect(addLayer(noTouch, 'touch')).toBe(noTouch);
  });
  it('a piece with both layers: the step, then one whole run with both clean earns the mark', () => {
    const { plan, seen } = run(addLayer(learned, 'touch'), (t) => ({ orn: !!t.bps?.orn || whole(t), tOk: true }), 12, (s) => !!s.full);
    expect(plan.full?.v).toBe(2);
    const at = seen.findIndex((x) => x.ev.includes('pieceFull'));
    expect(whole(seen[at].t)).toBe(true);
  });
  it('a whole run with the ornaments clean but the touch failing is not fully learned; with both, it is', () => {
    const s = addLayer(learned, 'orn');
    const t: Task = { chunk: 'w', kind: 'join', from: 0, to: LAST, tempo: target, bps: { seg: 'x', why: 'orn', zoom: true, ctx: true, orn: true } };
    const orn: OrnGrade[] = signsOf(p).map((o) => ({ key: o.key, bar: o.bar, kind: o.kind, mark: 'clean' }));
    const barNotes = Object.fromEntries(Array.from({ length: LAST + 1 }, (_, b) => [b, 8]));
    const now = new Date('2026-12-30T10:00:00Z');
    expect(recordRep(s, t, { acc: 1, timingOk: true, barErrors: {}, barNotes, orn, tOk: false, tf: [{ id: 'slur', from: 5, to: 6 }] }, now).state.full).toBeUndefined();
    expect(recordRep(s, t, { acc: 1, timingOk: true, barErrors: {}, barNotes, orn, tOk: true }, now).state.full).toBeDefined();
    // the touch alone without the ornaments: not yet either
    expect(recordRep(s, t, { acc: 1, timingOk: true, barErrors: {}, barNotes, tOk: true }, now).state.full).toBeUndefined();
  });
});

describe('T6 the touch layer alone: the step visits the bars that failed in the last whole run, timed from ~90 %', () => {
  const cz = parseMusicXml(readFileSync('src/content/library/czerny-599-21.musicxml', 'utf-8'));
  const CL = cz.bars.length - 1;
  const czWhole = (t: Task) => t.from === 0 && t.to === CL;
  const T = 96;
  const czRun = (plan0: PlanState, how: (t: Task) => Pick<RepResult, 'tOk' | 'tf'>, stop: (s: PlanState) => boolean) => {
    let plan = plan0;
    let clock = Date.parse('2026-12-10T08:00:00Z');
    const seen: { t: Task; ev: string[] }[] = [];
    for (let si = 0; si < 12 && !stop(plan); si++) {
      clock += 26 * 3600_000;
      plan = startDay(plan, day(si), { now: new Date(clock) });
      for (let k = 0; k < 160 && !stop(plan); k++) {
        const t = nextTask(plan);
        if (!t) break;
        clock += 30_000;
        const barNotes: Record<number, number> = {};
        for (let b = t.from; b <= t.to; b++) barNotes[b] = 8;
        if (t.spot === 'free') {
          plan = recordSpotFree(plan, { acc: 1 }).state;
          seen.push({ t, ev: [] });
          continue;
        }
        const out = recordRep(plan, t, { acc: 1, timingOk: true, barErrors: {}, barNotes, ...how(t) }, new Date(clock));
        plan = out.state;
        seen.push({ t, ev: out.events.map((e) => e.k) });
      }
    }
    return { plan, seen };
  };
  const fail = { tOk: false, tf: [{ id: 'stac', h: 'L' as const, from: 5, to: 6 }] };
  const learned = czRun({ ...adoptBalanced(initPlan(cz, { target: T }, day(0)), cz, 'piece:cz'), touch: { lv: 1, ids: ['stac'], bars: [0, 1, 2, 3, 4, 5, 6, 7] } }, (t) => (czWhole(t) ? fail : { tOk: false }), (s) => s.done).plan;
  it("addLayer('orn') opens nothing on a piece without ornaments; addLayer('touch') opens the step", () => {
    expect(learned.done).toBe(true);
    expect(layersOf(learned)).toEqual(['touch']);
    expect(addLayer(learned, 'orn')).toBe(learned);
    expect(addLayer(learned, 'touch').bps?.orn?.only).toBe(true);
  });
  it('the step: bars 6–7 timed (no untimed pass), then the whole run; the touch clean there earns the mark', () => {
    const { plan, seen } = czRun(addLayer(learned, 'touch'), (t) => (czWhole(t) ? { tOk: true } : { tOk: true }), (s) => !!s.full);
    const first = seen[0].t;
    expect([first.from, first.to]).toEqual([5, 6]);
    expect(first.spot).not.toBe('free');
    expect(first.bps?.orn).toBe(true);
    expect(first.tempo).toBeGreaterThanOrEqual(Math.round(0.85 * T));
    expect(seen.some((x) => czWhole(x.t) && x.ev.includes('pieceFull'))).toBe(true);
    expect(plan.full?.v).toBe(2);
  });
});
