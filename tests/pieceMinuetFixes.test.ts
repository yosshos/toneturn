// The owner's fixes F1–F6 of 2026-12-12 (docs/OWNER-SESSION-2026-12-12-MINUET.md §4), one unit at a time. The session
// replay (tests/pieceReplay1212.test.ts) checks them on his real log.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, planSeed, recordRep, startDay, type Chunk, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps, WHOLE, type BpsOutcome, type BpsTake } from '../src/engine/piece/bps';
import { warmUnder } from '../src/engine/tempo/warm';
import { pieceStageSummary } from '../src/engine/piece/stageSummary';
import { coachLine, gateLine, whyLine } from '../src/ui/Pieces';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;

// ---- a small state: 4 parts of 4 bars, target ♩100
const UNITS = [0, 4, 8, 12].map((f) => ({ from: f, to: f + 3 }));
function engine(mus: number[], cfg: Partial<typeof BPS_TUNED> = {}, opened = 4): Bps {
  const e = new Bps(UNITS, [0], 100, { ...BPS_TUNED, ...cfg });
  e.opened = opened;
  e.st.est.forEach((x, b) => {
    x.mu = Math.log(mus[b]);
    x.v = 0.0004;
    x.t = 0;
  });
  e.startSession(1, 1500);
  e.st.sess.firstVisitDone = true;
  return e;
}
const clean = (t: BpsTake): BpsOutcome => {
  const barNotes: Record<number, number> = {};
  for (let b = t.from; b <= t.to; b++) barNotes[b] = 8;
  return { barErrors: {}, barNotes, acc: 1, clean: true, dur: 20, timingOk: true };
};
const visitOn = (e: Bps, i: number) => {
  e.st.sess.queue = [];
  e.st.sess.visit = { seg: `U${i}`, from: UNITS[i].from, to: UNITS[i].to, takes: 0, secs: 0, streak: 0, misses: 0, narrowed: false, free: 0, freeTakes: 0, freeLeft: false, why: 'weakest' };
};
// bars 0–3 strong (♩95), 8–11 the weakest (♩70), the rest ♩85
const MUS = Array.from({ length: 16 }, (_, b) => (b < 4 ? 0.95 : b >= 8 && b < 12 ? 0.7 : 0.85));

describe('F2: every part open — a strong passage gets a check, not a climb', () => {
  it('the visit is asked at most 1.10 × the whole run, and a clean take there ends it after one take', () => {
    const e = engine(MUS);
    const chk = e.checkBpm()!;
    expect(chk).toBe(Math.round(1.1 * e.runBpm(0, 15)));
    visitOn(e, 0);
    const t = e.next(600);
    expect(t.zoom).toBe(false);
    expect(t.bpm).toBe(chk);
    e.record(t, clean(t));
    expect(e.st.sess.visit).toBeNull();
    // (no challenge raised on the checked passage)
    expect(e.st.sess.queue.some((q) => q.chal && !q.zoom)).toBe(false);
  });
  it('off (checkOver 0), the same passage climbs: its visit goes on after the clean take', () => {
    const e = engine(MUS, { checkOver: 0 });
    expect(e.checkBpm()).toBeNull();
    visitOn(e, 0);
    const t = e.next(600);
    expect(t.bpm!).toBeGreaterThan(Math.round(1.1 * e.runBpm(0, 15)));
    e.record(t, clean(t));
    expect(e.st.sess.visit?.seg).toBe('U0');
  });
  it('while parts are still locked there is no check: a visit climbs to the open part’s goal', () => {
    const e = engine(MUS, {}, 3);
    expect(e.checkBpm()).toBeNull();
  });
  it('the bars that set the run are no check: a weak passage climbs as before (it is what the run waits on)', () => {
    const e = engine(MUS);
    expect(e.checkFor(8, 11)).toBeNull();
    expect(e.checkFor(0, 3)).toBe(e.checkBpm());
    visitOn(e, 2);
    const t = e.next(600);
    e.record(t, clean(t));
    expect(e.st.sess.visit?.seg).toBe('U2');
  });
  it('after a check the whole run is next (the takes saved go to the whole piece)', () => {
    const e = engine(MUS);
    visitOn(e, 0);
    const t = e.next(600);
    e.record(t, clean(t));
    const q = e.st.sess.queue[0];
    expect(q && [q.from, q.to, q.zoom]).toEqual([0, 15, true]);
    expect(q.bpm!).toBeGreaterThanOrEqual(Math.round(t.bpm! * 0.85));
  });
  it('the learner’s chosen bars climb as asked (no check)', () => {
    const e = engine(MUS);
    visitOn(e, 0);
    e.st.sess.visit!.why = 'chosen';
    const t = e.next(600);
    expect(t.bpm!).toBeGreaterThan(e.checkBpm()!);
  });
  // owner 2026-12-13 ("a lower ask after a challenge"; sweep I9, struggling learner on bach-chorale-001): a strong passage
  // (♩95 on a run that sits near ♩60) was played clean at a challenge ♩80 on a base of ♩68, and the next visit of it was
  // asked ♩66 — F2's check cap (1.10 × the whole run) under both the base and the clean take. The cap holds the unproven
  // passage; it never goes under what the passage itself has played clean.
  it('a clean challenge never lowers the next ask of its passage: the check cap stops under what the passage played clean', () => {
    const lowRun = Array.from({ length: 16 }, (_, b) => (b < 4 ? 0.95 : 0.6));
    const e = engine(lowRun);
    const chk = e.checkBpm()!;
    expect(chk).toBeLessThan(68);
    visitOn(e, 0);
    const ch: BpsTake = { from: 0, to: 3, bpm: 80, ctx: true, zoom: false, seg: 'U0', why: 'challenge', chal: { base: 68 } };
    e.st.sess.queue = [ch];
    e.record(ch, clean(ch));
    visitOn(e, 0);
    const t = e.next(600);
    expect(t.zoom).toBe(false);
    expect(t.bpm!).toBeGreaterThanOrEqual(68);
    // (F2's purpose holds: never above what the passage has itself played clean)
    expect(t.bpm!).toBeLessThanOrEqual(80);
  });
  it('an unproven strong passage is still held at the check tempo (nothing clean over it yet)', () => {
    const lowRun = Array.from({ length: 16 }, (_, b) => (b < 4 ? 0.95 : 0.6));
    const e = engine(lowRun);
    visitOn(e, 0);
    expect(e.next(600).bpm).toBe(e.checkBpm());
  });
});

describe('F6: the session’s first whole run is a warm-up, then straight back to last session’s clean run', () => {
  const highs = Array.from({ length: 16 }, (_, b) => (b < 4 ? 0.95 : 0.92));
  const lastClean = (e: Bps, bpm: number, miss = 0) => {
    e.st.sess.ladder = { [WHOLE]: { bpm, streak: miss ? 0 : 2, miss, to: 15 } };
    e.st.sess.visitsToday = { U0: 1 };
  };
  const run = (_e: Bps, bpm: number): BpsTake => ({ from: 0, to: 15, bpm, ctx: true, zoom: true, seg: 'U0', why: 'zoom' });
  it('the resume tempo is kept into the next session; the first whole run is the warm-up (80 %, a mark under), tagged', () => {
    const e = engine(highs);
    lastClean(e, 90);
    e.startSession(2, 1500);
    expect(e.st.sess.resume).toEqual({ bpm: 90, to: 15 });
    expect(e.warmOf(0, 15)).toBe(90);
    expect(e.runBpm(0, 15)).toBeLessThanOrEqual(warmUnder(90, 90));
    // the engine's next take tags it (the whole run asked now)
    e.st.sess.queue = [run(e, e.runBpm(0, 15))];
    expect(e.next(600).warmTo).toBe(90);
  });
  it('after a clean warm-up the next whole run is at the resume tempo; after that the ladder climbs from there', () => {
    const e = engine(highs);
    lastClean(e, 90);
    e.startSession(2, 1500);
    const w = run(e, e.runBpm(0, 15));
    e.st.sess.queue = [w];
    e.record(w, clean(w));
    expect(e.warmOf(0, 15)).toBeNull();
    expect(e.runBpm(0, 15)).toBe(90);
    const r = run(e, 90);
    e.st.sess.queue = [r];
    e.record(r, clean(r));
    expect(e.runBpm(0, 15)).toBeGreaterThan(90);
  });
  it('a missed warm-up: no jump back (a missed run is never followed by a faster one)', () => {
    const e = engine(highs);
    lastClean(e, 90);
    e.startSession(2, 1500);
    const w = run(e, e.runBpm(0, 15));
    e.st.sess.queue = [w];
    e.record(w, { ...clean(w), clean: false, acc: 0.6, barErrors: { 9: 4 } });
    expect(e.runBpm(0, 15)).toBeLessThanOrEqual(w.bpm!);
  });
  it('no warm-up when last session’s last whole run missed; a session without a whole run carries the resume on', () => {
    const e = engine(highs);
    lastClean(e, 90, 1);
    e.startSession(2, 1500);
    expect(e.st.sess.resume).toBeUndefined();
    const f = engine(highs);
    lastClean(f, 90);
    f.startSession(2, 1500);
    f.st.sess.visitsToday = { U1: 1 };
    f.startSession(3, 1500);
    expect(f.st.sess.resume).toEqual({ bpm: 90, to: 15 });
  });
});

describe('F1: the bars that set the run', () => {
  it('runWeak names the cluster of the lower-quartile written bars', () => {
    expect(engine(MUS).runWeak(0, 15)).toEqual([8, 11]);
  });
  const plan = initPlan(minuet, { target: 140 }, '2026-12-12', 'piece:lib:minuet-g-anh114');
  it('the switch line says the run’s tempo, its weakest bars and the passage’s own tempo (en, he)', () => {
    const ev = [{ k: 'zoomOut' as const, from: 0, to: 63, tempo: 99, prev: { from: 0, to: 3, tempo: 130 }, weak: [32, 46] as [number, number], whole: true }];
    expect(coachLine(ev, 'en', minuet, plan)).toBe('Now the whole piece at ♩99. Its weakest bars (17–31) set the tempo; bars 1–4 alone reached ♩130.');
    const he = coachLine(ev, 'he', minuet, plan)!;
    expect(he).toContain('עכשיו כל היצירה ב־⁦♩99⁩');
    expect(he).toContain('(⁦17–31⁩)');
    expect(he).toContain('לבד הגיעו ל־⁦♩130⁩');
    // without the reason (a run not much slower): the plain line
    expect(coachLine([{ k: 'zoomOut', from: 0, to: 63, tempo: 99 }], 'en', minuet, plan)).toMatch(/^Now a run: /);
  });
});

describe('F3, F4, F6 lines', () => {
  const plan = initPlan(minuet, { target: 140 }, '2026-12-12', 'piece:lib:minuet-g-anh114');
  it('F3: every bar is in (en, he)', () => {
    expect(coachLine([{ k: 'allOpen', target: 140, tempo: 113 }], 'en', minuet, plan)).toBe('Every bar is in. Now the whole piece at ♩113, rising to ♩140.');
    expect(coachLine([{ k: 'allOpen', target: 140, tempo: 113 }], 'he', minuet, plan)).toBe('כל התיבות נלמדו. עכשיו כל היצירה ברצף, ⁦♩ = 113⁩, והקצב עולה עד ⁦♩140⁩.');
    // it takes the line over any other move of the same take (said once a piece)
    expect(coachLine([{ k: 'challenge', tempo: 120 }, { k: 'allOpen', target: 140, tempo: 113 }], 'en', minuet, plan)).toMatch(/^Every bar is in/);
  });
  it('F4: the condition line names the phase and the distance, one line (en, he)', () => {
    expect(gateLine({ k: 'tempoRuns', need: 2, done: 1, cur: 122, of: 140 }, minuet, 'en')).toBe('All bars in · whole piece ⁦♩122⁩ of ⁦♩140⁩ · tempo up after 2 clean runs (1 so far)');
    expect(gateLine({ k: 'tempoRuns', need: 2, done: 1, cur: 122, of: 140 }, minuet, 'he')).toBe('כל התיבות נלמדו · כל היצירה ⁦♩122⁩ מתוך ⁦♩140⁩ · הקצב עולה אחרי 2 ריצות נקיות (יש 1)');
    expect(gateLine({ k: 'tempoNext', bpm: 127, cur: 122, of: 140 }, minuet, 'en')).toBe('All bars in · whole piece ⁦♩122⁩ of ⁦♩140⁩ · tempo up: the next run at ⁦♩127⁩');
    expect(gateLine({ k: 'tempoRuns', need: 2, done: 0 }, minuet, 'en')).toBe('Tempo up after 2 clean runs (0 so far)');
  });
  it('F6: the warm-up run is declared on the reason line (en, he)', () => {
    const t: Task = { chunk: 'j0-63', kind: 'join', from: 0, to: 63, tempo: 98, bps: { seg: 'W', why: 'zoom', zoom: true, ctx: true, warmTo: 122 } };
    expect(whyLine(t, minuet, 'en')).toBe('Warm-up run: the whole piece. Then back to ♩122.');
    expect(whyLine(t, minuet, 'he')).toBe('ריצת חימום: כל היצירה. אחריה חוזרים ל־⁦♩122⁩.');
  });
});

// ---- the owner's Minuet as the 12-12 session opened (the replay's opening)
type LogX = PlanState['log'][number] & { be?: Record<string, number> };
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSession-2026-12-12.json', 'utf8')) as { target: number; order: string[]; chunksAfter: Chunk[]; log: LogX[] };
const pre = FIX.log.filter((x) => x.at < '2026-12-12T10:00:00Z');
function opening(): PlanState {
  const best = (id: string) => Math.max(0, ...pre.filter((x) => x.chunk === id && x.clean).map((x) => x.tempo));
  const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(minuet, { target: FIX.target }, '2026-12-11');
  const s: PlanState = { ...p0, chunks: FIX.chunksAfter.map((c) => ({ ...c, best: best(c.id) })), order: [...FIX.order], log: pre.map((x) => ({ ...x })) };
  return adoptBalanced(s, minuet, 'piece:lib:minuet-g-anh114');
}
const allClean = (from: number, to: number): RepResult => {
  const barNotes: Record<number, number> = {};
  for (let b = from; b <= to; b++) barNotes[b] = notesOf(b);
  return { acc: 1, timingOk: true, barErrors: {}, barNotes, errorBar: null };
};

describe('F1 on the owner’s Minuet: bars 1–4 clean at ♩130, then the whole run at its own tempo', () => {
  it('the zoomOut event carries the passage, its tempo and the bars that set the run (B 17–31)', () => {
    let plan = startDay(opening(), '2026-12-12', { now: new Date('2026-12-12T10:53:00Z') });
    // the visit has ended (as in the app): the whole run is queued at its ask
    const st = cloneBps(plan.bps!);
    const ask = Bps.of(cloneBps(st), BPS_TUNED).runBpm(0, 63);
    st.sess = { ...st.sess, firstVisitDone: true, visit: null, queue: [{ from: 0, to: 63, bpm: ask, ctx: true, zoom: true, seg: 'U0', why: 'zoom', around: [0, 3] }] };
    plan = { ...plan, bps: st };
    const task: Task = { chunk: 'c0', kind: 'chunk', from: 0, to: 3, tempo: 130, bps: { seg: 'U0', why: 'weakest', zoom: false, ctx: false } };
    const r = recordRep(plan, task, allClean(0, 3), new Date('2026-12-12T10:54:09Z'));
    const z = r.events.find((e) => e.k === 'zoomOut');
    expect(z).toBeDefined();
    if (z?.k !== 'zoomOut') return;
    expect(z.whole).toBe(true);
    expect(z.prev).toEqual({ from: 0, to: 3, tempo: 130 });
    const line = coachLine(r.events.filter((e) => e.k !== 'allOpen'), 'en', minuet, r.state)!;
    expect(line).toMatch(/^Now the whole piece at ♩\d+\. Its weakest bars \(\d+–\d+\) set the tempo; bars 1–4 alone reached ♩130\.$/);
    // (the weak bars are in the B section, written bars 17–32)
    const [a, b] = z.weak!.map((x) => Number(minuet.bars[x].number));
    expect(a).toBeGreaterThanOrEqual(17);
    expect(b).toBeLessThanOrEqual(32);
  });
});

describe('F5: pieceStageSummary', () => {
  it('the owner’s Minuet: the last stage, the whole piece at its latest session’s best clean run, learned after 1 run (owner 2026-12-13)', () => {
    const s = pieceStageSummary(minuet, opening());
    expect(s.stage).toBe('tempo');
    expect(s.opened).toBe(s.parts);
    expect(s.cur).toBe(108);
    expect(s.target).toBe(140);
    expect(s.runsLeft).toBe(1);
    expect(s.cond.en).toBe('one clean run of the whole piece at ♩140');
    expect(s.cond.he).toBe('ריצה נקייה אחת של כל היצירה ב־⁦♩140⁩');
  });
  it('a new piece: new bars first; a learned one: learned', () => {
    const p = initPlan(minuet, { target: 140 }, '2026-12-12', 'piece:lib:minuet-g-anh114');
    const s = pieceStageSummary(minuet, p);
    expect(s.stage).toBe('parts');
    expect(s.opened).toBeLessThan(s.parts);
    expect(s.cur).toBeNull();
    expect(pieceStageSummary(minuet, { ...p, done: true }).stage).toBe('learned');
  });
  it('one clean full run at the target in: learned (the one-performance rule, owner 2026-12-13; a stored plan not yet promoted)', () => {
    const o = opening();
    const s = pieceStageSummary(minuet, { ...o, log: [...o.log, { at: '2026-12-12T11:00:00Z', chunk: 'j0-63', tempo: 140, acc: 1, clean: true, bar: null, from: 0, to: 63, full: '2026-12-12' }] });
    expect(s.stage).toBe('learned');
    expect(s.runsLeft).toBe(0);
    expect(s.cur).toBe(140);
    expect(s.cond.en).toBe('learned: one clean run of the whole piece at ♩140');
  });
});
