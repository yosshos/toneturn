// Both hands in the piece coach's hand-by-hand flow (owner 2026-12-18): a hand-separate wait pass played with both hands is
// graded on both by the SAME judge (WaitJudge replayed per hand, waitBoth) and folded through the shared result
// (drills/bothHandsCore.ts). Both clean: one take passes this hand, the other hand and the hands together, and the skipped
// steps STAY skipped in the flow; a miss in the other hand is named and the flow asks that hand next.
import { describe, expect, it } from 'vitest';
import { initPlan } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet, recordPre, recordPreBoth } from '../src/engine/piece/stages';
import { WaitJudge, waitBoth, type WaitKey } from '../src/ui/WaitMode';
import { bothHandsFeedback, bothHandsLine } from '../src/engine/drills/bothHandsCore';
import { notesIn } from '../src/engine/piece/score';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';

const p = pdToPiece(pdPiece('minuet-g')!, 'en');
const FROM = 0;
const TO = 3;

/** Every key of bars FROM..TO as a learner plays them with both hands: each written onset's notes down, then up. */
function keysFor(o: { wrongHand?: 'R' | 'L'; skipHand?: 'R' | 'L' } = {}): WaitKey[] {
  const ns = notesIn(p, FROM, TO);
  const onsets = [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b);
  const out: WaitKey[] = [];
  let now = 1000;
  onsets.forEach((s, i) => {
    const here = ns.filter((n) => n.start === s && n.hand !== o.skipHand);
    for (const n of here) out.push({ m: o.wrongHand && n.hand === o.wrongHand && i % 2 === 0 ? n.midi + 1 : n.midi, on: true, now });
    for (const n of here) out.push({ m: o.wrongHand && n.hand === o.wrongHand && i % 2 === 0 ? n.midi + 1 : n.midi, on: false, now: now + 50 });
    now += 600;
  });
  return out;
}
/** The pass's own judge (hand R), fed the keys until it is done. */
function askedJudge(hand: 'R' | 'L', keys: WaitKey[]): WaitJudge {
  const j = new WaitJudge(p, FROM, TO, hand, 50);
  for (const k of keys) j.note(k.m, k.on, k.now);
  return j;
}

describe('waitBoth: the one judge, replayed per hand', () => {
  it('a pass of one hand only is no both-hands take', () => {
    const j = askedJudge('R', keysFor({ skipHand: 'L' }));
    expect(j.i).toBe(j.groups.length);
    expect(waitBoth(p, FROM, TO, 'R', 50, keysFor({ skipHand: 'L' }), j)).toBeNull();
  });
  it('both hands clean: both clean and together', () => {
    const keys = keysFor();
    const j = askedJudge('R', keys);
    const b = waitBoth(p, FROM, TO, 'R', 50, keys, j)!;
    expect(b).not.toBeNull();
    expect(b.clean).toBe(true);
    expect(b.line.en).toBe('Both hands clean — moving on.');
    expect(b.togetherBpm).not.toBeNull();
  });
  it('the other hand missed: named, and the line sends back (asked R, left wrong)', () => {
    const keys = keysFor({ wrongHand: 'L' });
    const j = askedJudge('R', keys);
    const b = waitBoth(p, FROM, TO, 'R', 50, keys, j)!;
    expect(b.clean).toBe(false);
    expect(b.misses.L).toBeGreaterThan(0);
    expect(b.line.en).toMatch(/^Left hand had \d+ (miss|misses) — now right hand alone$/);
    expect(bothHandsFeedback(b, 'en')).toMatch(/^Left hand had \d+ (miss|misses)$/);
  });
  it('the line is Hebrew too, one wording with the drills', () => {
    expect(bothHandsLine({ asked: 'R', clean: true, misses: { R: 0, L: 0 } }, 'he')).toBe('שתי הידיים נקיות — ממשיכים.');
    expect(bothHandsFeedback({ asked: 'R', clean: false, misses: { R: 0, L: 2 } }, 'he')).toBe('ביד שמאל היו 2 פספוסים');
  });
});

describe('the skipped steps stay skipped', () => {
  const setup = () => {
    const plan = initPlan(p, { target: 112 }, 'd1');
    let flow = meet(initFlow(p, plan), true);
    const id = plan.order[0];
    // a rough read-through: the hands come first
    const r = recordPre(plan, flow, id, 'probe', { acc: 0.5, stopped: false, bpm: null });
    return { plan: r.plan, flow: r.flow, id };
  };
  it('both clean on the right hand: the left hand and hands-together passes count; the flow does not ask the left hand', () => {
    const { plan, flow, id } = setup();
    expect(flowTask(plan, flow, p).pre).toBe('hands-R');
    const r = recordPreBoth(plan, flow, id, 'hands-R', { acc: 1 }, { bpm: 60 });
    expect(r.flow.chunks[id].R).toBeGreaterThanOrEqual(1);
    expect(r.flow.chunks[id].L).toBeGreaterThanOrEqual(1);
    expect(flowTask(r.plan, r.flow, p).pre).not.toBe('hands-L');
    expect(flowTask(r.plan, r.flow, p).pre).not.toBe('hands-R');
    expect(r.events[0]).toMatchObject({ k: 'handsBoth', asked: 'R' });
    expect(r.events.some((e) => e.k === 'handDone')).toBe(false);
    // …and stays so after more passes of the later stage and a reload of the stored state
    const again = JSON.parse(JSON.stringify(r.flow));
    expect(flowTask(r.plan, again, p).pre).not.toBe('hands-L');
  });
  it('both clean on the LEFT hand skips the right hand the same way', () => {
    const { plan, flow, id } = setup();
    const a = recordPre(plan, flow, id, 'hands-R', { acc: 1 });
    expect(flowTask(a.plan, a.flow, p).pre).toBe('hands-L');
    const b = recordPreBoth(plan, flow, id, 'hands-L', { acc: 1 }, { bpm: null });
    expect(flowTask(b.plan, b.flow, p).pre).not.toBe('hands-R');
  });
  it('not both clean: the plain pass counts only the asked hand, the other hand stays next', () => {
    const { plan, flow, id } = setup();
    const r = recordPre(plan, flow, id, 'hands-R', { acc: 1 });
    expect(flowTask(r.plan, r.flow, p).pre).toBe('hands-L');
  });
  it('the hands-together pass is counted only when the hands are done (one pass of it, not a free skip of stage 3)', () => {
    const { plan, flow, id } = setup();
    const r = recordPreBoth(plan, flow, id, 'hands-R', { acc: 1 }, { bpm: 60 });
    const need = flowTask(r.plan, r.flow, p);
    expect((r.flow.chunks[id].rubato ?? 0)).toBe(1);
    // a rough read-through needs more than one hands-together pass: the stage is not skipped, only credited once
    expect(need.pre === 'rubato' || need.pre === null).toBe(true);
  });
});
