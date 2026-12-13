// The owner's Minuet session of 2026-12-13 (docs/OWNER-SESSION-2026-12-13-MINUET.md). Owner: he raised the tempo by hand;
// on the next take the coach named its own tempo, yet the take ran far above it ("now at 126" — the screen showed 168), and
// he had to bring it back himself; twice, and later a take at ♩144.
// Cause: the own-tempo choice (OwnTempo.tsx useOwnSteps) was kept as metronome marks over the coach's ask, per screen,
// until "Coach's tempo" — so the marks rode on to every next ask: +4 marks on the whole run (♩110 → ♩126) made the coach's
// ♩140 on bars 8–9 a take at ♩168 (the 120 % cap), and +1 mark made the coach's ♩140 on bars 12–13 a take at ♩144.
// Fix (owner rule 2026-12-13): the choice is anchored to the coach's ask it was made on (ownAnchor: bars and ♩) — it holds
// for that take and its repeats at the same step, and drops when the coach names a new step (anchoredSteps).
// The fixture is his piece log through that session (tests/fixtures/minuetSession-2026-12-13.json, no personal ids). The
// plan as the session opened is rebuilt from the log before it; each real take is served as the scheduler's own visit or
// run on those bars, and the marks he played at are read off the coach's ask (pieceOwnTask).
// REPLAY_PRINT=1 prints the table (announced vs played).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { nextTask, planSeed, recordRep, startDay, type Chunk, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, pieceOwnTask } from '../src/engine/piece/balanced';
import { cloneBps } from '../src/engine/piece/bps';
import { anchoredSteps, ownAnchor } from '../src/ui/OwnTempo';
import { pieceStageSummary } from '../src/engine/piece/stageSummary';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
type LogX = PlanState['log'][number] & { be?: Record<string, number>; chal?: boolean; own?: 'fast' | 'slow'; detail?: { task: string; timingOk: boolean | null } };
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSession-2026-12-13.json', 'utf8')) as { target: number; order: string[]; chunksAfter: Chunk[]; log: LogX[] };
const SESSION = '2026-12-13T06:00:00Z';
const pre = FIX.log.filter((x) => x.at < SESSION);
const day = FIX.log.filter((x) => x.at >= SESSION);
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
const PRINT = !!process.env.REPLAY_PRINT;
const LAST = minuet.bars.length - 1;

function opening(): PlanState {
  const best = (id: string) => Math.max(0, ...pre.filter((x) => x.chunk === id && x.clean).map((x) => x.tempo));
  const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(minuet, { target: FIX.target }, '2026-12-12');
  const s: PlanState = { ...p0, chunks: FIX.chunksAfter.map((c) => ({ ...c, best: best(c.id) })), order: [...FIX.order], log: pre.map((x) => ({ ...x })) };
  return adoptBalanced(s, minuet, 'piece:lib:minuet-g-anh114');
}
/** The scheduler's segment of a logged chunk id: a base chunk `cN` is unit N, a seam `scN-cM` the join after unit N. */
const segOf = (id: string): string => (id.startsWith('sc') ? `J${id.slice(2).split('-')[0]}` : `U${id.slice(1)}`);
const resOf = (x: LogX): RepResult => {
  const barNotes: Record<number, number> = {};
  for (let b = x.from!; b <= x.to!; b++) barNotes[b] = notesOf(b);
  const barErrors: Record<number, number> = {};
  for (const [b, n] of Object.entries(x.be ?? {})) barErrors[Number(b)] = n;
  return { acc: x.acc, timingOk: x.detail?.timingOk ?? x.clean, barErrors, barNotes, errorBar: x.bar ?? null };
};
/** The coach's ask on the real take's bars: its own next task when the bars agree, else a visit (or the whole run) there. */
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
  // (a take the scheduler would not serve on these bars — the session's opening visit, rebuilt from the log: the take as
  // played; every own-tempo take must be the scheduler's own ask on its bars)
  if (a.from !== x.from || a.to !== x.to) {
    expect(x.own).toBeUndefined();
    return { plan, ask: { ...t, from: x.from!, to: x.to!, tempo: x.tempo, chunk: x.chunk, kind: x.chunk.startsWith('sc') ? 'seam' : x.chunk.startsWith('j') ? 'join' : 'chunk' } };
  }
  return { plan: p, ask: a };
}

interface Row { at: string; bars: string; ask: number; played: number; marks: number; own: string; clean: boolean; anchoredTempo: number; events: CoachEvent[] }
/** The session as played: before each take the coach's ask, the marks that made the played tempo, the take recorded as played. */
function replay(): { rows: Row[]; plan: PlanState } {
  let plan = startDay(opening(), '2026-12-13', { now: new Date(day[0].at) });
  const rows: Row[] = [];
  const key = { v: '' };
  // the anchored choice as the fixed screen keeps it: the marks and the ask they were set on
  let mine: { steps: number; at?: string } = { steps: 0 };
  for (const x of day) {
    const a = askOn(plan, x, key);
    plan = a.plan;
    const ask = a.ask;
    let marks = 0;
    let task: Task = { ...ask, tempo: x.tempo };
    if (x.own) {
      for (let k = -12; k <= 12; k++) {
        const o = pieceOwnTask(plan, ask, k);
        if (k && o.task.tempo === x.tempo) {
          marks = k;
          task = o.task;
          break;
        }
      }
      expect(marks).not.toBe(0);
    }
    // the fixed screen: the steps that apply to this take (the anchored choice), and the tempo it would start at
    const applies = anchoredSteps(mine.steps, mine.at, ownAnchor(ask));
    const anchoredTempo = pieceOwnTask(plan, ask, applies).task.tempo;
    const r = recordRep(plan, task, resOf(x), new Date(x.at));
    rows.push({ at: x.at.slice(11, 19), bars: `${x.from! + 1}-${x.to! + 1}`, ask: ask.tempo, played: x.tempo, marks, own: x.own ?? '', clean: x.clean, anchoredTempo, events: r.events });
    plan = r.state;
    // the owner's taps are the marks the take was played at, set on this take's ask (none: he left the choice as it was)
    if (marks && marks !== applies) mine = { steps: marks, at: ownAnchor(ask)! };
  }
  if (PRINT) console.table(rows.map(({ events, ...r }) => ({ ...r, next: events.map((e) => e.k).join(',') })));
  return { rows, plan };
}

describe('anchoredSteps: a hand-set tempo holds for the coach’s ask it was set on, never into the next step', () => {
  it('same ask holds; a new step drops it; a tap during a take applies to the next take; an unanchored old choice drops', () => {
    const A = ownAnchor({ from: 0, to: 63, tempo: 110 })!;
    const B = ownAnchor({ from: 7, to: 8, tempo: 140 })!;
    expect(anchoredSteps(4, A, A)).toBe(4);
    expect(anchoredSteps(4, A, B)).toBe(0);
    expect(anchoredSteps(2, `~${A}`, B)).toBe(2);
    expect(anchoredSteps(3, undefined, B)).toBe(0);
    // (a module that keeps no anchor: the screen-wide choice as before)
    expect(anchoredSteps(3, undefined, undefined)).toBe(3);
    // (a held take with no ask of its own changes nothing)
    expect(anchoredSteps(3, A, null)).toBe(3);
  });
});

describe('replay: the owner’s Minuet on 12-13 (a hand-raised tempo carried into the coach’s next steps)', () => {
  const { rows, plan } = replay();

  it('the session as logged: the own marks rode on — ♩110 → 126 (+4), then the coach’s ♩140 ran at ♩168, later ♩140 at ♩144', () => {
    const run1 = rows.find((r) => r.at === '06:47:06')!;
    expect([run1.ask, run1.played, run1.marks]).toEqual([110, 126, 4]);
    // bars 8–9 (twice): the coach's ask, the take at the cap (120 % of ♩140) — the same +4 marks never re-tapped
    const b89 = rows.filter((r) => r.bars === '8-9');
    expect(b89.length).toBe(2);
    for (const r of b89) {
      expect(r.played).toBe(168);
      expect(r.ask).toBeLessThan(150);
    }
    // the coach's line after the raised run named its own next tempo, not the one played
    const own = run1.events.find((e) => e.k === 'own');
    expect(own).toMatchObject({ k: 'own', kind: 'fast', clean: true, tempo: 126 });
    // bars 12–13: +1 mark over each ask (♩144 the second)
    const b1213 = rows.filter((r) => r.bars === '12-13');
    expect(b1213.map((r) => r.played - r.ask).every((d) => d > 0)).toBe(true);
    expect(b1213[b1213.length - 1].played).toBe(144);
  });

  it('fixed: every take after the raised one starts at exactly the coach’s ask unless he taps again on that ask', () => {
    const run1 = rows.findIndex((r) => r.at === '06:47:06');
    const b89 = rows.filter((r) => r.bars === '8-9');
    for (const r of b89) expect(r.anchoredTempo).toBe(r.ask);
    for (const r of rows.slice(run1 + 1)) {
      // the take starts at the ask, or at marks set on this very ask (the owner's own tap for this take)
      if (r.anchoredTempo !== r.ask) expect(r.played).toBe(r.anchoredTempo);
    }
    // the first take after the raised run: the coach's own tempo
    expect(rows[run1 + 1].anchoredTempo).toBe(rows[run1 + 1].ask);
  });

  it('owner 2026-12-13 (the one-performance rule): the whole piece reached ♩137 clean, under the ♩140 target — not learned yet', () => {
    expect(plan.done).toBe(false);
    const s = pieceStageSummary(minuet, plan);
    expect([s.stage, s.runsLeft]).toEqual(['tempo', 1]);
    expect(s.cur).toBeGreaterThanOrEqual(137);
    expect(s.cur).toBeLessThan(140);
  });

  it('the raised clean takes still count: evidence at the tempo played (the whole piece’s best and the seams’ bests)', () => {
    const whole = plan.chunks.find((c) => c.id === 'j0-63')!;
    expect(whole.best).toBeGreaterThanOrEqual(137);
    expect(plan.log.filter((l) => l.at >= SESSION && l.own === 'fast' && l.clean).map((l) => l.tempo)).toEqual([126, 168, 132, 138, 144]);
  });
});
