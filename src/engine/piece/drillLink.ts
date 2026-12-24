// SPEC-REPERTOIRE-READING §2.9 (c), P4: the reverse direction — a piece in progress points at the drills of its own
// figures. Each technique passage of the piece (passageFigures / the library's techSpans) links to the drill level that
// trains that figure, in the passage's local key, starting at 0.8 × the passage's speed:
//   • the selection engine gets the link as extra need (select.ts `pieceLinkBonus`): the figure's family in the
//     passage's key is a likely pick while the piece is being learned ("used in your piece"), and a passage that keeps
//     slipping (it overlaps ≥ 2 trouble bars of the coach's trouble memory: failed on ≥ 2 days, < 3 cleans since) more so.
//     Offered in mode 'plan' through the usual gate, never forced; a clean run of the span closes the trouble (the
//     coach's trouble memory counts the cleans);
//   • the piece page shows "Bars 12–15 · Alberti bass = Alberti bass in G" with one tap into that drill.
// The stage (P4 follow-up, 2026-12-10): each figure has a LINE — the levels of its family that train that very figure,
// in teaching order (FIGURE_LINE; a Mozart scale run is a classical scale, never the jazz / modal / Harris levels of the
// scales family). A link opens the highest stage of the line at or below the passage's tier, of the passage's mode and
// with its key (no stage that low: the line's lowest). With the learner's reach (`drillReach`: the hub's own level of the
// family and the one offer gate, selector drills.hub) a stage the learner has not reached is never opened: the highest
// reached stage of the line below it, else the learner's current stage in that family. The selection boost (select.ts)
// reads the same line (`stages`).
// Pure.

import type { Figure, FigureTag } from './passageFigures';
import type { PlanState } from './coach';
import { troubleBars } from './coach';
import type { LevelDef } from '../drills/generate';
import type { DrillSettings, FamilyId, ItemState } from '../drills/types';
import { contentTier } from '../contentTier';
import { familyById, levelDone } from '../drills/plan';
import { hubFamilyLevel, instOfFamily, levelOffered } from '../drills/offerLevel';
import { linkStartNps } from '../tempo/start';
import { BOUNDARY_DEFAULTS, familyStored } from '../registry/owner';

/** A figure's line: its family's levels that train it, in teaching order — for major passages, and (when the family
 *  has them) for minor passages. Every level is of the figure's own family (TAG_FAMILY). */
export interface FigureLine {
  major: readonly string[];
  minor?: readonly string[];
}
const ids = (fam: string, ...xs: number[]): string[] => xs.map((x) => `${fam}-${x}`);
export const FIGURE_LINE: Readonly<Record<FigureTag, FigureLine>> = {
  // the classical major scale: 1 and 2 octaves, hands together, contrary, rhythms, formula, 4 octaves (the a-3rd / 6th /
  // 10th-apart stages left the line: Level 7–8 since CALIBRATION-PIANO-GRADES §5.2, and a passage's scale run is one
  // motion — a Level-7 run opens the 4-octave stage, not the hands a 3rd apart)
  scales: { major: ids('scales', 1, 2, 3, 4, 11, 9, 10), minor: ids('scales', 17, 5, 6, 15, 18, 36) },
  // triad arpeggios (no chord-type levels: a passage's tag names no chord type)
  arpeggios: { major: ids('arpeggios', 1, 3, 2, 18, 19), minor: ids('arpeggios', 3, 9, 18, 19) },
  'broken-chords': { major: ids('arpeggios', 8, 21, 17), minor: ids('arpeggios', 14) },
  alberti: { major: ids('accomp', 1, 10) },
  'five-finger': { major: ids('fingers', 1) },
  octaves: { major: ids('advanced', 1, 3), minor: ids('advanced', 9) },
  'double-notes': { major: ids('advanced', 4, 8), minor: ids('advanced', 9) },
  trills: { major: ids('fingers', 4, 11) },
  ornaments: { major: ids('fingers', 9) },
  'repeated-notes': { major: ids('fingers', 5, 14) },
  leaps: { major: ids('advanced', 5, 8) },
  'hand-crossing': { major: ids('advanced', 8) },
  voicing: { major: ids('control', 6) },
  'polyphony-hand': { major: ids('k-indep', 3), minor: ids('k-indep', 10) },
  independence: { major: ids('k-indep', 4, 8) },
  'cross-rhythm': { major: ids('k-indep', 5) },
};
/** Guitar figures (the families passageFigures gives a guitar piece): the classical positions, not the blues boxes. */
export const GUITAR_LINE: Readonly<Partial<Record<FigureTag, FigureLine>>> = {
  scales: { major: ids('g-scales', 4, 5, 11, 9), minor: ids('g-scales', 13, 16, 18) },
  arpeggios: { major: ids('g-arps', 1, 2, 3) },
  'broken-chords': { major: ids('g-arps', 1, 2, 3) },
};
/** The line's entry stage of each figure (its first major stage). */
export const FIGURE_DRILL: Readonly<Record<FigureTag, string>> = Object.fromEntries(Object.entries(FIGURE_LINE).map(([t, l]) => [t, l.major[0]])) as Record<FigureTag, string>;

/** The learner's reach (the drills hub's gate): has the learner reached this stage, in this key? And the learner's
 *  current stage of a family (the hub's level). */
export interface DrillReach {
  reached: (levelId: string, key: number) => boolean;
  /** Does the one offer gate offer this stage in this key (whatever the hub's position)? */
  offered: (levelId: string, key: number) => boolean;
  current: (family: string) => string | null;
}

/** A stage of a line, with its content tier. */
export interface LineStage {
  id: string;
  tier: number;
}
const TIERS = new Map<string, number>();
const tierOf = (id: string): number => {
  let t = TIERS.get(id);
  if (t === undefined) TIERS.set(id, (t = contentTier(id) ?? 0));
  return t;
};
const pc = (k: number) => ((k % 12) + 12) % 12;
const famOf = (id: string): string => id.replace(/-\d+$/, '');
const levelOf = (id: string): LevelDef | undefined => familyById(famOf(id) as FamilyId)?.levels.find((l) => l.id === id);
/** Is the level played in this key (a fixed-key level lists its keys; the others run through all 12)? */
const hasKey = (id: string, key: number): boolean => {
  const k = levelOf(id)?.keys;
  return !Array.isArray(k) || k.some((x) => pc(x) === pc(key));
};

/** A passage's line: its mode (minor: the minor stages when the line has one at or below the tier, else the major
 *  ones), the stages played in its key (all, when none is), each with its tier, in teaching order. */
export function figureLine(tag: FigureTag, inst: 'piano' | 'guitar' | undefined, minor: boolean, tier: number, key: number): LineStage[] {
  const on = inst ?? BOUNDARY_DEFAULTS.instrumentDefault;
  const line = [FIGURE_LINE[tag], GUITAR_LINE[tag]].find((l) => !!l && familyStored(famOf(l.major[0])) === on);
  if (!line) return [];
  const pick = (xs: readonly string[]): LineStage[] => {
    const st = xs.filter((id) => !!levelOf(id)).map((id) => ({ id, tier: tierOf(id) }));
    const inKey = st.filter((s) => hasKey(s.id, key));
    return inKey.length ? inKey : st;
  };
  const mi = minor && line.minor ? pick(line.minor) : [];
  if (mi.some((s) => s.tier <= tier)) return mi;
  const ma = pick(line.major);
  return ma.length ? ma : mi;
}

/** The passage's stage of its line: the highest at or below its tier (ties: the earliest in teaching order); with no
 *  stage that low, the line's lowest. */
export function stageAtTier(line: readonly LineStage[], tier: number): LineStage | null {
  let best: LineStage | null = null;
  for (const s of line) if (s.tier <= tier && (!best || s.tier > best.tier)) best = s;
  if (best) return best;
  for (const s of line) if (!best || s.tier < best.tier) best = s;
  return best;
}

/** The figure's own first stage: the lowest of its line (ties: the earliest in teaching order). */
export const lineFirst = (line: readonly LineStage[]): LineStage | null => stageAtTier(line, -1);

/** The line's stages at or below the passage's stage, closest first (tier down, then teaching order). */
export function stagesDown(line: readonly LineStage[], tier: number): LineStage[] {
  const top = stageAtTier(line, tier);
  if (!top) return [];
  return line.filter((s) => s.tier <= top.tier).sort((a, b) => (a === top ? -1 : b === top ? 1 : b.tier - a.tier || line.indexOf(a) - line.indexOf(b)));
}

/** The stage a link opens: the passage's stage; with the learner's reach never past it — the closest reached stage of
 *  the line below it; none reached: the figure's own first stage when the gate offers it (the label and the drill match:
 *  a Leaps link never opens octave scales, owner 2026-12-10); only when it does not, the family's current stage. */
export function linkStage(line: readonly LineStage[], tier: number, key: number, family: string, reach?: DrillReach): string | null {
  const down = stagesDown(line, tier);
  if (!down.length) return null;
  if (!reach) return down[0].id;
  for (const s of down) if (reach.reached(s.id, key)) return s.id;
  const first = lineFirst(line);
  if (first && reach.offered(first.id, key)) return first.id;
  return reach.current(family) ?? down[down.length - 1].id;
}

/**
 * The learner's reach through the drills hub's own gate (selector drills.hub): a stage is reached when it is at or before
 * the hub's current level of its family (hubFamilyLevel: drillStart, the per-row "done", class H) or already done, and
 * the one offer gate offers it in the key (levelOffered). A family's current stage is the hub's level, on the family's
 * own instrument (the registry's owner, instOfFamily: no course decision here).
 */
export function drillReach(items: Record<string, ItemState>, order: DrillSettings['keyOrder'], starts: Partial<Record<string, number>>): DrillReach {
  const cur = new Map<string, LevelDef | null>();
  const current = (family: string): LevelDef | null => {
    if (!cur.has(family)) {
      const fam = familyById(family as FamilyId);
      cur.set(family, fam ? hubFamilyLevel(fam, items, order, starts[family], instOfFamily(family)) : null);
    }
    return cur.get(family)!;
  };
  return {
    reached: (levelId, key) => {
      const family = famOf(levelId);
      const fam = familyById(family as FamilyId);
      const lv = fam?.levels.find((l) => l.id === levelId);
      const c = current(family);
      if (!fam || !lv || !c) return false;
      const at = fam.levels.indexOf(lv) <= fam.levels.findIndex((l) => l.id === c.id) || levelDone(lv, items, order);
      return at && levelOffered(family, lv, 'drills.hub', items, pc(key));
    },
    offered: (levelId, key) => {
      const family = famOf(levelId);
      const lv = familyById(family as FamilyId)?.levels.find((l) => l.id === levelId);
      return !!lv && levelOffered(family, lv, 'drills.hub', items, pc(key));
    },
    current: (family) => current(family)?.id ?? null,
  };
}

/** §2.9 (c): the link's starting speed share of the passage's own (the tempo engine's, tempo/start.ts). */
export { LINK_START } from '../tempo/start';

export interface PieceLink {
  tag: FigureTag;
  family: string;
  levelId: string;
  /** The passage's local key. */
  key: number;
  minor: boolean;
  from: number;
  to: number;
  tier: number;
  /** The passage overlaps ≥ 2 trouble bars. */
  trouble: boolean;
  /** Notes a second to start the drill at (0.8 × the passage's speed at the target; 0 = the drill's own start). */
  startNps: number;
  /** The figure's line at or below the passage's stage, closest first (the selection boost's stages, select.ts). */
  stages: string[];
}

/** The links of one piece's figures (one per figure; trouble ones first, then by bar). A piece that is done links only
 *  its trouble passages (a learned piece needs no "used in your piece" push). */
export function pieceDrillLinks(plan: Pick<PlanState, 'log' | 'bps' | 'done' | 'chunks'>, figs: readonly Figure[], o: { instrument?: 'piano' | 'guitar'; /** The learner's reach (drillReach): never a stage past it. */ reach?: DrillReach } = {}): PieceLink[] {
  const trouble = new Set(troubleBars(plan as PlanState));
  const out: PieceLink[] = [];
  for (const f of figs) {
    const line = figureLine(f.tag, o.instrument, f.minor, f.tier, f.key);
    const levelId = linkStage(line, f.tier, f.key, f.family, o.reach);
    if (!levelId) continue;
    const stages = stagesDown(line, f.tier).map((s) => s.id);
    let n = 0;
    for (let b = f.from; b <= f.to; b++) if (trouble.has(b)) n++;
    const isTrouble = n >= 2;
    if (plan.done && !isTrouble) continue;
    out.push({ tag: f.tag, family: f.family, levelId, key: f.key, minor: f.minor, from: f.from, to: f.to, tier: f.tier, trouble: isTrouble, startNps: linkStartNps(f.nps), stages });
  }
  return out.sort((a, b) => Number(b.trouble) - Number(a.trouble) || a.from - b.from || (a.tag < b.tag ? -1 : 1));
}

/** The piece page's short list: one line per figure (its drill line; its hardest passage, the earliest of those), at
 *  most `max` — passages of one figure at different tiers open different stages, so the figure, not the stage, is the
 *  unit. Chosen by trouble, then by how much of the piece the figure fills (its bars over all passages), then its tier;
 *  shown in bar order. */
export function linkLines(links: readonly PieceLink[], max = 3): PieceLink[] {
  const seen = new Set<string>();
  const out: PieceLink[] = [];
  const bars = new Map<string, number>();
  for (const l of links) bars.set(l.tag, (bars.get(l.tag) ?? 0) + l.to - l.from + 1);
  const ranked = [...links].sort((a, b) => Number(b.trouble) - Number(a.trouble) || bars.get(b.tag)! - bars.get(a.tag)! || b.tier - a.tier || a.from - b.from);
  for (const l of ranked) {
    const k = l.tag;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(l);
    if (out.length >= max) break;
  }
  return out.sort((a, b) => a.from - b.from || b.tier - a.tier);
}
