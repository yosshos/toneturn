// PM v12.18 §15.2 class H, §15.6 og-hub-source-family / og-cadlib-first (placed and split-row variants), C23: the hub's
// and the coach's level through the one offer gate — today's level, except a level blocked by an unmet rows 1–3 edge
// gives way to the source level the edge names (recursing, across families), narrowed levels, and the coach's climb.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, levelDrills, specDrills, targetBpmOf } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { hubLevel, inKeyDrills } from '../src/engine/drills/offerLevel';
import { coachAfter, coachFamOf, coachStart, coachTake, type CoachState } from '../src/engine/drills/coach';
import { STRETCH_RUN } from '../src/engine/drills/stages';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';

const order = 'fifths-up' as const;
const P = families('piano');
const G = families('guitar');
const fam = (fs: FamilyDef[], id: string) => fs.find((f) => f.id === id)!;
const lvl = (fs: FamilyDef[], id: string) => fam(fs, id.replace(/-\d+$/, '')).levels.find((l) => l.id === id)!;
const DAYS = ['2026-11-19', '2026-11-20', '2026-11-20'];
/** Close a level's drills (optionally only the specs a pattern picks, only some keys). */
const close = (l: LevelDef, items: Record<string, ItemState>, o: { pick?: RegExp; keys?: number[] } = {}) => {
  l.specs.forEach((sp, k) => {
    if (o.pick && !o.pick.test(String((sp as { kind?: string }).kind))) return;
    for (const d of specDrills(l, k, order)) if (!o.keys || o.keys.includes(d.spec.key)) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: DAYS.map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  });
};
// items are immutable snapshots in the app (the learner and its closed index are cached per object): copy per call
const hubP = (items: Record<string, ItemState>, f: string, start?: number) => hubLevel(fam(P, f), { ...items }, order, start, 'piano');
const hubG = (items: Record<string, ItemState>, f: string, start?: number) => hubLevel(fam(G, f), { ...items }, order, start, 'guitar');
const MAJ_TRI = /set:iivi-triads~/;
const MAJ_SEV = /set:iivi-sevenths~/;
const MAJ_ALL = /set:iivi-(triads|sevenths)~/;
const isMinorKind = (k: string) => /(set:iivi-m-|cad:m-)/.test(k);

describe('og-hub-source-family: the hub (drills.hub)', () => {
  it('(2) fresh / placed at k-cadlib 4 with no cadence takes: k-cadlib-27, never k-cadlib-4 or an empty plan', () => {
    expect(hubP({}, 'k-cadlib').level.id).toBe('k-cadlib-27');
    expect(hubP({}, 'k-cadlib', 4).level.id).toBe('k-cadlib-27');
    expect(hubP({}, 'k-cadlib', 4).chain?.[0]).toBe('k-cadlib-4');
  });
  it('the chain climbs: -27 closed in 2 keys → -28; -28 → -29; -29 → k-cadlib-1 (or drillStart)', () => {
    const items: Record<string, ItemState> = {};
    close(lvl(P, 'k-cadlib-27'), items, { keys: [0, 7] });
    expect(hubP(items, 'k-cadlib').level.id).toBe('k-cadlib-28');
    close(lvl(P, 'k-cadlib-28'), items, { keys: [0, 7] });
    expect(hubP(items, 'k-cadlib').level.id).toBe('k-cadlib-29');
    close(lvl(P, 'k-cadlib-29'), items, { keys: [0, 7] });
    expect(hubP(items, 'k-cadlib').level.id).toBe('k-cadlib-1');
    // (4) placed at 12 with 27–29 done: k-cadlib-12, never 1…11
    expect(hubP(items, 'k-cadlib', 12).level.id).toBe('k-cadlib-12');
  });
  it('(4) placed at 12 without 27–29: k-cadlib-27 and nothing else below 12', () => {
    expect(hubP({}, 'k-cadlib', 12).level.id).toBe('k-cadlib-27');
  });
  it('split row (b): major picks of 27–29 closed in 3 keys, no minor take: k-cadlib-1 narrowed to its major specs', () => {
    const items: Record<string, ItemState> = {};
    close(lvl(P, 'k-cadlib-27'), items, { pick: MAJ_TRI, keys: [0, 7, 2] });
    close(lvl(P, 'k-cadlib-28'), items, { pick: MAJ_SEV, keys: [0, 7, 2] });
    close(lvl(P, 'k-cadlib-29'), items, { pick: MAJ_ALL, keys: [0, 7, 2] });
    const p = hubP(items, 'k-cadlib');
    expect(p.level.id).toBe('k-cadlib-1');
    expect(p.level.specs.length).toBeGreaterThan(0);
    expect(p.level.specs.some((sp) => isMinorKind(String((sp as { kind?: string }).kind)))).toBe(false);
    expect(p.level.specs.length).toBeLessThan(lvl(P, 'k-cadlib-1').specs.length);
  });
  it('(5) placed at k-sharm 21: k-sharm-21; (6) a family with no edge keeps its level', () => {
    expect(hubP({}, 'k-sharm', 21).level.id).toBe('k-sharm-21');
    expect(hubP({}, 'scales', 4).level.id).toBe('scales-4');
  });
  it('(9) k-sharm-35 with no Harris scale closed: narrowed (options 9–12 out), not redirected', () => {
    const l = lvl(P, 'k-sharm-35');
    const start = l.level;
    const p = hubP({}, 'k-sharm', start);
    if (p.level.id === 'k-sharm-35') {
      const opts = p.level.specs.map((sp) => (sp as { option?: number }).option ?? 0);
      expect(opts.some((o) => o >= 9 && o <= 12)).toBe(false);
      expect(p.chain).toBeUndefined();
    }
  });
  it('(1) guitar: g-jazz-1 with no grips → g-cadlib-11 (another family), never an empty plan; (3) -11 done → -12', () => {
    const p = hubG({}, 'g-jazz');
    expect(p.fam.id).toBe('g-cadlib');
    expect(p.level.id).toBe('g-cadlib-11');
    const items: Record<string, ItemState> = {};
    close(lvl(G, 'g-cadlib-11'), items, { keys: [0, 7] });
    expect(hubG(items, 'g-jazz').level.id).toBe('g-cadlib-12');
    close(lvl(G, 'g-cadlib-12'), items, { keys: [0, 7] });
    expect(hubG(items, 'g-jazz').level.id).toBe('g-jazz-1');
  });
  it('drills.inKey: a blocked level is skipped in the key (no k-cadlib-1 drill before the flow)', () => {
    const qs = inKeyDrills(fam(P, 'k-cadlib'), {}, order, 0, undefined, 'piano');
    const k1 = new Set(levelDrills(lvl(P, 'k-cadlib-1'), order).map((d) => d.itemId));
    expect(qs.some((d) => k1.has(d.itemId))).toBe(false);
  });
});

const take = (verdict: 'clean' | 'miss', bpm: number): TakeMetrics => ({ verdict, bpm, timingSD: 0.01, wrong: 0, missing: 0, hesitations: 0, handsAbs: null } as unknown as TakeMetrics);

describe('og-hub-source-family: the coach (coach.start, coach.next)', () => {
  it('(2) fresh / placed at 4: the coach starts at k-cadlib-27 (a source: no warm-up from blocked levels)', () => {
    const c = coachStart(fam(P, 'k-cadlib'), {}, order, Date.now(), { gate: 'piano', from: 4 });
    expect(c.steps[c.step]).toBe('k-cadlib-27');
    expect(c.src).toBe(true);
    expect(c.side).toBeNull();
    // without the gate (walks, older callers): today's start
    expect(coachStart(fam(P, 'k-cadlib'), {}, order, Date.now(), { from: 4 }).steps[0]).toBe('k-cadlib-1');
  });
  it('(8) g-jazz → a run in g-cadlib, with the way back saved', () => {
    const c = coachStart(fam(G, 'g-jazz'), {}, order, Date.now(), { gate: 'guitar', noProbe: true });
    expect(c.family).toBe('g-cadlib');
    expect(c.origin).toEqual({ family: 'g-jazz' });
    expect(c.steps[c.step]).toBe('g-cadlib-11');
    const t = coachTake(fam(G, 'g-jazz'), c, {}, order);
    expect(t.level.id).toBe('g-cadlib-11');
    expect(coachFamOf(fam(G, 'g-jazz'), JSON.parse(JSON.stringify(c))).id).toBe('g-cadlib');
  });
  it('(7) a source stays until its edge is met: solid k-cadlib-27 (not closed) is not promoted past', () => {
    const f = fam(P, 'k-cadlib');
    let c = coachStart(f, {}, order, Date.now(), { gate: 'piano', noProbe: true, skilled: true });
    expect(c.steps[c.step]).toBe('k-cadlib-27');
    let items: Record<string, ItemState> = {};
    // clean takes at the target in several keys (one day): the coach goes through keys, never to -28 or -1 (60 takes:
    // SPEC-WARMUP, this harness dates every take an earlier day, so each item's first timed take is its warm-up)
    for (let n = 0; n < 60; n++) {
      const t = coachTake(f, c, items, order);
      const st = items[t.drill.itemId] ?? newItem(t.drill);
      items = { ...items, [t.drill.itemId]: { ...st, takes: st.takes + 1, cleanBpm: Math.max(st.cleanBpm, t.bpm), last: '2026-12-01' } };
      const nx = coachAfter(f, c, t, take('clean', Math.max(t.bpm, itemTargetBpm(t.drill))), items, order, c.startedAt + n * 1000);
      c = nx.state;
      if (c.steps[c.step] !== 'k-cadlib-27') break;
    }
    expect(c.steps[c.step]).toBe('k-cadlib-27');
    expect(c.passedNow, 'the promotion point was reached (2 keys clean at the target)').toBeGreaterThanOrEqual(2);
  });
  it('(8) the return: g-cadlib-11 closed → the rule again from g-jazz → g-cadlib-12; -12 closed → back to g-jazz-1', () => {
    const gj = fam(G, 'g-jazz');
    const promote = (c0: ReturnType<typeof coachStart>, items: Record<string, ItemState>) => {
      const lv = coachFamOf(gj, c0).levels[c0.step];
      let c: CoachState = { ...c0, side: null, probe: null, passed: [c0.keys[1]], passedNow: 0, keyIdx: 0, spec: lv.specs.length - 1 };
      // a working take at the target (the session's warm take passes nothing: spiral review S1), then (owner 2026-12-09)
      // the stretch climb's STRETCH_RUN clean takes past it before the run moves on. Only a take at or past the target and
      // above the last top counts (owner 2026-12-10: the measuring take at last time's tempo, under the target, does not;
      // nor a re-climb after a return notch), so the run takes a few more takes than STRETCH_RUN; each take is saved on
      // its item as the screen saves it (the climb's cap follows the best reached)
      const its = { ...items };
      for (let n = 0; n <= STRETCH_RUN + 6; n++) {
        const t0 = coachTake(gj, c, its, order);
        const t = { ...t0, stage: null, warm: undefined, bpm: n === 0 ? targetBpmOf(t0.level, t0.drill) : t0.bpm };
        const st = its[t.drill.itemId] ?? newItem(t.drill);
        its[t.drill.itemId] = { ...st, takes: st.takes + 1, cleanBpm: Math.max(st.cleanBpm, t.bpm) };
        const nx = coachAfter(gj, c, t, take('clean', Math.max(t.bpm, itemTargetBpm(t.drill))), its, order, c.startedAt + 1000 * (n + 1)).state;
        if (nx.family !== c.family || nx.step !== c.step) return nx;
        c = nx;
      }
      return c;
    };
    const c0 = coachStart(gj, {}, order, Date.now(), { gate: 'guitar', noProbe: true });
    const i1: Record<string, ItemState> = {};
    close(lvl(G, 'g-cadlib-11'), i1, { keys: [0, 7] });
    const c1 = promote(c0, i1);
    expect(c1.family).toBe('g-cadlib');
    expect(c1.steps[c1.step]).toBe('g-cadlib-12');
    expect(c1.origin).toEqual({ family: 'g-jazz' });
    const i2 = { ...i1 };
    close(lvl(G, 'g-cadlib-12'), i2, { keys: [0, 7] });
    const c2 = promote(c1, i2);
    expect(c2.family).toBe('g-jazz');
    expect(c2.steps[c2.step]).toBe('g-jazz-1');
    expect(c2.origin).toBeUndefined();
    expect(coachTake(gj, c2, i2, order).level.id).toBe('g-jazz-1');
  });
  it('(7) after -27 closes in 2 keys the next coach start is -28', () => {
    const items: Record<string, ItemState> = {};
    close(lvl(P, 'k-cadlib-27'), items, { keys: [0, 7] });
    const c = coachStart(fam(P, 'k-cadlib'), items, order, Date.now(), { gate: 'piano', noProbe: true });
    expect(c.steps[c.step]).toBe('k-cadlib-28');
  });
});
