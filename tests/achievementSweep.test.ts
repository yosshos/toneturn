// Owner 2026-12-05 (one engine, two axes; spiral-one-engine-two-axes): what the learner achieved on an exercise in a key —
// the tempo reached, the clean takes, the stage — is ONE record that every module reads and writes. His tempo went back to
// the start when he switched from By key to By topic. The sweep: practise the A♭ scale (both hands, two octaves) in module
// A, open the same exercise and key in module B, and B's start tempo and stage must reflect A — for every pair of the
// modules that play technique items: By key (the key session), By topic (the family coach from the hub), today's plan
// (the coach walking cells), a teacher's timed assignment, a list run, and the level test (a writer only: it measures at
// its own tempo).
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachBackground, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder } from '../src/engine/drills/stages';
import { achieved, keysInProgress, reachedBpm } from '../src/engine/drills/achievement';
import { startBpm } from '../src/engine/tempo/firstTempo';
import { WARM_SHARE } from '../src/engine/tempo/warm';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { chalMemSet } from '../src/engine/challenge';

// each case is its own learner: the shared challenge memory (challenge.ts chalMem: β, the cross-module gap, the log) starts
// empty, as spiralSweep and the no-stall harness do — it leaked from case to case (key → key's challenge log and β moved
// key → topic's key session off its path, in local time only: the takes' wall clock vs the fixtures' local T0)
beforeEach(() => chalMemSet(null));

const order = 'fifths-up' as const;
const P = families('piano');
const fam = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const AB = 8;
const TIER = 4;
const T0 = Date.parse('2026-12-05T08:00:00');
const scales3 = fam('scales').levels.find((l) => l.id === 'scales-3')!;
/** The exercise under test: the A♭ major scale, both hands, two octaves (scales-3's first spec; the key session's A-4/A-6). */
const X: Drill = specDrills(scales3, 0, order).find((d) => d.spec.key === AB)!;

function metrics(t: CoachTake | { bpm: number; drill: Drill; stage?: unknown; nps?: number }, clean = true): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: clean ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** Save a take the way the screen does (applyTake, or the rubato stage for a free take). */
function save(items: Record<string, ItemState>, t: CoachTake, m: TakeMetrics, now: number): void {
  const d = t.drill;
  const s0 = items[d.itemId] ?? newItem(d);
  items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
}

/** Run a coach (any family, any background) for n takes with an always-clean player; returns the takes. */
function runCoach(f: FamilyDef, items: Record<string, ItemState>, bg: CoachBackground, n: number, now0: number, tweak?: (c: CoachState) => CoachState): CoachTake[] {
  let now = now0;
  let c = coachStart(f, items, order, now, bg);
  if (tweak) c = tweak(c);
  const out: CoachTake[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    out.push(t);
    const m = metrics(t);
    save(items, t, m, now);
    now += 40_000;
    const nx = coachAfter(f, c, t, m, items, order, now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return out;
}

const keyFam = (items: Record<string, ItemState>, now: number) => keySessionLadder(P, AB, 'major', TIER, items, { instrument: 'piano', now }) as FamilyDef;
/** Today's plan and a timed assignment: one-key cells walked by the coach (planFamily's shape). */
const cellFam = (): FamilyDef => ({ ...fam('scales'), levels: [{ ...scales3, keys: [AB], specs: scales3.specs.slice(0, 1), level: 1 }] }) as FamilyDef;
const topicBg: CoachBackground = { skilled: true, noProbe: true, gate: 'piano' };

type Mod = 'key' | 'topic' | 'today' | 'assign' | 'list' | 'test';

/** Module A practises the A♭ scale (both hands, two octaves). */
function practise(mod: Mod, items: Record<string, ItemState>, now: number): void {
  if (mod === 'key') runCoach(keyFam(items, now), items, { noProbe: true, skilled: true }, 30, now);
  else if (mod === 'topic') runCoach(fam('scales'), items, topicBg, 12, now, (c) => ({ ...c, keys: [AB, ...c.keys.filter((k) => k !== AB)], keyIdx: 0, side: null, lead: undefined }));
  else if (mod === 'today') runCoach(cellFam(), items, { skilled: true, noProbe: true, walk: true, resumeAt: 0 }, 10, now);
  else if (mod === 'assign') runCoach(cellFam(), items, { skilled: true, noProbe: true, exact: true, minutes: 10 }, 10, now);
  else if (mod === 'list') {
    // a list run (Drills.tsx bpmOf → startBpm), climbing a few ♩ per clean take as the ladder's raise does
    let bpm = startBpm(items, X, itemTargetBpm(X));
    for (let i = 0; i < 8; i++, bpm += 6) save(items, { drill: X, bpm, stage: null } as unknown as CoachTake, metrics({ drill: X, bpm }), now + i * 40_000);
  } else {
    // the level test: one clean take at its own tempo (it writes only the item's test tally)
    const bpm = Math.round(itemTargetBpm(X) * 1.2);
    items[X.itemId] = applyTake(items[X.itemId] ?? newItem(X), metrics({ drill: X, bpm }), bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(X), test: true }).state;
  }
}

/** Module B opens the same exercise and key: its first take on the A♭ scale both hands (♩ in X's own note value). */
function open(mod: Exclude<Mod, 'test'>, items: Record<string, ItemState>, now: number): { bpm: number; takes: CoachTake[]; warm: boolean; prev?: CoachTake } {
  const isX = (t: CoachTake) => t.drill.itemId === X.itemId && t.stage === null && t.kind !== 'warmup';
  if (mod === 'list') return { bpm: startBpm(items, X, itemTargetBpm(X)), takes: [], warm: false };
  const takes =
    mod === 'key'
      ? // (an hour's session: the key session picks its sub-areas by need, SPEC-WORKOUT-SUBAREA §4.10, and a short one may not reach the scale)
        runCoach(keyFam(items, now), items, { noProbe: true, skilled: true, minutes: 60 }, 80, now)
      : mod === 'topic'
        ? runCoach(fam('scales'), items, topicBg, 6, now)
        : mod === 'today'
          ? runCoach(cellFam(), items, { skilled: true, noProbe: true, walk: true, resumeAt: 0 }, 3, now)
          : runCoach(cellFam(), items, { skilled: true, noProbe: true, exact: true, minutes: 10 }, 3, now);
  const i = takes.findIndex(isX);
  const t = i >= 0 ? takes[i] : undefined;
  return { bpm: t ? t.bpm : -1, takes, warm: !!t?.warm, ...(i > 0 ? { prev: takes[i - 1] } : {}) };
}

const WRITERS: Mod[] = ['key', 'topic', 'today', 'assign', 'list', 'test'];
const READERS: Exclude<Mod, 'test'>[] = ['key', 'topic', 'today', 'assign', 'list'];

describe('shared achievement memory: practise in A, open in B', () => {
  for (const a of WRITERS)
    for (const b of READERS)
      it(`${a} → ${b}: the start tempo and the stage reflect what ${a} reached`, () => {
        const items: Record<string, ItemState> = {};
        practise(a, items, T0);
        const reached = reachedBpm(achieved(items, X));
        expect(reached, `${a} reached a tempo on the A♭ scale`).toBeGreaterThan(0);
        const { bpm, takes, warm, prev } = open(b, items, T0 + 3 * 3600_000);
        if (b === 'topic' && bpm < 0) {
          // By topic moved past the level (it is solid in 2 keys now): the memory held — never back to an easier level
          const ids = fam('scales').levels.map((l) => l.id);
          const main = takes.find((t) => t.kind === 'main')!;
          expect(ids.indexOf(main.level.id), `${a} → topic: ${main.level.id}`).toBeGreaterThan(ids.indexOf('scales-3'));
          return;
        }
        if (a === 'key' && b === 'key' && bpm < 0) {
          // SPEC-WARMUP Q6 (owner 2026-12-18): the scale no longer opens every key session — known from the session before,
          // it is a candidate like the rest and today's set (lead rotation) left it out: no take of it at all
          expect(takes.some((t) => t.drill.itemId === X.itemId), 'key → key: a take of the scale').toBe(false);
          return;
        }
        expect(bpm, `${b} plays the A♭ scale both hands`).toBeGreaterThan(0);
        // a notch under where A left it — never back to the start, never above it (the session's warm-up take is a share
        // of that start on purpose: tempoRule.ts WARM_SHARE)
        const floor = reached * 0.8 * (warm ? WARM_SHARE : 1);
        expect(bpm, `${a} → ${b}: start ♩${bpm} vs reached ♩${reached}${warm ? ' (warm-up)' : ''}`).toBeGreaterThanOrEqual(Math.floor(floor) - 1);
        // Never above where A left it — unless B's own clean take right before it already climbed there: 2026-12-09, owner
        // L-150 (2026-12-08) "a precise take climbs more, within the caps" with the key session's flow (owner 2026-11-26:
        // the next stage starts one step above the rung's last clean take). A precise contrary-motion take at ♩80 now
        // flows the A♭ scale (left at ♩83 by By topic) in at ♩88 — one capped step (≤ 10 %) over a take just played clean
        // in this session, not a tempo from nowhere. Any other source above the tempo reached still fails here.
        const npsOf = (bp: number, d: Drill) => (bp * Math.max(0.25, notesPerBeat(d))) / 60;
        const flowTop = prev && b === 'key' ? npsOf(prev.bpm, prev.drill) * 1.1 + 1e-6 : 0;
        const xNps = npsOf(bpm, X);
        if (xNps > npsOf(reached + 1, X)) expect(xNps, `${a} → ${b}: ♩${bpm} above ♩${reached} and over one step from the take before (♩${prev?.bpm})`).toBeLessThanOrEqual(flowTop);
        else expect(bpm).toBeLessThanOrEqual(reached + 1);
        if (b === 'topic') {
          // By topic starts where the learner left off: the A♭ key first, not C
          const main = takes.find((t) => t.kind === 'main')!;
          expect(main.drill.spec.key, `${a} → topic starts in A♭`).toBe(AB);
        }
        if (b === 'key') {
          // the stages under both hands in two octaves are had: no right hand / left hand alone again
          const codes = takes.slice(0, 4).map((t) => t.stageInfo?.code);
          expect(codes, `${a} → key: ${codes.join(' ')}`).not.toContain('A-1');
          expect(codes).not.toContain('A-2');
        }
      });
});

describe('shared achievement memory: the rules', () => {
  it("a list run's goal above the tempo reached never becomes another module's start (coach.ts:500, the audit)", () => {
    const items: Record<string, ItemState> = { [X.itemId]: { ...newItem(X), takes: 6, cleanBpm: 100, goalBpm: 140, last: '2026-12-04T10:00:00Z', history: [{ at: '2026-12-04T10:00:00Z', bpm: 100, cv: 0 }] } };
    expect(startBpm(items, X, itemTargetBpm(X), T0)).toBe(90);
    const takes = runCoach(cellFam(), items, { skilled: true, noProbe: true, walk: true, resumeAt: 0 }, 2, T0);
    // (a run of one item in one key, due for its measuring take: the declared warm-up on it at 80 % first — owner Q42,
    // L-149 2026-12-08 — then the measuring take at last time's finishing tempo — owner Q42/Q44, an item from before it:
    // the tempo reached, ♩100 — never from the goal ♩140)
    expect(takes[0].warm && takes[0].declared).toBe(true);
    expect(takes[0].bpm).toBe(80);
    expect(takes[1].coldCheck).toBe(true);
    expect(takes[1].bpm).toBe(100);
    expect(takes[1].bpm).toBeLessThan(140);
  });
  it('past the level target, By topic climbs from where the learner is — never capped back down to the target', () => {
    // (the family up to this level: 2026-12-23, the whole family now opens on the next step for a learner at 1.8 x the target here,
    // offerLevel.ts easyLevels, and this rule is about the run that does play the level)
    const here = { ...fam('scales'), levels: fam('scales').levels.slice(0, fam('scales').levels.indexOf(scales3) + 1) } as FamilyDef;
    const tgt = itemTargetBpm(X);
    const items: Record<string, ItemState> = { [X.itemId]: { ...newItem(X), takes: 20, cleanBpm: Math.round(tgt * 1.8), last: '2026-12-04T10:00:00Z', history: [{ at: '2026-12-04T10:00:00Z', bpm: Math.round(tgt * 1.8), cv: 0 }] } };
    // the declared warm-up on this item (owner Q42, L-149 2026-12-08), then its measuring take at
    // last time's finishing tempo (owner Q42/Q44: an item from before it, the tempo reached) — above the target, never
    // capped back down to it
    const [w, t] = runCoach(here, items, topicBg, 2, T0);
    expect(w.warm && w.declared).toBe(true);
    expect(w.drill.itemId).toBe(X.itemId);
    expect(t.drill.itemId).toBe(X.itemId);
    expect(t.coldCheck).toBe(true);
    expect(t.bpm).toBe(Math.round(tgt * 1.8));
    expect(t.bpm).toBeGreaterThan(tgt);
    // another key played before: the warm-up is still on this item (owner Q42: the same item as the take after it); then its
    // measuring take at last time's tempo
    const C = specDrills(scales3, 0, order).find((d) => d.spec.key === 0)!;
    // (C well under its target: ♩60 of ♩83 (72 %) when the target was the old Grade-3 speed; CALIBRATION-PIANO-GRADES §8.6
    // moved scales-3 to Level 2's speed, ♩66, where ♩60 is 91 % — C clean, the level solid in two keys, a run that rightly
    // moves on to the next level: another scenario. The fixture keeps its share, not its number; nothing asserted changes)
    const cBpm = Math.round(tgt * 0.72);
    // (a fresh copy: the run above warmed X up today, and a warmed-up item is not cold)
    const both = { [X.itemId]: { ...newItem(X), takes: 20, cleanBpm: Math.round(tgt * 1.8), last: '2026-12-04T10:00:00Z', history: [{ at: '2026-12-04T10:00:00Z', bpm: Math.round(tgt * 1.8), cv: 0 }] }, [C.itemId]: { ...newItem(C), takes: 4, cleanBpm: cBpm, last: '2026-12-03T10:00:00Z', history: [{ at: '2026-12-03T10:00:00Z', bpm: cBpm, cv: 0 }] } };
    const two = runCoach(here, both, topicBg, 2, T0);
    expect(two[0].warm && two[0].declared).toBe(true);
    expect(two[0].drill.itemId).toBe(X.itemId);
    expect(two[1].drill.itemId).toBe(X.itemId);
    expect(two[1].coldCheck).toBe(true);
    expect(two[1].bpm).toBe(Math.round(tgt * 1.8));
  });
  it('the same exercise in this key with another octave count counts (the comfort kind); other keys carry over capped at the target', () => {
    const o1 = specDrills(fam('scales').levels.find((l) => l.specs.some((s) => (s as { hands?: string }).hands === 'RL' && (s as { octaves?: number }).octaves === 1))!, 0, order).find((d) => d.spec.key === AB && d.spec.hands === 'RL')!;
    expect(o1.itemId).not.toBe(X.itemId);
    const items: Record<string, ItemState> = { [o1.itemId]: { ...newItem(o1), takes: 4, cleanBpm: 120, last: '2026-12-04T10:00:00Z', history: [{ at: '2026-12-04T10:00:00Z', bpm: 120, cv: 0 }] } };
    expect(startBpm(items, X, itemTargetBpm(X), T0)).toBe(108);
    const C = specDrills(scales3, 0, order).find((d) => d.spec.key === 0)!;
    expect(startBpm(items, C, 80, T0)).toBe(80);
    expect(startBpm(items, C, 200, T0)).toBe(102);
  });
  it('keys in progress lead a by-topic run, then the key practised last, then the order; closed keys last', () => {
    const items: Record<string, ItemState> = { [X.itemId]: { ...newItem(X), takes: 3, cleanBpm: 70, last: '2026-12-04T10:00:00Z' } };
    expect(keysInProgress(scales3, items, order)[0]).toBe(AB);
    // an arpeggio level never played: the learner's current key (A♭, the newest take anywhere) comes first
    const arp = fam('arpeggios').levels[0];
    expect(keysInProgress(arp, items, order)[0]).toBe(AB);
    expect(keysInProgress(arp, {}, order)[0]).toBe(0);
  });
});
