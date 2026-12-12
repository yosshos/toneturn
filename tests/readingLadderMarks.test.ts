// SPEC-SIGHT-READING-LADDER §5–§6 (owner 2026-12-12): the reading passage gets its performance marks by phrase rules,
// each only from the level that introduces it; excerpts come from the library and existing exercises, transposed to K,
// cut to the stage's length, never the learner's own pieces or a source already seen.
import { describe, expect, it } from 'vitest';
import { familyById, specDrills } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import type { Drill, ExpNote } from '../src/engine/drills/types';
import { drillPerfKinds, type PerfKind } from '../src/engine/perfMarks';
import { K_READ_LEVEL, MARK_LEVEL, phraseMarks, stageBars, stripMarks } from '../src/engine/reading/phraseMarks';
import { ladderDrill, pickLadderExcerpt } from '../src/engine/reading/ladder';

const kinds = (d: Drill): PerfKind[] => drillPerfKinds(d.notes, d.pedalMarks);
const readLevels = familyById('k-read')!.levels;
const drillsOf = (step: number): Drill[] => {
  const lv = readLevels[step - 1];
  const out: Drill[] = [];
  for (let s = 0; s < lv.specs.length; s++) out.push(...specDrills(lv, s, 'fifths-up').slice(0, 4));
  return out;
};

describe('the generator adds marks only from their level', () => {
  for (let step = 1; step <= readLevels.length; step++) {
    it(`k-read-${step} (Level ${K_READ_LEVEL[step]}): no mark above the level`, () => {
      const L = K_READ_LEVEL[step];
      for (const d of drillsOf(step)) for (const k of kinds(d)) expect(MARK_LEVEL[k], `${d.itemId} ${k}`).toBeLessThanOrEqual(L);
    });
  }
  it('the levels that allow them do get marks (dynamics everywhere; pedal from Level 6)', () => {
    const lo = drillsOf(1).flatMap(kinds);
    expect(lo.some((k) => ['f', 'p', 'mf', 'mp'].includes(k))).toBe(true);
    expect(lo).not.toContain('ped');
    const hi = drillsOf(8).flatMap(kinds); // k-read-8 = Level 6: melody over left-hand chords
    expect(hi).toContain('ped');
  });
  it('the same passage at a lower level loses the later marks (strip), and phraseMarks never adds them', () => {
    const d = drillsOf(8)[0];
    for (let L = 0; L <= 8; L++) {
      const m = phraseMarks(stripMarks(d, L), L, { salt: 'x' });
      for (const k of kinds(m)) expect(MARK_LEVEL[k], `L${L} ${k}`).toBeLessThanOrEqual(L);
    }
  });
  it('phrase rules: staccato on repeated short notes, slur over a stepwise group, hairpin over a rising line', () => {
    const notes: ExpNote[] = [
      ...[60, 62, 64, 65, 67, 69, 71, 72].map((p, i) => ({ pitch: p, beat: i * 0.5, dur: 0.5, hand: 'R' as const })),
      ...[67, 67, 67, 67].map((p, i) => ({ pitch: p, beat: 4 + i * 0.5, dur: 0.5, hand: 'R' as const })),
    ];
    const d = { ...drillsOf(1)[0], notes, beats: 8, meter: 4 } as Drill;
    const m = phraseMarks(d, 1, { salt: 's' });
    expect(m.notes.slice(8).some((n) => n.stac)).toBe(true);
    expect(m.notes.slice(0, 8).some((n) => n.slur !== undefined)).toBe(true);
    expect(m.notes.slice(0, 8).some((n) => n.hair === 'cresc')).toBe(true);
    expect(m.notes[0].dynMark).toBeTruthy();
    // Level 0: no hairpin yet (it enters at Level 1)
    expect(phraseMarks(d, 0, { salt: 's' }).notes.some((n) => n.hair)).toBe(false);
  });
  it('the key-session API is unchanged: genKeysFirst still returns a drill per spec (marks are extra fields only)', () => {
    const lv = readLevels[0];
    const d = generate({ ...lv.specs[0], key: 2, tempo: lv.tempo?.[0] ?? 60 });
    expect(d.notes.length).toBeGreaterThan(0);
    expect(d.spec.family).toBe('k-read');
  });
});

describe('the excerpt step: pick, transpose to K, stage length, exclusions', () => {
  const pool = [1, 2, 3, 4, 5, 6].flatMap(drillsOf).filter((d) => d.beats >= 4 * (d.meter || 4));
  const base = { level: 1, stage: 'a' as const, key: 2, salt: 'k1', exercises: pool };
  it('the pool is real (existing exercises long enough for the stage)', () => expect(pool.length).toBeGreaterThan(3));
  it('an excerpt is cut to the stage length and moved to key K', () => {
    const p = pickLadderExcerpt({ ...base, own: new Set(), seen: new Set() });
    expect(p).not.toBeNull();
    const meter = p!.drill.meter || 4;
    expect(Math.max(...p!.drill.notes.map((n) => n.beat + n.dur))).toBeLessThanOrEqual(stageBars(1, 'a') * meter + 1e-6);
    expect(p!.drill.keySig).toBe('D');
    expect(p!.drill.itemId).toBe('read:L1a@2');
  });
  it('a source already seen or the learner\'s own is never picked', () => {
    const ids = pool.map((d) => `ex:${d.itemId}`);
    const first = pickLadderExcerpt({ ...base, own: new Set(), seen: new Set() })!.source;
    const second = pickLadderExcerpt({ ...base, own: new Set(), seen: new Set([first]) })!.source;
    expect(second).not.toBe(first);
    const own = pickLadderExcerpt({ ...base, own: new Set([first.slice(3)]), seen: new Set() })!.source;
    expect(own).not.toBe(first);
    expect(pickLadderExcerpt({ ...base, own: new Set(), seen: new Set(ids) })).toBeNull();
  });
  it('with nothing left the generator fills the gap, at the stage length, with the level marks', () => {
    const lv = readLevels[7];
    const r = ladderDrill({ level: 6, stage: 'a', key: 7, salt: 'g', own: new Set(), seen: new Set(), generate: (k, s) => generate({ ...lv.specs[0], key: k, tempo: lv.tempo?.[0] ?? 60, seed: s.length * 7919 }) });
    expect(r.source).toBeNull();
    const meter = r.drill.meter || 4;
    expect(r.drill.beats).toBeGreaterThanOrEqual(stageBars(6, 'a') * meter - 1e-6);
    for (const k of kinds(r.drill)) expect(MARK_LEVEL[k]).toBeLessThanOrEqual(6);
  });
});
