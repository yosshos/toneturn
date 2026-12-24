import { describe, expect, it } from 'vitest';
import { coachAfter, coachStage, coachStart, coachTake, EASY_TO_SKILLED, KEYS_TO_PROMOTE, MISSES_TO_PARK, rubatoDoneByCoach, SESSION_MIN, type CoachState } from '../src/engine/drills/coach';
import { targetBpmOf } from '../src/engine/drills/plan';
import { familyById } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { rubatoStage, withStageTake } from '../src/engine/drills/rubato';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { expectedStep } from '../src/engine/tempo/step';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { STRETCH_RUN } from '../src/engine/drills/stages';

const fam = familyById('scales')!;
const order = 'fifths-up' as const;
// SPEC-CLIMB-SYNC §9.2a: a miss here is a real one (4 wrong, 80 % right: grade "one") — one wrong note is within the free
// slips and holds the tempo
const m = (clean: boolean): TakeMetrics => ({ verdict: clean ? 'clean' : 'retry', wrong: clean ? 0 : 4, missing: 0, hesitations: 0, accuracy: clean ? 1 : 0.8, bpm: 60 }) as unknown as TakeMetrics;

/** Play one take the way the screen does: save the item state (stage take or tempo take), then ask the coach. */
function play(c: CoachState, items: Record<string, ItemState>, clean: boolean, now = 0) {
  const t = coachTake(fam, c, items, order);
  const s0 = items[t.drill.itemId] ?? newItem(t.drill);
  let s: ItemState;
  if (t.stage) {
    s = withStageTake(s0, t.stage, m(clean));
    // The screen's shortcut (coachStage says the item is past rubato after one clean free take of a further key).
    if (t.stage === 'free' && clean && rubatoStage(s, t.drill) && !coachStage(t.level, t.spec, t.drill, { ...items, [t.drill.itemId]: s }, order)) s = rubatoDoneByCoach(s, t.drill);
  } else s = clean ? { ...s0, cleanBpm: Math.max(s0.cleanBpm, t.bpm), takes: s0.takes + 1 } : { ...s0, takes: s0.takes + 1 };
  const items2 = { ...items, [t.drill.itemId]: s };
  return { t, items: items2, nx: coachAfter(fam, c, t, m(clean), items2, order, now) };
}

describe('practice coach (scales)', () => {
  it('a new player starts at level 1, right hand, free time, and hears it first', () => {
    const c = coachStart(fam, {}, order, 0, { noProbe: true });
    expect(c.step).toBe(0);
    expect(c.side).toBeNull();
    const t = coachTake(fam, c, {}, order);
    expect(t.stage).toBe('free');
    expect(t.demo).toBe(true);
    expect(t.drill.spec.hands).toBe('R');
  });

  it('climbs: RH → LH in a key, the next key, then a new step once two keys are clean — no click needed', () => {
    let c = coachStart(fam, {}, order, 0, { noProbe: true });
    let items: Record<string, ItemState> = {};
    const seen: string[] = [];
    let promotedAt = -1;
    for (let k = 0; k < 200 && c.step === 0; k++) {
      const r = play(c, items, true);
      seen.push(`${r.t.drill.spec.key}:${r.t.drill.spec.hands}:${r.t.stage ?? 'tempo'}`);
      items = r.items;
      c = r.nx.state;
      expect(r.nx.end).toBe(false);
      if (c.step === 1) promotedAt = k;
    }
    expect(c.step).toBe(1);
    expect(c.demo).toBe(true);
    // The first key goes through free → quarters → tempo for each hand; the second key is quicker (one free take).
    const firstKey = seen.filter((x) => x.startsWith('0:'));
    expect(firstKey[0]).toBe('0:R:free');
    expect(firstKey).toContain('0:L:tempo');
    const second = seen.filter((x) => x.startsWith('7:'));
    expect(second.filter((x) => x.endsWith(':free')).length).toBeLessThanOrEqual(2);
    // SPEC-KEY-SESSION-2 §3.4: every item now climbs to its target (no pass at the start tempo)
    expect(promotedAt).toBeLessThan(40);
    expect(KEYS_TO_PROMOTE).toBe(2);
  });

  // owner 2026-12-05 (one tempo rule, tempoRule.ts): every timed miss drops by the measured amount — never the same tempo
  it('a miss: a little slower, then slower, then parked as a weak spot: the other hand, then on to the next key; the spot comes back', () => {
    // Skip the rubato: a player past it (items played at tempo before).
    let c = coachStart(fam, {}, order, 0, { noProbe: true });
    let items: Record<string, ItemState> = {};
    const t0 = coachTake(fam, c, items, order);
    items[t0.drill.itemId] = { ...newItem(t0.drill), rubato: { free: 2, quarters: 1 } };
    const r1 = play(c, items, false);
    expect(r1.nx.line.en).toMatch(/A little slower/);
    const b1 = coachTake(fam, r1.nx.state, r1.items, order).bpm;
    expect(b1).toBeLessThan(t0.bpm);
    const r2 = play(r1.nx.state, r1.items, false);
    expect(r2.nx.line.en).toMatch(/Slower/);
    expect(coachTake(fam, r2.nx.state, r2.items, order).bpm).toBeLessThan(b1);
    const r3 = play(r2.nx.state, r2.items, false);
    expect(MISSES_TO_PARK).toBe(3);
    c = r3.nx.state;
    expect(c.weak).toHaveLength(1);
    // (owner 2026-12-24, practice/handTurn.ts: a hand at its limit gives the turn to the other hand's form of the same exercise)
    const t4 = coachTake(fam, c, r3.items, order);
    expect(t4.drill.spec.key).toBe(t0.drill.spec.key);
    expect([t0.drill.spec.hands, t4.drill.spec.hands].sort()).toEqual(['L', 'R']);
    items = r3.items;
    let back = false;
    for (let k = 0; k < 12 && !back; k++) {
      const r = play(c, items, true);
      items = r.items;
      c = r.nx.state;
      if (c.side?.kind === 'review') back = true;
    }
    expect(back).toBe(true);
  });

  // SPEC-WARMUP (owner 2026-12-18): no warm-up on the step below — every item's own first take in a new session is its
  // warm-up (tempo/warm.ts), so the coach opens straight on level 2
  it('a player solid on level 1 starts level 2, with no warm-up on level 1', () => {
    // Play level 1 clean in two keys (both hands).
    let c = coachStart(fam, {}, order, 0, { noProbe: true });
    let it: Record<string, ItemState> = {};
    for (let k = 0; k < 200 && c.step === 0; k++) {
      const r = play(c, it, true);
      it = r.items;
      c = r.nx.state;
    }
    const again = coachStart(fam, it, order, 0, { noProbe: true });
    expect(again.step).toBe(1);
    expect(again.side).toBeNull();
    expect(coachTake(fam, again, it, order).level.id).toBe(fam.levels[1].id);
  });

  it('wraps up when the session time is over, with a summary', () => {
    const c = coachStart(fam, {}, order, 0, { noProbe: true });
    const r = play(c, {}, true, SESSION_MIN * 60_000 + 1);
    expect(r.nx.end).toBe(true);
    expect(r.nx.line.he).toMatch(/זה הסשן/);
  });
});

describe('practice coach 2, stage 1 (owner 2026-11-21: "I was bored")', () => {
  type V = 'clean' | 'easy' | 'almost' | 'not';
  const mv = (v: V, bpm: number): TakeMetrics =>
    ({ verdict: v === 'easy' ? 'clean' : v, wrong: v === 'not' ? 2 : 0, missing: 0, hesitations: 0, accuracy: v === 'not' ? 0.8 : 1, bpm, timingSD: v === 'easy' ? 8 : 28, handsAbs: null }) as unknown as TakeMetrics;
  function go(c: CoachState, items: Record<string, ItemState>, v: V) {
    const t = coachTake(fam, c, items, order);
    const s0 = items[t.drill.itemId] ?? newItem(t.drill);
    const ok = v === 'clean' || v === 'easy';
    const s = t.stage ? withStageTake(s0, t.stage, mv(v, t.bpm)) : ok ? { ...s0, cleanBpm: Math.max(s0.cleanBpm, t.bpm), takes: s0.takes + 1 } : { ...s0, takes: s0.takes + 1 };
    const items2 = { ...items, [t.drill.itemId]: s };
    return { t, items: items2, nx: coachAfter(fam, c, t, mv(v, t.bpm), items2, order, 0) };
  }

  /** Past the basics, a never-clean item still gets one free take first (owner, 0.150.4): play it clean. */
  function freeFirst(c: CoachState, items: Record<string, ItemState>) {
    const t = coachTake(fam, c, items, order);
    expect(t.stage).toBe('free');
    const r = go(c, items, 'clean');
    return { c: r.nx.state, items: r.items };
  }

  it('a player past the basics starts hands together, with one free take of the new item, and climbs to the target before moving on', () => {
    let c = coachStart(fam, {}, order, 0, { skilled: true, noProbe: true });
    expect(fam.levels[c.step].specs.some((s) => (s as { hands?: string }).hands === 'RL')).toBe(true);
    let items: Record<string, ItemState> = {};
    ({ c, items } = freeFirst(c, items));
    const first = coachTake(fam, c, items, order);
    expect(first.stage).toBeNull();
    const target = targetBpmOf(first.level, first.drill);
    const tempos: number[] = [];
    // (§9.2b stepCtx, 2026-12-06: halved near the best / target and × 0.6 after +25 % today — more takes than the old 12)
    for (let k = 0; k < 24; k++) {
      const r = go(c, items, 'clean');
      if (r.t.drill.itemId !== first.drill.itemId) break;
      tempos.push(r.t.bpm);
      items = r.items;
      c = r.nx.state;
    }
    expect(tempos[0]).toBe(first.drill.startBpm);
    // owner 2026-12-09 (stretch): a clean take at the target climbs STRETCH_RUN more takes past it, then moves on
    const at = tempos.indexOf(target);
    expect(at).toBeGreaterThan(0);
    expect(tempos.length - 1 - at).toBe(STRETCH_RUN);
    expect(Math.max(...tempos)).toBeGreaterThan(target);
    for (let k = 1; k < tempos.length; k++) expect(tempos[k]).toBeGreaterThanOrEqual(tempos[k - 1]);
    // the next item starts near the tempo just reached, not back at its start
    const nextT = coachTake(fam, c, items, order);
    expect(nextT.drill.itemId).not.toBe(first.drill.itemId);
    expect(nextT.bpm).toBeGreaterThan(nextT.drill.startBpm);
  });

  it('easy takes climb a full graded step at once (§9.2b)', () => {
    let c = coachStart(fam, {}, order, 0, { skilled: true, noProbe: true });
    let items: Record<string, ItemState> = {};
    ({ c, items } = freeFirst(c, items));
    const a = go(c, items, 'easy');
    c = a.nx.state;
    // §9.2b (2026-12-06): the climb is stepCap × the take's quality with the context factors (near the best / target it
    // halves), no longer a fixed 2 × 6 %: an easy take climbs at least one expected step (a
    // perfect take's step, halved here near the edge)
    const nps = (a.t.bpm * notesPerBeat(a.t.drill)) / 60;
    expect(coachTake(fam, c, a.items, order).bpm).toBeGreaterThanOrEqual(Math.round(a.t.bpm * (1 + expectedStep(nps))));
    expect(a.nx.line.en).toMatch(/Faster/);
  });

  it('a player who reported no experience but plays easily is moved past the rubato', () => {
    let c = coachStart(fam, {}, order, 0, { noProbe: true });
    let items: Record<string, ItemState> = {};
    expect(coachTake(fam, c, items, order).stage).toBe('free');
    for (let k = 0; k < EASY_TO_SKILLED; k++) {
      const r = go(c, items, 'easy');
      items = r.items;
      c = r.nx.state;
    }
    expect(c.skilled).toBe(true);
    expect(coachTake(fam, c, items, order).stage).toBeNull();
  });

  it('"almost" holds the tempo and never parks the item', () => {
    let c = coachStart(fam, {}, order, 0, { skilled: true, noProbe: true });
    let items: Record<string, ItemState> = {};
    ({ c, items } = freeFirst(c, items));
    const first = coachTake(fam, c, items, order);
    for (let k = 0; k < 6; k++) {
      const r = go(c, items, 'almost');
      expect(r.t.drill.itemId).toBe(first.drill.itemId);
      items = r.items;
      c = r.nx.state;
    }
    expect(c.weak).toHaveLength(0);
    expect(c.misses).toBe(0);
  });

  it('a slowed clean take does not pass the key', () => {
    let c = coachStart(fam, {}, order, 0, { noProbe: true });
    const t0 = coachTake(fam, c, {}, order);
    const items: Record<string, ItemState> = { [t0.drill.itemId]: { ...newItem(t0.drill), rubato: { free: 2, quarters: 1 } } };
    let r = go(c, items, 'not');
    r = go(r.nx.state, r.items, 'not'); // → slower
    const slowed = coachTake(fam, r.nx.state, r.items, order);
    expect(slowed.bpm).toBeLessThan(t0.drill.startBpm);
    const r3 = go(r.nx.state, r.items, 'clean');
    // the same item again, climbing back — not the other hand
    expect(r3.nx.state.spec).toBe(0);
    expect(coachTake(fam, r3.nx.state, r3.items, order).drill.itemId).toBe(t0.drill.itemId);
  });
});

describe('the placement probe (SPEC-COACH-2 §3.2)', () => {
  const mm = (v: 'easy' | 'clean' | 'not'): TakeMetrics => ({ verdict: v === 'not' ? 'not' : 'clean', wrong: v === 'not' ? 2 : 0, missing: 0, hesitations: 0, accuracy: v === 'not' ? 0.8 : 1, bpm: 66, timingSD: v === 'easy' ? 6 : 28, handsAbs: null }) as unknown as TakeMetrics;
  it('a first session on a family probes: easy takes jump two levels, a miss ends it', () => {
    let c = coachStart(fam, {}, order, 0);
    expect(c.probe).not.toBeNull();
    const t1 = coachTake(fam, c, {}, order);
    let nx = coachAfter(fam, c, t1, mm('easy'), {}, order, 0);
    expect(nx.state.step).toBe(2);
    expect(nx.state.skilled).toBe(true);
    c = nx.state;
    nx = coachAfter(fam, c, coachTake(fam, c, {}, order), mm('not'), {}, order, 0);
    expect(nx.state.step).toBe(1);
    expect(nx.state.probe).toBeNull();
    expect(nx.line.en).toMatch(/Found your level/);
  });
  it('no probe when skipped, when the family was played, or with a level-test start', () => {
    expect(coachStart(fam, {}, order, 0, { noProbe: true }).probe).toBeNull();
    expect(coachStart(fam, {}, order, 0, { from: 3 }).probe).toBeNull();
    const played = { x: { family: 'scales', takes: 2 } } as unknown as Record<string, ItemState>;
    expect(coachStart(fam, played, order, 0).probe).toBeNull();
  });
});

describe('the player\'s limit (owner 2026-11-22)', () => {
  const mk = (v: 'clean' | 'not', bpm: number): TakeMetrics => ({ verdict: v, wrong: v === 'not' ? 2 : 0, missing: 0, hesitations: 0, accuracy: v === 'not' ? 0.8 : 1, bpm, timingSD: 28, handsAbs: null }) as unknown as TakeMetrics;
  it('three takes at the top without a new best tempo: the coach saves the best and moves on', async () => {
    const { PLATEAU_TAKES } = await import('../src/engine/drills/coach');
    let c = coachStart(fam, {}, order, 0, { skilled: true, noProbe: true });
    // the new item's one free take is behind it (owner, 0.150.4: a never-clean item starts rubato even past the basics)
    const d0 = coachTake(fam, c, {}, order).drill;
    const items: Record<string, ItemState> = { [d0.itemId]: { ...newItem(d0), rubato: { free: 1, quarters: 0 } } };
    const first = coachTake(fam, c, items, order);
    expect(first.stage).toBeNull();
    let nx = coachAfter(fam, c, first, mk('clean', first.bpm), items, order, 0);
    c = nx.state;
    for (let k = 0; k < PLATEAU_TAKES; k++) {
      const t = coachTake(fam, c, items, order);
      nx = coachAfter(fam, c, t, mk('not', t.bpm), items, order, 0);
      c = nx.state;
      if (/best (here )?so far/i.test(nx.line.en)) break;
    }
    expect(nx.line.en).toMatch(/best (here )?so far/i);
    expect(coachTake(fam, c, {}, order).drill.itemId).not.toBe(first.drill.itemId);
  });
});
