// The Path as a level ladder (docs/SPEC-PROGRESS-MODEL.md v12.18 §5, §6.6; phase 4 data model). Pure.
//
// The Path keeps its units and steps; what changes is where they sit (one section per level, by content tier) and how a
// step's status is read. Tiers come from the caller's resolver (`contentTierOf` for technique, `EAR_TIER` for Ear, the
// level a concept introduces for the rest), so the ladder does not wait for the SM tier audit.
//
// API (consumed by Path.tsx in the UI pass):
//   • `unitLevel(unit, tierOf)`: a unit's section = the highest content tier of its steps (units never straddle sections).
//   • `levelSections(input)`: sections 0 … top with their units, markers (one per counted area at its level, hollow at the
//     placed section), past (below the lowest counted level: "done", folded), current, ahead, and one fold for the rest
//     ("Levels 5 to 8 · open on the way").
//   • `sectionHeader(section, ctx)`: the owner-P7 header facts ("Level 3 · ≈ ABRSM 4 · 3 units left", the k = 0 lines).
//   • `pathStepStatus(facts)`: the §5.1 order — closed, ✓ kept (everTicked), the Ear quick-check ✓, Placed (hollow), then
//     the normal rules on the 3-star scale (new · learning · near · closed), with the per-kind closing rules (Z9).
//   • `topicSecured(facts)`: the spaced-accuracy `secured` of topic steps (m9).
//   • `sealState(unit)`: the one seal rule (§5.3) — required steps closed or done for the seal, plus the checkpoint — and
//     how many steps remain ("One more step and unit … is sealed").
//   • `earCheckpointMet(…)`: the Ear unit checkpoint = the main area's promotion round at the unit's section level.

export const PATH_STARS_MAX = 3;

export type StepKind = 'concept' | 'topic' | 'technique' | 'game' | 'bonus' | 'checkpoint' | 'lick' | 'transcription' | 'repertoire' | 'vocal';

export interface LadderStep {
  id: string;
  kind: StepKind;
  /** The area (axis id) the step's content belongs to. */
  area?: string;
}
export interface LadderUnit {
  id: string;
  steps: LadderStep[];
}

/** The unit's section: the highest content tier among its steps (steps with no tier are ignored; none at all → 0). */
export function unitLevel(unit: LadderUnit, tierOf: (s: LadderStep) => number | null): number {
  let lv = -1;
  for (const s of unit.steps) {
    const t = tierOf(s);
    if (t !== null && t > lv) lv = t;
  }
  return Math.max(0, lv);
}

export interface LadderArea {
  area: string;
  level: number | null;
  placed: number | null;
  counted: boolean;
}
export interface LadderMarker {
  area: string;
  /** Hollow = the placed section ("Placed"), solid = the reached level ("Here: …"). */
  hollow: boolean;
}
export type SectionState = 'past' | 'current' | 'ahead';
export interface LadderSection {
  level: number;
  units: string[];
  markers: LadderMarker[];
  state: SectionState;
  /** Folded: past sections, and every section above the working range (rendered as one fold line). */
  folded: boolean;
}
export interface LadderView {
  sections: LadderSection[];
  /** "Levels {from} to {to} · open on the way"; null when nothing is folded above. */
  foldAbove: { from: number; to: number } | null;
}

/**
 * §5.0: sections are Levels 0 … top; units sit in one section; one marker per counted area at its level (hollow at its
 * placed section when the placement is above the level); a section below the lowest counted area's level is past ("done",
 * folded); the sections above the working range fold into one line. The working range runs to one above the highest
 * marker (the next level is visible, the rest opens on the way).
 */
export function levelSections(i: { top: number; units: LadderUnit[]; tierOf: (s: LadderStep) => number | null; areas: LadderArea[] }): LadderView {
  const byLevel = new Map<number, string[]>();
  for (const u of i.units) {
    const lv = Math.min(i.top, unitLevel(u, i.tierOf));
    byLevel.set(lv, [...(byLevel.get(lv) ?? []), u.id]);
  }
  const counted = i.areas.filter((a) => a.counted);
  const reached = counted.map((a) => a.level).filter((l): l is number => l !== null);
  const low = counted.length && reached.length === counted.length ? Math.min(...reached) : -1;
  const marks = counted.flatMap((a) => [a.level ?? -1, a.placed !== null && (a.level === null || a.placed > a.level) ? a.placed : -1]);
  const high = Math.max(0, ...marks);
  const workTop = Math.min(i.top, high + 1);
  const sections: LadderSection[] = [];
  for (let lv = 0; lv <= i.top; lv++) {
    const markers: LadderMarker[] = [];
    for (const a of counted) {
      if (a.level === lv) markers.push({ area: a.area, hollow: false });
      else if (a.placed === lv && (a.level === null || a.placed > a.level)) markers.push({ area: a.area, hollow: true });
    }
    const state: SectionState = lv < low ? 'past' : lv <= workTop ? 'current' : 'ahead';
    sections.push({ level: lv, units: byLevel.get(lv) ?? [], markers, state, folded: state !== 'current' });
  }
  return { sections, foldAbove: workTop < i.top ? { from: workTop + 1, to: i.top } : null };
}

export interface SectionHeader {
  level: number;
  unitsLeft: number;
  /** k = 0 with the level not yet reached: Ear "a short check is next"; instrument "{n} exercises to Level {level + 1}". */
  allSealed: { ear: boolean; exercisesToNext: number | null } | null;
}

/** §6.6 / owner P7: "Level N · ≈ ABRSM M · k units left", never "0 units left"; no percentage. */
export function sectionHeader(s: LadderSection, ctx: { sealed: ReadonlySet<string>; ear: boolean; levelReached: boolean; exercisesToNext?: number | null }): SectionHeader {
  const unitsLeft = s.units.filter((u) => !ctx.sealed.has(u)).length;
  const allSealed = unitsLeft === 0 && s.units.length > 0 && !ctx.levelReached ? { ear: ctx.ear, exercisesToNext: ctx.ear ? null : (ctx.exercisesToNext ?? null) } : null;
  return { level: s.level, unitsLeft, allSealed };
}

// ---------------------------------------------------------------------------------------------------------------------
// Step status (§5.1)

export type PathStatus = 'new' | 'learning' | 'near' | 'closed' | 'introduced' | 'known' | 'placed';

export interface StepFacts {
  kind: StepKind;
  opened: boolean;
  /** 0–3 (the Path scale; literal 4 / 5 retired). */
  stars: number;
  secured: boolean;
  /** The step's content tier and the area's shown level (closed once level ≥ tier). */
  tier: number | null;
  /** Owner 2026-12-20 (area-level-min-rule): the learner's level in the step's own sub-area (never its area's minimum). */
  subLevel: number | null;
  /** In `ax:all:ticked:8:<k>` (by `tickKey`). */
  everTicked?: boolean;
  /** A `pquick` check passed (all first-try right, ≥ 2 items). */
  quickPassed?: boolean;
  /** In `PathFacts.placedBy`. */
  placed?: boolean;
  /** Topic steps: the rating rules give ✓ and the step has an own answer (ends Placed). */
  ownTick?: boolean;
  /** Game steps: played at the step's tier. */
  played?: boolean;
  /** Concept nodes passed by evidence (a `knows` record, §3A.3; carry-over at the tier) without path takes. */
  knownByEvidence?: boolean;
  /** Checkpoint steps: the unit's promotion round (Ear) or the checkpoint take (instrument) passed. */
  checkpointPassed?: boolean;
}
export interface StepStatus {
  status: PathStatus;
  /** Shows ✓. */
  tick: boolean;
  /** ✓ kept while the normal state slid below it: "refresh" beside it. */
  refresh: boolean;
}

/** The normal rules (position 5): new when not opened; learning below 3★; near at 3★; closed at 3★ + secured. */
function normalStatus(f: StepFacts): 'new' | 'learning' | 'near' | 'closed' {
  if (!f.opened) return 'new';
  const st = Math.min(PATH_STARS_MAX, f.stars);
  if (st < PATH_STARS_MAX) return 'learning';
  return f.secured ? 'closed' : 'near';
}

/**
 * §5.1 order (SPEC-LEVEL-TEST §6.2): (1) closed; (2) ✓ kept (everTicked); (3) the Ear quick-check ✓; (4) Placed; (5) the
 * normal rules. Kind rules (Z9): a game step is never closed or secured by play ("introduced" once played); a checkpoint
 * closes only by its round / take; a concept passed by evidence is "known" until it has its own takes.
 */
export function pathStepStatus(f: StepFacts): StepStatus {
  if (f.kind === 'game') {
    if (f.everTicked) return { status: 'introduced', tick: true, refresh: false };
    return { status: f.played ? 'introduced' : 'new', tick: false, refresh: false };
  }
  if (f.kind === 'checkpoint') return f.checkpointPassed ? { status: 'closed', tick: true, refresh: false } : { status: f.opened ? 'learning' : 'new', tick: false, refresh: false };
  const normal = normalStatus(f);
  const byLevel = f.tier !== null && f.subLevel !== null && f.subLevel >= f.tier;
  if (normal === 'closed' || byLevel) return { status: 'closed', tick: true, refresh: false };
  if (f.everTicked) return { status: normal === 'new' ? 'learning' : normal, tick: true, refresh: true };
  if (f.quickPassed) return { status: normal === 'new' ? 'learning' : normal, tick: true, refresh: false };
  if (f.placed) {
    const below = normal === 'new' || normal === 'learning';
    const stillPlaced = f.kind === 'topic' ? !f.ownTick : below;
    if (stillPlaced) return { status: 'placed', tick: false, refresh: false };
  }
  if (f.kind === 'concept' && f.knownByEvidence && !f.opened) return { status: 'known', tick: true, refresh: false };
  return { status: normal, tick: normal === 'near', refresh: false };
}

/** m9 topic `secured`: ≥ 2 sessions ≥ 3 days apart, ≥ 5 answers on the topic with EWMA accuracy ≥ 0.85; no speed term. */
export function topicSecured(f: { sessionDays: readonly string[]; answers: number; ewmaAcc: number }): boolean {
  if (f.answers < 5 || f.ewmaAcc < 0.85) return false;
  const ds = [...new Set(f.sessionDays)].sort();
  if (ds.length < 2) return false;
  const span = (Date.parse(ds[ds.length - 1]) - Date.parse(ds[0])) / 86_400_000;
  return span >= 3;
}

// ---------------------------------------------------------------------------------------------------------------------
// The seal (§5.3)

export interface SealStep {
  id: string;
  kind: StepKind;
  status: PathStatus;
  everTicked?: boolean;
}

/** Done for the seal: closed; an introduced game step; a "Known from your playing" node; a step in everTicked. Placed: never. */
export function doneForSeal(s: SealStep): boolean {
  if (s.status === 'placed') return false;
  if (s.status === 'closed' || s.status === 'known') return true;
  if (s.kind === 'game' && s.status === 'introduced') return true;
  return !!s.everTicked;
}

/**
 * §5.3 the one seal rule: every required step (all but bonus steps) closed or done for the seal, and the checkpoint passed.
 * `remaining` counts by the same rule, so "one more step" never counts a bonus step or an introduced game step.
 */
export function sealState(steps: readonly SealStep[], checkpointPassed: boolean): { sealed: boolean; remaining: string[] } {
  const remaining = steps.filter((s) => s.kind !== 'bonus' && s.kind !== 'checkpoint' && !doneForSeal(s)).map((s) => s.id);
  return { sealed: remaining.length === 0 && checkpointPassed, remaining };
}

/** §5.3 Ear units: the checkpoint is the main area's round at the unit's section level; already met when the area holds it. */
export function earCheckpointMet(mainAreaLevel: number | null, sectionLevel: number): boolean {
  return mainAreaLevel !== null && mainAreaLevel >= sectionLevel;
}

/** The unit's main area: the area holding most of its steps (ties: the first in step order). */
export function mainArea(unit: LadderUnit): string | null {
  const n = new Map<string, number>();
  for (const s of unit.steps) if (s.area) n.set(s.area, (n.get(s.area) ?? 0) + 1);
  let best: string | null = null;
  for (const [a, c] of n) if (best === null || c > n.get(best)!) best = a;
  return best;
}

/**
 * Interim unit tier (until SM 2a's `contentTierOf` places every step): a path unit's level from its difficulty, by
 * RESEARCH-TOP-TIERS §1.2 steps 2–3 (grade = ⌊(d − 700) / 90⌋; Debut → 0, G1 → 1, G2–3 → 2, G4 → 3 … G8 → 7, ≥ G9 → 8),
 * capped at the course top. Units are ordered by difficulty, so the sections stay in road order.
 */
export function difficultyTier(d: number, top = 8): number {
  const g = Math.floor((d - 700) / 90);
  const t = g <= 0 ? 0 : g === 1 ? 1 : g <= 3 ? 2 : g >= 9 ? 8 : g - 1;
  return Math.min(top, t);
}
