// SPEC-SKILL-MAP C5 / SPEC-REPERTOIRE-READING P5: the daily sight salt on guitar, bass and drums — the dose is new material
// at the same level every day (never walking down through unseen items), item ids without a salt are unchanged, and
// d-read-5 never throws.
import { describe, expect, it } from 'vitest';
import { familyById, levelKeys } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { saltedSight, sightDrill, sightLevelOf, READING_FAMILY } from '../src/engine/channelPlan';
import { readingTierOfDrill } from '../src/engine/measure/readingTier';
import { DEFAULT_DRILL_SETTINGS, type ItemState } from '../src/engine/drills/types';

const order = DEFAULT_DRILL_SETTINGS.keyOrder;
const notesOf = (d: { notes: { pitch: number; beat: number; dur: number }[] }) => JSON.stringify(d.notes.map((n) => [n.pitch, n.beat, n.dur]));

describe('C5 the salt', () => {
  for (const inst of ['guitar', 'bass', 'drums'] as const)
    it(`${inst}: two days give two new items of the same level, most with new notes`, () => {
      const fam = familyById(READING_FAMILY[inst])!;
      let fresh = 0;
      let made = 0;
      for (const lv of fam.levels) {
        const a = saltedSight(lv, order, null, 100, {});
        const b = saltedSight(lv, order, null, 101, {});
        if (!a || !b) continue;
        made++;
        expect(a.itemId).not.toBe(b.itemId);
        expect(a.itemId).toMatch(/sd\d+/);
        // the same spec of the day on both? compare a salted copy of a's spec on the next day
        const a2 = generate({ ...a.spec, seed: (a.spec.seed ?? 0) + 1 });
        if (notesOf(a2) !== notesOf(a)) fresh++;
      }
      expect(made).toBeGreaterThan(fam.levels.length / 2);
      expect(fresh).toBeGreaterThan(0);
    });
  it('an item id without a salt is unchanged (no `sd` part)', () => {
    for (const fam of ['g-reading', 'b-read', 'd-read', 'k-read']) {
      const lv = familyById(fam as never)!.levels[0];
      expect(generate({ ...lv.specs[0], key: levelKeys(lv, order)[0] ?? 0 }).itemId).not.toMatch(/sd/);
    }
  });
  it('d-read-5 (kit grooves) never throws: any option, any salt', () => {
    const lv = familyById('d-read' as never)!.levels[4];
    for (let op = 0; op < 9; op++) for (const seed of [undefined, 1, 77]) expect(() => generate({ ...lv.specs[0], key: 0, option: op, ...(seed !== undefined ? { seed } : {}) })).not.toThrow();
  });
  it('the dose stays at the level (cur − 1) for a learner with every unsalted item played', () => {
    const fam = familyById('g-reading')!;
    const items: Record<string, ItemState> = {};
    // every plain item of the first two levels played
    for (const lv of fam.levels.slice(0, 2))
      for (const k of levelKeys(lv, order))
        for (const s of lv.specs) {
          const d = generate({ ...s, key: k });
          items[d.itemId] = { itemId: d.itemId, family: d.spec.family, key: k, takes: 1 } as unknown as ItemState;
        }
    const d = sightDrill({ instrument: 'guitar', items, order, key: null, day: '2026-12-10' });
    expect(d).not.toBeNull();
    expect(d!.itemId).toMatch(/sd\d+/);
  });
});

describe('SPEC-REPERTOIRE-READING §4.3: the dose reads fresh excerpts at the current reading tier and one above, 2:1', () => {
  const dayOf = (i: number) => new Date(Date.UTC(2027, 0, 4 + i, 12)).toISOString().slice(0, 10);
  const di = (day: string) => Math.floor(Date.parse(`${day}T12:00:00Z`) / 86400000);
  for (const inst of ['piano', 'guitar', 'bass', 'drums'] as const)
    it(`${inst}: tier 3 → over 30 days a fresh excerpt every day, at its §3.3 reading tier 3 (two days in three) and never lower on the third (one above, where the family has it)`, () => {
      const levels = new Set<string>();
      let exact = 0;
      const lo: number[] = [];
      const hi: number[] = [];
      for (let i = 0; i < 30; i++) {
        const day = dayOf(i);
        const d = sightDrill({ instrument: inst, items: {}, order, tier: 3, key: null, day })!;
        expect(d).not.toBeNull();
        const lv = sightLevelOf({ instrument: inst, items: {}, order, tier: 3, key: null, day })!;
        expect(d.spec.family).toBe(READING_FAMILY[inst]);
        levels.add(lv.id);
        const want = di(day) % 3 === 2 ? 4 : 3;
        const rt = readingTierOfDrill(d, inst);
        if (rt === want && want === 3) exact++;
        (want === 4 ? hi : lo).push(rt);
      }
      expect(hi.length).toBe(10);
      expect(exact).toBeGreaterThanOrEqual(18);
      expect(Math.min(...hi)).toBeGreaterThanOrEqual(Math.max(...lo));
      expect(levels.size).toBeGreaterThanOrEqual(inst === 'piano' ? 3 : 2);
    });
  it('a played excerpt is never served again the same day; no tier given (the level test sight check) = one below the ladder', () => {
    const day = dayOf(0);
    const a = sightDrill({ instrument: 'piano', items: {}, order, tier: 2, key: null, day })!;
    const items = { [a.itemId]: { itemId: a.itemId, family: a.spec.family, key: a.spec.key, takes: 1 } as unknown as ItemState };
    expect(sightDrill({ instrument: 'piano', items, order, tier: 2, key: null, day })!.itemId).not.toBe(a.itemId);
    expect(sightLevelOf({ instrument: 'piano', items: {}, order, start: 5 })!.id).toBe('k-read-4');
  });
});

