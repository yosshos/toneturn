// Owner decision 2026-12-18 (SPEC-HARMONY-ORDER, "by-key rungs"): a step's by-key rung is derived from its path level
// (contentTier), never kept in a separate table; no parallel table may hold the same fact.
//  BK1 no key-ladder table writes a level a spec already sets (topLadder.ts writes PATH_LEVEL; rungLevel derives it);
//  BK2 every piano by-key rung sits at its step's path level (a mode view: no earlier than its row opens);
//  BK3 the moved steps (k-sharm-43 / -44, -49 / -50, k-cadlib-17, harris-1) and the new steps (k-sharm-72 … -77) open in
//      the key session at their levels, on the rows they belong to;
//  BK4 every k-sharm step with a path level has a rung (the family the key session serves).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';
import { ladderRungs, laterRungs, openKeyRungs, rungIdOf, type LadderRung } from '../src/engine/drills/keyIndex';
import { PATH_LEVEL, TOP_RUNG } from '../src/engine/drills/ladders';
import { LATER_MINS, writtenRungs } from '../src/engine/drills/topLadder';
import { BEYOND_L8, contentTier, overrideOf, TIER_OVERRIDE } from '../src/engine/contentTier';
import { PIANO_SUB_RUNGS } from '../src/engine/drills/subRungs';
import { STEP_SUB } from '../src/engine/subAreas';

const FAMS: FamilyDef[] = families('piano');
const LEVELS = new Map<string, LevelDef>();
for (const f of FAMS) for (const l of f.levels) if (!LEVELS.has(l.id)) LEVELS.set(l.id, l);
type Spec = LevelDef['specs'][number];
const ROWS = ['major', 'minor'] as const;
const pathRung = (t: number) => Math.min(t, TOP_RUNG);

/** The step's path level: the level's own, or for a rung that picks some options, the lowest of theirs. */
function pathLevelOf(r: Pick<LadderRung, 'id' | 'pick'>): number | null {
  const l = LEVELS.get(r.id);
  if (!l || !r.pick) return contentTier(r.id);
  const ts = l.specs.flatMap((sp: Spec, i: number) => (!r.pick || r.pick(sp) ? [contentTier(r.id, i)] : [])).filter((t): t is number => t !== null);
  return ts.length ? Math.min(...ts) : contentTier(r.id);
}

/** Block R (by ear, the fresh slot) plays a level in another mode: its placement is the by-ear ladder's, not the step's. */
const BY_EAR_PLACED: Record<string, string> = {
  'k-phrase-1': 'AUDIT-BY-EAR G17: the first call (one bar of chord tones) stays the entry below its own tier',
  'k-sharm-7': 'hear and continue (the triads heard, then continued by ear): from L1, a by-ear placement',
  'k-sharm-8': 'hear and continue, minor rows: from L1, a by-ear placement',
};
/** The approach licks into the later rows (block C views): the row's opening (LATER_MINS) and the lick order place them;
 *  the level's content tier (derived T8 from its path rating) does not describe the view (subGate.ts rungLevelOf). */
const VIEW_LICKS = new Set(['k-keylick-16', 'k-keylick-17', 'k-keylick-18', 'k-keylick-19', 'k-keylick-20']);

describe('BK1: one source for a rung level', () => {
  it('no key-ladder rung writes a level a spec sets; PATH_LEVEL only where one does', () => {
    const bad: string[] = [];
    for (const inst of ['piano', 'guitar', 'bass'] as const)
      for (const r of writtenRungs(inst)) {
        const o = overrideOf(r.id);
        if (o && r.min !== PATH_LEVEL) bad.push(`${inst} ${rungIdOf(r)} writes ${r.min}; its level (${o.t}) is set by ${o.ref}`);
        if (!o && r.min === PATH_LEVEL) bad.push(`${inst} ${rungIdOf(r)} writes PATH_LEVEL with no spec level`);
        // an option-keyed level on a picked spec would be missed by the level-wide derivation
        const l = LEVELS.get(r.id);
        if (inst === 'piano' && l) l.specs.forEach((sp: Spec, i: number) => { if ((!r.pick || r.pick(sp)) && TIER_OVERRIDE[`${r.id}:${i}`]) bad.push(`piano ${rungIdOf(r)} picks option ${i}, which a spec places on its own`); });
      }
    expect(bad).toEqual([]);
  });
  it('the sub-area rungs and the approach licks write no level (derived from contentTier)', () => {
    for (const row of PIANO_SUB_RUNGS) expect(row.length, row[0]).toBe(2);
    for (const g of ROWS)
      for (const r of ladderRungs(g, 'piano')) if (r.keyOnly || (r.fam === 'k-keylick' && !r.mode)) expect(r.min, r.id).toBe(contentTier(r.id));
  });
});

describe('BK2: every piano by-key rung at its path level', () => {
  it('rung level == path level (a mode view: no earlier than its row opens)', () => {
    const bad: string[] = [];
    for (const g of ROWS)
      for (const r of [...ladderRungs(g, 'piano'), ...laterRungs(g, 'piano')]) {
        if (r.block === 'R' && BY_EAR_PLACED[r.id]) continue;
        if (r.mode && VIEW_LICKS.has(r.id)) continue;
        const p = pathLevelOf(r);
        if (p === null) {
          bad.push(`${g} ${rungIdOf(r)}: no path level`);
          continue;
        }
        const want = r.mode ? Math.max(pathRung(p), LATER_MINS.piano[r.mode as keyof (typeof LATER_MINS)['piano']]) : pathRung(p);
        // a Beyond-Level-8 step: the area ladders put it on the top rung (topLadder rungLevel), a stage at its own level
        if (r.min !== want && !(p === BEYOND_L8 && r.min === BEYOND_L8)) bad.push(`${g} ${rungIdOf(r)}: rung ${r.min}, path level ${p}`);
      }
    expect(bad).toEqual([]);
  }, 120000);
  it('the style rungs (block H) sit at their path level', () => {
    let seen = 0;
    for (let t = 0; t <= 8; t++)
      for (const b of openKeyRungs(FAMS, 0, 'major', t, {}).built.filter((x) => x.rung.block === 'H')) {
        seen++;
        expect(b.rung.min, b.rung.id).toBe(contentTier(b.rung.id));
      }
    expect(seen).toBeGreaterThan(0);
  }, 120000);
  it('the by-ear exceptions are still block R rungs (the list holds nothing stale)', () => {
    const ids = new Set(ROWS.flatMap((g) => ladderRungs(g, 'piano').filter((r) => r.block === 'R').map((r) => r.id)));
    for (const id of Object.keys(BY_EAR_PLACED)) expect(ids.has(id), id).toBe(true);
  });
});

describe('BK3: the moved and new steps open at their levels', () => {
  // [id, level, rows] — SPEC-HARMONY-ORDER §3 / §5.2 (HARMONY_ORDER_TIER)
  const CASES: [string, number, ('major' | 'minor')[]][] = [
    ['k-sharm-43', 2, ['major']],
    ['k-sharm-44', 2, ['minor']],
    ['k-sharm-49', 4, ['major']],
    ['k-sharm-50', 4, ['minor']],
    ['k-cadlib-17', 4, ['major', 'minor']],
    ['harris-1', 4, ['major']], // the 6th-diminished scale: major options only (its minor twin is harris-25, L5)
    ['k-sharm-72', 1, ['major', 'minor']],
    ['k-sharm-73', 2, ['major']],
    ['k-sharm-74', 2, ['major']],
    ['k-sharm-75', 3, ['major', 'minor']],
    ['k-sharm-76', 5, ['major']],
    ['k-sharm-77', 5, ['major']],
  ];
  const built = (g: 'major' | 'minor', t: number) => openKeyRungs(FAMS, 0, g, t, {}).built;
  it('each rung reads its path level', () => {
    for (const [id, lvl, rows] of CASES) {
      expect(contentTier(id), id).toBe(lvl);
      for (const g of rows) {
        const rs = ladderRungs(g, 'piano').filter((r) => r.id === id && !r.tag);
        expect(rs.length, `${id} ${g}`).toBeGreaterThan(0);
        for (const r of rs) expect(r.min, `${id} ${g}`).toBe(lvl);
      }
    }
    // the chord and its diminished (the Harris options of k-sharm-50) move with their step
    expect(ladderRungs('major', 'piano').find((r) => r.id === 'k-sharm-50' && r.tag === 'harris')?.min).toBe(4);
  });
  it('the key session builds each one at its level, never two levels early; the minor 6th / 6/9 on the minor rows', () => {
    for (const [id, lvl, rows] of CASES)
      for (const g of rows) {
        const at = built(g, lvl).filter((b) => b.rung.id === id && !b.rung.tag);
        expect(at.length, `${id} ${g} at L${lvl}`).toBeGreaterThan(0);
        if (lvl >= 2) expect(built(g, lvl - 2).some((b) => b.rung.id === id && !b.rung.tag), `${id} ${g} at L${lvl - 2}`).toBe(false);
        // the minor rows play the minor option (the tonic m6, m6/9), the major rows the major one
        if (id === 'k-sharm-72' || id === 'k-sharm-75') for (const b of at) for (const sp of b.lvl.specs) expect((sp as { option?: number }).option ?? 0, `${id} ${g}`).toBe(g === 'minor' ? 1 : 0);
      }
  }, 120000);
});

describe('BK4: every Harmony-ladder step has a rung', () => {
  it('every k-sharm step with a path level is on the key ladder (the scale lines k-sharm-1 / -2: the warm-up scale)', () => {
    const on = new Set(ROWS.flatMap((g) => [...ladderRungs(g, 'piano'), ...laterRungs(g, 'piano')].map((r) => r.id)));
    const missing = [...LEVELS.keys()].filter((id) => /^k-sharm-\d+$/.test(id) && contentTier(id) !== null && !on.has(id) && STEP_SUB[id] !== 'scales');
    expect(missing).toEqual([]);
    expect(['k-sharm-1', 'k-sharm-2'].every((id) => STEP_SUB[id] === 'scales')).toBe(true);
  });
});
