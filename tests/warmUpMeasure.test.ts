// Owner Q42 / Q44 / Q46 (2026-12-06, warmUp.ts): a declared warm-up at 80 % of the tempo reached, then a take at the tempo
// the learner finished at last time (the measuring take on a later day), then on as usual. "Passed" = 2 clean measuring
// takes on 2 different local days. A missed warm-up drops by the one tempo rule and repeats once; the measuring take then
// comes at last time's finishing tempo whatever the warm-up did.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { announce, coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachBackground, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, itemPass, MARGIN_SHARE, newItem, passCold, RECORD_MIN } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { keySessionLadder } from '../src/engine/drills/stages';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';
import { endTempo, isMeasuringTake, isVariationItemId, measureDue } from '../src/engine/drills/measure';
import { warmUpBpm, warmUnder } from '../src/engine/tempo/warm';
import { axisVarSuffix, type AxisVar } from '../src/engine/drills/variationAxes';
import { localDayOf } from '../src/engine/localDay';

const order = 'fifths-up' as const;
const P = families('piano');
const fam = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const AB = 8;
const T0 = Date.parse('2026-12-05T08:00:00');
const DAY = 86_400_000;

type V = 'clean' | 'almost' | 'not';
function metrics(t: Pick<CoachTake, 'drill' | 'bpm' | 'stage' | 'nps'>, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: v === 'clean' ? 1 : 0.8, wrong: v === 'not' ? 2 : 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

describe('itemPass: 2 clean measuring takes on 2 days (Q44/Q46)', () => {
  const X = specDrills(fam('scales').levels[2], 0, order).find((d) => d.spec.key === AB)!;
  const T = itemTargetBpm(X);
  const at = (day: number, min = 0) => new Date(T0 + day * DAY + min * 60_000).toISOString();
  const take = (s: ItemState, when: string, bpm: number, o: { kind?: 'warm' | 'loosen'; measure?: boolean; v?: V } = {}) =>
    applyTake(s, metrics({ drill: X, bpm, stage: null, nps: 0 }, o.v ?? 'clean'), bpm, when, DEFAULT_DRILL_SETTINGS, { targetBpm: T, ...(o.kind ? { kind: o.kind } : { coldOk: true }), ...(o.measure ? { measure: true } : {}) }).state;
  /** Day 0: a climb that finishes at the target (its first take, the day's check, under it: the target is first reached
   *  in this session, which never counts toward the record). */
  const day0 = (): ItemState => {
    let s = newItem(X);
    [Math.round(T * 0.8), Math.round(T * 0.9), T, T].forEach((b, k) => (s = take(s, at(0, k), b)));
    return s;
  };

  it('the finishing tempo is stored with its day; a warm-up never moves it', () => {
    let s = day0();
    expect(s.endBpm).toEqual({ day: localDayOf(at(0)), bpm: T, at: at(0, 3) });
    s = take(s, at(0, 9), Math.round(T * 0.8), { kind: 'warm' });
    expect(s.endBpm?.bpm).toBe(T);
    expect(measureDue(s, at(0, 10)), 'the same session').toBe(false);
    // owner 2026-12-09: a later session the same day (≥ 2 h) is a later session
    expect(measureDue(s, at(0, 3 + 120)), 'a later session the same day').toBe(true);
    expect(measureDue(s, at(1)), 'the next day').toBe(true);
  });

  it('two clean measuring takes on two days pass; the same day twice does not', () => {
    let s = day0();
    expect(itemPass(s, X.startBpm, T).target, 'one session').toBe(false);
    s = take(s, at(1), Math.round(T * 0.8), { kind: 'warm' });
    s = take(s, at(1, 1), T, { measure: true });
    expect(s.passLog!.filter((x) => x.meas).length).toBe(1);
    expect(s.measSince).toBe(at(1, 1));
    // a second "measuring" take the same day is a working take only
    s = take(s, at(1, 2), T, { measure: true });
    expect(s.passLog!.filter((x) => x.meas).length, 'the same day twice').toBe(1);
    expect(itemPass(s, X.startBpm, T).target, 'one measuring day').toBe(false);
    s = take(s, at(2), Math.round(T * 0.8), { kind: 'warm' });
    s = take(s, at(2, 1), T, { measure: true });
    // red team 2026-12-09: a session counts toward the spread with ≥ 3 takes (warm-up + measuring take = 2): one more
    expect(itemPass(s, X.startBpm, T).target, 'a 2-take session').toBe(false);
    s = take(s, at(2, 2), T);
    // owner 2026-12-09 (sessions rule): the 2-session path also needs ≥ RECORD_MIN independent checks after the
    // target's own session, 2/3 clean — so a clean daily learner passes on day RECORD_MIN, not before
    expect(itemPass(s, X.startBpm, T).target, 'two measuring sessions').toBe(RECORD_MIN <= 2);
    for (let d = 3; d <= RECORD_MIN; d++) {
      expect(itemPass(s, X.startBpm, T).target, `${d - 1} measuring sessions`).toBe(false);
      s = take(s, at(d), Math.round(T * 0.8), { kind: 'warm' });
      s = take(s, at(d, 1), T, { measure: true });
      s = take(s, at(d, 2), T);
    }
    expect(itemPass(s, X.startBpm, T).target, 'RECORD_MIN measuring sessions').toBe(true);
  });

  it('a warm-up or loosening take never counts and never measures; a missed measuring take uses the day up', () => {
    let s = day0();
    s = take(s, at(1), T, { kind: 'warm' });
    s = take(s, at(1, 1), T, { kind: 'loosen' });
    expect(s.measAt, 'no measuring take from a warm-up').toBeUndefined();
    expect(measureDue(s, at(1, 2)), 'a warm-up leaves it due').toBe(true);
    s = take(s, at(1, 2), T, { measure: true, v: 'not' });
    expect(s.measAt).toBe(at(1, 2));
    expect(measureDue(s, at(1, 3))).toBe(false);
    expect(s.passLog!.some((x) => x.meas)).toBe(false);
  });

  it('a take not at the measuring tempo is not a measuring take', () => {
    const s = day0();
    expect(isMeasuringTake(s, T, at(1))).toBe(true);
    expect(isMeasuringTake(s, Math.round(T * 0.9), at(1))).toBe(false);
    const off = take(s, at(1), Math.round(T * 1.1), { measure: true });
    expect(off.measAt).toBeUndefined();
    expect(off.passLog!.some((x) => x.meas)).toBe(false);
  });

  it('working takes on many days never pass a measured item; its pass before the first measuring take stays', () => {
    let s = day0();
    s = take(s, at(1), T, { measure: true, v: 'not' });
    for (let d = 1; d < 5; d++) for (let k = 3; k < 6; k++) s = take(s, at(d, k), T);
    expect(itemPass(s, X.startBpm, T).target, 'no clean measuring take').toBe(false);
    const legacy = { ...newItem(X), passLog: [{ at: at(-3), bpm: T }, { at: at(-3, 1), bpm: T }, { at: at(-2), bpm: T }] };
    expect(itemPass(legacy, X.startBpm, T).target).toBe(true);
    expect(itemPass(take(legacy, at(0), T, { measure: true, v: 'not' }), X.startBpm, T).target, 'still passed').toBe(true);
  });

  it('older items without a finishing tempo fall back to the tempo reached, dated by their last take', () => {
    const old = { ...newItem(X), cleanBpm: T, takes: 5, last: at(-1), history: [{ at: at(-1), bpm: T, cv: 0 }] };
    expect(endTempo(old, Date.parse(at(0)))).toEqual({ day: localDayOf(at(-1)), bpm: T, at: at(-1) });
    expect(measureDue(old, at(0))).toBe(true);
  });

  it('a variation\'s own item (lens or axis: dotted, swing, register, split, colour) is never due a measuring take', () => {
    const vars: AxisVar[] = [{ kind: 'reg', dir: 'up' }, { kind: 'rhy', variant: 'dotted' }, { kind: 'rhy', variant: 'rev-dotted' }, { kind: 'split', lh: 1 }, { kind: 'colour', colour: 'b9' as never }];
    for (const v of vars) expect(isVariationItemId(`${X.itemId}${axisVarSuffix(v)}`), axisVarSuffix(v)).toBe(true);
    expect(isVariationItemId(`${X.itemId}:x-artic-staccato`)).toBe(true);
    expect(isVariationItemId(`${X.itemId}:lens-staccato`)).toBe(true); // a stored id of the old lens, read through the migration
    expect(isVariationItemId(X.itemId)).toBe(false);
    const one = (id: string) => ({ ...newItem({ ...X, itemId: id }), cleanBpm: T, takes: 1, last: at(-1), history: [{ at: at(-1), bpm: T, cv: 0 }] });
    expect(measureDue(one(`${X.itemId}:rhy-dotted`), at(0))).toBe(false);
    expect(measureDue(one(X.itemId), at(0))).toBe(true);
  });
});

// ── the family coach (By topic), day by day, saved as the screen saves (Drills.tsx) ──────────────────────────────────────
interface Row { t: CoachTake; v: V; line?: string }
function session(f: FamilyDef, items: Record<string, ItemState>, player: (i: number, t: CoachTake) => V, n: number, bg: CoachBackground, t0: number): Row[] {
  let now = t0;
  let c = coachStart(f, items, order, now, bg);
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    const v = t.stage === 'free' ? 'clean' : player(i, t);
    const m = metrics(t, v);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    now += 45_000;
    const nx = coachAfter(f, c, t, m, items, order, now);
    rows.push({ t, v, line: nx.line.en });
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}

/** One level (the A♭ and C items of the third scale level) played clean on an earlier day, at `share` of their target. */
function profile(share: number): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  const l = fam('scales').levels[2];
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, order)) {
      if (d.spec.key !== AB && d.spec.key !== 0) continue;
      const bpm = Math.round(itemTargetBpm(d) * share);
      items[d.itemId] = { ...newItem(d), takes: 12, cleanBpm: bpm, rubato: { free: 2, quarters: 2 }, last: '2026-12-04T10:00:00Z', history: [{ at: '2026-12-04T10:00:00Z', bpm, cv: 0 }] };
    }
  });
  return items;
}
const BG: CoachBackground = { skilled: true, noProbe: true, spiral: true, minutes: 24 };
const oneLevel = () => ({ ...fam('scales'), levels: [fam('scales').levels[2]] }) as FamilyDef;

describe('the family coach: warm-up at 80 %, then the measuring take at last time\'s finishing tempo', () => {
  it('day 1 climb; days 2 and 3: the declared warm-up at 0.8 × reached, the measuring take at the day before\'s finishing tempo; clean on both → passed', () => {
    const items = profile(1);
    const f = oneLevel();
    session(f, items, () => 'clean', 40, BG, T0);
    let passedOn = -1;
    let marginPass = false;
    // the profile reached the target in an earlier session, so this run's day 0 is its first check: the pass is due on
    // day RECORD_MIN - 1 (the measuring days 1 and 2 at least: Q44/Q46)
    const PASS_DAY = Math.max(2, RECORD_MIN - 1);
    for (let n = 1; n <= PASS_DAY; n++) {
      const t0 = T0 + n * DAY;
      const before: Record<string, ItemState> = structuredClone(items);
      const rows = session(f, items, () => 'clean', 40, BG, t0);
      // the session's first take is the declared warm-up, at 80 % of the tempo reached on its item
      const w = rows[0].t;
      expect(w.warm || w.kind === 'warmup', `day ${n}: the first take is no warm-up`).toBe(true);
      // owner Q42 (L-149, 2026-12-08): the warm-up is on the item of the take after it
      expect(w.declared, `day ${n}: the warm-up is not declared`).toBe(true);
      // ... and always a mark under the take right after it (warmUnder: with the stretch rule the best reached can sit far above last time's finish)
      expect(w.bpm).toBe(warmUnder(reachedBpm(achieved(before, w.drill, t0)), rows[1].t.bpm));
      expect(announce(w, 'en')).toMatch(/^Warm-up at 80 %\./);
      expect(rows[1].t.drill.itemId, `day ${n}: the take after the warm-up is another item`).toBe(w.drill.itemId);
      // every item met that was due: its first timed main take is the measuring take, at the finishing tempo before the day
      let measured = 0;
      for (const [id, s] of Object.entries(before)) {
        if (!measureDue(s, t0)) continue;
        const first = rows.find((r) => r.t.drill.itemId === id && r.t.kind === 'main' && r.t.stage === null && !r.t.warm);
        if (!first) continue;
        measured++;
        expect(first.t.coldCheck, `day ${n}: ${id} first met without the measuring take`).toBe(true);
        expect(first.t.bpm, `day ${n}: ${id} not at last time's finishing tempo`).toBe(endTempo(s, t0)!.bpm);
        expect(items[id].measAt && localDayOf(items[id].measAt!)).toBe(localDayOf(t0));
      }
      expect(measured, `day ${n}: nothing measured`).toBeGreaterThan(0);
      const passed = Object.values(items).filter((s) => s.targetBpm && itemPass(s, 0, s.targetBpm).target);
      if (passed.length && passedOn < 0) passedOn = n;
      // never before two measuring days (an item measured on day 0 already — the profile's earlier play — may pass on day 1),
      // except the owner's margin pass (2026-12-08, ladder.ts oneDayPass, frozen): the session's first take clean and cold at
      // ≥ MARGIN_SHARE × the target. With the stretch climb (owner 2026-12-09) a clean learner's measuring take can land there.
      for (const p of passed) {
        const by = itemPass(p, 0, p.targetBpm!).by;
        const measDays = new Set((p.passLog ?? []).filter((x) => x.meas).map((x) => localDayOf(x.at))).size;
        if (by === 'margin') {
          // (cold as the frozen rule reads it, ladder.ts passCold: a take after its own warm-up at 80 % or less counts. 2026-12-23: a
          // clean learner now ends day 0 at ♩93 of a ♩66 target, so the first take of day 2 is over the margin after that warm-up)
          const days = [...new Set((p.passLog ?? []).map((x) => localDayOf(x.at)))];
          const firsts = days.map((d) => (p.passLog ?? []).find((x) => localDayOf(x.at) === d)!);
          expect(firsts.some((x) => passCold(x) && x.bpm >= MARGIN_SHARE * p.targetBpm! - 1e-9), `${p.itemId}: a margin pass without a cold first take at ${MARGIN_SHARE} × the target`).toBe(true);
          marginPass = true;
        } else expect(measDays, `${p.itemId} passed with one measuring day`).toBeGreaterThanOrEqual(2);
      }
    }
    // owner 2026-12-09 (sessions rule): the pass needs ≥ RECORD_MIN independent checks (days 0..RECORD_MIN - 1 here),
    // so none passes before PASS_DAY; the pass timing from a fresh climb is pinned by 'two clean measuring takes ...' above
    // (a margin pass — checked above — may come sooner)
    if (marginPass) expect(passedOn).toBeGreaterThanOrEqual(1);
    else expect(passedOn, `passed before RECORD_MIN (${RECORD_MIN}) independent checks, or never`).toBe(PASS_DAY);
  }, 120_000);

  it('a missed warm-up drops by the tempo rule and repeats once; the measuring take still comes at the finishing tempo', () => {
    const items = profile(1);
    const f = oneLevel();
    session(f, items, () => 'clean', 40, BG, T0);
    const t0 = T0 + DAY;
    const before: Record<string, ItemState> = structuredClone(items);
    // the warm-ups miss (both); everything else clean
    const rows = session(f, items, (_, t) => (t.warm || t.kind === 'warmup' ? 'not' : 'clean'), 12, BG, t0);
    // SPEC-WARMUP (2026-12-18): every item's first take in the new session is its own warm-up — the first item's two
    // (the miss and its one repeat), and no item more than two
    const warmsAll = rows.filter((r) => r.t.warm || r.t.kind === 'warmup');
    const byItem = new Map<string, number>();
    for (const r of warmsAll) byItem.set(r.t.drill.itemId, (byItem.get(r.t.drill.itemId) ?? 0) + 1);
    for (const [id, n] of byItem) expect(n, `${id}: the warm-up is played twice at most`).toBeLessThanOrEqual(2);
    const warms = warmsAll.filter((r) => r.t.drill.itemId === warmsAll[0].t.drill.itemId);
    expect(warms.length, 'the warm-up is played twice at most').toBe(2);
    expect(warms[1].t.bpm, 'the repeat is lower').toBeLessThan(warms[0].t.bpm);
    expect(rows[0].line).toMatch(/warm-up again/i);
    const meas = rows.find((r) => r.t.coldCheck)!;
    expect(meas, 'no measuring take').toBeTruthy();
    expect(rows.indexOf(meas)).toBe(2);
    expect(meas.t.bpm).toBe(endTempo(before[meas.t.drill.itemId], t0)!.bpm);
  }, 60_000);
});

// ── the key session ─────────────────────────────────────────────────────────────────────────────────────────────────
describe('the key session: the first rung warms up on itself at 80 %, then the measuring take', () => {
  function ksRun(items: Record<string, ItemState>, t0: number, player: (t: CoachTake) => V, n = 400): Row[] {
    let now = t0;
    const KS = keySessionLadder(P, 0, 'major', 2, items, { instrument: 'piano', now: t0 }) as FamilyDef;
    let c = coachStart(KS, items, 'fifths-up', now, { noProbe: true, minutes: 20 });
    const rows: Row[] = [];
    for (let i = 0; i < n; i++) {
      const t = coachTake(KS, c, items, order);
      const v = t.stage === 'free' ? 'clean' : player(t);
      const m = metrics(t, v);
      const d = t.drill;
      const s0 = items[d.itemId] ?? newItem(d);
      items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, false) ? { coldOk: true } : {}) }).state;
      now += 40_000;
      const nx = coachAfter(KS, c, t, m, items, order, now);
      rows.push({ t, v, line: nx.line.en });
      for (const x of nx.items ?? []) {
        const { ceil: _c, ...cur } = items[x.itemId] ?? x;
        items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
      }
      c = nx.state;
      if (nx.end) break;
    }
    return rows;
  }

  it('day 2: a known rung opens with one declared warm-up at 0.8 × reached, then the take at day 1\'s finishing tempo', () => {
    const items: Record<string, ItemState> = {};
    ksRun(items, T0, () => 'clean');
    const t1 = T0 + DAY;
    const before: Record<string, ItemState> = structuredClone(items);
    const rows = ksRun(items, t1, () => 'clean', 40);
    const wi = rows.findIndex((r) => r.t.declared);
    expect(wi, 'no declared warm-up on day 2').toBeGreaterThanOrEqual(0);
    const w = rows[wi].t;
    expect(w.warm).toBe(true);
    const r = reachedBpm(achieved(before, w.drill, t1));
    expect(Math.abs(w.bpm - warmUpBpm(r)), `warm-up ♩${w.bpm} vs 80 % of ♩${r}`).toBeLessThanOrEqual(Math.max(2, warmUpBpm(r) * 0.06));
    const next = rows[wi + 1].t;
    const s = before[next.drill.itemId];
    expect(next.drill.itemId).toBe(w.drill.itemId);
    if (measureDue(s, t1)) {
      expect(next.coldCheck, 'the take after the warm-up is not the measuring take').toBe(true);
      expect(Math.abs(next.bpm - endTempo(s, t1)!.bpm)).toBeLessThanOrEqual(1);
      expect(items[next.drill.itemId].measAt && localDayOf(items[next.drill.itemId].measAt!)).toBe(localDayOf(t1));
    }
    // every later measuring take is at its item's finishing tempo before the day
    for (const x of rows.filter((y) => y.t.coldCheck)) expect(Math.abs(x.t.bpm - endTempo(before[x.t.drill.itemId], t1)!.bpm), x.t.drill.itemId).toBeLessThanOrEqual(1);
    expect(rows.some((y) => y.t.coldCheck), 'no measuring take on day 2').toBe(true);
    void notesPerBeat;
  }, 120_000);
});
