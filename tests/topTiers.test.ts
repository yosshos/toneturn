// docs/RESEARCH-TOP-TIERS.md v13 as tests: the §1.5 area guard (closed table, tempo rungs only on rows 4 / 7 / 9 and
// N15, exactly the listed mixed levels), the tonality row check (0 unresolved, 0 mismatches, the 4 fixed picks), mode
// views, the "on V" offsets, the cross-instrument check, the chart-tune walking offset, the catalogue floor rule, the
// per-tier counts of §4, the warm-up cell, the jazz early-opening cap, the cross-area Harris prerequisites, no style gate.

import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import type { Drill, ItemState } from '../src/engine/drills/types';
import { harrisPrereqOf, keyLadderPicks, prereqEstablished, keyWeekCoverage, openKeyRungs, rowAdmitsSpec, rungIdOf, rungReady, keyScaleOf, type LadderInst } from '../src/engine/drills/keyIndex';
import { areaOf, AREA_FAMILIES, instAreaOf, tempoRowsAllow, TEMPO_EXCEPTION_LEVELS } from '../src/engine/drills/ladderAreas';
import type { TopRung } from '../src/engine/drills/ladders';
import { LATER_MINS, openUntil, rungTiers, topRungs } from '../src/engine/drills/topLadder';
import { classifyOption, rowOfClass } from '../src/engine/drills/tonality';
import { perTierCounts, realCatalogues } from '../src/engine/measure/sim/realCatalogue';
import { STD_LADDER } from '../src/engine/drills/bassNiche2';
import { RETIRED_BASS_LEVELS, shownFamilies } from '../src/engine/drills/plan';
import * as guitarMod from '../src/engine/drills/guitar';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';

type Spec = LevelDef['specs'][number];
const INSTS: LadderInst[] = ['piano', 'guitar', 'bass'];
const ROWS = ['major', 'minor'] as const;
const FAMS: Record<LadderInst, FamilyDef[]> = { piano: families('piano'), guitar: families('guitar'), bass: families('bass') };
const levelOf = (inst: LadderInst, id: string): { fam: string; l: LevelDef } | undefined => {
  for (const f of FAMS[inst]) for (const l of f.levels) if (l.id === id) return { fam: f.id, l };
  return undefined;
};
const onRow = (r: TopRung, g: 'major' | 'minor') => r.rows === 'b' || (r.rows === 'M') === (g === 'major');
/** The specs a rung shows on a row: its pick, then the row filter (the build's own rule). */
const picked = (inst: LadderInst, r: TopRung, g: 'major' | 'minor'): Spec[] => {
  const e = levelOf(inst, r.id);
  if (!e) return [];
  return (r.pick ? e.l.specs.filter(r.pick) : e.l.specs).filter((sp) => (!r.pickAt || r.pickAt(sp, 8)) && rowAdmitsSpec(r, sp, g));
};
/** The tier an option opens at on its rung (a tier-dependent pick: the first tier that admits it). */
const opensAt = (r: TopRung, sp: Spec) => { if (!r.pickAt) return r.min; for (let t = r.min; t <= 8; t++) if (r.pickAt(sp, t)) return t; return 99; };
const sp_ = (sp: Spec) => sp as unknown as { kind: string; option?: number; scale?: string; minor?: boolean };
const cls = (fam: string, sp: Spec) => classifyOption(fam, sp as never).cls;
const VIEW_MODE = new Set(['aeolian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian']);

describe('§1.5 area guard', () => {
  it('every level of every table family: 0 unlisted family + kind + option triples', () => {
    const bad: string[] = [];
    let specs = 0;
    for (const inst of INSTS)
      for (const f of FAMS[inst]) {
        if (!AREA_FAMILIES.has(f.id)) continue;
        for (const l of f.levels)
          for (const sp of l.specs) {
            specs++;
            const s = sp_(sp);
            if (!areaOf(f.id, s.kind, s.option ?? 0, s.scale)) bad.push(`${l.id} ${s.kind}:${s.option ?? ''}`);
          }
      }
    expect(bad).toEqual([]);
    expect(specs).toBeGreaterThan(2500);
  });

  it('the mixed levels are exactly the split list and the "not rungs" list', () => {
    const mixed = new Set<string>();
    for (const inst of INSTS)
      for (const f of FAMS[inst]) {
        if (!AREA_FAMILIES.has(f.id)) continue;
        for (const l of f.levels) {
          const as = new Set(l.specs.map((sp) => { const s = sp_(sp); const a = areaOf(f.id, s.kind, s.option ?? 0, s.scale)!; return a === 'arp-nomax' ? 'arpeggios' : a; }));
          if (as.size > 1) mixed.add(l.id);
        }
      }
    expect([...mixed].sort()).toEqual(['k-sharm-32', 'g-harris-12', 'g-scales-21', 'b-scale-13', 'b-scale-6', 'scales-12', 'scales-33', 'scales-34', 'k-modes-8', 'k-modes-11', 'arpeggios-14', 'harris-12', 'g-legato-6'].sort());
  });

  it('every rung: its level exists, every picked option on every row is in one area (its own), tempo rungs only on rows 4 / 7 / 9 and N15', () => {
    const bad: string[] = [];
    for (const inst of INSTS)
      for (const r of topRungs(inst)) {
        const e = levelOf(inst, r.id);
        if (!e) { bad.push(`${inst} ${r.id}: no level`); continue; }
        let shown = 0;
        for (const g of ROWS) {
          if (!onRow(r, g)) continue;
          for (const sp of picked(inst, r, g)) {
            shown++;
            const s = sp_(sp);
            const a = areaOf(e.fam, s.kind, s.option ?? 0, s.scale);
            if (!a) { bad.push(`${inst} ${r.id} ${s.kind}: unlisted`); continue; }
            if (instAreaOf(inst, a) !== instAreaOf(inst, r.area)) bad.push(`${inst} ${rungIdOf(r)} ${s.kind}:${s.option ?? ''} is ${a}, rung says ${r.area}`);
            // speed-credit rungs (CALIBRATION-PIANO-GRADES §8.2) are never shown or built as key-ladder rungs: their nps span
            // only credits a fast take toward the next levels, so §1.5's shown-tempo-row rule does not apply to them
            if (!r.credit && (r.max !== undefined || r.steps) && !tempoRowsAllow(a) && !TEMPO_EXCEPTION_LEVELS.has(r.id)) bad.push(`${inst} ${rungIdOf(r)}: tempo rungs on ${a}`);
          }
        }
        if (!shown) bad.push(`${inst} ${rungIdOf(r)}: shows nothing on its rows`);
        if (r.max !== undefined && r.max < r.min) bad.push(`${inst} ${r.id}: max < min`);
        if (r.min < 0 || r.min > 8) bad.push(`${inst} ${r.id}: content tier ${r.min}`);
      }
    expect(bad).toEqual([]);
  });

  it('every rung builds from what the player is shown: no retired or hidden level, every rung non-empty on some row and key', () => {
    const shown: Record<LadderInst, FamilyDef[]> = { piano: FAMS.piano, guitar: shownFamilies({ instrument: 'guitar' }), bass: shownFamilies({ instrument: 'bass' }) };
    const bad: string[] = [];
    for (const inst of INSTS)
      for (const r of topRungs(inst)) {
        if (RETIRED_BASS_LEVELS.includes(r.id)) bad.push(`${inst} ${r.id}: retired`);
        if (r.credit) continue; // speed credit only: never built (the next test checks it never is)
        let ok = false;
        for (const g of ROWS) {
          if (!onRow(r, g) || ok) continue;
          const t = Math.max(r.min, 0);
          ok = openKeyRungs(shown[inst], 0, g, (r.until ?? r.max ?? t) >= 8 ? 8 : t, { instrument: inst, jazz: true }).built.some((b) => b.rung === undefined ? false : rungIdOf(b.rung) === rungIdOf(r) && b.rung.fam === r.fam);
        }
        if (!ok) bad.push(`${inst} ${rungIdOf(r)}: does not build`);
      }
    expect(bad).toEqual([]);
  });

  it('speed-credit rungs: piano only, on shown levels with nps spans, and never built as key-ladder rungs', () => {
    // (keyIndex's asRung spreads the TopRung, so a credit rung that slipped through would carry its flag into `built`)
    const credit = INSTS.flatMap((inst) => topRungs(inst).filter((r) => r.credit).map((r) => ({ inst, r })));
    expect(credit.length).toBeGreaterThan(0);
    const bad: string[] = [];
    for (const { inst, r } of credit) {
      if (inst !== 'piano') bad.push(`${inst} ${r.id}: credit rung off piano`);
      if (!levelOf(inst, r.id)) bad.push(`${inst} ${r.id}: no level`);
      if (r.max === undefined || r.max <= r.min) bad.push(`${inst} ${r.id}: no nps span`);
      for (const g of ROWS)
        for (const t of [r.min, r.max ?? r.min, 8])
          if (openKeyRungs(FAMS[inst], 0, g, t, { instrument: inst, jazz: true }).built.some((x) => (x.rung as { credit?: true } | undefined)?.credit)) bad.push(`${inst} ${r.id}: built at ${g} ${t}`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('g-harm-1: each scale opens with its scale (§4.2), never the Harris options 9–12', () => {
    const at = (g: 'major' | 'minor', t: number) => (openKeyRungs(FAMS.guitar, 0, g, t, { instrument: 'guitar' }).built.find((b) => b.rung.id === 'g-harm-1')?.lvl.specs ?? []).map((s) => sp_(s).option ?? 0).sort((a, b) => a - b);
    expect(at('major', 2)).toEqual([0]);
    expect(at('major', 4)).toEqual([0, 5]);
    expect(at('minor', 4)).toEqual([7]);
    expect(at('major', 5)).toEqual([0, 1, 4, 5]);
    expect(at('major', 6)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(at('minor', 6)).toEqual([7, 8]);
    expect(at('major', 8)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(at('minor', 3)).toEqual([]);
  });

  it('bass nps rungs only at the RSL tempo steps T2, T3, T5, T8 (never a span)', () => {
    for (const r of topRungs('bass')) {
      expect(r.max, r.id).toBeUndefined();
      for (const t of r.steps ?? []) expect([2, 3, 5, 8], r.id).toContain(t);
    }
  });

  it('a picked option never opens before its scale (the later-rung mins per instrument)', () => {
    const bad: string[] = [];
    for (const inst of INSTS)
      for (const r of topRungs(inst))
        for (const g of ROWS) {
          if (!onRow(r, g)) continue;
          const e = levelOf(inst, r.id)!;
          for (const sp of picked(inst, r, g)) {
            const c = cls(e.fam, sp);
            const m = c.startsWith('mode:') ? c.slice(5) : c === 'pminor' ? 'melodic' : null;
            if (m && (m !== 'aeolian' || r.pickAt) && opensAt(r, sp) < LATER_MINS[inst][m as keyof (typeof LATER_MINS)['piano']]) bad.push(`${inst} ${rungIdOf(r)} ${sp_(sp).kind}:${sp_(sp).option} (${c}) at T${r.min}`);
          }
        }
    expect(bad).toEqual([]);
    // g-harm-1 picks only option 0 (never the Harris options 9–12: line-jazz scales)
    const gh = topRungs('guitar').find((r) => r.id === 'g-harm-1')!;
    expect([...picked('guitar', gh, 'major'), ...picked('guitar', gh, 'minor')].map((s) => sp_(s).option).filter((o) => (o ?? 0) >= 9)).toEqual([]);
  });
});

describe('§1.5 tonality rows', () => {
  it('every option of every placed level classifies (0 unresolved), and the cross-instrument check holds', () => {
    const unresolved: string[] = [];
    const byKO = new Map<string, Map<string, string>>();
    const SHARED = /^(k-harrisline|g-harrisline|b-harrisline|g-hlfast|k-hlfast|b-hlfast|k-sharm|g-harm|g-harris|k-tpair|g-tpair|b-tpair)$/;
    for (const inst of INSTS)
      for (const id of new Set(topRungs(inst).map((r) => r.id))) {
        const e = levelOf(inst, id)!;
        for (const sp of e.l.specs) {
          const c = cls(e.fam, sp);
          if (rowOfClass(c) === 'unresolved') unresolved.push(`${id} ${sp_(sp).kind}:${sp_(sp).option ?? ''}`);
          if (SHARED.test(e.fam)) {
            const s = sp_(sp);
            const ko = `${s.kind.replace(/^[a-z-]+>/, '')}:${s.option ?? 0}${s.scale ? '/' + s.scale : ''}`;
            const m = byKO.get(ko) ?? new Map<string, string>();
            m.set(e.fam, c);
            byKO.set(ko, m);
          }
        }
      }
    expect(unresolved).toEqual([]);
    const disagree = [...byKO].filter(([, m]) => new Set(m.values()).size > 1).map(([k, m]) => `${k}: ${[...m].join(', ')}`);
    expect(disagree).toEqual([]);
  });

  it('0 row mismatches: every option a row shows fits it', () => {
    const bad: string[] = [];
    for (const inst of INSTS)
      for (const r of topRungs(inst)) {
        if (r.tag && (VIEW_MODE.has(r.tag) || r.tag === 'melodic' || r.tag === 'm6dim')) continue;
        const e = levelOf(inst, r.id)!;
        for (const g of ROWS) {
          if (!onRow(r, g)) continue;
          for (const sp of picked(inst, r, g)) {
            const row = rowOfClass(cls(e.fam, sp));
            if (row !== 'both' && row !== g) bad.push(`${inst} ${g} ${rungIdOf(r)} ${sp_(sp).kind}:${sp_(sp).option}`);
          }
        }
      }
    expect(bad).toEqual([]);
  });

  it('the 4 live minor-on-major picks are fixed: g-harris-1 options 2 / 3, g-harris-2 option 2, b-barry-1 option 1 sit on the minor rows only', () => {
    const shown = (inst: LadderInst, id: string, g: 'major' | 'minor') => openKeyRungs(FAMS[inst], 0, g, 8, { instrument: inst }).built.filter((b) => b.rung.id === id).flatMap((b) => b.lvl.specs.map((s) => sp_(s).option ?? 0));
    expect(shown('guitar', 'g-harris-1', 'major')).not.toContain(2);
    expect(shown('guitar', 'g-harris-1', 'major')).not.toContain(3);
    expect(shown('guitar', 'g-harris-1', 'minor')).toEqual(expect.arrayContaining([2, 3]));
    expect(shown('guitar', 'g-harris-2', 'major')).not.toContain(2);
    expect(shown('guitar', 'g-harris-2', 'minor')).toContain(2);
    expect(shown('bass', 'b-barry-1', 'major')).toEqual([0]);
    expect(shown('bass', 'b-barry-1', 'minor')).toEqual([1]);
  });

  it('mode views pick only their mode; melodic / m6dim views only minor options', () => {
    const bad: string[] = [];
    for (const inst of INSTS)
      for (const r of topRungs(inst)) {
        if (!r.tag) continue;
        const e = levelOf(inst, r.id)!;
        for (const g of ROWS) {
          if (!onRow(r, g)) continue;
          for (const sp of picked(inst, r, g)) {
            const { cls: c, title } = classifyOption(e.fam, sp as never);
            if (VIEW_MODE.has(r.tag)) {
              const ok = c === `mode:${r.tag}` || (r.tag === 'aeolian' && c === 'minor' && !/harmonic|melodic/i.test(title));
              if (!ok) bad.push(`${inst} ${rungIdOf(r)} ${sp_(sp).kind}:${sp_(sp).option} → ${c}`);
            } else if ((r.tag === 'melodic' || r.tag === 'm6dim') && c !== 'minor' && c !== 'pminor') bad.push(`${inst} ${rungIdOf(r)} → ${c}`);
          }
        }
      }
    expect(bad).toEqual([]);
  });

  it('"on V" rungs carry off: 7, and off: 7 only on rungs built on the dominant', () => {
    const onV = topRungs('piano').concat(topRungs('guitar'), topRungs('bass')).filter((r) => r.off === 7);
    expect(onV.map((r) => rungIdOf(r)).sort()).toEqual(['b-scale-9', 'g-scales-21', 'k-modes-3', 'onv:b-scale-13'].sort());
    for (const r of onV) expect(r.title?.en ?? '', r.id).toMatch(/on the V/);
    for (const inst of INSTS) for (const r of topRungs(inst)) if (/on the V\b/.test(r.title?.en ?? '')) expect(r.off, r.id).toBe(7);
    // g-harris-3 / -4 already render on V at key 0: no offset
    expect(topRungs('guitar').filter((r) => r.id === 'g-harris-3' || r.id === 'g-harris-4').every((r) => !r.off)).toBe(true);
  });
});

describe('chart-tune walking offset (the standards ladder b-std, which replaced the retired b-walk-11 / -13 / -14 / -18)', () => {
  it('every option renders in the row tonic (minor tunes from the row minor tonic), on its own row', () => {
    const bad: string[] = [];
    for (const g of ROWS)
      for (const root of [0, 2, 7, 10])
        for (const tier of [4, 7, 8]) {
          const { built } = openKeyRungs(FAMS.bass, root, g, tier, { instrument: 'bass' });
          for (const b of built.filter((x) => /^b-std-\d$/.test(x.rung.id)))
            for (let k = 0; k < b.lvl.specs.length; k++)
              for (const d of specDrills(b.lvl, k, 'fifths-up')) {
                const std = STD_LADDER[(sp_(b.lvl.specs[k]).option ?? 0) % STD_LADDER.length];
                // blues and modal tunes are neutral (both rows: the blues on the row tonic); a minor tune only on a minor row
                const c = rowOfClass(cls('b-std', b.lvl.specs[k]));
                if (!d.tonic || d.tonic.key !== root || (c !== 'both' && !!d.tonic.minor !== (g === 'minor')) || (std.minor && g !== 'minor')) bad.push(`${g} ${root} ${b.rung.id} ${std.id} → ${d.tonic?.key}${d.tonic?.minor ? 'm' : ''}`);
              }
        }
    expect(bad).toEqual([]);
  });
  it('the offset keeps the path item ids (the same cell, the same passes)', () => {
    const path = levelOf('bass', 'b-std-1')!.l;
    const { built } = openKeyRungs(FAMS.bass, 5, 'major', 7, { instrument: 'bass' });
    const b = built.find((x) => x.rung.id === 'b-std-1')!;
    const k = 0;
    const d = specDrills(b.lvl, k, 'fifths-up')[0];
    const std = STD_LADDER[sp_(b.lvl.specs[k]).option ?? 0];
    expect(path.keys).toContain((((5 - std.key) % 12) + 12) % 12); // the path level has that offset: the same item
    const offset = (((5 - std.key) % 12) + 12) % 12;
    const ref = specDrills({ ...path, specs: [b.lvl.specs[k]].map((s) => { const { stdKey: _x, ...rest } = s as Spec & { stdKey?: number }; return rest; }), keys: [offset] }, 0, 'fifths-up')[0];
    expect(d.itemId).toBe(ref.itemId);
  });
});

describe('§4 catalogue (realCatalogue, the harness input)', () => {
  // §4 table counts; bass scales T7 is 11, not 10: b-scale-13 is two rungs (Locrian + dim W–H on the row; the bebop
  // dominant on V with off 7), which §1.5's split requires — the plan's prop.ts counted one.
  // CALIBRATION-PIANO-GRADES (owner 2026-12-11, built 2026-12-12): the piano rows re-counted after the §5.2 step moves, the
  // apart scales split by motion, the nps spans one level up (Level N = Grade N) and five steps beyond Level 8
  const PLAN: Record<string, number[]> = {
    // SPEC-SCALE-SWITCHING §6.1 (P2): + block K's rows in the scales area (SW0 T2, SW1 / SW2 T3, SW4's pairs T4)
    // canon wave 1 (2026-12-07): scales + scales-7 / -28 (T2), -29 (T3), -9 (T5); harmony + cadences-6 (T2), the minor
    // k-cadlib-1 / -2 (T3), the three turnaround rungs, cadences-4, k-vl-5 (T4), k-cadlib-7 / -10 both rows (T5), the Harris
    // 3rds / triads ×4, k-cadlib-14 both rows, voicings-8, the Neapolitan, k-keys-7 (T6), the minor k-cadlib-17 / -20,
    // the augmented 6th, k-keys-8 (T7)
    // canon wave 2 (2026-12-07): harmony + the shells both rows (T3), open triads both rows (T4), the 7th-chord inversions block /
    // broken both rows, rootless A / B, quartal 3 (T5), the Harris 7th inversions, drop 2&4 both rows, quartal 4, two-hand A / B,
    // block 9ths both rows (T6); the minor borrowing rows k-sharm-20 + k-sixdim-3 (T6), k-sharm-21 / -22 / -23 / -24 / -25 / -38
    // minor (T7), the minor ii–V–i borrowing (T8); guitar harmony + g-harm-17 drop 2&4 on the major scale (T7)
    // canon wave 3 (2026-12-07): harmony + the minor perfect cadence (T0), the half cadence both rows (T2), the RCM L8
    // progression both rows (T4), the inverted V7 both rows, the Phrygian half cadence, the RCM L9–10 progression both rows
    // (T5), the major Neapolitan, the rule of the octave (T6), the major German 6th (T7). Canon wave 4: the approaches to
    // every degree, both rows — V7 shells / rootless and ii–V shells (T5), ii–V rootless, tritone ii–V and backdoor shells /
    // rootless (T6), the four in two hands (T7). Technique gaps 2026-12-07: the one-hand inversions, hand-over-hand and the
    // skip arpeggio (T4, nps rungs to T6 / T8), the inversions hands together (T6 / T7, to T8), both rows; the minor 6 from
    // the 5th of the V (line-jazz T6)
    // by-key rungs derived from the path level (SPEC-HARMONY-ORDER, owner 2026-12-18): harmony L1 + k-sharm-72 (both rows),
    // -65, -71; L2 + k-sharm-43, -44 (from T4), -66, -73, -74; L3 + k-sharm-75 (both rows); L4 + k-sharm-49, -50 (from T5),
    // the Harris options of -50 (from T6), -69, k-cadlib-17 both rows (from T7); L5 + k-sharm-76, -77, -67; L6 + k-sharm-68,
    // k-reharm-4 (from T8); independence k-indep-7 T3 → L1; line-jazz harris-1 T5 → L4
    // classical harmony gaps (owner 2026-12-19, topLadder cl()): cadences-17…28 on both rows add piano/harmony +5 at T6, +5 at T7, +9 at T8
    'piano/scales': [0, 1, 5, 6, 6, 5, 8, 7, 11], 'piano/arpeggios': [0, 0, 0, 2, 9, 9, 14, 16, 9], 'piano/harmony': [6, 6, 10, 19, 34, 32, 50, 39, 21], 'piano/independence': [0, 3, 4, 6, 4, 3, 4, 6, 5], 'piano/line-jazz': [0, 0, 0, 0, 1, 11, 14, 15, 28] /* canon wave 6: scales-38 (T6), scales-39 / -40 both rows (T7) */,
    'guitar/scales': [0, 2, 4, 6, 8, 12, 16, 17, 15], 'guitar/arpeggios': [0, 0, 2, 3, 5, 4, 3, 3, 5], 'guitar/harmony': [0, 0, 5, 5, 11, 9, 19, 14, 10], 'guitar/independence': [0, 2, 5, 3, 3, 3, 2, 3, 3], 'guitar/line-jazz': [0, 0, 0, 0, 0, 5, 5, 8, 14],
    'bass/scales': [5, 4, 8, 9, 5, 13, 10, 11, 13], 'bass/arpeggios': [4, 3, 5, 6, 5, 8, 5, 4, 8], 'bass/walking': [3, 3, 4, 3, 4, 4, 5, 5, 3],
  };
  const cats = INSTS.flatMap((i) => realCatalogues(i));
  it('the per-tier counts match §4', () => {
    expect(Object.fromEntries(cats.map((c) => [c.name, perTierCounts(c)]))).toEqual(PLAN);
  });
  // piano scales T1 holds 1 (the Aeolian from the 6th, scales-17): inherited and unchanged in §4 ("38 (T1, unchanged)"),
  // which §4's floor list leaves out; every tier the plan adds meets the floor.
  // piano line-jazz L4 holds 1: the 6th-diminished scale (harris-1), placed at L4 with locked hands by the owner's Harmony
  // order (SPEC-HARMONY-ORDER §5.2, 2026-12-18); the rest of the line ladder starts at L5.
  const INHERITED_LONE = new Set(['piano/scales T1', 'piano/line-jazz T4']);
  it('the floor rule: every non-empty tier >= 2, no lone 1-exercise bottom tier; the tiers below 3 are the listed ones', () => {
    const below3: string[] = [];
    for (const c of cats) {
      const n = perTierCounts(c);
      n.forEach((x, t) => {
        if (x === 0 || INHERITED_LONE.has(`${c.name} T${t}`)) return;
        expect(x, `${c.name} T${t}`).toBeGreaterThanOrEqual(2);
        if (x < 3) below3.push(`${c.name} T${t}`);
      });
    }
    // (AUDIT-KEY-SESSION-FLOW #5: the plain ii–V–I rungs, k-cadlib 27 at T2 and 28 / 29 at T3, lift piano/harmony T2 off the floor;
    // on the guitar g-cadlib 11 at T2, 12 at T3, 13 at T4, major and minor: guitar/harmony T2 3 → 5, T3 3 → 5, T4 9 → 11)
    // §4 lists the five plan tiers at the floor; guitar scales T1 and piano scales T2 (2 each) sit there too (§4's own
    // counts: the list omits them)
    // (CALIBRATION-PIANO-GRADES 2026-12-12: the §5.2 moves leave piano/harmony T1 the minor cadence pair and piano/arpeggios T3 two)
    // (SPEC-HARMONY-ORDER 2026-12-18: the written-voicing steps lift piano/harmony T1 to 6; k-indep-7 lifts piano/independence T1 to 3)
    expect(below3.sort()).toEqual(['guitar/arpeggios T2', 'guitar/independence T1', 'guitar/independence T6', 'guitar/scales T1', 'piano/arpeggios T3'].sort());
  });
  it('every area reaches T8; every exercise is core and in 12 keys', () => {
    for (const c of cats) {
      expect(perTierCounts(c).length, c.name).toBe(9);
      for (const e of c.exercises) {
        expect(e.available).toBe(true);
        expect(e.keys).toBe(12);
      }
    }
  });
});

describe('warm-up, jazz cap, prerequisites, style gate', () => {
  it('guitar and bass: the warm-up is a rung of its row at that tier (its cell counts), and coverage counts it', () => {
    for (const inst of ['guitar', 'bass'] as const)
      for (const g of ROWS)
        for (let t = inst === 'guitar' ? 1 : 0; t <= 8; t++) {
          const w = keyScaleOf(inst, g === 'minor', t)!;
          const { built } = openKeyRungs(FAMS[inst], 0, g, t, { instrument: inst });
          const hit = built.find((b) => b.warm);
          expect(hit?.rung.id, `${inst} ${g} T${t} ${w.id}`).toBe(w.id);
          const cov = keyWeekCoverage(FAMS[inst], 0, g, t, {}, { instrument: inst });
          // C24: the week counts only the rungs the gate keeps (a waiting cadence rung is never owed)
          expect(cov.open).toBe(built.filter((b) => (b.warm || !!rungReady(FAMS[inst], 0, g, inst, b, {}))).length);
          const picks = keyLadderPicks(FAMS[inst], 0, g, t, {}, { instrument: inst })!;
          expect(picks.chosenR.some((x) => x.rung.id === w.id && x.lvl.keys[0] === hit!.lvl.keys[0] && x.lvl.specs.length === hit!.lvl.specs.length && JSON.stringify(x.lvl.specs) === JSON.stringify(hit!.lvl.specs)), 'not played twice').toBe(false);
        }
  });

  // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): on the piano the sub-area stretch (gate + 1) replaces the jazz early opening for
  // every level; a jazz rung outside a jazz focus opens only at the gate itself (no stretch)
  it('piano: the jazz focus opens a jazz rung one level early (the stretch), never two; outside a jazz focus at its own level', () => {
    const ids = (t: number) => openKeyRungs(FAMS.piano, 0, 'major', t, { jazz: true, tracks: { tracks: ['jazz' as const], electives: [] }, items: {} }).built.map((b) => rungIdOf(b.rung));
    expect(ids(3)).toContain('harris-1'); // L4 jazz rung (SPEC-HARMONY-ORDER §5.2) at gate 3 (+1)
    expect(ids(2)).not.toContain('harris-1'); // never + 2
    expect(ids(4)).not.toContain('harris-26'); // L6 at gate 5 (+1), not 4
    expect(ids(5)).toContain('harris-26');
    expect(ids(6)).not.toContain('k-hlfast-1');
    expect(ids(7)).toContain('k-hlfast-1');
    const plain = (t: number) => openKeyRungs(FAMS.piano, 0, 'major', t, {}).built.map((b) => rungIdOf(b.rung));
    expect(plain(3)).not.toContain('harris-1');
    expect(plain(4)).toContain('harris-1');
  });

  it('the Harris harmonisation waits for its scale (planner skip, never a lock: the rung stays open)', () => {
    const { built } = openKeyRungs(FAMS.piano, 0, 'major', 6, {});
    const h = built.find((b) => rungIdOf(b.rung) === 'harris:k-sharm-12')!;
    expect(h).toBeTruthy();
    expect(h.lvl.specs.some((sp) => harrisPrereqOf('piano', h.rung, sp))).toBe(true);
    const picks = keyLadderPicks(FAMS.piano, 0, 'major', 6, {}, { rungs: 99 })!;
    expect(picks.chosenR.some((x) => rungIdOf(x.rung) === 'harris:k-sharm-12')).toBe(false);
    const gp = openKeyRungs(FAMS.guitar, 0, 'major', 6, { instrument: 'guitar' }).built.find((b) => b.rung.id === 'g-harris-2');
    expect(gp && harrisPrereqOf('guitar', gp.rung, gp.lvl.specs[0])).toBeTruthy();
  });

  // TODO(SPEC-HOLISTIC-2 step 1): pins the stand-in for `established` (keyIndex.ts prereqEstablished, used for
  // harrisPrereqOf): "every item of the scale rung closed in this key". Step 1 replaces it; update this test then.
  it('Harris prerequisite: current approximation (every item of the scale rung closed in this key)', () => {
    const harris1 = levelOf('piano', 'harris-1')!.l;
    const drillsIn = (root: number) => harris1.specs.flatMap((_, k) => specDrills({ ...harris1, keys: [root] }, k, 'fifths-up'));
    const closed = (d: Drill, root: number, share = 1): ItemState => {
      const bpm = Math.ceil(itemTargetBpm(d) * share);
      return { itemId: d.itemId, family: d.spec.family, key: root, hands: 'R', cleanBpm: bpm, goalBpm: bpm, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: '2026-11-02T10:00:00Z', history: [], passLog: ['2026-11-01T10:00:00Z', '2026-11-01T11:00:00Z', '2026-11-02T10:00:00Z'].map((at) => ({ at, bpm })) };
    };
    const itemsOf = (ds: Drill[], root: number, share = 1) => Object.fromEntries(ds.map((d) => [d.itemId, closed(d, root, share)]));
    // k-sharm-12 option 9 (the 6th-dim harmonisation) waits for harris-1 (the 6th-dim scale)
    const rung = openKeyRungs(FAMS.piano, 0, 'major', 6, {}).built.find((b) => rungIdOf(b.rung) === 'harris:k-sharm-12')!.rung;
    const p = harrisPrereqOf('piano', rung, { family: 'k-sharm', kind: 'k-sharm', hands: 'R', option: 9 } as unknown as Spec)!;
    expect(p).toEqual({ fam: 'harris', id: 'harris-1' });
    const est = (items: Record<string, ItemState>) => prereqEstablished(FAMS.piano, 0, p, items);
    const inC = drillsIn(0);
    expect(inC.length).toBeGreaterThan(0);
    // every item of harris-1 closed in C: established (option 9 may be served)
    expect(est(itemsOf(inC, 0))).toBe(true);
    // one item never played: not yet (the planner skips option 9)
    expect(est(itemsOf(inC.slice(1), 0))).toBe(false);
    // every item played, but clean only at 90% of its target (below the pass band, not closed): not yet
    expect(est(itemsOf(inC, 0, 0.9))).toBe(false);
    // closed in another key (G) only: not yet in C (per key, no transfer)
    expect(est(itemsOf(drillsIn(7), 7))).toBe(false);
  });

  it('no style locks: the dead guitarLevelShown / guitarStyleMatch are gone; §4 items are all core', () => {
    expect('guitarLevelShown' in guitarMod).toBe(false);
    expect('guitarStyleMatch' in guitarMod).toBe(false);
  });

  it('rungs open at their content tier and close only above their span', () => {
    for (const inst of INSTS)
      for (const r of topRungs(inst)) {
        const u = openUntil(r);
        expect(rungTiers(r)[0]).toBe(r.min);
        if (u !== undefined) expect(u, r.id).toBeGreaterThanOrEqual(r.min);
      }
  });
});
