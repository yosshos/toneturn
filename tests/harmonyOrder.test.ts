// SPEC-HARMONY-ORDER v0.2 §11: the Harmony order sweeps. HO1 Harmony inside itself, HO2 every tag sounded by its step,
// HO3 colour ↔ scale, HO4 the stage order, HO5 the two-hand fixtures, CT the placements, SA the new steps, plus the one
// colour limit (§18 R1). Generated items only, read by the one feature reader (tests/helpers/harmonyFeatures.ts).
import { tierBase } from '../src/engine/levelPlacement';
import { describe, expect, it } from 'vitest';
import { COLOUR_SCALE, HARMONY_ORDER_PLACEMENT, HARMONY_ORDER_TIER, HARMONY_TEACHES, TEACHER_OF } from '../src/engine/harmonyOrder';
import { contentTier } from '../src/engine/contentTier';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { colourOf, limitColours } from '../src/engine/drills/colourLimit';
import { COLOUR_CAP } from '../src/engine/drills/colourCap.gen';
import { STEP_SUB } from '../src/engine/subAreas';
import { classifyVoicing, vchord } from '../src/engine/voicing';
import { harmonyStepFor } from '../src/engine/needs';
import { HARMONY_STEPS } from '../src/engine/drills/symbolsView';
import { CAT, DIFF, HARMONY, STEPS, before, dedicatedOf, featuresOf, item, type Step } from './helpers/harmonyFeatures';

const byId = new Map(STEPS.map((s) => [s.id, s] as const));
const step = (id: string): Step => {
  const s = byId.get(id);
  if (!s) throw new Error(`no step ${id}`);
  return s;
};
const NEW = ['k-sharm-72', 'k-sharm-73', 'k-sharm-74', 'k-sharm-75', 'k-sharm-76', 'k-sharm-77'];
const userFeatures = (s: Step): Set<string> => {
  const out = new Set<string>();
  for (const sp of s.level.specs) {
    const d = item(sp);
    if (d) for (const f of featuresOf(d, false)) out.add(f);
  }
  return out;
};
const teachFeatures = (s: Step): Set<string> => {
  const out = new Set<string>();
  for (const sp of s.level.specs) {
    const d = item(sp);
    if (d) for (const f of featuresOf(d, true)) out.add(f);
  }
  return out;
};

describe('SPEC-HARMONY-ORDER §2: the teaching map', () => {
  it('one teaching step per feature, each a Harmony step', () => {
    const seen = new Map<string, string>();
    for (const [s, fs] of Object.entries(HARMONY_TEACHES))
      for (const f of fs) {
        expect(seen.get(f), `${f} taught twice`).toBeUndefined();
        seen.set(f, s);
        expect(HARMONY.has(STEP_SUB[s] ?? ''), `${s} is a Harmony step`).toBe(true);
      }
  });

  it('HO1 Harmony inside itself: a Harmony step sounds only what is taught before it or by itself', () => {
    const fails: string[] = [];
    for (const s of STEPS) {
      if (!HARMONY.has(s.sub)) continue;
      for (const f of userFeatures(s)) {
        const t = TEACHER_OF[f];
        if (!t || t === s.id) continue;
        if (!before(step(t), s)) fails.push(`${s.id} (${s.tier}/${s.rating}) sounds ${f} before ${t}`);
      }
    }
    expect(fails).toEqual([]);
  }, 600_000);

  it('HO2 every tag is sounded by its step; every feature Harmony sounds has a tag', () => {
    for (const [s, fs] of Object.entries(HARMONY_TEACHES)) {
      const st = step(s);
      const ded = new Set([...dedicatedOf(st.level), ...userFeatures(st)]);
      const once = teachFeatures(st);
      // §18 R9: a voicing or a quality is the step's subject (the user threshold); an alteration sounds once per
      // progression by nature (a ii–V–i holds one V): once is enough
      for (const f of fs) expect(f.startsWith('ext:') ? once.has(f) : ded.has(f), `${s} sounds ${f}`).toBe(true);
    }
    const untagged = new Set<string>();
    for (const s of STEPS) if (HARMONY.has(s.sub)) for (const f of userFeatures(s)) if (!TEACHER_OF[f]) untagged.add(f);
    expect([...untagged]).toEqual([]);
  }, 600_000);
});

describe('SPEC-HARMONY-ORDER §1, §3: the order', () => {
  const at = (id: string) => step(id);
  const lt = (a: string, b: string) => expect(before(at(a), at(b)), `${a} before ${b}`).toBe(true);

  it('HO4 the stage teaching steps in order (level, then rating)', () => {
    const chain = ['cadences-1', 'k-sharm-72', 'k-sharm-65', 'k-sharm-71', 'k-sharm-73', 'k-sharm-74', 'voicings-18', 'k-sharm-75', 'voicings-4', 'k-sharm-69', 'k-cadlib-42', 'harris-9', 'k-sharm-76', 'voicings-7', 'k-sharm-77', 'jazz-4'];
    for (let i = 1; i < chain.length; i++) lt(chain[i - 1], chain[i]);
    // 6th before the first 7th; rootless after root-position 7ths, sus and 9 / 13
    lt('k-sharm-72', 'k-sharm-65');
    for (const x of ['voicings-2', 'k-sharm-66', 'k-sharm-73', 'k-sharm-74']) lt(x, 'voicings-18');
    // drop 2 after locked hands, four-way close and the block 7th inversions
    for (const x of ['k-sharm-69', 'k-cadlib-17', 'k-sharm-49', 'k-sharm-50']) lt(x, 'k-cadlib-42');
    // ♭9 / ♭13 into minor before ♯9 into major; 11 before ♯11; UST after ♯11; k-reharm-2 after jazz-4
    lt('voicings-4', 'k-sharm-76');
    lt('voicings-7', 'k-sharm-77');
    lt('k-sharm-77', 'jazz-4');
    lt('jazz-4', 'k-reharm-1');
    lt('jazz-4', 'k-reharm-2');
  });

  it('CT every placement of the order: level and rating as set', () => {
    for (const [id, t] of HARMONY_ORDER_TIER) expect(contentTier(id), id).toBe(t);
    for (const [id, r] of Object.entries(HARMONY_ORDER_PLACEMENT)) expect(DIFF.get(id), id).toBe(r);
    // the moved steps rated in their owning tables (§18 R11)
    const own: [string, number, number][] = [
      ['k-sharm-43', 2, 1000], ['k-sharm-44', 2, 1010], ['k-sharm-49', 4, 1310], ['k-sharm-50', 4, 1320], ['k-cadlib-17', 4, 1325],
      ['k-sharm-69', 4, 1330], ['k-cadlib-42', 4, 1335], ['k-sharm-67', 5, 1320], ['k-sharm-68', 6, 1370], ['voicings-18', 3, 1065], ['harris-1', 4, 1000],
      ['k-sharm-72', 1, 830], ['k-sharm-73', 2, 935], ['k-sharm-74', 2, 945], ['k-sharm-75', 3, 1080], ['k-sharm-76', 5, 1290], ['k-sharm-77', 5, 1310],
    ];
    // since 2026-12-19 a rating outside its level's band is carried into the band in its order (path.ts pianoRating,
    // inTierOffset.ts): a rating in the band stays as set; inside one level the set order holds
    const band = (t: number) => [tierBase(t), tierBase(t + 1)];
    for (const [id, t, r] of own) {
      expect(contentTier(id), id).toBe(t);
      const [lo, hi] = band(t);
      if (r >= lo && r < hi) expect(DIFF.get(id), id).toBe(r);
      else expect(DIFF.get(id)! >= lo && DIFF.get(id)! < hi, id).toBe(true);
    }
    for (const [a, ta, ra] of own) for (const [b, tb, rb] of own) if (ta === tb && ra < rb) expect(DIFF.get(a)!, `${a} before ${b}`).toBeLessThan(DIFF.get(b)!);
  });
});

describe('SPEC-HARMONY-ORDER §3.1: the new steps', () => {
  it('SA homed in Building chords, every key of the level plays, a chord symbol on every chord', () => {
    const lv = new Map(CAT.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
    for (const id of NEW) {
      expect(STEP_SUB[id], id).toBe('build');
      const l = lv.get(id)!;
      expect(l, id).toBeTruthy();
      expect(l.title.he.length, id).toBeGreaterThan(0);
      for (const sp of l.specs)
        for (let key = 0; key < 12; key++) {
          const d = generate({ ...sp, key } as DrillSpec);
          expect(d.notes.length, `${id} ${key}`).toBeGreaterThan(0);
          expect(d.chords?.length, `${id} ${key}`).toBeGreaterThan(0);
          // a playable grip: no hand wider than a 10th, no note out of the piano's middle
          for (const h of ['L', 'R'] as const) {
            const by = new Map<number, number[]>();
            for (const n of d.notes) if (n.hand === h) by.set(n.beat, [...(by.get(n.beat) ?? []), n.pitch]);
            for (const ps of by.values()) expect(Math.max(...ps) - Math.min(...ps), `${id} ${key} ${h}`).toBeLessThanOrEqual(16);
          }
        }
    }
  });

  it('each new step sounds what it teaches (its voicing read by the voicing engine)', () => {
    expect(dedicatedOf(step('k-sharm-72').level).has('quality:6th')).toBe(true);
    expect(dedicatedOf(step('k-sharm-73').level).has('quality:sus')).toBe(true);
    expect(teachFeatures(step('k-sharm-74')).has('ext:9') && teachFeatures(step('k-sharm-74')).has('ext:13')).toBe(true);
    expect(dedicatedOf(step('k-sharm-75').level).has('voicing:six-nine')).toBe(true);
    expect(teachFeatures(step('k-sharm-76')).has('ext:#9')).toBe(true);
    expect(teachFeatures(step('k-sharm-77')).has('ext:#11')).toBe(true);
  });
});

describe('SPEC-HARMONY-ORDER §5: colour ↔ scale (soft link)', () => {
  it('HO3 the scale step comes at the colour level or earlier, and holds every tone of the colour', () => {
    for (const c of COLOUR_SCALE) {
      const t = contentTier(TEACHER_OF[c.feature])!;
      expect(contentTier(c.step)!, `${c.feature}: ${c.step}`).toBeLessThanOrEqual(t);
      for (const x of c.chord) expect(c.pcs, `${c.feature}: ${x} in ${c.scale}`).toContain(x);
    }
  });
});

describe('SPEC-HARMONY-ORDER §18 R1: the one colour limit', () => {
  it('an untaught colour plays as the chord tone it decorates; a 6th chord as the triad, its symbol too', () => {
    const d = {
      spec: { family: 'x', kind: 'x', key: 0 } as unknown as DrillSpec,
      itemId: 'x',
      title: { en: '', he: '' },
      beats: 4,
      meter: 4,
      startBpm: 60,
      goal: {},
      // C6 (C E G A) and G7(♭9) (G B F A♭)
      notes: [48, 52, 55, 57].map((pitch) => ({ pitch, beat: 0, dur: 2, hand: 'R' as const })).concat([43, 47, 53, 56].map((pitch) => ({ pitch, beat: 2, dur: 2, hand: 'R' as const }))),
      chords: [{ beat: 0, beats: 2, root: 0, iv: [0, 4, 7, 9] }, { beat: 2, beats: 2, root: 7, iv: [0, 1, 4, 7, 10] }],
    } as unknown as Parameters<typeof limitColours>[0];
    const out = limitColours(d, ['six', 'b9']);
    const at = (b: number) => out.notes.filter((n) => n.beat === b).map((n) => n.pitch % 12).sort((a, b) => a - b);
    expect(at(0)).toEqual([0, 4, 7]); // the A went to G, a double, dropped
    expect(at(2)).toEqual([5, 7, 11]); // the A♭ to G, a double, dropped
    expect(out.chords![0].iv).toEqual([0, 4, 7]);
    expect(out.chords![1].iv).toEqual([0, 4, 7, 10]);
    expect(colourOf(9, [0, 4, 7, 9])?.name).toBe('six');
    expect(colourOf(9, [0, 4, 7, 10])?.name).toBe('13');
  });

  it('a capped item no longer sounds the colours it drops (the catalogue specs of COLOUR_CAP)', () => {
    const names: Record<string, string> = { b9: 'ext:b9', '9': 'ext:9', '#9': 'ext:#9', '11': 'ext:11', '#11': 'ext:#11', b13: 'ext:b13', '13': 'ext:13', six: 'quality:6th' };
    let n = 0;
    for (const f of CAT)
      for (const l of f.levels)
        for (const sp of l.specs) {
          const drop = COLOUR_CAP[[sp.family, sp.kind, sp.option ?? 0, sp.part ?? '', sp.rung ?? '', sp.rungOp ?? '', sp.stage ?? ''].join('|')];
          if (!drop) continue;
          const d = item(sp);
          if (!d) continue;
          n++;
          const fs = featuresOf(d, false);
          for (const x of drop) expect(fs.has(names[x]), `${l.id} still sounds ${x}`).toBe(false);
        }
    expect(n).toBeGreaterThan(0);
  });
});

describe('SPEC-HARMONY-ORDER §10: two-hand voicings (HO5)', () => {
  it("the owner's examples read as two-hand voicings, no doubled pitch class", () => {
    // C7 A (LH B♭ E A + RH D G); C7 B (LH E B♭ D + RH G C); C6/9 (LH E A D + RH G C); Cmaj7 quartal (LH B E A + RH D G); Am11 (LH G C E + RH A D)
    const fx: [string, number[], number, number[]][] = [
      ['C7 A', [46, 52, 57, 62, 67], 0, [0, 4, 7, 10]],
      ['C7 B', [52, 58, 62, 67, 72], 0, [0, 4, 7, 10]],
      ['C6/9', [52, 57, 62, 67, 72], 0, [0, 4, 7, 9]],
      ['Cmaj7 quartal', [47, 52, 57, 62, 67], 0, [0, 4, 7, 11]],
      ['Am11', [43, 48, 52, 57, 62], 9, [0, 3, 7, 10]],
    ];
    for (const [name, ps, root, iv] of fx) {
      expect(new Set(ps.map((p) => p % 12)).size, name).toBe(ps.length);
      expect(classifyVoicing(ps, vchord(root, iv)).type, name).not.toBe('unknown');
    }
  });
});

describe('SPEC-HARMONY-ORDER §18 R6: the voicing-class lookups read the teaching map', () => {
  it('harmonyStepFor and HARMONY_STEPS name the teaching step first', () => {
    expect(harmonyStepFor('voicing:six-nine')).toBe('k-sharm-75');
    expect(harmonyStepFor('rootless-A')).toBe('voicings-18');
    expect(harmonyStepFor('two-hand-B')).toBe('voicings-9');
    expect(harmonyStepFor('ext:#9')).toBe('k-sharm-76');
    for (const [cls, steps] of Object.entries(HARMONY_STEPS)) expect(steps[0], cls).toBe(TEACHER_OF[`voicing:${cls}`]);
  });
});
