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
//
// SOLO v0.6 §10 (owner 2026-12-16): Solo piano is four sub-areas by the LH's role (Bass, LH harmony, Harmonize, Chord
// melody). The check runs on every two-hand take of a step in any of them (never on an LH-alone take: no RH, no check);
// a harmonize take is its own Harmonize item and its LH writes the also-records by component (subAreas.ts alsoRecordsOf);
// a realisation record is `solo:<sub>:<sourceId>:<tier>`, filed by the LH components the take held.
import type { Drill, TakeMetrics } from './drills/types';
import { soloShadowOf, type Independence, type SoloShadow, type SoloTakeKind } from './drills/independence';
import { levelOfDrill } from './drills/plan';
import { subOf, subsOfArea, type PianoSubId } from './subAreas';
import { lhPartsOf } from './drills/lhParts';
import { contentTier } from './contentTier';
import { RBR_BY_ID } from './reharmRules';

export type SoloVia = 'step' | 'harmonize' | 'stage' | 'role';
export interface SoloSource {
  via: SoloVia;
  /** The source: a Solo step id, a harmonize rule id, a stage code or a tune id. */
  id: string;
  /** The level the evidence is at (§5.4: the step's tier, the rule's level, the stage level, the assigned LH role). */
  tier: number;
  /** A drill step allows no fault; a whole realisation run or chorus a small count per 32 bars (§5.2). */
  kind: SoloTakeKind;
  /** The `solo:<sub>:<sourceId>:<tier>` records the take writes when clean (§10.2 item 6); none for a Solo drill step or a
   *  harmonize take (the item itself, and its also-records). */
  records: string[];
}

/** A jazz tune's Solo-piano Role take (STANDARDS §13): the tune, the LH pattern's level and the home record the Role engine
 *  files it under (tunes/credit.ts roleTakeCredit). */
export interface SoloRoleCtx {
  tuneId: string;
  tier: number;
  record: string;
}

export const SOLO_PREFIX = 'solo:';
/** SPEC-SOLO-PIANO v0.6 §10.2 item 6: a realisation record filed by the Solo sub-area its LH (or RH) content touched (the
 *  v0.5 `solo:<sourceId>:<tier>` form was never written: shadow, so nothing to migrate). */
export const soloSubRecordId = (sub: string, sourceId: string, tier: number): string => `${SOLO_PREFIX}${sub}:${sourceId}:${tier}`;
/** Owner Q6: Solo records stay shadow (computed and logged, never written to the pass log) until this review date. */
export const SOLO_SHADOW_UNTIL = '2027-01-08';

/** A written piece run (§1.4): never a Solo source, whatever its texture. */
export const isWrittenPiece = (drill: Pick<Drill, 'itemId'>): boolean => drill.itemId.startsWith('piece:');

const hasLh = (drill: Drill) => drill.notes.some((n) => n.hand === 'L');
const hasRh = (drill: Drill) => drill.notes.some((n) => n.hand === 'R') || drill.freeAbove !== undefined;
/** The Solo piano sub-areas (the area's rows in SUB_AREAS: no list kept here). */
const SOLO_SUBS: ReadonlySet<PianoSubId> = new Set(subsOfArea('solo'));
/** §10.2 item 6: the Solo sub-areas a realisation's LH files it under, home first (a mixed LH: LH harmony + Bass). */
export function lhRecordSubs(drill: Drill): PianoSubId[] {
  const p = lhPartsOf(drill);
  return [...(p?.chord ? ['lhharmony' as const] : []), ...(p?.bass ? ['bass' as const] : [])].filter((s) => SOLO_SUBS.has(s));
}

/** §5.4: the Solo source of a take, or null (not a realisation that holds both roles). Pure. */
export function soloSourceOf(drill: Drill, ctx: { role?: SoloRoleCtx } = {}): SoloSource | null {
  if (isWrittenPiece(drill)) return null;
  if (ctx.role) return { via: 'role', id: ctx.role.tuneId, tier: ctx.role.tier, kind: 'run', records: [ctx.role.record] };
  const rb = drill.goal.rbr;
  if (rb) {
    const rule = RBR_BY_ID.get(rb.rule);
    // §10.1: a harmonize take is its own Harmonize item (and, by its LH, the also-records); the S0 scaffold (the app plays
    // the melody) holds no RH and is never a Solo take
    if (rule) return rb.ctx.top && hasRh(drill) ? { via: 'harmonize', id: rule.id, tier: rule.level, kind: 'run', records: [] } : null;
  }
  const lv = levelOfDrill(drill);
  const sub = lv ? subOf(lv.id) : undefined;
  // §10.2 item 4: every two-hand take of a step in any Solo sub-area (an LH-alone take is no Solo take)
  if (lv && sub && SOLO_SUBS.has(sub)) return hasLh(drill) && hasRh(drill) ? { via: 'step', id: lv.id, tier: contentTier(lv.id) ?? lv.level, kind: 'drill', records: [] } : null;
  const st = drill.goal.stage;
  if (st && hasLh(drill)) return { via: 'stage', id: st.code, tier: st.level, kind: 'run', records: lhRecordSubs(drill).map((x) => soloSubRecordId(x, st.code, st.level)) };
  return null;
}

/** §5.4 / SP11: the `solo:` record one take writes — only from a realisation source, only when the take is clean as
 *  material (§5.3); in shadow (Q6) the material clean alone decides. Null for a drill step (the item is its own record). */
export function soloRecordsOf(src: SoloSource | null, m: Pick<TakeMetrics, 'verdict'>): string[] {
  return src && m.verdict === 'clean' ? src.records : [];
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
  /** The `solo:` records the take would write (material clean; Q6); empty for none. */
  would: string[];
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
    would: soloRecordsOf(src, m),
  };
}
