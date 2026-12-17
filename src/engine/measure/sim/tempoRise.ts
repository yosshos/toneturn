// Owner 2026-12-09 (challenge-rises-without-rank): "the tempo never felt like it was racing up" — a clean take far above
// the goal ended the item. This harness metric drives the REAL coach (the key session: keySessionLadder + coachStart /
// coachTake / coachAfter; the topic run: a family in spiral mode) and the app's one take path (applyDrillTake) with a
// learner who plays every take clean, at a low tier, one session a day, and reads the climb past the goal:
//  - rise per session: an item's top clean ♩ in a session minus its top in the item's previous session, over items whose
//    goal (the level's target, itemTargetBpm) was already met before — it must be > 0 (the challenge keeps rising);
//  - within the session: the top clean ♩ after the first clean take at the goal, minus that take's ♩ (> 0 = it climbed on).
// Pure apart from the catalogue import.

import '../../topics';
import { families, itemTargetBpm } from '../../drills/plan';
import { coachAfter, coachStart, coachTake, type CoachBackground, type CoachState } from '../../drills/coach';
import { newItem } from '../../drills/ladder';
import { applyDrillTake } from '../../drills/exerciseGroup';
import { withStageTake } from '../../drills/rubato';
import { bandOfBpm, thresholds } from '../../drills/analyze';
import { keySessionLadder, subDrill } from '../../drills/stages';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../../drills/types';
import type { FamilyDef } from '../../drills/generate';

export interface TempoRiseResult {
  /** Mean rise (♩) per session of an item's top clean tempo, items past their goal before the session. */
  risePerSession: number;
  /** The same as a share of the previous top. */
  riseShare: number;
  /** Mean rise (♩) within a session after the first clean take at the goal. */
  riseAfterGoal: number;
  /** Item-sessions measured (past the goal / goal met within). */
  n: number;
  nWithin: number;
}

const cleanMetrics = (bpm: number, nps: number, d: Parameters<typeof bandOfBpm>[0], free: boolean): TakeMetrics => {
  const sd = 0.7 * thresholds(bandOfBpm(d, bpm)).sd;
  return { verdict: 'clean', bpm, nps, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: free ? null : sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
};

/**
 * `mode` 'key': the key session in C major at `tier`; 'topic': the scales family's first `levels` levels in spiral mode.
 * `sessions` days, `minutes` each; `trace`: one line per item that met its goal in a session (its first ♩ at the goal, its top after).
 */
export function tempoRise(o: { mode: 'key' | 'topic'; tier?: number; sessions?: number; minutes?: number; levels?: number; t0?: number; trace?: string[] }): TempoRiseResult {
  const fams = families('piano');
  const items: Record<string, ItemState> = {};
  const t0 = o.t0 ?? Date.parse('2026-12-01T08:00:00Z');
  const tops: Record<string, number>[] = [];
  const within: number[] = [];
  for (let day = 0; day < (o.sessions ?? 6); day++) {
    let now = t0 + day * 86_400_000;
    const fam: FamilyDef =
      o.mode === 'key'
        ? (keySessionLadder(fams, 0, 'major', o.tier ?? 1, items, { instrument: 'piano', now }) as FamilyDef)
        : (() => {
            const f = fams.find((x) => x.id === 'scales')!;
            return { ...f, levels: f.levels.slice(0, o.levels ?? 3) } as FamilyDef;
          })();
    const bg: CoachBackground = o.mode === 'key' ? { noProbe: true, skilled: true, minutes: o.minutes ?? 20 } : { skilled: true, noProbe: true, spiral: true, minutes: o.minutes ?? 20 };
    let c: CoachState = coachStart(fam, items, 'fifths-up', now, bg);
    const top: Record<string, number> = {};
    const goalAt: Record<string, number> = {};
    const after: Record<string, number> = {};
    for (let n = 0; n < 400; n++) {
      const t = coachTake(fam, c, items, 'fifths-up', () => true);
      const d = t.drill;
      const free = t.stage === 'free';
      const m = cleanMetrics(t.bpm, t.nps ?? 0, d, free);
      const st0 = items[d.itemId] ?? newItem(d);
      items[d.itemId] = free ? withStageTake(st0, 'free', m) : applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
      // the item's own tempo (♩ of the item's note value) — a take played in another note value counts by its pulse
      // (a side warm-up or lead-in is no evidence of the tempo reached: takeKindOf — the C left hand's warm-up at 80 %
      // read as its session top, 85 -> 68 every day)
      if (!free && t.kind === 'main' && !t.challenge && !t.variation && !t.warm && t.stage === null) {
        const bpm = t.bpm;
        const goal = itemTargetBpm(d);
        // (the closing visit is a short review by design — it opens a notch under the tempo reached and climbs STRETCH_RUN takes,
        // keyCoach "the closing is a review" — so it is no session top: an item met only there would read as a fall every day)
        if (!t.level.id.endsWith('~closing')) top[d.itemId] = Math.max(top[d.itemId] ?? 0, bpm);
        if (goalAt[d.itemId] === undefined && bpm >= goal - 0.5) goalAt[d.itemId] = bpm;
        else if (goalAt[d.itemId] !== undefined) after[d.itemId] = Math.max(after[d.itemId] ?? goalAt[d.itemId], bpm);
      }
      const played = t.play ? subDrill(d, t.play.per) : d;
      now += (free ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6) * 1000;
      const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
      for (const x of nx.items ?? []) {
        const { ceil: _c, ...cur } = items[x.itemId] ?? x;
        items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
      }
      c = nx.state;
      if (nx.end) break;
    }
    for (const [id, g] of Object.entries(goalAt)) {
      within.push((after[id] ?? g) - g);
      o.trace?.push(`d${day} ${id} goal ${items[id].targetBpm}: first at the goal ♩${g}, top after ${after[id] ?? '-'}`);
    }
    tops.push(top);
  }
  // rise per session: the item's previous session's top already at its goal
  const rises: number[] = [];
  const shares: number[] = [];
  const goalOf: Record<string, number> = {};
  for (const id of Object.keys(items)) goalOf[id] = items[id].targetBpm ?? 0;
  const last: Record<string, number> = {};
  for (const top of tops) {
    for (const [id, b] of Object.entries(top)) {
      const p = last[id];
      if (p !== undefined && goalOf[id] > 0 && p >= goalOf[id] - 0.5) {
        rises.push(b - p);
        shares.push((b - p) / p);
      }
      last[id] = Math.max(p ?? 0, b);
    }
  }
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0);
  return { risePerSession: mean(rises), riseShare: mean(shares), riseAfterGoal: mean(within), n: rises.length, nWithin: within.length };
}
