// The key ladders' readers: an instrument's rungs (ladders.ts holds the tables), the level each opens at, the tiers it counts at. No table
// here.

import type { TierInst } from './tierBounds';
import { overrideOf } from '../tierOverride';
import { familyStored, mapInstruments } from '../registry/owner';
import { LADDERS, PATH_LEVEL, TOP_RUNG, type KeyLadder, type TopMode, type TopRung } from './ladders';

/** Every rung of an instrument's §4 tables (both rows), in teaching order: area by area, the tier order inside. */
export function topRungs(inst: TierInst): TopRung[] {
  const rs = writtenRungs(inst).map((r) => (r.min === PATH_LEVEL ? { ...r, min: rungLevel(r, inst) } : r));
  return ladderFor(inst)?.after?.(rs) ?? rs;
}

/** The §4 tables as written: a step a spec places carries PATH_LEVEL (tests/byKeyRungs.test.ts reads this form). */
export const writtenRungs = (inst: TierInst): TopRung[] => ladderFor(inst)?.written() ?? [];

let ladderOwners: Map<string | null, KeyLadder> | null = null;
/** An instrument's key ladder, or null (nothing written for it yet: an empty key session, never another instrument's). */
const ladderFor = (inst: string): KeyLadder | null => (ladderOwners ??= new Map(LADDERS.map((l) => [familyStored(l.written()[0].fam), l]))).get(inst) ?? null;

/**
 * The one derivation (owner 2026-12-18): a rung of a step whose level a spec sets opens at that level — the step's path
 * level (`contentTier`, step 1: tierOverride.ts) — and a mode view (the Aeolian, melodic minor, a mode from the root) no
 * earlier than its row opens (LATER_MINS). The ladder's tiers are Levels 0–8: a Beyond-Level-8 step (diploma content,
 * playable, never counted) sits on the top rung.
 */
export function rungLevel(r: Pick<TopRung, 'id' | 'mode'>, inst: TierInst): number {
  const o = overrideOf(r.id);
  if (!o) throw new Error(`topLadder: ${r.id} writes PATH_LEVEL but no spec sets its level (tierOverride.ts)`);
  const t = Math.min(o.t, TOP_RUNG);
  return r.mode ? Math.max(t, LATER_MINS[inst][r.mode]) : t;
}

/**
 * The later rungs' mins per instrument (§7; registry `keySession.modesFrom`): piano unchanged (Aeolian T1, melodic and modes T4, Phrygian / Locrian T5);
 * guitar and bass by their syllabi — Dorian / Mixolydian G6 → T5, Lydian / Phrygian / melodic minor G7 → T6, Locrian
 * G8 → T7; the guitar Aeolian T4 (ABRSM G5); the bass major-row Aeolian is a view of the minor row's natural minor (T1).
 */
export const LATER_MINS = mapInstruments('inLadderInst', (p): Record<TopMode, number> => p.keySession!.modesFrom);

/** The open limit of a rung: `until`, else the top of its nps span, else none. */
export const openUntil = (r: Pick<TopRung, 'until' | 'max' | 'steps'>): number | undefined => r.until ?? r.max ?? (r.steps?.length ? Math.max(...r.steps) : undefined);
/** The tiers a rung counts at (one exercise each): its home tier, then its nps rungs (`max` span or bass `steps`). */
export const rungTiers = (r: Pick<TopRung, 'min' | 'max' | 'steps'>): number[] => (r.steps ? [r.min, ...r.steps.filter((t) => t > r.min)] : r.max !== undefined ? Array.from({ length: r.max - r.min + 1 }, (_, i) => r.min + i) : [r.min]);
