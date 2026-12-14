// SPEC-VARIATION-STEPS §2.6 (owner 2026-12-14): an owed step-down return is recorded AND paid. In the next session the
// module serves the full combination back first, at the tempo it left, once; dropped (logged) when it can no longer be
// played. One path for By topic, the daily workout, the lists (coach.ts varyArm) and the key session (keyCoach.ts enter).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachNext, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { keySessionLadder } from '../src/engine/drills/stages';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { variationDrill, varyMark, varyMemory, varyName, type Variation } from '../src/engine/drills/variation';
import type { AxisVerdict } from '../src/engine/drills/axisGrade';
import { owedChanges, owedKey, owedOfItems, stepPay, stepWhyNot, STEP_MAX_EASY } from '../src/engine/challenge';

const T0 = Date.parse('2026-12-14T10:00:00');
const DAY = 86_400_000;
const COMBO: Variation = { kind: 'expr', c: [{ axis: 'artic', value: 'staccato' }, { axis: 'loud-shape', value: 'cresc', from: 'p' }] };
const STAC: AxisVerdict = { axis: 'artic', value: 'staccato', ok: true, n: 1, sev: 0, line: { en: 'Staccato: met.', he: 'סטקטו: הושג.' } };
const CRESC: AxisVerdict = { axis: 'loud-shape', value: 'cresc', from: 'p', ok: false, n: 1, m: 3, sev: 0.8, line: { en: 'Crescendo from p: rose 3, aim 12 or more.', he: 'קרשנדו מ־p: עלה 3, היעד 12 לפחות.' } };
const SUBW = { dynamics: 8, articulation: 8, balance: 8, pedal: 8, pulse: 8, subdivision: 8, hands: 8, lines: 8 } as const;

function metrics(t: CoachTake, ok: boolean, axes?: AxisVerdict[]): TakeMetrics {
  return { verdict: ok ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: ok ? 1 : 0.9, wrong: ok ? 0 : 1, missing: 0, timingMean: 0, timingSD: 0.01, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, worst: ok ? 0 : 1.8, ...(axes ? { axes } : {}) } as unknown as TakeMetrics;
}

/** The screen's save of a take's owed changes (Drills.tsx coachNext): the item carries its owed returns. */
function save(items: Record<string, ItemState>, nx: CoachNext) {
  for (const o of nx.owedItems ?? []) {
    const cur = items[o.itemId];
    if (!cur) continue;
    const { owed: _o, ...rest } = cur;
    items[o.itemId] = o.owed ? { ...rest, owed: o.owed } : rest;
  }
}

/** Session 1 (By topic): the combination is armed, and every variation take misses (the easier ones too): the unit is left
 *  with the return owed. */
function sessionOne() {
  const items: Record<string, ItemState> = {};
  const fam = families('piano').find((f) => f.id === 'scales') as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true, spiral: true, subW: SUBW });
  let armed = false;
  let easy = 0;
  let left: CoachNext | null = null;
  let leftBpm = 0;
  let lastFull = 0;
  for (let n = 0; n < 80 && !left; n++) {
    let t = coachTake(fam, c, items, 'fifths-up', () => true);
    if (!armed && !t.variation && !t.warm && t.stage !== 'free') {
      const built = variationDrill(t.drill, COMBO, t.level, t.spec, 1);
      if (built) {
        armed = true;
        c = { ...c, vary: { ...varyMemory(c.vary), pending: { item: t.drill.itemId, mark: varyMark(COMBO), kind: 'expr', name: varyName(COMBO), drill: built.drill, level: built.level, spec: built.spec, bpm: t.bpm, nps: t.nps ?? (t.bpm * 2) / 60, demo: false, tries: 0, v: COMBO, plain: t.drill, visit: 1, ...(t.stageInfo ? { stageInfo: t.stageInfo } : {}) } } };
        t = coachTake(fam, c, items, 'fifths-up', () => true);
      }
    }
    const expr = (t.drill.goal.expr ?? []).map((v) => `${v.axis}:${v.value}`);
    const isVar = !!t.variation;
    const ok = !isVar;
    const m = metrics(t, ok, isVar ? (expr.includes('loud-shape:cresc') ? [STAC, CRESC] : [STAC]) : undefined);
    const d = t.drill;
    if (!isVar) items[d.itemId] = applyTake(items[d.itemId] ?? newItem(d), m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    if (t.variation?.step) easy++;
    if (isVar && !t.variation?.step) lastFull = t.play?.bpm ?? t.bpm;
    void takeKindOf;
    now += 20000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    save(items, nx);
    c = nx.state;
    if (nx.owedItems?.some((o) => o.owed)) {
      left = nx;
      leftBpm = lastFull;
    }
    if (nx.end) break;
  }
  return { items, fam, c, easy, left, leftBpm, end: now };
}

describe('By topic / workout / lists: the owed return is recorded on the item and paid first next session', () => {
  const s1 = sessionOne();
  it('left after STEP_MAX_EASY easier takes: the return is owed, saved with its item', () => {
    expect(s1.easy).toBe(STEP_MAX_EASY);
    expect(s1.left).not.toBeNull();
    const ch = s1.left!.owedItems!;
    expect(ch).toHaveLength(1);
    const it = s1.items[ch[0].itemId];
    expect(Object.values(it.owed!)[0]).toMatchObject({ combo: varyMark(COMBO), item: ch[0].itemId });
  });
  it('the next session starts with the owed returns of its items', () => {
    const c = coachStart(s1.fam, s1.items, 'fifths-up', s1.end + DAY, { noProbe: true, skilled: true, spiral: true, subW: SUBW });
    expect(Object.keys(c.owed ?? {})).toEqual(Object.keys(s1.items[s1.left!.owedItems![0].itemId].owed!));
    // a teacher's exact assignment pays nothing and drops nothing
    expect(coachStart(s1.fam, s1.items, 'fifths-up', s1.end + DAY, { noProbe: true, exact: true }).owed).toBeUndefined();
  });
  it('the item\'s first variation take is the full combination, with the "First, …" line, at the tempo it left; then it is gone', () => {
    const fam = s1.fam;
    const items = structuredClone(s1.items);
    let now = s1.end + DAY;
    let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true, spiral: true, subW: SUBW });
    let paid: { mark: string; bpm: number; line: string; changes: ReturnType<typeof owedChanges> } | null = null;
    for (let n = 0; n < 40 && !paid; n++) {
      const t = coachTake(fam, c, items, 'fifths-up', () => true);
      expect(t.variation, 'no variation before the owed return is paid').toBeUndefined();
      const m = metrics(t, true);
      items[t.drill.itemId] = applyTake(items[t.drill.itemId] ?? newItem(t.drill), m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill) }).state;
      now += 20000;
      const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
      save(items, nx);
      c = nx.state;
      const next = coachTake(fam, c, items, 'fifths-up', () => true);
      if (next.variation) paid = { mark: next.variation.mark, bpm: next.play?.bpm ?? next.bpm, line: nx.line.en, changes: nx.owedItems ?? [] };
      if (nx.end) break;
    }
    expect(paid, 'the owed return was served').not.toBeNull();
    expect(paid!.mark).toBe(varyMark(COMBO));
    expect(paid!.line).toMatch(/^First, .+ again: it came off last time\.$/);
    expect(paid!.bpm).toBeLessThanOrEqual(s1.leftBpm || 1e9);
    // paid once: the unit's record is cleared on the item
    expect(paid!.changes).toEqual([{ itemId: s1.left!.owedItems![0].itemId, owed: null }]);
    expect(c.owed ?? {}).toEqual({});
    expect(items[s1.left!.owedItems![0].itemId].owed).toBeUndefined();
  });
});

describe('the shared record', () => {
  it('stepPay drops an unplayable return and logs it; owedChanges names the items that changed', () => {
    const owed = { 'r|i1': { combo: 'i1', ease: 'untimed' as const, at: 1, item: 'i1', bpm: 40 } };
    expect(stepPay(owed, 'r|i1', false)).toEqual({ pay: null, owed: {} });
    expect(stepWhyNot).toBe('owedGone');
    expect(owedChanges(undefined, owed)).toEqual([{ itemId: 'i1', owed }]);
    expect(owedChanges(owed, {})).toEqual([{ itemId: 'i1', owed: null }]);
    expect(owedChanges(owed, owed)).toEqual([]);
    expect(owedKey('r', 'i1')).toBe('r|i1');
    expect(owedKey('i1', 'i1')).toBe('i1');
  });
});

// ── the key session: both kinds of owed return (a varied take left, and its own floor step-down) ──────────────────────
const fam0 = (items: Record<string, ItemState>) => keySessionLadder(families('piano'), 0, 'major', 1, items, { instrument: 'piano', now: T0 }) as FamilyDef;
/** A learner who cannot play at ♩52 or under, nor the easier take of a step-down: the first owed return that is saved. */
function ksSessionOne(noVary: boolean) {
  const items: Record<string, ItemState> = {};
  const fam = fam0(items);
  let now = T0;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true, ...(noVary ? { noVary: true } : {}) });
  let owedAt: { itemId: string; entry: ReturnType<typeof Object.values<import('../src/engine/challenge').OwedEntry>>[number] } | null = null;
  for (let n = 0; n < 220 && !owedAt; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    // (free time is fine, except the easier take of an open step-down; timed takes at or under ♩52 miss; a varied take misses)
    const m = metrics(t, t.variation ? false : t.stage === 'free' ? !c.ks?.step : (t.play?.bpm ?? t.bpm) > 52 || !!c.ks?.sep.length);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.variation ? st0 : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 30000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    save(items, nx);
    c = nx.state;
    const o = nx.owedItems?.find((x) => x.owed);
    if (o) owedAt = { itemId: o.itemId, entry: Object.values(o.owed!)[0] };
    if (nx.end) break;
  }
  return { items, fam, owedAt, now };
}
/** Session 2 of the same learner, all clean: the first take announced as an owed return. */
function ksSessionTwo(s1: ReturnType<typeof ksSessionOne>, noVary: boolean, re: RegExp) {
  const { items, fam } = s1;
  let now = s1.now + DAY;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true, ...(noVary ? { noVary: true } : {}) });
  const start = { ...c };
  const look = (cc: CoachState, line: string) => {
    const nt = coachTake(fam, cc, items, 'fifths-up', () => true);
    return { bpm: nt.play?.bpm ?? nt.bpm, free: nt.stage === 'free', item: nt.drill.itemId, mark: nt.variation?.mark, line };
  };
  let first: ReturnType<typeof look> | null = c.ks?.owedSay ? look(c, c.ks.owedSay.en) : null;
  for (let n = 0; n < 60 && !first; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = metrics(t, true);
    now += 30000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    save(items, nx);
    c = nx.state;
    if (re.test(nx.line.en)) first = look(c, nx.line.en);
    if (nx.end) break;
  }
  return { start, c, first };
}

describe('key session: a varied take\'s owed return is paid first next session', () => {
  const s1 = ksSessionOne(false);
  it('the combination comes back with its "First, …" line, once', () => {
    expect(s1.owedAt?.entry.v).toBeDefined();
    const before = Object.keys(owedOfItems(s1.items) ?? {}).sort();
    const { start, c, first } = ksSessionTwo(s1, false, /^First, .+ again: it came off last time\./);
    expect(Object.keys(start.owed ?? {}).sort()).toEqual(before);
    expect(first, 'announced and served').not.toBeNull();
    expect(first!.mark).toBe(s1.owedAt!.entry.combo);
    expect(first!.bpm).toBeLessThanOrEqual(s1.owedAt!.entry.bpm ?? 1e9);
    expect(Object.values(c.owed ?? {}).some((e) => e.combo === s1.owedAt!.entry.combo)).toBe(false);
  });
});

describe('key session: its own floor step-down left owed is paid when the item\'s speed stage opens, timed, at the tempo it left', () => {
  // (the record the floor step-down writes — keyCoach.ts ksAfter 'leave' — injected on the item of a clean first session)
  const ITEM = 'scales:scale:0:RL:o2';
  const items: Record<string, ItemState> = {};
  const fam = fam0(items);
  let now = T0;
  {
    let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true, noVary: true });
    for (let n = 0; n < 60; n++) {
      const t = coachTake(fam, c, items, 'fifths-up', () => true);
      const m = metrics(t, true);
      items[t.drill.itemId] = t.stage === 'free' ? (items[t.drill.itemId] ?? newItem(t.drill)) : applyTake(items[t.drill.itemId] ?? newItem(t.drill), m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill) }).state;
      now += 30000;
      const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
      c = nx.state;
      if (nx.end) break;
    }
  }
  items[ITEM] = { ...items[ITEM], owed: { [owedKey('scale', ITEM)]: { combo: ITEM, ease: 'untimed', at: now, bpm: 44, per: 2, item: ITEM } } };
  it('the next session serves that item timed at that tempo, says why once, and the record is gone', () => {
    const { c, first } = ksSessionTwo({ items, fam, owedAt: null, now }, true, /^First, (in time|hands together) again: it came off last time\./);
    expect(first, 'announced and served').not.toBeNull();
    expect(first!.item).toBe(ITEM);
    expect(first!.free).toBe(false);
    expect(first!.bpm).toBeGreaterThanOrEqual(40);
    expect(first!.bpm).toBeLessThanOrEqual(44);
    expect(Object.values(c.owed ?? {}).some((e) => e.combo === ITEM)).toBe(false);
  });
});
