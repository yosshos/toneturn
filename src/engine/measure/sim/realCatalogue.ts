// Area catalogues derived from the real key ladders (src/engine/drills/topLadder.ts, the §4 tables of
// docs/RESEARCH-TOP-TIERS.md v13), for SPEC-HOLISTIC-2 §9.1 "calendar time per tier per area from the real catalogue".
// Pure (reads only static ladder definitions).
//
// Areas come from the §1.5 table (family + kind + option, ladderAreas.ts), never the old code block: piano and guitar
// scales / arpeggios / harmony / independence / line-jazz; bass (v15 §1.10) scales (the Harris scale language included),
// arpeggios / chord tones (degree sequences included), walking / groove. Exercise identity = the rung's cell: one rung on
// both rows is one exercise (v15 §1.7), a rung on one row carries its row ('major:' / 'minor:'). A rung with nps rungs
// counts one exercise per tier of its span (`max`) or, on bass, at its RSL steps only (T2, T3, T5, T8). The warm-up cell
// is its rung, so it counts. Mode views of another row's cell (the bass major-row Aeolian) are not counted twice. Blocks
// C, G (licks: memorised material, coverage only), H (style rungs, player-dependent) and R (by ear) are left out. Every
// §4 item is core (RESEARCH-TOP-TIERS §1.3): available to every learner.

import { rungIdOf, type LadderInst } from '../../drills/keyIndex';
import { RETIRED_BASS_LEVELS } from '../../drills/plan';
import { instAreaOf } from '../../drills/ladderAreas';
import { rungTiers, topRungs } from '../../drills/topLadder';
import type { AreaCatalogue } from './catalogue';
import type { Exercise } from './rank';

/** The areas of an instrument, in report order. */
export const AREAS_OF: Record<LadderInst, string[]> = {
  piano: ['scales', 'arpeggios', 'harmony', 'independence', 'line-jazz'],
  guitar: ['scales', 'arpeggios', 'harmony', 'independence', 'line-jazz'],
  bass: ['scales', 'arpeggios', 'walking'],
};

/**
 * Fixed-tempo areas (SPEC-HOLISTIC-2 §1.2, §1.6, §1.7a; RESEARCH-TOP-TIERS §1.5 "harmony / voicing: never" tempo-gated):
 * harmony / voicing climbs by content only. The other areas are tempo areas (scales and arpeggios by nps rungs; line-jazz,
 * independence and bass walking / chord tones with tempo as a sub-band climbed inside the tier, the harness's tempo model).
 */
export const FIXED_TEMPO_AREAS = new Set(['harmony']);

/** `allTempo`: score every area as a tempo area (the v17 build, which scored harmony against the spec; round 19 #4). */
export function realCatalogues(inst: LadderInst, allTempo = false): AreaCatalogue[] {
  const by = new Map<string, Map<string, Exercise>>(AREAS_OF[inst].map((a) => [a, new Map<string, Exercise>()]));
  for (const r of topRungs(inst)) {
    // only what builds: a view is counted in its own row; a retired level never builds (its rung would be empty)
    if (r.view || r.credit || RETIRED_BASS_LEVELS.includes(r.id)) continue;
    const area = instAreaOf(inst, r.area);
    const m = by.get(area);
    if (!m) continue;
    const cell = `${r.rows === 'M' ? 'major:' : r.rows === 'm' ? 'minor:' : ''}${rungIdOf(r)}`;
    const tiers = rungTiers(r);
    for (const t of tiers) {
      const id = `${cell}${tiers.length > 1 ? `@T${t}` : ''}`;
      m.set(id, { id, tier: t, keys: 12, available: true });
    }
  }
  return [...by.entries()].map(([area, m]) => ({ name: `${inst}/${area}`, exercises: [...m.values()], tempo: allTempo || !FIXED_TEMPO_AREAS.has(area) }));
}

/** Exercises per tier, for the report. */
export const perTierCounts = (c: AreaCatalogue): number[] => {
  const top = Math.max(0, ...c.exercises.map((e) => e.tier));
  const out = Array.from({ length: top + 1 }, () => 0);
  for (const e of c.exercises) if (e.available) out[e.tier]++;
  return out;
};
