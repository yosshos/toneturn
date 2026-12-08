// The trouble spot (owner 2026-12-08, the Minuet in G, bars 46–47 by index): a known spot is worked on its own — the
// bars plus one entry bar, untimed first when far under "almost", a local loop up to the piece's own tempo with
// SPOT_EXIT clean in a row there, joined backwards in widening steps, the whole piece once as the final check — and the
// whole run's tempo is never lowered for a miss in it. A replay on his real 12-07 / 12-08 logs, then one test per rule.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, isTroubleBar, joinSteps, nextTask, recordRep, recordSpotFree, skipSpotFree, SPOT_EXIT, SPOT_STALL, SPOT_AWAY, startDay, BURST_FROM, phraseEndOf, phraseEnds, type CoachEvent, type PlanState, type RepResult, type Task, type Chunk } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet, practiseFirst } from '../src/engine/piece/stages';
import { notPlayed } from '../src/engine/piece/take';
import { dayMinutes } from '../src/engine/piece/summary';
import { SPOT_LINES } from '../src/engine/drills/coachPhrases';
import { coachLine, spotGoal } from '../src/ui/Pieces';
import { barLabel } from '../src/engine/piece/toDrill';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSpot-2026-12-08.json', 'utf8')) as {
  target: number;
  order: string[];
  chunks: Chunk[];
  trouble: PlanState['trouble'];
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
/** The plan as the owner's 12-08 session opened (the old coach: no spot yet, its warm-up list). */
function plan0812(): PlanState {
  const p = initPlan(minuet, { target: FIX.target }, '2026-12-08');
  return { ...p, chunks: FIX.chunks.map((c) => ({ ...c, recent: [...c.recent] })), order: [...FIX.order], cursor: 'j0-47', trouble: JSON.parse(JSON.stringify(FIX.trouble)), warm: [...FIX.warm08], log: [...FIX.log07], totalUps: 59, troubleQueue: [] };
}
const day = new Date('2026-12-08T05:00:00Z');
const kinds = (evs: CoachEvent[]) => evs.map((e) => e.k);
/** A block take (bars 0–15, 101 notes) that is a miss (94 %, "almost"), its errors in bars 13–14 (a known spot) — 82 % right there. */
const MISS = { 13: 2, 14: 2, 5: 1, 9: 1 };

describe('replay: the owner’s Minuet, 12-07 / 12-08 (bars 46–47 by index)', () => {
  it('the library score is his plan: 16 chunks of 4 bars, the A and B sections at bars 0, 16, 32, 48', () => {
    const p = initPlan(minuet, { target: 140 }, 'd');
    expect(p.chunks.map((c) => [c.id, c.from, c.to])).toEqual(FIX.chunks.filter((c) => FIX.order.includes(c.id)).map((c) => [c.id, c.from, c.to]));
    expect(p.sections).toContain(32);
  });

  it('after the first whole-run miss at bar 47: straight to bars 45–47, untimed first, the whole run’s tempo kept', () => {
    let s = plan0812();
    const [t1, t2] = FIX.takes08;
    // take 1, the warm-up of bars 0–3, clean
    let t = nextTask(s)!;
    expect(t).toMatchObject({ kind: 'warm', chunk: 'c0' });
    s = recordRep(s, t, take(t1.from, t1.to), new Date(t1.at)).state;
    // take 2, the whole piece at ♩83: 92 % right, the errors piled in bars 40–47 (his real wrong notes per bar)
    t = nextTask(s)!;
    expect(t).toMatchObject({ kind: 'warm', chunk: 'j0-47', from: 0, to: 47, tempo: 83 });
    const r = recordRep(s, t, take(0, 47, t2.wrongBars as unknown as Record<number, number>), new Date(t2.at));
    expect(r.events[0]).toMatchObject({ k: 'spot', lo: 46, hi: 47, from: 45, to: 47, free: true });
    s = r.state;
    // the whole run keeps its tempo (it was the warm-up's ♩83 of ♩87); no warm-up c1 in between
    expect(s.chunks.find((c) => c.id === 'j0-47')!.tempo).toBe(87);
    const n = nextTask(s)!;
    expect(n).toMatchObject({ kind: 'trouble', from: 45, to: 47, spot: 'free' });
    const ft = flowTask(s, meet(initFlow(minuet, s)), minuet);
    expect(ft).toMatchObject({ stage: 'rubato', pre: 'rubato' });
    expect(s.spot!.goal).toBe(87);
  });

  it('the whole session replayed: untimed, the loop up to ♩87 with 3 clean in a row, joins back 39–47 → 32–47, then the whole piece once — never a full run at a falling tempo', () => {
    let s = plan0812();
    const [t1, t2] = FIX.takes08;
    s = recordRep(s, nextTask(s)!, take(t1.from, t1.to), new Date(t1.at)).state;
    s = recordRep(s, nextTask(s)!, take(0, 47, t2.wrongBars as unknown as Record<number, number>), new Date(t2.at)).state;
    // the player: bars 45–47 clean up to `skill` (his 12-08 loop: clean at 67–72, misses at 76 and 84); every pass over
    // them is practice (untimed +2, timed +1.5 ♩); his misses there were 85–89 % right
    let skill = 72;
    const moves: string[] = [];
    const wholeTempi: number[] = [];
    let doneAt = -1;
    for (let i = 0; i < 60 && doneAt < 0; i++) {
      const t = nextTask(s)!;
      const ft = flowTask(s, meet(initFlow(minuet, s)), minuet);
      if (t.from === 0 && t.to === 47) wholeTempi.push(t.tempo);
      if (ft.pre) {
        moves.push(`untimed ${t.from}-${t.to}`);
        s = recordSpotFree(s, { acc: 1 }).state;
        skill += 2;
        continue;
      }
      const ok = t.tempo <= skill;
      moves.push(`${t.spot ?? t.kind} ${t.from}-${t.to} ♩${t.tempo} ${ok ? 'clean' : 'miss'}`);
      const r = recordRep(s, t, take(t.from, t.to, ok ? {} : { 46: 1, 47: 1 }), day);
      if (t.spot === 'loop' || t.spot === 'join') skill += 1.5;
      if (r.events.some((e) => e.k === 'spotDone')) doneAt = i;
      s = r.state;
    }
    expect(doneAt, moves.join('\n')).toBeGreaterThan(0);
    // untimed first (two clean passes), then the loop
    expect(moves.slice(0, 2)).toEqual(['untimed 45-47', 'untimed 45-47']);
    // never left on the first clean take at the exit tempo: SPOT_EXIT clean in a row at ♩87 right before the joins
    const firstJoin = moves.findIndex((m) => m.startsWith('join'));
    expect(moves.slice(firstJoin - SPOT_EXIT, firstJoin)).toEqual(Array(SPOT_EXIT).fill('loop 45-47 ♩87 clean'));
    // the joins backwards at ♩87, two clean each, narrowest first
    expect(moves.filter((m) => m.startsWith('join'))).toEqual(['join 39-47 ♩87 clean', 'join 39-47 ♩87 clean', 'join 32-47 ♩87 clean', 'join 32-47 ♩87 clean']);
    // no whole-piece run at all inside the spot; the final check is the whole piece, once, at ♩87 or more
    expect(wholeTempi).toEqual([]);
    const last = nextTask(s)!;
    expect(last).toMatchObject({ chunk: 'j0-47', from: 0, to: 47 });
    expect(last.tempo).toBeGreaterThanOrEqual(87);
    expect(s.spot ?? null).toBeNull();
  });

  it('rule 5 on his data: the next day opens on bars 45–47 (untimed) after the short warm-ups, not with a whole-piece warm-up', () => {
    const s0 = { ...plan0812(), day: '2026-12-07', warm: [] };
    const s = startDay(s0, '2026-12-08');
    // bar 47 was clean 4 times after its last 12-07 miss (retired, SPOT_RETIRE); bar 46 failed 9 times, clean once — the
    // loop runs on to the end of its phrase (the 4-bar group 44–47: the score has no slurs), never stopping mid-phrase
    expect(s.spot).toMatchObject({ lo: 46, hi: 46, from: 45, to: 47, stage: 'free' });
    expect(s.warm).not.toContain('j0-47');
    let x = s;
    while (x.warm.length) x = recordRep(x, nextTask(x)!, { acc: 1, timingOk: true }, day).state;
    expect(nextTask(x)).toMatchObject({ kind: 'trouble', from: 45, to: 47, spot: 'free' });
  });

  it('the ♩140 takes: no burst far under the target, and a burst never puts a bar in the trouble memory', () => {
    const s = plan0812();
    // a take hardly played (one note of ten, nine missing) is not a take
    expect(notPlayed({ missing: 9, perNote: Array(10).fill({}) as never })).toBe(true);
    expect(notPlayed({ missing: 23, perNote: Array(26).fill({}) as never })).toBe(true);
    expect(notPlayed({ missing: 6, perNote: Array(10).fill({}) as never })).toBe(false);
    // a burst take with a miss: bar 0 stays as it was
    const before = s.trouble![0];
    const r = recordRep(s, { chunk: 'j0-47', kind: 'burst', from: 0, to: 0, tempo: 140 }, { acc: 0, timingOk: true, errorBar: 0 }, day);
    expect(r.state.trouble![0]).toEqual(before);
    expect(BURST_FROM).toBeGreaterThan(0.63); // ♩88 of ♩140: no burst
  });
});

/** A small plan of the minuet: chunks c0–c3 learned, the joined block 0–15 open at ♩80, bars 13–14 a known spot. */
function blockPlan(o: { fails?: number; days?: string[] } = {}): PlanState {
  const s = initPlan(minuet, { target: 112 }, 'd2');
  for (const c of s.chunks) if (c.to <= 15) Object.assign(c, { status: 'open', tempo: 80, best: 80, cleans: 3 });
  s.chunks.push({ id: 'j0-15', kind: 'join', from: 0, to: 15, tempo: 80, status: 'open', recent: [], fails: 0, downs: 0, best: 80 });
  s.cursor = 'j0-15';
  s.trouble = { 13: { fails: o.fails ?? 2, clean: 0, days: o.days ?? ['d1'] }, 14: { fails: o.fails ?? 2, clean: 0, days: o.days ?? ['d1'] } };
  return s;
}
const runTo = (s: PlanState, pred: (t: Task) => boolean, res: (t: Task) => RepResult, n = 40): PlanState => {
  for (let i = 0; i < n; i++) {
    const t = nextTask(s)!;
    if (pred(t)) return s;
    s = recordRep(s, t, res(t), day).state;
  }
  throw new Error('not reached');
};

describe('rule 1: a known spot', () => {
  it('a bar failed in 2 takes (or on 2 days) is a spot until clean 3 times since', () => {
    const s = blockPlan();
    expect(isTroubleBar(s, 13)).toBe(true);
    expect(isTroubleBar({ ...s, trouble: { 13: { fails: 1, clean: 0, days: ['d1'] } } }, 13)).toBe(false);
    expect(isTroubleBar({ ...s, trouble: { 13: { fails: 1, clean: 0, days: ['d1', 'd2'] } } }, 13)).toBe(true);
    expect(isTroubleBar({ ...s, trouble: { 13: { fails: 4, clean: 3, days: ['d1'] } } }, 13)).toBe(false);
  });
  it('the first block miss there goes to the spot; the block keeps its tempo (no ease, no loop of the block)', () => {
    const s = blockPlan();
    const r = recordRep(s, nextTask(s)!, take(0, 15, MISS), day);
    expect(kinds(r.events)).toEqual(['spot']);
    expect(r.state.chunks.find((c) => c.id === 'j0-15')!.tempo).toBe(80);
    expect(nextTask(r.state)).toMatchObject({ kind: 'trouble', from: 12, to: 15 });
  });
  it('a miss in bars that are not a known spot keeps the old rules (the concentration rule)', () => {
    const s = { ...blockPlan(), trouble: {} };
    const r = recordRep(s, nextTask(s)!, take(0, 15, { 13: 4, 14: 3 }), day);
    expect(kinds(r.events)).not.toContain('spot');
    expect(kinds(r.events)).toContain('focus');
  });
  it('a clean block with a weak part in a known spot goes to the spot too (it still steps up)', () => {
    const s = blockPlan();
    const r = recordRep(s, nextTask(s)!, take(0, 15, { 13: 2, 14: 1 }), day);
    expect(r.state.log.at(-1)!.clean).toBe(true);
    expect(kinds(r.events)).toEqual(expect.arrayContaining(['stepUp', 'spot']));
  });
});

describe('rule 2: untimed first when accuracy is low', () => {
  it('offered under 70 % on the spot or when the bars keep failing; not when close and new', () => {
    const lo = recordRep(blockPlan(), nextTask(blockPlan())!, take(0, 15, { 13: 4, 14: 4 }), day);
    expect(lo.events[0]).toMatchObject({ k: 'spot', free: true });
    const often = blockPlan({ fails: 3 });
    expect(recordRep(often, nextTask(often)!, take(0, 15, MISS), day).events[0]).toMatchObject({ k: 'spot', free: true });
    // (the fail count includes this take: a spot known from one miss on each of two days, missed now = 2 fails, timed)
    const close = blockPlan({ fails: 1, days: ['d0', 'd1'] });
    expect(recordRep(close, nextTask(close)!, take(0, 15, MISS), day).events[0]).toMatchObject({ k: 'spot', free: false });
  });
  it('one tap skips it; untimed passes never touch the tempo; two clean passes open the loop', () => {
    const s = recordRep(blockPlan(), nextTask(blockPlan())!, take(0, 15, { 13: 4, 14: 4 }), day).state;
    const tempo = s.spot!.tempo;
    expect(skipSpotFree(s).state.spot!.stage).toBe('loop');
    let x = recordSpotFree(s, { acc: 0.6 }).state;
    expect(x.spot).toMatchObject({ stage: 'free', tempo });
    x = recordSpotFree(x, { acc: 1 }).state;
    const r = recordSpotFree(x, { acc: 1 });
    expect(r.events).toEqual([{ k: 'spotTimed', tempo }]);
    expect(nextTask(r.state)).toMatchObject({ spot: 'loop', tempo });
  });
  it('a timed take far under "almost" goes back to untimed once', () => {
    let s = skipSpotFree(recordRep(blockPlan(), nextTask(blockPlan())!, take(0, 15, MISS), day).state).state;
    const r = recordRep(s, nextTask(s)!, take(12, 15, { 13: 4, 14: 4 }), day);
    expect(r.events[0]).toMatchObject({ k: 'spotFree' });
    s = r.state;
  });
});

describe('rule 3: the local loop', () => {
  const inLoop = () => skipSpotFree(recordRep(blockPlan(), nextTask(blockPlan())!, take(0, 15, MISS), day).state).state;
  it('the trouble bars plus one entry bar, to the phrase end; climbs by the tempo step, never past the piece’s tempo', () => {
    let s = inLoop();
    expect(nextTask(s)).toMatchObject({ from: 12, to: 15 });
    let prev = 0;
    for (let i = 0; i < 6; i++) {
      const t = nextTask(s)!;
      expect(t.tempo).toBeGreaterThanOrEqual(prev);
      expect(t.tempo).toBeLessThanOrEqual(80);
      prev = t.tempo;
      s = recordRep(s, t, take(12, 15), day).state;
    }
  });
  it('exits only after SPOT_EXIT clean in a row at the piece’s tempo — a miss there starts the count again', () => {
    let s = runTo(inLoop(), (t) => t.tempo >= 80, () => take(12, 15));
    let r = recordRep(s, nextTask(s)!, take(12, 15), day);
    expect(r.events[0]).toMatchObject({ k: 'spotStreak', n: 1, of: SPOT_EXIT });
    r = recordRep(r.state, nextTask(r.state)!, take(12, 15, { 13: 2 }), day);
    s = runTo(r.state, (t) => t.tempo >= 80, () => take(12, 15));
    for (let k = 1; k < SPOT_EXIT; k++) {
      r = recordRep(s, nextTask(s)!, take(12, 15), day);
      expect(r.events[0]).toMatchObject({ k: 'spotStreak', n: k });
      s = r.state;
    }
    r = recordRep(s, nextTask(s)!, take(12, 15), day);
    expect(r.events[0]).toMatchObject({ k: 'spotJoin' });
  });
});

describe('rule 4: joined backwards at the piece’s tempo', () => {
  it('steps narrowest first, from the chunk before (its entry bar), then the section; the block is the final check', () => {
    const s = blockPlan();
    expect(joinSteps(s, { from: 12, to: 15, lo: 13, block: 'j0-15' })).toEqual([[7, 15]]);
    const w = initPlan(minuet, { target: 140 }, 'd');
    w.chunks.push({ id: 'j0-47', kind: 'join', from: 0, to: 47, tempo: 87, status: 'open', recent: [], fails: 0, downs: 0, best: 86 });
    expect(joinSteps(w, { from: 45, to: 47, lo: 46, block: 'j0-47' })).toEqual([[39, 47], [32, 47]]);
    // a plan without the score's sections: the block's half
    expect(joinSteps({ ...w, sections: undefined }, { from: 45, to: 47, lo: 46, block: 'j0-47' })).toEqual([[39, 47], [24, 47]]);
  });
  it('two clean takes per step; the spot breaking in a step goes back to the loop; then the block once', () => {
    let s = runTo(skipSpotFree(recordRep(blockPlan(), nextTask(blockPlan())!, take(0, 15, MISS), day).state).state, (t) => t.spot === 'join', () => take(12, 15));
    const j = nextTask(s)!;
    expect(j).toMatchObject({ kind: 'join', from: 7, to: 15, tempo: 80, spot: 'join' });
    const back = recordRep(s, j, take(7, 15, { 13: 3 }), day);
    expect(back.events[0]).toMatchObject({ k: 'spotBack' });
    s = recordRep(s, j, take(7, 15), day).state;
    const done = recordRep(s, nextTask(s)!, take(7, 15), day);
    expect(done.events[0]).toMatchObject({ k: 'spotDone', chunk: 'j0-15', tempo: 80 });
    expect(nextTask(done.state)).toMatchObject({ chunk: 'j0-15', from: 0, to: 15, tempo: 80 });
  });
});

describe('rule 5: the trouble memory carries across days', () => {
  it('a spot failed on two days opens the next session (after the warm-ups), untimed when it keeps failing', () => {
    const s = startDay(blockPlan({ fails: 3, days: ['d1', 'd2'] }), 'd3');
    expect(s.spot).toMatchObject({ lo: 13, hi: 14, from: 12, stage: 'free', block: 'j0-15', goal: 80 });
    expect(s.warm).not.toContain('j0-15');
  });
  it('“Practise these bars” (the player’s choice) comes before the coach’s spot', () => {
    const s = startDay(blockPlan({ fails: 3, days: ['d1', 'd2'] }), 'd3');
    const f = practiseFirst(s, initFlow(minuet, s), [3], []);
    expect(f.plan.spot).toBeNull();
    expect(nextTask(f.plan)).toMatchObject({ kind: 'trouble', to: 3 });
  });
});

describe('rule 6: a stalled spot takes a break elsewhere and comes back', () => {
  it(`${SPOT_STALL} misses in a row → ${SPOT_AWAY} takes on another section → back to the spot`, () => {
    let s = skipSpotFree(recordRep(blockPlan(), nextTask(blockPlan())!, take(0, 15, MISS), day).state).state;
    let r = { state: s, events: [] as CoachEvent[] };
    for (let i = 0; i < SPOT_STALL; i++) r = recordRep(r.state, nextTask(r.state)!, take(12, 15, { 13: 3, 14: 2 }), day);
    expect(r.events[0]).toMatchObject({ k: 'spotAway' });
    s = r.state;
    const away = nextTask(s)!;
    expect(away.spot).toBe('away');
    expect(away.to < 11 || away.from > 15).toBe(true);
    s = recordRep(s, away, { acc: 1, timingOk: true }, day).state;
    r = recordRep(s, nextTask(s)!, { acc: 1, timingOk: true }, day);
    expect(r.events[0]).toMatchObject({ k: 'spotReturn', from: 12, to: 15 });
    expect(nextTask(r.state)).toMatchObject({ spot: 'loop', from: 12, to: 15 });
  });
});

describe('rule 7: one short diagnostic line per move (coachPhrases SPOT_LINES), both languages', () => {
  const s = blockPlan();
  const evs: CoachEvent[] = [
    { k: 'spot', from: 12, to: 15, lo: 13, hi: 14, errors: 7, tempo: 68, free: true },
    { k: 'spot', from: 12, to: 15, lo: 13, hi: 14, errors: 2, tempo: 68, free: false },
    { k: 'spotFree', from: 12, to: 15, acc: 0.55 },
    { k: 'spotTimed', tempo: 68 },
    { k: 'spotUp', tempo: 74, goal: 80 },
    { k: 'spotStreak', n: 2, of: 3, tempo: 80 },
    { k: 'spotJoin', from: 7, to: 15, tempo: 80 },
    { k: 'spotBack', from: 12, to: 15, tempo: 76 },
    { k: 'spotAway', from: 0, to: 3, spotFrom: 12, spotTo: 14 },
    { k: 'spotReturn', from: 12, to: 15, tempo: 72 },
    { k: 'spotDone', chunk: 'j0-15', tempo: 80, from: 12, to: 15 },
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
    expect(coachLine([evs[0]], 'en', minuet, s)).toMatch(/7 wrong/);
    expect(coachLine([evs[2]], 'en', minuet, s)).toMatch(/55% right/);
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

describe('coordinator 2026-12-08: phrase ends, the screen\'s bar numbers, the spot\'s own target', () => {
  it('a loop ends on a phrase end: the next slur end within PHRASE_MAX bars, else the 4-bar group; never past the block', () => {
    const s = blockPlan();
    expect(phraseEndOf(s, 13, { to: 15 })).toBe(15);
    expect(phraseEndOf(s, 15, { to: 15 })).toBe(15);
    expect(phraseEndOf({ ...s, phraseEnds: [5, 14, 30] }, 13, { to: 15 })).toBe(14);
    expect(phraseEndOf({ ...s, phraseEnds: [5, 30] }, 13, { to: 15 })).toBe(15);
    expect(phraseEndOf(s, 13, { to: 13 })).toBe(13);
    // slurs from the score: each slur's last bar (a slur over a whole passage is no phrase)
    const sl = { ...minuet, notes: minuet.notes.map((n) => (n.bar >= 12 && n.bar <= 14 ? { ...n, slur: 1 } : n.bar <= 15 ? n : { ...n, slur: 2 })) };
    expect(phraseEnds(sl)).toEqual([14]);
    expect(initPlan(sl, { target: 112 }, 'd').phraseEnds).toEqual([14]);
    expect(initPlan(minuet, { target: 112 }, 'd').phraseEnds).toBeUndefined();
  });
  it('coach lines name the bars as the score shows them (his bars 46–47 by index are 31–32 on the page)', () => {
    const s = plan0812();
    const ev: CoachEvent = { k: 'spot', from: 45, to: 47, lo: 46, hi: 47, errors: 5, tempo: 74, free: true };
    for (const lang of ['en', 'he'] as const) {
      const l = coachLine([ev], lang, minuet, s)!;
      expect(l.toLowerCase()).toContain(barLabel(minuet, 46, 47, lang).toLowerCase());
      expect(l.toLowerCase()).toContain(barLabel(minuet, 45, 47, lang).toLowerCase());
      expect(l).not.toMatch(/\b4[5-7]\b/);
    }
    expect(barLabel(minuet, 45, 47, 'en')).toMatch(/30.32/);
  });
  it('the spot screen shows the spot\'s own target (the tempo climbed to), not the piece\'s final goal', () => {
    const s = recordRep(blockPlan(), nextTask(blockPlan())!, take(0, 15, MISS), day).state;
    const t = nextTask(s)!;
    expect(spotGoal(s, t)).toBe(80);
    expect(s.target).toBe(112);
    expect(spotGoal(blockPlan(), nextTask(blockPlan())!)).toBeNull();
  });
});
