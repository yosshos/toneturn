// Owner 2026-12-05 (one engine, two axes): one tempo rule everywhere — a measured drop after a miss (tempoRule.ts, the
// weighted staircase of SPEC-PRACTICE-INTELLIGENCE §6.1), never up after a miss, "almost" holds; the challenge keeps rising
// over a successful session; the session opens with a warm-up under the working tempo; never the same take twice at one
// tempo after a clean one (key-session-must-develop). Simulated learners (fresh, mid, advanced) enter every planner that
// plays technique items: By key, By topic, today's plan, a timed assignment.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachBackground, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder } from '../src/engine/drills/stages';
import { afterMiss, missShare, MISS_MAX, warmBpm, WARM_SHARE } from '../src/engine/drills/tempoRule';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';

const order = 'fifths-up' as const;
const P = families('piano');
const fam = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const AB = 8;
const T0 = Date.parse('2026-12-05T08:00:00');
const scales3 = fam('scales').levels.find((l) => l.id === 'scales-3')!;
const X: Drill = specDrills(scales3, 0, order).find((d) => d.spec.key === AB)!;

type V = 'clean' | 'almost' | 'not';
function metrics(t: CoachTake, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: v === 'clean' ? 1 : 0.8, wrong: v === 'not' ? 2 : 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** The learner's history before the session: the A♭ scale both hands, two octaves (and its kind) at a share of its target. */
function profile(p: 'fresh' | 'mid' | 'advanced'): Record<string, ItemState> {
  if (p === 'fresh') return {};
  const share = p === 'mid' ? 0.85 : 1.6;
  const items: Record<string, ItemState> = {};
  for (const l of fam('scales').levels.slice(0, 4))
    l.specs.forEach((_, k) => {
      for (const d of specDrills(l, k, order)) {
        if (d.spec.key !== AB) continue;
        const bpm = Math.round(itemTargetBpm(d) * share);
        items[d.itemId] = { ...newItem(d), takes: 12, cleanBpm: bpm, rubato: { free: 2, quarters: 2 }, last: '2026-12-04T10:00:00Z', history: [{ at: '2026-12-04T10:00:00Z', bpm, cv: 0 }] };
      }
    });
  return items;
}

type Mod = 'key' | 'topic' | 'today' | 'assign';
const cellFam = (): FamilyDef => ({ ...fam('scales'), levels: [{ ...scales3, keys: [AB], specs: scales3.specs.slice(0, 1), level: 1 }] }) as FamilyDef;
function entry(mod: Mod, items: Record<string, ItemState>): { f: FamilyDef; bg: CoachBackground } {
  if (mod === 'key') return { f: keySessionLadder(P, AB, 'major', 4, items, { instrument: 'piano', now: T0 }) as FamilyDef, bg: { noProbe: true, skilled: true } };
  if (mod === 'topic') return { f: fam('scales'), bg: { skilled: true, noProbe: true, gate: 'piano' } };
  if (mod === 'today') return { f: cellFam(), bg: { skilled: true, noProbe: true, walk: true, resumeAt: 0 } };
  return { f: cellFam(), bg: { skilled: true, noProbe: true, exact: true, minutes: 12 } };
}

interface Row {
  t: CoachTake;
  v: V;
  /** Notes per second as played (the key session plays in eighths / triplets: compare speeds, not ♩). */
  nps: number;
}
function session(mod: Mod, p: 'fresh' | 'mid' | 'advanced', player: (i: number, t: CoachTake) => V, n = 30): Row[] {
  const items = profile(p);
  const { f, bg } = entry(mod, items);
  let now = T0;
  let c = coachStart(f, items, order, now, bg);
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    const v = t.stage === 'free' ? 'clean' : player(i, t);
    const m = metrics(t, v);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
    rows.push({ t, v, nps: t.stage === 'free' ? 0 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60) });
    now += 45_000;
    const nx = coachAfter(f, c, t, m, items, order, now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}

const MODS: Mod[] = ['key', 'topic', 'today', 'assign'];
const PROFILES = ['fresh', 'mid', 'advanced'] as const;
/** Misses every third timed take, "almost" every fifth. */
const missy = (i: number): V => (i % 3 === 2 ? 'not' : i % 5 === 4 ? 'almost' : 'clean');

describe('the one tempo rule (tempoRule.ts)', () => {
  // owner 2026-12-06 (SPEC-CLIMB-SYNC §9): one expected step, at most 5 % (one metronome mark) — it had been 4 steps, 15 %
  it('a miss drops one expected step, at most 5 %, more at slow speeds than at fast; never up', () => {
    expect(MISS_MAX).toBe(0.05);
    expect(missShare(1)).toBeCloseTo(MISS_MAX, 6);
    expect(missShare(8)).toBeLessThan(missShare(4));
    expect(missShare(8)).toBeGreaterThan(0.01);
    for (const bpm of [40, 60, 92, 132, 200]) for (const npb of [1, 2, 3, 4]) expect(afterMiss(bpm, npb)).toBeLessThan(bpm);
    expect(afterMiss(30, 2)).toBe(30);
    expect(warmBpm(100)).toBe(Math.round(100 * WARM_SHARE));
  });

  for (const mod of MODS)
    for (const p of PROFILES)
      describe(`${mod}, ${p} learner`, () => {
        it('never faster after a miss; a full miss is followed by a slower take of the same item; "almost" never rises', () => {
          const rows = session(mod, p, missy);
          for (let i = 1; i < rows.length; i++) {
            const a = rows[i - 1];
            const b = rows[i];
            if (a.v === 'clean' || a.nps <= 0 || b.nps <= 0 || b.t.drill.itemId !== a.t.drill.itemId || b.t.challenge) continue;
            expect(b.nps, `${mod}/${p} take ${i}: ${a.v} at ${a.nps.toFixed(2)} nps → ${b.nps.toFixed(2)}`).toBeLessThanOrEqual(a.nps + 1e-6);
            if (a.v === 'not' && a.t.bpm > 30 && mod !== 'key') expect(b.nps).toBeLessThan(a.nps);
          }
        });
        it('a successful session rises, and never repeats a clean take at the same tempo', () => {
          const rows = session(mod, p, () => 'clean');
          const timed = rows.filter((r) => r.nps > 0);
          expect(timed.length).toBeGreaterThan(2);
          // the challenge rises: the session's fastest take beats its first
          expect(Math.max(...timed.map((r) => r.nps)), `${mod}/${p}`).toBeGreaterThan(timed[0].nps);
          for (let i = 1; i < rows.length; i++) {
            const a = rows[i - 1];
            const b = rows[i];
            if (a.nps <= 0 || b.t.drill.itemId !== a.t.drill.itemId || b.t.stage !== null) continue;
            // the click thinning holds the tempo once on purpose (a thinner click is the raise)
            if (b.t.held || b.t.thin || (b.t.stageInfo && b.t.drill.click && b.t.drill.click !== 'all')) continue;
            expect(b.nps, `${mod}/${p} take ${i}: clean at ${a.nps.toFixed(2)} nps, then the same tempo`).not.toBeCloseTo(a.nps, 6);
          }
        });
        if (p !== 'fresh')
          it('the session opens under the working tempo (the warm-up)', () => {
            const rows = session(mod, p, () => 'clean', 6);
            const first = rows.find((r) => r.nps > 0)!;
            const reached = (Math.round(itemTargetBpm(X) * (p === 'mid' ? 0.85 : 1.6)) * notesPerBeat(X)) / 60;
            expect(first.nps, `${mod}/${p}: first take ${first.nps.toFixed(2)} vs reached ${reached.toFixed(2)}`).toBeLessThan(reached);
          });
      });
});
