// The Drills-menu target of a piano scale-like level = the key-ladder rung target at the level's content tier
// (docs/CALIBRATION-PIANO-GRADES.md §5.1 item 6, the no-two-layers rule; owner 2026-12-11: Level N = ABRSM Grade N).
//
// One speed table (tierBounds.ts PIANO_GRADE_NPS) feeds both the key ladder (stages.ts rungTargetNps) and, through this
// pass, the levels of the Drills menu: a scale / arpeggio / five-finger level never targets more than its own
// level's grade speed (× 0.78 for arpeggios). A level whose target is already at or below it keeps its target (harder
// material at a lower speed stays as written); a level with no stated speed takes its level's speed instead of
// start × 1.25 (Touch on a scale, `control`: capped only). The start is then at most 0.8 of the target (≥ ♩30), so every capped item keeps a ladder to climb.
// Hanon as printed (fingers-6, 15–18; owner 2026-12-18) is not capped: its target is Hanon's own ladder at the level's tier
// (hanon.ts HANON_TIER_BPM, ♩60 at Level 2 … ♩108 at Level 8, 16ths), its start 0.8 of that.
//
// The content tier comes from contentTier.ts (`contentTierOf`), which reads the catalogue — so the pass reads a cached
// copy of those tiers, PIANO_SPEED_TIER below, and tests/gradeSpeeds.test.ts fails the moment it differs from
// contentTierOf (regenerate with `UPDATE_SPEED_TIER=1 npx vitest run tests/gradeSpeeds.test.ts`). Pure.

import type { DrillSpec } from './types';
import type { FamilyDef, LevelDef } from './generate';
import { ARPEGGIO_FACTOR, PIANO_GRADE_NPS } from './tierBounds';
import { capStartNps, CAP_START_SHARE as START_SHARE } from '../tempo/start';
import { hanonTierBpm, isHanonLevel } from './hanon';

/** The piano families whose levels are capped (the scale-like technique families). */
export const SPEED_CAP_FAMILIES: ReadonlySet<string> = new Set(['scales', 'arpeggios', 'fingers', 'control', 'k-modes', 'k-mmhm']);
/** The start of a capped level as a share of its target: the tempo engine's (tempo/start.ts CAP_START_SHARE). */
export { CAP_START_SHARE } from '../tempo/start';
/** The slowest start a capped item gets (tempoRule.ts MIN_BPM). */
const CAP_MIN_BPM = 30;
/** The control levels' default target (the scale generator's ♩60 start × 1.25, in 8ths). */
const CONTROL_DEFAULT_NPS = 2.5;

const r2 = (x: number) => Math.round(x * 100) / 100;
/** A spec whose material is scale-like for the speed table: scales, five-finger, Hanon, arpeggios / broken chords, modes. */
export function cappedSpec(fam: string, sp: Pick<DrillSpec, 'kind' | 'target'>): boolean {
  if (sp.target !== undefined) return false;
  if (fam === 'k-modes' || fam === 'k-mmhm') return true;
  const k = String(sp.kind);
  return k === 'scale' || k === 'five' || k.startsWith('hanon') || (fam === 'arpeggios' && /^(arp-|broken)/.test(k));
}
/** The level's speed-table factor: every spec an arpeggio → the piano arpeggio factor, else 1. */
const factorOf = (fam: string, l: LevelDef): number => (fam === 'arpeggios' && l.specs.every((s) => /^(arp-|broken)/.test(String(s.kind))) ? ARPEGGIO_FACTOR.piano : 1);

/** The grade speed (notes per second) a capped level may target at most, or null when the level is not capped. */
export function levelGradeCap(fam: string, l: LevelDef): number | null {
  if (!SPEED_CAP_FAMILIES.has(fam) || l.tempo || isHanonLevel(fam, l)) return null;
  const t = PIANO_SPEED_TIER[l.id];
  if (t === undefined || t < 0 || t > 8) return null;
  if (!l.specs.length || !l.specs.every((s) => cappedSpec(fam, s))) return null;
  return r2(PIANO_GRADE_NPS[t] * factorOf(fam, l));
}

/**
 * The pass over the piano catalogue (generate.ts buildCatalog): each capped level's nps range brought to its level's
 * grade speed. It runs while the catalogue's modules are still loading, so it generates nothing and reads only the
 * level data: a level with a stated range keeps it when its target is at or under the cap; a level with no stated
 * speed takes its level's speed (the doc's rule, not start × 1.25). Each spec's start tempo is set in its own note
 * value (`perBeat`, else 8ths — generate.ts L()'s rule).
 */
export function applyGradeSpeeds(fams: FamilyDef[]): FamilyDef[] {
  return fams.map((f) => {
    if (!SPEED_CAP_FAMILIES.has(f.id)) return f;
    let changed = false;
    const levels = f.levels.map((l) => {
      // Hanon as printed: the target is Hanon's ladder at the level's tier (16ths), the start 0.8 of it — the level's
      // stated range (♩ start → target, shown on its card), its nps the same speeds
      if (isHanonLevel(f.id, l) && PIANO_SPEED_TIER[l.id] !== undefined) {
        const target = hanonTierBpm(PIANO_SPEED_TIER[l.id]);
        const start = Math.round(target * START_SHARE);
        changed = true;
        return { ...l, nps: [r2((start * 4) / 60), r2((target * 4) / 60)] as [number, number], tempo: [start, target] as [number, number], specs: l.specs.map((s) => ({ ...s, tempo: start })) };
      }
      const top = levelGradeCap(f.id, l);
      if (top === null || (l.nps && l.nps[1] <= top + 0.005)) return l;
      // Touch on a scale (control): the scale is the vehicle, so its speed is only ever capped, never raised — its levels
      // have no stated range and play the scale generator's default ladder (♩60 → ♩75 in 8ths = 2.5 n/s)
      if (f.id === 'control' && !l.nps && top >= CONTROL_DEFAULT_NPS) return l;
      const start = capStartNps(l.nps ? l.nps[0] : undefined, top);
      changed = true;
      return {
        ...l,
        nps: [start, top] as [number, number],
        specs: l.specs.map((s) => {
          const npb = (s as { perBeat?: number }).perBeat ?? 2;
          return { ...s, tempo: Math.max(CAP_MIN_BPM, Math.min(Math.round((top * 60) / npb) - 1, Math.round((start * 60) / npb))) };
        }),
      };
    });
    return changed ? { ...f, levels } : f;
  });
}

/** The content tier (contentTier.ts) of every level of SPEED_CAP_FAMILIES — a cached copy, test-checked. */
export const PIANO_SPEED_TIER: Readonly<Record<string, number>> = {
  'scales-1': 0,
  'scales-2': 0,
  'scales-3': 2,
  'scales-4': 2,
  'scales-5': 2,
  'scales-6': 2,
  'scales-7': 2,
  'scales-8': 7,
  'scales-9': 5,
  'scales-10': 6,
  'scales-11': 3,
  'scales-12': 7,
  'scales-13': 7,
  'scales-14': 6,
  'scales-15': 2,
  'scales-16': 2,
  'scales-17': 1,
  'scales-18': 2,
  'scales-19': 3,
  'scales-20': 3,
  'scales-21': 4,
  'scales-22': 4,
  'scales-23': 5,
  'scales-24': 5,
  'scales-25': 6,
  'scales-26': 5,
  'scales-27': 6,
  'scales-28': 2,
  'scales-29': 3,
  'scales-30': 5,
  'scales-31': 6,
  'scales-32': 6,
  'scales-33': 6,
  'scales-34': 6,
  'scales-35': 7,
  'scales-36': 6,
  'scales-37': 2,
  'scales-38': 6,
  'scales-39': 7,
  'scales-40': 7,
  'arpeggios-1': 0,
  'arpeggios-2': 4,
  'arpeggios-3': 3,
  'arpeggios-4': 6,
  'arpeggios-5': 5,
  'arpeggios-6': 6,
  'arpeggios-7': 4,
  'arpeggios-8': 3,
  'arpeggios-9': 4,
  'arpeggios-10': 7,
  'arpeggios-11': 6,
  'arpeggios-12': 4,
  'arpeggios-13': 8,
  'arpeggios-14': 5,
  'arpeggios-15': 7,
  'arpeggios-16': 6,
  'arpeggios-17': 8,
  'arpeggios-18': 6,
  'arpeggios-19': 7,
  'arpeggios-20': 4,
  'arpeggios-21': 4,
  'arpeggios-22': 1,
  'arpeggios-23': 2,
  'fingers-1': 0,
  'fingers-2': 0,
  'fingers-3': 1,
  'fingers-4': 2,
  'fingers-5': 2,
  'fingers-6': 2,
  'fingers-7': 3,
  'fingers-8': 4,
  'fingers-9': 5,
  'fingers-10': 6,
  'fingers-11': 6,
  'fingers-12': 7,
  'fingers-13': 7,
  'fingers-14': 8,
  'fingers-15': 2,
  'fingers-16': 4,
  'fingers-17': 5,
  'fingers-18': 6,
  'control-1': 5,
  'control-2': 5,
  'control-3': 2,
  'control-4': 5,
  'control-5': 2,
  'control-6': 3,
  'control-7': 4,
  'control-8': 3,
  'control-9': 6,
  'control-10': 2,
  'control-11': 0,
  'control-12': 2,
  'control-13': 6,
  'control-14': 3,
  'control-15': 4,
  'control-16': 5,
  'control-17': 0,
  'control-18': 4,
  'control-19': 0,
  'control-20': 1,
  'control-21': 7,
  'control-28': 1,
  'control-29': 2,
  'control-30': 3,
  'k-modes-1': 3,
  'k-modes-2': 3,
  'k-modes-3': 5,
  'k-modes-4': 6,
  'k-modes-5': 8,
  'k-modes-6': 8,
  'k-modes-7': 8,
  'k-modes-8': 8,
  'k-modes-9': 8,
  'k-modes-10': 8,
  'k-modes-11': 8,
  'k-mmhm-1': 8,
  'k-mmhm-2': 8,
  'k-mmhm-3': 8,
  'k-mmhm-4': 8,
  'k-mmhm-5': 8,
  'k-mmhm-6': 8,
  'k-mmhm-7': 8,
  'k-mmhm-8': 8,
  'k-mmhm-9': 8,
  'k-mmhm-10': 8,
  'k-mmhm-11': 8,
  'k-mmhm-12': 8,
  'k-mmhm-13': 8,
  'k-mmhm-14': 8,
  'k-mmhm-15': 8,
  'k-mmhm-16': 8,
  'k-mmhm-17': 8,
  'k-mmhm-18': 8,
  'k-mmhm-19': 8,
  'k-mmhm-20': 8,
  'k-mmhm-21': 8,
  'k-mmhm-22': 8,
  'k-mmhm-23': 8,
  'k-mmhm-24': 8,
  'k-mmhm-25': 8,
  'k-mmhm-26': 8,
};
