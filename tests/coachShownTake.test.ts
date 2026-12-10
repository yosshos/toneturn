// Owner 2026-12-10 (screenshot ks-own-misses-he-390): between takes the coach's line already said "Nice. Left hand. One
// octave. ♩72 in quarters." while the staff, its fingering, the header and the stage chip still showed the right hand
// just played. The rule (coach.ts shownCoachTake, the one place every coach run reads — key session, By topic, the
// daily workout, its lick / lens variations): once the line announces the next take, the screen shows THAT take.
// Driven on the REAL key-session ladder and the REAL coach (coachStart / coachTake / coachAfter): after every take that
// switches hand, key or stage, the displayed drill is the coach's next-take drill.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, sameTakeView, shownCoachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';

const fams = families('piano');
const T0 = Date.parse('2026-12-10T08:00:00');

function cleanM(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.7 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}
const missM = (t: CoachTake): TakeMetrics => ({ ...cleanM(t), verdict: 'not', accuracy: 0.6, wrong: 6 }) as TakeMetrics;

type Switch = { kind: 'hand' | 'key' | 'stage' | 'item'; played: CoachTake; next: CoachTake; shown: CoachTake; ahead: boolean };
/** A key session take by take; after each take: the take just played, the coach's next take (read as the screen reads
 *  it, without moving the coach) and what the screen shows. */
function session(root: number, tier: number, player: (n: number, t: CoachTake) => TakeMetrics, max = 40) {
  const items: Record<string, ItemState> = {};
  const fam = keySessionLadder(fams, root, 'major', tier, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true });
  const out: Switch[] = [];
  let same = 0;
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = t.stage === 'free' ? cleanM(t) : player(n, t);
    const s0 = items[t.drill.itemId] ?? newItem(t.drill);
    items[t.drill.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    c = nx.state;
    if (nx.end) {
      // the session's end: nothing is announced, the take just played stays
      expect(shownCoachTake(t, null, { announced: true, end: true }).take).toBe(t);
      break;
    }
    // what the screen reads between takes (Drills.tsx cNextRaw): coachTake on the state after the take
    const next = coachTake(fam, c, items, 'fifths-up', () => true);
    // pure: read twice, the same take (the count-in plays what the screen showed)
    expect(coachTake(fam, c, items, 'fifths-up', () => true).drill.itemId).toBe(next.drill.itemId);
    const sh = shownCoachTake(t, next, { announced: true, end: false });
    if (sameTakeView(t, next)) {
      same++;
      expect(sh.ahead).toBe(false);
      expect(sh.take).toBe(t);
      continue;
    }
    const kind = t.drill.spec.key !== next.drill.spec.key ? 'key' : t.drill.spec.hands !== next.drill.spec.hands ? 'hand' : t.stageInfo?.code !== next.stageInfo?.code ? 'stage' : 'item';
    out.push({ kind, played: t, next, shown: sh.take, ahead: sh.ahead });
  }
  return { switches: out, same };
}

describe('shownCoachTake: the screen shows the take the line announces', () => {
  it('a clean key session: after every take that switches hand, key or stage, the shown drill = the next take', () => {
    const { switches } = session(0, 1, (_, t) => cleanM(t));
    const kinds = new Set(switches.map((s) => s.kind));
    // the owner's case is in it: right hand → left hand
    expect(kinds.has('hand')).toBe(true);
    expect(kinds.has('stage')).toBe(true);
    for (const s of switches) {
      expect(s.ahead).toBe(true);
      expect(s.shown.drill.itemId).toBe(s.next.drill.itemId);
      expect(s.shown.stageInfo?.code).toBe(s.next.stageInfo?.code);
      expect(s.shown.play?.bpm ?? s.shown.bpm).toBe(s.next.play?.bpm ?? s.next.bpm);
    }
    const rl = switches.find((s) => s.kind === 'hand' && s.played.drill.spec.hands === 'R' && s.next.drill.spec.hands === 'L');
    expect(rl).toBeTruthy();
    expect(rl!.shown.drill.spec.hands).toBe('L');
  });

  it('with misses mixed in (the same take again keeps its marks; a switch still shows the next take)', () => {
    const { switches, same } = session(7, 2, (n, t) => (n % 3 === 1 ? missM(t) : cleanM(t)));
    expect(same).toBeGreaterThan(0);
    expect(switches.length).toBeGreaterThan(0);
    for (const s of switches) expect(s.shown.drill.itemId).toBe(s.next.drill.itemId);
  });

  it('holds the take just played while something on screen points at it, or before the line is said', () => {
    const items: Record<string, ItemState> = {};
    const fam = keySessionLadder(fams, 0, 'major', 1, items, { instrument: 'piano', now: T0 }) as FamilyDef;
    const c = coachStart(fam, items, 'fifths-up', T0, { noProbe: true });
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const other: CoachTake = { ...t, drill: { ...t.drill, itemId: `${t.drill.itemId}:x` } };
    expect(shownCoachTake(t, other, { announced: true }).take.drill.itemId).toBe(other.drill.itemId);
    // Show me playing it / the spot fix's loop on its bars
    expect(shownCoachTake(t, other, { announced: true, hold: true }).take).toBe(t);
    // no line yet (the take is still being graded)
    expect(shownCoachTake(t, other, { announced: false }).take).toBe(t);
    // another stage of the same item, or another note value, is another view
    expect(sameTakeView(t, { ...t, stage: 'quarters' })).toBe(false);
    expect(sameTakeView(t, { ...t, play: { per: (t.play?.per ?? 1) + 1, bpm: 60 } })).toBe(false);
    // the same take at another tempo: the same staff (the line says the tempo)
    const faster: CoachTake = { ...t, bpm: t.bpm + 8 };
    expect(sameTakeView(t, faster)).toBe(true);
  });
});

describe('the dev-only challenge seam (window.__ttChal)', () => {
  it('forces the next n draws past chalDue\'s own gates, then counts down to nothing; the off switch still holds', async () => {
    const { chalCountStart, chalDue, chalOff } = await import('../src/engine/challenge');
    const g = globalThis as unknown as { window?: { __ttChal?: number | boolean } };
    const had = g.window;
    g.window = { __ttChal: 2 };
    try {
      const ch = chalCountStart();
      // a cold take with no streak: never a challenge by itself
      const o = { module: 'keySession' as const, tidy: 0, takes: 1, fails: 0, seed: 1, startedAt: 0, now: 1000, minutes: 15, coldPending: true };
      expect(chalDue(ch, o)).toBe(true);
      expect(g.window.__ttChal).toBe(1);
      chalOff.on = true;
      expect(chalDue(ch, { ...o, takes: 2 })).toBe(false);
      chalOff.on = false;
      expect(chalDue(ch, { ...o, takes: 3 })).toBe(true);
      expect(chalDue(ch, { ...o, takes: 4 })).toBe(false);
      g.window.__ttChal = true;
      expect(chalDue(ch, { ...o, takes: 5 })).toBe(true);
      expect(chalDue(ch, { ...o, takes: 6 })).toBe(false);
    } finally {
      g.window = had;
    }
  });
});
