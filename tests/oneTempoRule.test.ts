// Owner 2026-12-18 (Hanon No. 6 = Drills fingers-16, Level 4): the step card said "♩ 79→99" in 8ths, the first take showed ♩30
// in 16ths. One rule: the card (levelTempo.ts) and every take - the key session's run levels, the plain coach (Drills list,
// by topic, the daily workout) - get their note value and ♩ from the one function (stages.ts playOf, the card's call:
// a step names its own notes, 8ths or 16ths, never quarters).
//   TZ=UTC npx vitest run tests/oneTempoRule.test.ts
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachBackground, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds, notesPerBeat } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, playOf, takePlay } from '../src/engine/drills/stages';
import { startBpm } from '../src/engine/tempo/firstTempo';

import { levelTempoOf } from '../src/engine/drills/levelTempo';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';

const order = DEFAULT_DRILL_SETTINGS.keyOrder;
const T0 = Date.parse('2026-12-18T08:00:00');
const fams = families('piano');
const levelOf = (id: string): { fam: FamilyDef; l: LevelDef } => {
  for (const f of fams) {
    const l = f.levels.find((x) => x.id === id);
    if (l) return { fam: f, l };
  }
  throw new Error(id);
};

/** The card's note value (per beat): its target ♩ against the level's target notes a second. */
const cardPer = (l: LevelDef): number => Math.round((l.nps![1] * 60) / levelTempoOf(l)![1]);

function metrics(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage ? null : 0.7 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** A run of clean takes the way the screen plays them; every take is returned. */
function takes(fam: FamilyDef, bg: CoachBackground, n: number): CoachTake[] {
  const items: Record<string, ItemState> = {};
  let now = T0;
  let c = coachStart(fam, items, order, now, bg);
  const out: CoachTake[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(fam, c, items, order, () => true);
    out.push(t);
    if (process.env.DBG) process.stderr.write(`\n${i} ${t.drill.itemId} stage=${t.stage} bpm=${t.bpm} play=${JSON.stringify(t.play)} warm=${t.warm} kind=${t.kind}`);
    const m = metrics(t);
    const st0 = items[t.drill.itemId] ?? newItem(t.drill);
    items[t.drill.itemId] = t.stage ? withStageTake(st0, t.stage, m) : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill), ...takeKindOf(t) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, order, now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    c = nx.state;
    if (nx.end) break;
  }
  return out;
}

/** A take played in the note value the card names (a take in the item's own note value carries no `play`), its ♩ the same
 *  notes a second as the item's own ♩ says. */
function expectCardRule(t: CoachTake, per: number, what: string): void {
  const npb = notesPerBeat(t.drill);
  const shown = t.play ?? { per: npb, bpm: t.bpm };
  expect(shown.per, `${what}: ${t.drill.itemId} note value`).toBe(per);
  // the same notes a second in the other note value (a ♩ rounds to whole)
  expect(Math.abs((shown.bpm * per) / 60 - (t.bpm * npb) / 60), `${what}: ♩${shown.bpm} in ${per} vs ♩${t.bpm} own`).toBeLessThan(per / 60 + 1e-9);
  // and it is the one function's answer
  expect(playOf(t.drill, (t.bpm * npb) / 60, true).per, what).toBe(per);
}

const PATHS: Record<string, CoachBackground> = {
  'Drills list': { noProbe: true, gate: 'piano' },
  'by topic': { noProbe: true, gate: 'piano', spiral: true },
  'daily workout': { noProbe: true, walk: true, resumeAt: 0, minutes: 10 },
};

describe('one tempo rule: the card and every take name the same note value', () => {
  it('Hanon fingers-16: the card is ♩80→99 in 8ths; the first take (16ths ♩40 before) is in 8ths, on every plain path', () => {
    const { fam, l } = levelOf('fingers-16');
    expect(levelTempoOf(l)).toEqual([80, 99]);
    expect(cardPer(l)).toBe(2);
    const one = { ...fam, levels: [l] } as FamilyDef;
    for (const [name, bg] of Object.entries(PATHS)) {
      const ts = takes(one, bg, 10).filter((t) => t.stage === null);
      expect(ts.length, name).toBeGreaterThan(3);
      // the first take: the card's note value, near the card's start ♩
      expect(ts[0].play?.per, `${name}: first take`).toBe(2);
      expect(ts[0].play!.bpm, `${name}: first take ♩ (not 16ths ♩30-50)`).toBeGreaterThanOrEqual(levelTempoOf(l)![0]);
      for (const t of ts) expectCardRule(t, 2, name);
    }
  });

  it('Hanon fingers-17 / 18 (16ths at the target): ONE note value from the first take to the target - the card reads ♩48→60 / ♩50→72 in 16ths, no flip from 8ths near ♩60', () => {
    for (const [id, card] of [['fingers-17', [48, 60]], ['fingers-18', [50, 72]]] as const) {
      const { fam, l } = levelOf(id);
      expect(levelTempoOf(l), id).toEqual(card);
      expect(cardPer(l), id).toBe(4);
      const one = { ...fam, levels: [l] } as FamilyDef;
      for (const [name, bg] of Object.entries(PATHS)) {
        const ts = takes(one, bg, 12).filter((t) => t.stage === null);
        expect(ts.length, `${id} ${name}`).toBeGreaterThan(3);
        for (const t of ts) expectCardRule(t, 4, `${id} ${name}`);
      }
    }
  });

  it('a scale step (scales-3, 8ths): every plain path plays it in the card’s note value and ♩', () => {
    const { fam, l } = levelOf('scales-3');
    const per = cardPer(l);
    const one = { ...fam, levels: [l] } as FamilyDef;
    for (const [name, bg] of Object.entries(PATHS)) {
      const ts = takes(one, bg, 8).filter((t) => t.stage === null);
      expect(ts.length, name).toBeGreaterThan(2);
      for (const t of ts) expectCardRule(t, per, name);
    }
  });

  it('a key session run level (fingers-15, 16ths): its probe, warm-up, climb and target are in the card’s note value', () => {
    const { l } = levelOf('fingers-15');
    const per = cardPer(l);
    expect(per).toBe(2);
    const fam = keySessionLadder(fams, 0, 'major', 2, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
    const run = fam.levels.filter((x) => x.id.endsWith('fingers-15'));
    expect(run.length).toBe(1);
    const ts = takes({ ...fam, levels: run } as FamilyDef, { minutes: 30 }, 40).filter((t) => t.stage === null);
    expect(ts.length).toBeGreaterThan(2);
    for (const t of ts) expectCardRule(t, per, 'key session');
  });

  it('the quick confirmation take (SPEC-LEVEL-TEST-ADAPTIVE §6.6) is in the card’s note value too, key session and workout walk', () => {
    const opts = { instrument: 'piano' as const, now: T0 };
    const lad0 = keySessionLadder(fams, 0, 'major', 2, {}, opts)!;
    const rungs = [...new Set(lad0.levels.map((l) => l.stage).filter((s) => s && s.rung !== 'scale' && !s.closing && !s.fresh && !s.closer).map((s) => s!.rung))];
    const fam = keySessionLadder(fams, 0, 'major', 2, {}, { ...opts, unconfirmed: new Map(rungs.map((r) => [r, 1])) })!;
    const confirms = takes({ ...fam, levels: fam.levels.filter((l) => l.stage?.confirm && l.id.endsWith('fingers-15')) } as FamilyDef, { noProbe: true, minutes: 30 }, 4).filter((t) => t.confirm);
    expect(confirms.length).toBeGreaterThan(0);
    for (const t of confirms) {
      expect(t.play?.per, 'key session confirm').toBe(2);
      expect(t.play).toEqual(playOf(t.drill, t.nps!, true));
    }
    // the workout's walk: a planned level with `confirm`, plain coach
    const { fam: f16, l } = levelOf('fingers-16');
    const walk = takes({ ...f16, levels: [{ ...l, confirm: true }] } as FamilyDef, { noProbe: true, walk: true, resumeAt: 0, minutes: 10 }, 1);
    expect(walk[0].confirm).toBe(true);
    expect(walk[0].play?.per).toBe(2);
  });

  it('a Drills list run (a step opened from the list, no coach): the first ♩ the screen starts at (startBpm, the item’s own value) is shown in the card’s note value', () => {
    // (every step counts in one note value, the one at its target: Hanon 17 / 18 open in 16ths too)
    for (const id of ['fingers-16', 'fingers-15', 'fingers-17', 'fingers-18', 'scales-3']) {
      const { l } = levelOf(id);
      const per = cardPer(l);
      const ds = levelDrills(l, order);
      expect(ds.length, id).toBeGreaterThan(0);
      for (const d of ds) {
        const bpm = startBpm({}, d, itemTargetBpm(d));
        const play = takePlay(d, bpm);
        // (an item in the card's own value says nothing: its own note value IS the card's)
        expect(play?.per ?? notesPerBeat(d), `${id} ${d.itemId} first take ♩${bpm}`).toBe(per);
        if (play) expect(Math.abs((play.bpm * play.per) / 60 - (bpm * notesPerBeat(d)) / 60)).toBeLessThan(play.per / 60 + 1e-9);
      }
    }
  });
});
