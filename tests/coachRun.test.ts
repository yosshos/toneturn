// Owner 2026-11-25: a player can stop in the middle and the session continues the same day from where they stopped.
// The real key-session ladder and coach, a few takes, a save (storage/coachRun.ts), a restore hours later — and the
// restored session asks for exactly the takes the uninterrupted one would (same rung, stage, item, note value, tempo),
// its clock not charged for the time away. Another day: nothing to restore (a new session starts).
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, familyById } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';
import { measureDue } from '../src/engine/drills/measure';
import { freshSessionBook } from '../src/engine/drills/sessionEnd';
import { sessionStartOf } from '../src/engine/drills/coach';
import { COLD_GAP_MS } from '../src/engine/measureSession';
import { readFileSync } from 'node:fs';
import { RESUME_POLICY, assignRunKey, clearCoachRun, clearOpenRun, clearQueueAt, coachRunPlayable, hasCoachRun, loadCoachRun, loadOpenRun, loadQueueAt, loadQueueIds, queueRunKey, resumePolicyOf, resumedState, saveCoachRun, saveOpenRun, saveQueueAt } from '../src/storage/coachRun';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};

const T0 = Date.parse('2026-11-25T10:00:00');
const DAY = '2026-11-25';
const order = 'fifths-up' as const;

function metrics(t: CoachTake, clean: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: clean ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.5 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** One take the way the screen plays it: the item's state, then the coach's next state (and the stages it saved). */
function step(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, now: number, clean = true) {
  const t = coachTake(fam, c, items, order, () => true);
  const m = metrics(t, clean);
  const d = t.drill;
  const st0 = items[d.itemId] ?? newItem(d);
  items[d.itemId] = t.stage === 'free' ? withStageTake(st0, 'free', m) : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
  const nx = coachAfter(fam, c, t, m, items, order, now + 20_000, () => true);
  for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
  return { t, nx };
}
const sig = (t: CoachTake) => `${t.drill.itemId}|${t.stageInfo?.code ?? t.level.id}|${t.stage ?? 'tempo'}|${t.play?.per ?? '-'}|${t.play?.bpm ?? t.bpm}`;

beforeEach(() => mem.clear());

describe('coach runs resume the same day', () => {
  it('a key session saved mid-way continues with exactly the same takes, its clock not charged for the time away', () => {
    const fam = keySessionLadder(families('piano'), 0, 'major', 0, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
    const items: Record<string, ItemState> = {};
    let c = coachStart(fam, items, order, T0, { noProbe: true, minutes: 30 });
    let now = T0;
    for (let k = 0; k < 7; k++) {
      const { nx } = step(fam, c, items, now, k !== 3);
      c = nx.state;
      now += 40_000;
      expect(nx.end).toBe(false);
    }
    // stopped here: saved (the ladder travels through JSON, as on the device)
    saveCoachRun({ key: 'key:piano:major:0', day: DAY, fam, state: c, xp: 42, takes: 7, clean: 6, bests: [] }, now);
    const away = 3 * 3600_000;
    const v = loadCoachRun('key:piano:major:0', DAY, now + away, { as: 'day' })!;
    expect(v).not.toBeNull();
    expect(v.fam).toEqual(JSON.parse(JSON.stringify(fam)));
    expect([v.xp, v.takes, v.clean]).toEqual([42, 7, 6]);
    const r = resumedState(v, now + away);
    expect(r.startedAt).toBe(c.startedAt + away);
    expect(r.ks!.visitAt).toBe(c.ks!.visitAt + away);
    expect(r.step).toBe(c.step);
    // the draws (variation lens, challenge) read the session's seed, which the time away never moves (2026-12-09: the
    // seed was startedAt, shifted on resume, and a resumed run drew another dynamics lens)
    expect(r.seed).toBe(c.seed);
    expect(r.ks!.nps).toBe(c.ks!.nps);
    expect(r.ks!.passed).toEqual(c.ks!.passed);
    // the uninterrupted session and the resumed one ask for the same next takes
    const a: string[] = [];
    const b: string[] = [];
    const itemsA = JSON.parse(JSON.stringify(items)) as Record<string, ItemState>;
    const itemsB = JSON.parse(JSON.stringify(items)) as Record<string, ItemState>;
    let ca = c;
    let cb = r;
    for (let k = 0; k < 10; k++) {
      const sa = step(fam, ca, itemsA, now + k * 40_000);
      const sb = step(v.fam, cb, itemsB, now + away + k * 40_000);
      a.push(sig(sa.t));
      b.push(sig(sb.t));
      ca = sa.nx.state;
      cb = sb.nx.state;
    }
    expect(b).toEqual(a);
  });

  it('20+ takes after yesterday: a resume after 3 h asks for exactly the takes the uninterrupted run does (finishing tempos and measuring takes read the real session start)', () => {
    // yesterday's session leaves each item with a finishing tempo (endBpm); this session's measuring takes are written
    // (measAt) before the save. resumedState moves startedAt on by the time away: read as "now" for the item-time
    // comparisons it made those takes look like an older session's, and the resumed run measured the items again.
    const YESTERDAY = T0 - 26 * 3600_000;
    const items: Record<string, ItemState> = {};
    // (SPEC-WARMUP Q6: the scale no longer opens every session, the lead rotates — two earlier sessions, so today's lead
    // comes back to an item with a finishing tempo and the session measures it)
    for (const at of [YESTERDAY - 24 * 3600_000, YESTERDAY]) {
      const prev = keySessionLadder(families('piano'), 0, 'major', 0, items, { instrument: 'piano', now: at }) as FamilyDef;
      let cy = coachStart(prev, items, order, at, { noProbe: true, minutes: 30 });
      for (let k = 0; k < 30; k++) cy = step(prev, cy, items, at + k * 40_000).nx.state;
    }
    expect(Object.values(items).some((s) => (s.endBpm?.bpm ?? 0) > 0)).toBe(true);
    const fam = keySessionLadder(families('piano'), 0, 'major', 0, items, { instrument: 'piano', now: T0 }) as FamilyDef;
    let c = coachStart(fam, items, order, T0, { noProbe: true, minutes: 40 });
    let now = T0;
    const before: string[] = [];
    const measuredNow = () => Object.values(items).filter((s) => s.measAt && Date.parse(s.measAt) >= T0);
    for (let k = 0; k < 22; k++) {
      const s = step(fam, c, items, now, k % 7 !== 3);
      before.push(sig(s.t));
      c = s.nx.state;
      now += 40_000;
      expect(s.nx.end).toBe(false);
    }
    // the session measured at least one item: its measAt is inside this session
    // (SPEC-WARMUP Q6: the scale no longer opens the session and the lead rotates — today's set may hold only items new
    // since the earlier sessions, so this session may measure nothing; when it does, the resumed run must not measure again)
    const measured = measuredNow();
    const away = 3 * 3600_000;
    saveCoachRun({ key: 'key:piano:major:0', day: DAY, fam, state: c, xp: 1, takes: 22, clean: 19, bests: [] }, now);
    const v = loadCoachRun('key:piano:major:0', DAY, now + away, { as: 'day' })!;
    const r = resumedState(v, now + away);
    expect(r.startedAt).toBe(c.startedAt + away);
    expect(sessionStartOf(r)).toBe(T0);
    // twice away: the real start still does not move
    expect(sessionStartOf(resumedState({ ...v, state: r, savedAt: now }, now + away))).toBe(T0);
    // an item measured in this session (before the save) is not due again, whatever the moved clock says
    for (const st of measured) {
      expect(measureDue(st, sessionStartOf(r))).toBe(false);
      expect(measureDue(st, r.startedAt)).toBe(true);
    }
    const a: string[] = [];
    const b: string[] = [];
    const itemsA = JSON.parse(JSON.stringify(items)) as Record<string, ItemState>;
    const itemsB = JSON.parse(JSON.stringify(items)) as Record<string, ItemState>;
    let ca = c;
    let cb = r;
    for (let k = 0; k < 14; k++) {
      const sa = step(fam, ca, itemsA, now + k * 40_000);
      const sb = step(v.fam, cb, itemsB, now + away + k * 40_000);
      a.push(sig(sa.t));
      b.push(sig(sb.t));
      ca = sa.nx.state;
      cb = sb.nx.state;
    }
    expect(b).toEqual(a);
    expect(before.length + a.length).toBeGreaterThanOrEqual(36);
  });

  it('start over opens an empty session book: nothing of the saved run (takes, traces, first-met states, focus) is carried or shared', () => {
    const a = freshSessionBook();
    a.sum.push({} as never);
    a.traces.push({} as never);
    a.startSt.x = {} as ItemState;
    a.focus = ['x'];
    expect(freshSessionBook()).toEqual({ traces: [], sum: [], startSt: {}, focus: null });
  });

  it('a family coach (scales) keeps its step, key, hand and tempo climb', () => {
    const fam = familyById('scales')!;
    const items: Record<string, ItemState> = {};
    let c = coachStart(fam, items, order, T0, { noProbe: true });
    for (let k = 0; k < 6; k++) c = step(fam, c, items, T0 + k * 30_000).nx.state;
    saveCoachRun({ key: 'fam:piano:scales', day: DAY, fam, state: c, xp: 10, takes: 6, clean: 6, bests: [] }, T0 + 200_000);
    const v = loadCoachRun('fam:piano:scales', DAY, T0 + 3_600_000)!;
    const r = resumedState(v, T0 + 3_600_000);
    expect({ step: r.step, keyIdx: r.keyIdx, spec: r.spec, up: r.up, run: r.run }).toEqual({ step: c.step, keyIdx: c.keyIdx, spec: c.spec, up: c.up, run: c.run });
    expect(sig(coachTake(v.fam, r, items, order))).toBe(sig(coachTake(fam, c, items, order)));
  });

  it("a teacher's drill homework opened again from Home continues where it stopped (its own key per assignment)", () => {
    // owner rule (never lose progress): the F-major assignment restarted from its first stage every time it was opened
    expect(assignRunKey('a-123')).toBe('assign:a-123');
    expect(assignRunKey('a-123')).not.toBe(assignRunKey('a-124'));
    const fam = familyById('scales')!;
    const items: Record<string, ItemState> = {};
    let c = coachStart(fam, items, order, T0, { noProbe: true, exact: true });
    for (let k = 0; k < 5; k++) c = step(fam, c, items, T0 + k * 30_000).nx.state;
    saveCoachRun({ key: assignRunKey('a-123'), day: DAY, fam, state: c, xp: 5, takes: 5, clean: 5, bests: [] }, T0 + 200_000);
    const v = loadCoachRun(assignRunKey('a-123'), DAY, T0 + 600_000)!;
    expect(v).not.toBeNull();
    const r = resumedState(v, T0 + 600_000);
    expect(sig(coachTake(v.fam, r, items, order))).toBe(sig(coachTake(fam, c, items, order)));
    expect(loadCoachRun(assignRunKey('a-124'), DAY, T0 + 600_000)).toBeNull();
  });
  it('another day: nothing to continue — a new session starts (and the old day drops out on the next save)', () => {
    const fam = familyById('scales')!;
    const c = coachStart(fam, {}, order, T0, { noProbe: true });
    saveCoachRun({ key: 'fam:piano:scales', day: DAY, fam, state: c, xp: 0, takes: 1, clean: 1, bests: [] }, T0);
    expect(hasCoachRun('fam:piano:scales', DAY, T0 + 60_000)).toBe(true);
    expect(loadCoachRun('fam:piano:scales', '2026-11-26', T0 + 60_000)).toBeNull();
    saveCoachRun({ key: 'fam:piano:arpeggios', day: '2026-11-26', fam, state: c, xp: 0, takes: 1, clean: 1, bests: [] }, T0 + 86_400_000);
    expect(loadCoachRun('fam:piano:scales', DAY, T0 + 86_400_000)).toBeNull();
    expect(hasCoachRun('fam:piano:arpeggios', '2026-11-26', T0 + 86_400_000)).toBe(true);
  });

  it('runs are kept apart by key; clearing one (a run that reached its end) leaves the others', () => {
    const fam = familyById('scales')!;
    const c = coachStart(fam, {}, order, T0, { noProbe: true });
    for (const key of ['key:piano:major:0', 'key:piano:major:7', 'today:piano', 'block:s1:b2']) saveCoachRun({ key, day: DAY, fam, state: c, xp: 0, takes: 1, clean: 1, bests: [] }, T0);
    clearCoachRun('key:piano:major:7', DAY);
    expect(hasCoachRun('key:piano:major:7', DAY, T0 + 60_000)).toBe(false);
    expect(['key:piano:major:0', 'today:piano', 'block:s1:b2'].every((k) => hasCoachRun(k, DAY, T0 + 60_000))).toBe(true);
  });

  it('after an app update a saved run is not continued (its ladders may have changed)', () => {
    const fam = familyById('scales')!;
    const c = coachStart(fam, {}, order, T0, { noProbe: true });
    saveCoachRun({ key: 'fam:piano:scales', day: DAY, fam, state: c, xp: 0, takes: 1, clean: 1, bests: [] }, T0);
    expect(hasCoachRun('fam:piano:scales', DAY, T0 + 60_000)).toBe(true);
    const l = JSON.parse(mem.get('toneturn.coachRun.v1')!);
    l[0].ver = 'an-older-version';
    mem.set('toneturn.coachRun.v1', JSON.stringify(l));
    expect(loadCoachRun('fam:piano:scales', DAY, T0 + 60_000)).toBeNull();
  });

  it('a saved ladder the app can no longer build is not playable (dropped, never a blank screen)', () => {
    const fam = keySessionLadder(families('piano'), 0, 'major', 0, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
    const c = coachStart(fam, {}, order, T0, { noProbe: true, minutes: 30 });
    saveCoachRun({ key: 'key:piano:major:0', day: DAY, fam, state: c, xp: 0, takes: 1, clean: 1, bests: [] }, T0);
    const v = loadCoachRun('key:piano:major:0', DAY, T0 + 60_000)!;
    expect(coachRunPlayable(v, {}, order)).toBe(true);
    const broken = JSON.parse(JSON.stringify(v));
    for (const lv of broken.fam.levels) for (const sp of lv.specs) sp.kind = 'no-such-kind-xyz';
    expect(coachRunPlayable(broken, {}, order)).toBe(false);
    const gone = JSON.parse(JSON.stringify(v));
    gone.fam.levels = gone.fam.levels.slice(0, 1);
    gone.state.steps = [...gone.state.steps, 'a-level-that-was-removed'];
    expect(coachRunPlayable(gone, {}, order)).toBe(false);
  });

  it('a broken store never throws and restores nothing', () => {
    mem.set('toneturn.coachRun.v1', '{oops');
    expect(loadCoachRun('fam:piano:scales', DAY)).toBeNull();
    mem.set('toneturn.coachRun.v1', JSON.stringify([{ key: 'fam:piano:scales', day: DAY, fam: { levels: [] }, state: {} }]));
    expect(loadCoachRun('fam:piano:scales', DAY)).toBeNull();
  });
});

// Owner 2026-12-14: Drills / By key / By topic runs end with their session (2 h after the last take); the daily workout's
// runs stay resumable all day, and after a break open with one declared warm-up, then go on exactly where they stopped.
describe('resume policy: a session run ends 2 h after its last take, a workout run warms up first', () => {
  const H = 3600_000;
  const keyRun = (savedAt: number, lastTakeAt?: number, key = 'key:piano:major:0') => {
    const fam = keySessionLadder(families('piano'), 0, 'major', 0, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
    const c = coachStart(fam, {}, order, T0, { noProbe: true, minutes: 30 });
    saveCoachRun({ key, day: DAY, fam, state: c, xp: 0, takes: 3, clean: 3, bests: [], ...(lastTakeAt !== undefined ? { lastTakeAt } : {}) }, savedAt);
  };

  it('By key: continues at +1 h 59, gone at +2 h; the clock is the last take, not the save', () => {
    keyRun(T0);
    expect(loadCoachRun('key:piano:major:0', DAY, T0 + 2 * H - 60_000)).not.toBeNull();
    expect(hasCoachRun('key:piano:major:0', DAY, T0 + 2 * H - 60_000)).toBe(true);
    expect(loadCoachRun('key:piano:major:0', DAY, T0 + 2 * H)).toBeNull();
    expect(hasCoachRun('key:piano:major:0', DAY, T0 + 2 * H)).toBe(false);
    // saved when the screen closed 1 h 30 after the last take: at +2 h from the take it is over, though only 30 min from the save
    mem.clear();
    keyRun(T0 + 90 * 60_000, T0);
    expect(loadCoachRun('key:piano:major:0', DAY, T0 + 2 * H)).toBeNull();
    expect(loadCoachRun('key:piano:major:0', DAY, T0 + 2 * H - 60_000)).not.toBeNull();
  });

  it('By topic, a teacher homework and a list run end the same way', () => {
    const fam = familyById('scales')!;
    const c = coachStart(fam, {}, order, T0, { noProbe: true });
    for (const key of ['fam:piano:scales', assignRunKey('a-1')]) {
      saveCoachRun({ key, day: DAY, fam, state: c, xp: 0, takes: 2, clean: 2, bests: [] }, T0);
      expect(loadCoachRun(key, DAY, T0 + 2 * H - 60_000)).not.toBeNull();
      expect(loadCoachRun(key, DAY, T0 + 2 * H)).toBeNull();
    }
    const q = queueRunKey('piano', ['a', 'b']);
    saveQueueAt(q, 1, DAY, ['a', 'b'], T0);
    expect(loadQueueAt(q, DAY, ['a', 'b'], T0 + 2 * H - 60_000)).toBe(1);
    expect(loadQueueAt(q, DAY, ['a', 'b'], T0 + 2 * H)).toBeNull();
    expect(loadQueueIds(q, DAY, T0 + 2 * H)).toBeNull();
  });

  it('the daily workout stays resumable all day, a block of Practice shared with it too when opened by the workout', () => {
    keyRun(T0, undefined, 'block:s1:b2');
    keyRun(T0, undefined, 'today:piano');
    keyRun(T0, undefined, 'key:piano:major:0');
    for (const k of ['block:s1:b2', 'today:piano']) expect(loadCoachRun(k, DAY, T0 + 9 * H)).not.toBeNull();
    expect(loadCoachRun('key:piano:major:0', DAY, T0 + 9 * H)).toBeNull();
    expect(loadCoachRun('key:piano:major:0', DAY, T0 + 9 * H, { as: 'day' })).not.toBeNull();
    saveQueueAt('qb:s1:b3', 2, DAY, ['a', 'b', 'c'], T0);
    expect(loadQueueAt('qb:s1:b3', DAY, ['a', 'b', 'c'], T0 + 9 * H)).toBe(2);
    // …but never another day
    expect(loadCoachRun('block:s1:b2', '2026-11-26', T0 + 9 * H)).toBeNull();
  });

  const WARM_FAMS: [string, () => FamilyDef, string][] = [
    ['a key session', () => keySessionLadder(families('piano'), 0, 'major', 0, {}, { instrument: 'piano', now: T0 }) as FamilyDef, 'key:piano:major:0'],
    ['a family coach', () => familyById('scales')!, 'fam:piano:scales'],
  ];
  for (const [what, build, key] of WARM_FAMS) {
    it(`${what} resumed in the workout 3 h later: one warm-up first (never a pass), then the same takes as without the break`, () => {
      const fam = build();
      const items: Record<string, ItemState> = {};
      let c = coachStart(fam, items, order, T0, { noProbe: true, minutes: 30 });
      let now = T0;
      // (left where the next take is a timed one on an item played before: a new item's free take has no warm-up. 2026-12-23: the
      // run moves on from an easy item sooner, and its ninth take had become such a free take)
      for (let k = 0; k < 8 || (k < 16 && (coachTake(fam, c, items, order).stage !== null || !items[coachTake(fam, c, items, order).drill.itemId]?.cleanBpm)); k++) {
        c = step(fam, c, items, now, k !== 3).nx.state;
        now += 40_000;
      }
      saveCoachRun({ key, day: DAY, fam, state: c, xp: 3, takes: 8, clean: 7, bests: [] }, now);
      const away = 3 * H;
      const v = loadCoachRun(key, DAY, now + away, { as: 'day' })!;
      expect(v).not.toBeNull();
      // a shorter break (1 h) is no cold break: no warm-up
      expect(resumedState(v, now + H, { warmUp: true }).resumeWarm).toBeUndefined();
      // not the workout: no warm-up either
      expect(resumedState(v, now + away).resumeWarm).toBeUndefined();
      const r = resumedState(v, now + away, { warmUp: true });
      expect(r.resumeWarm).toBeDefined();
      const itemsA = JSON.parse(JSON.stringify(items)) as Record<string, ItemState>;
      const itemsB = JSON.parse(JSON.stringify(items)) as Record<string, ItemState>;
      const plain = coachTake(fam, c, itemsA, order);
      const w = coachTake(v.fam, r, itemsB, order);
      expect([w.warm, w.declared, w.resumeWarm, takeKindOf(w).kind]).toEqual([true, true, true, 'warm']);
      expect(w.drill.itemId).toBe(plain.drill.itemId);
      expect(w.bpm).toBeLessThan(plain.bpm);
      // the warm-up is played; it counts as no take and moves nothing: the cleaned tempo of the item is as it was
      const before = JSON.stringify(itemsB[w.drill.itemId]?.cleanBpm);
      const sw = step(v.fam, r, itemsB, now + away);
      expect(sw.t.resumeWarm).toBe(true);
      expect(sw.nx.state.resumeWarm).toBeUndefined();
      expect(sw.nx.state.takes).toBe(r.takes);
      expect(JSON.stringify(itemsB[w.drill.itemId]?.cleanBpm)).toBe(before);
      // and from here the takes are exactly those of the run that never stopped
      const a: string[] = [];
      const b: string[] = [];
      let ca = c;
      let cb = sw.nx.state;
      for (let k = 0; k < 10; k++) {
        const sa = step(fam, ca, itemsA, now + k * 40_000);
        const sb = step(v.fam, cb, itemsB, now + away + k * 40_000);
        a.push(sig(sa.t));
        b.push(sig(sb.t));
        ca = sa.nx.state;
        cb = sb.nx.state;
      }
      expect(b).toEqual(a);
    });
  }

  it('a missed warm-up is played once more, a notch lower, and then the run is as saved', () => {
    const fam = familyById('scales')!;
    const items: Record<string, ItemState> = {};
    let c = coachStart(fam, items, order, T0, { noProbe: true });
    // (left on a timed take of an item played before, as above)
    for (let k = 0; k < 6 || (k < 16 && (coachTake(fam, c, items, order).stage !== null || !items[coachTake(fam, c, items, order).drill.itemId]?.cleanBpm)); k++) c = step(fam, c, items, T0 + k * 10_000).nx.state;
    saveCoachRun({ key: 'today:piano', day: DAY, fam, state: c, xp: 1, takes: 6, clean: 6, bests: [] }, T0 + 200_000);
    const r = resumedState(loadCoachRun('today:piano', DAY, T0 + 4 * H)!, T0 + 4 * H, { warmUp: true });
    const w1 = step(fam, r, items, T0 + 4 * H, false);
    expect(w1.nx.state.resumeWarm?.redo).toBeGreaterThan(0);
    const w2 = coachTake(fam, w1.nx.state, items, order);
    expect(w2.resumeWarm).toBe(true);
    expect(w2.bpm).toBeLessThan(w1.t.bpm);
    const done = step(fam, w1.nx.state, items, T0 + 4 * H + 40_000, false);
    expect(done.nx.state.resumeWarm).toBeUndefined();
    expect(done.nx.state.takes).toBe(r.takes);
  });

  it('the first untimed or never-played take of a resumed run needs no warm-up: the flag just drops', () => {
    const fam = familyById('scales')!;
    const c = coachStart(fam, {}, order, T0, { noProbe: true });
    const v = { key: 'block:s:b', day: DAY, savedAt: T0, fam, state: c, xp: 0, takes: 2, clean: 2, bests: [] };
    const r = resumedState(v, T0 + 3 * H, { warmUp: true });
    const t = coachTake(fam, r, {}, order);
    expect(t.resumeWarm).toBeUndefined();
    const nx = step(fam, r, {}, T0 + 3 * H);
    expect(nx.nx.state.resumeWarm).toBeUndefined();
  });

  it('sweep: every resumable run key the app builds has a resume policy (a new module must pick one)', () => {
    const src = ['src/ui/Drills.tsx', 'src/ui/App.tsx', 'src/storage/coachRun.ts'].map((f) => readFileSync(f, 'utf8')).join('\n');
    const kinds = new Set<string>();
    // a run key is a template literal `kind:${…}` in a run-key position (rk / resumeKey / a run-key builder / a queue key)
    for (const line of src.split(/\r?\n/)) {
      if (/\bkey=\{/.test(line)) continue; // a React key, not a run key
      if (!/\b(rk|resumeKey|queueKey|qKey|blockRunKey|blockQueueKey|RunKey|runKey)\b|hasCoachRun|loadCoachRun|loadQueueIds|saveQueueAt|=> `/.test(line) && !/^\s*return `/.test(line)) continue;
      for (const m of line.matchAll(/(?<!queueRunKey\()`([a-z]+):\$\{/g)) kinds.add(m[1]);
    }
    kinds.add(assignRunKey('x').split(':')[0]);
    kinds.add(queueRunKey('piano', ['a']).split(':')[0]);
    // the kinds this sweep must find (so it can't pass by finding nothing)
    for (const k of ['fam', 'key', 'today', 'block', 'qb', 'assign', 'q']) expect(kinds.has(k), `kind ${k} found in the source`).toBe(true);
    for (const k of kinds) expect(Object.keys(RESUME_POLICY), `run key kind "${k}" has no resume policy (storage/coachRun.ts RESUME_POLICY)`).toContain(k);
    // and the policies are the two known ones
    for (const p of Object.values(RESUME_POLICY)) expect(['session', 'day']).toContain(p);
    expect(resumePolicyOf('key:piano:major:0')).toBe('session');
    expect(resumePolicyOf('block:s1:b2')).toBe('day');
    expect(COLD_GAP_MS).toBe(2 * H);
  });
});

describe('list runs and the open run', () => {
  it('a list keeps its place for the day; the same items make the same key', () => {
    const k = queueRunKey('piano', ['a', 'b', 'c']);
    expect(queueRunKey('piano', ['a', 'b', 'c'])).toBe(k);
    expect(queueRunKey('piano', ['a', 'c', 'b'])).not.toBe(k);
    saveQueueAt(k, 2, DAY);
    expect(loadQueueAt(k, DAY)).toBe(2);
    expect(loadQueueAt(k, '2026-11-26')).toBeNull();
    clearQueueAt(k, DAY);
    expect(loadQueueAt(k, DAY)).toBeNull();
  });
  it("a block's list keeps the list itself: the place holds only for that list", () => {
    saveQueueAt('qb:s1:b1', 3, DAY, ['x', 'y', 'z', 'w']);
    expect(loadQueueIds('qb:s1:b1', DAY)).toEqual(['x', 'y', 'z', 'w']);
    expect(loadQueueAt('qb:s1:b1', DAY, ['x', 'y', 'z', 'w'])).toBe(3);
    expect(loadQueueAt('qb:s1:b1', DAY, ['y', 'x', 'z', 'w'])).toBeNull();
  });
  it('the run open on the technique screen is remembered for the day only', () => {
    saveOpenRun({ key: 'key:piano:major:0', ladder: true }, DAY);
    expect(loadOpenRun(DAY)).toEqual({ key: 'key:piano:major:0', ladder: true, day: DAY });
    expect(loadOpenRun('2026-11-26')).toBeNull();
    clearOpenRun();
    expect(loadOpenRun(DAY)).toBeNull();
  });
});
