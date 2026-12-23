// One achievement memory across By key and By topic (owner 2026-12-10: "By key and By topic are synced, right? What I
// achieved in one is kept in the other, in both directions."). Driven through the real screen paths (Drills.tsx): By topic
// = a family from the hub (coachStart with { gate, spiral }), By key = keySessionLadder + coachStart (the key session),
// the daily workout = daPlan's cell blocks → planFamily → coachStart { walk, spiral }; every take saved through the one
// take path (applyDrillTake / withStageTake) into the one item store, as the screen does.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachBackground, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';
import { RETURN_SHARE } from '../src/engine/tempo/start';
import { planFamily } from '../src/engine/drills/todayPlan';
import { keyMatrix, cellKey } from '../src/engine/drills/keyMatrix';
import { daPlan, type Ctx } from '../src/ui/dailyPlan';
import { matrixTierOf } from '../src/ui/todayTech';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';

const order = 'fifths-up' as const;
const P = families('piano');
const PRINT = !!process.env.AXIS_PRINT;

export interface Take {
  t: CoachTake;
  nps: number;
  c: CoachState;
}

const metricsOf = (t: CoachTake, nps: number): TakeMetrics =>
  ({ verdict: 'clean', bpm: t.bpm, nps, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.5 * thresholds(bandOfBpm(t.drill, t.bpm)).sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 }) as unknown as TakeMetrics;

/** One session of a coach module as the screen drives it, a clean learner; every take into the one store `items`. */
export function sessionOf(fam: FamilyDef, bg: CoachBackground, items: Record<string, ItemState>, t0: number, o: { minutes: number; c?: CoachState; max?: number; stopAt?: (x: Take) => boolean }): { takes: Take[]; c: CoachState; now: number } {
  let now = t0;
  let c = o.c ?? coachStart(fam, items, order, now, bg);
  const takes: Take[] = [];
  const end = t0 + o.minutes * 60_000;
  for (let n = 0; n < (o.max ?? 400); n++) {
    const t = coachTake(fam, c, items, order, () => true);
    const d = t.drill;
    const free = t.stage === 'free';
    const nps = free ? 0 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60);
    const m = metricsOf(t, nps);
    const st0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(st0, t.stage, m) : applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    const x = { t, nps, c };
    takes.push(x);
    const played = t.play ? subDrill(d, t.play.per) : d;
    now += (free ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6) * 1000;
    const nx = coachAfter(fam, c, t, m, items, order, now, () => true);
    for (const y of nx.items ?? []) {
      const { ceil: _c, ...cur } = items[y.itemId] ?? y;
      items[y.itemId] = { ...cur, stages: y.stages, ...(y.ceil ? { ceil: y.ceil } : {}) } as ItemState;
    }
    c = nx.state;
    if (o.stopAt?.(x)) break;
    if (nx.end || now >= end) break;
  }
  return { takes, c, now };
}

/** The By topic hub's family run (Drills.tsx: view.rk 'fam:…' → coachStart with the offer gate and the spiral). */
export const TOPIC_BG: CoachBackground = { skilled: true, gate: 'piano', spiral: true };
/** The By key session (Drills.tsx coachBg for view.ladder): noProbe, skilled from T2, the daily minutes. */
export const keyBg = (tier: number, minutes = 20): CoachBackground => ({ skilled: tier >= 2, noProbe: true, minutes });
export const keyFam = (root: number, tier: number, items: Record<string, ItemState>, now: number): FamilyDef => keySessionLadder(P, root, 'major', tier, items, { instrument: 'piano', now }) as FamilyDef;
export const topicFam = (id: string): FamilyDef => P.find((f) => f.id === id)!;

const T0 = Date.parse('2026-12-10T08:00:00Z');
const DAY = 86_400_000;
const timed = (x: Take) => x.t.kind === 'main' && x.t.stage === null && !x.t.warm && !x.t.challenge && !x.t.probe && !x.t.variation;
/** The tempo reached (notes a second) on an item, the one reading rule (achievement.ts). */
const reachedNps = (items: Record<string, ItemState>, t: CoachTake): number => (reachedBpm(achieved(items, t.drill, T0)) * notesPerBeat(t.drill)) / 60;

describe('one achievement memory: By topic → By key (the same key)', () => {
  // two By topic sessions on the scales family, then the key the topic run played most opens By key
  const items: Record<string, ItemState> = {};
  const topic: Take[] = [];
  // (the family's first three steps, the ones a Level 1 key session plays too. 2026-12-23: an always-clean learner is handed on from
  // an easy step within a few takes, and two sessions of the whole family ended on steps no key session of this level has)
  const steps = { ...topicFam('scales'), levels: topicFam('scales').levels.slice(0, 3) } as FamilyDef;
  for (let s = 0; s < 2; s++) {
    const r = sessionOf(steps, { ...TOPIC_BG, minutes: 16 }, items, T0 + s * DAY, { minutes: 16 });
    topic.push(...r.takes);
  }
  const byKey = new Map<number, number>();
  for (const x of topic.filter(timed)) byKey.set(x.t.drill.spec.key, (byKey.get(x.t.drill.spec.key) ?? 0) + 1);
  const K = [...byKey.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const before: Record<string, ItemState> = JSON.parse(JSON.stringify(items));
  const topicTop = new Map<string, number>();
  for (const x of topic.filter(timed)) if (x.t.drill.spec.key === K) topicTop.set(x.t.drill.itemId, Math.max(topicTop.get(x.t.drill.itemId) ?? 0, x.nps));
  const t1 = T0 + 2 * DAY;
  const fk = keyFam(K, 1, items, t1);
  const ks = sessionOf(fk, keyBg(1), items, t1, { minutes: 20 });
  // a fresh learner's key session in the same key: what "from scratch" looks like
  const freshItems: Record<string, ItemState> = {};
  const fresh = sessionOf(keyFam(K, 1, freshItems, t1), keyBg(1), freshItems, t1, { minutes: 20 });
  if (PRINT) {
    console.log(`topic → key ${K}: topic items ${[...topicTop].map(([id, v]) => `${id} ${v.toFixed(2)}`).join(', ')}`);
    for (const x of ks.takes.slice(0, 14)) console.log(`  key #${ks.takes.indexOf(x)} ${x.t.drill.itemId} ${x.t.stageInfo?.code ?? ''} ${x.t.stage ?? ''} ${x.nps.toFixed(2)}${x.t.warm ? ' warm' : ''}${x.t.probe ? ' probe' : ''}${x.t.coldCheck ? ' meas' : ''}`);
    for (const x of fresh.takes.slice(0, 6)) console.log(`  fresh #${fresh.takes.indexOf(x)} ${x.t.drill.itemId} ${x.t.stageInfo?.code ?? ''} ${x.t.stage ?? ''} ${x.nps.toFixed(2)}`);
  }

  it('the topic run left achievement on items the key session plays (same item ids, one store)', () => {
    const met = ks.takes.filter((x) => topicTop.has(x.t.drill.itemId));
    expect(met.length, `key ${K}: no item of the topic run met in By key`).toBeGreaterThan(0);
  });

  it('By key opens each of those items from the tempo reached in By topic (a notch under it at the lowest), never from scratch', () => {
    const seen = new Set<string>();
    let n = 0;
    for (const x of ks.takes) {
      const id = x.t.drill.itemId;
      if (!topicTop.has(id) || seen.has(id) || x.t.stage === 'free' || x.t.kind !== 'main' || x.t.variation) continue;
      seen.add(id);
      n++;
      const was = reachedNps(before, x.t);
      // a warm-up opens at 80 % of it (owner Q42) and is followed by the take at last time's tempo; a working take opens a
      // notch under it (RETURN_SHARE 0.9) — never the item's start tempo
      const floor = x.t.warm ? 0.75 * was : 0.85 * was;
      expect(x.nps, `${id}: first By key take ${x.nps.toFixed(2)} nps after ${was.toFixed(2)} reached in By topic`).toBeGreaterThanOrEqual(floor - 1e-6);
      expect(x.nps, `${id}: started at the item's start tempo`).toBeGreaterThan((x.t.drill.startBpm * notesPerBeat(x.t.drill)) / 60 + 1e-6);
    }
    expect(n).toBeGreaterThan(0);
  });

  it('…and its stage: the scale is not walked from its first stage again (the fresh learner is)', () => {
    const firstScale = (xs: Take[]) => xs.find((x) => x.t.stageInfo && x.t.drill.spec.family === 'scales');
    const a = firstScale(ks.takes);
    const f = firstScale(fresh.takes);
    expect(a && f).toBeTruthy();
    // the fresh learner opens on the scale's first stage in free time; the topic learner's first scale take is timed, at
    // the tempo reached (a warm-up, the measuring take, or the stage's check), never in free time
    expect(f!.t.stage === 'free' || !!f!.t.probe || f!.nps < a!.nps, `fresh: ${f!.t.stageInfo?.code} ${f!.t.stage} ${f!.nps}`).toBe(true);
    expect(a!.t.stage, `topic → key: the first scale take in free time (${a!.t.stageInfo?.code})`).toBeNull();
    expect(a!.nps).toBeGreaterThan(f!.nps);
  });
});

describe('one achievement memory: By key → By topic (the same key)', () => {
  const items: Record<string, ItemState> = {};
  const K = 7; // G major
  const key: Take[] = [];
  for (let s = 0; s < 2; s++) key.push(...sessionOf(keyFam(K, 1, items, T0 + s * DAY), keyBg(1), items, T0 + s * DAY, { minutes: 20 }).takes);
  const before: Record<string, ItemState> = JSON.parse(JSON.stringify(items));
  const t1 = T0 + 2 * DAY;
  const tp = sessionOf(topicFam('scales'), { ...TOPIC_BG, minutes: 16 }, items, t1, { minutes: 16 });
  if (PRINT) {
    const ids = [...new Set(key.filter(timed).map((x) => x.t.drill.itemId))];
    console.log(`key ${K} → topic: key items ${ids.slice(0, 12).join(', ')}`);
    for (const x of tp.takes.slice(0, 14)) console.log(`  topic #${tp.takes.indexOf(x)} ${x.t.drill.itemId} ${x.t.level.id} ${x.t.stage ?? ''} ${x.nps.toFixed(2)}${x.t.warm ? ' warm' : ''}${x.t.coldCheck ? ' meas' : ''}`);
  }

  it('By topic starts in the key just practised By key (where the learner left off), not in C', () => {
    const first = tp.takes.find((x) => x.t.kind === 'main' && x.t.stage !== 'free')!;
    expect(first.t.drill.spec.key).toBe(K);
  });

  it('every item met again opens from the tempo reached By key (a notch under it at the lowest), never from scratch', () => {
    const seen = new Set<string>();
    let n = 0;
    for (const x of tp.takes) {
      const id = x.t.drill.itemId;
      const was = reachedNps(before, x.t);
      if (!(was > 0) || seen.has(id) || x.t.kind !== 'main' || x.t.stage === 'free' || x.t.variation) continue;
      seen.add(id);
      n++;
      expect(x.t.stage, `${id}: the quarters stage again after By key`).toBeNull();
      // (a warm-up is 80 % of last time's finish (warmUp.ts warmUnder), and the stretch climb past the goal can lift the
      // tempo reached up to STRETCH_MAX (1.25) over that finish: 0.8 / 1.25 = 0.64 of the reached tempo at the lowest. Met
      // once By key reached its Level target and stretched, CALIBRATION-PIANO-GRADES; was 0.75)
      // SPEC-WARMUP (2026-12-18): the warm-up sits under the take after it (tempo/warm.ts warmUnder: ≤ 80 % of it) — the
      // key session's last clean take can now finish under reached / 1.25 (its review entry is one take, no mark-faster
      // second one), so the warm floor is also 80 % of that next take, less one metronome mark's rounding
      const after = tp.takes.slice(tp.takes.indexOf(x) + 1).find((y) => y.t.drill.itemId === id && !y.t.warm);
      const floor = x.t.warm ? Math.min(0.64 * was, after ? 0.8 * after.nps * 0.97 : Infinity) : 0.85 * was;
      expect(x.nps, `${id}: first By topic take ${x.nps.toFixed(2)} nps after ${was.toFixed(2)} reached By key`).toBeGreaterThanOrEqual(floor - 1e-6);
    }
    expect(n, 'no item of the key session met again By topic').toBeGreaterThan(0);
  });

  it('…and its level: By topic opens on a scale form already played By key (placed by that achievement), not below it', () => {
    const lv = topicFam('scales').levels;
    const played = new Set(key.filter(timed).map((x) => x.t.drill.itemId));
    // the topic levels holding an item the key session played in this key
    const holds = lv.map((l, i) => (l.specs.some((_, k) => specDrills(l, k, order).some((d) => d.spec.key === K && played.has(d.itemId))) ? i : -1)).filter((i) => i >= 0);
    expect(holds.length, 'no topic level holds a By key item').toBeGreaterThan(0);
    const first = tp.takes.find((x) => x.t.kind === 'main')!;
    const at = lv.findIndex((l) => l.id === first.t.level.id);
    expect(at, `topic opened at ${first.t.level.id}, By key played levels ${holds.map((i) => lv[i].id).join(' ')}`).toBeGreaterThanOrEqual(Math.min(...holds));
    expect(played.has(first.t.drill.itemId), `topic opened on ${first.t.drill.itemId}, never played By key`).toBe(true);
  });
});

describe('one achievement memory: the daily workout reads and writes the same store', () => {
  const S = { courseStart: { keys: { report: 'bit' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings;
  const DS = { instrument: 'piano', keyOrder: order } as never;
  const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
  const ctxOf = (items: Record<string, ItemState>, day: string): Ctx => ({ s: S, ds: DS, items, course: 'keys', day, T: 30, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {} }) as Ctx;
  /** Today's workout's drill blocks as App.tsx runTargetBlock builds them. */
  const workout = (items: Record<string, ItemState>, t0: number): Take[] => {
    const day = new Date(t0).toISOString().slice(0, 10);
    const plan = daPlan(ctxOf(items, day));
    const out: Take[] = [];
    let now = t0;
    for (const b of plan?.blocks ?? []) {
      if (b.target.kind !== 'rung' || !b.target.cells?.length) continue;
      const tier = matrixTierOf(S, DS, items, {});
      const all = keyMatrix(P, tier, items, { jazz: true, day, instrument: 'piano', tracks: { tracks: ['jazz' as const], electives: [] } });
      const by = new Map(all.map((x) => [cellKey(x), x]));
      const cells = b.target.cells.map((k) => by.get(k)!).filter(Boolean);
      if (!cells.length) continue;
      const fam = planFamily(cells.map((cell) => ({ cell, why: 'strengthen' as const })));
      const r = sessionOf(fam, { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true, minutes: b.minutes }, items, now, { minutes: b.minutes });
      out.push(...r.takes);
      now = r.now + 60_000;
    }
    return out;
  };
  const items: Record<string, ItemState> = {};
  const w1 = workout(items, T0);
  const afterW: Record<string, ItemState> = JSON.parse(JSON.stringify(items));
  // By topic and By key the next day, then the workout again
  const tp = sessionOf(topicFam('scales'), { ...TOPIC_BG, minutes: 16 }, items, T0 + DAY, { minutes: 16 });
  const afterT: Record<string, ItemState> = JSON.parse(JSON.stringify(items));
  // (four workouts: an item owed a check is back 2 to 3 sessions later, returns.ts, and a clean learner is served new steps first)
  const w2 = [2, 3, 4, 5].flatMap((d) => workout(items, T0 + d * DAY));
  if (PRINT) console.log(`workout 1: ${w1.length} takes (${new Set(w1.map((x) => x.t.drill.itemId)).size} items); topic ${tp.takes.length}; workout 2: ${w2.length}`);

  it('the workout writes the store the axes read: By topic opens a workout item from the workout\'s tempo', () => {
    const seen = new Set<string>();
    let n = 0;
    for (const x of tp.takes) {
      const id = x.t.drill.itemId;
      const was = reachedNps(afterW, x.t);
      if (!(was > 0) || seen.has(id) || x.t.kind !== 'main' || x.t.stage === 'free' || x.t.variation) continue;
      seen.add(id);
      n++;
      // An item the workout never played itself reads its SIBLINGS' newest clean tempo (achievement.ts, review N3: the item played
      // clean last). A sibling By topic opened earlier in the same session is a notch under the workout's reach (RETURN_SHARE), so
      // this item opens a notch under that one: two notches, never from scratch. Since the frontier workout (commit 53fad2505) plays other
      // sibling kinds of the same scale, the item met here is such a second step (3.43 after 4.07 = 0.84).
      const own = achieved(afterW, x.t.drill, T0).ownLast > 0;
      const share = x.t.warm ? 0.75 : own ? 0.85 : RETURN_SHARE * RETURN_SHARE - 0.01;
      expect(x.nps, `${id}: By topic ${x.nps.toFixed(2)} after the workout's ${was.toFixed(2)}`).toBeGreaterThanOrEqual(share * was - 1e-6);
    }
    expect(n, 'By topic met no item of the workout').toBeGreaterThan(0);
  });

  it('the workout reads it back: an item By topic raised opens there in the next workout', () => {
    const seen = new Set<string>();
    let n = 0;
    for (const x of w2) {
      const id = x.t.drill.itemId;
      const was = reachedNps(afterT, x.t);
      if (!(was > 0) || seen.has(id) || x.t.kind !== 'main' || x.t.stage === 'free' || x.t.variation) continue;
      seen.add(id);
      n++;
      expect(x.nps, `${id}: workout ${x.nps.toFixed(2)} after ${was.toFixed(2)} reached`).toBeGreaterThanOrEqual((x.t.warm ? 0.75 : 0.85) * was - 1e-6);
    }
    expect(n, 'the second workout met no item played before').toBeGreaterThan(0);
  });
});

// owner 2026-12-10 (jump between axes): "This exercise in all 12 keys" on a By key session opens By topic for the take's
// family, that key first (Drills.tsx runJump → coachBg.startKey); "More in this key" opens the key's By key session; Back
// to … resumes the run left from its saved state. The memory is the one item store either way (above).
describe('jump between axes: By topic opened from a By key session starts in that key', () => {
  const T0 = Date.UTC(2026, 11, 10, 8);
  for (const k of [7, 3, 10]) {
    it(`scales from the ${k} key session: the run opens in key ${k}, at that key's achievement`, () => {
      const items: Record<string, ItemState> = {};
      // the key session first (its scale climbs), then the jump
      sessionOf(keyFam(k, 1, items, T0), keyBg(1), items, T0, { minutes: 10 });
      const c = coachStart(topicFam('scales'), items, order, T0 + 3_600_000, { ...TOPIC_BG, startKey: k });
      expect(c.keys[0]).toBe(k);
      const t = coachTake(topicFam('scales'), c, items, order, () => true);
      expect(((t.drill.spec.key % 12) + 12) % 12).toBe(k);
      // the topic run's spiral keeps its size and visits the key first
      if (c.spiral) expect(c.spiral.slots[0].id).toBe(String(k));
    });
  }
  it('without startKey the topic run keeps its own order (where it left off)', () => {
    const c = coachStart(topicFam('scales'), {}, order, T0, { ...TOPIC_BG });
    const c7 = coachStart(topicFam('scales'), {}, order, T0, { ...TOPIC_BG, startKey: 7 });
    expect(c7.keys.length).toBe(c.keys.length);
    expect([...c7.keys].sort()).toEqual([...c.keys].sort());
  });
});
