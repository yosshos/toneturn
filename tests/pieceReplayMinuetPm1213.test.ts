// The owner's second Minuet session of 2026-12-13, 15:32–15:43 UTC (docs/OWNER-SESSION-2026-12-13-MELODY.md, items 1, 3,
// 4, 5). His takes, as stored: bars 9–12 at ♩140 (missed, then clean) → the coach asked the whole piece at ♩110 → he set
// ♩138 by hand and played it clean → left: the end screen said ♩137 and "Practise these bars" opened bars 11–12 slowly →
// bars 11–12 at his carried marks (♩168, 3 misses), then ♩140 clean → a whole run, asked at ♩138 → ♩138 clean.
//   1. the ♩110 run was F6's declared warm-up (80 % of last session's clean ♩137 run): its reason line was never shown — the
//      coach's zoomOut line replaced it. Now the zoomOut carries warmTo and says it is the warm-up after the break.
//   3. his own clean ♩138 run held the run ladder at ♩138. Now a clean own faster take is the span's reached tempo
//      (bps ownAt): the next run is one tempo step up from it, capped at the target — ♩140.
//   4. the end screen's goal value was the estimate (barMastery × target = ♩137), not the ♩138 he played. Now the tempo
//      played clean over the goal's bars this session.
//   5. a chosen spot ("Practise these bars") is asked from the bars' own recorded clean tempo, one step under it.
// The session is rebuilt from his log (tests/fixtures/minuetSession-2026-12-13-pm.json, no personal ids): the morning
// replayed as played (the 12-13 replay's way: each take served as the scheduler's visit or run on its bars), then a new
// session at 15:32.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { barMastery, nextTask, planSeed, recordRep, startDay, type Chunk, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, balancedFree, pieceOwnTask } from '../src/engine/piece/balanced';
import { cloneBps } from '../src/engine/piece/bps';
import { initFlow, practiseFirst } from '../src/engine/piece/stages';
import { coachLine } from '../src/ui/Pieces';
import { pieceFrame } from '../src/engine/sessionFrame/piece';
import { pieceSummary, sessionStartOf, type PieceSession, type SummaryTake } from '../src/engine/piece/summary';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
type LogX = PlanState['log'][number] & { be?: Record<string, number>; chal?: boolean; own?: 'fast' | 'slow'; detail?: { task: string; timingOk: boolean | null } };
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSession-2026-12-13-pm.json', 'utf8')) as { target: number; order: string[]; chunksAfter: Chunk[]; log: LogX[] };
const MORNING = '2026-12-13T06:00:00Z';
const PM = '2026-12-13T15:00:00Z';
const LAST = minuet.bars.length - 1;
const pre = FIX.log.filter((x) => x.at < MORNING);
const day = FIX.log.filter((x) => x.at >= MORNING);
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
const segOf = (id: string): string => (id.startsWith('sc') ? `J${id.slice(2).split('-')[0]}` : `U${id.slice(1)}`);

function opening(): PlanState {
  const best = (id: string) => Math.max(0, ...pre.filter((x) => x.chunk === id && x.clean).map((x) => x.tempo));
  const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(minuet, { target: FIX.target }, '2026-12-12');
  return adoptBalanced({ ...p0, chunks: FIX.chunksAfter.map((c) => ({ ...c, best: best(c.id) })), order: [...FIX.order], log: pre.map((x) => ({ ...x })) }, minuet, 'piece:lib:minuet-g-anh114');
}
const resOf = (x: LogX): RepResult => {
  const barNotes: Record<number, number> = {};
  for (let b = x.from!; b <= x.to!; b++) barNotes[b] = notesOf(b);
  const barErrors: Record<number, number> = {};
  for (const [b, n] of Object.entries(x.be ?? {})) barErrors[Number(b)] = n;
  return { acc: x.acc, timingOk: x.detail?.timingOk ?? x.clean, barErrors, barNotes, errorBar: x.bar ?? null };
};
/** The scheduler's ask on the real take's bars (its own next task, else a visit / the whole run there). */
function askOn(plan: PlanState, x: LogX, key: { v: string }): { plan: PlanState; ask: Task } {
  const t = nextTask(plan)!;
  if (t.from === x.from && t.to === x.to) return { plan, ask: t };
  const st = cloneBps(plan.bps!);
  const whole = x.from === 0 && x.to === LAST;
  if (whole) st.sess = { ...st.sess, queue: [{ from: 0, to: LAST, bpm: t.tempo, ctx: true, zoom: true, seg: 'W', why: 'zoom' }], visit: null };
  else if (key.v !== `${x.from}-${x.to}`) st.sess = { ...st.sess, queue: [], visit: { seg: segOf(x.chunk), from: x.from!, to: x.to!, takes: 0, secs: 0, streak: 0, misses: 0, narrowed: false, free: 0, freeTakes: 0, freeLeft: false, why: 'weakest' } };
  key.v = whole ? '' : `${x.from}-${x.to}`;
  const p = { ...plan, bps: st };
  const a = nextTask(p)!;
  if (a.from !== x.from || a.to !== x.to) return { plan, ask: { ...t, from: x.from!, to: x.to!, tempo: x.tempo, chunk: x.chunk, kind: x.chunk.startsWith('sc') ? 'seam' : x.chunk.startsWith('j') ? 'join' : 'chunk' } };
  return { plan: p, ask: a };
}
interface Step { at: string; ask: Task; task: Task; events: CoachEvent[]; before: PlanState; after: PlanState }
/** The day as played (up to `until`), the afternoon a new session; the own takes at the marks the owner set. */
function replay(until = '2026-12-13T15:36:00Z'): Step[] {
  let plan = startDay(opening(), '2026-12-13', { now: new Date(day[0].at) });
  const key = { v: '' };
  const out: Step[] = [];
  let pm = false;
  for (const x of day) {
    if (x.at > until) break;
    if (!pm && x.at >= PM) {
      pm = true;
      // (the morning's visits were rebuilt onto the scheduler; the 8 h gap makes 15:32 a new session)
      plan = startDay({ ...plan, bps: { ...plan.bps!, sess: { ...plan.bps!.sess, visitsToday: { U2: 1 } } } }, '2026-12-13', { now: new Date(x.at) });
    }
    // (the afternoon's run: the coach's own next take, as on the screen)
    const a = pm && x.from === 0 && x.to === LAST ? { plan, ask: nextTask(plan)! } : askOn(plan, x, key);
    plan = a.plan;
    const ask = a.ask;
    let task: Task = { ...ask, tempo: x.tempo };
    if (x.own) for (let k = -12; k <= 12; k++) if (k && pieceOwnTask(plan, ask, k).task.tempo === x.tempo) {
      task = pieceOwnTask(plan, ask, k).task;
      break;
    }
    const r = recordRep(plan, task, resOf(x), new Date(x.at));
    out.push({ at: x.at.slice(11, 19), ask, task, events: r.events, before: plan, after: r.state });
    plan = r.state;
  }
  return out;
}

describe('the Minuet, 12-13 afternoon (owner items 1, 3, 4, 5)', () => {
  const steps = replay();
  const c2 = steps.find((s) => s.at === '15:32:43')!;
  const run = steps.find((s) => s.at === '15:35:36')!;

  it('#1: the ♩110 run after bars 9–12 clean at ♩140 is the declared warm-up after the break, and says so (he + en)', () => {
    const z = c2.events.find((e): e is Extract<CoachEvent, { k: 'zoomOut' }> => e.k === 'zoomOut')!;
    expect(z).toMatchObject({ from: 0, to: LAST, tempo: 110, warmTo: 137 });
    expect(coachLine(c2.events, 'en', minuet, c2.after)).toBe('Warm-up after the break: the whole piece at ♩110, then back to ♩137.');
    expect(coachLine(c2.events, 'he', minuet, c2.after)).toContain('חימום אחרי ההפסקה: כל היצירה');
    // principle: the run after the warm-up asks at least last session's best clean run (♩137)
    expect(run.ask.bps?.warmTo).toBe(137);
  });

  it('#3: his own clean ♩138 over the ♩110 warm-up is his level: said in one line, and the next run is ♩140 (the target), not ♩138', () => {
    expect([run.ask.tempo, run.task.tempo, run.task.bps?.own?.kind]).toEqual([110, 138, 'fast']);
    const own = run.events.find((e): e is Extract<CoachEvent, { k: 'own' }> => e.k === 'own')!;
    expect(own).toMatchObject({ kind: 'fast', clean: true, tempo: 138, ask: 110, reached: true, back: 140 });
    const en = coachLine(run.events, 'en', minuet, run.after)!;
    expect(en.startsWith("Clean at ♩138, your own tempo, above the ♩110 asked. That's your level here now.")).toBe(true);
    expect(coachLine(run.events, 'he', minuet, run.after)).toContain('זו הרמה שלכם כאן עכשיו');
    // the next whole run (whenever it comes this session) starts from ♩138 one step up: ♩140, never over the target
    const st = cloneBps(run.after.bps!);
    st.sess = { ...st.sess, queue: [], visit: null };
    expect(st.sess.ownAt?.[`0-${LAST}`]).toBe(138);
    const z = run.events.find((e): e is Extract<CoachEvent, { k: 'zoomOut' }> => e.k === 'zoomOut');
    if (z) expect(z.tempo).toBe(140);
  });

  it('#4: the end screen’s goal value is the ♩138 he played clean, not the estimate (♩137)', () => {
    const p0 = c2.before;
    const n = minuet.bars.length;
    const start = sessionStartOf(steps.find((s) => s.at === '15:32:28')!.before, n, [{ from: 0, to: LAST, bpm: 140 }]);
    const pmSteps = steps.filter((s) => s.at >= '15:32:00');
    const takes: SummaryTake[] = pmSteps.map((s) => ({ at: `2026-12-13T${s.at}.000Z`, durMs: 30_000, src: 'midi', kind: 'rep', chunk: s.task.chunk, from: s.task.from, to: s.task.to, tempo: s.task.tempo, clean: s.after.log[s.after.log.length - 1].clean, acc: 1 }));
    const session: PieceSession = { id: 's-pm', startedAt: takes[0].at, activeMs: 4 * 60_000, start, takes };
    const end = run.after;
    // (the old screen showed the estimate, min over the bars of barMastery × target — ♩137 on the live plan)
    const est = Math.round(Math.min(...barMastery(end, n)) * FIX.target);
    const summary = pieceSummary({ bars: n, start, end, takes, activeMs: session.activeMs });
    const f = pieceFrame({ mode: 'exit', plan: end, piece: minuet, title: { en: 'Minuet', he: 'מינואט' }, now: new Date('2026-12-13T15:36:30Z'), session, summary });
    expect(f.goals[0].value?.en).toBe('♩138');
    expect(f.goals[0].state).toBe('part');
    if (est !== 138) expect(f.goals[0].value?.en).not.toBe(`♩${est}`);
    expect(p0).toBeTruthy();
  });

  it('#5: "Practise these bars" (bars 11–12) asks from the bars’ own recorded clean tempo (♩140 today), not from a low estimate', () => {
    const pf = practiseFirst(run.after, initFlow(minuet, run.after, 'strict', true), [11], [11]);
    let s = pf.plan;
    // (a stale estimate on bar 12, as the live plan had: a miss-heavy history pulls it far under what he plays)
    const st = cloneBps(s.bps!);
    st.est[11] = { ...st.est[11], mu: Math.log(84 / FIX.target) };
    s = { ...s, bps: st };
    let t = nextTask(s)!;
    for (let k = 0; k < 3 && t.spot === 'free'; k++) {
      s = balancedFree(s, 1).state;
      t = nextTask(s)!;
    }
    expect([t.from, t.to, t.bps?.why]).toEqual([10, 11, 'chosen']);
    // one tempo step under his clean ♩140 on these bars this session — never ♩84
    expect(t.tempo).toBeGreaterThanOrEqual(130);
    expect(t.tempo).toBeLessThanOrEqual(140);
  });
});
