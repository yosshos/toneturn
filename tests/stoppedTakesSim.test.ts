// docs/SPEC-STOPPED-TAKES.md §6 (owner 2026-12-23): two players of the same skill through the real engines, one who plays every take to
// its end and one who stops a take at its first or second error and goes again. The tempo the second one is asked must not run away
// from the first one's; before this rule (`unseen`: a stop told nobody) it did.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { makeStops } from '../src/ui/useStops';
import { setStopTally } from '../src/storage/stopCounts';
import { passageOf } from '../src/engine/takes/stopped';
import { catalog, generate } from '../src/engine/drills/generate';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { analyzeTake, expTimeMs, notesPerBeat, setGradeTier } from '../src/engine/drills/analyze';
import { applyTake, newItem, stopBreak } from '../src/engine/drills/ladder';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { withStageTake } from '../src/engine/drills/rubato';
import { coachAfter, coachStart, coachStopBreak, coachTake, coldOkOf, type CoachState } from '../src/engine/drills/coach';
import { subDrill } from '../src/engine/drills/stages';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type PlayedNote, type TakeMetrics } from '../src/engine/drills/types';
import { rng } from './levelTest/simHarness';

setGradeTier(3);
type Player = 'ends' | 'stops' | 'unseen';
const SCALES = catalog().find((f) => f.id === 'scales')!;
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/** A take as played: each written onset's chance of a wrong key grows with the speed over the player's own (`cap`, notes a second). */
function perform(d: Drill, bpm: number, cap: number, r: () => number): { played: PlayedNote[]; errors: number[] } {
  const nps = (bpm * Math.max(0.25, notesPerBeat(d))) / 60;
  const p = Math.min(0.5, 0.012 * Math.exp((nps / cap - 1) * 9));
  const errors: number[] = [];
  const notes = [...d.notes].sort((a, b) => a.beat - b.beat);
  const played = notes.map((n) => {
    const on = expTimeMs(d, n.beat, bpm) + (r() - 0.5) * 16;
    const bad = r() < p;
    if (bad) errors.push(on);
    return { pitch: n.pitch + (bad ? 1 : 0), on, off: on + (n.dur * 54000) / bpm, vel: 64 };
  });
  return { played, errors };
}
/** The player's take on a screen: to its end, or stopped at the first or the second error (which: by chance). */
function screenTake(who: Player, d: Drill, bpm: number, cap: number, r: () => number, on: { done: (m: TakeMetrics) => void; stopped: () => void }): number {
  const { played, errors } = perform(d, bpm, cap, r);
  const endMs = expTimeMs(d, d.beats, bpm);
  const s = makeStops(() => ({ drill: d, bpm, stops: { kind: 'practice', onStop: (x) => x.effect === 'break' && on.stopped() }, onDone: (m) => on.done(m) }));
  const at = errors[r() < 0.6 ? 0 : 1];
  if (who === 'ends' || at === undefined) {
    s.whole((m) => on.done(m))(analyzeTake(d, bpm, played), played);
    return endMs;
  }
  const heard = played.filter((n) => n.on <= at + 150);
  if (who === 'stops') {
    s.run((why) => s.end(why, { played: heard, grade: (x) => analyzeTake(x, bpm, heard), src: 'midi' }));
    s.stop('stop');
  }
  return at + 1200;
}

/** One item on its own ladder (a list run): its goal tempo after `minutes` of tries, as a share of the player's own speed. */
function ladder(who: Player, seed: number, minutes: number): number {
  const r = rng(seed);
  const d = generate({ ...SCALES.levels[2].specs[0], key: 0 });
  setStopTally(passageOf(d), null);
  const npb = Math.max(0.25, notesPerBeat(d));
  const cap = 3.2;
  let st: ItemState = newItem(d);
  let ms = Date.parse('2026-12-23T08:00:00Z');
  const end = ms + minutes * 60_000;
  const asks: number[] = [];
  while (ms < end) {
    const bpm = st.goalBpm;
    asks.push((bpm * npb) / 60 / cap);
    ms += 4000 + screenTake(who, d, bpm, cap, r, {
      done: (m) => (st = applyTake(st, m, bpm, new Date(ms).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: 400 }).state),
      stopped: () => (st = stopBreak(st, bpm, new Date(ms).toISOString())),
    });
  }
  return mean(asks.slice(-Math.ceil(asks.length / 3)));
}
/** By-topic coach sessions, five in a row two days apart: the last session's asks as a share of the player's own speed. */
function coach(who: Player, seed: number): number {
  const r = rng(seed);
  const cap = 3.2;
  const items: Record<string, ItemState> = {};
  let asks: number[] = [];
  for (let day = 0; day < 5; day++) {
    let ms = Date.parse('2026-12-01T08:00:00Z') + day * 48 * 3_600_000;
    const end = ms + 15 * 60_000;
    let c: CoachState = coachStart(SCALES, items, 'fifths-up', ms, { noProbe: true });
    asks = [];
    let over = false;
    while (ms < end && !over) {
      const t = coachTake(SCALES, c, items, 'fifths-up', () => true);
      const d = t.play ? subDrill(t.drill, t.play.per) : t.drill;
      const bpm = t.play?.bpm ?? t.bpm;
      const id = t.drill.itemId;
      if (t.stage === null) asks.push((bpm * Math.max(0.25, notesPerBeat(d))) / 60 / cap);
      ms += 5000 + screenTake(who, d, bpm, cap, r, {
        done: (m) => {
          const at = new Date(ms).toISOString();
          const s0 = items[id] ?? newItem(t.drill);
          items[id] = t.stage ? withStageTake(s0, t.stage, m, at) : applyDrillTake(items, s0, { ...m, bpm: t.bpm }, t.bpm, at, DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill), ...(coldOkOf(t, false) ? { coldOk: true } : {}) }).state;
          const nx = coachAfter(SCALES, c, t, m, items, 'fifths-up', ms, () => true);
          for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
          c = nx.state;
          over = nx.end;
        },
        stopped: () => {
          if (items[id]) items[id] = stopBreak(items[id], t.bpm, new Date(ms).toISOString());
          c = coachStopBreak(c, t);
        },
      });
    }
  }
  return mean(asks.slice(-Math.ceil(asks.length / 2)));
}

const SEEDS = Array.from({ length: 12 }, (_, i) => 101 + i * 37);
/** How far over the other player's a stopper's tempo may sit: two ordinary steps of the tempo engine near a player's own speed. */
const ROOM = 1.12;

describe('a player who stops bad takes against one who plays them out (§6)', () => {
  for (const [name, f] of [['one item on its ladder, 40 minutes', (w: Player, s: number) => ladder(w, s, 40)], ['five by-topic sessions', coach]] as const)
    it(`${name}: the tempo does not run away upward`, () => {
      const by = (w: Player) => mean(SEEDS.map((s) => f(w, s)));
      const [ends, stops, unseen] = [by('ends'), by('stops'), by('unseen')];
      // eslint-disable-next-line no-console
      console.log(`${name}: asks / own speed: ends ${ends.toFixed(3)}, stops ${stops.toFixed(3)}, stops unseen (before) ${unseen.toFixed(3)}`);
      expect(stops).toBeLessThanOrEqual(ends * ROOM);
      expect(unseen).toBeGreaterThan(stops);
    });
});
