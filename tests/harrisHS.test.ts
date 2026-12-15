// SPEC-SCALE-SWITCHING §2.1, §6.5, §6.6, §9 (P4): the Harris rungs HS1–HS3 at T8.
// - h16 with bars per chord (op 2, 4, 5: 2 bars; op 3: 1 bar), the option clamp lifted; HS1 = the 12 dominants round
//   the cycle, HS2 = the family of dominants a minor 3rd apart, descending (op 4) first.
// - h24-m6chain op 0–5: every note in its chord's minor 6th-dim scale (the approach 8th included), chord tones on the
//   beats, the span ending exactly as §2.1 (v6.1 M3) writes it (a reference implementation below), range 55–86, D♭°
//   the only passing diminished in op 0–3, the resolution as the option says, m6 roots by MINOR_NAMES, every written
//   note with at most one accidental (G♯m6's 7th written G), no key signature.
// - tonality classes, comfort keys, levels, prerequisites, topLadder T8 rows, ladderAreas, the LINES rows.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { CYCLE12, generate, H16_BARS, H16_ROOTS, H24_ROOTS, HS_RANGE, itemIdOf, keyName } from '../src/engine/drills/generate';
import { classifyOption, TONALITY_DECIDED } from '../src/engine/drills/tonality';
import { comfortKey, comfortOfId } from '../src/engine/drills/stages';
import { topRungs } from '../src/engine/drills/topLadder';
import { areaOf } from '../src/engine/drills/ladderAreas';
import { hsPrereqMet, hsPrereqOf } from '../src/engine/drills/keyIndex';
import { strandsFor } from '../src/engine/drills/levelTest';
import { parseName } from '../src/engine/drills/switchLines';
import type { Drill, DrillSpec, ItemState } from '../src/engine/drills/types';

const mod = (x: number) => ((x % 12) + 12) % 12;
const pcs = (iv: number[], r: number) => iv.map((x) => mod(x + r));
const M6 = [0, 3, 7, 9];
const SC = [0, 2, 3, 5, 7, 8, 9, 11];
const h16 = (option: number, key = 0): DrillSpec => ({ family: 'harris', kind: 'h16-chains', option, swing: true, hands: 'R', key });
const h24 = (option: number, key = 0): DrillSpec => ({ family: 'harris', kind: 'h24-m6chain', option, swing: true, hands: 'R', key });
const KEYS = Array.from({ length: 12 }, (_, k) => k);
const OPS24 = [0, 1, 2, 3, 4, 5];
const bars24 = (o: number) => (o === 5 ? 1 : 2);
const toMinor = (o: number) => o === 1 || o === 3;
const level = (id: string) => {
  for (const f of families('piano')) for (const l of f.levels) if (l.id === id) return l;
  throw new Error(id);
};

/** The §2.1 span ending as written (v6.1 M3), independent of the generator: the expected pitches of an h24 option. */
function reference(o: number, key: number): number[] {
  const [LO, HI] = [55, 86];
  const roots = H24_ROOTS[o].map((d) => mod(key + d));
  const fin = pcs(toMinor(o) ? M6 : [0, 4, 7, 9], key);
  const n = 8 * bars24(o);
  const out: number[] = [];
  let p = LO;
  while (mod(p) !== roots[0]) p++;
  let d = 1;
  roots.forEach((r, i) => {
    const sc = pcs(SC, r);
    const Y = i + 1 < roots.length ? pcs(M6, roots[i + 1]) : fin;
    const line = [p];
    for (let m = 1; m < n - 1; m++) {
      const x = line[m - 1];
      let y = x;
      do y += d;
      while (!sc.includes(mod(y)));
      if (y < LO || y > HI) {
        d = -d;
        y = x;
        do y += d;
        while (!sc.includes(mod(y)));
      }
      line.push(y);
    }
    const q = line[n - 2];
    const cands = (dir: number) => {
      const c: { t: number; a: number; k: number }[] = [];
      for (let k = 1; k <= 6; k++) {
        const t = q + dir * k;
        if (t < LO || t > HI || !Y.includes(mod(t))) continue;
        for (const a of [t - 1, t + 1]) if (a >= LO && a <= HI && a !== q && Math.sign(a - q) === dir && sc.includes(mod(a))) c.push({ t, a, k });
      }
      // nearest q; a tie: the smaller k, then a = t − 1 (the order pushed)
      return c.sort((u, v) => Math.abs(u.a - q) - Math.abs(v.a - q) || u.k - v.k || u.a - u.t - (v.a - v.t))[0];
    };
    const c = cands(d) ?? cands(-d);
    if (!c) throw new Error('no approach');
    out.push(...line, c.a);
    p = c.t;
    d = Math.sign(c.t - c.a);
  });
  out.push(p);
  return out;
}

/** The chord index of a note at `beat` (the last note: the resolution, index = chords.length). */
const chordAt = (o: number, beat: number) => Math.floor(beat / (4 * bars24(o)) + 1e-9);

describe('HS1 / HS2: h16 with bars per chord, the option clamp lifted', () => {
  it('the roots, bars per chord and lengths of options 0–5', () => {
    expect(H16_ROOTS.length).toBe(6);
    expect(H16_BARS).toEqual([1, 1, 2, 1, 2, 2]);
    expect(H16_ROOTS[2]).toEqual(CYCLE12);
    expect(H16_ROOTS[3]).toEqual(CYCLE12);
    for (let o = 0; o < 6; o++) expect(generate(h16(o)).beats).toBe(H16_ROOTS[o].length * H16_BARS[o] * 4 + 2);
    expect(generate(h16(2)).title.en).toContain('C7 F7 B♭7 E♭7 A♭7 D♭7 G♭7 B7 E7 A7 D7 G7 → C6');
    expect(generate(h16(2)).title.en).toContain('2 bars each');
    expect(generate(h16(3)).title.en).not.toContain('2 bars');
    expect(generate(h16(4)).title.en).toContain('the family of dominants into each other, descending, 2 bars each: E7 D♭7 B♭7 G7 → C6');
    expect(generate(h16(5)).title.en).toContain('ascending, 2 bars each: G7 B♭7 D♭7 E7 → C6');
    // the old options are unchanged in length and title
    expect(generate(h16(0)).title.en).toContain('E7 E♭7 D7 D♭7 → C6');
    expect(generate(h16(1)).title.en).toContain('E7 A7 D7 G7 → C6');
  });

  it('chord tones on the beats of every bar (each bar on its own chord), the last note on I6, in all 12 keys', () => {
    for (let o = 0; o < 6; o++)
      for (const key of KEYS) {
        const d = generate(h16(o, key));
        const roots = H16_ROOTS[o].map((x) => mod(key + x));
        const bars = H16_BARS[o];
        for (const n of d.notes) {
          if (Math.abs(n.beat - Math.round(n.beat)) > 1e-9) continue;
          const i = Math.floor(n.beat / (4 * bars));
          const ct = i < roots.length ? pcs([0, 4, 7, 10], roots[i]) : pcs([0, 4, 7, 9], key);
          expect(ct, `op ${o} key ${key} beat ${n.beat}`).toContain(mod(n.pitch));
        }
        // the family never moves inside one bar: a chord change only on a bar line, 2 bars for HS2
        expect(d.notes.length).toBe(roots.length * bars * 8 + 1);
      }
  });

  it('items are distinct per option; HS2 never shares harris-16 comfort keys', () => {
    const ids = new Set([0, 1, 2, 3, 4, 5].map((o) => itemIdOf(h16(o))));
    expect(ids.size).toBe(6);
    const cks = new Set([0, 1, 2, 3, 4, 5].map((o) => comfortKey(generate(h16(o)))));
    expect(cks.size).toBe(6);
    expect(comfortKey(generate({ ...h16(0), option: undefined }))).toBe('harris:h16-chains:R:op0');
  });
});

describe('HS3 and the HS1 twin: h24-m6chain', () => {
  it('the chains: m6 roots by MINOR_NAMES (G♯m6 in C), the resolution by option, the twin round the cycle', () => {
    const tt = (o: number) => generate(h24(o)).title.en;
    expect(tt(0)).toContain('descending, 2 bars each: Bm6 G♯m6 Fm6 Dm6 → C6');
    expect(tt(1)).toContain('Bm6 G♯m6 Fm6 Dm6 → Cm6');
    expect(tt(2)).toContain('ascending, 2 bars each: Dm6 Fm6 G♯m6 Bm6 → C6');
    expect(tt(3)).toContain('Dm6 Fm6 G♯m6 Bm6 → Cm6');
    expect(tt(4)).toContain('2 bars each: Gm6 Cm6 Fm6 B♭m6 E♭m6 G♯m6 C♯m6 F♯m6 Bm6 Em6 Am6 Dm6 → C6');
    expect(tt(5)).toContain('a bar each: Gm6 Cm6 Fm6 B♭m6 E♭m6 G♯m6 C♯m6 F♯m6 Bm6 Em6 Am6 Dm6 → C6');
    // every root name is the minor-key name, ≤ 1 accidental, in all 12 tonics
    for (const o of OPS24)
      for (const key of KEYS) {
        const t = generate(h24(o, key)).title.en;
        for (const d of H24_ROOTS[o]) expect(t).toContain(`${keyName(key + d, true)}m6`);
        for (const nm of t.match(/[A-G][♯♭𝄪𝄫]*m6/g) ?? []) expect(nm).toMatch(/^[A-G][♯♭]?m6$/);
      }
  });

  it('every note in its chord\'s minor 6th-dim scale (the approach included), chord tones on the beats, the last on the resolution', () => {
    for (const o of OPS24)
      for (const key of KEYS) {
        const d = generate(h24(o, key));
        const roots = H24_ROOTS[o].map((x) => mod(key + x));
        expect(d.beats).toBe(roots.length * bars24(o) * 4 + 2);
        for (const n of d.notes) {
          const i = chordAt(o, n.beat);
          if (i >= roots.length) {
            expect(pcs(toMinor(o) ? M6 : [0, 4, 7, 9], key)).toContain(mod(n.pitch));
            continue;
          }
          expect(pcs(SC, roots[i]), `op ${o} key ${key} beat ${n.beat}`).toContain(mod(n.pitch));
          if (Math.abs(n.beat - Math.round(n.beat)) < 1e-9) expect(pcs(M6, roots[i])).toContain(mod(n.pitch));
        }
      }
  });

  it('the span ending exactly as §2.1 writes it: every span has an in-scale approach a half step from the next start, inside 55–86', () => {
    expect(HS_RANGE).toEqual([55, 86]);
    let spans = 0;
    for (const o of OPS24)
      for (const key of KEYS) {
        const d = generate(h24(o, key));
        const ps = d.notes.map((n) => n.pitch);
        expect(ps).toEqual(reference(o, key));
        for (const p of ps) {
          expect(p).toBeGreaterThanOrEqual(55);
          expect(p).toBeLessThanOrEqual(86);
        }
        const n = 8 * bars24(o);
        const roots = H24_ROOTS[o].map((x) => mod(key + x));
        // the line starts on the first chord's lowest root inside the range, going up
        expect(mod(ps[0])).toBe(roots[0]);
        expect(ps[0]).toBeLessThan(55 + 12);
        expect(ps[1]).toBeGreaterThan(ps[0]);
        for (let i = 0; i < roots.length; i++) {
          spans++;
          const q = ps[i * n + n - 2];
          const a = ps[i * n + n - 1];
          const t = ps[(i + 1) * n];
          expect(Math.abs(t - a)).toBe(1);
          expect(pcs(SC, roots[i])).toContain(mod(a));
          expect(a).not.toBe(q);
          // reached by a step or a skip of at most a 4th inside the scale
          expect(Math.abs(a - q)).toBeLessThanOrEqual(5);
          // the next span's direction, sign(t − a), and the turns at the range edges: the reference sequence above
        }
      }
    expect(spans).toBe(12 * (4 * 4 + 12 * 2));
  });

  it('HS3 (op 0–3): D♭° (= G°) is the only passing diminished, and every approach is a D♭° tone or a chord tone', () => {
    for (const o of [0, 1, 2, 3])
      for (const key of KEYS) {
        const d = generate(h24(o, key));
        const dim = pcs([1, 4, 7, 10], key);
        const roots = H24_ROOTS[o].map((x) => mod(key + x));
        for (const n of d.notes) {
          const i = chordAt(o, n.beat);
          if (i >= roots.length) continue;
          if (!pcs(M6, roots[i]).includes(mod(n.pitch))) expect(dim).toContain(mod(n.pitch));
        }
      }
  });

  it('every written note has a spelling with at most one accidental (no double accidental) in all 12 tonics; G♯m6\'s 7th is G', () => {
    const LET = 'CDEFGAB';
    const DEG_LETTERS = [0, 1, 2, 3, 4, 5, 5, 6];
    let fallbacks = 0;
    for (const o of OPS24)
      for (const key of KEYS) {
        const d = generate(h24(o, key));
        expect(d.keySig).toBe('C');
        const roots = H24_ROOTS[o].map((x) => mod(key + x));
        for (const n of d.notes) {
          expect(n.spell, `op ${o} key ${key} beat ${n.beat}`).toMatch(/^[A-G][♯♭]?$/);
          expect(parseName(n.spell!).pc).toBe(mod(n.pitch));
          const i = chordAt(o, n.beat);
          if (i >= roots.length) continue;
          const rn = keyName(roots[i], true);
          const deg = SC.indexOf(mod(n.pitch - roots[i]));
          const want = LET[(LET.indexOf(rn[0]) + DEG_LETTERS[deg]) % 7];
          if (n.spell![0] !== want) {
            // the one case: G♯m6's 7th (F𝄪) is written G
            expect(rn).toBe('G♯');
            expect(deg).toBe(7);
            expect(n.spell).toBe('G');
            fallbacks++;
          }
        }
      }
    expect(fallbacks).toBeGreaterThan(0);
    // C: the scale of G♯m6 as written
    const c = generate(h24(0));
    const gs = new Set(c.notes.filter((n) => chordAt(0, n.beat) === 1).map((n) => n.spell));
    for (const x of gs) expect(['G♯', 'A♯', 'B', 'C♯', 'D♯', 'E', 'E♯', 'G']).toContain(x);
  });

  it('descending is op 0 / op 4; distinct items and comfort keys per option; no scale / minor on the specs', () => {
    expect(H24_ROOTS[0]).toEqual([11, 8, 5, 2]);
    expect(H24_ROOTS[2]).toEqual([2, 5, 8, 11]);
    expect(H24_ROOTS[4]).toEqual(CYCLE12.map((x) => mod(x + 7)));
    const ids = new Set(OPS24.map((o) => itemIdOf(h24(o))));
    expect(ids.size).toBe(6);
    const cks = new Set(OPS24.map((o) => comfortKey(generate(h24(o)))));
    expect(cks.size).toBe(6);
    for (const id of ['harris-27', 'harris-29'])
      for (const sp of level(id).specs.filter((x) => x.kind === 'h24-m6chain')) {
        expect((sp as { scale?: string }).scale).toBeUndefined();
        expect((sp as { minor?: boolean }).minor).toBeUndefined();
      }
  });
});

describe('tonality, tiers, levels, wiring', () => {
  it('each option classifies as §6.6 says: → C6 major, → Cm6 minor (tonic.minor only on op 1 / 3)', () => {
    for (const o of OPS24) {
      const d = generate(h24(o));
      expect(!!d.tonic?.minor).toBe(toMinor(o));
      expect(classifyOption('harris', h24(o) as never).cls).toBe(toMinor(o) ? 'minor' : 'major');
      expect(TONALITY_DECIDED[`h24-m6chain:${o}`]?.[0]).toBe(toMinor(o) ? 'minor' : 'major');
    }
    for (const o of [2, 3, 4, 5]) {
      expect(classifyOption('harris', h16(o) as never).cls).toBe('major');
      // the "→ C6" tonic chord decides it even without the guard
      expect(classifyOption('harris', h16(o) as never, false).cls).toBe('major');
    }
  });

  it('the levels harris-27 (HS1), -28 (HS2), -29 (HS3): specs, 12 keys, T8 rows beside harris-16, the line-jazz area', () => {
    const opts = (id: string) => level(id).specs.map((s) => `${s.kind}:${(s as { option?: number }).option}`);
    expect(opts('harris-27')).toEqual(['h16-chains:2', 'h16-chains:3', 'h24-m6chain:4', 'h24-m6chain:5']);
    expect(opts('harris-28')).toEqual(['h16-chains:4', 'h16-chains:5']);
    expect(opts('harris-29')).toEqual(['h24-m6chain:0', 'h24-m6chain:1', 'h24-m6chain:2', 'h24-m6chain:3']);
    for (const id of ['harris-27', 'harris-28', 'harris-29']) {
      expect((level(id).keys as number[]).length).toBe(12);
      const r = topRungs('piano').find((x) => x.id === id)!;
      expect(r.min).toBe(8);
      expect(r.area).toBe('line-jazz');
    }
    expect(topRungs('piano').find((x) => x.id === 'harris-16')!.min).toBe(8);
    expect(areaOf('harris', 'h24-m6chain')).toBe('line-jazz');
    expect(areaOf('harris', 'h16-chains', 4)).toBe('line-jazz');
  });

  it('comfort keys round-trip from the item id for h16-chains and h24-m6chain (`:op<n>`, absent = op0)', () => {
    for (const id of ['harris-16', 'harris-27', 'harris-28', 'harris-29'])
      for (const sp of level(id).specs)
        for (const key of [0, 7]) {
          const d = generate({ ...(sp as DrillSpec), key });
          expect(comfortOfId(d.itemId)).toBe(comfortKey(d));
          expect(comfortKey(d)).toMatch(/:op\d+$/);
        }
  });

  it('planner prerequisites (never a lock): HS1 after harris-16 (the twin also harris-18), HS2 after HS1, HS3 after HS2 and harris-25, each in ≥ 2 keys', () => {
    const fams = families('piano');
    const rung = (id: string) => ({ fam: 'harris', id });
    const sp = (kind: string, option: number) => ({ family: 'harris', kind, option, hands: 'R' }) as never;
    expect(hsPrereqOf('piano', rung('harris-27'), sp('h16-chains', 2))!.map((p) => p.id)).toEqual(['harris-16']);
    expect(hsPrereqOf('piano', rung('harris-27'), sp('h24-m6chain', 4))!.map((p) => p.id)).toEqual(['harris-16', 'harris-18']);
    expect(hsPrereqOf('piano', rung('harris-28'), sp('h16-chains', 4))!.map((p) => p.id)).toEqual(['harris-27']);
    expect(hsPrereqOf('piano', rung('harris-29'), sp('h24-m6chain', 0))!.map((p) => p.id)).toEqual(['harris-28', 'harris-25']);
    expect(hsPrereqOf('piano', rung('harris-16'), sp('h16-chains', 0))).toBeNull();
    expect(hsPrereqOf('guitar', rung('harris-27'), sp('h16-chains', 2))).toBeNull();
    // nothing played: not met
    const ps = hsPrereqOf('piano', rung('harris-27'), sp('h16-chains', 2))!;
    expect(hsPrereqMet(fams, ps, {})).toBe(false);
    // harris-16 closed (as topTiers.test.ts closes an item) in one key: not yet; in two keys: met
    const l16 = level('harris-16');
    const closed = (d: Drill, root: number): ItemState => {
      const bpm = Math.ceil(itemTargetBpm(d));
      return { itemId: d.itemId, family: d.spec.family, key: root, hands: d.spec.hands, cleanBpm: bpm, goalBpm: bpm, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: '2026-11-02T10:00:00Z', history: [], passLog: ['2026-11-01T10:00:00Z', '2026-11-01T11:00:00Z', '2026-11-02T10:00:00Z'].map((at) => ({ at, bpm })) } as ItemState;
    };
    const closeIn = (roots: number[]) => Object.fromEntries(roots.flatMap((root) => l16.specs.flatMap((_, k) => specDrills({ ...l16, keys: [root] }, k, 'fifths-up')).map((d) => [d.itemId, closed(d, root)])));
    expect(hsPrereqMet(fams, ps, closeIn([0]))).toBe(false);
    expect(hsPrereqMet(fams, ps, closeIn([0, 7]))).toBe(true);
    // the twin also needs harris-18
    expect(hsPrereqMet(fams, hsPrereqOf('piano', rung('harris-27'), sp('h24-m6chain', 4))!, closeIn([0, 7]))).toBe(false);
  });

  it('the LINES rows: HS2 then HS3 after k-hlfast-1, placing harris 29; no existing harris value changes; harris non-decreasing', () => {
    const lines = strandsFor('piano', ['classical', 'jazz']).find((s) => s.id === 'lines')!.rungs;
    const at = lines.findIndex((r) => r.level === 'k-hlfast-1');
    expect(lines.slice(at + 1).map((r) => [r.level, r.key, r.spec, r.places.harris])).toEqual([
      ['harris-28', 0, 0, 29],
      ['harris-29', 0, 0, 29],
    ]);
    // spec index 0 = HS2 op 4 (descending), HS3 op 0
    expect((level('harris-28').specs[0] as { option?: number }).option).toBe(4);
    expect((level('harris-29').specs[0] as { option?: number }).option).toBe(0);
    // the new rows carry k-hlfast-1's cumulative map, harris raised
    const { harris: _h, ...prev } = lines[at].places;
    void _h;
    for (const r of lines.slice(at + 1)) expect(r.places).toEqual({ ...prev, harris: 29 });
    const hv = lines.map((r) => r.places.harris).filter((x): x is number => x !== undefined);
    // k-harrisline-25 keeps 20 and k-hlfast-1 keeps 22 (no existing value changes), then 29, 29
    expect(hv.slice(-4)).toEqual([20, 22, 29, 29]);
    for (let i = 1; i < hv.length; i++) expect(hv[i]).toBeGreaterThanOrEqual(hv[i - 1]);
  });
});
