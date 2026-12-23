// SPEC-PRACTICE-BY-SUBAREA v2 chunk B7a (owner 2026-12-12 Q4, Q9, Q10, Q13): the key-set tables, the per-key state,
// key coverage in the one readiness path, the promotion round's keys, and the "what's left" / "already done for Level
// N+1" data.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { FOUR_KEYS, K_H, K_I, K_T, keyLabel, keySet, keyTableOf, roundKeyCount, type KeyRef } from '../src/engine/practice/keySets';
import { alreadyDoneNext, hasKeySets, keyCoverage, keyGatedReady, keyGrid, keyState, keysLeft, requiredKeys, roundKeyOk, roundKeys, spreadKeys, type KeyLearner, type PassLike } from '../src/engine/practice/keyState';
import { STEP_SUB, SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import { KNOWN_EMPTY } from '../src/engine/subAreaLevels';
import { gapsText, keyGaps } from '../src/engine/practice/keyGaps';
import { KEY_GAP_HW, KEY_GAP_PASSES } from './fixtures/keyGapLearner';
import { courseAreas } from '../src/engine/progressView';
import { COURSE_IDS } from '../src/engine/registry';
import type { AxisPass, AxisRankCore } from '../src/engine/axisRank';

const H = 3600_000;
const DAY = 24 * H;
const T0 = Date.UTC(2026, 10, 1, 9);
const C = 0, D = 2, E = 4, F = 5, G = 7, A = 9;
const maj = (pc: number): KeyRef => ({ pc, minor: false });
const min = (pc: number): KeyRef => ({ pc, minor: true });
const sorted = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);
const pass = (exerciseId: string, tier: number, key: number, at = T0): PassLike => ({ exerciseId, tier, key, at });

describe('KEY_SET tables (§4.2)', () => {
  it('K_T is the ABRSM union: grows level by level, all 12 from L5', () => {
    expect(K_T[0]).toEqual({ maj: [C], min: [D] });
    expect([0, 1, 2, 3, 4, 5].map((l) => [K_T[l].maj.length, K_T[l].min.length])).toEqual([[1, 1], [3, 2], [5, 4], [7, 6], [10, 8], [12, 12]]);
    for (let l = 1; l <= 8; l++) for (const m of ['maj', 'min'] as const) for (const k of K_T[l - 1][m]) expect(K_T[l][m], `${l} ${m}`).toContain(k);
  });
  it('K_H(L) = K_T(L − 1) ∪ {C, G, F}; K_H(0) = C, G, F', () => {
    expect(sorted(K_H[0].maj)).toEqual(sorted([C, G, F]));
    expect(K_H[0].min).toEqual([]);
    for (let l = 1; l <= 8; l++) {
      expect(sorted(K_H[l].maj), `L${l}`).toEqual(sorted([...new Set([...K_T[l - 1].maj, C, G, F])]));
      expect(sorted(K_H[l].min), `L${l}`).toEqual(sorted(K_T[l - 1].min));
    }
  });
  it('K_I lags two levels (Trinity anchor), no minor before L4, all 12 at L7 (Q4)', () => {
    for (let l = 0; l < 4; l++) expect(K_I[l].min, `L${l}`).toEqual([]);
    expect(sorted(K_I[4].min)).toEqual(sorted([D, A, E, G, 11]));
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((l) => [K_I[l].maj.length, K_I[l].min.length])).toEqual([[1, 0], [3, 0], [3, 0], [3, 0], [5, 5], [7, 6], [10, 8], [12, 12]]);
    for (let l = 2; l <= 8; l++) for (const k of K_T[l - 2].maj) expect(K_I[l].maj, `L${l}`).toContain(k);
    for (let l = 4; l <= 8; l++) for (const k of K_T[l - 2].min) expect(K_I[l].min, `L${l}`).toContain(k);
  });
  it('keySet reads the right table per sub-area and form; key-free sub-areas have none; transposition = K_T', () => {
    expect(keySet('scales', 1, 'minor')).toEqual([D, A]);
    expect(keySet('connect', 0)).toEqual([C, G, F]);
    expect(keySet('lines', 2, 'minor')).toEqual([]);
    expect(keySet('transpose', 1)).toEqual([C, G, F]);
    for (const s of SUB_AREAS) if (s.keyKind !== 'key') expect(keySet(s.id, 5), s.id).toEqual([]);
    expect(SUB_AREAS.filter((s) => keyTableOf(s.id) === 'I').map((s) => s.id)).toEqual(['comping', 'vocabulary', 'lines']);
    expect(keySet('scales', 9)).toHaveLength(12); // beyond Level 8 reads L8
  });
  it('a technique form new at L6–L8 gates on ABRSM four keys at its first level, all 12 after', () => {
    expect(keySet('scales', 7, 'major', 7)).toEqual([...FOUR_KEYS[7].maj]);
    expect(keySet('scales', 8, 'major', 7)).toHaveLength(12);
    expect(keySet('scales', 7, 'major')).toHaveLength(12);
  });
  it('the round key count is 2 for a set of ≤ 3, else 3 (Q9); labels are Latin', () => {
    expect([1, 2, 3, 4, 12].map(roundKeyCount)).toEqual([2, 2, 2, 3, 3]);
    expect([keyLabel(maj(8)), keyLabel(min(6)), keyLabel(min(8))]).toEqual(['A♭', 'F♯m', 'G♯m']);
  });
});

describe('required keys follow the level content (Q15)', () => {
  it('Harmony · connecting at L0: C, G, F (the minor cadence step has no L0 minor key)', () => {
    expect(requiredKeys('connect', 0)).toEqual([maj(C), maj(G), maj(F)]);
  });
  it('a cell with no content requires nothing', () => {
    // every cell KNOWN_EMPTY lists today (connect@1 left the list with k-vl-1: SPEC-PIANO-DEPTH Q3)
    for (const tag of Object.keys(KNOWN_EMPTY)) {
      const [sub, level] = tag.split('@');
      expect(requiredKeys(sub as PianoSubId, Number(level)), tag).toEqual([]);
    }
  });
});

describe('Q13 coverage: Level N ready needs one pass in every key of the set', () => {
  const core = (rank: number | null): AxisRankCore => ({ status: rank === null ? 'started' : 'ranked', rank, rankHW: rank, shownRank: rank, ready: null, placed: null, top: 8, bandWaived: null, bar: null, provisional: false });
  it('passes in C only: not ready at a level whose set is C, G, F', () => {
    // (Level 1: Building chords starts there since 2026-12-23, when the arpeggiated triads moved to Technique)
    const passes = [pass('k-vl-1', 1, C), pass('k-first-10', 1, C), pass('k-sharm-71', 1, C)];
    const cov = keyCoverage('harmony', 1, passes);
    expect(cov.ok).toBe(false);
    expect(cov.subs.map((s) => [s.sub, s.missing.map(keyLabel)])).toEqual([['build', ['G', 'F']], ['connect', ['G', 'F']]]);
    const g = keyGatedReady({ course: 'keys', area: 'harmony', ready: core(1), hw: 0, readyAt: () => T0, passes });
    expect(g.ready.rank).toBe(0);
    expect(g.ready.bar).toMatchObject({ next: 1, missing: ['key'], have: 2, need: 6 });
    expect(g.readyAt(1)).toBeNull();
  });
  it('after covering every key it is ready, from the time the last key was covered', () => {
    const passes = [pass('k-vl-1', 1, C), pass('k-vl-1', 1, G, T0 + DAY), pass('k-vl-1', 1, F, T0 + 2 * DAY), pass('k-first-10', 1, C), pass('k-first-10', 1, G), pass('k-first-10', 1, F, T0 + 3 * DAY)];
    expect(keyCoverage('harmony', 1, passes).ok).toBe(true);
    const g = keyGatedReady({ course: 'keys', area: 'harmony', ready: core(1), hw: null, readyAt: () => T0, passes });
    expect(g.ready.rank).toBe(1);
    expect(g.readyAt(1)).toBe(T0 + 3 * DAY);
  });
  it('D1 (SPEC-REHARM v2 §3.1): a gating sub-area with no pass at the level blocks too; the stored high-water never falls', () => {
    const conn = [pass('k-vl-1', 1, C), pass('k-vl-1', 1, G), pass('k-vl-1', 1, F)];
    const c = keyCoverage('harmony', 1, conn);
    expect(c.ok).toBe(false);
    expect(c.subs.filter((s) => s.missing.length).map((s) => s.sub)).toEqual(['build']);
    expect(keyCoverage('harmony', 1, [...conn, pass('k-first-10', 1, C), pass('k-first-10', 1, G), pass('k-first-10', 1, F)]).ok).toBe(true);
    const g = keyGatedReady({ course: 'keys', area: 'harmony', ready: core(2), hw: 1, readyAt: () => T0, passes: [pass('cadences-1', 2, C)] });
    expect(g.ready.rank).toBe(1);
  });
  it('courses without key sets pass straight through', () => {
    expect(COURSE_IDS.filter(hasKeySets)).toEqual(['keys']);
    const r = core(3);
    expect(keyGatedReady({ course: 'guitar', area: 'harmony', ready: r, hw: null, readyAt: () => T0, passes: [] }).ready).toBe(r);
  });
  it('end to end through the one area row (progressView): C + G is not ready, C + G + F is', () => {
    const stub = (ps: AxisPass[]) => ({ passes: (_c: string, area: string) => (area === 'harmony' ? ps : []), rankHW: () => null, shownHW: () => null, barHW: () => null, placedTier: () => null, courseHW: () => null }) as never;
    // owner 2026-12-20 (area level = the minimum of its required sub-areas): the area waits for its required sub-areas to hold
    // Level 0 themselves — Connect alone since 2026-12-23 (Building starts at Level 1); the fixture gives it its Level 0 steps and one
    // at tier 1, in C and G only, so the key gate is the only thing still open
    const two: AxisPass[] = [['cadences-1', 0], ['cadences-11', 0], ['k-vl-1', 1]].flatMap(([id, tier]) => [pass(id as string, tier as number, C), pass(id as string, tier as number, G)]);
    const row = (ps: AxisPass[]) => courseAreas('keys', { items: {}, axis: stub(ps), now: T0 + 10 * DAY, track: 'classical' }).find((a) => a.area === 'harmony')!;
    expect(row(two).level).toBeNull();
    expect(row(two).bar?.missing).toEqual(['key']);
    expect(row([...two, pass('cadences-1', 0, F)]).level).toBe(0);
  });
});

describe('§4.3 round keys: from the covered set, stalest first, spread over the unchanged item count', () => {
  const learner = (passes: PassLike[]): KeyLearner => ({ passes, now: T0 + 30 * DAY });
  it('2 keys from a set of 3, the stalest covered ones; an uncovered key is never drawn', () => {
    const l = learner([pass('cadences-1', 0, G, T0 + 5 * DAY), pass('cadences-1', 0, C, T0), pass('cadences-1', 0, F, T0 + 2 * DAY)]);
    expect(roundKeys('connect', 0, l).map(keyLabel)).toEqual(['C', 'F']);
    const two = learner([pass('cadences-1', 0, G, T0 + 5 * DAY), pass('cadences-1', 0, F, T0 + 2 * DAY)]);
    expect(roundKeys('connect', 0, two).map(keyLabel)).toEqual(['F', 'G']);
  });
  it('3 keys from a larger set; the weighted draw stays inside the covered set', () => {
    const req = requiredKeys('scales', 4);
    expect(req.length).toBeGreaterThan(3);
    const ps = req.slice(0, 6).map((k, i) => pass(k.minor ? 'scales-5' : 'scales-19', 4, k.pc, T0 + i * DAY));
    const covered = new Set(ps.map((p) => p.key));
    const l = learner(ps);
    expect(roundKeys('scales', 4, l)).toHaveLength(3);
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 20; i++) for (const k of roundKeys('scales', 4, l, rand)) expect(covered.has(k.pc)).toBe(true);
  });
  it('keys spread over the items; the round filter keeps a key-based take inside the set', () => {
    expect(spreadKeys(3, ['C', 'F'])).toEqual(['C', 'F', 'C']);
    expect(spreadKeys(2, [])).toEqual([null, null]);
    expect(roundKeyOk('cadences-1', 0, G)).toBe(true);
    expect(roundKeyOk('cadences-1', 0, D)).toBe(false);
    expect(roundKeyOk('control-3', 0, D)).toBe(true); // key-free sub-area
  });
});

describe('§4.4 key state and §4.5–§4.6 lines', () => {
  it('the five states', () => {
    const l: KeyLearner = {
      passes: [pass('cadences-1', 0, C), pass('cadences-1', 0, G), pass('cadences-1', 0, D)],
      evidence: [{ exerciseId: 'cadences-1', tier: 0, key: G, passAts: [T0], cold: [{ at: T0 + 3 * DAY, clean: false }] }],
      now: T0 + 4 * DAY,
    };
    expect(keyState('connect', maj(C), l, 0)).toBe('req-passed');
    expect(keyState('connect', maj(G), l, 0)).toBe('req-fading');
    expect(keyState('connect', maj(F), l, 0)).toBe('req-not-yet');
    expect(keyState('connect', maj(D), l, 0)).toBe('opt-passed');
    expect(keyState('connect', maj(E), l, 0)).toBe('opt-not-yet');
    expect(keyGrid('connect', l, 0)).toHaveLength(24);
  });
  it('a key passed long ago with a due review fades (sessions counted, not days)', () => {
    const l: KeyLearner = { passes: [pass('cadences-1', 0, C)], evidence: [{ exerciseId: 'cadences-1', tier: 0, key: C, passAts: [T0], cold: [] }], now: T0 + 200 * DAY };
    expect(keyState('connect', maj(C), l, 0)).toBe('req-fading');
  });
  it("what's left names the missing and fading keys per sub-area", () => {
    const build = [C, G, F].map((k) => pass('k-sharm-7', 0, k));
    const l: KeyLearner = { passes: [...build, pass('cadences-1', 0, C), pass('cadences-1', 0, G)], evidence: [{ exerciseId: 'cadences-1', tier: 0, key: G, passAts: [T0], cold: [{ at: T0 + DAY, clean: false }] }], now: T0 + 2 * DAY };
    const left = keysLeft('harmony', 0, l);
    expect(left.subs).toEqual([{ sub: 'connect', left: [maj(F)], fading: [maj(G)] }]);
    expect([left.left, left.fading]).toEqual([1, 1]);
  });
  it('"already done for Level N+1" counts only passes of level-(N+1) items', () => {
    const done = alreadyDoneNext('harmony', 0, [pass('k-first-10', 1, G), pass('k-sharm-7', 0, F), pass('cadences-1', 0, C)]);
    expect(done).toEqual([{ sub: 'build', keys: [{ key: maj(G), extra: true }] }]); // (extra: Building asks no key at Level 0 since 2026-12-23)
    expect(alreadyDoneNext('harmony', 0, [pass('k-sharm-7', 0, F), pass('cadences-1', 0, C)])).toEqual([]);
  });
});

describe('owner 2026-12-12: what is left for the next level, named exactly, with the drill to open', () => {
  it('a learner ready in scales but missing arpeggios in 2 keys gets exactly that gap, with a link target', () => {
    const l: KeyLearner = { passes: KEY_GAP_PASSES, now: T0 + 30 * DAY };
    const left = keysLeft('technique', 4, l);
    expect(left.subs).toEqual([{ sub: 'arpeggios', left: [maj(G), maj(D)], fading: [] }]);
    const gaps = keyGaps([{ area: 'technique', keys: { left } }]);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ area: 'technique', sub: 'arpeggios', level: 4, keys: [maj(G), maj(D)], minor: false });
    const t = gaps[0].target!;
    expect(t).toMatchObject({ key: G, minor: false });
    expect(STEP_SUB[t.levelId]).toBe('arpeggios');
    expect(gapsText(gaps, 'en')).toBe('Level 4: Arpeggios in G and D');
    expect(gapsText(gaps, 'he')).toBe('רמה 4: Arpeggios ב־G וב־D');
  });
  it('through the one area row: Technique stays at Level 3 and its row carries the gap', () => {
    const stub = { passes: (_c: string, area: string) => (area === 'technique' ? KEY_GAP_PASSES : []), rankHW: (_c: string, a: string) => (a === 'technique' ? KEY_GAP_HW : null), shownHW: () => null, barHW: () => null, placedTier: () => null, courseHW: () => null } as never;
    const rows = courseAreas('keys', { items: {}, axis: stub, now: T0 + 30 * DAY });
    const tech = rows.find((a) => a.area === 'technique')!;
    expect(tech.level).toBe(3);
    // D1: an area that shares these records (Melodic, Level 0) now names its never-played sub-area too; Technique's gap stays
    expect(keyGaps(rows).filter((g) => g.area === 'technique').map((g) => [g.sub, g.level, g.keys.map(keyLabel).join(' ')])).toEqual([['arpeggios', 4, 'G D']]);
    expect(keyGaps(rows).map((g) => g.sub)).toEqual(['arpeggios', 'melodic']);
  });
  it('closest gap first, at most 3 shown, then "+n more"', () => {
    const left = (sub: PianoSubId, keys: KeyRef[]) => ({ area: 'x', keys: { left: { level: 5, subs: [{ sub, left: keys, fading: [] }], left: keys.length, fading: 0 } } });
    const gaps = keyGaps([left('scales', [maj(C), maj(G), maj(F)]), left('lines', [maj(F)]), left('build', [maj(D), maj(A)]), left('comping', [maj(E), maj(A)])]);
    expect(gaps.map((g) => g.sub)).toEqual(['lines', 'build', 'comping', 'scales']);
    expect(gapsText(gaps, 'en')).toMatch(/ · \+1 more$/);
  });
});
