// Owner 2026-12-13: on-demand Listen in the piece coach (engine/piece/listen.ts). Listening to bars makes their next
// take practice, not a reading attempt, and never by ear (the score is shown); other bars keep their reading credit;
// piece progress never moves; the hand / slow / loop options play the right notes at the right tempo; the one-time line.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { initPlan } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet, recordPre, stageOf } from '../src/engine/piece/stages';
import { heardBar, LISTEN_MIN_BPM, listenBpm, listenDrill, listenNoteDue, listenNoteLine, listenNoteShown, recordListen } from '../src/engine/piece/listen';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { defaultChannel } from '../src/engine/drills/channel';
import { creditOf } from '../src/engine/credit';
import { takeRole } from '../src/engine/piece/repState';
import { parseMusicXml } from '../src/engine/piece/score';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';
import { demoTimeline } from '../src/engine/demoTimeline';

const piece = () => pdToPiece(pdPiece('minuet-g')!, 'en');
const iso = (h: number) => new Date(Date.UTC(2026, 11, 13, h, 0, 0)).toISOString();

describe('listening and reading credit', () => {
  it('bars listened to add no reading attempt on their next take; the other passages do', () => {
    const p = piece();
    const plan0 = initPlan(p, { target: 112 }, 'd1');
    let plan = plan0;
    let flow = meet(initFlow(p, plan), true);
    const [c1, c2] = plan.order.slice(0, 2).map((id) => plan.chunks.find((c) => c.id === id)!);
    // listen to bars inside the first passage only (e.g. bars 3–4 of 1–4)
    const a = Math.min(c1.to, c1.from + 2);
    flow = recordListen(plan, flow, a, c1.to);
    expect(heardBar(flow, a)).toBe(true);
    expect(heardBar(flow, c2.from)).toBe(false);
    for (const c of [c1, c2]) {
      const r = recordPre(plan, flow, c.id, 'probe', { acc: 0.95, stopped: false, bpm: null }, { read: { tier: 4, at: iso(9) } });
      plan = r.plan;
      flow = r.flow;
    }
    expect((plan.reads ?? []).map((x) => x.from)).toEqual([c2.from]);
  });
  it('a listened take is never by ear: the piece drill is a page take, and a prepared one has no fresh credit', () => {
    const p = piece();
    const d = chunkDrill(p, 'p1', 0, 3, 100);
    expect(defaultChannel(d, undefined, true)).toBe('page-known');
    expect(defaultChannel(d, undefined, false)).toBe('page-known');
    // the take after a listen is prepared (not fresh): no first-contact credit of either kind
    expect(takeRole({ pre: 'probe', fresh: false })).toBe('prepared');
    const credits = creditOf({ role: 'prepared', course: 'keys', family: 'custom', levelId: 'x', timed: true, clean: true } as never);
    expect(credits.some((c) => c.kind === 'fresh-attempt')).toBe(false);
  });
  it('piece progress and the learned rule do not move: the plan is untouched, the stage and the task the same', () => {
    const p = piece();
    const plan = initPlan(p, { target: 112 }, 'd1');
    const f0 = meet(initFlow(p, plan), true);
    const before = JSON.stringify(plan);
    const f1 = recordListen(plan, f0, 0, p.bars.length - 1);
    expect(JSON.stringify(plan)).toBe(before);
    expect(stageOf(plan, f1)).toBe(stageOf(plan, f0));
    expect(flowTask(plan, f1, p)).toEqual(flowTask(plan, f0, p));
    // the flow's progress fields are the same: only the reading forfeit and the heard mark changed
    const { heardBars: _h, listened: _l, ...rest1 } = f1;
    const { heardBars: _h0, listened: _l0, ...rest0 } = f0;
    void _h, void _l, void _h0, void _l0;
    expect(rest1).toEqual(rest0);
  });
});

describe('what a listen plays', () => {
  const p = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));
  const bar4 = (hand?: 'R' | 'L') => p.notes.filter((n) => n.bar === 3 && (!hand || n.hand === hand)).map((n) => n.midi).sort((a, b) => a - b);
  it('both hands, the right hand, the left hand: exactly the score’s notes of that hand', () => {
    expect(listenDrill(p, 'x', 3, 3, 85, 'both').notes.map((n) => n.pitch).sort((a, b) => a - b)).toEqual(bar4());
    const r = listenDrill(p, 'x', 3, 3, 85, 'R');
    expect(r.notes.map((n) => n.pitch).sort((a, b) => a - b)).toEqual(bar4('R'));
    expect(r.along).toBeUndefined();
    expect(listenDrill(p, 'x', 3, 3, 85, 'L').notes.map((n) => n.pitch).sort((a, b) => a - b)).toEqual(bar4('L'));
    // the sound is exactly these notes (no other hand, no added music)
    expect(demoTimeline(r, 85).notes.length).toBe(bar4('R').length);
  });
  it('the slow option is 60 % of the task tempo, never under the floor; the task tempo otherwise', () => {
    expect(listenBpm(85, false)).toBe(85);
    expect(listenBpm(85, true)).toBe(51);
    expect(listenBpm(40, true)).toBe(LISTEN_MIN_BPM);
    // a slow listen really takes longer
    const d = listenDrill(p, 'x', 0, 3, 85);
    expect(demoTimeline(d, listenBpm(85, true)).length).toBeGreaterThan(demoTimeline(d, 85).length * 1.5);
  });
  it('bar ranges and the whole piece', () => {
    const d = listenDrill(p, 'x', 2, 4, 85);
    expect(d.notes.length).toBe(p.notes.filter((n) => n.bar >= 2 && n.bar <= 4).length);
    expect(listenDrill(p, 'x', 0, p.bars.length - 1, 85).notes.length).toBe(p.notes.length);
  });
});

describe('the one-time line', () => {
  it('shows once per piece, in both languages', () => {
    const p = piece();
    const plan = initPlan(p, { target: 112 }, 'd1');
    let f = recordListen(plan, meet(initFlow(p, plan), true), 2, 4);
    expect(listenNoteDue(f)).toBe(true);
    f = listenNoteShown(f);
    expect(listenNoteDue(recordListen(plan, f, 5, 6))).toBe(false);
    expect(listenNoteLine('bars 3–5', 'en')).toBe('You listened to bars 3–5, so playing them now counts as practice, not as reading.');
    expect(listenNoteLine('תיבות 3–5', 'he')).toBe('הקשבתם לתיבות 3–5, ולכן הנגינה שלהן עכשיו נספרת כתרגול ולא כקריאה.');
  });
});
