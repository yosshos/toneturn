// docs/SPEC-STOPPED-TAKES.md §3 (owner 2026-12-23): each kind of host through the hook's own core (ui/useStops.ts makeStops) and the
// real engines: the drill's ladder, the coach, the piece plan, the level test, the promotion round.
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { makeStops, stopRunningTake, type StopHost, type StopNote } from '../src/ui/useStops';
import { clearTraces, loadStops } from '../src/storage/takeTraces';
import { setStopTally, stopTally } from '../src/storage/stopCounts';
import { setDetailSink, type TakeDetail } from '../src/engine/takeDetail';
import { passageOf, partOf, type StopWhy } from '../src/engine/takes/stopped';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { applyTake, newItem, passCold, stopBreak } from '../src/engine/drills/ladder';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { coachStopBreak, coachTake, coachStart, type CoachState } from '../src/engine/drills/coach';
import { runClean, runMiss, runNext } from '../src/engine/challenge';
import { catalog, generate } from '../src/engine/drills/generate';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type PlayedNote, type TakeMetrics } from '../src/engine/drills/types';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, nextTask, openBreaks, recordRep, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced, planStopBreak } from '../src/engine/piece/balanced';
import { PIANO } from '../src/engine/piece/instrument';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { flowTask, initFlow, type FlowTask } from '../src/engine/piece/stages';
import { piecePartErrors, pieceTake } from '../src/engine/piece/take';
import { runLeave, runPlayed, type RoundRun } from '../src/engine/roundRun';
import { drillOf, lineNotes, perfect, STOP_BPM as BPM, wrongAt } from './stopFixtures';

const SCALES = catalog().find((f) => f.id === 'scales')!;
const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };

/** A take component on a screen: plays, is stopped or ends. */
function screen(d: Drill, stops: StopHost, bpm = BPM) {
  const done: { m: TakeMetrics; played: PlayedNote[] }[] = [];
  const notes: StopNote[] = [];
  const host: StopHost = { ...stops, onStop: (s) => (notes.push(s), stops.onStop?.(s)) };
  const api = makeStops(() => ({ drill: d, bpm, stops: host, onDone: (m, played) => void done.push({ m, played }) }));
  const start = (played: PlayedNote[], hold = false) => api.run((why) => api.end(why, { played, grade: (x) => analyzeTake(x, bpm, played), src: 'midi', hold: hold && why === 'pause' }));
  return { api, done, notes, start, stop: (played: PlayedNote[], why: StopWhy = 'pause', hold = false) => (start(played, hold), api.stop(why)), whole: (played: PlayedNote[]) => api.whole((m) => void done.push({ m, played }))(analyzeTake(d, bpm, played), played) };
}
const D = drillOf(lineNotes(40));
const bad = wrongAt(perfect(D.notes).slice(0, 12), 4);
const good = perfect(D.notes).slice(0, 12);
const rows: TakeDetail[] = [];
beforeEach(async () => {
  await clearTraces();
  setStopTally(passageOf(D), null);
  rows.length = 0;
  setDetailSink((t) => void rows.push(t));
});

describe('the hook (rules 1 to 5)', () => {
  it('rule 1: every stop is kept, clean or not, in every place, with its row; a stop with nothing played is not', async () => {
    for (const kind of ['practice', 'test', 'free'] as const) {
      const s = screen(D, { kind });
      s.stop(good);
      s.stop(bad, 'leave');
      s.stop([]);
    }
    await new Promise((r) => setTimeout(r, 30));
    const kept = await loadStops();
    expect(kept.map((x) => [x.kind, x.why, x.err])).toEqual(['practice', 'test', 'free'].flatMap((k) => [[k, 'pause', 0], [k, 'leave', 1]]));
    expect(rows.map((r) => r.verdict)).toEqual(Array(6).fill('stopped'));
  });
  it('rule 4: the third stop is the screen\'s take, once; a take played to its end in between starts the count again', () => {
    const s = screen(D, { kind: 'practice' });
    s.stop(bad), s.stop(bad, 'stop');
    expect([s.done.length, s.notes.map((x) => x.effect)]).toEqual([0, ['break', 'break']]);
    s.whole(perfect(D.notes));
    s.stop(bad), s.stop(bad);
    expect(s.done).toHaveLength(1);
    s.stop(bad);
    expect(s.done).toHaveLength(2);
    expect(s.done[1].m).toMatchObject({ verdict: 'not', src: 'midi', stopped: { n: 3 } });
    expect(stopTally(passageOf(D))).toBeNull();
  });
  it('a clean stop between them changes nothing: still in a row', () => {
    const s = screen(D, { kind: 'practice' });
    s.stop(bad), s.stop(good), s.stop(bad), s.stop(bad);
    expect(s.done).toHaveLength(1);
  });
  it('the count is the passage\'s, not the screen\'s: another mount (a reload) goes on with it', () => {
    screen(D, { kind: 'practice' }).stop(bad);
    screen(D, { kind: 'practice' }).stop(bad);
    const s = screen(D, { kind: 'practice' });
    s.stop(bad);
    expect(s.done).toHaveLength(1);
  });
  it('reading at sight: three stops on three passages of one exercise at one tempo are one take; at another tempo they count apart', () => {
    const read = (salt: string) => ({ ...D, itemId: 'k-read:x', spec: { ...D.spec, family: 'k-read', salt } }) as Drill;
    screen(read('a'), { kind: 'practice' }).stop(bad);
    screen(read('b'), { kind: 'practice' }).stop(bad);
    const other = screen(read('c'), { kind: 'practice' }, BPM + 4);
    other.stop(bad);
    expect(other.done).toHaveLength(0);
    const s = screen(read('d'), { kind: 'practice' });
    s.stop(bad);
    expect(s.done.map((x) => x.m.stopped!.n)).toEqual([3]);
  });
  it('Pause holds the take the stops made until Resume; Resume without one starts nothing of its own', () => {
    const s = screen(D, { kind: 'practice' });
    s.stop(bad), s.stop(bad);
    expect(s.api.resume()).toBe(false);
    s.stop(bad, 'pause', true);
    expect(s.done).toHaveLength(0);
    expect(s.api.resume()).toBe(true);
    expect(s.done).toHaveLength(1);
    expect(s.api.resume()).toBe(false);
    expect(stopTally(passageOf(D))).toBeNull();
  });
  it('rule 5: a check: the try at once, one only, also when the screen ends the take itself', () => {
    const s = screen(D, { kind: 'test' });
    s.start(bad);
    stopRunningTake('leave');
    stopRunningTake('leave');
    s.api.stop('leave');
    expect(s.done.map((x) => x.m.verdict)).toEqual(['not']);
    s.start(good);
    stopRunningTake('leave');
    expect(s.done).toHaveLength(1);
  });
  it('a take that ended by itself is no stop', () => {
    const s = screen(D, { kind: 'test' });
    s.start(bad);
    s.api.over();
    stopRunningTake('leave');
    expect([s.done.length, s.notes.length]).toEqual([0, 0]);
  });
});

describe('the drill\'s item (rule 3)', () => {
  const d = generate({ ...SCALES.levels[0].specs[0], key: 0 });
  const m = (v: TakeMetrics['verdict']): TakeMetrics => ({ ...analyzeTake(d, 80, d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, 80), off: expTimeMs(d, n.beat + n.dur * 0.9, 80), vel: 70 }))), verdict: v });
  const at = (min: number) => new Date(Date.parse('2026-12-23T08:00:00Z') + min * 60_000).toISOString();
  it('two clean takes, a stop, one clean: no raise; the tempo, the passes and the misses are as they were', () => {
    const play = (st: ItemState, k: number) => applyTake(st, m('clean'), st.goalBpm, at(k), DEFAULT_DRILL_SETTINGS, { targetBpm: 300 });
    const two = play(play(newItem(d), 0).state, 1).state;
    expect(two.streak).toBe(2);
    expect(play(two, 2).next.action).toBe('raise');
    const cut = stopBreak(two, two.goalBpm, at(2));
    const r = play(cut, 3);
    expect([r.next.action, r.state.streak, r.state.goalBpm]).toEqual(['again', 1, two.goalBpm]);
    const { streak: _s, warmAt: _a, warmN: _n, warmBpm: _b, ...rest } = cut;
    const { streak: _s2, warmAt: _a2, warmN: _n2, warmBpm: _b2, ...was } = two;
    expect(rest).toEqual(was);
  });
  it('the try after it is no cold check, at the same tempo and with no warm-up excuse', () => {
    const st = { ...play0(), lastQual: at(-600) };
    const cold = applyDrillTake({}, st, m('clean'), st.goalBpm, at(0), DEFAULT_DRILL_SETTINGS, { coldOk: true, targetBpm: 300 }).state;
    expect(cold.cold).toHaveLength(1);
    const after = applyDrillTake({}, stopBreak(st, st.goalBpm, at(0)), m('clean'), st.goalBpm, at(1), DEFAULT_DRILL_SETTINGS, { coldOk: true, targetBpm: 300 }).state;
    expect(after.cold ?? []).toHaveLength(0);
    expect((after.checks ?? []).some(passCold)).toBe(false);
  });
  const play0 = () => applyTake(newItem(d), m('clean'), 80, at(-600), DEFAULT_DRILL_SETTINGS, { targetBpm: 300 }).state;
});

describe('the coach session (rule 3)', () => {
  const fam = SCALES;
  it('its runs of clean takes start again; the next take is the one that was stopped', () => {
    const now = Date.parse('2026-12-23T08:00:00Z');
    const c0 = coachStart(fam, {}, 'fifths-up', now, { noProbe: true });
    const t = coachTake(fam, c0, {}, 'fifths-up');
    const id = t.drill.itemId;
    const unit = t.stageInfo?.rung ?? id;
    const run = runNext(runNext(undefined, id, 'clean', false), id, 'clean', false);
    const c: CoachState = { ...c0, run: 2, overN: { [id]: 2, other: 1 }, chal: { lastAt: 0, eligible: 0, had: 0, fails: {}, run }, ...(c0.ks?.chal ? { ks: { ...c0.ks, chal: { ...c0.ks.chal, run: runNext(undefined, unit, 'clean', false) } } } : {}) };
    const b = coachStopBreak(c, t);
    expect([b.run, b.overN, runClean(b.chal!.run, id)]).toEqual([0, { [id]: 0, other: 1 }, 0]);
    expect(runMiss(b.chal!.run, id)).toBe(0);
    if (b.ks) expect(runClean(b.ks.chal?.run, unit)).toBe(0);
    const t2 = coachTake(fam, b, {}, 'fifths-up');
    expect([t2.drill.itemId, t2.bpm]).toEqual([id, t.bpm]);
  });
});

describe('the piece plan (rules 3 and 4)', () => {
  const p = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
  const start = (): PlanState => adoptBalanced(initPlan(p, { target: 120 }, '2026-12-23'), p, 'piece:m');
  const clean = (s: PlanState, k: number): PlanState => {
    const t = nextTask(s)!;
    return recordRep(s, t, { acc: 1, timingOk: true, barErrors: {}, barNotes: Object.fromEntries(Array.from({ length: t.to - t.from + 1 }, (_, i) => [t.from + i, 4])) }, new Date(Date.parse('2026-12-23T08:00:00Z') + k * 60_000)).state;
  };
  it('a stop after errors: the same bars at the same tempo come again, at every point of a session, and the log is untouched', () => {
    let s = start();
    for (let k = 0; k < 40; k++) {
      const t = nextTask(s);
      if (!t) break;
      const cut = planStopBreak(s, t.from, t.to, new Date(Date.parse('2026-12-23T08:00:00Z') + k * 60_000 + 30_000).toISOString());
      const u = nextTask(cut)!;
      expect([k, u.from, u.to, u.tempo, u.kind], `take ${k}`).toEqual([k, t.from, t.to, t.tempo, t.kind]);
      expect(cut.log).toBe(s.log);
      expect(cut.bps!.est).toEqual(s.bps!.est);
      expect(cut.done).toBe(s.done);
      s = clean(s, k);
    }
  });
  it('every run of clean takes over the bars is broken', () => {
    let s = start();
    for (let k = 0; k < 12; k++) s = clean(s, k);
    const before = s.bps!.sess;
    expect(Object.values(before.ladder ?? {}).some((l) => l.streak > 0) || (before.visit?.streak ?? 0) > 0 || runClean(before.chal?.run, 'piece') > 0).toBe(true);
    const b = planStopBreak(s, 0, p.bars.length - 1, '2026-12-23T09:00:00.000Z').bps!;
    expect(b.sess.visit?.streak ?? 0).toBe(0);
    for (const l of Object.values(b.sess.ladder ?? {})) expect([l.streak <= 1, l.streak ? l.cut : true, l.earn ?? 0]).toEqual([true, true, 0]);
    expect(runClean(b.sess.chal?.run, 'piece')).toBe(0);
  });
  it('a bar that broke twice needs its two clean takes in a row again', () => {
    const base = start();
    const e = (at: string, isClean: boolean) => ({ at, chunk: 'all', tempo: 60, acc: isClean ? 1 : 0.8, clean: isClean, bar: isClean ? null : 3, from: 2, to: 5 });
    const s = { ...base, log: [e('2026-12-23T08:00:00Z', false), e('2026-12-23T08:01:00Z', false), e('2026-12-23T08:02:00Z', true)] } as unknown as PlanState;
    const more = (x: PlanState) => ({ ...x, log: [...x.log, e('2026-12-23T08:04:00Z', true) as unknown as PlanState['log'][number]] });
    expect(Object.keys(openBreaks(more(s)))).toEqual([]);
    expect(Object.keys(openBreaks(more(planStopBreak(s, 2, 5, '2026-12-23T08:03:00Z'))))).toEqual(['3']);
  });
  /** Three stopped takes of the plan's own task, each with a wrong note, through the hook and the one take path. */
  const threeStops = (flexible: boolean) => {
    const plan = start();
    const flow = { ...initFlow(p, plan, flexible ? 'flexible' : 'strict') };
    const task = nextTask(plan)!;
    const ft = { ...flowTask(plan, flow, p), pre: undefined, memory: undefined, task } as unknown as FlowTask;
    const d = PIANO.drill(chunkDrill(p, 'm', task.from, task.to, task.tempo));
    const full = d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, task.tempo), off: expTimeMs(d, n.beat + n.dur * 0.9, task.tempo), vel: 70 })).sort((a, b) => a.on - b.on);
    const played = wrongAt(full.slice(0, Math.ceil(full.length / 2)), 2);
    const x = (drill: Drill, m: TakeMetrics) => ({ p, plan, flow, ft, drill, m, played, cal: CAL, inst: PIANO, src: 'midi' as const, bpm: task.tempo, flexible, lang: 'en' as const, now: new Date('2026-12-23T10:00:00Z'), day: '2026-12-23' });
    const s = screen(d, { kind: 'practice', judge: (m, c) => piecePartErrors(x(c, m)) }, task.tempo);
    setStopTally(passageOf(d), null);
    for (let k = 0; k < 3; k++) s.stop(played);
    expect(s.done).toHaveLength(1);
    return { out: pieceTake(x(partOf(d, s.done[0].m), s.done[0].m)), plan, task, m: s.done[0].m };
  };
  for (const flexible of [false, true])
    it(`three stops are one take of the coach that was not clean (${flexible ? 'flexible' : 'strict'}); bars not reached are no evidence`, () => {
      const { out, plan, task, m } = threeStops(flexible);
      expect([out.kind, out.clean, out.plan.log.length]).toEqual(['rep', false, plan.log.length + 1]);
      expect(out.res).toMatchObject({ stopped: true, part: true });
      expect(m.stopped!.n).toBe(3);
      const reached = new Set(Object.keys(out.res.barNotes!).map(Number));
      const last = Array.from({ length: task.to - task.from + 1 }, (_, i) => task.from + i).filter((b) => !reached.has(b));
      expect(last.length).toBeGreaterThan(0);
      for (const b of last) expect(out.plan.bps!.est[plan.bps!.canon?.[b] ?? b], `bar ${b}`).toEqual(plan.bps!.est[plan.bps!.canon?.[b] ?? b]);
      expect(nextTask(out.plan)!.tempo).toBeLessThanOrEqual(task.tempo);
      expect(out.why).toMatch(/^3 stopped tries count as one take: .+, bar \d+$/);
    });
});

describe('the checks (rule 5)', () => {
  const item = { kind: 'drill', itemId: 'a', exerciseId: 'a', key: 0, bpm: 80, tier: 2 };
  const run = (over: Partial<RoundRun> = {}): RoundRun => ({ cand: { course: 'keys', area: 'technique', t: 2, kind: 'cold-takes', items: [item, { ...item, itemId: 'b', exerciseId: 'b' }], spares: [], leadIn: null }, deviceId: 'dev', phase: 'running', rid: 'r', startedAt: 1, queue: [item, { ...item, itemId: 'b', exerciseId: 'b' }], spares: [], leadIn: null, warmed: false, warmBpm: {}, record: null, status: null, ...over }) as unknown as RoundRun;
  /** The round's host: the counted take on a screen, its way out as App.roundLeave takes it. */
  const host = () => {
    const h = { run: run() };
    const s = { ...screen(D, { kind: 'test' }) };
    const api = makeStops(() => ({ drill: D, bpm: BPM, stops: { kind: 'test' }, onDone: (m) => void (h.run = runPlayed(h.run, { at: 2, verdict: m.verdict, countable: true }).run) }));
    return { h, begin: (played: PlayedNote[]) => api.run((why) => api.end(why, { played, grade: (x) => analyzeTake(x, BPM, played), src: 'midi' })), leave: () => (stopRunningTake('leave'), runLeave(h.run)), stop: (w: StopWhy) => api.stop(w), s };
  };
  it('a round: a stop after errors is the item\'s try and the next item comes', () => {
    const r = host();
    r.begin(bad);
    r.stop('stop');
    expect(r.h.run.record!.takes.map((x) => x.verdict)).toEqual(['not']);
    expect(r.h.run.queue).toHaveLength(1);
  });
  it('a round: leaving after errors fails it, as leaving after a miss does; leaving a clean start does not count', () => {
    const a = host();
    a.begin(bad);
    expect(a.leave().run.status).toBe('failed');
    const b = host();
    b.begin(good);
    const out = b.leave();
    expect([out.run.status, out.deferred, out.write]).toEqual([null, true, null]);
  });
});
