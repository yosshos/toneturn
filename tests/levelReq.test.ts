// SPEC-LEVELS-BY-COMBINATION §9.2 T1 / §9.5 T7 (R1): the one requirement table and the one tier function of a combination
// take — monotone over the levels, every row anchored, the count cap K holds the own axis plus k_req at the §9.3 bounds;
// comboTier = min(grade, tempo) with no Level 3 cap; the cell pass (≥ 3 clean takes in ≥ 2 sessions) per supply unit.
import { describe, expect, it } from 'vitest';
import { CELL_PREFIX, CLICK_GRADE, comboCells, comboTier, concLevel, fastNeed, gradeLevel, K_REQ, kReq, levelReqTable, slowAt, slowGrade, slowReq, tempoLevel, type ComboBase } from '../src/engine/levelReq';
import { BENCH_NPS, COMBO_NPS, COMBO_R, TRINITY_NPS } from '../src/engine/drills/stages';
import { ARPEGGIO_FACTOR } from '../src/engine/drills/tierBounds';
import { comboId, materialOf, type ExprMaterial } from '../src/engine/drills/expr';
import { kCap, SLOW_FLOOR } from '../src/engine/drills/load';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { courseAreas } from '../src/engine/progressView';
import { subOf } from '../src/engine/subAreas';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState } from '../src/engine/drills/types';

const lineMat: ExprMaterial = { line: true, perHand: 15, hands: 'R', role: 'scale', beats: 8, bars: 2, cell: 1, triplets: false, eighthPairs: true, thinnable: true, chords: false, ownMarks: false };
const H = 3600_000;
const T0 = Date.UTC(2026, 11, 1, 9);
const iso = (ms: number) => new Date(ms).toISOString();

describe('T1 the requirement table (§2, §4)', () => {
  it('F(L) is the slower of ABRSM and Trinity; r(L) is 1 to Level 4, then below 1 and falling', () => {
    expect(COMBO_NPS).toEqual(BENCH_NPS.map((b, i) => Math.min(b, TRINITY_NPS[i])));
    expect(COMBO_R.slice(0, 5)).toEqual([1, 1, 1, 1, 1]);
    for (let L = 5; L <= 8; L++) expect(COMBO_R[L]).toBeLessThan(1);
    expect(COMBO_R[8]).toBeCloseTo(0.8, 1);
  });
  it('k_req is 0 at 0–3, 1 at 4–7, 2 at 8 (owner Q1); S only in Time (owner Q2)', () => {
    expect(K_REQ).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2]);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((L) => slowReq('pulse', L))).toEqual([null, null, null, 60, 50, 50, 40, 40, 40]);
    expect([3, 4, 6].map((L) => slowReq('subdivision', L))).toEqual([null, 50, 40]);
    expect(slowReq('dynamics', 6)).toBeNull();
    expect(slowReq('scales', 8)).toBeNull();
    expect(slowAt(3)).toBe(SLOW_FLOOR[0].bpm);
  });
  it('monotone: k_req, F and the material floor never fall; S never rises; every row carries an anchor', () => {
    const rows = levelReqTable();
    expect(rows.length).toBeGreaterThan(100);
    const bySub = new Map<string, typeof rows>();
    for (const r of rows) bySub.set(r.sub, [...(bySub.get(r.sub) ?? []), r]);
    for (const [, rs] of bySub)
      for (let i = 1; i < rs.length; i++) {
        const [a, b] = [rs[i - 1], rs[i]];
        expect(b.L).toBe(a.L + 1);
        if (a.k !== null && b.k !== null) expect(b.k).toBeGreaterThanOrEqual(a.k);
        expect(b.F).toBeGreaterThanOrEqual(a.F);
        if (a.S !== null && b.S !== null) expect(b.S).toBeLessThanOrEqual(a.S);
      }
    for (const r of rows) {
      expect(r.anchor.length).toBeGreaterThan(0);
      expect(r.cite.length).toBeGreaterThan(0);
    }
    for (let m = 0; m <= 8; m++) for (let L = 0; L < 8; L++) {
      const a = fastNeed(L, { line: false, m, targetNps: 3 });
      const b = fastNeed(L + 1, { line: false, m, targetNps: 3 });
      if (a !== null && b !== null) expect(b).toBeGreaterThanOrEqual(a);
    }
  });
  it('the own axis plus k_req fits the count cap K at the §9.3 bounds (1 at L0–3; 2 at L4–7 from W 3; 3 at L8 from W 4)', () => {
    for (let L = 0; L <= 8; L++) {
      const W = L <= 3 ? 0 : L <= 7 ? 3 : 4;
      expect(1 + kReq(L)).toBeLessThanOrEqual(kCap(W));
    }
    // a material-owned sub-area holds k_req axes: 1 from L4 within K(0), 2 at L8 within K(3)
    expect(kReq(4)).toBeLessThanOrEqual(kCap(0));
    expect(kReq(8)).toBeLessThanOrEqual(kCap(3));
  });
});

describe('T7 comboTier = min(grade, tempo), no Level 3 cap (R1, §2.3–§2.4)', () => {
  const take = (nps: number, m = 6) => ({ nps, line: true, m, targetNps: BENCH_NPS[m] });
  it('the grade is the value row (VAR §2.10 unchanged), never below the sub-area first level', () => {
    expect(gradeLevel({ axis: 'artic', value: 'staccato' }, lineMat)).toBe(4);
    expect(gradeLevel({ axis: 'artic', value: 'staccato' }, { ...lineMat, hands: 'RL' })).toBe(6);
    expect(gradeLevel({ axis: 'loud', value: 'ff' }, lineMat)).toBe(5);
    expect(gradeLevel({ axis: 'swing', value: 'triplet' }, lineMat)).toBe(2); // opens at L1 as practice, counts from L2
    expect(gradeLevel({ axis: 'click', value: '24' }, lineMat)).toBe(CLICK_GRADE['24']);
    expect([60, 50, 40, 66].map(slowGrade)).toEqual([3, 5, 8, null]);
  });
  it('the tempo level reads F(L) on single-line material, the material floor m + 2, arpeggios × 0.78', () => {
    expect(tempoLevel(take(COMBO_NPS[6], 6))).toBe(6);
    expect(tempoLevel(take(COMBO_NPS[6] * 0.95, 6))).toBe(6); // the pass rule's share of a target (PASS_SHARE)
    expect(tempoLevel(take(COMBO_NPS[6] * 0.94, 6))).toBe(5);
    expect(tempoLevel(take(9, 2))).toBe(4); // an L8 speed on L2 material counts at L4 at most (red team #11)
    expect(tempoLevel({ ...take(COMBO_NPS[6] * ARPEGGIO_FACTOR.piano, 6), factor: ARPEGGIO_FACTOR.piano })).toBe(6);
    // textured: target(m) × F(L) ÷ BENCH(m) — at m = L that is r(L) × the target
    const tex = { line: false, m: 7, targetNps: 4 };
    expect(tempoLevel({ ...tex, nps: 4 * COMBO_R[7] + 0.01 })).toBe(7);
  });
  it('no T3 cap: a staccato met at the Level 6 speed on Level 6 material is a Level 4 record; hands together a Level 6 one', () => {
    expect(comboTier({ axis: 'artic', value: 'staccato' }, lineMat, take(COMBO_NPS[6]))).toBe(4);
    expect(comboTier({ axis: 'artic', value: 'staccato' }, { ...lineMat, hands: 'RL' }, take(COMBO_NPS[6]))).toBe(6);
    expect(comboTier({ axis: 'artic', value: 'staccato' }, { ...lineMat, hands: 'RL' }, take(COMBO_NPS[4]))).toBe(4);
    expect(comboTier({ axis: 'slow', value: '40' }, lineMat, take(1, 3))).toBe(5); // slow ♩40 on L3 material: the floor m + 2
  });
  it('concLevel: one other axis reads Level 7, two from two different slots Level 8', () => {
    const st = { axis: 'artic' as const, value: 'staccato' };
    expect(concLevel([st], st)).toBe(3);
    expect(concLevel([st, { axis: 'loud', value: 'p' }], st)).toBe(7);
    expect(concLevel([st, { axis: 'loud', value: 'p' }, { axis: 'accent', value: 'beat-1' }], st)).toBe(8);
    expect(concLevel([st, { axis: 'loud', value: 'p' }, { axis: 'loud-shape', value: 'cresc' }], st)).toBe(7); // two loudness values are one slot
  });
});

describe('R1 cell records: ≥ 3 clean takes in ≥ 2 sessions per unit (axis value × base family), counted in Touch and Time', () => {
  const lv = familyById('scales' as never)!.levels.find((l) => l.id === 'scales-24')!;
  const d: Drill = levelDrills({ ...lv, keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const base: ComboBase = { levelId: 'scales-24', family: 'scales', tier: 5, npb: notesPerBeat(d), targetBpm: itemTargetBpm(d), mat: materialOf(d) };
  const cid = comboId(d.itemId, [{ axis: 'artic', value: 'staccato' }]);
  const st = (bpms: number[], hs: number[]): ItemState => ({ ...newItem(d), itemId: cid, takes: bpms.length, passLog: bpms.map((bpm, i) => ({ at: iso(T0 + hs[i] * H), bpm })), history: bpms.map((bpm, i) => ({ at: iso(T0 + hs[i] * H), bpm, cv: 0 })), last: iso(T0 + hs[hs.length - 1] * H) });
  it('one session is not enough; two sessions pass the unit at the highest tier its takes reach', () => {
    expect(comboCells({ [cid]: st([100, 100, 100], [0, 0.1, 0.2]) }, () => base)).toEqual([]);
    const two = comboCells({ [cid]: st([100, 100, 100], [0, 0.1, 3]) }, () => base);
    expect(two).toEqual([{ exerciseId: `${CELL_PREFIX}artic:staccato:scales`, tier: 4, key: null, at: T0 + 3 * H, sub: 'articulation' }]);
    expect(subOf(two[0].exerciseId)).toBe('articulation');
  });
  it('the microphone writes no Touch cell; a Time value does', () => {
    const mic = st([100, 100, 100], [0, 0.1, 3]);
    mic.passLog = mic.passLog!.map((e) => ({ ...e, src: 'mic' as const }));
    expect(comboCells({ [cid]: mic }, () => base)).toEqual([]);
  });
  it('wired: the Touch area reads the cell record above Level 3 (no T3 cap) and stores it', () => {
    const items = { [cid]: { ...st([100, 100, 100], [0, 0.1, 3]), family: 'scales' as never } };
    const touch = courseAreas('keys', { items, now: T0 + 10 * H }).find((a) => a.area === 'touch')!;
    const cells = touch.persist!.passes.filter((p) => p.exerciseId.startsWith(CELL_PREFIX));
    expect(cells.map((p) => [p.exerciseId, p.tier])).toEqual([[`${CELL_PREFIX}artic:staccato:scales`, 4]]);
    expect(touch.subs?.articulation ?? null).toBeNull(); // one unit is one record: a level still needs the breadth rule
  });
});

describe('R2 Touch steps tiered by their demand (grade × tempo, §8 M3 with the v1.1 list)', () => {
  it('the re-tiers stand; no step moves down for being single-axis', async () => {
    const { contentTier } = await import('../src/engine/contentTier');
    expect(contentTier('control-2')).toBe(5);
    expect(contentTier('control-3', 4)).toBe(5);
    expect([0, 1, 2].map((o) => contentTier('control-4', o))).toEqual([2, 2, 5]);
    expect([0, 1, 2].map((o) => contentTier('control-13', o))).toEqual([3, 3, 6]);
    expect([2, 3].map((o) => contentTier('control-15', o))).toEqual([2, 2]);
    expect(contentTier('k-indep-7')).toBe(1);
    // single-axis steps keep their tier (red team B2): the staccato and dynamics drill steps of B10
    expect([contentTier('control-18'), contentTier('control-21'), contentTier('advanced-13')]).toEqual([4, 7, 8]);
  });
});

describe('R3 the combo condition: from Level 4 one mastered combination at the level (k_req axes, fast test, base ≥ t − 2)', async () => {
  const { comboMet, comboSource, comboItemsOf, AREA_COMBO_SCOPE, subComboScope } = await import('../src/engine/levelReq');
  const { comboBaseOf } = await import('../src/engine/progressView');
  const { PIANO_ITEMS, comboItem } = await import('./pmFixtures');
  const now = Date.parse('2026-11-25T10:00:00Z');
  const arp = { kind: 'material' as const, subs: new Set(['arpeggios'] as const) };
  it('a mastered one-axis combination on Level 4 material at the Level 4 speed meets Level 4 only (the fast test), never 8 (two axes)', () => {
    const xs = comboItemsOf(PIANO_ITEMS, comboBaseOf, now);
    expect(xs).toHaveLength(1);
    expect([3, 4, 5, 6, 7, 8].map((t) => comboMet(t, xs, arp))).toEqual([true, true, false, false, false, false]);
    expect(comboMet(4, xs, { kind: 'material', subs: new Set(['scales'] as const) })).toBe(false);
  });
  it('one session is not mastered; a take under the fast test does not count', () => {
    const one = comboItem('arpeggios', 6);
    const id = Object.keys(one)[0];
    const items = { ...PIANO_ITEMS, [id]: { ...one[id], history: one[id].history.slice(1) } };
    expect(comboMet(4, comboItemsOf(items, comboBaseOf, now), arp)).toBe(false);
    const slowTakes = { ...PIANO_ITEMS, [id]: { ...one[id], history: one[id].history.map((h) => ({ ...h, bpm: Math.round(h.bpm * 0.6) })) } };
    expect(comboMet(4, comboItemsOf(slowTakes, comboBaseOf, now), arp)).toBe(false);
  });
  it('wired: Arpeggios holds Level 4 with the mastered combination and loses it without (levels never fall: the high-water holds a shown level)', () => {
    const subsOf = (items: Record<string, ItemState>) => courseAreas('keys', { items, now }).find((a) => a.area === 'technique')!.subs!;
    expect(subsOf(PIANO_ITEMS).arpeggios).toBe(4);
    const plain = Object.fromEntries(Object.entries(PIANO_ITEMS).filter(([k]) => !k.includes(':x-')));
    expect(subsOf(plain).arpeggios ?? -1).toBeLessThan(4);
  });
  it('the waiver keys on axes and input: odd meters and pedal have no built value; the microphone waives Technique, Harmony, Solo, Comping', () => {
    expect(comboSource(subComboScope('oddmeter')!)).toBe(false);
    expect(comboSource(subComboScope('pedal')!)).toBe(false);
    expect(comboSource(subComboScope('dynamics')!)).toBe(true);
    expect(comboSource(subComboScope('scales')!)).toBe(true);
    expect(comboSource(subComboScope('scales')!, { mic: true })).toBe(false);
    expect(comboSource(AREA_COMBO_SCOPE.time, { mic: true })).toBe(true);
    expect(subComboScope('build')).toBeNull();
    expect(subComboScope('reading')).toBeNull();
  });
  it('a Touch value counts with its other axes: staccato + p on a hands-together scale credits Articulation at the level its grade and tempo reach', () => {
    const lv = familyById('scales' as never)!.levels.find((l) => l.id === 'scales-10')!; // L6, hands together, 4 octaves
    const d: Drill = levelDrills({ ...lv, keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
    const t = itemTargetBpm(d);
    const plainSt: ItemState = { ...newItem(d), takes: 6, cleanBpm: t, history: [{ at: '2026-11-19T10:00:00Z', bpm: t, cv: 0 }, { at: '2026-11-20T10:00:00Z', bpm: t, cv: 0 }] };
    const cid = comboId(d.itemId, [{ axis: 'artic', value: 'staccato' }, { axis: 'loud', value: 'p' }]);
    const st: ItemState = { ...newItem(d), itemId: cid, takes: 4, history: [{ at: '2026-11-19T10:05:00Z', bpm: t, cv: 0 }, { at: '2026-11-20T10:05:00Z', bpm: t, cv: 0 }] };
    const xs = comboItemsOf({ [d.itemId]: plainSt, [cid]: st }, comboBaseOf, now);
    const artic = { kind: 'credited' as const, subs: new Set(['articulation'] as const) };
    expect([4, 6, 7, 8].map((tt) => comboMet(tt, xs, artic))).toEqual([true, true, false, false]);
    // the p is a partner at any level, but credited it is a Level 0 grade: never a Dynamics Level 4 combination (§2.2)
    expect(comboMet(4, xs, { kind: 'credited', subs: new Set(['dynamics'] as const) })).toBe(false);
  });
});

describe('R4 the slow condition: Time · pulse from Level 3, subdivision from Level 4 (one mastered slow record at S(t))', async () => {
  const { slowMet, slowItemsOf, slowChecks, SLOW_SERVED, slowId } = { ...(await import('../src/engine/levelReq')), ...(await import('../src/engine/drills/load')) };
  const { comboBaseOf } = await import('../src/engine/progressView');
  const lv = familyById('k-rhythm' as never)!.levels[2];
  const d: Drill = levelDrills({ ...lv, keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const rec = (bpm: number, days: string[]) => {
    const id = slowId(d.itemId, bpm);
    return { [id]: { ...newItem(d), itemId: id, takes: days.length, history: days.map((at) => ({ at, bpm, cv: 0 })) } as ItemState };
  };
  const two = ['2026-11-19T10:00:00Z', '2026-11-20T10:00:00Z'];
  it('met by a mastered slow record at the floor or slower; one session, or a faster record, is not', () => {
    expect(slowMet(3, slowItemsOf(rec(60, two), comboBaseOf), 'pulse')).toBe(true);
    expect(slowMet(4, slowItemsOf(rec(60, two), comboBaseOf), 'pulse')).toBe(false); // L4 asks ♩50
    expect(slowMet(4, slowItemsOf(rec(50, two), comboBaseOf), 'pulse')).toBe(true);
    expect(slowMet(3, slowItemsOf(rec(60, two.slice(1)), comboBaseOf), 'pulse')).toBe(false);
    expect(slowMet(2, [], 'pulse')).toBe(true); // below Level 3 Pulse asks none
    expect(slowMet(3, [], 'subdivision')).toBe(true); // Subdivision from Level 4
    expect(slowMet(4, [], 'subdivision')).toBe(false);
  });
  it('waived while no slow take is served (no built slow value): no condition reaches the rank', () => {
    expect(SLOW_SERVED()).toBe(false);
    expect(slowChecks(['pulse', 'subdivision'], { slows: () => [] })).toEqual({});
  });
});

describe('R6 a Touch or Time round at t draws mastered combination items whose cell holds t', async () => {
  const { roundComboCands, comboBaseOf } = await import('../src/engine/progressView');
  const { comboItemsOf, AREA_COMBO_SCOPE } = await import('../src/engine/levelReq');
  const lv = familyById('scales' as never)!.levels.find((l) => l.id === 'scales-24')!;
  const d: Drill = levelDrills({ ...lv, keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const t = itemTargetBpm(d);
  const cid = comboId(d.itemId, [{ axis: 'artic', value: 'staccato' }]);
  const hs = [0, 0.1, 3];
  const st: ItemState = { ...newItem(d), itemId: cid, family: 'scales' as never, takes: 3, passLog: hs.map((h) => ({ at: iso(T0 + h * H), bpm: t })), history: hs.map((h) => ({ at: iso(T0 + h * H), bpm: t, cv: 0 })), last: iso(T0 + 3 * H) };
  // the plain scale's own clean takes set the ceiling the combination is mastered against (VL §5.3)
  const plain: ItemState = { ...newItem(d), takes: 4, history: [{ at: iso(T0 - 30 * H), bpm: t, cv: 0 }, { at: iso(T0 - 5 * H), bpm: t, cv: 0 }] };
  const items = { [d.itemId]: plain, [cid]: st };
  const now = T0 + 10 * H;
  const cell = { exerciseId: `${CELL_PREFIX}artic:staccato:scales`, tier: 4, key: null, at: T0 + 3 * H };
  it('served as its combination drill on its own item, the cell as the exercise, its clean conjunctive (goal.expr)', () => {
    const cs = roundComboCands(comboItemsOf(items, comboBaseOf, now), items, [cell], 4, AREA_COMBO_SCOPE.touch.subs);
    expect(cs).toHaveLength(1);
    expect(cs[0]).toMatchObject({ exerciseId: cell.exerciseId, tier: 4, key: 0, levelId: 'scales-24' });
    expect(cs[0].drill.itemId).toBe(cid);
    expect(cs[0].drill.goal.expr?.map((v) => v.axis)).toEqual(['artic']);
  });
  it('none above the cell tier, none for Time (a Touch value), none when the item is not mastered', () => {
    expect(roundComboCands(comboItemsOf(items, comboBaseOf, now), items, [cell], 5, AREA_COMBO_SCOPE.touch.subs)).toEqual([]);
    expect(roundComboCands(comboItemsOf(items, comboBaseOf, now), items, [cell], 4, AREA_COMBO_SCOPE.time.subs)).toEqual([]);
    const one = { [d.itemId]: plain, [cid]: { ...st, history: st.history!.slice(0, 2) } };
    expect(roundComboCands(comboItemsOf(one, comboBaseOf, now), one, [cell], 4, AREA_COMBO_SCOPE.touch.subs)).toEqual([]);
  });
});

describe('R3 waiver: Improvisation (its concurrency is the constraint stack, no `:x-` item)', async () => {
  const { subComboScope, AREA_COMBO_SCOPE } = await import('../src/engine/levelReq');
  it('no combo condition on Improvisation or its sub-areas', () => {
    expect(AREA_COMBO_SCOPE.improv).toBeUndefined();
    expect(subComboScope('lines')).toBeNull();
    expect(subComboScope('vocabulary')).toBeNull();
  });
});
