// SPEC-SESSION-SUMMARY review fixes: "Practise these bars" runs the chosen bars rubato-then-tempo like a chunk (S3),
// comes first with no warm-up or memory session in between (N1); the stale summary books its minutes on the day they
// were played (S1); the P06 badge names the piece by its title, never its id (N5).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { initPlan, type PlanState } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet, practiseFirst, recordFlowRep, recordPre, recordSpotPre, type FlowState } from '../src/engine/piece/stages';
import { slowFirstBars, type SummaryTake, type WeakSpot } from '../src/engine/piece/summary';
import { factText, setPieceTitles } from '../src/engine/badgeText';
import { BADGE_DEFS } from '../src/engine/badgeCatalog';
import type { Piece } from '../src/engine/piece/score';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';

const piece = (): Piece => pdToPiece(pdPiece('minuet-g')!);
const now = new Date('2026-12-01T10:00:00Z');

/** The first chunk on its ladder (read-through and rubato done). (The classic coach's fixed warm-up queue is gone:
 *  SPEC-PRACTICE-LOOP P5 — the loop's day opens on the highest-need segment, its cold take.) */
function onLadder(p: Piece): { plan: PlanState; flow: FlowState } {
  let plan = initPlan(p, { target: 112 }, 'd1');
  let flow = meet(initFlow(p, plan));
  for (let i = 0; i < 20; i++) {
    const ft = flowTask(plan, flow, p);
    if (ft.stage === 'ladder') break;
    const r = recordPre(plan, flow, ft.task!.chunk, ft.pre!, { acc: 1 });
    plan = r.plan;
    flow = r.flow;
  }
  const r = recordFlowRep(plan, flow, flowTask(plan, flow, p).task!, { acc: 1, timingOk: true }, now);
  return { plan: r.plan, flow: r.flow };
}

describe('Practise these bars', () => {
  it('a bar that stopped goes untimed first (counted on the bar), then its ladder; no warm-up before it', () => {
    const p = piece();
    const { plan, flow } = onLadder(p);
    // (SPEC-PRACTICE-LOOP P5: the choice is the loop's chosen visit — the bar with its entry bar, next, before anything
    //  the session had planned; its untimed passes are the visit's own, Bps.choose)
    const x = practiseFirst(plan, flow, [2], [2]);
    let ft = flowTask(x.plan, x.flow, p);
    expect(ft.task?.spot).toBe('free');
    expect([ft.task?.from, ft.task?.to]).toEqual([1, 2]);
    expect(ft.pre).toBe('rubato');
    // a stopped pass does not count; clean untimed passes do (the chunks' own stages untouched)
    let pl = recordSpotPre(x.plan, x.flow, { acc: 1, stopped: true }).plan;
    ft = flowTask(pl, x.flow, p);
    expect(ft.pre).toBe('rubato');
    for (let i = 0; i < 4 && ft.pre; i++) {
      pl = recordSpotPre(pl, x.flow, { acc: 1 }).plan;
      ft = flowTask(pl, x.flow, p);
    }
    expect(x.flow.chunks).toEqual(flow.chunks);
    expect([ft.task?.from, ft.task?.to]).toEqual([1, 2]);
    expect(ft.task?.bps?.why).toBe('chosen');
    expect(ft.pre).toBeUndefined();
    expect(ft.stage).toBe('ladder');
  });
  it('a bar already clean slowly goes straight to its ladder; a memory session is closed first', () => {
    const p = piece();
    const { plan, flow } = onLadder(p);
    const withMemory: FlowState = { ...flow, memory: { session: { starts: [0], done: 0, clean: 0 } as unknown as NonNullable<FlowState['memory']['session']> } };
    const x = practiseFirst(plan, withMemory, [2], []);
    expect(x.flow.memory.session).toBeUndefined();
    const ft = flowTask(x.plan, x.flow, p);
    expect(ft.task?.bps?.why).toBe('chosen');
    expect([ft.task?.from, ft.task?.to]).toEqual([1, 2]);
    expect(ft.pre).toBeUndefined();
  });
  it('which bars go untimed first: a stop there, or no clean untimed pass over the bar this session', () => {
    const w = (from: number, stops: number): WeakSpot => ({ from, to: from, kind: 'bar', wrong: 3, stops, again: false });
    const t = (kind: SummaryTake['kind'], from: number, to: number, clean: boolean) => ({ kind, from, to, clean }) as SummaryTake;
    expect(slowFirstBars([w(2, 1), w(5, 0)], [t('pre', 4, 7, true)])).toEqual([2]);
    expect(slowFirstBars([w(2, 0), w(5, 0)], [t('pre', 4, 7, false), t('rep', 0, 3, true)])).toEqual([2, 5]);
    expect(slowFirstBars([{ ...w(2, 0), kind: 'time' }], [])).toEqual([]);
  });
});

describe('review S1: minutes land on the day they were played', () => {
  it('the stale summary and leave pass the last take time; App books the log result on that date', () => {
    const pieces = readFileSync('src/ui/Pieces.tsx', 'utf8');
    // owner 2026-12-07: and the session's first take, its id (the activity record's and the row's: booked once)
    expect(pieces).toMatch(/onMinutes\(sum\.data\.minutes, sum\.data\.clean, at, s\.startedAt\)/);
    expect(pieces).toMatch(/onMinutes\(min, cleanN, lastAt, s\?\.startedAt\)/);
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/makeLogResult\('piece', min, 0, when, id\)/);
    expect(app).toMatch(/const sessionId = sessionStart \? pieceSessionId\(s\.activeCourse, sessionStart\) : `piece-\$\{id\}`;/);
    expect(app).toMatch(/recordCompletion\(\{ \.\.\.r, sessionId, [^\n]*\}, when\)/);
  });
});

describe('review N5: the P06 fact names the piece by title', () => {
  const p06 = BADGE_DEFS.find((d) => d.id === 'P06')!;
  it('the title from the lookup; with none, no name at all — never the id', () => {
    setPieceTitles((id, lang) => (id === 'minuet-g' ? (lang === 'he' ? 'מינואט בסול מז׳ור' : 'Minuet in G') : undefined));
    expect(factText(p06, { pieceId: 'minuet-g', n: 7, date: '2026-12-01' }, 'en', now)).toMatch(/^Minuet in G · 7 days · /);
    expect(factText(p06, { pieceId: 'minuet-g', n: 7, date: '2026-12-01' }, 'he', now)).toMatch(/^מינואט בסול מז׳ור · 7 ימים · /);
    const lost = factText(p06, { pieceId: 'up-1733', n: 3, date: '2026-12-01' }, 'en', now);
    expect(lost).not.toContain('up-1733');
    expect(lost).toMatch(/^3 days · /);
    setPieceTitles(() => undefined);
  });
});
