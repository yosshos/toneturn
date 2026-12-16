// SPEC-SOLO-PIANO v0.4 §1.4 / §5.1 / §5.4 (owner 2026-12-15): which takes are Solo evidence, and what one take writes.
// The line is who chose the notes: a written piece of any texture (a `piece:` run, a written PD jazz arrangement) is
// Repertoire only and never a Solo source; a realisation by rules is (a Solo drill step, a harmonize take, an
// improvisation stage with an LH role, a jazz tune's Solo-piano Role take). STANDARDS v1.4 §13.5 / SOLO v0.5: no take
// credits two areas' levels — a Solo-piano Role take writes Solo only (its records: tunes/credit.ts); Repertoire ·
// standards reads the tune chip (tunes/rank.ts). The v0.4 lead-sheet source that credited both is withdrawn.
//
// SHADOW (owner Q6, until the 2027-01-08 review): the independence check (drills/independence.ts) is measured, logged and
// shown as a trial line; it never moves a verdict, and the `solo:` record is only computed and logged (`would`), never
// written to the pass log — subOf does not read `solo:` yet. Pass rules, level ids and item ids are unchanged.
import type { Drill, TakeMetrics } from './drills/types';
import { soloShadowOf, type Independence, type SoloShadow, type SoloTakeKind } from './drills/independence';
import { levelOfDrill } from './drills/plan';
import { subOf } from './subAreas';
import { contentTier } from './contentTier';
import { RBR_BY_ID } from './reharmRules';

export type SoloVia = 'step' | 'harmonize' | 'stage' | 'role';
export interface SoloSource {
  via: SoloVia;
  /** The source: a `melodychords` step id, a harmonize rule id, a stage code or a tune id. */
  id: string;
  /** The level the evidence is at (§5.4: the step's tier, the rule's level, the stage level, the assigned LH role). */
  tier: number;
  /** A drill step allows no fault; a whole realisation run or chorus a small count per 32 bars (§5.2). */
  kind: SoloTakeKind;
  /** The `solo:<sourceId>:<tier>` record the take writes when clean; null for a Solo drill step (the item itself). */
  record: string | null;
}

/** A jazz tune's Solo-piano Role take (STANDARDS §13): the tune, the LH pattern's level and the home record the Role engine
 *  files it under (tunes/credit.ts roleTakeCredit). */
export interface SoloRoleCtx {
  tuneId: string;
  tier: number;
  record: string;
}

export const SOLO_PREFIX = 'solo:';
export const soloRecordId = (sourceId: string, tier: number): string => `${SOLO_PREFIX}${sourceId}:${tier}`;
/** SPEC-SOLO-PIANO v0.6 §10.2 item 6: a realisation record filed by the Solo sub-area its LH (or RH) content touched. */
export const soloSubRecordId = (sub: string, sourceId: string, tier: number): string => `${SOLO_PREFIX}${sub}:${sourceId}:${tier}`;
/** Owner Q6: Solo records stay shadow (computed and logged, never written to the pass log) until this review date. */
export const SOLO_SHADOW_UNTIL = '2027-01-08';

/** A written piece run (§1.4): never a Solo source, whatever its texture. */
export const isWrittenPiece = (drill: Pick<Drill, 'itemId'>): boolean => drill.itemId.startsWith('piece:');

const hasLh = (drill: Drill) => drill.notes.some((n) => n.hand === 'L');

/** §5.4: the Solo source of a take, or null (not a realisation that holds both roles). Pure. */
export function soloSourceOf(drill: Drill, ctx: { role?: SoloRoleCtx } = {}): SoloSource | null {
  if (isWrittenPiece(drill)) return null;
  if (ctx.role) return { via: 'role', id: ctx.role.tuneId, tier: ctx.role.tier, kind: 'run', record: ctx.role.record };
  const lv = levelOfDrill(drill);
  if (lv && subOf(lv.id) === 'melodychords') return { via: 'step', id: lv.id, tier: contentTier(lv.id) ?? lv.level, kind: 'drill', record: null };
  const rb = drill.goal.rbr;
  if (rb) {
    const rule = RBR_BY_ID.get(rb.rule);
    if (rule) return { via: 'harmonize', id: rule.id, tier: rule.level, kind: 'run', record: soloRecordId(rule.id, rule.level) };
  }
  const st = drill.goal.stage;
  if (st && hasLh(drill)) return { via: 'stage', id: st.code, tier: st.level, kind: 'run', record: soloRecordId(st.code, st.level) };
  return null;
}

/** §5.4 / SP11: the `solo:` record one take writes — only from a realisation source, only when the take is clean as
 *  material (§5.3); in shadow (Q6) the material clean alone decides. Null for a drill step (the item is its own record). */
export function soloRecordOf(src: SoloSource | null, m: Pick<TakeMetrics, 'verdict'>): string | null {
  return src?.record && m.verdict === 'clean' ? src.record : null;
}

/** The take's Solo reading: its source, the I1–I4 measures and their shadow verdict. Null when not a Solo take. */
export interface SoloReading {
  src: SoloSource;
  ind: Independence;
  sh: SoloShadow;
}
export function soloReadingOf(drill: Drill, m: Pick<TakeMetrics, 'indep'>, ctx: { role?: SoloRoleCtx } = {}): SoloReading | null {
  if (!m.indep) return null;
  const src = soloSourceOf(drill, ctx);
  if (!src) return null;
  return { src, ind: m.indep, sh: soloShadowOf(m.indep, src.kind, m.indep.lim) };
}

/** One compact record per Solo take for the shadow log (device only; the 2027-01-08 review reads it): what the check
 *  measured, whether it would have passed, the take's real verdict and the `solo:` record it would write. */
export interface SoloShadowRecord {
  at: string;
  item: string;
  via: SoloVia;
  src: string;
  tier: number;
  bpm: number;
  /** The take's real verdict (the shadow never moves it). */
  verdict: string;
  /** I1 dropped / of, I2 loaded / quiet SD (ms) and ratio, I3 gaps, I4 hands |Δ| (ms) and pulled onsets; the bars read. */
  i1: [number, number];
  i2: [number | null, number | null, number | null];
  i3: number;
  i4: [number | null, number];
  bars: number;
  steady: number;
  /** Each measure met on the shadow limits, and all. */
  ok: { i1: boolean; i2: boolean; i3: boolean; i4: boolean; clean: boolean };
  /** The `solo:` record the take would write (material clean; Q6), or null. */
  would: string | null;
}
export function soloShadowRecord(r: SoloReading, item: string, m: Pick<TakeMetrics, 'verdict' | 'bpm'>, at: string): SoloShadowRecord {
  const { ind, sh, src } = r;
  return {
    at,
    item,
    via: src.via,
    src: src.id,
    tier: src.tier,
    bpm: Math.round(m.bpm || 0),
    verdict: m.verdict,
    i1: [ind.i1.dropped, ind.i1.of],
    i2: [ind.i2.loaded, ind.i2.quiet, ind.i2.ratio],
    i3: ind.i3.count,
    i4: [ind.i4.handsAbs, ind.i4.pulled],
    bars: ind.bars,
    steady: ind.steadyBars,
    ok: { i1: sh.i1, i2: sh.i2, i3: sh.i3, i4: sh.i4, clean: sh.clean },
    would: soloRecordOf(src, m),
  };
}
