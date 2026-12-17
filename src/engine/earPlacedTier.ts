// The Ear level test under the progress model (docs/SPEC-PLACEMENT.md v3.13 §9.1, §9.2, §9.4, §9.6): the test's set
// ratings become a content tier per Ear area through one anchor table (`earTierAnchor`, the median path difficulty of
// the area's topic levels at each audited tier, made non-decreasing), the priors start each search one rung below what
// is known, and the re-test offer reads the internal ratings against the placed tier. Pure.

import { EAR_AXIS_SKILLS } from './areaMap';
import { EAR_AREA_IDS, earAreaMapRead, earAreaOfSkill, type EarArea } from './earAreas';
import { EAR_TIER } from '../content/earTier';
import { stepCatalogue } from './path';
import { PLACEMENT_EVIDENCE, rungAt, rungDifficulty } from './placement';
import type { SkillId } from './lesson';
import { isMeasured, isPrior, type PlacedRec } from './placedRec';

/** The Ear areas: the one Ear area map (earAreas.ts). */
export type EarAxis = EarArea;
export const EAR_AXES: readonly EarAxis[] = EAR_AREA_IDS;
/** The Ear area of a rating skill (the one map); undefined for skills of no Ear area (timbre, sung skills…). */
export const earAxisOf = earAreaOfSkill;

let ANCHORS: Map<EarAxis, Map<number, number>> | null = null;
function anchors(): Map<EarAxis, Map<number, number>> {
  if (ANCHORS) return ANCHORS;
  const diff = new Map<string, number>();
  for (const s of stepCatalogue()) if (s.kind === 'topic' && s.topic && s.level) diff.set(`${s.topic}:${s.level}`, s.difficulty);
  const by = new Map<EarAxis, Map<number, number[]>>();
  for (const [key, e] of Object.entries(EAR_TIER)) {
    const d = diff.get(key);
    if (d === undefined) continue;
    const a = e.area as EarAxis;
    if (!by.has(a)) by.set(a, new Map());
    const m = by.get(a)!;
    m.set(e.t, [...(m.get(e.t) ?? []), d]);
  }
  ANCHORS = new Map();
  for (const a of EAR_AXES) {
    const m = by.get(a);
    const out = new Map<number, number>();
    let below = -Infinity;
    for (const t of [...(m?.keys() ?? [])].sort((x, y) => x - y)) {
      const ds = m!.get(t)!.sort((x, y) => x - y);
      const med = ds[Math.floor((ds.length - 1) / 2)];
      below = Math.max(below, med);
      out.set(t, below);
    }
    ANCHORS.set(a, out);
  }
  return ANCHORS;
}

/** §9.1: the anchor rating of Ear tier t in an area; null on a tier without content. */
export const earTierAnchor = (area: EarAxis, t: number): number | null => anchors().get(area)?.get(t) ?? null;
/** The content-bearing tiers of an area, ascending. */
export const earTiers = (area: EarAxis): number[] => [...(anchors().get(area)?.keys() ?? [])].sort((a, b) => a - b);

/** §9.1: the highest content-bearing tier whose anchor is at or below the rating; null below every anchor. */
export function earTierOfRating(area: EarAxis, r: number): number | null {
  let best: number | null = null;
  for (const t of earTiers(area)) if (earTierAnchor(area, t)! <= r) best = t;
  return best;
}

/** The fields of a placement result (or a placement row's set item) the Ear placement reads. */
export interface EarSet {
  skill: string;
  rating: number;
  asked: number;
  derived: boolean;
}
/** §9.1: asked, not derived, never the tap-derived `timing`. */
const placesArea = (x: EarSet): boolean => x.asked > 0 && !x.derived && x.skill !== 'timing';

/** §9.1: the lower median of the area's placing skills' set ratings and the number of answers behind it. */
export function earAreaSetRating(results: readonly EarSet[], area: EarAxis): { r: number; answers: number } | null {
  const xs = results.filter((x) => placesArea(x) && earAxisOf(x.skill) === area);
  if (!xs.length) return null;
  const rs = xs.map((x) => x.rating).sort((a, b) => a - b);
  return { r: rs[Math.floor((rs.length - 1) / 2)], answers: xs.reduce((n, x) => n + x.asked, 0) };
}

/** §9.1: per Ear area with a placing skill, { t, steps } for SPEC-LEVEL-TEST §4.4's placedRecord; others NOT_TESTED. */
export function earPlacedTiers(results: readonly EarSet[]): Partial<Record<EarAxis, { t: number | null; steps: number }>> {
  const out: Partial<Record<EarAxis, { t: number | null; steps: number }>> = {};
  for (const a of EAR_AXES) {
    const s = earAreaSetRating(results, a);
    if (s) out[a] = { t: earTierOfRating(a, s.r), steps: s.answers };
  }
  return out;
}

/** A placement row's set items as `EarSet`s. Rows before this build carry no `asked`: `setN` ≥ follow reads as asked. */
export function earSetsOfRow(items: readonly { skill: string; set?: number; setN?: number; asked?: number }[]): EarSet[] {
  return items
    .filter((it) => typeof it.set === 'number')
    .map((it) => ({
      skill: it.skill,
      rating: it.set!,
      asked: it.asked ?? (it.setN === undefined || it.setN >= PLACEMENT_EVIDENCE.follow ? 1 : 0),
      derived: it.setN === PLACEMENT_EVIDENCE.derived,
    }));
}

/**
 * §9.1 / SPEC-LEVEL-TEST §4.4 for Ear: the records a finished Find my level writes (Ear tiers are already content
 * tiers, so no snap). Below every anchor: nothing on a first test, a prior removed, a measured record removed only from
 * ≥ 2 answers.
 */
export function earPlacedRecords(results: readonly EarSet[], prev: Partial<Record<string, PlacedRec>>, at: string): Record<string, PlacedRec> {
  const out: Record<string, PlacedRec> = {};
  // records stored under the six-area ids read as their area today (earAreas EAR_AREA_ALIAS)
  const was = earAreaMapRead(prev);
  for (const [a, r] of Object.entries(earPlacedTiers(results)) as [EarAxis, { t: number | null; steps: number }][]) {
    const before = was[a];
    const base = before ? { base: before.at } : {};
    const lowering = isMeasured(before) && (r.t === null || r.t < before.t);
    if (lowering && r.steps < 2) continue;
    if (r.t === null) {
      if (isPrior(before) || lowering) out[a] = { gone: true, src: 'test', at, ...base };
      continue;
    }
    out[a] = { t: r.t, src: 'test', at, ...base };
  }
  return out;
}

/**
 * §9.2: per skill of an Ear area, one rung below the highest known value: its measured rating; else the anchor of the
 * highest of the passed-round level, a measured placedTier and a seeded tier; only when all are absent, a prior record's
 * anchor, else "well" → T2. All absent: no prior.
 */
export function earPriors(i: {
  skills: readonly SkillId[];
  /** Measured internal ratings (evidence 'measured'). */
  ratings: Partial<Record<string, number>>;
  /** The Ear level per area (a passed round); null / absent = none. */
  level?: Partial<Record<string, number | null>>;
  placed: Partial<Record<string, PlacedRec>>;
  seeded?: Partial<Record<string, number>>;
  report?: 'new' | 'bit' | 'well' | null;
}): Partial<Record<SkillId, number>> {
  const out: Partial<Record<SkillId, number>> = {};
  // maps stored under the six-area ids read as their area today
  i = { ...i, placed: earAreaMapRead(i.placed), level: earAreaMapRead(i.level), seeded: earAreaMapRead(i.seeded) };
  for (const k of i.skills) {
    const a = earAxisOf(k);
    if (!a) continue;
    let known: number | null = typeof i.ratings[k] === 'number' ? i.ratings[k]! : null;
    const tiers = [i.level?.[a], isMeasured(i.placed[a]) ? i.placed[a]!.t : null, i.seeded?.[a]].filter((t): t is number => typeof t === 'number');
    const fromTier = tiers.length ? earTierAnchor(a, Math.max(...tiers)) ?? nearestAnchorBelow(a, Math.max(...tiers)) : null;
    if (fromTier !== null) known = Math.max(known ?? -Infinity, fromTier);
    if (known === null) {
      const pr = i.placed[a];
      const t = isPrior(pr) ? pr.t : i.report === 'well' ? 2 : null;
      if (t !== null) known = earTierAnchor(a, t) ?? nearestAnchorBelow(a, t);
    }
    if (known === null) continue;
    try {
      out[k] = rungDifficulty(k, Math.max(1, rungAt(k, known) - 1));
    } catch {
      /* a skill with no ladder */
    }
  }
  return out;
}
const nearestAnchorBelow = (a: EarAxis, t: number): number | null => {
  const ts = earTiers(a).filter((x) => x <= t);
  return ts.length ? earTierAnchor(a, ts[ts.length - 1]) : null;
};

/**
 * §9.4 `earPracticeTier`: `current` = the median of the area's skills' internal ratings over skills with ≥ minAnswers
 * practice answers since their last `set`; up = max(Ear level, the tier of current); down = the tier of current.
 */
export function earPracticeTier(area: EarAxis, i: { level: number | null; current: number | null }): { up: number | null; down: number | null } {
  const down = i.current === null ? null : earTierOfRating(area, i.current);
  const ups = [i.level, down].filter((t): t is number => typeof t === 'number');
  return { up: ups.length ? Math.max(...ups) : null, down };
}

/** The `current` rating of an area (§9.4): practice answers (no test, no set) since each skill's last `set`. */
export function earCurrentRating(area: EarAxis, events: readonly { skill: string; set?: number; test?: true; at: string }[], ratings: Partial<Record<string, number>>, minAnswers: number): number | null {
  const rs: number[] = [];
  for (const k of EAR_AXIS_SKILLS[area] ?? []) {
    const mine = events.filter((e) => e.skill === k);
    const lastSet = mine.filter((e) => typeof e.set === 'number').map((e) => e.at).sort().pop() ?? '';
    const n = mine.filter((e) => e.set === undefined && !e.test && e.at > lastSet).length;
    if (n >= minAnswers && typeof ratings[k] === 'number') rs.push(ratings[k]!);
  }
  if (!rs.length) return null;
  rs.sort((a, b) => a - b);
  return rs[Math.floor((rs.length - 1) / 2)];
}

/** §9.6: the old Ear placement as a `migrated` prior per area. */
export function migrateEarPlacedTier(sets: readonly EarSet[], at: string): Record<string, PlacedRec> {
  const out: Record<string, PlacedRec> = {};
  for (const [a, r] of Object.entries(earPlacedTiers(sets)) as [EarAxis, { t: number | null }][]) if (r.t !== null) out[a] = { t: r.t, src: 'migrated', at };
  return out;
}
