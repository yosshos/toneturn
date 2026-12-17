// The canonical content-tier table (src/engine/contentTier.ts; SPEC-SKILL-MAP §4.1, SM-MAP-3): every exercise of every
// course has a tier; the spec tables (SM Appendix B, §4.2, §4.1 anchors, SPEC-SCALE-SWITCHING §2) match the module; every
// disagreement between two spec sources is listed and justified. No caller reads the table yet (zero behaviour change).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { COURSE_IDS } from '../src/engine/courses';
import { families } from '../src/engine/drills/plan';
import { appendixB, BEYOND_L8, CALIBRATED_LEVELS, HARMONY_ORDER_LEVELS, OWNER_BEYOND_LEVELS, contentTier, contentTierOf, earContentTiers, JUSTIFIED_CONFLICTS, legacyLevelTier, levelContentTiers, rungHomeTier, TIER_OVERRIDE, tierOfGrade, voiceContentTiers } from '../src/engine/contentTier';
import { instrumentOfCourse } from '../src/engine/testPlacement';
import type { CourseId } from '../src/engine/courses';

/** Every exercise of a course (the test maps courses; the module stays course-agnostic, courseWiring ratchets). */
const courseContentTiers = (c: CourseId) => {
  const inst = instrumentOfCourse(c);
  return inst ? levelContentTiers(families(inst)) : c === 'voice' ? voiceContentTiers() : earContentTiers();
};
import { parseAnchors, parseAppendixB, parseSection42, parseSwitching } from './contentTierSpecParse';

const SM = readFileSync('docs/SPEC-SKILL-MAP.md', 'utf8');
const SW = readFileSync('docs/SPEC-SCALE-SWITCHING.md', 'utf8');
const INSTS = ['piano', 'guitar', 'bass', 'drums'] as const;
const ALL_FAMS = [...new Set(INSTS.flatMap((i) => families(i).map((f) => f.id as string)))];
const LEVEL_IDS = new Set(INSTS.flatMap((i) => families(i).flatMap((f) => f.levels.map((l) => l.id))));

describe('coverage (SM-MAP-3)', () => {
  it('the owner\'s Beyond-L8 levels are exactly 6c trading fours (k-istage-35, Q18 2026-12-14), the served Reharm rules beyond L8 (SPEC-REHARM v2 §4.4; SPEC-HARMONIZE §4.3 adds constant structure, planing, quartal) and planing\'s moved step', () => {
    const rbr = ['k-rbr-32', 'k-rbr-33', 'k-rbr-36', 'k-rbr-39', 'k-rbr-40', 'k-rbr-41', 'k-rbr-42'];
    expect([...OWNER_BEYOND_LEVELS]).toEqual(['k-istage-35', ...rbr, 'k-reharm-18']);
    expect(contentTier('k-istage-35')).toBe(BEYOND_L8);
    for (const id of [...rbr, 'k-reharm-18']) expect(contentTier(id), id).toBe(BEYOND_L8);
    // SPEC-HARMONIZE §7: the moved steps of the jazz spread
    expect(['k-reharm-4', 'k-ctone-6', 'k-theory-5'].map((id) => contentTier(id))).toEqual([6, 7, 7]);
  });
  for (const c of COURSE_IDS)
    it(`every ${c} exercise has a tier in range`, () => {
      const xs = courseContentTiers(c);
      expect(xs.length).toBeGreaterThan(0);
      const top = c === 'voice' ? 7 : 8;
      // CALIBRATION-PIANO-GRADES §5.1: beyond Level 8 (BEYOND_L8) only where the calibration places a level there, or an
      // owner decision does (6c trading fours, Q18 2026-12-14)
      const bad = xs.filter((x) => !x.entry || !Number.isInteger(x.entry.tier) || x.entry.tier < 0 || (x.entry.tier > top && !(x.entry.tier === BEYOND_L8 && (CALIBRATED_LEVELS.has(x.id) || OWNER_BEYOND_LEVELS.has(x.id)))));
      expect(bad.map((x) => x.id)).toEqual([]);
      // a range always holds its tier; a derived entry always says why
      for (const x of xs) {
        const e = x.entry!;
        if (e.range) expect(e.tier >= e.range[0] && e.tier <= e.range[1]).toBe(true);
        if (e.source === 'derived') expect(e.reason).toBeTruthy();
      }
    });
  it('every family / topic id resolves to its lowest level with a range', () => {
    for (const f of ALL_FAMS) {
      const e = contentTierOf(f);
      expect(e, f).toBeDefined();
      expect(e!.range![0]).toBe(e!.tier);
    }
    expect(contentTierOf('v-pitch')?.range).toBeDefined();
    expect(contentTierOf('intervals-all')?.range).toBeDefined();
    expect(contentTierOf('nope-family')).toBeUndefined();
  });
  it('every override names a real level (ids are never invented)', () => {
    for (const k of Object.keys(TIER_OVERRIDE)) expect(LEVEL_IDS.has(k.split(':')[0]), k).toBe(true);
  });
});

describe('the spec tables match the module', () => {
  it('SM Appendix B, as written', () => {
    const spec = parseAppendixB(SM, ALL_FAMS);
    const mod = appendixB();
    expect([...mod.keys()].sort()).toEqual([...spec.keys()].sort());
    for (const [f, m] of spec) expect(Object.fromEntries(mod.get(f)!), f).toEqual(Object.fromEntries(m));
  });
  it('SM §4.2 single values', () => {
    const rows = parseSection42(SM);
    expect(rows.size).toBeGreaterThan(30);
    // (SPEC-HARMONY-ORDER v0.2: the order's levels are a newer owner decision than these rows)
    for (const [id, t] of rows) if (LEVEL_IDS.has(id) && !CALIBRATED_LEVELS.has(id) && !HARMONY_ORDER_LEVELS.has(id)) expect(contentTier(id), id).toBe(t);
  });
  it('SM §4.1 content anchors (k-sharm-12: its Harris options)', () => {
    const rows = parseAnchors(SM);
    expect(rows.size).toBeGreaterThan(15);
    for (const [id, t] of rows) if ((!CALIBRATED_LEVELS.has(id) && !HARMONY_ORDER_LEVELS.has(id)) || id === 'k-sharm-12') expect(id === 'k-sharm-12' ? contentTier(id, 9) : contentTier(id), id).toBe(t);
  });
  it('SPEC-SCALE-SWITCHING §2 rung tables (levels that exist)', () => {
    const rows = parseSwitching(SW);
    let n = 0;
    for (const [id, { lo, hi }] of rows) {
      if (!LEVEL_IDS.has(id)) continue;
      n++;
      const e = contentTierOf(id)!;
      expect(e.tier, id).toBe(lo);
      if (hi > lo) expect(e.range, id).toEqual([lo, hi]);
    }
    expect(n).toBeGreaterThanOrEqual(7);
    expect(contentTier('harris-29')).toBe(8); // HS3 (V2: T8; its table row names no tier cell)
  });
  it('voicings-17 keeps its two tier groups by spec index (SM §4.2)', () => {
    expect([0, 1, 2, 3, 4, 5].map((o) => contentTier('voicings-17', o))).toEqual([8, 7, 8, 8, 7, 8]);
    expect(contentTierOf('voicings-17')?.range).toEqual([7, 8]);
  });
  it('k-comp-1 is T3 by the anchors (the interim code had T5)', () => {
    expect(contentTier('k-comp-1')).toBe(3);
    expect(legacyLevelTier('k-comp-1')).toBe(5);
  });
});

describe('disagreements between spec sources', () => {
  it('every one is justified', () => {
    const found: string[] = [];
    for (const id of LEVEL_IDS) {
      const fam = id.replace(/-\d+$/, '');
      const n = Number(/-(\d+)$/.exec(id)?.[1]);
      const cell = appendixB().get(fam)?.get(n) ?? appendixB().get(fam)?.get('*');
      const vals = new Set<number>();
      const o = TIER_OVERRIDE[id];
      if (o) vals.add(o.t);
      const r = rungHomeTier(id);
      if (r) vals.add(r.tier);
      if (cell && cell.hi === undefined) vals.add(cell.kind === 'G' ? tierOfGrade(cell.v) : cell.v);
      if (vals.size > 1) found.push(id);
    }
    expect(found.filter((id) => !JUSTIFIED_CONFLICTS[id] && !CALIBRATED_LEVELS.has(id)).sort()).toEqual([]);
    expect(Object.keys(JUSTIFIED_CONFLICTS).filter((id) => !found.includes(id))).toEqual([]);
  });
});

describe('the spec parser fails with the section named', () => {
  it('a missing heading names the doc section', () => {
    expect(() => parseAppendixB('# nothing here', ALL_FAMS)).toThrow(/SPEC-SKILL-MAP\.md Appendix B/);
    expect(() => parseSection42('# nothing here')).toThrow(/§4\.2/);
    expect(() => parseSwitching('# nothing here')).toThrow(/SPEC-SCALE-SWITCHING\.md §2/);
  });
});
