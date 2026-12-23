// FIXES-FROM-PRACTICE-2026-12-02 items 1, 2, 14, 15: the piece coach's accuracy-adaptive ladder, the fair timing
// tolerance, fatigue rotation, the one-line take feedback and the "Continue" list.
import { errorsAllowed } from '../src/engine/verdict/bar';
import { describe, expect, it } from 'vitest';
import { floorOf, initPlan, nextTask, recordRep, recordSpotFree, writtenMap, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { BPS_TUNED } from '../src/engine/piece/bps';
import { judgeTake, takeLine, timeTolerance, TOL_FLOOR_MS } from '../src/engine/piece/judge';
import { continuePieces } from '../src/engine/piece/continue';
import { recoveredWell, recoveryLine, recoveryOf, RECOVERY_CREDIT } from '../src/engine/piece/recovery';
import { takeFeedbackParts } from '../src/engine/piece/feedback';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';
import { MT } from '../src/i18n/measureText';
import type { Piece } from '../src/engine/piece/score';
import type { TakeMetrics } from '../src/engine/drills/types';

const piece = (): Piece => pdToPiece(pdPiece('minuet-g')!);
const now = new Date('2026-12-02T10:00:00Z');
const clean = (margin = 1): RepResult => ({ acc: 1, timingOk: true, margin });

/** A take's metrics: every written note of bars from…to played (dev ms per note from `dev`), with overrides. */
function metrics(p: Piece, from: number, to: number, o: { dev?: (i: number, hand: 'R' | 'L') => number; miss?: number[]; extras?: { pitch: number; beat: number }[]; sd?: number; hands?: number; hes?: number; verdict?: TakeMetrics['verdict'] } = {}): TakeMetrics {
  const d = chunkDrill(p, 'test', from, to, 60);
  const miss = new Set(o.miss ?? []);
  const perNote = d.notes.map((e, i) => ({ exp: e, played: miss.has(i) ? null : { pitch: e.pitch, on: 0, off: null, vel: 64 }, dev: miss.has(i) ? null : (o.dev?.(i, e.hand === 'L' ? 'L' : 'R') ?? 0), ok: !miss.has(i) }));
  const n = d.notes.length;
  return {
    bpm: 60, nps: 2, accuracy: (n - miss.size) / n, wrong: 0, missing: miss.size, timingMean: 0, timingSD: o.sd ?? 5, cvR: null, cvL: null, handsMean: 0, handsAbs: o.hands ?? 5,
    chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, kot: null, kdr: null, hesitations: o.hes ?? 0, glitches: [], chordToneOnBeats: null, voiceLeading: null,
    perNote, ...(o.extras ? { extras: o.extras.map((x) => ({ ...x, on: 0 })) } : {}), verdict: o.verdict ?? 'clean', why: { en: '', he: '' },
  } as unknown as TakeMetrics;
}

// SPEC-PRACTICE-LOOP P5: every plan runs on the one loop (the balanced scheduler) — the classic coach's rise-every-take
// ladder, margin-sized steps, bar loops and TAKE_CAP rotation are retired; these are the loop's rules for the same asks.
/** A take through the loop: an untimed pass of the trouble spot is recorded as one (recordSpotFree), the rest as `res`. */
const take = (s: PlanState, t: Task, res: RepResult) => (t.spot === 'free' ? recordSpotFree(s, { acc: res.acc }) : recordRep(s, t, res, now));

describe('the ladder: rise on every clean take (owner rule), the climb at the loop\'s aim', () => {
  it('a sequence of clean takes rises on every take, never the same take twice at one tempo', () => {
    let s: PlanState = initPlan(piece(), { target: 112 }, 'd1');
    let prev: Task | null = null;
    let ups = 0;
    for (let i = 0; i < 40 && !s.done; i++) {
      const t = nextTask(s)!;
      // within a visit every clean take climbs (a challenge's follow-up returns to the climb below the challenge)
      if (prev && !prev.bps?.chal && prev.from === t.from && prev.to === t.to && prev.kind === t.kind && t.tempo < s.target) expect(t.tempo, `take ${i}`).toBeGreaterThan(prev.tempo);
      if (prev) expect(`${t.from}-${t.to}@${t.tempo}`, `take ${i}`).not.toBe(`${prev.from}-${prev.to}@${prev.tempo}`);
      const r = take(s, t, clean(0.6));
      if (r.events.some((e) => e.k === 'stepUp')) ups++;
      s = r.state;
      prev = t;
    }
    expect(ups).toBeGreaterThan(10);
  });

  it('the step after a clean take is the loop\'s climb (its 70 % aim), not sized by the take\'s margin', () => {
    // (stepUpBpm's margin-sized steps are retired: the scheduler's estimate decides the next ask)
    const s0 = initPlan(piece(), { target: 112 }, 'd1');
    const t = nextTask(s0)!;
    const big = nextTask(recordRep(s0, t, clean(1), now).state)!.tempo;
    const small = nextTask(recordRep(s0, t, clean(0.05), now).state)!.tempo;
    expect(small).toBeGreaterThan(t.tempo);
    expect(big).toBe(small);
    expect(recordRep(s0, t, clean(1), now).events).toContainEqual(expect.objectContaining({ k: 'stepUp' }));
  });

  it('weak takes: "almost" and a time-only miss slow the same passage; a real miss goes untimed on it first', () => {
    const s0 = initPlan(piece(), { target: 112 }, 'd1');
    const t = nextTask(s0)!;
    // (the classic hold on "almost" and the bar loop are retired: the drop is sized by the miss — owner 2026-12-06)
    for (const res of [{ acc: 0.92, timingOk: true, errorBar: 1 }, { acc: 1, timingOk: false, errorBar: null }] as RepResult[]) {
      const a = recordRep(s0, t, res, now);
      expect(a.events).toContainEqual(expect.objectContaining({ k: 'slower' }));
      const n = nextTask(a.state)!;
      expect([n.kind, n.from, n.to, n.spot]).toEqual([t.kind, t.from, t.to, undefined]);
      expect(n.tempo).toBeLessThan(t.tempo);
      expect(n.tempo).toBeGreaterThanOrEqual(floorOf(a.state, n));
    }
    // a real miss → the passage untimed (rubato then tempo); clean untimed passes bring it back timed, never under its floor
    const c = recordRep(s0, t, { acc: 0.7, timingOk: true, errorBar: 1 }, now);
    expect(c.events).toContainEqual(expect.objectContaining({ k: 'spotFree' }));
    let s = c.state;
    let n = nextTask(s)!;
    expect(n.spot).toBe('free');
    expect([n.from, n.to]).toEqual([t.from, t.to]);
    for (let i = 0; i < 6 && n.spot === 'free'; i++) {
      s = recordSpotFree(s, { acc: 1 }).state;
      n = nextTask(s)!;
    }
    expect(n.spot).toBeUndefined();
    expect([n.from, n.to]).toEqual([t.from, t.to]);
    expect(n.tempo).toBeGreaterThanOrEqual(floorOf(s, n));
  });
});

describe('fatigue and interleaving: a visit ends after 3 clean takes in a row or at its cap', () => {
  // (TAKE_CAP rotation is retired: a visit ends after spotExit clean takes in a row, or after k takes — one more when the
  //  next clean take would finish the streak — and the loop moves to another passage)
  const CAP = BPS_TUNED.k + 1;
  it('with one open chunk, after the visit ends the coach moves to another passage', () => {
    let s = initPlan(piece(), { target: 112 }, 'd1');
    const first = nextTask(s)!;
    const evs: string[] = [];
    // clean takes: three in a row end the visit
    for (let i = 0; i < BPS_TUNED.spotExit; i++) {
      const t = nextTask(s)!;
      expect([t.from, t.to]).toEqual([first.from, first.to]);
      const r = recordRep(s, t, clean(0.3), now);
      evs.push(...r.events.map((e) => e.k));
      s = r.state;
    }
    expect(evs.some((k) => k === 'rotate' || k === 'zoomOut')).toBe(true);
    const nx = nextTask(s)!;
    expect(`${nx.from}-${nx.to}`).not.toBe(`${first.from}-${first.to}`);
    // near misses and clean takes in turn — the old coach kept him here for good: the cap ends the visit
    s = initPlan(piece(), { target: 112 }, 'd1');
    let left = false;
    for (let i = 0; i < CAP + 1 && !left; i++) {
      const t = nextTask(s)!;
      if (t.from !== first.from || t.to !== first.to) left = true;
      else s = take(s, t, i % 2 ? { acc: 0.93, timingOk: true, errorBar: null } : clean(0.3)).state;
    }
    expect(left).toBe(true);
  });

  it('a long mixed session never keeps one passage more than the visit cap while another is there to work', () => {
    let s = initPlan(piece(), { target: 112 }, 'd1');
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let run = 0;
    let last = '';
    for (let i = 0; i < 400 && !s.done; i++) {
      const t = nextTask(s)!;
      const key = `${t.from}-${t.to}`;
      // timed takes on one passage in a row (its untimed passes and an announced challenge aside)
      if (t.spot !== 'free' && !t.bps?.chal) {
        run = key === last ? run + 1 : 1;
        const others = s.chunks.some((c) => (c.from !== t.from || c.to !== t.to) && c.status !== 'done');
        if (others) expect(run, `take ${i} on ${key}`).toBeLessThanOrEqual(CAP);
      }
      last = key;
      const x = rnd();
      s = take(s, t, x < 0.6 ? clean(rnd()) : x < 0.85 ? { acc: 0.92, timingOk: true, errorBar: t.from } : { acc: 0.75, timingOk: false, errorBar: t.to }).state;
    }
  });
});

describe('a fair judge: notes first, time against a tempo-relative tolerance, the music never blocks the ladder', () => {
  const p = piece();
  it('tiny timing errors (19 ms) never block a take, at any tempo', () => {
    for (const tempo of [50, 80, 112]) {
      const m = metrics(p, 0, 3, { dev: (i) => (i % 2 ? 19 : -19), sd: 19, hands: 19 });
      const j = judgeTake(p, 0, m, tempo, 112);
      expect(j.issue, `♩ ${tempo}`).toBeNull();
      expect(j.timingOk).toBe(true);
      expect(j.margin).toBeGreaterThan(0);
    }
    expect(timeTolerance(240, 240).sd).toBeGreaterThanOrEqual(TOL_FLOOR_MS);
  });

  it('the tolerance is relative to the beat and tightens near the target', () => {
    expect(timeTolerance(60, 112).sd).toBeGreaterThan(timeTolerance(100, 112).sd);
    expect(timeTolerance(100, 112).sd).toBeGreaterThan(timeTolerance(112, 112).sd);
    // a real wobble near the target is still caught
    const j = judgeTake(p, 0, metrics(p, 0, 3, { sd: 60, dev: (i) => (i % 2 ? 60 : -60) }), 112, 112);
    expect(j.timingOk).toBe(false);
    // (every other onset 60 ms early, the hands with it: the time, never the notes)
    expect(['steady', 'hands']).toContain(j.issue);
    expect(j.acc).toBe(1);
  });

  it("the analyser's verdict (dynamics, touch, lengths) does not decide a ladder take", () => {
    const j = judgeTake(p, 0, metrics(p, 0, 3, { verdict: 'not' }), 70, 112);
    expect(j.issue).toBeNull();
  });
});

describe('one clear line per take: what was played against what is written', () => {
  const p = piece();
  it('a clean take has no line', () => {
    const m = metrics(p, 0, 3);
    expect(takeLine(p, 0, m, judgeTake(p, 0, m, 70, 112), 'en')).toBeNull();
  });
  it('wrong notes: how many, how many are allowed, and the first by kind and place (SPEC-TAKE-VERDICT §2)', () => {
    const d = chunkDrill(p, 'test', 0, 3, 60);
    const i = d.notes.findIndex((n) => n.beat >= 3 && n.beat < 6); // bar 2 (3/4)
    const most = errorsAllowed(d.notes.length);
    // one key instead of a written note, then more notes left out than the bar allows
    const later = d.notes.map((n, k) => ({ n, k })).filter((x) => x.n.beat >= 6).slice(0, most + 1).map((x) => x.k);
    const e = d.notes[i];
    const m = metrics(p, 0, 3, { miss: [i, ...later], extras: [{ pitch: e.pitch + 1, beat: e.beat }] });
    const j = judgeTake(p, 0, m, 70, 112);
    expect(j.issue).toBe('notes');
    expect(j.errors!.n).toBe(most + 2);
    const en = takeLine(p, 0, m, j, 'en')!;
    expect(en).toMatch(new RegExp(`^${most + 2} errors${most ? `, ${most} allowed` : ''}: [A-G][♯♭]? (?:instead of [A-G][♯♭]?|left out), bar 2\\.$`));
    expect(takeLine(p, 0, m, j, 'he')).toMatch(/(?:במקום .+|חסר), תיבה 2\.$/);
  });
  it('hands apart names the hand that came in first', () => {
    const m = metrics(p, 0, 3, { hands: 90, dev: (_, h) => (h === 'L' ? -90 : 0) });
    const j = judgeTake(p, 0, m, 112, 112);
    expect(j.issue).toBe('hands');
    expect(takeLine(p, 0, m, j, 'en')).toMatch(/^Bar \d: left hand comes in before the right hand/);
  });
  it('the melody touch line names the bars, not "0 of 4"', () => {
    expect(MT.melodyUnder({ en: 'Bars 2–3', he: 'תיבות 2–3' }).en).toBe('Bars 2–3: the right-hand melody too soft under the accompaniment');
  });
});

describe('Continue: started pieces first, with their progress', () => {
  it('lists the pieces under way, the latest first, with bars, share and stage; skips unstarted and learned ones', () => {
    const p = piece();
    const base = initPlan(p, { target: 112 }, 'd1');
    const played = (at: string): PlanState => {
      let s = base;
      // (two clean takes: still on the first passage's climb — a third ends the visit, SPEC-PRACTICE-LOOP P5)
      for (let i = 0; i < 2; i++) s = recordRep(s, nextTask(s)!, clean(1), new Date(at)).state;
      return s;
    };
    const rows = continuePieces([
      { id: 'a', piece: p, plan: played('2026-12-01T19:00:00Z'), addedAt: '2026-12-01T18:00:00Z' },
      { id: 'b', piece: p, plan: played('2026-12-02T07:00:00Z'), addedAt: '2026-12-01T18:00:00Z' },
      { id: 'new', piece: p, plan: base, addedAt: '2026-12-02T08:00:00Z' },
      { id: 'done', piece: p, plan: { ...played('2026-12-02T09:00:00Z'), done: true }, addedAt: '2026-11-01T00:00:00Z' },
    ]);
    expect(rows.map((r) => r.id)).toEqual(['b', 'a']);
    // written bars (owner 2026-12-09): the plan is on the loop from its first take, so a played-out repeat is not more bars
    const w = writtenMap(played('2026-12-02T07:00:00Z'), p.bars.length);
    expect(rows[0].of).toBe(w.filter((x, b) => x === b).length);
    expect(rows[0].bars).toBeGreaterThan(0);
    expect(rows[0].pct).toBeGreaterThan(0);
    expect(rows[0].stage).toBe('ladder');
  });
});

// Owner 2026-12-07: getting back on track after a slip without stopping (classical teaching) — measured from the take's
// own notes (MIDI), said in one line when it went well, and a small credit inside a clean performance run's margin.
describe('recovery after a slip', () => {
  /** One note a beat (right hand), 16 beats; `slip` beats wrong (missing), per-beat dev / IOI ratio overrides. */
  const take = (o: { slips?: number[]; dev?: Record<number, number>; ioi?: Record<number, number>; extras?: number[] } = {}): TakeMetrics => {
    const slips = new Set(o.slips ?? []);
    const perNote = Array.from({ length: 16 }, (_, b) => ({
      exp: { beat: b, pitch: 60 + (b % 5), hand: 'R' },
      played: slips.has(b) ? null : { pitch: 60 + (b % 5), on: 0, off: null, vel: 64 },
      dev: slips.has(b) ? null : (o.dev?.[b] ?? 0),
      ok: !slips.has(b),
      ...(o.ioi?.[b] !== undefined ? { ioiRatio: o.ioi[b] } : {}),
    }));
    return { perNote, accuracy: (16 - slips.size) / 16, hesitations: 0, extras: (o.extras ?? []).map((beat) => ({ pitch: 70, on: 0, beat })) } as unknown as TakeMetrics;
  };
  const tol = timeTolerance(100, 112);

  it('kept going: back on the beat at the next notes', () => {
    const r = recoveryOf(take({ slips: [4] }), tol);
    expect(r.slips).toBe(1);
    expect(r.episodes[0]).toEqual({ at: 4, beats: 1, keptGoing: true });
    expect(r.quick).toBe(1);
    expect(r.meanBeats).toBe(1);
    expect(recoveryLine(r)).toEqual({ en: 'One slip, straight back on the beat.', he: 'מעידה אחת, וחזרתם מיד לפעמה.' });
  });

  it('stopped: a stretch after the slip is no recovery at once, and no line', () => {
    const r = recoveryOf(take({ slips: [4], ioi: { 5: 2.2 }, dev: { 5: 400 } }), tol);
    expect(r.slips).toBe(1);
    expect(r.episodes[0].keptGoing).toBe(false);
    expect(r.episodes[0].beats).toBeGreaterThan(1);
    expect(r.quick).toBe(0);
    expect(recoveryLine(r)).toBeNull();
  });

  it('drifting: right notes but off the beat after the slip is not back on track', () => {
    const r = recoveryOf(take({ slips: [4], dev: { 5: 220, 6: 230, 7: 210 } }), tol);
    expect(r.episodes[0].keptGoing).toBe(false);
    expect(r.episodes[0].beats).toBe(4);
    expect(recoveredWell(r)).toBe(false);
  });

  it('two slips, an extra note among them, both recovered: one line in each language; none without slips', () => {
    const r = recoveryOf(take({ slips: [3], extras: [10.5] }), tol);
    expect(r.slips).toBe(2);
    expect(recoveryLine(r)!.en).toBe('Two slips, back on the beat both times.');
    expect(recoveryLine(r)!.he).toBe('שתי מעידות, וחזרתם לפעמה בשתיהן.');
    expect(recoveryLine(recoveryOf(take(), tol))).toBeNull();
    // a run of misses is one slip (one episode)
    expect(recoveryOf(take({ slips: [6, 7] }), tol).slips).toBe(1);
  });

  it('the line stands in for the wrong-note count; otherwise the count stays', () => {
    expect(takeFeedbackParts({ wrong: 2, clean: true, issue: null, result: 'Clean — up to ♩ = 70.', same: false, recovery: 'Two slips, back on the beat both times.' }, 'en')).toEqual(['Two slips, back on the beat both times.', 'Clean — up to ♩ = 70.']);
    expect(takeFeedbackParts({ wrong: 2, clean: true, issue: null, result: null, same: true, recovery: null }, 'en')).toEqual(['2 wrong notes — again.']);
  });

  it('the credit: only a clean performance run (join / review), MIDI, never with the errors piled in one bar', () => {
    const p = piece();
    const d = chunkDrill(p, 'test', 0, 3, 60);
    const one = d.notes.findIndex((n) => n.beat >= 4);
    const m = metrics(p, 0, 3, { miss: [one] });
    const run = judgeTake(p, 0, m, 70, 112, { run: true });
    const drill = judgeTake(p, 0, m, 70, 112);
    expect(run.issue).toBeNull();
    expect(recoveredWell(run.recovery)).toBe(true);
    expect(run.margin).toBeCloseTo(drill.margin + RECOVERY_CREDIT, 5);
    expect(judgeTake(p, 0, m, 70, 112, { run: true, mic: true }).margin).toBe(drill.margin);
    expect(judgeTake(p, 0, m, 70, 112, { mic: true }).recovery).toBeNull();
    // the credit never makes a take clean: a not-clean take keeps margin 0
    const rough = metrics(p, 0, 3, { miss: [one, one + 2, one + 4] });
    expect(judgeTake(p, 0, rough, 70, 112, { run: true }).margin).toBe(0);
    // piled in one bar (bars 1–16, five misses all in one bar, clean by the share): no credit
    const big = chunkDrill(p, 'test', 0, 15, 60);
    const inBar = big.notes.map((n, i) => ({ n, i })).filter((x) => x.n.beat >= 12 && x.n.beat < 15).map((x) => x.i).slice(0, 4);
    const piled = metrics(p, 0, 15, { miss: inBar });
    const pj = judgeTake(p, 0, piled, 70, 112, { run: true });
    expect(pj.issue).toBeNull();
    expect(pj.margin).toBe(judgeTake(p, 0, piled, 70, 112).margin);
  });

  it('per-bar errors: the judge returns every bar’s errors and notes, not only the worst bar', () => {
    const p = piece();
    const d = chunkDrill(p, 'test', 0, 3, 60);
    const a = d.notes.findIndex((n) => n.beat >= 0 && n.beat < 3);
    const b = d.notes.findIndex((n) => n.beat >= 6 && n.beat < 9);
    const j = judgeTake(p, 0, metrics(p, 0, 3, { miss: [a, b, b + 1] }), 70, 112);
    expect(j.barErrors).toEqual({ 0: 1, 2: 2 });
    expect(Object.keys(j.barNotes!).map(Number)).toEqual([0, 1, 2, 3]);
    expect(Object.values(j.barNotes!).reduce((x, y) => x + y, 0)).toBe(d.notes.length);
    expect(j.errorBar).toBe(2);
  });
});
