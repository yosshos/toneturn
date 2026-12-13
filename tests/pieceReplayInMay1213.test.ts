// The owner's "In May" session of 2026-12-13 (docs/OWNER-SESSION-2026-12-13-MINUET.md §6). Owner: he played the whole
// piece clean above the target tempo; the coach did not say so, nothing marked the moment, and it sent him back to fix a
// bar he had played well.
// Cause: the coach's whole-run check (coach.ts recordRep) skipped every challenge and own-tempo take — and both of his
// clean whole runs were one: the challenge at ♩96 (= the target) and his own ♩112 (117 %). No `full` mark, no fullRun
// event, no line. The bar after it (bar 5, bars 4–5 at ♩112) was really wrong in that take: 2 wrong and 2 missing notes,
// at the hand-raised tempo carried into the coach's next step (the 12-13 tempo bug, pieceReplay1213), not the coach's ♩96.
// The fixture is his piece log (tests/fixtures/inMaySession-2026-12-13.json, no personal ids).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { fullRunsOf, nextTask, planSeed, recordRep, startDay, type Chunk, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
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
 *  ask then), the rest as the takes they were. */
function replay(): { plan: PlanState; events: { at: string; ev: CoachEvent[] }[] } {
  let plan = startDay(opening(), '2026-12-13', { now: new Date(day[0].at) });
  const events: { at: string; ev: CoachEvent[] }[] = [];
  for (const x of day) {
    const t = nextTask(plan)!;
    const base: Task = t.from === x.from && t.to === x.to ? t : { chunk: x.chunk, kind: kindOf(x.chunk), from: x.from!, to: x.to!, tempo: x.tempo, bps: { ...t.bps!, seg: t.bps!.seg } };
    let task: Task = { ...base, tempo: x.tempo };
    if (x.chal) {
      expect(t.bps?.chal).toBeTruthy();
      task = { ...t, tempo: x.tempo };
    } else if (x.own) task = { ...base, tempo: x.tempo, bps: { ...base.bps!, chal: undefined, own: { kind: x.own, ask: t.tempo } } };
    else if (base.bps?.chal) task = { ...base, tempo: x.tempo, bps: { ...base.bps, chal: undefined } };
    const r = recordRep(plan, task, resOf(x), new Date(x.at));
    events.push({ at: x.at.slice(11, 19), ev: r.events });
    plan = r.state;
  }
  return { plan, events };
}

describe('replay: In May on 12-13 — the whole piece clean at and above the target', () => {
  const { plan, events } = replay();

  it('as logged: the challenge at ♩96 and his own ♩112 were clean whole runs; target ♩96', () => {
    expect(FIX.target).toBe(96);
    const whole = day.filter((x) => x.from === 0 && x.to === LAST && x.clean);
    expect(whole.map((x) => [x.tempo, x.chal ? 'chal' : x.own ?? 'plain'])).toEqual([[77, 'plain'], [96, 'chal'], [112, 'fast']]);
  });

  it('fixed: the clean challenge at the target is the first full run — its line, and the one-time celebration', () => {
    const at96 = events.find((e) => e.at === '07:27:16')!.ev;
    const f = at96.find((e) => e.k === 'fullRun');
    expect(f).toEqual({ k: 'fullRun', tempo: 96, target: 96, first: true });
    expect(pieceCele(at96, 'en')?.k).toBe('first');
    // the line says it (ahead of the challenge's own outcome)
    expect(coachLine(at96, 'en', piece, plan)).toBe('The whole piece clean at the ♩96 target. One more clean run in another session and it is learned.');
    expect(coachLine(at96, 'he', piece, plan)).toContain('כל היצירה נקייה');
  });

  it('fixed: his own ♩112 run says it was above the target, once more today (it counts in another session)', () => {
    const at112 = events.find((e) => e.at === '07:28:48')!.ev;
    expect(at112.find((e) => e.k === 'fullRun')).toEqual({ k: 'fullRun', tempo: 112, target: 96, first: false, again: true });
    expect(pieceCele(at112, 'en')).toBeNull();
    expect(coachLine(at112, 'en', piece, plan)).toMatch(/^The whole piece clean again, at ♩112/);
  });

  it('the piece stands at one run of two (the learned rule is unchanged: two sessions); the whole run now ♩112', () => {
    expect(fullRunsOf(plan)).toEqual(['2026-12-13']);
    expect(plan.done).toBeFalsy();
    const sum = pieceStageSummary(piece, plan);
    expect(sum.stage).toBe('tempo');
    expect(sum.runsLeft).toBe(1);
    expect(sum.cur).toBe(112);
  });

  it('the bar after it (bar 5, bars 4–5) was really wrong in that take: 2 wrong + 2 missing notes at the hand-raised ♩112', () => {
    const last = day[day.length - 1];
    expect([last.from, last.to, last.tempo, last.own, last.clean]).toEqual([3, 4, 112, 'fast', false]);
    expect(last.be).toEqual({ 4: 2 });
    expect([last.detail?.wrong, last.detail?.missing]).toEqual([2, 2]);
  });
});
