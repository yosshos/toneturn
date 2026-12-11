// SPEC-PRACTICE-LOOP P5, the migration proof: the classic piece coach is gone, so every plan a learner has stored must load
// onto the one loop (balanced.ts adoptBalanced, migrate-on-read) and play on through the app's entry points (startDay →
// nextTask → recordRep / recordSpotFree). Four stored shapes of the classic coach: a fresh plan, a plan mid-chunk (its
// session fields set: a bar loop, a focus, a burst, a warm-up queue, a trouble queue and memory, the step counters), a
// learned (done) plan with its stored full-run days, and a backward-chaining plan. Each: no classic field survives, the
// stored history is kept, the read is idempotent (a JSON round trip reads back as it is), and 40 takes play on the loop.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { fullRunsOf, LEGACY_PLAN_KEYS, nextTask, planSeed, recordRep, recordSpotFree, reviewDue, startDay, type Chunk, type LegacyPlanFields, type PlanState, type RepLog } from '../src/engine/piece/coach';
import { adoptBalanced, hasClassic, isBalanced } from '../src/engine/piece/balanced';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const SPOT = JSON.parse(readFileSync('tests/fixtures/minuetSpot-2026-12-08.json', 'utf8')) as { target: number; order: string[]; chunks: Chunk[]; trouble: LegacyPlanFields['trouble']; warm08: string[]; log07: RepLog[] };
type Stored = PlanState & LegacyPlanFields;
const json = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const T = SPOT.target;
const END = minuet.bars.length - 1;
/** The classic coach's per-chunk and per-plan fields, as it stored them. */
const classicFields = (s: PlanState, cursor: string): Stored => ({ ...s, chunks: s.chunks.map((c) => ({ ...c, recent: [true, false], fails: 1, downs: 0 }) as Chunk), cursor, upsInRow: 1, repsOnCursor: 2, totalUps: 7, loop: null, burst: null, focus: null, warm: [], troubleQueue: [], fullRuns: [] });

/** 40 takes through the entry points: every take a scheduler take, clean but the first of every fifth. */
function playOn(s0: PlanState, at0: string): { s: PlanState; takes: number; bad: string[] } {
  let s = startDay(s0, at0.slice(0, 10), { now: new Date(at0) });
  const bad: string[] = [];
  let clock = Date.parse(at0);
  let takes = 0;
  for (let i = 0; i < 40; i++) {
    const t = nextTask(s);
    if (!t) break;
    if (!t.bps) bad.push(`take ${i}: not the loop's`);
    if (t.to > END || t.from < 0 || t.from > t.to) bad.push(`take ${i}: bars ${t.from}–${t.to}`);
    clock += 30_000;
    if (t.spot === 'free') {
      s = recordSpotFree(s, { acc: 1 }).state;
      continue;
    }
    const barNotes: Record<number, number> = {};
    for (let b = t.from; b <= t.to; b++) barNotes[b] = minuet.notes.filter((n) => n.bar === b).length || 1;
    const miss = i % 5 === 0;
    const res = { acc: miss ? 0.8 : 1, timingOk: true, barNotes, barErrors: miss ? { [t.from]: barNotes[t.from] } : {}, errorBar: miss ? t.from : null };
    s = recordRep(s, t, res, new Date(clock)).state;
    takes++;
    if (hasClassic(s)) bad.push(`take ${i}: a classic field came back`);
  }
  return { s, takes, bad };
}

describe('P5 migration proof: stored classic plans load onto the one loop and play on', () => {
  it('fresh (no take yet, no scheduler state): adopted, the first unit open, plays on', () => {
    const raw = json(classicFields(planSeed(minuet, { target: T }, '2026-12-08'), 'c0'));
    expect(raw.bps).toBeUndefined();
    expect(hasClassic(raw)).toBe(true);
    const s = adoptBalanced(raw, minuet, 'piece:m');
    expect(isBalanced(s)).toBe(true);
    expect(hasClassic(s)).toBe(false);
    expect(s.bps!.opened).toBe(1);
    const again = json(s);
    expect(adoptBalanced(again, minuet, 'piece:m')).toBe(again);
    const r = playOn(s, '2026-12-10T10:00:00Z');
    expect(r.bad).toEqual([]);
    expect(r.takes).toBeGreaterThanOrEqual(30);
  });

  it('mid-chunk (the owner’s 12-08 plan: a warm-up queue, a trouble queue, a bar loop, his trouble memory): adopted with its history and bests, plays on', () => {
    const p0 = planSeed(minuet, { target: T }, '2026-12-08');
    const raw: Stored = json({ ...classicFields({ ...p0, chunks: SPOT.chunks, order: SPOT.order, log: SPOT.log07 }, 'j0-47'), trouble: SPOT.trouble, warm: SPOT.warm08, troubleQueue: [12], loop: { chunk: SPOT.order[0], bar: 2, tempo: 80, clean: 1 }, burst: { chunk: SPOT.order[1] } });
    const s = adoptBalanced(raw, minuet, 'piece:m');
    expect(hasClassic(s)).toBe(false);
    expect(LEGACY_PLAN_KEYS.filter((k) => k in s)).toEqual([]);
    expect(s.log).toEqual(raw.log);
    // the units the classic coach had opened are open; the bests it reached are evidence (an estimate above the entry)
    const openBefore = raw.order.filter((id) => raw.chunks.find((c) => c.id === id)!.status !== 'locked').length;
    expect(s.bps!.opened).toBeGreaterThanOrEqual(Math.min(openBefore, s.bps!.units.length));
    expect(s.bps!.est.some((e) => e.t >= 0)).toBe(true);
    const again = json(s);
    expect(adoptBalanced(again, minuet, 'piece:m')).toBe(again);
    const r = playOn(s, '2026-12-10T10:00:00Z');
    expect(r.bad).toEqual([]);
    expect(r.takes).toBeGreaterThanOrEqual(30);
  });

  it('learned (done, its full-run days stored): the days move onto their logged runs, the review state plays its run on its day', () => {
    const p0 = planSeed(minuet, { target: T }, '2026-11-20');
    const run = (d: string): RepLog => ({ at: `${d}T10:00:00.000Z`, chunk: `j0-${END}`, tempo: T, acc: 1, clean: true, from: 0, to: END });
    const log = [...SPOT.log07.slice(0, 20), run('2026-12-01'), run('2026-12-02')];
    const raw: Stored = json({ ...classicFields({ ...p0, chunks: p0.chunks.map((c) => ({ ...c, status: 'done', best: T, tempo: T })), log, done: true, maint: { step: 1, due: '2026-12-05', runs: 1 } }, 'c0'), fullRuns: ['2026-12-01', '2026-12-02'] });
    expect(fullRunsOf(raw)).toEqual([]);
    const s = adoptBalanced(raw, minuet, 'piece:m');
    expect(hasClassic(s)).toBe(false);
    expect(s.done).toBe(true);
    expect(s.bps).toBeDefined();
    // the stored days are now the log's own whole-run checks; nothing else in the history changed
    expect(fullRunsOf(s)).toEqual(['2026-12-01', '2026-12-02']);
    expect(s.log.map(({ full: _f, ...x }) => x)).toEqual(raw.log);
    const again = json(s);
    expect(adoptBalanced(again, minuet, 'piece:m')).toBe(again);
    expect(reviewDue(s, '2026-12-10')).toBe(true);
    const d = startDay(s, '2026-12-10', { now: new Date('2026-12-10T10:00:00Z') });
    const t = nextTask(d)!;
    expect(t).toMatchObject({ kind: 'review', from: 0, to: END, tempo: T, bps: { why: 'review', branch: 'N6' } });
    const r = recordRep(d, t, { acc: 1, timingOk: true }, new Date('2026-12-10T10:03:00Z'));
    expect(r.events).toContainEqual({ k: 'reviewRun', clean: true, days: 7 });
    expect(r.state.maint).toMatchObject({ step: 2 });
    expect(nextTask(r.state)).toBeNull();
  });

  it('backward chaining (the last two units opened, their takes logged): the mirror of the piece, opening from the end, plays on', () => {
    const p0 = planSeed(minuet, { target: T, backward: true }, '2026-12-08');
    const last = p0.order.slice(0, 2);
    const chunks = p0.chunks.map((c) => (last.includes(c.id) ? { ...c, status: 'open' as const, best: 80, tempo: 80 } : c));
    const c0 = chunks.find((c) => c.id === last[0])!;
    const log: RepLog[] = [70, 74, 78, 80].map((tempo, i) => ({ at: `2026-12-08T10:0${i}:00.000Z`, chunk: c0.id, tempo, acc: 1, clean: true, from: c0.from, to: c0.to }));
    const raw = json({ ...classicFields({ ...p0, chunks, log }, last[0]) });
    const s = adoptBalanced(raw, minuet, 'piece:m');
    expect(hasClassic(s)).toBe(false);
    expect(s.backward).toBe(true);
    expect(s.bps!.rev).toBe(true);
    expect(s.bps!.opened).toBe(2);
    const t0 = nextTask(startDay(s, '2026-12-10', { now: new Date('2026-12-10T10:00:00Z') }))!;
    const lo = Math.min(...last.map((id) => chunks.find((c) => c.id === id)!.from));
    expect(t0.from).toBeGreaterThanOrEqual(lo - 1);
    const again = json(s);
    expect(adoptBalanced(again, minuet, 'piece:m')).toBe(again);
    const r = playOn(s, '2026-12-10T10:00:00Z');
    expect(r.bad).toEqual([]);
    expect(r.takes).toBeGreaterThanOrEqual(30);
  });
});
