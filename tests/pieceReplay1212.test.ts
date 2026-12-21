// The owner's Minuet session of 2026-12-12 (docs/OWNER-SESSION-2026-12-12-MINUET.md). Owner: "it felt excellent", except
// one moment — right after a passage was trained at a high tempo, the coach dropped the tempo sharply — and it is unclear
// whether all the bars are done and only the tempo is left (no step ever said so; no new bars today).
// The fixture is his piece log through that session (tests/fixtures/minuetSession-2026-12-12.json, no personal ids). The
// plan as the session opened is rebuilt from the log before it (adoptBalanced seeds the estimates from the stored takes);
// then the session's 18 takes go in as they were played, and between them the scheduler is asked what it would serve.
// Checks:
//   1. every part is open before the session (no new bars could be added: there are none left);
//   2. the condition line all session is the tempo line ("Tempo up after 2 clean runs" / "the next run at ♩X"), never a
//      new-bars line — and no event ever says "every bar is learned" (the gap the doc names);
//   3. the whole-piece run asks of the session never go down after a clean whole run (the "drop" is the step from a
//      passage's own ladder to the whole run's ladder, not a lowered whole run);
//   4. the replay is faithful: the engine's whole-run ask (Bps.runBpm) before each whole run is the tempo he was served
//      (the first within 5 %: the opening is rebuilt from the log; then ♩113 and ♩122 exactly — the run ladder).
// REPLAY_PRINT=1 prints the take table, the weakest bars and the next session's first ask (the doc's numbers).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { nextTask, planSeed, recordRep, startDay, type Chunk, type CoachEvent, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, balancedGate } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps, type BpsTake } from '../src/engine/piece/bps';
import { gateLine } from '../src/ui/Pieces';
import { pieceStageSummary } from '../src/engine/piece/stageSummary';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
type LogX = PlanState['log'][number] & { be?: Record<string, number>; chal?: boolean; detail?: { task: string; timingOk: boolean | null } };
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSession-2026-12-12.json', 'utf8')) as { target: number; order: string[]; chunksAfter: Chunk[]; log: LogX[] };
const SESSION = '2026-12-12T10:00:00Z';
const pre = FIX.log.filter((x) => x.at < SESSION);
const day12 = FIX.log.filter((x) => x.at >= SESSION);
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
const PRINT = !!process.env.REPLAY_PRINT;

/** The plan as the 12-12 session opened: the stored chunks with their bests from the log before it, the log, adopted. */
function opening(): PlanState {
  const best = (id: string) => Math.max(0, ...pre.filter((x) => x.chunk === id && x.clean).map((x) => x.tempo));
  const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(minuet, { target: FIX.target }, '2026-12-11');
  const s: PlanState = { ...p0, chunks: FIX.chunksAfter.map((c) => ({ ...c, best: best(c.id) })), order: [...FIX.order], log: pre.map((x) => ({ ...x })) };
  return adoptBalanced(s, minuet, 'piece:lib:minuet-g-anh114');
}
const kindOf = (id: string): Task['kind'] => (id.startsWith('sc') ? 'seam' : id.startsWith('j') ? 'join' : 'chunk');

interface Row { at: string; bars: string; tempo: number; clean: boolean; chal: boolean; runAsk: number; gate: string | null; events: string[] }
/**
 * The session's takes in order. Each real take is made the scheduler's own next take (its queue's head: the visits and
 * runs he was actually served), so the session's run ladder (`W`) moves as it did in the app; a missed challenge is
 * evidence of nothing (it costs nothing), its clean follow-up a plain clean run at its tempo (the ladder holds it).
 * Before every take: the whole run's ask (Bps.runBpm over bars 1–64) and the condition line.
 */
function replay(): { rows: Row[]; plan0: PlanState; events: CoachEvent[][]; plan: PlanState } {
  const plan0 = opening();
  let plan = startDay(plan0, '2026-12-12', { now: new Date(day12[0].at) });
  const rows: Row[] = [];
  const events: CoachEvent[][] = [];
  for (const x of day12) {
    const whole = x.from === 0 && x.to === 63;
    const runAsk = Bps.of(cloneBps(plan.bps!), BPS_TUNED).runBpm(0, 63);
    const gate = gateLine(balancedGate(plan), minuet, 'en');
    const missedChal = !!x.chal && !x.clean;
    const take: BpsTake = { from: x.from!, to: x.to!, bpm: x.tempo, ctx: whole || kindOf(x.chunk) !== 'chunk', zoom: whole, seg: whole ? 'W' : x.chunk, why: whole ? 'zoom' : 'weakest' };
    const st = cloneBps(plan.bps!);
    st.sess = { ...st.sess, queue: missedChal ? [] : [take], visit: null };
    plan = { ...plan, bps: st };
    const task: Task = { chunk: x.chunk, kind: kindOf(x.chunk), from: x.from!, to: x.to!, tempo: x.tempo, bps: { seg: take.seg, why: take.why!, zoom: take.zoom, ctx: take.ctx, ...(missedChal ? { chal: { base: x.tempo } } : {}) } };
    const barNotes: Record<number, number> = {};
    for (let b = x.from!; b <= x.to!; b++) barNotes[b] = notesOf(b);
    const barErrors: Record<number, number> = {};
    for (const [b, n] of Object.entries(x.be ?? {})) barErrors[Number(b)] = n;
    const res: RepResult = { acc: x.acc, timingOk: x.detail?.timingOk ?? x.clean, barErrors, barNotes, errorBar: x.bar ?? null };
    const r = recordRep(plan, task, res, new Date(x.at));
    plan = r.state;
    events.push(r.events);
    rows.push({ at: x.at.slice(11, 19), bars: `${x.from! + 1}-${x.to! + 1}`, tempo: x.tempo, clean: x.clean, chal: !!x.chal, runAsk: Math.round(runAsk), gate, events: r.events.map((e) => e.k) });
  }
  if (PRINT) {
    const bpm = (s: PlanState) => s.bps!.est.map((e, b) => [b + 1, Math.round(FIX.target * Math.exp(e.mu))] as const).filter(([b]) => (s.bps!.canon?.[b - 1] ?? b - 1) === b - 1);
    const low = (s: PlanState) => [...bpm(s)].sort((a, z) => a[1] - z[1]).slice(0, 10).map(([b, t]) => `${b}:♩${t}`).join(' ');
    console.log('lowest written bars at the opening:', low(plan0));
    console.log('lowest written bars at the end:', low(plan));
    const next = startDay(plan, '2026-12-13', { now: new Date('2026-12-13T09:00:00Z') });
    console.log('next session: first whole-run ask ♩', Math.round(Bps.of(cloneBps(next.bps!), BPS_TUNED).runBpm(0, 63)), '; first take', JSON.stringify(nextTask(next)));
  }
  return { rows, plan0, events, plan };
}

/** A clean take of bars from..to (every note right, in time). */
const allClean = (from: number, to: number): RepResult => {
  const barNotes: Record<number, number> = {};
  for (let b = from; b <= to; b++) barNotes[b] = notesOf(b);
  return { acc: 1, timingOk: true, barErrors: {}, barNotes, errorBar: null };
};
/**
 * The next session (12-13, 09:00 UTC) as the scheduler serves it, every take clean (a challenge missed: it costs nothing),
 * until two plain whole runs have been asked: their tempos (and the warm-up's mark), the events of each take.
 */
function nextSession(end: PlanState): { runs: { tempo: number; warm?: number }[]; events: CoachEvent[][]; takes: number } {
  let plan = startDay(end, '2026-12-13', { now: new Date('2026-12-13T09:00:00Z') });
  const runs: { tempo: number; warm?: number }[] = [];
  const events: CoachEvent[][] = [];
  let at = Date.parse('2026-12-13T09:00:00Z');
  let takes = 0;
  while (runs.length < 2 && takes < 40) {
    const t = nextTask(plan)!;
    if (t.from === 0 && t.to === 63 && !t.bps?.chal) runs.push({ tempo: t.tempo, ...(t.bps?.warmTo ? { warm: t.bps.warmTo } : {}) });
    at += 40_000;
    const r = recordRep(plan, t, t.bps?.chal ? { ...allClean(t.from, t.to), acc: 0.5 } : allClean(t.from, t.to), new Date(at));
    plan = r.state;
    events.push(r.events);
    takes++;
  }
  return { runs, events, takes };
}

/** The scheduler's segment of a logged chunk id: a base chunk `cN` is unit N, a seam `scN-cM` the join after unit N. */
const segOf = (id: string): string => (id.startsWith('sc') ? `J${id.slice(2).split('-')[0]}` : `U${id.slice(1)}`);
interface RowF2 { bars: string; tempo: number; whole: boolean; chal: boolean; clean: boolean; real: number }
/**
 * F2 (owner 2026-12-12): the same session served by the engine with the visit check. The real takes in order: a visit's
 * takes as the scheduler's visit on those bars at its own ask (the real outcome; skipped once the engine has ended that
 * visit — the takes F2 saves; a challenge inside a visit is skipped too: F2 stops it there); a whole run at the engine's
 * own run ask (the real outcome); the whole-run challenge as played.
 */
function replayF2(): { rows: RowF2[]; saved: number } {
  let plan = startDay(opening(), '2026-12-12', { now: new Date(day12[0].at) });
  const rows: RowF2[] = [];
  let group = '';
  let ended = false;
  let saved = 0;
  for (const x of day12) {
    const whole = x.from === 0 && x.to === 63;
    const missedChal = !!x.chal && !x.clean;
    const barNotes: Record<number, number> = {};
    for (let b = x.from!; b <= x.to!; b++) barNotes[b] = notesOf(b);
    const barErrors: Record<number, number> = {};
    for (const [b, n] of Object.entries(x.be ?? {})) barErrors[Number(b)] = n;
    const res: RepResult = { acc: x.acc, timingOk: x.detail?.timingOk ?? x.clean, barErrors, barNotes, errorBar: x.bar ?? null };
    const st = cloneBps(plan.bps!);
    let task: Task;
    if (whole) {
      group = '';
      const bpm = x.chal ? x.tempo : Bps.of(cloneBps(st), BPS_TUNED).runBpm(0, 63);
      const take: BpsTake = { from: 0, to: 63, bpm, ctx: true, zoom: true, seg: 'W', why: 'zoom' };
      st.sess = { ...st.sess, queue: missedChal ? [] : [take], visit: null };
      task = { chunk: x.chunk, kind: 'join', from: 0, to: 63, tempo: bpm, bps: { seg: 'W', why: 'zoom', zoom: true, ctx: true, ...(missedChal ? { chal: { base: bpm } } : {}) } };
      plan = { ...plan, bps: st };
    } else {
      const key = `${x.from}-${x.to}`;
      if (key !== group) {
        group = key;
        ended = false;
        st.sess = { ...st.sess, queue: [], visit: { seg: segOf(x.chunk), from: x.from!, to: x.to!, takes: 0, secs: 0, streak: 0, misses: 0, narrowed: false, free: 0, freeTakes: 0, freeLeft: false, why: 'weakest' } };
        plan = { ...plan, bps: st };
      }
      if (ended || x.chal) {
        saved++;
        continue;
      }
      task = nextTask(plan)!;
      expect([task.from, task.to]).toEqual([x.from, x.to]);
    }
    const r = recordRep(plan, task, res, new Date(x.at));
    plan = r.state;
    rows.push({ bars: `${task.from + 1}-${task.to + 1}`, tempo: task.tempo, whole, chal: !!x.chal, clean: x.clean, real: x.tempo });
    if (!whole) ended = plan.bps!.sess.visit?.from !== x.from || plan.bps!.sess.visit?.to !== x.to;
  }
  return { rows, saved };
}
/** Each plain whole run after a passage visit, as a share of that visit's last tempo. */
const dropsOf = (rows: { bars: string; tempo: number; chal?: boolean }[]): number[] => {
  const out: number[] = [];
  for (let i = 1; i < rows.length; i++) if (rows[i].bars === '1-64' && !rows[i].chal && rows[i - 1].bars !== '1-64') out.push(rows[i].tempo / rows[i - 1].tempo);
  return out;
};

describe('replay: the owner’s Minuet on 12-12 (all bars open, whole runs ♩99 → ♩122)', () => {
  const { rows, plan0, events, plan: endPlan } = replay();
  if (PRINT) console.table(rows);

  it('owner 2026-12-13 (the one-performance rule): no clean whole run at ♩140 yet (best ♩122), so not learned; one run left', () => {
    expect(endPlan.done).toBe(false);
    const s = pieceStageSummary(minuet, endPlan);
    expect([s.stage, s.runsLeft, s.cur]).toEqual(['tempo', 1, 122]);
    expect(s.cond.en).toBe('one clean run of the whole piece at ♩140');
  });

  it('every part was open before the session: there were no new bars left to add', () => {
    expect(plan0.bps!.opened).toBe(plan0.bps!.units.length);
    expect(plan0.chunks.filter((c) => c.kind === 'chunk').every((c) => c.status !== 'locked')).toBe(true);
  });

  it('the condition line is the tempo line all session, and names the phase and the distance (F4); no new bars', () => {
    for (const r of rows) expect(r.gate ?? '').not.toMatch(/New bars|More new bars/);
    expect(rows.some((r) => /tempo up/.test(r.gate ?? ''))).toBe(true);
    // F4 (owner 2026-12-12): every take's line says the phase and how far the whole piece is from the target, one line
    for (const r of rows) expect(r.gate ?? '').toMatch(/^All bars in · whole piece ⁦♩\d+⁩ of ⁦♩140⁩ · tempo up/);
    expect(rows[rows.length - 1].gate).toContain('whole piece ⁦♩113⁩ of ⁦♩140⁩ · tempo up: the next run at ⁦♩122⁩');
    const kinds = new Set(events.flat().map((e) => e.k));
    expect(kinds.has('newChunk')).toBe(false);
  });

  it('F3: "every bar is in" is said at most once, and only with a take that IS the whole piece (owner 2026-12-21), kept with the plan', () => {
    // (the replay forces the real takes, so the scheduler's own next take is a passage after each: nothing to announce)
    const at = events.map((e, i) => (e.some((x) => x.k === 'allOpen') ? i : -1)).filter((i) => i >= 0);
    expect(at).toEqual([]);
    // (persisted: the stored plan, through JSON, keeps whether it was said; said once, the next session never says it again)
    const stored = JSON.parse(JSON.stringify(endPlan)) as PlanState;
    const nx = nextSession(stored);
    const said = nx.events.flat().filter((e) => e.k === 'allOpen');
    expect(said.length).toBeLessThanOrEqual(1);
    const again = nextSession(JSON.parse(JSON.stringify({ ...endPlan, bps: { ...endPlan.bps!, allOpenSaid: true } })) as PlanState);
    expect(again.events.flat().some((e) => e.k === 'allOpen')).toBe(false);
  });

  it('F6: the next session\'s first whole run is the declared warm-up, the second goes straight back to ♩122', () => {
    const nx = nextSession(endPlan);
    expect(nx.runs.length).toBeGreaterThanOrEqual(2);
    expect(nx.runs[0].warm).toBe(122);
    expect(nx.runs[0].tempo).toBeLessThanOrEqual(Math.round(122 * 0.8));
    expect(nx.runs[1].warm).toBeUndefined();
    expect(nx.runs[1].tempo).toBe(122);
    if (PRINT) console.log('next session whole runs:', nx.runs.map((r) => `♩${r.tempo}${r.warm ? ' (warm-up)' : ''}`).join(', '), `after ${nx.takes} takes`);
  });

  it('the whole-piece runs never go down after a clean whole run (challenges aside)', () => {
    const whole = rows.filter((r) => r.bars === '1-64' && !r.chal);
    for (let i = 1; i < whole.length; i++) if (whole[i - 1].clean) expect(whole[i].tempo).toBeGreaterThanOrEqual(whole[i - 1].tempo);
  });

  it('the replay reproduces the coach’s whole-run asks: the first within 5 % of ♩99, then ♩113 and ♩122 exactly', () => {
    // (the opening is rebuilt from the log, so its first ask is near the app's, not equal; the ladder steps after it are)
    const runs = rows.filter((r) => r.bars === '1-64' && !r.chal);
    expect(Math.abs(runs[0].runAsk / runs[0].tempo - 1)).toBeLessThan(0.05);
    for (const r of runs.slice(1)) expect(r.runAsk).toBe(r.tempo);
    // the drop he felt (doc §3): the whole run after a passage visit, as a share of that visit's last tempo — today
    // 0.76, 0.93, 0.87 (printed; the proposed visit check, doc F2, would narrow it — no assertion pins it here)
    const drops = dropsOf(rows);
    if (PRINT) console.log('whole run ÷ the visit’s last tempo (as played):', drops.map((d) => d.toFixed(2)).join(', '));
    expect(drops.map((d) => d.toFixed(2))).toEqual(['0.76', '0.93', '0.87']);
  });

  it('F2: served with the visit check, every whole run after a passage is at most 15 % under it; the takes saved, the runs still rise', () => {
    const f2 = replayF2();
    if (PRINT) console.table(f2.rows);
    const drops = dropsOf(f2.rows);
    if (PRINT) console.log('F2: whole run ÷ the visit’s last tempo:', drops.map((d) => d.toFixed(2)).join(', '), '· visit takes saved:', f2.saved);
    expect(drops.length).toBeGreaterThanOrEqual(2);
    for (const d of drops) expect(d).toBeGreaterThanOrEqual(0.85);
    // the takes F2 saves: the climbs on bars that already wait on others
    expect(f2.saved).toBeGreaterThanOrEqual(3);
    // never held back: the whole runs never fall after a clean one, and the session ends at least where it did (♩122)
    const whole = f2.rows.filter((r) => r.whole && !r.chal);
    for (let i = 1; i < whole.length; i++) if (whole[i - 1].clean) expect(whole[i].tempo).toBeGreaterThanOrEqual(whole[i - 1].tempo);
    expect(whole[whole.length - 1].tempo).toBeGreaterThanOrEqual(122);
  });
});
