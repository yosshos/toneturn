// The trouble spot (owner 2026-12-08, the Minuet in G, bars 46–47 by index), on the one practice loop (SPEC-PRACTICE-LOOP,
// piece/bps.ts §1.2): a spot is a visit of its own bars — untimed first when far under "almost" (or missed at the musical
// floor), narrowed to the failing bar and its entry after 2 misses, a stall (3 misses) zooms out to a run around it, the 2nd
// stall today halves the bars, the 3rd parks them till tomorrow's first visit. The trouble memory is derived from the log
// (troubleOf / troubleBars). A replay on his real 12-07 / 12-08 data, then one test per rule.
// (Retired with the classic coach, SPEC-PRACTICE-LOOP P5: the spot's SPOT_EXIT loop, its join-back steps, the away break,
// the burst and the fixed warm-up list — each test below names the loop's rule that replaced it.)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { floorOf, initPlan, nextTask, phraseEnds, planSeed, recordRep, recordSpotFree, skipSpotFree, startDay, troubleBars, troubleOf, type Chunk, type CoachEvent, type LegacyPlanFields, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { initFlow, practiseFirst } from '../src/engine/piece/stages';
import { notPlayed, phraseEndWindows } from '../src/engine/piece/take';
import { dayMinutes } from '../src/engine/piece/summary';
import { SPOT_LINES } from '../src/engine/drills/coachPhrases';
import { coachLine } from '../src/ui/Pieces';
import { barLabel } from '../src/engine/piece/toDrill';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSpot-2026-12-08.json', 'utf8')) as {
  target: number;
  order: string[];
  chunks: Chunk[];
  trouble: Record<number, { fails: number; clean: number; days: string[] }>;
  warm08: string[];
  log07: PlanState['log'];
  takes08: { at: string; chunk: string; from: number; to: number; tempo: number; acc: number; clean: boolean; wrongBars: Record<string, number> }[];
};
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
/** A take of bars from–to with these wrong notes per bar (accuracy from them, the judge's per-bar counts). */
function take(from: number, to: number, errs: Record<number, number> = {}, o: Partial<RepResult> = {}): RepResult {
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
  return { acc: n ? (n - e) / n : 1, timingOk: true, barNotes, barErrors, errorBar: worst ? Number(worst[0]) : null, ...o };
}
/** The plan as the owner's 12-08 session opened — stored by the classic coach (its warm-up list, its trouble memory),
 *  adopted by the loop as any stored plan is. */
function plan0812(): PlanState {
  const p = planSeed(minuet, { target: FIX.target }, '2026-12-08');
  const legacy = { ...p, chunks: FIX.chunks.map((c) => ({ ...c, recent: [...(c as Chunk & { recent: boolean[] }).recent] })), order: [...FIX.order], cursor: 'j0-47', trouble: JSON.parse(JSON.stringify(FIX.trouble)), warm: [...FIX.warm08], log: [...FIX.log07], totalUps: 59, troubleQueue: [] } as PlanState & LegacyPlanFields;
  return adoptBalanced(legacy, minuet, 'piece:lib:minuet-g-anh114');
}
/** A small plan of the minuet: chunks c0–c3 (bars 0–15) learned to ♩80 of ♩112, on the loop. */
function blockPlan(): PlanState {
  const s = planSeed(minuet, { target: 112 }, '2026-12-07');
  for (const c of s.chunks) if (c.to <= 15) Object.assign(c, { status: 'open', tempo: 80, best: 80 });
  clock = Date.UTC(2026, 11, 7, 7);
  return adoptBalanced(s, minuet, 'piece:t');
}
const kinds = (evs: CoachEvent[]) => evs.map((e) => e.k);
/** Bars 13–14 the learner cannot play yet: 3 + 2 wrong notes whenever a take covers them (the pair at < 70 %). */
const HARD = { 13: 3, 14: 2 };
const covers = (t: { from: number; to: number }, a: number, b: number) => t.from <= b && t.to >= a;
type Step = { t: Task; ev: CoachEvent[]; free?: boolean };
let clock = Date.UTC(2026, 11, 7, 7);
/** The loop, take by take: `errs` decides each take's wrong notes; untimed passes go clean. Stops before a task `stop` matches. */
function drive(s: PlanState, errs: (t: Task) => Record<number, number>, n: number, stop?: (t: Task, steps: Step[]) => boolean): { s: PlanState; steps: Step[] } {
  const steps: Step[] = [];
  for (let i = 0; i < n; i++) {
    const t = nextTask(s)!;
    if (stop?.(t, steps)) break;
    if (t.spot === 'free') {
      const r = recordSpotFree(s, { acc: 1 });
      steps.push({ t, ev: r.events, free: true });
      s = r.state;
      continue;
    }
    const r = recordRep(s, t, take(t.from, t.to, errs(t)), new Date((clock += 30_000)));
    steps.push({ t, ev: r.events });
    s = r.state;
  }
  return { s, steps };
}
const hardAt = (t: Task) => (covers(t, 13, 14) ? HARD : {});
/** On the block plan, bars 13–14 not yet playable: the loop until its first visit of bars 12–15 (the segment holding them,
 *  sent there by a run that broke in them). */
const toSpot = (): PlanState => {
  const r = drive(blockPlan(), hardAt, 30, (t) => !t.bps?.zoom && t.from === 12 && t.to === 15);
  expect(nextTask(r.s)).toMatchObject({ from: 12, to: 15 });
  return r.s;
};
const day = (d: string, h = 7) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00Z`);

describe('replay: the owner’s Minuet, 12-07 / 12-08 (bars 46–47 by index)', () => {
  it('the library score is his plan: 16 chunks of 4 bars, the A and B sections at bars 0, 16, 32, 48', () => {
    const p = initPlan(minuet, { target: 140 }, 'd');
    expect(p.chunks.map((c) => [c.id, c.from, c.to])).toEqual(FIX.chunks.filter((c) => FIX.order.includes(c.id)).map((c) => [c.id, c.from, c.to]));
    expect(p.sections).toContain(32);
  });

  // (c) the fixed warm-up list (c0, then the whole piece at ♩83) is retired: the loop's day opens on its weakest passage
  it('his 12-08 session opens on the spot (the passage holding bars 45–47), not on a whole-piece warm-up', () => {
    const s = startDay({ ...plan0812(), day: '2026-12-07' }, '2026-12-08', { now: day('2026-12-08', 5) });
    const t = nextTask(s)!;
    expect(t.to - t.from).toBeLessThan(8);
    expect(covers(t, 45, 47)).toBe(true);
    expect(t.tempo).toBeLessThan(FIX.target);
  });

  // (c) the spot's SPOT_EXIT loop and its join-back steps are retired: the loop's visit rules on his real wrong notes
  it('his 12-08 wrong notes replayed: the spot goes untimed first, then narrows / zooms out — never a whole run straight after a miss there', () => {
    const wrong = FIX.takes08[1].wrongBars;
    const s0 = startDay({ ...plan0812(), day: '2026-12-07' }, '2026-12-08', { now: day('2026-12-08', 5) });
    clock = day('2026-12-08', 5).getTime();
    // bars 45–47 as he played them at ♩83 (3–4 wrong notes each) whenever a take covers them; the rest clean
    const { steps } = drive(s0, (t) => Object.fromEntries(Object.entries(wrong).filter(([b]) => +b >= 45 && +b <= 47 && +b >= t.from && +b <= t.to)), 24);
    const i = steps.findIndex((x) => !x.free && !x.t.bps?.zoom && covers(x.t, 45, 47) && x.t.to - x.t.from < 8);
    expect(i).toBeGreaterThanOrEqual(0);
    // the first missed visit take there, far under "almost": the next take is the same bars without the click
    expect(steps[i].ev).toContainEqual(expect.objectContaining({ k: 'spotFree' }));
    expect(steps[i + 1]).toMatchObject({ free: true });
    // every miss on the spot is followed by the spot itself, an untimed pass, a narrower span or a run around it (a
    // zoom-out) — never the whole piece at once
    for (let k = 0; k < steps.length - 1; k++) {
      const x = steps[k];
      if (x.free || x.t.bps?.zoom || !covers(x.t, 45, 47) || x.t.to - x.t.from >= 8) continue;
      const n = steps[k + 1].t;
      if (!n.bps?.zoom) expect(n.to - n.from, JSON.stringify(n)).toBeLessThan(8);
    }
    expect(steps.some((x) => x.ev.some((e) => e.k === 'zoomOut' && e.from <= 45 && e.to >= 47))).toBe(true);
  });

  it('rule 5 on his data: the trouble memory derived from his 12-07 log names bar 46; the next day opens there', () => {
    const s = plan0812();
    const tr = troubleOf(s);
    expect(tr[46].fails).toBeGreaterThanOrEqual(2);
    expect(tr[46].clean).toBeLessThan(3);
    // one day of misses is not yet the cross-day memory (failed on two days)
    expect(troubleBars(s)).not.toContain(46);
    const d8 = startDay({ ...s, day: '2026-12-07' }, '2026-12-08', { now: day('2026-12-08', 5) });
    expect(covers(nextTask(d8)!, 46, 46)).toBe(true);
  });

  // (c) the burst is retired: its place is the announced challenge take, and a missed one is no miss anywhere
  it('the ♩140 takes: a take hardly played is no take, and a missed challenge never puts a bar in the trouble memory', () => {
    expect(notPlayed({ missing: 9, perNote: Array(10).fill({}) as never })).toBe(true);
    expect(notPlayed({ missing: 23, perNote: Array(26).fill({}) as never })).toBe(true);
    expect(notPlayed({ missing: 6, perNote: Array(10).fill({}) as never })).toBe(false);
    const s = plan0812();
    const before = troubleOf(s)[0];
    const miss = { at: '2026-12-08T05:10:00Z', chunk: 'c0', tempo: 140, acc: 0, clean: false, bar: 0, be: { 0: 6 }, from: 0, to: 3 };
    expect(troubleOf({ ...s, log: [...s.log, { ...miss, chal: true }] })[0]).toEqual(before);
    // (the same miss without the challenge mark is one)
    expect(troubleOf({ ...s, log: [...s.log, miss] })[0].fails).toBe((before?.fails ?? 0) + 1);
  });
});

describe('rule 1: a known spot (the trouble memory, derived from the log)', () => {
  it('bars failed on two days are trouble until clean 3 times since; one day of misses is not', () => {
    let { s } = drive(blockPlan(), hardAt, 30);
    expect(troubleOf(s)[13].fails).toBeGreaterThanOrEqual(2);
    expect(troubleBars(s)).toEqual([]);
    s = startDay(s, '2026-12-08', { now: day('2026-12-08') });
    clock = day('2026-12-08').getTime();
    s = drive(s, hardAt, 6).s;
    expect(troubleBars(s)).toEqual(expect.arrayContaining([13, 14]));
    // day 3: bars 13–14 come right — three clean takes over them retire the spot
    s = startDay(s, '2026-12-09', { now: day('2026-12-09') });
    clock = day('2026-12-09').getTime();
    const r = drive(s, () => ({}), 40, (_, st) => st.filter((x) => !x.free && covers(x.t, 13, 14)).length >= 3);
    expect(troubleOf(r.s)[13].clean).toBeGreaterThanOrEqual(3);
    expect(troubleBars(r.s)).toEqual([]);
  });
  // (c) the classic block's spot / focus / concentration rule is retired: the loop's estimates are per bar — the bars that
  // broke are the weakest, and the weakest passage is the next visit
  it('a run missed in bars 13–14: the next visit is the passage holding them, and no "slower" for the run', () => {
    const { s, steps } = drive(blockPlan(), () => ({}), 30, (t) => !!t.bps?.zoom && covers(t, 0, 15));
    const run = nextTask(s)!;
    expect(run.bps?.zoom).toBe(true);
    // (a 16-bar run with 5 wrong notes is still clean, "nearly"; this one broke: 10 wrong in bars 12–14)
    const r = recordRep(s, run, take(run.from, run.to, { 12: 2, 13: 4, 14: 4 }), new Date((clock += 30_000)));
    expect(r.state.log.at(-1)!.clean).toBe(false);
    expect(kinds(r.events)).not.toContain('slower');
    const n = nextTask(r.state)!;
    expect([n.from, n.to], JSON.stringify(steps.map((x) => [x.t.from, x.t.to]))).toEqual([12, 15]);
  });
  it('a clean run with its wrong notes in bars 13–14 sends the next visit there too (weakest first)', () => {
    const { s } = drive(blockPlan(), () => ({}), 30, (t) => !!t.bps?.zoom && covers(t, 0, 15));
    const run = nextTask(s)!;
    const r = recordRep(s, run, take(run.from, run.to, { 13: 2 }), new Date((clock += 30_000)));
    expect(r.state.log.at(-1)!.clean).toBe(true);
    const n = nextTask(r.state)!;
    expect(covers(n, 13, 13) && n.to - n.from < 4).toBe(true);
  });
});

describe('rule 2: untimed first when accuracy is low', () => {
  it('offered when the spot is far under "almost" (its worst pair under 70 %); not after a near miss', () => {
    const s = toSpot();
    const t = nextTask(s)!;
    const lo = recordRep(s, t, take(12, 15, HARD), new Date((clock += 30_000)));
    expect(lo.events).toContainEqual({ k: 'spotFree', from: 12, to: 15, acc: expect.any(Number) });
    expect(nextTask(lo.state)).toMatchObject({ from: 12, to: 15, spot: 'free' });
    const near = recordRep(s, t, take(12, 15, { 12: 1, 15: 1 }), new Date((clock += 30_000)));
    expect(near.state.log.at(-1)!.clean).toBe(false);
    expect(kinds(near.events)).not.toContain('spotFree');
    expect(nextTask(near.state)!.spot).toBeUndefined();
  });
  it('a near miss at the musical floor goes untimed too (no slower tempo below it)', () => {
    // the spot's visit, once it is asked at its floor (narrowed to bars 12–13 after two misses)
    const s0 = toSpot();
    const { s } = drive(s0, hardAt, 30, (t) => !t.bps?.zoom && t.spot !== 'free' && covers(t, 13, 13) && t.tempo <= floorOf(s0, t));
    const t = nextTask(s)!;
    expect(t.tempo).toBeLessThanOrEqual(floorOf(s, t));
    // a wrong note at each end — not far under "almost", yet a miss at the floor (the floor rule: untimed, never dropped)
    const r = recordRep(s, t, take(t.from, t.to, { [t.from]: 1, [t.to]: 1 }), new Date((clock += 30_000)));
    expect(r.state.log.at(-1)!.clean).toBe(false);
    expect(nextTask(r.state)).toMatchObject({ spot: 'free', from: t.from, to: t.to });
  });
  it('one tap skips it; untimed passes never touch the tempo; two clean passes give the timed take', () => {
    const s0 = toSpot();
    const s = recordRep(s0, nextTask(s0)!, take(12, 15, HARD), new Date((clock += 30_000))).state;
    const skipped = skipSpotFree(s).state;
    const timed = nextTask(skipped)!;
    expect(timed.spot).toBeUndefined();
    expect([timed.from, timed.to]).toEqual([12, 15]);
    let x = recordSpotFree(s, { acc: 0.6 }).state;
    expect(nextTask(x)).toMatchObject({ spot: 'free', from: 12, to: 15 });
    x = recordSpotFree(x, { acc: 1 }).state;
    const r = recordSpotFree(x, { acc: 1 });
    expect(r.events).toContainEqual({ k: 'spotTimed', tempo: timed.tempo });
    expect(nextTask(r.state)).toMatchObject({ from: 12, to: 15, tempo: timed.tempo });
    expect(nextTask(r.state)!.spot).toBeUndefined();
  });
  it('the untimed offer comes once per visit: after the passes, a far-under take stays timed', () => {
    const s0 = toSpot();
    let s = recordRep(s0, nextTask(s0)!, take(12, 15, HARD), new Date((clock += 30_000))).state;
    s = recordSpotFree(s, { acc: 1 }).state;
    s = recordSpotFree(s, { acc: 1 }).state;
    const r = recordRep(s, nextTask(s)!, take(12, 15, HARD), new Date((clock += 30_000)));
    expect(kinds(r.events)).not.toContain('spotFree');
    expect(nextTask(r.state)!.spot).toBeUndefined();
  });
});

// (c) the SPOT_EXIT loop up to the piece's tempo is retired: a visit climbs from its own climb point, never past the goal,
// and ends after spotExit (3) clean takes in a row or its cap
describe('rule 3: the visit', () => {
  it('clean takes climb, never past the target; 3 clean in a row end the visit', () => {
    const s = toSpot();
    const { steps } = drive(s, () => ({}), 3);
    const tempi = steps.map((x) => x.t.tempo);
    expect(steps.every((x) => x.t.from === 12 && x.t.to === 15)).toBe(true);
    for (let k = 1; k < tempi.length; k++) expect(tempi[k]).toBeGreaterThanOrEqual(tempi[k - 1]);
    expect(Math.max(...tempi)).toBeLessThanOrEqual(112);
    const after = drive(s, () => ({}), 3).s;
    const n = nextTask(after)!;
    expect(n.bps?.zoom || n.from !== 12 || n.to !== 15).toBe(true);
  });
  it('a miss never raises the ask', () => {
    const s = toSpot();
    const t = nextTask(s)!;
    const r = recordRep(s, t, take(12, 15, { 12: 1, 15: 1 }), new Date((clock += 30_000)));
    expect(r.state.log.at(-1)!.clean).toBe(false);
    expect(nextTask(r.state)!.tempo).toBeLessThanOrEqual(t.tempo);
  });
});

// (c) the join-back steps (39–47 → 32–47 → the block) are retired: the zoom-out — a run of the bars around the visit at a
// likely-success tempo — puts the spot back in context
describe('rule 4: back in context by a run around the spot', () => {
  it('after a stalled visit the next take is a run containing the spot (why "stall"), announced by its line', () => {
    const { steps } = drive(toSpot(), hardAt, 12, (_, st) => st.some((x) => x.t.bps?.why === 'stall'));
    const stallIdx = steps.findIndex((x) => x.ev.some((e) => e.k === 'zoomOut'));
    expect(stallIdx).toBeGreaterThanOrEqual(0);
    const z = steps[stallIdx].ev.find((e) => e.k === 'zoomOut') as Extract<CoachEvent, { k: 'zoomOut' }>;
    expect(z.from <= 13 && z.to >= 14).toBe(true);
    expect(z.to - z.from).toBeGreaterThan(3);
  });
});

describe('rule 5: the trouble memory carries across days', () => {
  it('a spot parked after three stalls opens the next session (the frustration ladder’s last rung: tomorrow first)', () => {
    let { s } = drive(toSpot(), hardAt, 60, (_, st) => st.some((x) => x.ev.some((e) => e.k === 'park' && covers(e, 13, 13))) && st.filter((x) => x.t.bps?.why === 'stall').length >= 3);
    s = startDay(s, '2026-12-08', { now: day('2026-12-08') });
    const t = nextTask(s)!;
    expect(covers(t, 13, 14)).toBe(true);
    expect(t.bps?.why).toBe('tomorrow');
  });
  it('“Practise these bars” (the player’s choice) comes before the coach’s spot', () => {
    let { s } = drive(blockPlan(), hardAt, 30);
    s = startDay(s, '2026-12-08', { now: day('2026-12-08') });
    const f = practiseFirst(s, initFlow(minuet, s), [3], []);
    const t = nextTask(f.plan)!;
    expect(t.bps?.why).toBe('chosen');
    expect(covers(t, 3, 3)).toBe(true);
    expect(covers(t, 13, 14)).toBe(false);
  });
});

// (c) the away break (SPOT_STALL misses → SPOT_AWAY takes elsewhere → back) is retired: the frustration ladder
// (owner 2026-12-11, the floor rule: a spot that sinks to its musical floor goes untimed, never dropped; the stall ladder
// above the floor — stall → narrow next → park — is the frustration ladder's, tests/practiceLoopP8.test.ts)
describe('rule 6: a stalled spot — narrower, untimed at the floor, then a run around it and parked', () => {
  it('2 misses narrow to the failing bar and its entry; missed at the floor → untimed; missed there again → a run around it, parked', () => {
    const { s, steps } = drive(toSpot(), hardAt, 60, (_, st) => st.some((x) => x.t.bps?.why === 'stall'));
    const spot = steps.filter((x) => !x.free && !x.t.bps?.zoom && covers(x.t, 13, 13));
    // the first visit: 12–15 until two misses, then bars 12–13 (bar 13 has the most wrong notes, bar 12 its entry)
    expect(spot.some((x) => x.t.from === 12 && x.t.to === 13)).toBe(true);
    // the narrowed spot missed at its floor: an untimed pass of it next (clean here), then in time again at the floor
    const i = steps.findIndex((x) => !x.free && !x.t.bps?.zoom && x.t.from === 12 && x.t.to === 13 && x.t.tempo <= floorOf(s, x.t));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(steps[i + 1]).toMatchObject({ free: true, t: { from: 12, to: 13 } });
    expect(steps[i + 2].free).toBeFalsy();
    expect([steps[i + 2].t.from, steps[i + 2].t.to]).toEqual([12, 13]);
    expect(steps[i + 2].t.tempo).toBeLessThanOrEqual(floorOf(s, steps[i + 2].t));
    // missed there again: a run around it now (why "stall"), the spot parked — not visited again today
    expect(kinds(steps[i + 2].ev)).toContain('zoomOut');
    expect(steps[i + 3].t.bps).toMatchObject({ zoom: true, why: 'stall' });
    expect(covers(steps[i + 3].t, 12, 13)).toBe(true);
    const end = drive(s, () => ({}), 12).steps;
    expect(end.filter((x) => !x.t.bps?.zoom && x.t.to - x.t.from < 4 && covers(x.t, 13, 13)).length).toBe(0);
  });
});

describe('rule 7: one short diagnostic line per move (coachPhrases SPOT_LINES and the loop’s lines), both languages', () => {
  const s = blockPlan();
  const evs: CoachEvent[] = [
    { k: 'spotFree', from: 12, to: 15, acc: 0.55 },
    { k: 'spotTimed', tempo: 68 },
    { k: 'zoomOut', from: 8, to: 15, tempo: 72 },
    { k: 'park', from: 12, to: 15, nextFrom: 0, nextTo: 3 },
  ];
  it('every move has its line, short, with no raw token', () => {
    for (const e of evs)
      for (const lang of ['en', 'he'] as const) {
        const l = coachLine([e], lang, minuet, s, 0);
        expect(l, `${e.k} ${lang}`).toBeTruthy();
        expect(l!.length, l!).toBeLessThanOrEqual(72);
        expect(l).not.toMatch(/undefined|NaN|null/);
      }
    // diagnostic: what was played there
    expect(coachLine([evs[0]], 'en', minuet, s)).toMatch(/55% right/);
    expect(SPOT_LINES.timed(68).he).toMatch(/68/);
  });
});

describe('the piece’s minutes per day follow its credited days (2026-12-08: 0 stored after 17 minutes)', () => {
  it('never a 0, right as soon as a take is credited, never lower than what was booked', () => {
    expect(dayMinutes({ '2026-12-08': 0, '2026-12-07': 19 }, { '2026-12-08': { ms: 1_009_210, clean: 9 }, '2026-12-07': { ms: 1_136_287, clean: 17 } })).toEqual({ '2026-12-07': 19, '2026-12-08': 17 });
    expect(dayMinutes({}, { d: { ms: 20_000, clean: 0 } })).toEqual({ d: 1 });
    expect(dayMinutes({ d: 0 }, {})).toEqual({});
  });
});

describe('coordinator 2026-12-08: phrase ends, the screen\'s bar numbers, the spot\'s own ask', () => {
  // (c) phraseEndOf (the spot loop's end) is retired with the loop; the score's phrase ends still shape the take's judge
  it('phrase ends come from the score’s slurs (each slur’s last bar; a slur over a whole passage is no phrase) and reach the judge', () => {
    const sl = { ...minuet, notes: minuet.notes.map((n) => (n.bar >= 12 && n.bar <= 14 ? { ...n, slur: 1 } : n.bar <= 15 ? n : { ...n, slur: 2 })) };
    expect(phraseEnds(sl)).toEqual([14]);
    const p = initPlan(sl, { target: 112 }, 'd');
    expect(p.phraseEnds).toEqual([14]);
    expect(initPlan(minuet, { target: 112 }, 'd').phraseEnds).toBeUndefined();
    // (bar 14's close joins the section's last bar, 15)
    expect(phraseEndWindows(sl, p, 12, 15).length).toBe(phraseEndWindows(minuet, initPlan(minuet, { target: 112 }, 'd'), 12, 15).length + 1);
  });
  it('coach lines name the bars as the score shows them (his bars 45–47 by index are 30–32 on the page)', () => {
    const s = plan0812();
    const ev: CoachEvent = { k: 'spotFree', from: 45, to: 47, acc: 0.6 };
    for (const lang of ['en', 'he'] as const) {
      const l = coachLine([ev], lang, minuet, s)!;
      expect(l.toLowerCase()).toContain(barLabel(minuet, 45, 47, lang).toLowerCase());
      expect(l).not.toMatch(/\b4[5-7]\b/);
    }
    expect(barLabel(minuet, 45, 47, 'en')).toMatch(/30.32/);
  });
  // (c) spotGoal (the classic spot's own target on the screen) is retired: the take screen shows the visit's own ask
  it('a spot visit asks its own climb point, under the piece’s final goal', () => {
    const s = toSpot();
    const t = nextTask(s)!;
    expect(t.tempo).toBeLessThan(s.target);
    expect(s.target).toBe(112);
  });
});

