// Owner rule (hand-split-axis, 2026-12-13 G-flat fixes): a sub-area whose level offers each hand serves each hand, and
// the left hand is practised alone, not only inside hands-together takes. The By key session at Levels 1-4 left the
// arpeggios, sight-reading and vocabulary on the right hand: the candidate chosen per sub-area ignored the hands (an
// R-only rung kept winning), and a hand-split stage of several items per hand went on to the same hand's next item
// instead of the other hand. The real ladder and coach (as keySessionSubArea.test.ts), always-clean player, a few
// sessions in one key; the takes tallied by sub-area x hand (the By key map's R / L / Both columns).
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder } from '../src/engine/drills/stages';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { chalMemSet } from '../src/engine/challenge';
import type { SubGates } from '../src/engine/practice/subGate';
import { withKeyRound, type KeyRoundMap } from '../src/engine/practice/keyRound';
import { SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import { keyCells } from '../src/engine/sessionFrame/drills';

beforeEach(() => chalMemSet(null));

const P = families('piano');
const T0 = Date.parse('2026-12-01T09:00:00');
const DAY = 86_400_000;
const gatesAll = (g: number): SubGates => Object.fromEntries(SUB_AREAS.map((s) => [s.id, g])) as SubGates;
type Hand = 'R' | 'L' | 'RL';
type Tally = Record<string, Record<Hand, number>>;

function metrics(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** One key session as the screen runs it; every take counted under its sub-area and hand (the By key map's cell). */
function session(items: Record<string, ItemState>, map: KeyRoundMap, tally: Tally, o: { root: number; tier: number; minutes: number; now: number }) {
  const fam = keySessionLadder(P, o.root, 'major', o.tier, items, { instrument: 'piano', now: o.now, gates: gatesAll(o.tier), keyRound: map }) as FamilyDef;
  const round = fam.keyRound!;
  const stored = round.fresh ? withKeyRound(map, round) : map;
  let now = o.now;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: o.tier >= 2, minutes: o.minutes });
  for (let n = 0; n < 400; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = metrics(t);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
    const area = t.level.stage?.area;
    if (area && !t.level.stage!.closing && !t.variation) {
      const h = (d.spec as { hands?: string }).hands;
      const row = (tally[area] ??= { R: 0, L: 0, RL: 0 });
      row[h === 'R' || h === 'L' ? h : 'RL']++;
    }
    now += 40_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return { fam, map: stored };
}

/** `sessions` sessions in one key (a day apart), the items and the round carried over. */
function walk(tier: number, sessions: number, root = 0, minutes = 30) {
  const items: Record<string, ItemState> = {};
  const tally: Tally = {};
  const hands = new Map<string, Set<Hand>>();
  let map: KeyRoundMap = {};
  for (let s = 0; s < sessions; s++) {
    const r = session(items, map, tally, { root, tier, minutes, now: T0 + s * DAY });
    map = r.map;
    // the hands each sub-area's cells offer in this key (the By key map's columns that occur)
    for (const c of keyCells(r.fam).cells) (hands.get(c.row) ?? hands.set(c.row, new Set()).get(c.row)!).add(c.col as Hand);
  }
  return { tally, hands };
}

const AREAS: PianoSubId[] = ['arpeggios', 'reading', 'vocabulary'];

describe('the left hand is served alone in the arpeggios, sight-reading and vocabulary (owner 2026-12-13)', () => {
  // (vocabulary opens at Level 2; Level 1 has only the arpeggios and the fresh reading item; an R-only rung stays in the
  // round by the week's coverage — the relative-minor licks, six right-hand items —, so the left hand's share is bounded below, not equal)
  for (const root of [0, 6])
    for (const tier of [1, 2, 3, 4])
      it(`root ${root}, Level ${tier}: over a few sessions each sub-area serves every hand its cells offer, the left hand alone at least a quarter as often as the right`, () => {
        const { tally, hands } = walk(tier, 7, root);
        let checked = 0;
        for (const a of AREAS) {
          const offered = hands.get(a);
          if (!offered || !offered.has('R') || !offered.has('L')) continue;
          checked++;
          const row = tally[a] ?? { R: 0, L: 0, RL: 0 };
          // (every cell the session's ladder offers: R, L and, where the sub-area has a hands-together item, Both)
          for (const h of offered) expect(row[h], `${a} ${h} (${JSON.stringify(row)})`).toBeGreaterThan(0);
          expect(row.L * 4, `${a}: the left hand alone vs the right (${JSON.stringify(row)})`).toBeGreaterThanOrEqual(row.R);
        }
        expect(checked, 'a sub-area offering each hand was reached').toBeGreaterThan(0);
      }, 300_000);
});
