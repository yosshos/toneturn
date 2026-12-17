// Owner 2026-12-05 (A♭ major key session): the scale ran at ♩150 eighths, then the thirds started at ♩54 quarters with no
// word. Each exercise starts from its own last clean tempo (the comfort tempo of its kind, SPEC-KEY-SESSION-2 §3.2) — the
// thirds' last clean take in A♭ was the slow ♩30 eighths of their first stage — so the drop is by design; the coach now
// says so before the new tempo ('newSlower'), and the new exercise still climbs on every clean take.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder } from '../src/engine/drills/stages';
import { PHRASES, RESULT_CHARS } from '../src/engine/drills/coachPhrases';
import { SLOWER_SAY } from '../src/engine/drills/keyCoach';
import type { FamilyDef } from '../src/engine/drills/generate';

const fams = families('piano');
const T0 = Date.parse('2026-12-05T08:00:00');

function metrics(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.7 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** The owner's A♭ items as on 2026-12-01 (the snapshot behind the drills-freeze repro): the scale fluent, the thirds slow. */
const at = '2026-12-01T19:30:00.000Z';
const st = (itemId: string, bpm: number, stages: string[], last = at): ItemState => ({ ...newItem({ itemId, spec: { family: itemId.split(':')[0], kind: itemId.split(':')[1], key: 8, hands: itemId.split(':')[3] } } as never), itemId, cleanBpm: bpm, goalBpm: bpm, takes: 3, last, history: bpm ? [{ at: last, bpm, cv: 0.05 }] : [], stages }) as unknown as ItemState;
const OWNER: Record<string, ItemState> = Object.fromEntries(
  [
    st('scales:scale:8:R:o1', 120, ['A-1'], '2026-12-01T19:20:16.158Z'),
    st('scales:scale:8:L:o1', 120, ['A-2'], '2026-12-01T19:20:51.269Z'),
    st('scales:scale:8:RL:o1', 132, ['A-3'], '2026-12-01T19:21:13.773Z'),
    st('scales:scale:8:RL:o2', 160, ['A-4', 'A-6'], '2026-12-01T19:29:00.288Z'),
    st('scales:scale:8:RL:o3', 144, ['A-7'], '2026-12-01T19:30:07.869Z'),
    st('k-sharm:hl-3b:8:R:o1:op0', 30, ['B-1'], '2026-12-01T19:32:47.477Z'),
    st('k-sharm:hl-3b:8:L:o1:op0', 56, ['B-2'], '2026-12-01T19:38:36.042Z'),
  ].map((x) => [x.itemId, x]),
);

function run(tier: number) {
  const items: Record<string, ItemState> = { ...OWNER };
  const fam = keySessionLadder(fams, 8, 'major', tier, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true });
  const rows: { probe: boolean; rung: string; code: string; per: number | null; bpm: number | null; nps: number; line: string; say: string[]; sayHe: string[]; he: string }[] = [];
  for (let n = 0; n < 160; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = metrics(t);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(st0, 'free', m) : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    // (a variation take, variation.ts, is on its own item: not part of the straight climb read here)
    if (!t.variation) rows.push({ probe: !!t.probe, rung: t.stageInfo!.rung, code: t.stageInfo!.code, per: t.stage === 'free' ? null : (t.play?.per ?? null), bpm: t.stage === 'free' ? null : (t.play?.bpm ?? t.bpm), nps: t.stage === 'free' ? 0 : (t.nps ?? 0), line: nx.line.en, he: nx.line.he, say: nx.line.say ?? [], sayHe: nx.line.sayHe ?? [] });
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}

describe('owner 2026-12-05: a new exercise that starts slower says so', () => {
  for (const tier of [3, 5]) {
    it(`A♭ major, tier ${tier}: a new exercise far slower than the one before; the drop is said, and it climbs from there`, () => {
      const rows = run(tier);
      // SPEC-WARMUP Q6 (owner 2026-12-18): the scale no longer opens the session, so the owner's A♭ day starts on the
      // thirds (the scale comes later, and the thirds after it are a return). The rule now read: every move into an
      // exercise not yet played this session that starts far slower than the take before (a check take aside) says the
      // drop before the tempo — with the player's own data ("Your left hand's last clean on it: ♩112 quarters — a notch
      // under."), the fixed phrase only without any (SPEC-CLIMB-SYNC §9); L-127: the shown line stays one short line
      const why = /Your (left hand's |right hand's )?last clean on it: ♩\d+ \w+ — a notch under\.|^A new exercise, so it starts from its own tempo/;
      for (let i = 1; i < rows.length; i++) {
        const from = rows[i - 1];
        const to = rows[i];
        // (the fresh-material and closer visits hand over on their own lines: not this rule)
        if (!(to.nps > 0 && from.nps > 0) || to.probe || from.rung.startsWith('fresh-') || rows.slice(0, i).some((x) => x.rung === to.rung) || !(to.nps < from.nps * SLOWER_SAY)) continue;
        expect(from.line.length).toBeLessThanOrEqual(RESULT_CHARS);
        const k = from.say.findIndex((x) => why.test(x));
        expect(k, `${from.rung} → ${to.rung}: ${JSON.stringify(from.say)}`).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThan(from.say.length - 1);
      }
      // owner 2026-12-06: the right hand's thirds start from the left hand's data in A♭ (♩56 eighths), not from its own slow
      // first take (♩30 eighths: ♩54 quarters before)
      const i = rows.findIndex((r) => r.rung === 'k-sharm-3' && r.nps > 0);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(rows[i].nps).toBeGreaterThan(1.5);
      // challenge keeps rising: on clean takes the thirds never slow down, and they end their visit faster than they began
      const same: typeof rows = [];
      for (let k = i; k < rows.length && rows[k].rung === rows[i].rung; k++) if (rows[k].nps > 0) same.push(rows[k]);
      expect(same.length).toBeGreaterThan(1);
      for (let k = 1; k < same.length; k++) if (same[k].code === same[k - 1].code) expect(same[k].nps).toBeGreaterThanOrEqual(same[k - 1].nps - 1e-9);
      expect(Math.max(...same.map((r) => r.nps))).toBeGreaterThan(same[0].nps);
    });
  }
  it('a move to an exercise at about the same speed says nothing extra', () => {
    const rows = run(5);
    for (let k = 1; k < rows.length; k++) {
      const a = rows[k - 1];
      const b = rows[k];
      if (a.rung !== b.rung && b.nps >= a.nps * SLOWER_SAY && a.nps > 0) {
        expect(a.line).not.toContain(PHRASES.newSlower.en);
        expect(a.line).not.toMatch(/a notch under\./);
      }
    }
  });
});
