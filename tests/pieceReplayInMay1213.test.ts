// The owner's "In May" session of 2026-12-13 (docs/OWNER-SESSION-2026-12-13-MINUET.md §6). Owner: he played the whole
// piece clean above the target tempo; the coach did not say so, nothing marked the moment, and it sent him back to fix a
// bar he had played well.
// Cause: the coach's whole-run check (coach.ts recordRep) skipped every challenge and own-tempo take — and both of his
// clean whole runs were one: the challenge at ♩96 (= the target) and his own ♩112 (117 %). No `full` mark, no fullRun
// event, no line. The bar after it (bar 5, bars 4–5 at ♩112) was really wrong in that take: 2 wrong and 2 missing notes,
// at the hand-raised tempo carried into the coach's next step (the 12-13 tempo bug, pieceReplay1213), not the coach's ♩96.
// Owner 2026-12-13 (the one-performance rule): ONE clean whole run at or above the target learns a piece — the ♩96
// challenge learned In May; his ♩112 would have too.
// The fixture is his piece log (tests/fixtures/inMaySession-2026-12-13.json, no personal ids).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { fullRunsOf, keepPiece, nextTask, planSeed, recordRep, startDay, type Chunk, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, pieceOwnTask } from '../src/engine/piece/balanced';
import { pieceStageSummary } from '../src/engine/piece/stageSummary';
import { coachLine, pieceCele } from '../src/ui/Pieces';

const piece = parseMusicXml(readFileSync('src/content/library/behr-in-may.musicxml', 'utf8'));
type LogX = PlanState['log'][number] & { be?: Record<string, number>; chal?: boolean; own?: 'fast' | 'slow'; detail?: { task: string; timingOk: boolean | null; wrong?: number; missing?: number; why?: string | null } };
const FIX = JSON.parse(readFileSync('tests/fixtures/inMaySession-2026-12-13.json', 'utf8')) as { target: number; order: string[]; chunksAfter: Chunk[]; log: LogX[] };
const SESSION = '2026-12-13T06:00:00Z';
const pre = FIX.log.filter((x) => x.at < SESSION);
const day = FIX.log.filter((x) => x.at >= SESSION);
const notesOf = (b: number) => piece.notes.filter((n) => n.bar === b).length;
const LAST = piece.bars.length - 1;

function opening(): PlanState {
  const best = (id: string) => Math.max(0, ...pre.filter((x) => x.chunk === id && x.clean).map((x) => x.tempo));
  const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(piece, { target: FIX.target }, '2026-12-10');
  const s: PlanState = { ...p0, chunks: FIX.chunksAfter.map((c) => ({ ...c, best: best(c.id) })), order: [...FIX.order], log: pre.map((x) => ({ ...x })) };
  return adoptBalanced(s, piece, 'piece:lib:behr-in-may');
}
const resOf = (x: LogX): RepResult => {
  const barNotes: Record<number, number> = {};
  for (let b = x.from!; b <= x.to!; b++) barNotes[b] = notesOf(b);
  const barErrors: Record<number, number> = {};
  for (const [b, n] of Object.entries(x.be ?? {})) barErrors[Number(b)] = n;
  return { acc: x.acc, timingOk: x.detail?.timingOk ?? x.clean, barErrors, barNotes, errorBar: x.bar ?? null };
};
const kindOf = (id: string): Task['kind'] => (id.startsWith('sc') ? 'seam' : id.startsWith('j') ? 'join' : 'chunk');

/** The session's takes as played: a challenge as the challenge the scheduler queued, an own take as own (over the coach's
 *  ask then), the rest as the takes they were — until the piece is learned (owner 2026-12-13, the one-performance rule:
 *  the screen then shows the celebration and what next, and no take follows). `before[at]`: the plan before each take. */
function taskOf(plan: PlanState, x: LogX): Task {
  const t = nextTask(plan)!;
  const base: Task = t.from === x.from && t.to === x.to ? t : { chunk: x.chunk, kind: kindOf(x.chunk), from: x.from!, to: x.to!, tempo: x.tempo, bps: { ...t.bps!, seg: t.bps!.seg } };
  if (x.chal) {
    expect(t.bps?.chal).toBeTruthy();
    return { ...t, tempo: x.tempo };
  }
  if (x.own) return { ...base, tempo: x.tempo, bps: { ...base.bps!, chal: undefined, own: { kind: x.own, ask: t.tempo } } };
  if (base.bps?.chal) return { ...base, tempo: x.tempo, bps: { ...base.bps, chal: undefined } };
  return { ...base, tempo: x.tempo };
}
function replay(): { plan: PlanState; events: { at: string; ev: CoachEvent[] }[]; before: Map<string, PlanState>; played: number } {
  let plan = startDay(opening(), '2026-12-13', { now: new Date(day[0].at) });
  const events: { at: string; ev: CoachEvent[] }[] = [];
  const before = new Map<string, PlanState>();
  let played = 0;
  for (const x of day) {
    if (plan.done) break;
    before.set(x.at.slice(11, 19), plan);
    const r = recordRep(plan, taskOf(plan, x), resOf(x), new Date(x.at));
    events.push({ at: x.at.slice(11, 19), ev: r.events });
    plan = r.state;
    played++;
  }
  return { plan, events, before, played };
}

describe('replay: In May on 12-13 — the whole piece clean at and above the target', () => {
  const { plan, events, before, played } = replay();

  it('as logged: the challenge at ♩96 and his own ♩112 were clean whole runs; target ♩96', () => {
    expect(FIX.target).toBe(96);
    const whole = day.filter((x) => x.from === 0 && x.to === LAST && x.clean);
    expect(whole.map((x) => [x.tempo, x.chal ? 'chal' : x.own ?? 'plain'])).toEqual([[77, 'plain'], [96, 'chal'], [112, 'fast']]);
  });

  it('owner 2026-12-13 (the one-performance rule): the clean challenge at ♩96 (= the target) learns the piece — once', () => {
    const at96 = events.find((e) => e.at === '07:27:16')!.ev;
    expect(at96.find((e) => e.k === 'fullRun')).toEqual({ k: 'fullRun', tempo: 96, target: 96, first: true });
    expect(at96.find((e) => e.k === 'pieceDone')).toEqual({ k: 'pieceDone', tempo: 96, target: 96 });
    expect(pieceCele(at96, 'en')).toMatchObject({ k: 'learned', tempo: 96, target: 96 });
    expect(coachLine(at96, 'en', piece, plan)).toBe('The whole piece clean at the ♩96 target. The piece is learned.');
    expect(coachLine(at96, 'he', piece, plan)).toContain('היצירה נלמדה');
    // learned: the session ends there (no take after it is served), the celebration came from that one take only
    expect(plan.done).toBe(true);
    expect(played).toBe(day.findIndex((x) => x.at.slice(11, 19) === '07:27:16') + 1);
    expect(events.filter((e) => pieceCele(e.ev, 'en')).length).toBe(1);
    expect(fullRunsOf(plan)).toEqual(['2026-12-13']);
    const sum = pieceStageSummary(piece, plan);
    expect([sum.stage, sum.runsLeft]).toEqual(['learned', 0]);
    expect(sum.cond.en).toBe('learned: one clean run of the whole piece at ♩96');
  });

  it('In May at ♩112 clean is learned too: his own faster run, had the challenge broken, learns it above the target', () => {
    const x112 = day.find((x) => x.at.slice(11, 19) === '07:28:48')!;
    const pl = before.get('07:27:16')!;
    expect(pl.done).toBeFalsy();
    const t = nextTask(pl)!;
    const own: Task = { chunk: x112.chunk, kind: kindOf(x112.chunk), from: 0, to: LAST, tempo: 112, bps: { ...t.bps!, chal: undefined, own: { kind: 'fast', ask: t.tempo } } };
    const r = recordRep(pl, own, resOf(x112), new Date(x112.at));
    expect(r.state.done).toBe(true);
    expect(r.events.find((e) => e.k === 'pieceDone')).toEqual({ k: 'pieceDone', tempo: 112, target: 96 });
    expect(pieceCele(r.events, 'en')?.line).toBe('The whole piece clean at ♩112, above the ♩96 target. The piece is learned.');
  });

  it('nothing climbs above the target after learned: no take until kept, then the review run at ♩96 only', () => {
    expect(nextTask(plan)).toBeNull();
    for (const d of ['2026-12-14', '2026-12-20', '2027-01-30']) expect(nextTask(startDay(plan, d))).toBeNull();
    const kept = keepPiece(plan, '2026-12-13');
    expect(nextTask(startDay(kept, '2026-12-19'))).toBeNull();
    const rv = nextTask(startDay(kept, '2026-12-20'))!;
    expect(rv).toMatchObject({ kind: 'review', from: 0, to: LAST, tempo: 96 });
    // a faster own tempo on the review run holds at the coach's ask
    expect(pieceOwnTask(startDay(kept, '2026-12-20'), rv, 4).task.tempo).toBe(96);
  });

  it('the bar after it (bar 5, bars 4–5) was really wrong in that take: 2 wrong + 2 missing notes at the hand-raised ♩112', () => {
    const last = day[day.length - 1];
    expect([last.from, last.to, last.tempo, last.own, last.clean]).toEqual([3, 4, 112, 'fast', false]);
    expect(last.be).toEqual({ 4: 2 });
    expect([last.detail?.wrong, last.detail?.missing]).toEqual([2, 2]);
  });
});
