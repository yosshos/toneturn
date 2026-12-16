// SPEC-REHARM v2 §13.1 item 2: the Reharm sub-area (D1, Q1), the 17-step move (D3, §2), and the one gate without the
// "takes part" exemption (G-R14) plus the mic-only measurable predicate (G-R19).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { STEP_SUB, SUB_AREA, SUB_AREAS, gatingSubs, type PianoSubId } from '../src/engine/subAreas';
import { keyTableOf } from '../src/engine/practice/keySets';
import { contentAt, keyCoverage, keySubsOf, requiredKeys, subMeasurable, type PassLike } from '../src/engine/practice/keyState';
import { KNOWN_EMPTY } from '../src/engine/subAreaLevels';
import { RBR_RULES } from '../src/engine/reharm';
import { contentTier } from '../src/engine/contentTier';
import { isKeyBasedSub } from '../src/engine/practice/subGate';

const MOVED = [
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `k-ctone-${n}`),
  ...[4, 16, 18, 23, 24].map((n) => `k-reharm-${n}`),
  ...[7, 8, 9, 10].map((n) => `k-tune-${n}`),
  'k-theory-5',
];
const KEPT: Record<string, PianoSubId> = {
  'k-reharm-1': 'build', 'k-reharm-3': 'build', 'k-reharm-8': 'build', 'k-reharm-10': 'build', 'k-reharm-22': 'build',
  'k-reharm-2': 'connect', 'k-reharm-6': 'connect', 'k-reharm-9': 'connect', 'k-reharm-11': 'connect', 'k-reharm-12': 'connect',
  'k-reharm-13': 'connect', 'k-reharm-14': 'connect', 'k-reharm-15': 'connect', 'k-reharm-17': 'connect', 'k-reharm-19': 'connect',
  'k-reharm-20': 'connect', 'k-reharm-5': 'comping', 'k-reharm-21': 'comping', 'k-reharm-7': 'comping', /* SPEC-SOLO-PIANO 1.3 row 2: walking bass + RH voicings, no melody */ 'k-vl-8': 'connect',
  'k-tune-6': 'lhharmony', // SOLO v0.6 §10.3: block chords in the LH under the melody
};

describe('the Reharm sub-area (SPEC-REHARM v2 §3.1)', () => {
  it('Solo piano (SOLO v0.6, moved from Harmony), first 1, key-based, never fresh; key table H', () => {
    const s = SUB_AREA.reharm;
    expect(s.area).toBe('solo'); // SOLO v0.6 §10.1: moved whole to Solo piano, id kept
    expect(s.first).toBe(1);
    expect(s.keyKind).toBe('key');
    expect(s.fresh).toBeFalsy();
    expect(keyTableOf('reharm')).toBe('H');
    expect(SUB_AREAS.findIndex((x) => x.id === 'reharm')).toBe(SUB_AREAS.findIndex((x) => x.id === 'lhharmony') + 1);
  });
  it('gates from L1, not at L0 (Q1); V (SPEC-TRACKS v0.3 §2): in both tracks, each with its own items', () => {
    for (const t of ['jazz', 'classical'] as const) {
      expect(gatingSubs(0, t)).not.toContain('reharm');
      for (let L = 1; L <= 8; L++) expect(gatingSubs(L, t), `L${L} ${t}`).toContain('reharm');
    }
  });
  it('every level L1–L8 has content and required keys; KNOWN_EMPTY holds no reharm cell', () => {
    for (let L = 1; L <= 8; L++) {
      expect(contentAt('reharm', L).length, `reharm@${L}`).toBeGreaterThan(0);
      expect(requiredKeys('reharm', L).length, `reharm@${L} keys`).toBeGreaterThan(0);
    }
    expect(Object.keys(KNOWN_EMPTY).filter((k) => k.startsWith('reharm@'))).toEqual([]);
  });
  it('never holds a key round open (roundFree), still gates', () => {
    expect(isKeyBasedSub('reharm')).toBe(false);
    expect(isKeyBasedSub('connect')).toBe(true);
    expect(keySubsOf('solo', 4)).toContain('reharm');
    expect(keySubsOf('harmony', 4)).not.toContain('reharm');
  });
});

describe('the move (D3, §2): 17 steps, ids unchanged', () => {
  it('the 17 moved steps map to reharm', () => {
    expect(MOVED).toHaveLength(17);
    for (const id of MOVED) expect(STEP_SUB[id], id).toBe('reharm');
  });
  it('every kept step stays where it was', () => {
    for (const [id, sub] of Object.entries(KEPT)) expect(STEP_SUB[id], id).toBe(sub);
  });
  it('the rule steps k-rbr-1…42 are Reharm, at their rule level; the chorale (G-R8) is not served yet', () => {
    const served = RBR_RULES.filter((r) => !r.waits);
    for (const r of served) {
      expect(STEP_SUB[`k-rbr-${r.step}`], r.id).toBe('reharm');
      expect(contentTier(`k-rbr-${r.step}`), r.id).toBe(r.level); // 9 = beyond Level 8 (Q4): never required
    }
    for (const r of RBR_RULES.filter((x) => x.waits)) expect(STEP_SUB[`k-rbr-${r.step}`], r.id).toBeUndefined();
    expect(Object.entries(STEP_SUB).filter(([, s]) => s === 'reharm')).toHaveLength(17 + served.length);
  });
});

// one record per required key of the sub-area at L, on a step of that level that offers it
function cover(sub: PianoSubId, L: number): PassLike[] {
  return requiredKeys(sub, L).map((k, i) => {
    const offers = contentAt(sub, L).filter((x) => x.forms.includes(k.minor ? 'minor' : 'major') && x.keys.includes(k.pc));
    const s = offers.find((x) => x.forms.length === 1) ?? offers[0];
    return { exerciseId: s.ex ?? s.id, tier: L, key: k.pc, at: Date.UTC(2026, 11, 1) + i * 3600_000 };
  });
}

describe('D1: the one gate needs every gating sub-area with content at L (G-R14), mic-only aside (G-R19)', () => {
  it('Solo piano (SOLO v0.6): Bass and LH harmony covered, Harmonize never played → not ready, Harmonize named', () => {
    const L = 4;
    const others = keySubsOf('solo', L).filter((s) => s !== 'reharm' && requiredKeys(s, L).length);
    const passes = others.flatMap((s) => cover(s, L));
    const c = keyCoverage('solo', L, passes);
    expect(c.ok).toBe(false);
    expect(c.subs.find((s) => s.sub === 'reharm')!.passed).toEqual([]);
    expect(c.subs.filter((s) => s.missing.length).map((s) => s.sub)).toEqual(['reharm']);
    // with Harmonize covered too: ready
    expect(keyCoverage('solo', L, [...passes, ...cover('reharm', L)]).ok).toBe(true);
  });
  it('every area, Technique included (owner 2026-12-15): a gating sub-area with no pass blocks', () => {
    const L = 3;
    const areas = [...new Set(SUB_AREAS.map((s) => s.area))].filter((a) => a !== 'harmony');
    const area = areas.find((a) => keySubsOf(a, L).filter((s) => requiredKeys(s, L).length).length > 1)!;
    expect(area).toBeTruthy();
    const subs = keySubsOf(area, L).filter((s) => requiredKeys(s, L).length);
    const [skip, ...rest] = subs;
    const c = keyCoverage(area, L, rest.flatMap((s) => cover(s, L)));
    expect(c.ok, area).toBe(false);
    expect(c.subs.find((s) => s.sub === skip)!.missing.length).toBe(requiredKeys(skip, L).length);
    // Technique too: a sub-area never played blocks its level, like every other area's
    const t = keySubsOf('technique', L).filter((s) => requiredKeys(s, L).length);
    expect(t.length).toBeGreaterThan(1);
    expect(keyCoverage('technique', L, t.slice(1).flatMap((s) => cover(s, L))).ok).toBe(false);
    expect(keyCoverage('technique', L, t.flatMap((s) => cover(s, L))).ok).toBe(true);
  });
  it('mic-only: Reharm is not required (not measured)', () => {
    const L = 4;
    expect(subMeasurable('reharm', true)).toBe(false);
    expect(subMeasurable('reharm', false)).toBe(true);
    expect(subMeasurable('connect', true)).toBe(true);
    const passes = keySubsOf('harmony', L).filter((s) => s !== 'reharm').flatMap((s) => cover(s, L));
    const c = keyCoverage('harmony', L, passes, undefined, { micOnly: true });
    expect(c.ok).toBe(true);
    expect(c.subs.map((s) => s.sub)).not.toContain('reharm');
  });
});
