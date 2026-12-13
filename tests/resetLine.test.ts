// Owner 2026-12-14 (never-bare-not-yet): the reset line (SPEC-CLIMB-SYNC §9.2a) used to say "Last clean tempo" on a first-ever
// timed take, when no clean tempo exists. The one builder (tempoRule missGradeLine) now names what the reset really goes
// back to: today's last clean tempo with its number, else the start tempo and the next step, else the two-drop step.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachNext, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { missGrade, missGradeLine } from '../src/engine/drills/tempoRule';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';

const order = 'fifths-up' as const;
const P = families('piano');
const scales3 = P.find((f) => f.id === 'scales')!.levels.find((l) => l.id === 'scales-3')!;
const AB = 8;
const T0 = Date.parse('2026-12-05T08:00:00');
const cell: FamilyDef = { ...P.find((f) => f.id === 'scales')!, levels: [{ ...scales3, keys: [AB], specs: scales3.specs.slice(0, 1), level: 1 }] } as FamilyDef;

const take17 = (right: number): TakeMetrics => ({ verdict: 'not', accuracy: right / 17, wrong: 17 - right, missing: 0, hesitations: 0, nps: 2, worst: 1 }) as unknown as TakeMetrics;

function mk(t: CoachTake, clean: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: clean ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: clean ? 1 : 2 / 16, wrong: clean ? 0 : 14, missing: 0, ...(clean ? {} : { worst: 1 }), timingMean: 0, timingSD: (clean ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** A fresh learner on the Ab scale cell: every free take clean, then `cleans` clean timed takes, then one wrecked timed take. */
function firstReset(cleans: number): { nx: CoachNext; nextBpm: number; cleanBpm: number | null } | null {
  const items: Record<string, ItemState> = {};
  let now = T0;
  let c = coachStart(cell, items, order, now, { skilled: true, noProbe: true, walk: true, resumeAt: 0 });
  let timed = 0;
  let cleanBpm: number | null = null;
  for (let i = 0; i < 30; i++) {
    const t = coachTake(cell, c, items, order);
    const free = t.stage === 'free' || t.stage === 'quarters';
    const plain = t.stage === null && !t.warm && !t.challenge && !t.coldCheck && t.kind !== 'warmup';
    const clean = free || !plain || timed < cleans;
    if (plain) timed += clean ? 1 : 0;
    const m = mk(t, clean);
    const s0 = items[t.drill.itemId] ?? newItem(t.drill);
    items[t.drill.itemId] = free ? withStageTake(s0, t.stage as 'free' | 'quarters', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill), ...takeKindOf(t) }).state;
    now += 45_000;
    const nx = coachAfter(cell, c, t, m, items, order, now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    if (clean && plain) cleanBpm = t.bpm;
    c = nx.state;
    if (!clean && nx.grade === 'reset') {
      const nt = coachTake(cell, c, items, order);
      return { nx, nextBpm: nt.bpm, cleanBpm };
    }
    if (nx.end) break;
  }
  return null;
}

describe('the reset line names what it goes back to (never-bare-not-yet)', () => {
  it('missGrade: the anchor of a reset is the last clean tempo, else the start, else none', () => {
    expect(missGrade(take17(2), { n: 17, nps: 3, lastClean: 2 }).anchor).toBe('clean');
    expect(missGrade(take17(2), { n: 17, nps: 3, start: 2 }).anchor).toBe('start');
    expect(missGrade(take17(2), { n: 17, nps: 3 }).anchor).toBeUndefined();
    // a start at or above the take is no target
    expect(missGrade(take17(2), { n: 17, nps: 3, start: 4 }).anchor).toBeUndefined();
  });

  it('missGradeLine: a first-ever reset never says "last clean"; it gives the start tempo and the next step, EN and HE', () => {
    const g = missGrade(take17(2), { n: 17, nps: 3, start: 2 });
    const l = missGradeLine(g, 60)!;
    expect(l.en).not.toMatch(/last clean/i);
    expect(l.en).toContain('start tempo');
    expect(l.en).toContain('♩60');
    expect(l.en).toMatch(/then a step up/);
    expect(l.he).not.toContain('הנקי האחרון');
    expect(l.he).toContain('טמפו ההתחלה');
    expect(l.he).toContain('60');
    expect(l.he).toContain('ואז עולים צעד');
    // no anchor: the two-drop step, still with the next step
    const none = missGradeLine(missGrade(take17(2), { n: 17, nps: 3 }), 52)!;
    expect(none.en).not.toMatch(/clean tempo/i);
    expect(none.en).toContain('♩52');
    expect(none.en).toMatch(/then a step up/);
  });

  it('missGradeLine: with a clean tempo today it names it with its number', () => {
    const l = missGradeLine(missGrade(take17(2), { n: 17, nps: 3, lastClean: 2 }), 60)!;
    expect(l.en).toBe('Back to your last clean tempo, ♩60');
    expect(l.he).toContain('לטמפו הנקי האחרון');
    expect(l.he).toContain('60');
    // the other graded lines are unchanged
    expect(missGradeLine(missGrade(take17(16), { n: 17 }))).toBeNull();
    expect(missGradeLine(missGrade(take17(13), { n: 17 }))).toBeNull();
  });

  it('the coach: a reset on the first timed take of an item says the start tempo (and its number); after a clean one, the clean tempo', () => {
    const first = firstReset(0);
    expect(first, 'a reset on a first timed take').not.toBeNull();
    expect(first!.cleanBpm).toBeNull();
    expect(first!.nx.line.en, first!.nx.line.en).not.toMatch(/last clean/i);
    expect(first!.nx.line.en).toMatch(/start tempo/);
    expect(first!.nx.line.en).toContain(`♩${first!.nextBpm}`);
    expect(first!.nx.line.en.match(new RegExp(`♩${first!.nextBpm}`, 'g'))!.length, 'the tempo once').toBe(1);
    expect(first!.nx.line.he).not.toContain('הנקי האחרון');
    expect(first!.nx.line.he).toContain('טמפו ההתחלה');

    const later = firstReset(2);
    expect(later, 'a reset after two clean timed takes').not.toBeNull();
    expect(later!.nx.line.en).toMatch(/last clean tempo/i);
    expect(later!.nx.line.en).toContain(`♩${later!.nextBpm}`);
    expect(later!.nextBpm).toBe(later!.cleanBpm);
  });

  it('no reset line anywhere says "last clean" without a measured clean tempo (source guard on the hard-coded twins)', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/engine/drills/coach.ts', 'utf8');
    expect(src).not.toMatch(/Last clean tempo\./);
  });
});
