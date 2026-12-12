// The piano canon, wave 4 (harmony in the key; owner decisions 2026-12-07, memory canon-piano-decisions and
// voice-leading-default; .claude/docs-src/pedagogy/canon-waves-3-4-sources.md §4): V7–x, ii–V–x, the tritone ii–V and the
// backdoor to EVERY diatonic degree on the major rows, and to i on the minor rows (the minor tritone ii–V included);
// the ii a m7♭5 into a minor target and a m7 into a major one; the dominant's default tensions; shells, rootless A / B
// and the two-hand A / B through voiceAll, all 12 keys, a perfect take clean; the wiring (rows, tiers, edges).

import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { CHART_SETS, WAVE4_DEGREES, WAVE4_KINDS, chartDrillData, parseChartKind } from '../src/engine/drills/chartDrills';
import { parseChart } from '../src/engine/charts';
import { openKeyRungs, keyLadderPicks, rungIdOf } from '../src/engine/drills/keyIndex';
import { topRungs, openUntil } from '../src/engine/drills/topLadder';
import { edgesInto } from '../src/engine/offer/graph';
import { contentTier } from '../src/engine/contentTier';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { expectGateFloor } from './helpers/subGateFloor';

const fams = families('piano');
const cl = fams.find((f) => f.id === 'k-cadlib')!;
const lvl = (id: string) => cl.levels.find((l) => l.id === id)!;
type Row = 'major' | 'minor';
const mod = (n: number) => ((n % 12) + 12) % 12;
const NEW = Array.from({ length: 12 }, (_, i) => `k-cadlib-${30 + i}`);
const TIER: Record<number, number> = { 30: 5, 31: 5, 33: 5, 34: 6, 36: 6, 37: 6, 39: 6, 40: 6, 32: 7, 35: 7, 38: 7, 41: 7 };
const tierOf = (id: string) => TIER[+id.split('-')[2]];
const VOICING = ['shell', 'rootless', 'two-hand'];
const at = (root: number, g: Row, t: number, rid: string) => openKeyRungs(fams, root, g, t).built.filter((b) => rungIdOf(b.rung) === rid);
const kindOf = (s: unknown) => (s as { kind: string }).kind;
const isMinorSpec = (s: unknown) => !!(s as { minor?: boolean }).minor;
/** The chords of a set: the approach chords (bar 2) and the target (bar 3). */
const approach = (set: string) => {
  const c = parseChart(CHART_SETS[set].text).chords;
  return { appr: c.filter((x) => x.bar === 1), target: c.find((x) => x.bar === 2)! };
};
const isDom = (iv: number[]) => iv.includes(4) && iv.includes(10);
function perfectTake(d: Drill, bpm = d.startBpm): PlayedNote[] {
  return d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat + n.dur, bpm) - 20, vel: n.accent ? 100 : 70 }));
}

describe('the sets: every approach to every degree, and to i in minor', () => {
  it('4 kinds × 6 degrees on the major rows, 4 minor sets (to i), each I | approach | target | I', () => {
    for (const w of WAVE4_KINDS) {
      for (const d of WAVE4_DEGREES) expect(CHART_SETS[`w4-${w}-${d}`], `${w} ${d}`).toBeTruthy();
      expect(CHART_SETS[`w4m-${w}-i`]?.home?.minor, w).toBe(true);
    }
    expect(CHART_SETS['w4-iiv-iii'].text).toBe('Cmaj7 | F#m7b5 B7b9b13 | Em7 | Cmaj7');
    expect(CHART_SETS['w4m-tt-i'].text).toBe('Cm6 | Abm7b5 Db7#11 | Cm6 | Cm6');
  });
  it('each approach resolves to its target: V a 5th above, ♭II7 a half step above, ♭VII7 a whole step below', () => {
    const NAT = [0, 2, 4, 5, 7, 9];
    WAVE4_DEGREES.forEach((d, i) => {
      for (const w of WAVE4_KINDS) {
        const { appr, target } = approach(`w4-${w}-${d}`);
        expect(target.root, `${w} ${d}`).toBe(NAT[i]);
        const dom = appr[appr.length - 1];
        expect(mod(dom.root - target.root), `${w} ${d}`).toBe({ v: 7, iiv: 7, tt: 1, bd: 10 }[w]);
        if (w !== 'v') expect(mod(appr[0].root - dom.root), `${w} ${d} ii`).toBe(7);
      }
    });
  });
  it('the ii quality: a m7♭5 into a minor target, a m7 into a major one (ii–V and tritone ii–V)', () => {
    for (const set of [...WAVE4_DEGREES.flatMap((d) => [`w4-iiv-${d}`, `w4-tt-${d}`]), 'w4m-iiv-i', 'w4m-tt-i']) {
      const { appr, target } = approach(set);
      expect(appr[0].iv.includes(6), set).toBe(target.iv.includes(3));
      expect(appr[0].iv.includes(3) && appr[0].iv.includes(10), set).toBe(true);
    }
  });
  it('the minor tritone ii–V: ♭viø7–♭II7♯11 → i (A♭m7♭5 D♭7♯11 Cm6), on the minor rows only', () => {
    const { appr, target } = approach('w4m-tt-i');
    expect(appr.map((c) => c.root)).toEqual([8, 1]);
    expect(appr[0].iv).toEqual([0, 3, 6, 10]);
    expect(appr[1].iv).toEqual(expect.arrayContaining([0, 4, 10, 18]));
    expect(target.iv.includes(3)).toBe(true);
    for (const n of [36, 37, 38]) {
      expect(lvl(`k-cadlib-${n}`).specs.filter(isMinorSpec).map((s) => parseChartKind(kindOf(s))!.ref)).toEqual(['set:w4m-tt-i']);
      expect(at(0, 'minor', TIER[n], `k-cadlib-${n}`)[0].lvl.specs.map((s) => parseChartKind(kindOf(s))!.ref)).toEqual(['set:w4m-tt-i']);
    }
  });
  it('the dominant tensions (owner 2026-12-08): into a minor target ♭9 ♭13, into a major one 9 13; ♭II7 ♯11; the backdoor into a major target 9 ♯11 13; never a natural 11', () => {
    const want: Record<string, number[]> = { I: [14, 21], ii: [13, 20], iii: [13, 20], IV: [14, 21], V: [14, 21], vi: [13, 20] };
    for (const d of WAVE4_DEGREES) {
      for (const w of ['v', 'iiv']) {
        const iv = approach(`w4-${w}-${d}`).appr.at(-1)!.iv;
        for (const x of want[d]) expect(iv, `${w} ${d}`).toContain(x);
      }
      expect(approach(`w4-tt-${d}`).appr.at(-1)!.iv, d).toContain(18);
    }
    for (const s of ['w4m-v-i', 'w4m-iiv-i']) for (const x of [13, 20]) expect(approach(s).appr.at(-1)!.iv, s).toContain(x);
    expect(approach('w4m-tt-i').appr.at(-1)!.iv).toContain(18);
    // the backdoor ♭VII7: the Lydian dominant into a major target (I, IV, V), plain into a minor one (not verified)
    for (const d of WAVE4_DEGREES) {
      const iv = approach(`w4-bd-${d}`).appr.at(-1)!.iv;
      const major = ['I', 'IV', 'V'].includes(d);
      for (const x of [14, 18, 21]) expect(iv.includes(x), `bd ${d} ${x}`).toBe(major);
    }
    // the minor rows' secondary dominants: V7/iv ♭9 ♭13; V7/III, V7/VI 9 13
    for (const x of [13, 20]) expect(approach('w4m-v-iv').appr.at(-1)!.iv).toContain(x);
    for (const s of ['w4m-v-III', 'w4m-v-VI']) for (const x of [14, 21]) expect(approach(s).appr.at(-1)!.iv, s).toContain(x);
    for (const set of Object.keys(CHART_SETS).filter((s) => /^w4m?-/.test(s)))
      for (const c of parseChart(CHART_SETS[set].text).chords) if (isDom(c.iv)) expect(c.iv.includes(17) || c.iv.includes(5), `${set} natural 11`).toBe(false);
  });
});

describe('the levels: k-cadlib-30 … 41', () => {
  it('ids continue the numbering; the old levels keep their ids', () => {
    expect(cl.levels.slice(0, 41).map((l) => l.id)).toEqual(Array.from({ length: 41 }, (_, i) => `k-cadlib-${i + 1}`));
  });
  it('kind × voicing: 6 major specs (one per degree) + 1 minor (to i), the voicing of the level', () => {
    WAVE4_KINDS.forEach((w, wi) =>
      VOICING.forEach((v, vi) => {
        const L = lvl(`k-cadlib-${30 + wi * 3 + vi}`);
        const ks = L.specs.map((s) => parseChartKind(kindOf(s))!);
        expect(ks.map((k) => k.ref)).toEqual([...WAVE4_DEGREES.map((d) => `set:w4-${w}-${d}`), `set:w4m-${w}-i`, ...(w === 'v' ? ['iv', 'III', 'VI'].map((d) => `set:w4m-v-${d}`) : [])]);
        expect([...new Set(ks.map((k) => k.voicing))]).toEqual([v]);
        expect(L.specs.filter(isMinorSpec).length).toBe(w === 'v' ? 4 : 1);
      }),
    );
  });
  it('the voicings keep the colour: every rootless / two-hand dominant sounds its 3rd, 7th and tensions (C, all degrees)', () => {
    for (const n of [31, 32, 34, 35]) {
      for (const sp of lvl(`k-cadlib-${n}`).specs) {
        const kind = kindOf(sp);
        const ref = parseChartKind(kind)!.ref.replace('set:', '');
        const data = chartDrillData(kind, 0)!;
        const dom = approach(ref).appr.at(-1)!;
        const beat = dom.bar * 4 + dom.at;
        const pcs = new Set(data.evs.filter((e) => e.beat >= beat && e.beat < beat + dom.beats).flatMap((e) => e.notes.map((x) => mod(x.pitch))));
        for (const c of dom.iv.filter((x) => x > 11)) expect(pcs.has(mod(dom.root + c)), `${n} ${ref} tension ${c}`).toBe(true);
        expect(pcs.has(mod(dom.root + 4)) && pcs.has(mod(dom.root + 10)), `${n} ${ref} 3 & 7`).toBe(true);
      }
    }
  });
  it('every item in all 12 keys: builds, in range, a perfect take is clean', () => {
    for (const id of NEW)
      for (const sp of lvl(id).specs)
        for (let k = 0; k < 12; k++) {
          const d = generate({ ...sp, key: k } as DrillSpec);
          expect(d.notes.length, `${id} ${k}`).toBeGreaterThan(8);
          for (const n of d.notes) expect(n.pitch >= 28 && n.pitch <= 88, `${id} ${k} ${n.pitch}`).toBe(true);
          const m = analyzeTake(d, d.startBpm, perfectTake(d));
          expect(m.verdict, `${id} ${kindOf(sp)} key ${k}: ${m.why.en}`).toBe('clean');
        }
  });
});

describe('the wiring: rows, tiers, edges', () => {
  it('each level at its home tier on both rows (absent below, open for good); each row keeps its own form, 12 keys', () => {
    for (const id of NEW) {
      const min = tierOf(id);
      for (const g of ['major', 'minor'] as Row[]) {
        // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): present from the sub-area gate's reach (home − 1, the stretch), absent below
        expectGateFloor(at, g, min, id);
        expect(at(0, g, 8, id).length, `${id} ${g} T8`).toBe(1);
        for (let root = 0; root < 12; root++) expect(at(root, g, min, id)[0].lvl.specs.every((s) => isMinorSpec(s) === (g === 'minor')), `${id} ${g} ${root}`).toBe(true);
      }
      expect(contentTier(id), id).toBe(min);
    }
  });
  it('the edges: the ii–V–I in the same voicing → V7 to every degree → its ii–V → the tritone ii–V and the backdoor', () => {
    const src = (id: string, g: Row) => edgesInto(`tech:${id}`, { group: g }).filter((e) => e.source === 'canon').map((e) => e.from.map((f) => `${f.node.replace('tech:', '')}~${f.pick}`).join(' | '));
    [1, 6, 20].forEach((s, i) => {
      expect(src(`k-cadlib-${30 + i}`, 'major')).toEqual([`k-cadlib-${s}~cad:ii-v-i~`]);
      expect(src(`k-cadlib-${30 + i}`, 'minor')).toEqual([`k-cadlib-${s}~cad:m-ii-v-i~`]);
      expect(src(`k-cadlib-${33 + i}`, 'major')).toEqual([`k-cadlib-${30 + i}~set:w4-v-`]);
      expect(src(`k-cadlib-${33 + i}`, 'minor')).toEqual([`k-cadlib-${30 + i}~set:w4m-v-`]);
      for (const n of [36 + i, 39 + i]) {
        expect(src(`k-cadlib-${n}`, 'major')).toEqual([`k-cadlib-${33 + i}~set:w4-iiv-`]);
        expect(src(`k-cadlib-${n}`, 'minor')).toEqual([`k-cadlib-${33 + i}~set:w4m-iiv-`]);
      }
    });
  });
  it('every edge has a source open on the target’s row at every tier the target is open', () => {
    const rungs = topRungs('piano');
    for (const id of NEW)
      for (const g of ['major', 'minor'] as Row[])
        for (const e of edgesInto(`tech:${id}`, { group: g }).filter((x) => x.source === 'canon'))
          for (let t = tierOf(id); t <= 8; t++) {
            const ok = e.from.some((f) => rungs.some((r) => r.id === f.node.replace('tech:', '') && r.min <= t && (openUntil(r) ?? 99) >= t && (r.rows === 'b' || r.rows === (g === 'major' ? 'M' : 'm'))));
            expect(ok, `${id} ${g} T${t}`).toBe(true);
          }
  });
  it('a new learner is offered none of the wave-4 levels; the session still builds', () => {
    for (const g of ['major', 'minor'] as Row[]) {
      const p = keyLadderPicks(fams, 0, g, 8, {}, { now: '2026-12-07T10:00:00Z' })!;
      const ids = p.all.map((x) => rungIdOf(x.rung));
      for (const id of NEW) expect(ids, `${g} ${id}`).not.toContain(id);
      expect(p.chosenR.length).toBeGreaterThan(3);
    }
  });
});
