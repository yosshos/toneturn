// Coordinator 2026-12-13 (the owner's Applicatio takes after 10:05 never reached the server):
// A. a wait-mode read-through left before its last note was graded on screen (pink marks) and dropped — WaitMode
//    reported a pass only at its end. Now a pass begun and left is a take: the session's take (minutes, streak, the
//    activity record), a detail row, a save; the coach's stage is not moved.
// B. pieceMerge: with no take log on either copy (the untimed stages), the winner was the larger JSON text, so a
//    read-through's chunk progress could lose to the server's copy with empty chunks.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan } from '../src/engine/piece/coach';
import { initFlow, meet, recordPre } from '../src/engine/piece/stages';
import { flowProgress, mergeStoredPiece } from '../src/engine/piece/pieceMerge';
import { addTake, creditDay, preLeftTake, sessionStartOf, type SummaryTake } from '../src/engine/piece/summary';
import { waitDetailOf } from '../src/engine/takeDetail';
import { WaitJudge, waitPartial } from '../src/ui/WaitMode';
import type { StoredPiece } from '../src/storage/pieceStore';

const p = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));

describe('A. a read-through left before its end is still a recorded take', () => {
  // Applicatio-like state: met with "Read it first", no chunks yet; the read-through of bars 1–4 with wrong notes in bar 4
  const plan = initPlan(p, { target: 85 }, '2026-12-13');
  const flow = meet(initFlow(p, plan), true);
  const c0 = plan.chunks.find((x) => x.id === plan.order[0])!;
  const c = { ...c0, from: 0, to: 3 }; // bars 1–4
  const play = () => {
    const j = new WaitJudge(p, c.from, c.to, undefined, 40);
    let t = 1000;
    for (const g of j.groups.slice(0, Math.floor(j.groups.length * 0.8))) {
      if (p.bars[c.from].start + g.at >= p.bars[3].start) (j.note(g.midis[0] + 6, true, (t += 100)), j.note(g.midis[0] + 6, false, (t += 10))); // a wrong key in bar 4
      for (const m of g.midis) j.note(m, true, (t += 300));
      for (const m of g.midis) j.note(m, false, (t += 10));
    }
    return { j, t };
  };
  it('a pass never begun is no take; a pass begun and left is one (failed, over the whole passage)', () => {
    expect(waitPartial(new WaitJudge(p, c.from, c.to, undefined, 40), 0)).toBeNull();
    const { j, t } = play();
    expect(j.wrongs).toBeGreaterThan(0);
    const left = waitPartial(j, t + 500)!;
    expect(left).not.toBeNull();
    expect(left.acc).toBeLessThan(0.9);
    expect(left.log.left).toBe(j.i);
    expect(left.log.wrongs.length).toBeGreaterThan(0);
    expect(left.log.durMs).toBeGreaterThan(0);
  });
  it('it makes a session take (active time for minutes and the streak), a detail row, and moves no stage', () => {
    const { j, t } = play();
    const left = waitPartial(j, t + 500)!;
    const take: SummaryTake = { ...preLeftTake(p, { chunk: c.id, from: c.from, to: c.to }, left.log, j.marks), at: '2026-12-13T10:30:00.000Z', src: 'midi' };
    expect(take.clean).toBe(false);
    expect(take.kind).toBe('pre');
    expect(Object.keys(take.wrongBars ?? {}).map(Number)).toContain(3);
    const { session, inc } = addTake(null, take, () => sessionStartOf(plan, p.bars.length));
    expect(session.takes).toHaveLength(1);
    expect(inc).toBeGreaterThan(0);
    expect(session.activeMs).toBeGreaterThan(0);
    const days = creditDay(undefined, '2026-12-13', inc, false);
    expect(days['2026-12-13'].ms).toBeGreaterThan(0);
    const d = waitDetailOf({ pieceId: 'lib-bach-applicatio-994', libId: 'bach-applicatio-994', chunk: c.id, from: c.from, to: c.to, stage: 'probe', task: 'chunk', pre: 'probe', tempo: 40, target: 85, flexible: false, res: { acc: left.acc, timingOk: true, stopped: true }, clean: false, why: 'left before the end' } as never, left.log);
    expect(d.verdict).toBe('not');
    expect((d.d as Record<string, unknown>).left).toBe(j.i);
    // the coach's state is the caller's to keep: nothing here calls recordPre
    expect(flow.chunks[c0.id]?.probe).toBeUndefined();
  });
  it('the wiring: Pieces.tsx records, details and saves a left pass; WaitMode reports it on unmount', () => {
    const src = readFileSync('src/ui/Pieces.tsx', 'utf-8');
    expect(src).toMatch(/onLeft=\{\(acc, _stops, _miss, log\) => onPreLeft\(acc, log\)\}/);
    const body = src.slice(src.indexOf('const onPreLeft'), src.indexOf('const onPreLeft') + 1400);
    expect(body).toMatch(/emitDetail\(waitDetailOf\(/);
    expect(body).toMatch(/record\(preLeftTake\(/);
    expect(body).toMatch(/save\(plan, flow\)/);
    // record() feeds the activity record with every take
    expect(src).toMatch(/activityStore\.noteSession\(\{ id: pieceSessionId/);
    const wm = readFileSync('src/ui/WaitMode.tsx', 'utf-8');
    expect(wm).toMatch(/const left = waitPartial\(judge, performance\.now\(\)\);\s*if \(left\) leftRef\.current\?\.\(/);
  });
});

describe('B. pieceMerge: no take log on either copy — stage progress wins, not the text order', () => {
  const plan = initPlan(p, { target: 85 }, '2026-12-13');
  const flow0 = meet(initFlow(p, plan), true);
  const c = plan.chunks.find((x) => x.id === plan.order[0])!;
  const r = recordPre(plan, flow0, c.id, 'probe', { acc: 0.95, stopped: false });
  const base = { id: 'lib-x', addedAt: '2026-12-13T10:03:00.000Z', minutes: {}, libId: 'bach-applicatio-994' };
  const local = { ...base, plan: r.plan, flow: r.flow } as unknown as StoredPiece;
  const server = { ...base, plan, flow: flow0 } as unknown as StoredPiece;
  it('the read-through copy has more progress', () => {
    expect(r.plan.log?.length ?? 0).toBe(plan.log?.length ?? 0);
    expect(flowProgress(r.flow)).toBeGreaterThan(flowProgress(flow0));
  });
  it('either order keeps the read-through (commutative)', () => {
    for (const m of [mergeStoredPiece(local, server), mergeStoredPiece(server, local)]) expect(m.flow?.chunks[c.id]?.probe).toBe(0.95);
  });
  it('equal progress: the copy practised later wins', () => {
    const a = { ...local, session: { takes: [{ at: '2026-12-13T11:00:00.000Z' }] } } as unknown as StoredPiece;
    const b = { ...local, flow: { ...r.flow, chunks: { ...r.flow.chunks, [c.id]: { ...r.flow.chunks[c.id], probe: 0.9 } } }, session: { takes: [{ at: '2026-12-13T10:40:00.000Z' }] } } as unknown as StoredPiece;
    for (const m of [mergeStoredPiece(a, b), mergeStoredPiece(b, a)]) expect(m.flow?.chunks[c.id]?.probe).toBe(0.95);
  });
});
