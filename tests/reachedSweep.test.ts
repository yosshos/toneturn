// Review round 1 of the spiral build (2026-12-05), B1/B2/S2: the tempo reached never decays because of easier takes, and
// warm-ups and lead-ins are no evidence of it.
//  - A learner past the target, five sessions on five days, the module changing every day (By topic, today's plan, an
//    assignment, By key, By topic): the start tempo of the A♭ scale never goes down and stays within 10 % of the best ever.
//  - A warm-up or lead-in take never changes the tempo reached on its item (in a session and in the ladder itself).
//  - A visit that ends on a miss: the key's return is at or under the tempo after the miss (never the missed tempo).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachBackground, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder } from '../src/engine/drills/stages';
import { startBpm } from '../src/engine/drills/achievement';
import { reachedOf, decayOf, DECAY_FLOOR } from '../src/engine/drills/reached';
import { afterMiss } from '../src/engine/drills/tempoRule';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';

const order = 'fifths-up' as const;
const P = families('piano');
const fam = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const AB = 8;
const DAY = 86_400_000;
const T0 = Date.parse('2026-12-05T08:00:00');
const scales3 = fam('scales').levels.find((l) => l.id === 'scales-3')!;
const X: Drill = specDrills(scales3, 0, order).find((d) => d.spec.key === AB)!;

type V = 'clean' | 'almost' | 'not';
function metrics(t: Pick<CoachTake, 'drill' | 'bpm' | 'stage' | 'nps'>, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: v === 'clean' ? 1 : 0.8, wrong: v === 'not' ? 2 : 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** Past the target: the A♭ items of the first scale levels at 1.5 × their target, played yesterday. */
function pastTarget(): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  for (const l of fam('scales').levels.slice(0, 4))
    l.specs.forEach((_, k) => {
      for (const d of specDrills(l, k, order)) {
        if (d.spec.key !== AB) continue;
        const bpm = Math.round(itemTargetBpm(d) * 1.5);
        const at = new Date(T0 - DAY).toISOString();
        items[d.itemId] = { ...newItem(d), takes: 12, cleanBpm: bpm, rubato: { free: 2, quarters: 2 }, last: at, history: [{ at, bpm, cv: 0 }] };
      }
    });
  return items;
}

type Mod = 'key' | 'topic' | 'today' | 'assign';
const cellFam = (): FamilyDef => ({ ...fam('scales'), levels: [{ ...scales3, keys: [AB], specs: scales3.specs.slice(0, 1), level: 1 }] }) as FamilyDef;
function entry(mod: Mod, items: Record<string, ItemState>, now: number): { f: FamilyDef; bg: CoachBackground } {
  if (mod === 'key') return { f: keySessionLadder(P, AB, 'major', 4, items, { instrument: 'piano', now }) as FamilyDef, bg: { noProbe: true, skilled: true } };
  if (mod === 'topic') return { f: fam('scales'), bg: { skilled: true, noProbe: true, gate: 'piano', spiral: true, minutes: 16 } };
  if (mod === 'today') return { f: cellFam(), bg: { skilled: true, noProbe: true, walk: true, resumeAt: 0 } };
  return { f: cellFam(), bg: { skilled: true, noProbe: true, exact: true, minutes: 12 } };
}

interface Row {
  t: CoachTake;
  v: V;
  c: CoachState;
  /** The item's reached tempo before and after the take was saved. */
  before: number;
  after: number;
}
function session(mod: Mod, items: Record<string, ItemState>, day: number, player: (i: number, t: CoachTake, c: CoachState) => V, n = 30, ent?: { f: FamilyDef; bg: CoachBackground }): Row[] {
  let now = T0 + day * DAY;
  const { f, bg } = ent ?? entry(mod, items, now);
  let c = coachStart(f, items, order, now, bg);
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    const v = t.stage === 'free' ? 'clean' : player(i, t, c);
    const m = metrics(t, v);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    const before = reachedOf(items[d.itemId]);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
    rows.push({ t, v, c, before, after: reachedOf(items[d.itemId]) });
    now += 45_000;
    const nx = coachAfter(f, c, t, m, items, order, now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}
const missy = (i: number): V => (i % 3 === 2 ? 'not' : i % 5 === 4 ? 'almost' : 'clean');

describe('the tempo reached (reached.ts)', () => {
  it('a learner past the target, five sessions, the module changing daily: the start never goes down, within 10 % of the best', () => {
    for (const player of [() => 'clean' as V, missy]) {
      const items = pastTarget();
      const target = itemTargetBpm(X);
      let prev = startBpm(items, X, target);
      let best = reachedOf(items[X.itemId]);
      (['topic', 'today', 'assign', 'key', 'topic'] as Mod[]).forEach((mod, day) => {
        session(mod, items, day, player);
        best = Math.max(best, items[X.itemId].cleanBpm);
        const start = startBpm(items, X, target);
        expect(start, `day ${day + 1} (${mod}): start ♩${start} after ♩${prev}`).toBeGreaterThanOrEqual(prev);
        expect(start, `day ${day + 1} (${mod}): start ♩${start}, best ever ♩${best}`).toBeGreaterThanOrEqual(Math.floor(0.9 * best) - 1);
        prev = start;
      });
    }
  });

  it('a warm-up or lead-in take never changes the tempo reached on its item', () => {
    let seen = 0;
    for (const mod of ['topic', 'today', 'assign'] as Mod[])
      for (const player of [() => 'clean' as V, missy]) {
        const rows = session(mod, pastTarget(), 0, player, 24);
        for (const r of rows)
          if (takeKindOf(r.t).kind) {
            seen++;
            expect(r.after, `${mod}: ${r.t.kind}${r.t.warm ? ' (warm)' : ''} ${r.t.drill.itemId} at ♩${r.t.bpm}`).toBe(r.before);
          }
      }
    expect(seen, 'no warm-up or lead-in take played').toBeGreaterThan(0);
  });

  it('in the ladder: a marked take is a trend point only, never the clean tempo or the pass log', () => {
    const at = (d: number) => new Date(T0 + d * DAY).toISOString();
    let s: ItemState = { ...newItem(X), takes: 5, cleanBpm: 120, last: at(0), history: [{ at: at(0), bpm: 120, cv: 0 }], passLog: [] };
    const take = (bpm: number, kind?: 'warm' | 'lead', v: V = 'clean', d = 1) => (s = applyTake(s, metrics({ drill: X, bpm, stage: null }, v), bpm, at(d), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(X), ...(kind ? { kind } : {}) }).state);
    take(96, 'warm');
    expect(reachedOf(s)).toBe(120);
    expect(s.cleanBpm).toBe(120);
    expect(s.passLog).toEqual([]);
    expect(s.history[s.history.length - 1].kind).toBe('warm');
    take(140, 'lead');
    expect(s.cleanBpm).toBe(120);
    expect(reachedOf(s)).toBe(120);
    // the day's working take replaces the marked point whatever its tempo, and an easier one never lowers the reached tempo
    take(100);
    expect(s.history[s.history.length - 1]).toMatchObject({ bpm: 100 });
    expect(s.history[s.history.length - 1].kind).toBeUndefined();
    expect(reachedOf(s)).toBe(120);
    take(130, undefined, 'clean', 2);
    expect(reachedOf(s)).toBe(130);
  });

  it('the best ever decays only slowly with time, never under the floor', () => {
    expect(decayOf('2026-12-01T00:00:00Z', '2026-12-10T00:00:00Z')).toBe(1);
    expect(decayOf('2026-11-01T00:00:00Z', '2026-12-05T00:00:00Z')).toBeGreaterThan(0.95);
    expect(decayOf('2025-01-01T00:00:00Z', '2026-12-05T00:00:00Z')).toBe(DECAY_FLOOR);
  });

  it('a visit that ends on a miss: the return is at or under the tempo after the miss', () => {
    // one level, its keys rotating: an acquired key's takes at the target are "almost" (so it never passes and leaves the
    // set); its visit runs long on "almost" at its 3rd and 4th takes and ends on its 5th, a miss (three misses in a row
    // would park the key instead)
    const one: FamilyDef = { ...fam('scales'), levels: [{ ...scales3, level: 1 }] } as FamilyDef;
    const target = itemTargetBpm(X);
    const player = (_i: number, t: CoachTake, c: CoachState): V => {
      const sp = c.spiral;
      if (!sp || t.kind !== 'main' || t.stage !== null || t.warm) return 'clean';
      const x = sp.slots.find((y) => y.id === sp.cur);
      if (!x?.acq) return 'clean';
      if (sp.visitTakes === 4) return 'not';
      return sp.visitTakes >= 2 || t.bpm >= target - 0.5 ? 'almost' : 'clean';
    };
    let returns = 0;
    for (const items of [pastTarget(), {} as Record<string, ItemState>]) {
      const rows = session('topic', items, 0, player, 60, { f: one, bg: { skilled: true, noProbe: true, spiral: true, minutes: 16 } }).filter((r) => r.t.kind === 'main' && r.t.stage === null && !r.t.warm);
      const left = new Map<string, { bpm: number; v: V; npb: number }>();
      let prev = '';
      for (const r of rows) {
        const id = r.t.drill.itemId;
        const k = `${r.t.level.id}:${r.t.drill.spec.key}`;
        const l = left.get(id);
        if (k !== prev && l && l.v === 'not') {
          returns++;
          expect(r.t.bpm, `back to ${id} at ♩${r.t.bpm} after a miss at ♩${l.bpm}`).toBeLessThanOrEqual(afterMiss(l.bpm, l.npb));
        }
        left.set(id, { bpm: r.t.bpm, v: r.v, npb: notesPerBeat(r.t.drill) });
        prev = k;
      }
    }
    expect(returns, 'no key came back after a missed visit').toBeGreaterThan(0);
  });
});
