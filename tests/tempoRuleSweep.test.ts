// Owner 2026-12-05 (one engine, two axes): one tempo rule everywhere — a measured drop after a miss (tempoRule.ts, the
// weighted staircase of SPEC-PRACTICE-INTELLIGENCE §6.1), never up after a miss, "almost" holds; the challenge keeps rising
// over a successful session; the session opens with a warm-up under the working tempo; never the same take twice at one
// tempo after a clean one (key-session-must-develop). Simulated learners (fresh, mid, advanced) enter every planner that
// plays technique items: By key, By topic, today's plan, a timed assignment.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachBackground, type CoachNext, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder } from '../src/engine/drills/stages';
import fs from 'node:fs';
import path from 'node:path';
import { afterMiss, dropNps, easierOffer, floorBpm, freeSlips, HOLDS_BACK, MIN_BPM, missBpm, missGrade, missShare, MISS_MAX, nextMissRun, PRECISE_FROM, PRECISE_FULL, precisionOf, retryStep, slowerBpm, slowerOffer, stepCap, stepCtx, takeQuality, upNps, type MissGradeName, type MissRun } from '../src/engine/tempo/step';
import { warmBpm, WARM_SHARE } from '../src/engine/tempo/warm';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';
import { missDrop } from '../src/engine/drills/keyCoach';
import { loopBpm } from '../src/engine/drills/slice';
import { hfFresh, hfStep } from '../src/ui/handsFree';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';

const order = 'fifths-up' as const;
const P = families('piano');
const fam = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const AB = 8;
const T0 = Date.parse('2026-12-05T08:00:00Z');
const scales3 = fam('scales').levels.find((l) => l.id === 'scales-3')!;
const X: Drill = specDrills(scales3, 0, order).find((d) => d.spec.key === AB)!;

type V = 'clean' | 'almost' | 'not' | MissGradeName;
/** The share right of a miss of each grade on a 16-note take (SPEC-CLIMB-SYNC §9.2a): 'not' is a real miss of grade "two"
 *  (6 wrong of 16: no free slip nor "almost" can hold it; well under a mastered tempo it is one step milder, still a drop). */
const SEV: Record<'not' | MissGradeName, { accuracy: number; wrong: number }> = { not: { accuracy: 10 / 16, wrong: 6 }, hold: { accuracy: 15 / 16, wrong: 1 }, one: { accuracy: 13 / 16, wrong: 3 }, two: { accuracy: 10 / 16, wrong: 6 }, reset: { accuracy: 2 / 16, wrong: 14 } };
function metrics(t: CoachTake, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  const miss = v !== 'clean' && v !== 'almost';
  const sev = miss ? SEV[v] : { accuracy: v === 'clean' ? 1 : 0.8, wrong: 0 };
  return { verdict: miss ? 'not' : v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: sev.accuracy, wrong: sev.wrong, missing: 0, ...(miss ? { worst: 1 } : {}), timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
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
function entry(mod: Mod, items: Record<string, ItemState>, minutes?: number): { f: FamilyDef; bg: CoachBackground } {
  const mn = minutes ? { minutes } : {};
  if (mod === 'key') return { f: keySessionLadder(P, AB, 'major', 4, items, { instrument: 'piano', now: T0 }) as FamilyDef, bg: { noProbe: true, skilled: true, ...mn } };
  if (mod === 'topic') return { f: fam('scales'), bg: { skilled: true, noProbe: true, gate: 'piano', ...mn } };
  if (mod === 'today') return { f: cellFam(), bg: { skilled: true, noProbe: true, walk: true, resumeAt: 0, ...mn } };
  return { f: cellFam(), bg: { skilled: true, noProbe: true, exact: true, minutes: minutes ?? 12 } };
}

interface Row {
  t: CoachTake;
  v: V;
  /** Notes per second as played (the key session plays in eighths / triplets: compare speeds, not ♩). */
  nps: number;
  /** What the coach answered (SPEC-CLIMB-SYNC §9.2a: the grade, Show me offered, a break, a spot fix). */
  nx?: CoachNext;
  m?: TakeMetrics;
}
function session(mod: Mod, p: 'fresh' | 'mid' | 'advanced', player: (i: number, t: CoachTake) => V | TakeMetrics, n = 30, minutes?: number): Row[] {
  const items = profile(p);
  const { f, bg } = entry(mod, items, minutes);
  let now = T0;
  let c = coachStart(f, items, order, now, bg);
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    const pv = t.stage === 'free' ? 'clean' : player(i, t);
    const m = typeof pv === 'string' ? metrics(t, pv) : pv;
    const v: V = typeof pv === 'string' ? pv : pv.verdict === 'clean' ? 'clean' : pv.verdict === 'almost' ? 'almost' : 'not';
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
    const row: Row = { t, v, m, nps: t.stage === 'free' ? 0 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60) };
    rows.push(row);
    now += 45_000;
    const nx = coachAfter(f, c, t, m, items, order, now);
    row.nx = nx;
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
            if (a.v === 'not' && a.t.bpm > 30 && mod !== 'key') expect(b.nps, `${mod}/${p} take ${i}: ${a.nx?.grade} miss at ${a.nps.toFixed(2)} nps`).toBeLessThan(a.nps);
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
            // the working tempo of the item the session opens on: the learner's reach on it where the profile has one (the
            // A♭ scale), else its own target (SPEC-WORKOUT-SUBAREA §4.10 / SPEC-WARMUP Q6: the key session's lead is chosen
            // by unit need, not always the scale, and a new item has no reach yet)
            const d0 = first.t.drill;
            const own = profile(p)[d0.itemId];
            // (2026-12-23: a run may open past the profile's own steps, on another form of the A♭ scale: the reach on that form is its evidence)
            const kin = reachedBpm(achieved(profile(p), d0, Date.parse('2026-12-05T08:00:00Z')));
            const reached = !own?.cleanBpm && kin > 0 ? (kin * notesPerBeat(d0)) / 60 : own?.cleanBpm ? (own.cleanBpm * notesPerBeat(d0)) / 60 : (itemTargetBpm(d0) * notesPerBeat(d0)) / 60;
            expect(first.nps, `${mod}/${p}: first take ${first.nps.toFixed(2)} (${d0.itemId}) vs reached ${reached.toFixed(2)}`).toBeLessThan(reached);
          });
      });
});

// SPEC-CLIMB-SYNC §9.2a (owner 2026-12-06): the size of the drop follows the size of the miss — one pure grade (missGrade)
// for every coach: hold / one / two / reset.
const take17 = (right: number, extra: Partial<TakeMetrics> = {}): TakeMetrics => ({ verdict: 'not', accuracy: right / 17, wrong: 17 - right, missing: 0, hesitations: 0, nps: 2, worst: 1, ...extra }) as unknown as TakeMetrics;
const runOf = (run: number, extra: Partial<MissRun> = {}): MissRun => ({ id: 'x', run, rights: [], bars: null, cleans: 0, ...extra });

describe('missGrade: the grade follows the size of the miss (§9.2a)', () => {
  it('16/17 right → hold; 13/17 → one; 10/17 → two; 2/17 → reset (and only reset offers Show me)', () => {
    expect(missGrade(take17(16), { n: 17 }).grade).toBe('hold');
    expect(missGrade(take17(13), { n: 17 }).grade).toBe('one');
    expect(missGrade(take17(10), { n: 17 }).grade).toBe('two');
    const r = missGrade(take17(2), { n: 17 });
    expect(r.grade).toBe('reset');
    expect(r.showMe).toBe(true);
    for (const k of [16, 13, 10]) expect(missGrade(take17(k), { n: 17 }).showMe).toBeUndefined();
  });
  it('free slips grow with the tempo band and the length: max(1, round(n / 16 × k)), k = 1 / 1.5 / 2', () => {
    expect(freeSlips(8, 1)).toBe(1);
    expect(freeSlips(16, 2)).toBe(1);
    expect(freeSlips(16, 3)).toBe(2);
    expect(freeSlips(32, 5)).toBe(4);
    expect(freeSlips(64, 1)).toBe(4);
    // 3 wrong of 32 at a fast band hold; the same at a slow band is a drop
    expect(missGrade({ ...take17(0), accuracy: 29 / 32, wrong: 3, nps: 6 } as TakeMetrics, { n: 32 }).grade).toBe('hold');
    expect(missGrade({ ...take17(0), accuracy: 29 / 32, wrong: 3, nps: 1.5 } as TakeMetrics, { n: 32 }).grade).toBe('one');
    // a slip within the free ones still drops when another factor is past "almost"
    expect(missGrade(take17(16, { worst: 1.8 }), { n: 17 }).grade).toBe('one');
  });
  it('the takes with no tempo penalty hold: the octave, a run-away with every note right, a cold / warm-up take', () => {
    expect(missGrade(take17(0, { octave: { shift: 12, scope: 'all', hand: null, bar: 1, line: { en: '', he: '' }, only: true } }), { n: 17 }).grade).toBe('hold');
    expect(missGrade(take17(17, { drift: { ms: -80, dir: 'rush', only: true } }), { n: 17 }).grade).toBe('hold');
    expect(missGrade(take17(2), { n: 17, warm: true }).grade).toBe('hold');
    // timing only (every note right): it drops only when a factor is past the miss threshold
    expect(missGrade(take17(17, { worst: 1.2 }), { n: 17 }).grade).toBe('hold');
    expect(missGrade(take17(17, { worst: 2 }), { n: 17 }).grade).toBe('one');
  });
  it('a second miss in a row is one grade harsher; the first is never escalated; never more than one step', () => {
    expect(missGrade(take17(16), { n: 17, run: runOf(1) }).grade).toBe('one');
    expect(missGrade(take17(13), { n: 17, run: runOf(1) }).grade).toBe('two');
    expect(missGrade(take17(10), { n: 17, run: runOf(1) }).grade).toBe('reset');
    expect(missGrade(take17(2), { n: 17, run: runOf(3) }).grade).toBe('reset');
    expect(missGrade(take17(13), { n: 17, run: runOf(0) }).grade).toBe('one');
  });
  it('a first miss at ≤ 85 % of the reliable tempo is held; a second one there takes its grade', () => {
    expect(missGrade(take17(13), { n: 17, nps: 4, reliable: 5 }).grade).toBe('hold');
    expect(missGrade(take17(13), { n: 17, nps: 4, reliable: 5, run: runOf(1) }).grade).toBe('one');
    // above 85 %: no forgiveness
    expect(missGrade(take17(13), { n: 17, nps: 4.5, reliable: 5 }).grade).toBe('one');
  });
  it('a miss above the best clean tempo drops no lower than today\'s last clean; a two never under it; a reset goes back to it', () => {
    const above = missGrade(take17(13), { n: 17, nps: 5, best: 4.8, lastClean: 4.8 });
    expect(above.grade).toBe('one');
    expect(above.floor).toBe(4.8);
    // ♩ coaches: the floor holds the one-mark drop at the last clean tempo (♩144 at 2 a beat = 4.8 nps)
    expect(missBpm(150, 2, above)).toBe(Math.max(afterMiss(150, 2), 144));
    const two = missGrade(take17(10), { n: 17, nps: 5, lastClean: 4.9 });
    expect(two.floor).toBe(4.9);
    expect(missBpm(150, 2, two)).toBe(147);
    const reset = missGrade(take17(2), { n: 17, nps: 5, lastClean: 4 });
    expect(reset.to).toBe(4);
    expect(missBpm(150, 2, reset)).toBe(120);
    // no clean take today: back to the coach's start tempo (missGrade ctx.start, when under the take), else two drops
    expect(missBpm(150, 2, missGrade(take17(2), { n: 17, nps: 5, start: 100 / 30 }))).toBe(100);
    expect(missBpm(150, 2, missGrade(take17(2), { n: 17, nps: 5 }))).toBe(afterMiss(afterMiss(150, 2), 2));
    // a reset at today's last clean tempo holds it and offers the floor help (hands separately / no click)
    const atLast = missGrade(take17(2), { n: 17, nps: 4, lastClean: 4 });
    expect(missBpm(120, 2, atLast)).toBe(120);
    expect(atLast.floorHelp).toBe(true);
  });
  it('the same bar twice (the rest clean) is a spot fix on it — the tempo holds; fatigue is a break, not a drop', () => {
    const spot = missGrade(take17(13, { worst: 0.6 }), { n: 17, bars: [2], run: runOf(1, { bars: [2] }) });
    expect(spot.grade).toBe('hold');
    expect(spot.spot).toBe(2);
    // another bar, or not the rest clean: a drop as usual
    expect(missGrade(take17(13, { worst: 0.6 }), { n: 17, bars: [3], run: runOf(1, { bars: [2] }) }).spot).toBeUndefined();
    expect(missGrade(take17(13, { worst: 1.3 }), { n: 17, bars: [2], run: runOf(1, { bars: [2] }) }).spot).toBeUndefined();
    const tired = missGrade(take17(9), { n: 17, run: runOf(2, { rights: [14 / 17, 12 / 17], cleans: 3 }) });
    expect(tired.grade).toBe('hold');
    expect(tired.rest).toBe(true);
    // not after 3 clean takes, or the share right not falling: no break
    expect(missGrade(take17(9), { n: 17, run: runOf(2, { rights: [14 / 17, 12 / 17], cleans: 2 }) }).rest).toBeUndefined();
    expect(missGrade(take17(13), { n: 17, run: runOf(2, { rights: [10 / 17, 12 / 17], cleans: 3 }) }).rest).toBeUndefined();
  });
  it('the visit memory: misses in a row counted, a clean or "almost" take clears them, a new item starts over', () => {
    let r = nextMissRun(null, 'a', 'clean', null);
    expect(r).toMatchObject({ id: 'a', cleans: 1, run: 0 });
    r = nextMissRun(r, 'a', 'not', missGrade(take17(13), { n: 17 }), [1]);
    expect(r).toMatchObject({ run: 1, bars: [1] });
    expect(nextMissRun(r, 'a', 'almost', null).run).toBe(0);
    expect(nextMissRun(r, 'b', 'not', missGrade(take17(13), { n: 17 })).run).toBe(1);
    // the octave / drift / warm-up holds are no evidence: the run is left as it was
    expect(nextMissRun(r, 'a', 'not', missGrade(take17(2), { n: 17, warm: true })).run).toBe(1);
  });
});

/** The first timed take k (after `warm` timed clean takes of the same item) where a miss of grade `g` is followed by a take of
 *  the same item — the row before, the miss and the row after. */
function gradedMiss(mod: Mod, g: MissGradeName): { prev: Row; a: Row; b: Row } | null {
  // (the key session is about 45 takes since the improvisation closer and the reading slot joined it: the miss may fall late
  // in it — the improvisation stage, which has no tempo ceiling, holds a same-item run there)
  for (let k = 2; k < 60; k++) {
    const rows = session(mod, 'fresh', (i) => (i === k ? g : 'clean'), 70);
    const a = rows[k];
    const prev = rows[k - 1];
    const b = rows[k + 1];
    if (!a || !b || !prev || a.v !== g) continue;
    // (a stretch take past the goal has its own rule — owner 2026-12-09: a miss there goes back to the goal tempo with a
    // thinner click, keySessionThin; met here once the Level 5 goal fell to the ABRSM speed, CALIBRATION-PIANO-GRADES)
    if (a.t.stretch || b.t.stretch) continue;
    if (a.t.stage !== null || a.t.challenge || a.t.warm || a.t.held || a.t.thin || prev.v !== 'clean' || prev.t.stage !== null || prev.t.challenge) continue;
    if (prev.t.drill.itemId !== a.t.drill.itemId || b.t.drill.itemId !== a.t.drill.itemId || b.t.stage !== null || b.t.challenge) continue;
    return { prev, a, b };
  }
  return null;
}

describe('every coach × grade (§9.2a)', () => {
  for (const mod of MODS)
    for (const g of ['hold', 'one', 'two', 'reset'] as const)
      it(`${mod}: a "${g}" miss`, () => {
        const r = gradedMiss(mod, g);
        expect(r, `${mod}/${g}: a miss followed by the same item`).not.toBeNull();
        const { prev, a, b } = r!;
        expect(a.nx?.grade).toBe(g);
        const npb = notesPerBeat(a.t.drill);
        const per = a.t.play?.per ?? 1;
        const at = a.nps;
        const last = prev.nps;
        if (g === 'hold') {
          expect(b.nps, `${mod}: held`).toBeCloseTo(at, 6);
          return;
        }
        expect(b.nps, `${mod}/${g}: ${at.toFixed(2)} → ${b.nps.toFixed(2)}`).toBeLessThan(at - 1e-6);
        // never under today's last clean tempo of the item (a reset goes back to it; a two stops at it)
        if (g !== 'one') expect(b.nps, `${mod}/${g}: floored at the last clean ${last.toFixed(2)}`).toBeGreaterThanOrEqual(Math.min(last, at) - 0.02 * at);
        // the size: one mark (key) / one measured drop (♩ coaches); a two is more than one, or the last clean
        const oneDown = mod === 'key' ? missDrop(at, per === 3 ? 2 : per) : (afterMiss(a.t.bpm, npb) * npb) / 60;
        if (g === 'one') expect(b.nps).toBeGreaterThanOrEqual(oneDown - 1e-6);
        if (g === 'two') expect(b.nps < oneDown - 1e-6 || Math.abs(b.nps - last) < 0.02 * at, `${mod}/two: ${b.nps.toFixed(2)} vs one mark ${oneDown.toFixed(2)}, last clean ${last.toFixed(2)}`).toBe(true);
        if (g === 'reset') {
          expect(a.nx?.showMe, `${mod}: Show me offered after a reset`).toBe(true);
          expect(Math.abs(b.nps - last), `${mod}/reset: back to the last clean ${last.toFixed(2)}, got ${b.nps.toFixed(2)}`).toBeLessThan(0.03 * at);
        } else expect(a.nx?.showMe).toBeUndefined();
      });
  it('the ladder: hold never counts toward lowering the goal; one counts one miss; two lowers at once; a reset goes back to today\'s clean', () => {
    const d = X;
    const at = '2026-12-05T09:00:00';
    const base = { ...newItem(d), goalBpm: 100, cleanBpm: 90, history: [{ at: '2026-12-05T08:30:00', bpm: 90, cv: 0 }] } as ItemState;
    const mk = (g: MissGradeName) => ({ ...metrics({ drill: d, bpm: 100, nps: (100 * notesPerBeat(d)) / 60, stage: null } as unknown as CoachTake, g) }) as TakeMetrics;
    const hold = applyTake(base, mk('hold'), 100, at, DEFAULT_DRILL_SETTINGS);
    expect(hold.state.fails).toBe(0);
    expect(hold.state.goalBpm).toBe(100);
    const one = applyTake(base, mk('one'), 100, at, DEFAULT_DRILL_SETTINGS);
    expect(one.state.fails).toBe(1);
    expect(one.state.goalBpm).toBe(100);
    // the second "one" in a row is a "two": the goal lowers (♩90: today's clean, the floor of ×0.9)
    expect(applyTake(one.state, mk('one'), 100, at, DEFAULT_DRILL_SETTINGS).state.goalBpm).toBe(90);
    const two = applyTake(base, mk('two'), 100, at, DEFAULT_DRILL_SETTINGS);
    expect(two.next.action).toBe('lower');
    expect(two.state.goalBpm).toBe(90);
    const reset = applyTake({ ...base, history: [{ at: '2026-12-05T08:30:00', bpm: 80, cv: 0 }] }, mk('reset'), 100, at, DEFAULT_DRILL_SETTINGS);
    expect(reset.state.goalBpm).toBe(80);
  });
});

/**
 * The staircase check (§9.2a "Check before build", Kaernbach 1991): a simulated learner with a fixed limit — clean with a
 * steep logistic chance around it, a miss's share right falling the further over it — plays long sessions in every coach.
 * The long-run clean share of the timed takes is reported (the spec's band: 75–85 %).
 */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/**
 * The learner's clean-take quality against its tempo relative to its limit (z): 1 up to Q_CURVE.r0, falling linearly to
 * Q_CURVE.qMin at the limit (and below it past the limit) — near-limit takes are worse, which is what the quality-graded
 * climb is for. PLACEHOLDER (2026-12-06): the owner's calibration takes (75 drill takes, 41 clean with timing) were too thin
 * and not monotone to fit (best fit r0 0.50 / q_min 0.71 at the grid edge, RMSE 0.27, Pearson +0.41 against tempo / the
 * item's best clean) — the conservative default r0 = 0.85, q_min = 0.3 is used; refit from calibration data.
 */
const Q_CURVE = { r0: 0.85, qMin: 0.3 };
const qAt = (z: number): number => (z <= Q_CURVE.r0 ? 1 : Math.max(Q_CURVE.qMin, 1 - ((1 - Q_CURVE.qMin) * (z - Q_CURVE.r0)) / (1 - Q_CURVE.r0)));
/** A clean take of quality q (timing alone measured): the timing SD that takeQuality reads as q (its curve inverted). */
function cleanAt(t: CoachTake, q: number): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { ...metrics(t, 'clean'), timingSD: (0.4 + ((1 - q) * 0.6) / 0.85) * th.sd } as TakeMetrics;
}
/** `flat`: every miss 13 of 16 right (grade "one": §9.2's single mark, the rule before §9.2a) — the comparison.
 *  `curve`: clean takes follow qAt (else the fixed 0.5 × the SD threshold, q ≈ 0.86). */
function staircaseShare(mod: Mod, seed: number, limitNps = 4, flat = false, curve = false): { share: number; n: number; z: number } {
  const rnd = mulberry(seed);
  let clean = 0;
  let n = 0;
  let zs = 0;
  const rows = session(mod, 'mid', (_i, t) => {
    const z = (t.nps ?? (t.bpm * notesPerBeat(t.drill)) / 60) / limitNps;
    const pClean = 1 / (1 + Math.exp((z - 1) / 0.05));
    if (rnd() < pClean) return curve ? cleanAt(t, qAt(z)) : 'clean';
    const right = flat ? 13 / 16 : Math.max(0, Math.min(15 / 16, 1 - 2.5 * Math.max(0, z - 0.9) - 0.3 * rnd()));
    const base = metrics(t, 'one');
    return { ...base, accuracy: right, wrong: Math.round(16 * (1 - right)) } as TakeMetrics;
  }, 400, 300);
  for (const r of rows.slice(20)) {
    if (r.nps <= 0 || r.t.stage !== null || r.t.challenge || r.t.warm) continue;
    n++;
    zs += r.nps / limitNps;
    if (r.v === 'clean') clean++;
  }
  return { share: n ? clean / n : 0, n, z: n ? zs / n : 0 };
}

describe('the staircase sim (§9.2a check before build)', () => {
  // the learner's limit at 2 notes a second: under every coach's target here, so no coach is capped by its target first
  it('reports the long-run clean share per coach; the graded drop never lowers it against the flat single mark', () => {
    const out: Record<string, string> = {};
    for (const mod of MODS) {
      const tot = { graded: { c: 0, n: 0 }, flat: { c: 0, n: 0 } };
      for (const flat of [false, true])
        // (a key session is short: five runs are 500 takes, a chance of 3 points either way. Sixty: 70 % graded, 71 % flat, before and after
        // the first-swing rule of 2026-12-24)
        for (const seed of Array.from({ length: mod === 'key' ? 60 : 5 }, (_, k) => k + 1)) {
          const r = staircaseShare(mod, seed, 2, flat);
          const t = flat ? tot.flat : tot.graded;
          t.c += r.share * r.n;
          t.n += r.n;
        }
      const g = tot.graded.c / Math.max(1, tot.graded.n);
      const f = tot.flat.c / Math.max(1, tot.flat.n);
      out[mod] = `graded ${(100 * g).toFixed(1)} % (n ${tot.graded.n}), flat ${(100 * f).toFixed(1)} %`;
      expect(tot.graded.n, mod).toBeGreaterThan(100);
      expect(g, `${mod}: ${out[mod]}`).toBeGreaterThanOrEqual(f - 0.02);
    }
    console.log('[staircase] long-run clean share (limit 2 nps):', JSON.stringify(out));
  }, 120_000);

  // the same learner whose clean takes get worse near its limit (Q_CURVE, a placeholder until refit from calibration
  // data); and the climb speed: an always-clean learner whose quality falls toward the item's target, takes to reach it
  it('with the quality curve: the long-run clean share per coach, and the takes to the target', () => {
    const out: Record<string, string> = {};
    for (const mod of MODS) {
      const tot = { c: 0, n: 0 };
      for (const seed of [1, 2, 3, 4, 5]) {
        const r = staircaseShare(mod, seed, 2, false, true);
        tot.c += r.share * r.n;
        tot.n += r.n;
      }
      expect(tot.n, mod).toBeGreaterThan(100);
      const climb = (['fresh', 'mid'] as const).map((pr) => {
        const rows = session(mod, pr, (_i, t) => cleanAt(t, qAt((t.nps ?? (t.bpm * notesPerBeat(t.drill)) / 60) / ((itemTargetBpm(t.drill) * notesPerBeat(t.drill)) / 60))), 300, 300);
        const k = rows.findIndex((r) => r.t.stage === null && r.t.bpm >= itemTargetBpm(r.t.drill) - 0.5);
        return k < 0 ? `never(${rows.length})` : `${k + 1}`;
      });
      out[mod] = `clean ${(100 * tot.c / Math.max(1, tot.n)).toFixed(1)} % (n ${tot.n}); takes to target fresh ${climb[0]}, mid ${climb[1]}`;
    }
    console.log(`[staircase+curve r0 ${Q_CURVE.r0} q_min ${Q_CURVE.qMin}]`, JSON.stringify(out));
  });
});

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

// SPEC-CLIMB-SYNC §9.2b (owner 2026-12-06): ONE tempo step, up and down — tempoStep in tempoRule.ts. Every caller keeps
// only its grid; no coach computes a step of its own.
describe('one tempo step for every coach (§9.2b)', () => {
  // Out of scope for now (each with its reason; the test checks every one still exists, so the list stays honest).
  // TODO(SPEC-CLIMB-SYNC §9.2b follow-up): route these through tempoStep too.
  const OUT_OF_SCOPE: Record<string, string> = {
    'engine/drumGames.ts': 'TODO: drum games climb by a fixed ♩ per round (a game round, not a graded take)',
    'engine/runCatcher.ts': 'TODO: Run Catcher game speeds (a game, no take metrics)',
    'ui/RunCatcher.tsx': 'TODO: Run Catcher game screen (a game, no take metrics)',
    'engine/rudimentRush.ts': 'TODO: Rudiment Rush game speeds (a game, no take metrics)',
    'ui/VoiceTimed.tsx': 'TODO: the sung phrase loop has its own run ladder (SPEC-SUNG-TIME)',
    'ui/Metronome.tsx': 'TODO: the Metronome trainer (manual ±1 ♩ and its own speed trainer, no takes)',
  };
  it('no coach computes a tempo step outside tempoRule.ts (callers keep only their grid and clamps)', () => {
    const root = path.resolve(__dirname, '../src');
    for (const f of Object.keys(OUT_OF_SCOPE)) expect(fs.existsSync(path.join(root, f)), `allow-listed ${f} exists`).toBe(true);
    const files = walk(root).filter((f) => /\.(ts|tsx)$/.test(f) && !/[\\/]engine[\\/]tempo[\\/]/.test(f) && !OUT_OF_SCOPE[path.relative(root, f).replace(/\\/g, '/')]);
    const banned = [
      // the step formulas the three old versions had: × (1 + stepCap …), the piece's 5 / 3 / 2 % curve, its margin factors
      /\(\s*1\s*\+\s*stepCap\(/,
      /\(\s*1\s*\+\s*expectedStep\(/,
      // the fixed redo shares (EncoreRun "× 0.9", the bar loop) and fixed climbs (× 1.03 / × 1.04)
      /(?:bpm|Bpm|tempo)\s*\*\s*1\.0[1-9]\b/,
      /\bstepPct\b/,
      /\bstepAfter\b/,
      /stepCap\([^)]*\)\s*\*\s*q\b/,
      /1\s*-\s*missShare\(/,
      // the fixed shares the other copies had (the coach's wave × 0.94, the piece's × 0.97 / 0.93 / 0.9, "Slower" × 0.9 …)
      /\bWAVE_BACK\b/,
      /(?:Math\.round|\br)\(\s*[\w.?]*(?:bpm|Bpm|tempo|best)[\w.]*\s*\*\s*(?:0\.[89]\d*|1\.0\d*)\s*\)/,
      /setBpm\(\(\w+\)\s*=>[^;]*\*\s*0\.\d/,
      // the climb's context assembled by hand (owner 2026-12-06: every caller builds it with tempoRule stepCtx)
      /(?:gradedUp|climbFrom|upNps|tempoStep)\([^;]*\{\s*(?:best|ceil|reliable|start):/,
    ];
    // a few lines that match the patterns but are not a step after a take
    const ALLOWED: [RegExp, RegExp, string][] = [
      // keyCoach missDrop snaps the one rule's share to the metronome marks (its grid), not a step of its own
      [/keyCoach\.ts$/, /const to = cur \* \(1 - missShare\(nps\)\)/, 'grid'],
      // stages upLimit: the grid's top (one mark at least), not the step
      [/drills[\\/]stages\.ts$/, /Math\.max\(at \* \(1 \+ stepCap\(at\)\), next/, 'grid'],
      // a new key's start from the best of the other keys (a transfer start, no take on this key yet)
      [/encore[\\/]phrase\.ts$/, /Math\.round\(best \* 0\.8\)/, 'transfer start'],
      // the drill creator's start tempo from a recording (no take of the drill yet)
      [/DrillCreator\.tsx$/, /Math\.round\(r\.bpm \* 0\.9\)/, 'creator start'],
      // a transcribed phrase's practice tempo from the recording (content, not a step)
      [/transcribe\.ts$/, /Math\.round\(o\.bpm \* 0\.8\)/, 'content tempo'],
    ];
    const bad: string[] = [];
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      src.split(/\r?\n/).forEach((l, i) => {
        if (/^\s*(\/\/|\*)/.test(l)) return;
        if (ALLOWED.some(([fr, lr]) => fr.test(f) && lr.test(l))) return;
        if (banned.some((b) => b.test(l))) bad.push(`${path.relative(root, f)}:${i + 1}: ${l.trim().slice(0, 120)}`);
      });
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  // (owner 2026-12-10, one challenge app-wide: a missed challenge's ceiling sizes only the next challenge — never the climb)
  it('stepCtx: the one context for every caller — best (the larger), target, today, reliable, no challenge ceiling; no catch-up toward a tempo missed today', () => {
    const now = Date.parse('2026-12-06T12:00:00Z');
    const it0 = { ...newItem(X), cleanBpm: 90, ceil: { nps: 4, at: '2026-12-01T00:00:00Z' }, history: [{ at: '2026-12-05T10:00:00Z', bpm: 90, cv: 0 }] } as ItemState;
    const o = stepCtx(it0, { npb: 2, now, targetBpm: 120, startBpm: 60 });
    expect(o.best).toBeCloseTo(3, 6);
    expect(o.ceil).toBeUndefined();
    expect(o.target).toBeCloseTo(4, 6);
    expect(o.start).toBeCloseTo(2, 6);
    expect(o.reliable).toBeGreaterThan(0);
    // the session's sharper knowledge: the larger best; a session's challenge ceiling stays out too
    expect(stepCtx(it0, { npb: 2, now, bestNps: 3.5, ceilNps: 3.8 })).toMatchObject({ best: 3.5 });
    expect(stepCtx(it0, { npb: 2, now, bestNps: 3.5, ceilNps: 3.8 }).ceil).toBeUndefined();
    // missed today at or under the reliable tempo: it isn't reliable today (no catch-up)
    expect(stepCtx(it0, { npb: 2, now, missedNps: o.reliable! - 0.1 }).reliable).toBeUndefined();
    expect(stepCtx(it0, { npb: 2, now, missedNps: o.reliable! + 0.5 }).reliable).toBe(o.reliable);
    // a piece chunk: its best only
    expect(stepCtx({ cleanBpm: 60 }, { npb: 2, now: 0, targetBpm: 100 })).toEqual({ best: 2, own: 2, target: 100 / 30 });
  });

  it('every "Slower" and miss drop is the one rule: hands-free redo, loop, ladder lower, wave back', () => {
    // two of the one rule's drops (tempoRule missBpm "two"): about 10 % slow, less when fast, never below the start / ♩30
    expect(slowerBpm(60, 2, undefined)).toBe(missBpm(60, 2, { grade: 'two' }));
    expect(slowerBpm(60, 2, undefined)).toBeLessThan(60);
    expect(slowerBpm(60, 2, undefined)).toBeGreaterThanOrEqual(Math.round(60 * 0.9) - 1);
    expect(slowerBpm(160, 4, undefined) / 160).toBeGreaterThan(slowerBpm(60, 2, undefined) / 60);
    expect(slowerBpm(31, 2, undefined)).toBe(30);
    expect(loopBpm(100, 2, undefined)).toBe(slowerBpm(100, 2, undefined));
    // acceptance 2026-12-08: the review's "Try at ♩N?" only when N is slower (at the start tempo it named the take's own)
    expect(slowerOffer(80, 2, 60)).toBe(slowerBpm(80, 2, 60));
    expect(slowerOffer(66, 2, 66)).toBeNull();
    expect(slowerOffer(66, 2, 80)).toBeNull();
    // S-100 (owner 2026-12-08): at the start tempo a miss offers free time (when the item has it), never the same tempo
    expect(easierOffer(80, 2, 60, true)).toEqual({ slower: slowerBpm(80, 2, 60) });
    expect(easierOffer(66, 2, 66, true)).toEqual({ free: true });
    expect(easierOffer(66, 2, 66, false)).toBeNull();
    // hands-free: a counted miss goes slower by its grade; a second one at the new tempo is a first miss there (#2)
    const mem = { current: hfFresh() };
    const base = { verdict: 'not', bpm: 100, nps: 100 / 30, accuracy: 0.8, wrong: 4, missing: 0, worst: 1, perNote: Array.from({ length: 16 }, (_, i) => ({ ok: i >= 4 })) } as unknown as TakeMetrics;
    const one = hfStep(base, { raise: null, mem, itemId: 'x', bpm: 100 });
    expect([one.step, one.bpm]).toEqual(['slower', missBpm(100, 2, { grade: 'one' })]);
    const b1 = one.bpm!;
    const two = hfStep({ ...base, bpm: b1, nps: b1 / 30 } as TakeMetrics, { raise: null, mem, itemId: 'x', bpm: b1 });
    expect([two.step, two.bpm]).toEqual(['slower', missBpm(b1, 2, { grade: 'one' })]);
    expect(hfStep(base, { raise: null, mem, itemId: 'x', bpm: two.bpm }).step).toBe('next');
  });

  // ── the review of 2026-12-06 (merge 76a27406): one regression test per finding ──
  describe('review 2026-12-06', () => {
    const miss = (bpm: number, extra: Partial<TakeMetrics> = {}) => ({ verdict: 'not', bpm, nps: bpm / 30, accuracy: 0.8, wrong: 4, missing: 0, worst: 1, perNote: Array.from({ length: 16 }, (_, i) => ({ ok: i >= 4 })), ...extra }) as unknown as TakeMetrics;
    const almost = (bpm: number) => ({ ...miss(bpm), verdict: 'almost', accuracy: 1, wrong: 0 }) as unknown as TakeMetrics;

    it('#1 holds count toward moving on; the third hold at one tempo steps back one mark; Drills, Licks and Encore share the rule', () => {
      // moving on: three not-clean takes in a row, holds included (an endless "almost" loop is impossible)
      const mem = { current: hfFresh() };
      expect(hfStep(almost(100), { raise: null, mem, itemId: 'x', bpm: 100 }).step).toBe('again');
      expect(hfStep(almost(100), { raise: null, mem, itemId: 'x', bpm: 100 }).step).toBe('again');
      expect(hfStep(almost(100), { raise: null, mem, itemId: 'x', bpm: 100 }).step).toBe('next');
      // staying on the item (the last lick, Encore's goal): never the same take indefinitely — the third hold steps back
      const st = { current: hfFresh() };
      for (let k = 0; k < 2; k++) expect(hfStep(almost(100), { raise: null, mem: st, itemId: 'x', bpm: 100, stay: true }).step).toBe('again');
      const back = hfStep(almost(100), { raise: null, mem: st, itemId: 'x', bpm: 100, stay: true });
      expect([back.step, back.bpm]).toEqual(['slower', missBpm(100, 2, { grade: 'one' })]);
      expect(HOLDS_BACK).toBe(3);
      // the pure rule itself
      let r = retryStep(null, 'x', 80, 'almost', null, { npb: 2, stay: true });
      r = retryStep(r.run, 'x', 80, 'almost', null, { npb: 2, stay: true });
      expect(retryStep(r.run, 'x', 80, 'almost', null, { npb: 2, stay: true }).step).toBe('back');
      // one rule for all: Drills' hands-free list run and handsFree's hfStep both run tempoRule retryStep
      const src = (f: string) => fs.readFileSync(path.resolve(__dirname, '../src/ui', f), 'utf8');
      expect(src('Drills.tsx')).toMatch(/retryStep\(hfRun\.current/);
      expect(src('handsFree.tsx')).toMatch(/retryStep\(mem\.retry/);
    });

    it('#2 the repeat escalation is the second miss in a row at one step — a tempo change starts over; no double stack in the key session', () => {
      const g1 = missGrade(take17(13), { n: 17, nps: 3 });
      expect(g1.grade).toBe('one');
      const run = nextMissRun(null, 'x', 'not', g1, null, 3);
      expect([run.nps, run.same]).toEqual([3, 1]);
      expect(missGrade(take17(13), { n: 17, nps: 3, run }).why).toBe('repeat');
      const lower = missGrade(take17(13), { n: 17, nps: 2.85, run });
      expect([lower.grade, lower.why]).toEqual(['one', 'size']);
      // the run itself still counts (fatigue, the same bar twice) across the tempo change
      expect(nextMissRun(run, 'x', 'not', lower, null, 2.85)).toMatchObject({ run: 2, same: 1, nps: 2.85 });
      // keyCoach sizes its own second-miss step back by the take's own grade, never the repeat on top of it
      expect(fs.readFileSync(path.resolve(__dirname, '../src/engine/drills/keyCoach.ts'), 'utf8')).toMatch(/mg\.why === 'repeat' \? mg\.base : mg\.grade/);
    });

    it('#3 the ladder counts misses in a row only on one day, at one tempo, with no "almost" between', () => {
      const d = X;
      const st0 = { ...newItem(d), goalBpm: 100 };
      const at = (day: number, k: number) => `2026-12-0${day}T10:0${k}:00Z`;
      // a miss today, another tomorrow: the count started over (no lowering)
      let r = applyTake(st0, miss(100), 100, at(1, 0));
      expect(r.state.fails).toBe(1);
      r = applyTake(r.state, miss(100), 100, at(2, 0));
      expect([r.next.action, r.state.fails]).toEqual(['again', 1]);
      // an "almost" between two misses clears it
      r = applyTake(r.state, almost(100), 100, at(2, 1));
      expect(r.state.fails).toBe(0);
      r = applyTake(r.state, miss(100), 100, at(2, 2));
      expect([r.next.action, r.state.fails]).toEqual(['again', 1]);
      // another tempo: a first miss there
      r = applyTake(r.state, miss(96), 96, at(2, 3));
      expect([r.next.action, r.state.fails]).toEqual(['again', 1]);
      // the same day and tempo: the second miss lowers
      r = applyTake(r.state, miss(96), 96, at(2, 4));
      expect(r.next.action).toBe('lower');
    });

    it('#4 the ladder grades a take once, at the speed it was played, and applies that grade to the goal', () => {
      const d = X;
      // 2 of 16 wrong: past the one free slip at 2 notes a second (♩60), within the two free at 6 (♩180) — a "one" as played
      const slow = (bpm: number) => miss(bpm, { wrong: 2, accuracy: 14 / 16 });
      expect(missGrade(slow(60), { nps: 2 }).grade).toBe('one');
      expect(missGrade(slow(60), { nps: 6 }).grade).toBe('hold');
      let r = applyTake({ ...newItem(d), goalBpm: 180 }, slow(60), 60, '2026-12-03T10:00:00Z');
      r = applyTake(r.state, slow(60), 60, '2026-12-03T10:01:00Z');
      expect(r.next.action).toBe('lower');
      // the second miss in a row at one step: "two" as played, applied to the goal ♩180 (the stored goal)
      expect(r.state.goalBpm).toBe(Math.min(179, Math.round((dropNps(6, { grade: 'two' }) * 60) / 2)));
      // …and the next ask is never faster than the miss just played (owner I4, drills no-stall 2026-12-10: a miss never
      // raises the tempo — the ♩60 take is not followed by ♩170)
      expect(r.next.bpm).toBe(60);
    });

    it('#5 the key session resets to the item\'s own start, not the rung\'s', () => {
      const src = fs.readFileSync(path.resolve(__dirname, '../src/engine/drills/keyCoach.ts'), 'utf8');
      const gd = src.slice(src.indexOf('const gradeDrop = '), src.indexOf('const floorMiss = '));
      expect(gd).not.toMatch(/dayStart\?\.\[s\.rung\]/);
      expect(src).toMatch(/start: c0\.ks!\.dayStartBy\?\.\[gid\]/);
    });

    it('#6 analyze\'s slip no longer overrides the free slips: the §9.2a formula is the rule', () => {
      // 3 of 16 wrong at 2 notes a second: past the one free slip — a "one", whatever analyze called it
      expect(missGrade(miss(60, { wrong: 3, accuracy: 13 / 16, slip: true } as Partial<TakeMetrics>), { nps: 2 }).grade).toBe('one');
      expect(missGrade(miss(60, { wrong: 1, accuracy: 15 / 16, slip: true } as Partial<TakeMetrics>), { nps: 2 }).grade).toBe('hold');
    });

    it('#7 a reset falls back to the start tempo (missGrade ctx), and the floors live in tempoRule', () => {
      const g = missGrade(take17(2), { n: 17, nps: 3, start: 2 });
      expect([g.grade, g.to]).toEqual(['reset', 2]);
      expect(missBpm(90, 2, g)).toBe(60);
      // a start above the take is no reset target (two drops instead)
      expect(missGrade(take17(2), { n: 17, nps: 3, start: 4 }).to).toBeUndefined();
      // hands-free and "Slower" floor at the drill's start, never above the take
      expect(slowerBpm(46, 2, 45)).toBe(45);
      expect(slowerBpm(40, 2, 45)).toBe(40);
      expect(floorBpm(80, undefined)).toBe(MIN_BPM);
      const mem = { current: hfFresh() };
      expect(hfStep(miss(46), { raise: null, mem, itemId: 'y', bpm: 46, start: 45 }).bpm).toBe(45);
      // no caller floors a drop at ♩30 / ♩40 itself
      for (const f of ['handsFree.tsx'])
        expect(fs.readFileSync(path.resolve(__dirname, '../src/ui', f), 'utf8'), f).not.toMatch(/Math\.max\((30|40), (to|p\.bpm|Math\.round\(b)/);
    });
  });

  it('the quality: the worst factor leads (× 0.6) with the mean (× 0.4); unmeasured factors do not count; a fault caps it', () => {
    const d = X;
    const th = thresholds(bandOfBpm(d, 100));
    const base = { verdict: 'clean' as const, bpm: 100, timingSD: 0.3 * th.sd, handsAbs: 0.3 * th.hands, cvR: null, cvL: null };
    expect(takeQuality(base, d)).toBe(1);
    // one factor at its limit (0.15), one perfect: 0.6 × 0.15 + 0.4 × 0.575
    expect(takeQuality({ ...base, handsAbs: th.hands }, d)).toBeCloseTo(0.6 * 0.15 + 0.4 * 0.575, 2);
    // the volume counts only when graded (MIDI), the dynamics goal when it has one
    expect(takeQuality({ ...base, velSD: th.vsd }, d)).toBe(1);
    expect(takeQuality({ ...base, velSD: th.vsd, vsdGraded: true }, d)).toBeLessThan(0.5);
    expect(takeQuality({ ...base, velSD: th.vsd, vsdGraded: true, src: 'mic' }, d)).toBe(1);
    expect(takeQuality({ ...base, bandHit: 0.85 }, d)).toBeLessThan(0.5);
    // the notes come first (SPEC-TAKE-VERDICT §3.1): 1 at 100 %, 0.15 at 95 %, evenly between; nothing lifts a take above them
    // (the take's own count: every error once, whatever its kind: verdict/count.ts)
    const e = (k: number, kind: 'replaced' | 'missing' | 'time' = 'replaced') => ({ errors: { n: k, of: 100, share: 1 - k / 100, list: Array.from({ length: k }, () => ({ kind, beat: 0 })), brushes: [] }, accuracy: 1 - k / 100 });
    expect(takeQuality({ ...base, ...e(0) }, d)).toBe(1);
    expect(takeQuality({ ...base, ...e(2) }, d)).toBeCloseTo(0.66, 2);
    expect(takeQuality({ ...base, ...e(5, 'missing') }, d)).toBeCloseTo(0.15, 2);
    expect(takeQuality({ ...base, ...e(3, 'time') }, d)).toBeLessThan(0.55);
    // a take stored without its count: its accuracy
    expect(takeQuality({ ...base, accuracy: 0.98 }, d)).toBeCloseTo(0.66, 2);
    // touch (MIDI): even against its line, spread out, one note in ten broken
    expect(takeQuality({ ...base, touchLine: { n: 60, dev: 4, out: 1 } }, d)).toBe(1);
    expect(takeQuality({ ...base, touchLine: { n: 60, dev: th.vsd, out: 1 } }, d)).toBeLessThan(0.5);
    expect(takeQuality({ ...base, touchLine: { n: 60, dev: 4, out: 6 } }, d)).toBeLessThan(0.5);
    expect(takeQuality({ ...base, touchLine: { n: 60, dev: 30, out: 20 }, src: 'mic' }, d)).toBe(1);
    expect(takeQuality({ ...base, verdict: 'not' }, d)).toBe(0);
  });

  it('the up half: stepCap × q; halved near the edge; × 0.6 after +25 % today; catch-up from ≤ 85 % of the reliable tempo; never past the target', () => {
    expect(upNps(2, 1)).toBeCloseTo(2 * (1 + stepCap(2)), 6);
    expect(upNps(2, 0.5)).toBeCloseTo(2 * (1 + stepCap(2) * 0.5), 6);
    // faster: a smaller share
    expect(upNps(6, 1) / 6).toBeLessThan(upNps(2, 1) / 2);
    // near the edge: a sloppy-clean take (q ≤ PRECISE_FROM) halved; a precise one (L-150) eased to NEAR_DAMP ** 0.5
    expect(upNps(2, 0.5, { best: 2.2 })).toBeCloseTo(2 * (1 + stepCap(2) * 0.5 * 0.5), 6);
    expect(upNps(2, 1, { best: 2.4 })).toBeCloseTo(2 * (1 + stepCap(2) * Math.SQRT1_2), 6);
    // a step from under the item's own best wins it back (2 → 2.4 = 2·(1+0.2): the full step reaches it)
    expect(upNps(2, 1, { best: 2.4, own: 2.4 })).toBeCloseTo(2.4, 6);
    expect(upNps(2, 1, { best: 2.3, own: 2.3 })).toBeCloseTo(2.3, 6);
    // the eased step already past it: eased as before; at or over it: eased
    expect(upNps(2, 1, { best: 2.19, own: 2.19 })).toBeCloseTo(2 * (1 + stepCap(2) * Math.SQRT1_2), 6);
    expect(upNps(6, 1, { best: 6, own: 6 })).toBeCloseTo(6 * (1 + stepCap(6) * Math.SQRT1_2), 6);
    expect(upNps(6, 0.5, { best: 6, own: 6 })).toBeCloseTo(6 * (1 + stepCap(6) * 0.5 * 0.5), 6);
    // the stall it fixes (spiral, 2026-12-07): back a notch under the item's ♩74 (2 notes a beat), the climb wins it back
    const b74 = (74 * 2) / 60;
    expect(upNps((68 * 2) / 60, 1, { best: b74, own: b74 }) * 30).toBeGreaterThanOrEqual(74 - 1e-6);
    expect(stepCtx({ cleanBpm: 74 }, { npb: 2, now: 0 }).own).toBeCloseTo(b74, 9);
    expect(upNps(2, 1, { start: 1.5 })).toBeCloseTo(2 * (1 + stepCap(2) * Math.sqrt(0.6)), 6);
    expect(upNps(2, 0.5, { start: 1.5 })).toBeCloseTo(2 * (1 + stepCap(2) * 0.5 * 0.6), 6);
    expect(upNps(2, 1, { target: 2.1 })).toBe(2.1);
    // catch-up: the cap doubles, up to the reliable tempo
    expect(upNps(2, 1, { reliable: 3 })).toBeCloseTo(2 * (1 + 2 * stepCap(2)), 6);
    expect(upNps(2, 1, { reliable: 2.5 })).toBeCloseTo(2.5, 6);
    // above 85 % of it: no catch-up
    expect(upNps(2, 1, { reliable: 2.2 })).toBeCloseTo(2 * (1 + stepCap(2)), 6);
  });

  it('L-150: at the same speed and context a precise take climbs noticeably more than a sloppy-clean one, within the cap', () => {
    // ♩70–80 in eighths (2.3–2.7 nps), near the best and the target, past +25 % today: the brakes that made both one mark
    for (const bpm of [70, 72, 75, 78, 80]) {
      const at = (bpm * 2) / 60;
      const ctx = { best: at * 1.05, target: at * 1.08, start: at / 1.3 };
      const step = (q: number) => upNps(at, q, ctx) / at - 1;
      const precise = step(1);
      const sloppy = step(PRECISE_FROM - 0.05);
      // relative to the largest step at that speed (stepCap): noticeably more (at least 1.5× the sloppy-clean share)
      expect(precise / stepCap(at)).toBeGreaterThan(1.5 * (sloppy / stepCap(at)));
      // never above the step's own cap (stepCap × q), never past the target
      expect(precise).toBeLessThanOrEqual(stepCap(at) + 1e-9);
      expect(upNps(at, 1, ctx)).toBeLessThanOrEqual(ctx.target + 1e-9);
    }
    // the brakes are unchanged for a sloppy-clean take
    expect(precisionOf(PRECISE_FROM)).toBe(0);
    expect(precisionOf(PRECISE_FULL)).toBe(1);
  });

  // every caller × quality band: a near-perfect, a middling and an at-the-limit clean take; the climb grows with q
  for (const mod of MODS)
    it(`${mod}: the climb grows with the take's quality`, () => {
      const climb = (sd: number): number | null => {
        const rows = session(mod, 'fresh', (_i, t) => {
          const m = metrics(t, 'clean');
          const th = thresholds(bandOfBpm(t.drill, t.bpm));
          return { ...m, timingSD: sd * th.sd } as TakeMetrics;
        }, 40); // (40: with the stretch takes left out a near-perfect learner's first graded pair can come past take 24)
        for (let k = 1; k < rows.length; k++) {
          const a = rows[k - 1];
          const b = rows[k];
          // (the stretch climb past the goal is one mark a clean take whatever its quality — owner 2026-12-09; not the graded
          // climb this checks. Met once the Level 5 goal fell to the ABRSM speed, CALIBRATION-PIANO-GRADES)
          if (b.t.stretch) continue;
          if (a.t.stage !== null || b.t.stage !== null || a.t.challenge || b.t.challenge || a.t.warm || a.t.held || b.t.thin || a.t.drill.itemId !== b.t.drill.itemId || !(a.nps > 0)) continue;
          return b.nps / a.nps;
        }
        return null;
      };
      const hi = climb(0.3);
      const lo = climb(0.95);
      expect(hi, `${mod}: a climb after a clean take`).not.toBeNull();
      expect(lo).not.toBeNull();
      expect(hi!, `${mod}: near-perfect ${hi} vs at the limit ${lo}`).toBeGreaterThanOrEqual(lo! - 1e-9);
      expect(lo!).toBeGreaterThan(1);
    });


});
