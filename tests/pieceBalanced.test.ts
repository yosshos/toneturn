// The Balanced Piece Spiral in the piece coach (owner 2026-12-08; .claude/docs-src/pedagogy/balanced-piece-practice.md):
// the shared estimators, nextVisit, the replay of the owner's 12-08 Minuet session, per-bar errors on every take, and the
// simulation (B ≥ A on mastery, ≤ A on frustration; the learner rate closes the fast learner's gap).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, nextTask, recordRep, recordSpotFree, skipSpotFree, startDay, type Chunk, type PlanState, type RepResult, planSeed, type LegacyPlanFields } from '../src/engine/piece/coach';
import { adoptBalanced, balancedDefer, balancedView, drainRateEvents, isBalanced } from '../src/engine/piece/balanced';
import { decayEst, gradeOf, lcb, newEst, observeEst, passageP, EST_DEFAULT } from '../src/engine/mastery/tempoEstimate';
import { addRateEvent, coldGainEvent, emptyRate, paceKnobs, paceTarget, rateEstimate, stepPace, PACE_MAX, PACE_MIN, type RateRecord } from '../src/engine/mastery/learnerRate';
import { nextVisit, type VisitCand } from '../src/engine/drills/select';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSpot-2026-12-08.json', 'utf8')) as {
  target: number;
  order: string[];
  chunks: Chunk[];
  trouble: LegacyPlanFields['trouble'];
  warm08: string[];
  log07: PlanState['log'];
  takes08: { at: string; chunk: string; from: number; to: number; tempo: number; acc: number; clean: boolean; wrongBars: Record<string, number> }[];
};
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
function take(from: number, to: number, errs: Record<number, number> = {}): RepResult {
  const barNotes: Record<number, number> = {};
  const barErrors: Record<number, number> = {};
  let n = 0;
  let e = 0;
  for (let b = from; b <= to; b++) {
    barNotes[b] = notesOf(b);
    n += barNotes[b];
    if (errs[b]) {
      barErrors[b] = errs[b];
      e += errs[b];
    }
  }
  const worst = Object.entries(barErrors).sort((a, b) => b[1] - a[1])[0];
  return { acc: n ? (n - e) / n : 1, timingOk: true, barNotes, barErrors, errorBar: worst ? Number(worst[0]) : null };
}
/** The plan as the classic coach left it on 12-07 (the fixture's start of 12-08, the day before). */
function plan07(): PlanState & LegacyPlanFields {
  const p = planSeed(minuet, { target: FIX.target }, '2026-12-07');
  return { ...p, chunks: FIX.chunks.map((c) => ({ ...c })), order: [...FIX.order], cursor: 'j0-47', trouble: JSON.parse(JSON.stringify(FIX.trouble)), warm: [], log: [...FIX.log07], totalUps: 59, troubleQueue: [] };
}

describe('the shared tempo estimator', () => {
  it('a clean take lifts every covered bar; a miss in one bar lowers only that bar', () => {
    const es = [newEst(Math.log(0.6)), newEst(Math.log(0.6)), newEst(Math.log(0.6))];
    const u = Math.log(0.6);
    for (const e of es) observeEst(e, u, 1, 0);
    expect(es.every((e) => e.mu > Math.log(0.6))).toBe(true);
    const before = es.map((e) => e.mu);
    observeEst(es[1], u, gradeOf(0.6), 0);
    expect(es[1].mu).toBeLessThan(before[1]);
    expect(es[0].mu).toBe(before[0]);
  });
  it('graded success: 0 at 80 % right, 1 at 95 %, halved for timing', () => {
    expect(gradeOf(0.8)).toBe(0);
    expect(gradeOf(0.95)).toBeCloseTo(1);
    expect(gradeOf(1, false)).toBe(0.5);
  });
  it('process noise keeps the variance from collapsing; forgetting lowers μ and widens v between days', () => {
    const e = newEst(-0.3);
    for (let i = 0; i < 200; i++) observeEst(e, -0.3, 1, 0);
    expect(e.v).toBeGreaterThan(0.0005);
    const mu = e.mu;
    const v = e.v;
    decayEst(e, 7);
    expect(e.mu).toBeLessThan(mu);
    expect(e.v).toBeGreaterThan(v);
    expect(e.cold).toBe(true);
    // the cold take grows the stability on a clean
    const S = e.S;
    observeEst(e, e.mu - 0.2, 1, 7);
    expect(e.S).toBeGreaterThan(S);
  });
  it('a passage is its weakest bar: the lower bound and the prediction are minima', () => {
    const es = [newEst(-0.1, 0.01), newEst(-0.4, 0.01)];
    expect(lcb(es[1])).toBeCloseTo(-0.5);
    expect(passageP(es, -0.4, EST_DEFAULT.w)).toBeCloseTo(0.5);
  });
});

describe('the shared learner-rate estimator', () => {
  const ev = (item: string, day: string, z: number) => ({ item, day, z });
  it('no pace before enough evidence (3 days, 2 elements); shrunk to the prior', () => {
    let r: RateRecord = emptyRate('piece');
    for (let i = 0; i < 5; i++) r = addRateEvent(r, ev('a', `2026-12-0${i + 1}`, 0.8));
    expect(rateEstimate(r, '2026-12-08').ready).toBe(false);
    expect(paceTarget(rateEstimate(r, '2026-12-08'))).toBe(1);
    r = addRateEvent(r, ev('b', '2026-12-06', 0.8));
    const e = rateEstimate(r, '2026-12-08');
    expect(e.ready).toBe(true);
    expect(e.z).toBeGreaterThan(0);
    expect(e.z).toBeLessThan(0.8);
  });
  it('the pace is clamped 0.67–1.28; down at once, up as far as the shrunk estimate supports (no weekly cap)', () => {
    let r: RateRecord = emptyRate('piece');
    for (let i = 0; i < 40; i++) r = addRateEvent(r, ev(i % 2 ? 'a' : 'b', `2026-11-${10 + (i % 20)}`, 1.5));
    expect(paceTarget(rateEstimate(r, '2026-12-01'))).toBeCloseTo(PACE_MAX);
    r = stepPace(r, '2026-12-01');
    expect(r.applied).toBeCloseTo(PACE_MAX);
    // a few events move the shrunk estimate only a little: the confidence is the shrinkage
    let few: RateRecord = emptyRate('piece');
    for (const [it, d] of [['a', '2026-11-10'], ['b', '2026-11-11'], ['a', '2026-11-12']] as const) few = addRateEvent(few, ev(it, d, 0.3));
    few = stepPace(few, '2026-11-12');
    expect(few.applied).toBeGreaterThan(1);
    expect(few.applied).toBeLessThan(1.15);
    let s: RateRecord = emptyRate('piece');
    for (let i = 0; i < 40; i++) s = addRateEvent(s, ev(i % 2 ? 'a' : 'b', `2026-11-${10 + (i % 20)}`, -1.5));
    s = stepPace(s, '2026-12-01');
    expect(s.applied).toBeCloseTo(PACE_MIN);
  });
  it('the cold-pair event: faster than the expected curve is positive, slower negative, same day nothing', () => {
    const fast = coldGainEvent('x', { u: -0.4, day: '2026-12-01' }, { u: -0.25, day: '2026-12-02' }, 5)!;
    const slow = coldGainEvent('x', { u: -0.4, day: '2026-12-01' }, { u: -0.39, day: '2026-12-02' }, 5)!;
    expect(fast.z).toBeGreaterThan(0);
    expect(slow.z).toBeLessThan(0);
    expect(coldGainEvent('x', { u: -0.4, day: '2026-12-01' }, { u: -0.3, day: '2026-12-01' }, 5)).toBeNull();
  });
  it('the pace moves structure only, and not at all at or below 1', () => {
    const base = paceKnobs(1);
    expect(paceKnobs(0.7)).toEqual(base);
    const f = paceKnobs(1.25);
    expect(f.visitTakes).toBeLessThan(base.visitTakes);
    expect(f.newMax).toBeGreaterThan(base.newMax);
    expect(f.pClimb).toBeLessThan(base.pClimb);
    expect(f.pClimb).toBeGreaterThanOrEqual(0.62);
    expect(f.openShift).toBeLessThan(0);
  });
});

describe('nextVisit (the one selection engine, within a session)', () => {
  const c = (id: string, gap: number, o: Partial<VisitCand> = {}): VisitCand => ({ id, order: Number(id.slice(1)), gap, last: '2026-12-07', week: 2, ready: true, ...o });
  it('most need first; never the visit just left (unless mid-streak); parked waits; must first', () => {
    const cs = [c('U0', 0.2), c('U1', 0.8), c('U2', 0.5)];
    expect(nextVisit(cs, '', '2026-12-08')).toBe('U1');
    expect(nextVisit(cs, 'U1', '2026-12-08')).toBe('U2');
    expect(nextVisit(cs.map((x) => (x.id === 'U1' ? { ...x, midStreak: true } : x)), 'U1', '2026-12-08')).toBe('U1');
    expect(nextVisit(cs.map((x) => (x.id === 'U1' ? { ...x, parked: true } : x)), '', '2026-12-08')).toBe('U2');
    expect(nextVisit(cs.map((x) => (x.id === 'U0' ? { ...x, must: true } : x)), '', '2026-12-08')).toBe('U0');
    // spacing: a segment not visited for many takes gains
    expect(nextVisit([c('U0', 0.5, { since: 30 }), c('U1', 0.6, { since: 0 })], '', '2026-12-08')).toBe('U0');
  });
});

describe('replay: the owner’s Minuet on 12-08 under the balanced scheduler', () => {
  it('the classic plan is adopted as it is: the same chunks and ids, its bests seeded, no warm-up list', () => {
    const p0 = plan07();
    const s = adoptBalanced(p0, minuet, 'piece:minuet');
    expect(isBalanced(s)).toBe(true);
    expect(s.chunks.map((c) => c.id)).toEqual(p0.chunks.map((c) => c.id));
    // the 12 units he opened hold every written bar (A and B, each played twice): the 2nd pass of B (units 12–15) opens
    // with them, it is no new material (owner 2026-12-09)
    expect(s.bps!.opened).toBe(16);
    expect('warm' in s).toBe(false);
    // the weakest bars are his trouble bars
    const v = balancedView(s)!;
    const weakest = v.heat.map((h, b) => ({ b, h: h.share })).filter((x) => x.b < 48).sort((a, z) => a.h - z.h).slice(0, 3).map((x) => x.b);
    expect(weakest.some((b) => b >= 44 && b <= 47)).toBe(true);
  });

  it('12-08 opens straight on bars 44–47 (the cold take there), and the whole-piece tempo never drops for a miss in them', () => {
    let s = startDay(adoptBalanced(plan07(), minuet, 'piece:minuet'), '2026-12-08');
    const first = nextTask(s)!;
    expect(first.from).toBeGreaterThanOrEqual(43);
    expect(first.to).toBe(47);
    expect(first.bps?.why).toBe('cold');
    // the player of 12-08: bars 44–47 clean up to ♩72 (his loop), the rest clean up to ♩90 in context; a miss there puts
    // his real wrong notes in bars 46–47
    let skill = 72;
    const moves: string[] = [];
    const whole: number[] = [];
    let firstZoom = -1;
    for (let i = 0; i < 40; i++) {
      const t = nextTask(s)!;
      if (t.spot === 'free') {
        moves.push(`untimed ${t.from}-${t.to}`);
        s = recordSpotFree(s, { acc: 1 }).state;
        skill += 2;
        continue;
      }
      const hard = t.from <= 47 && t.to >= 46;
      const ok = hard ? t.tempo <= skill : t.tempo <= 90;
      if (t.from === 0 && t.to >= 40) whole.push(t.tempo);
      if (t.bps?.zoom && firstZoom < 0) firstZoom = i;
      moves.push(`${t.bps?.zoom ? 'zoom' : t.kind} ${t.from}-${t.to} ♩${t.tempo} ${ok ? 'clean' : 'miss'}`);
      const mid = (t.from + t.to) >> 1;
      const errs = ok ? {} : hard ? { 46: 2, 47: 2 } : { [mid]: 2 };
      s = recordRep(s, t, take(t.from, t.to, errs), new Date(Date.parse('2026-12-08T05:00:00Z') + i * 20_000)).state;
      if (hard) skill += 1.5;
    }
    const log = moves.join('\n');
    if (process.env.BPS_DEBUG) console.log(log);
    // a zoom-out within the first visit's cap (≤ 6 takes)
    expect(firstZoom, log).toBeGreaterThan(0);
    expect(firstZoom, log).toBeLessThanOrEqual(6);
    // no grinding: never more than 6 takes in a row on bars 46–47 alone
    let run = 0;
    let longest = 0;
    for (const m of moves) {
      const [a, b] = m.split(' ')[1].split('-').map(Number);
      run = b - a + 1 <= 4 && a <= 47 && b >= 46 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    expect(longest, log).toBeLessThanOrEqual(6);
    // the whole piece is never offered at a falling tempo
    for (let k = 1; k < whole.length; k++) expect(whole[k], log).toBeGreaterThanOrEqual(whole[k - 1] - 1);
    // the hard bars got most of the visits
    expect(moves.filter((m) => /(4[3-7])-47/.test(m)).length, log).toBeGreaterThanOrEqual(5);
  });

  it('far under "almost" on the spot: an untimed pass is offered first (one tap skips it)', () => {
    let s = startDay(adoptBalanced(plan07(), minuet, 'piece:minuet'), '2026-12-08');
    const t = nextTask(s)!;
    // 60 % right in bars 46–47
    s = recordRep(s, t, take(t.from, t.to, { 46: 4, 47: 4 }), new Date('2026-12-08T05:00:00Z')).state;
    const n = nextTask(s)!;
    expect(n.spot).toBe('free');
    expect(n.from).toBeGreaterThanOrEqual(t.from);
    const skipped = skipSpotFree(s).state;
    expect(nextTask(skipped)!.spot).toBeUndefined();
  });

  it('"after one run": the coming visit waits for one run around it', () => {
    const s = startDay(adoptBalanced(plan07(), minuet, 'piece:minuet'), '2026-12-08');
    const t = nextTask(s)!;
    const d = balancedDefer(s);
    expect(d.ok).toBe(true);
    const z = nextTask(d.state)!;
    expect(z.bps?.zoom).toBe(true);
    expect(z.from).toBeLessThanOrEqual(t.from);
    expect(z.to).toBeGreaterThanOrEqual(t.to);
    expect(d.state.chunks.some((c) => c.id === z.chunk)).toBe(true);
  });

  it('every take stores its wrong notes per bar (local plan log; the plan syncs as a whole)', () => {
    const s = startDay(adoptBalanced(plan07(), minuet, 'piece:minuet'), '2026-12-08');
    const t = nextTask(s)!;
    const r = recordRep(s, t, take(t.from, t.to, { 46: 1, 47: 2 }), new Date('2026-12-08T05:00:00Z')).state;
    expect(r.log[r.log.length - 1].be).toEqual({ 46: 1, 47: 2 });
    const c = recordRep(s, t, take(t.from, t.to), new Date('2026-12-08T05:00:00Z')).state;
    expect(c.log[c.log.length - 1].be).toEqual({});
  });

  it('cold values over days give learner-rate events, drained once', () => {
    let s = adoptBalanced(initPlan(minuet, { target: 140 }, '2026-12-01'), minuet, 'piece:m');
    for (let d = 1; d <= 4; d++) {
      s = startDay(s, `2026-12-0${d}`);
      for (let i = 0; i < 12; i++) {
        const t = nextTask(s)!;
        s = t.spot === 'free' ? recordSpotFree(s, { acc: 1 }).state : recordRep(s, t, take(t.from, t.to), new Date(`2026-12-0${d}T10:00:00Z`)).state;
      }
    }
    const d = drainRateEvents(s);
    expect(d.events.length).toBeGreaterThan(0);
    expect(d.events[0].item.startsWith('piece:m:U')).toBe(true);
    expect(drainRateEvents(d.state).events).toEqual([]);
  });

  it('a done piece stays off the scheduler; a backward plan runs on it, mirrored (SPEC-PRACTICE-LOOP P5)', () => {
    const back = initPlan(minuet, { target: 140, backward: true }, '2026-12-08');
    const b = adoptBalanced(back, minuet);
    expect(isBalanced(b)).toBe(true);
    expect(b.bps!.rev).toBe(true);
    const done = { ...plan07(), done: true };
    expect(isBalanced(adoptBalanced(done, minuet))).toBe(false);
  });
});
