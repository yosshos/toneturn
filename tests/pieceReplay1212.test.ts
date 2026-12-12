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
function replay(): { rows: Row[]; plan0: PlanState; events: CoachEvent[][] } {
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
  return { rows, plan0, events };
}

describe('replay: the owner’s Minuet on 12-12 (all bars open, whole runs ♩99 → ♩122)', () => {
  const { rows, plan0, events } = replay();
  if (PRINT) console.table(rows);

  it('every part was open before the session: there were no new bars left to add', () => {
    expect(plan0.bps!.opened).toBe(plan0.bps!.units.length);
    expect(plan0.chunks.filter((c) => c.kind === 'chunk').every((c) => c.status !== 'locked')).toBe(true);
  });

  it('the condition line is the tempo line all session; no event says the bars are all learned', () => {
    for (const r of rows) expect(r.gate ?? '').not.toMatch(/New bars|More new bars/);
    expect(rows.some((r) => /Tempo up/.test(r.gate ?? ''))).toBe(true);
    // the gap (doc §4): nothing in the session names the phase change "every bar learned → the whole piece to tempo"
    const kinds = new Set(events.flat().map((e) => e.k));
    expect(kinds.has('newChunk')).toBe(false);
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
    const drops: number[] = [];
    for (let i = 1; i < rows.length; i++) if (rows[i].bars === '1-64' && rows[i - 1].bars !== '1-64') drops.push(rows[i].tempo / rows[i - 1].tempo);
    if (PRINT) console.log('whole run ÷ the visit’s last tempo:', drops.map((d) => d.toFixed(2)).join(', '));
  });
});
