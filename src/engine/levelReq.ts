// Levels by combination (docs/SPEC-LEVELS-BY-COMBINATION.md v1.1; owner 2026-12-14: Q1–Q4 and §13a): every level of a
// sub-area reads three components — (a) the axis's own grade, (b) the other axes held in the same take, (c) a fast target
// with a slow floor in Time. This file is the ONE requirement table (M1) and the one tier function of a combination take:
//   - `K_REQ` (b), `COMBO_NPS` / `COMBO_R` (c, stages.ts, beside BENCH_NPS), `slowReq` (c, the slow floor of load.ts);
//   - `gradeLevel` (a: the value's row in expr.ts, its sub-area's first level, the click and slow grades of §4.5),
//     `tempoLevel` (c: F(L) on single-line material, target(m) × F(L) ÷ BENCH(m) on textured material, L ≤ m + 2),
//     `concLevel` (b: the other axes, two different slots at Level 8), `comboTier` = min(grade, tempo) (§2.4, R1);
//   - the cell pass of a Touch or Time value (R1): ≥ 3 clean takes in ≥ 2 sessions, one record per supply unit
//     (axis value × base family), at the highest tier those takes reach — no T3 cap;
//   - the `combo` (R3) and `slow` (R4) area conditions, as tier checks the one rank function reads (axisRank.ts).
// Concurrency is an area condition, never a cap on a record (§2.4, red team B2). Pure.

import { AXIS_INFO, EXPR_ROWS, exprOpen, isExprId, parseExpr, plainOfExpr, slotOf, type ExprAxis, type ExprCombo, type ExprMaterial, type ExprValue } from './drills/expr';
import { comboCeil, isMastered, SESSION_GAP_MS, SLOW_FLOOR } from './drills/load';
import { subAxisFrom } from './drills/pairMatrix';
import { PASS_SHARE } from './drills/ladder';
import { BENCH_NPS, COMBO_NPS } from './drills/stages';
import { ARPEGGIO_FACTOR, type TierInst } from './drills/tierBounds';
import { BOUNDARY_DEFAULTS } from './registry/owner';
import { SUB_AREA, SUB_AREAS, type PianoSubId } from './subAreas';
import { routeById } from './drills/voicingRoutes';
import type { ItemState } from './drills/types';
import type { AxisCondition, TierChecks } from './axisRank';

const clampL = (L: number) => Math.max(0, Math.min(8, Math.round(L)));

// ───────────────────────────── (b) concurrent axes, §2.2 ─────────────────────────────

/** §2.2 (owner Q1): the other axes a take must hold at each level — none at 0–3, one at 4–7, two at 8. */
export const K_REQ: readonly number[] = [0, 0, 0, 0, 1, 1, 1, 1, 2];
/** R3: the `combo` condition applies from this level. */
export const COMBO_FROM = 4;
export const kReq = (L: number): number => K_REQ[clampL(L)];

/** The other axes of a take beside the credited value: their count, with Level 8's two from two different slots (§2.2,
 *  red team #23: two loudness values are one). Without a credited value (a material-owned area) every axis counts. */
export function othersCount(c: ExprCombo, credited?: ExprValue | null): number {
  const others = credited ? c.filter((v) => !(v.axis === credited.axis && v.value === credited.value)) : c;
  const slots = new Set(others.map(slotOf)).size;
  return Math.min(others.length, slots);
}
/** §2.2 `concLevel`: the highest level whose k_req the take's other axes meet. */
export function concLevel(c: ExprCombo, credited?: ExprValue | null): number {
  const k = othersCount(c, credited);
  let L = 0;
  for (let i = 0; i <= 8; i++) if (K_REQ[i] <= k) L = i;
  return L;
}

// ───────────────────────────── (c) tempo, §2.3 ─────────────────────────────

/** §2.3 slow floor S(L) (RST, VL §9.3 — load.ts SLOW_FLOOR, one table): none below Level 3. */
export function slowAt(L: number, ballad = false): number | null {
  let row: (typeof SLOW_FLOOR)[number] | null = null;
  for (const r of SLOW_FLOOR) if (clampL(L) >= r.from) row = r;
  if (!row) return null;
  return ballad && row.ballad ? row.ballad : row.bpm;
}
/** R4 (owner Q2): the slow record is required only in Time — Pulse from Level 3, Subdivision from Level 4. */
export const SLOW_FROM: Readonly<Partial<Record<PianoSubId, number>>> = { pulse: 3, subdivision: 4 };
export const slowReq = (sub: PianoSubId, L: number): number | null => (SLOW_FROM[sub] !== undefined && L >= SLOW_FROM[sub]! ? slowAt(L) : null);

/** A take's tempo against its material (§2.3). `line`: single-line material (scales, arpeggios, five-finger figures,
 *  lines); `m`: the base's content tier; `targetNps`: the base's own target; `factor`: arpeggios, the instrument's
 *  factor (tierBounds.ts ARPEGGIO_FACTOR, the one source: piano 0.78, CAL §5.1 item 7; SPEC-TEMPO-ARC §5.7). */
export interface TakeTempo {
  nps: number;
  line: boolean;
  m: number;
  targetNps: number;
  factor?: number;
}
/** The fast target at L on this material (nps), or null above the material floor (L > m + 2). */
export function fastNeed(L: number, t: Omit<TakeTempo, 'nps'>): number | null {
  if (L > t.m + 2) return null;
  const F = COMBO_NPS[clampL(L)];
  return t.line ? F * (t.factor ?? 1) : (t.targetNps * F) / BENCH_NPS[clampL(t.m)];
}
/** A take meets a fast target at this share of it: the frozen pass rule's share of a target (ladder.ts PASS_SHARE), so a
 *  catalogue target rounded to the whole ♩ (an L4 arpeggio at ♩77 against 0.78 × F(4)) is never refused by the rounding. */
export const FAST_SHARE = PASS_SHARE;
/** §2.3 `tempoLevel`: the highest level whose fast condition the take meets (null: none). */
export function tempoLevel(t: TakeTempo): number | null {
  let best: number | null = null;
  for (let L = 0; L <= 8; L++) {
    const need = fastNeed(L, t);
    if (need === null || t.nps < FAST_SHARE * need - 1e-9) break;
    best = L;
  }
  return best;
}

// ───────────────────────────── (a) the axis's own grade, §2.1 ─────────────────────────────

/** §4.5: the level a click value counts at in Time · pulse (expr.ts opens every click value at 0 on the item's own click
 *  ladder; the level it counts at is the Pulse row's). `bar2` / `bar4` (L7–8, M19) are not built yet. */
export const CLICK_GRADE: Readonly<Record<string, number>> = { '13': 3, '24': 3, one: 5, gap: 6 };
/** §4.5: a slow take's grade, the highest level whose slow floor it reaches (♩60 → 3, ♩50 → 5, ♩40 → 8); null above ♩60. */
export function slowGrade(bpm: number): number | null {
  let g: number | null = null;
  for (let L = 0; L <= 8; L++) {
    const s = slowAt(L);
    if (s !== null && bpm <= s + 1e-9) g = L;
  }
  return g;
}
/** §2.1 `gradeLevel`: the level a value counts at on this material — its opening (expr.ts rows, VAR §2.10 unchanged),
 *  never below its sub-area's first level (triplet swing opens at L1 as practice and counts from L2, red team #16). */
export function gradeLevel(v: ExprValue, m: ExprMaterial): number | null {
  const first = SUB_AREA[AXIS_INFO[v.axis].sub].first ?? 0;
  const g = v.axis === 'slow' ? slowGrade(Number(v.value)) : v.axis === 'click' ? (CLICK_GRADE[v.value] ?? null) : exprOpen(v, m);
  return g === null ? null : Math.max(g, first);
}

// ───────────────────────────── §2.4 the tier of a record ─────────────────────────────

/** §2.4 `comboTier(take, value)` = min(gradeLevel, tempoLevel); a slow value is graded by its slowness, capped by the
 *  material floor (the piece or drill tier + 2). Null: the value has no grade on this material, or the take no tempo. */
export function comboTier(v: ExprValue, m: ExprMaterial, t: TakeTempo): number | null {
  const g = gradeLevel(v, m);
  if (g === null) return null;
  if (v.axis === 'slow') return Math.min(g, t.m + 2);
  const tl = tempoLevel(t);
  return tl === null ? null : Math.min(g, tl);
}

// ───────────────────────────── the requirement table (M1, T1) ─────────────────────────────

export type AnchorTag = 'V-web' | 'V-repo' | 'A' | 'I';
export interface LevelReqRow {
  sub: PianoSubId;
  L: number;
  /** (b) the other axes a mastered combination must hold (null: n/a, the sub-area's demand is not a combination). */
  k: number | null;
  /** (c) the fast target on single-line material (nps) and the ratio on textured material. */
  F: number;
  r: number;
  /** (c) the slow floor (♩), required only where R4 says. */
  S: number | null;
  anchor: AnchorTag[];
  cite: string;
}
/** §4.9–§4.10: sub-areas whose own demand is not a combination (R3 n/a): building from a symbol, by ear, reading (R5
 *  marks instead), repertoire (its own judge; variants credit Touch or Time). */
export const COMBO_NA: ReadonlySet<PianoSubId> = new Set<PianoSubId>(['build', 'melodic', 'harmonic', 'transpose', 'sing', 'reading', 'pieces', 'memory', 'etudes']);
/** §4.1–§4.7 per-level anchors of the Touch and Time rows (the §1 cells), short; other rows use the common anchor. */
const ETUDE_CITE = (n: 1 | 2) => `RCM Piano Syllabus 2022: ${n === 1 ? 'one étude (Levels 1–2)' : 'two technically contrasting études (Levels 3–10)'} [V-web]`;
const ROW_CITE: Partial<Record<PianoSubId, string[]>> = {
  // SPEC-ETUDES v0.4: one learned étude per level at Levels 0–2, two of contrasting kind from Level 3 (RCM études 1 / 2)
  etudes: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((L) => ETUDE_CITE(L < 3 ? 1 : 2)),
  dynamics: ['A0-S f, p; T0-T mf', 'A1-S mf, mp, hairpins, accents', 'A2-S pp; T2-T f or p HT', 'T3-T f or p HT; offbeats [I]', 'T4-T dynamic + touch; cross-accents [I]', 'A5-S ff; T5-T', 'T6-T f / mf / p', 'T7-T cresc./dim. p–f–p', 'T8-S ff and pp, a level per hand'],
  articulation: ['R0-T, A0-S legato and staccato', 'A1-S slurs; T1-T 1 octave', 'A2-S ties', 'T3-S slurs', 'T4-T legato or staccato', 'A5-T staccato HS; portato [I]', 'A6-T legato or staccato HT', 'A7-T staccato 3rds', 'A8-T staccato 6ths; T8-S tenuto'],
  balance: ['—', 'Trinity group 1 tone and balance', 'KNOWN_EMPTY', 'Trinity G3; top [I]', 'CAL §3.6 Alberti', 'Trinity G5 tone, balance and voicing', 'Trinity G6 tone, balance and voicing', 'Trinity G7 tone, balance and voicing; T7-T cresc./dim.', 'T8-S a level per hand'],
  pedal: ['—', '—', '—', '—', 'T5-S, A6-S; CAL §3.8', 'T5-S', 'T6-S unmarked pedaling', 'T7-S pedaling essential', 'T8-S'],
  pulse: ['A0, T0 clap the pulse', 'A1 strong beat', 'ABRSM Jazz G1–2', 'sparse click [A]; RST', 'A4-S pause; VS §10.1 [A]; RST', '1-only [A]; A5-S', 'RST; London', 'every 2 bars [A]', 'every 4 bars [A]'],
  subdivision: ['—', '—', 'A2-S', 'A3-S semiquavers, 3/8', 'A4-S 6/8; RST', 'A5-S syncopation', 'A6-S triplets, 9/8', 'A7-S tempo changes', 'T8-S duplets, triplets'],
  oddmeter: ['—', '—', '—', '—', '—', '—', 'A6-S 5/4, 5/8, 9/8', 'A7-S 7/8, 7/4', 'T8-S changing time'],
};
const tagsOf = (s: string): AnchorTag[] => {
  const out = new Set<AnchorTag>();
  if (/\[A\]/.test(s)) out.add('A');
  if (/\[I\]|KNOWN_EMPTY/.test(s)) out.add('I');
  if (/CAL|VS|RST|London|Trinity group/.test(s)) out.add('V-repo');
  if (/\b[ATR]\d-[TS]\b|ABRSM|Trinity|\[V-web\]/.test(s)) out.add('V-web');
  return out.size ? [...out] : ['I'];
};
let TABLE: LevelReqRow[] | null = null;
/** The one requirement table: every gating piano sub-area × level from its first level to 8 (§4). */
export function levelReqTable(): LevelReqRow[] {
  if (TABLE) return TABLE;
  TABLE = [];
  for (const s of SUB_AREAS) {
    if (!s.gates || s.first === null) continue;
    for (let L = s.first; L <= 8; L++) {
      const cite = ROW_CITE[s.id]?.[L] ?? (COMBO_NA.has(s.id) ? 'content ladder unchanged (§4.9–§4.10) [V-repo]' : L >= COMBO_FROM ? 'T4-T, T5-T, A6-T, T7-T, T8-T dynamic with touch; count [I]' : 'CAL ladder unchanged [V-repo]');
      TABLE.push({ sub: s.id, L, k: COMBO_NA.has(s.id) ? null : K_REQ[L], F: COMBO_NPS[L], r: Math.round((COMBO_NPS[L] / BENCH_NPS[L]) * 100) / 100, S: slowReq(s.id, L), anchor: tagsOf(cite), cite });
    }
  }
  return TABLE;
}

// ───────────────────────────── R1: the cell pass of a Touch or Time value ─────────────────────────────

/** The base a combination item varies, as the progress side resolves it (the plain drill's level and material). */
export interface ComboBase {
  levelId: string;
  family: string;
  /** The level's content tier. */
  tier: number;
  /** Notes per beat of the plain drill (♩ × npb ÷ 60 = nps). */
  npb: number;
  targetBpm: number;
  mat: ExprMaterial;
  /** The base's piano sub-area (its step's row), when it has one. */
  sub?: PianoSubId;
  /** The base's instrument (absent: piano), for its own arpeggio factor (SPEC-TEMPO-ARC §5.7). */
  inst?: TierInst;
}
export type BaseResolver = (plainId: string, st: ItemState) => ComboBase | null;

/** The cell record prefix (AM §2.1); the unit is axis value × base family (VAR §9 supply), the tier is the record's. */
export const CELL_PREFIX = 'cell:';
const valueKey = (v: ExprValue) => (v.axis === 'loud-shape' && v.from ? `${v.value}-${v.from}` : v.value);
export const cellId = (v: ExprValue, family: string): string => `${CELL_PREFIX}${v.axis}:${valueKey(v)}:${family}`;
/** The axis a cell record is for (its sub-area via AXIS_INFO), or null. */
export function cellAxis(id: string): ExprAxis | null {
  if (!id.startsWith(CELL_PREFIX)) return null;
  const a = id.slice(CELL_PREFIX.length).split(':')[0] as ExprAxis;
  return a in AXIS_INFO ? a : null;
}
/** The piano sub-area a cell record counts in. */
export const cellSub = (id: string): PianoSubId | undefined => {
  const a = cellAxis(id);
  return a ? AXIS_INFO[a].sub : undefined;
};
/** AM §1: a cell passes with ≥ 3 clean takes in ≥ 2 sessions. */
export const CELL_TAKES = 3;
export const CELL_SESSIONS = 2;

const tempoOf = (b: ComboBase, bpm: number): TakeTempo => ({ nps: (bpm * b.npb) / 60, line: b.mat.line, m: b.tier, targetNps: (b.targetBpm * b.npb) / 60, ...(b.sub === 'arpeggios' ? { factor: ARPEGGIO_FACTOR[b.inst ?? BOUNDARY_DEFAULTS.instrumentDefault] } : {}) });
const sessionsOfTimes = (ts: number[]): number => {
  let n = 0;
  let last = -Infinity;
  for (const t of [...ts].sort((a, b) => a - b)) if (t - last >= SESSION_GAP_MS) ((n += 1), (last = t));
  return n;
};

export interface CellRecord {
  exerciseId: string;
  tier: number;
  key: null;
  at: number;
  sub: PianoSubId;
}
/**
 * R1: the cell records of a learner's combination items. Each clean counting take of a combination (`:x-` item,
 * passLog: R7 — notes, tempo and every measured axis met) writes one entry per value at that value's `comboTier`; a unit
 * passes at the highest tier t with ≥ 3 of its entries at ≥ t in ≥ 2 sessions, dated at the entry that completed it.
 * `skipSub`: sub-areas not measured on this input (Touch on the microphone). Only Touch and Time values write cells.
 */
export function comboCells(items: Record<string, ItemState | undefined>, resolve: BaseResolver, o: { skipSub?: (s: PianoSubId) => boolean } = {}): CellRecord[] {
  const units = new Map<string, { sub: PianoSubId; takes: { at: number; tier: number }[] }>();
  for (const st of Object.values(items)) {
    if (!st || !isExprId(st.itemId) || !st.passLog?.length) continue;
    const b = resolve(plainOfExpr(st.itemId), st);
    if (!b) continue;
    for (const v of parseExpr(st.itemId)) {
      const sub = AXIS_INFO[v.axis].sub;
      const area = SUB_AREA[sub].area;
      if ((area !== 'touch' && area !== 'time') || o.skipSub?.(sub)) continue;
      const id = cellId(v, b.family);
      const u = units.get(id) ?? units.set(id, { sub, takes: [] }).get(id)!;
      for (const e of st.passLog) {
        if (area === 'touch' && e.src === 'mic') continue; // Touch is measured on MIDI only (AM §2.8)
        const at = Date.parse(e.at);
        const tier = comboTier(v, b.mat, tempoOf(b, e.bpm));
        if (Number.isFinite(at) && tier !== null) u.takes.push({ at, tier });
      }
    }
  }
  const out: CellRecord[] = [];
  for (const [id, u] of units) {
    const tiers = [...new Set(u.takes.map((x) => x.tier))].sort((a, b) => b - a);
    for (const t of tiers) {
      const xs = u.takes.filter((x) => x.tier >= t).sort((a, b) => a.at - b.at);
      let at: number | null = null;
      for (let k = CELL_TAKES; k <= xs.length && at === null; k++) if (sessionsOfTimes(xs.slice(0, k).map((x) => x.at)) >= CELL_SESSIONS) at = xs[k - 1].at;
      if (at !== null) {
        out.push({ exerciseId: id, tier: t, key: null, at, sub: u.sub });
        break;
      }
    }
  }
  return out.sort((a, b) => a.at - b.at || (a.exerciseId < b.exerciseId ? -1 : 1));
}

// ───────────────────────────── the other variation axes' cell records (owner 2026-12-18) ─────────────────────────────

/** A variation axis that is not an expression value (`:reg-`, `:rhy-`, `:split-`, `:col-`, `:con-` suffixes of the plain id,
 *  variationAxes axisVarSuffix). Licks are no entry here: a lick take is a catalogue item (k-keylick) and credits
 *  Improvisation › vocabulary through the normal pass writers. */
export type VarAxisKind = 'reg' | 'rhy' | 'split' | 'col' | 'con' | 'rte' | 'start';
const VAR_SUFFIX = /:(reg|rhy|split|col|con|rte|start)-([a-z0-9-]+?)(?=:(?:reg|rhy|split|col|con|rte|start)-|$)/g;
/** The plain id and the axis values a non-expression variation item carries, or null (a plain or expression item). */
export function parseAxisVariant(id: string): { plain: string; vars: { kind: VarAxisKind; value: string }[] } | null {
  if (isExprId(id)) return null;
  const vars: { kind: VarAxisKind; value: string }[] = [];
  let first = -1;
  for (const m of id.matchAll(VAR_SUFFIX)) {
    if (first < 0) first = m.index!;
    vars.push({ kind: m[1] as VarAxisKind, value: m[2] });
  }
  return vars.length ? { plain: id.slice(0, first), vars } : null;
}
/** The sub-area an axis variation's take credits (owner 2026-12-18): another octave, a hand split and an improvisation
 *  constraint the sub-area of the exercise they vary; a dotted rhythm Time (subdivision); a colour Harmony (the base's own
 *  Harmony sub-area, else Building chords, until SPEC-HARMONY-ORDER's teaches tags name the step). */
export function axisVariantHome(kind: VarAxisKind, base: Pick<ComboBase, 'sub'>, value?: string): PianoSubId | null {
  if (kind === 'rhy') return 'subdivision';
  // a voicing route credits its own stated sub-area (voicingRoutes.ts); the start voicing the alternating routes' (Connecting chords)
  if (kind === 'rte') return (value && routeById(value)?.sub) || 'build';
  if (kind === 'start') return 'connect';
  if (kind === 'col') return base.sub && SUB_AREA[base.sub].area === 'harmony' ? base.sub : 'build';
  return base.sub ?? null;
}
/** `cell:var:<axis>:<sub>:<value>:<family>` — the unit is the axis value × the base family, in its home sub-area. */
export const varCellId = (kind: VarAxisKind, sub: PianoSubId, value: string, family: string): string => `${CELL_PREFIX}var:${kind}:${sub}:${value}:${family}`;
/** The sub-area a `cell:var:` record counts in, or undefined. */
export function varCellSub(id: string): PianoSubId | undefined {
  const p = id.startsWith(`${CELL_PREFIX}var:`) ? id.split(':') : null;
  const sub = p?.[3];
  return sub && sub in SUB_AREA ? (sub as PianoSubId) : undefined;
}
/**
 * The cell records of the learner's axis-variation items (register, dotted rhythm, hand split, colour, improvisation
 * constraints), beside `comboCells` and by the same rule (AM §1: ≥ 3 clean counting takes in ≥ 2 sessions, dated at the take
 * that completed it). A clean counting take of the variation item is its own `passLog` entry, written by the normal pass
 * writer (ladder.ts applyTake); the cell is sub-area evidence at the base's content tier. It reads no base record and writes
 * none: the plain item's pass is frozen and never sees a variation take.
 */
export function variantCells(items: Record<string, ItemState | undefined>, resolve: BaseResolver, o: { skipSub?: (s: PianoSubId) => boolean } = {}): CellRecord[] {
  const units = new Map<string, { sub: PianoSubId; tier: number; takes: number[] }>();
  for (const st of Object.values(items)) {
    if (!st || !st.passLog?.length) continue;
    const pv = parseAxisVariant(st.itemId);
    if (!pv) continue;
    const b = resolve(pv.plain, st);
    if (!b) continue;
    for (const v of pv.vars) {
      const sub = axisVariantHome(v.kind, b, v.value);
      if (!sub || o.skipSub?.(sub)) continue;
      const id = varCellId(v.kind, sub, v.value, b.family);
      const u = units.get(id) ?? units.set(id, { sub, tier: b.tier, takes: [] }).get(id)!;
      for (const e of st.passLog) {
        const at = Date.parse(e.at);
        if (Number.isFinite(at)) u.takes.push(at);
      }
    }
  }
  const out: CellRecord[] = [];
  for (const [id, u] of units) {
    const xs = u.takes.sort((a, b) => a - b);
    let at: number | null = null;
    for (let k = CELL_TAKES; k <= xs.length && at === null; k++) if (sessionsOfTimes(xs.slice(0, k)) >= CELL_SESSIONS) at = xs[k - 1];
    if (at !== null) out.push({ exerciseId: id, tier: u.tier, key: null, at, sub: u.sub });
  }
  return out.sort((a, b) => a.at - b.at || (a.exerciseId < b.exerciseId ? -1 : 1));
}

// ───────────────────────────── SPEC-EVIDENCE-RULE §2: direct-tier evidence ─────────────────────────────

/** §0: a skill counts when shown clean in this many separate sessions (≥ COLD_GAP_H apart, memory `sessions-not-days`). */
export const EVIDENCE_SESSIONS = 2;
/** The value a direct-tier cell is keyed by (`cell:<axis>:piece:<pieceKey>`): one cell per piece and sub-area. */
export const PIECE_CELL_VALUE = 'piece';
/**
 * One unit of direct-tier evidence, beside `comboTier`: material that owns its marks (a piece: `exprOpen` is null, so a
 * combination grade never reaches it) is credited at its own level. `sessions`: one evidence entry per session (its time,
 * ms; sessions are counted on the material's own takes by the caller); `gate`: when the material's own completion
 * condition first held (a piece: fully learned, v:2), null while it does not.
 */
export interface DirectUnit {
  id: string;
  sub: PianoSubId;
  tier: number;
  sessions: readonly number[];
  gate: number | null;
}
/**
 * §1.2 / §2: the cell records of direct-tier units — a unit credits its cell at its own tier once it has evidence entries
 * from EVIDENCE_SESSIONS sessions and its gate holds, dated when the later of the two came true. No threshold is read here:
 * what makes an entry clean is the material's own verdict. A unit listed twice keeps its highest tier, then the earliest.
 */
export function directCells(units: readonly DirectUnit[]): CellRecord[] {
  const best = new Map<string, CellRecord>();
  for (const u of units) {
    if (u.gate === null || !Number.isFinite(u.gate) || !Number.isFinite(u.tier)) continue;
    const xs = u.sessions.filter(Number.isFinite).sort((a, b) => a - b);
    if (xs.length < EVIDENCE_SESSIONS) continue;
    const rec: CellRecord = { exerciseId: u.id, tier: clampL(u.tier), key: null, at: Math.max(xs[EVIDENCE_SESSIONS - 1], u.gate), sub: u.sub };
    const cur = best.get(u.id);
    if (!cur || rec.tier > cur.tier || (rec.tier === cur.tier && rec.at < cur.at)) best.set(u.id, rec);
  }
  return [...best.values()].sort((a, b) => a.at - b.at || (a.exerciseId < b.exerciseId ? -1 : 1));
}

// ───────────────────────────── R3: the `combo` area condition ─────────────────────────────

/** One combination item of the learner (a `:x-` id) with its base, its clean takes (history, warm-ups left out) and the
 *  ceiling its mastery is read against (VL §5.3: the base's best clean ♩ over its last 2 sessions). */
export interface ComboItem {
  id: string;
  combo: ExprCombo;
  base: ComboBase;
  takes: { at: string; bpm: number }[];
  ceil: number;
}
/** The learner's combination items (slow records excluded: a slow take is its own record, R4). */
export function comboItemsOf(items: Record<string, ItemState | undefined>, resolve: BaseResolver, now: number): ComboItem[] {
  const out: ComboItem[] = [];
  for (const st of Object.values(items)) {
    if (!st || !isExprId(st.itemId) || !st.history?.length) continue;
    const combo = parseExpr(st.itemId);
    if (!combo.length || combo.some((v) => v.axis === 'slow')) continue;
    const plain = plainOfExpr(st.itemId);
    const base = resolve(plain, st);
    if (!base) continue;
    out.push({ id: st.itemId, combo, base, takes: st.history.filter((x) => !x.kind && x.bpm > 0).map((x) => ({ at: x.at, bpm: x.bpm })), ceil: comboCeil(items[plain], now) });
  }
  return out;
}
/** VL §5.4 on the takes that meet `ok`: clean at ≥ 95 % of the ceiling in 2 sessions ≥ 2 h apart (R3 item 4: the clean
 *  takes that master it meet the fast test at t — one tempo test, red team #25). */
/** VL §5.4 on all its clean takes (R6: a round draws only mastered combination items). */
export const comboMastered = (ci: ComboItem): boolean => masteredWhere(ci, () => true);
const masteredWhere = (ci: ComboItem, ok: (bpm: number) => boolean): boolean => isMastered({ history: ci.takes.filter((x) => ok(x.bpm)).map((x) => ({ ...x, cv: 0 })) } as unknown as ItemState, ci.ceil);

/** What a `combo` check counts: a material-owned sub-area (the base's sub-area; every axis counts toward k) or a Touch /
 *  Time sub-area (a value it credits; the other axes count, two different slots at Level 8). */
export type ComboScope = { kind: 'material'; subs: ReadonlySet<PianoSubId> } | { kind: 'credited'; subs: ReadonlySet<PianoSubId> };
/**
 * R3 at tier t: ≥ 1 combination item (1) on a base of content tier ≥ t − 2 in the scope (Touch / Time: the credited
 * value's record at comboTier ≥ t), (2) holding ≥ k_req(t) axes beyond the credited one, (3) mastered (VL §5.4), (4) by
 * clean takes that meet the fast test at t.
 */
export function comboMet(t: number, xs: readonly ComboItem[], scope: ComboScope): boolean {
  const need = kReq(t);
  for (const ci of xs) {
    if (scope.kind === 'material') {
      if (!ci.base.sub || !scope.subs.has(ci.base.sub) || ci.base.tier < t - 2 || othersCount(ci.combo) < need) continue;
      if (masteredWhere(ci, (bpm) => (tempoLevel(tempoOf(ci.base, bpm)) ?? -1) >= t)) return true;
    } else
      for (const v of ci.combo) {
        if (!scope.subs.has(AXIS_INFO[v.axis].sub) || othersCount(ci.combo, v) < need) continue;
        if (masteredWhere(ci, (bpm) => (comboTier(v, ci.base.mat, tempoOf(ci.base, bpm)) ?? -1) >= t)) return true;
      }
  }
  return false;
}
/** R3 on the microphone (red team #13): waived for Technique, Harmony, Solo and Comping (Touch is not measured and a Time
 *  partner would couple them to Time). */
export const MIC_WAIVED: ReadonlySet<PianoSubId> = new Set<PianoSubId>(['scales', 'arpeggios', 'fingers', 'hands', 'build', 'connect', 'comping', 'bass', 'lhharmony', 'chordmelody']);
/**
 * R3's waiver (red team B4: keyed on axes and input, never on items): a combination is offerable for the scope when a
 * built, measurable value can ride its material (the one pair table's sub-area × axis cell, pairMatrix.ts) — or, for a
 * credited Touch / Time sub-area, when a built value credits it. Odd meters (no value credits them) and pedal (its value
 * is not built yet) are waived; so is every sub-area in MIC_WAIVED on the microphone.
 */
export function comboSource(scope: ComboScope, o: { mic?: boolean } = {}): boolean {
  const built = EXPR_ROWS.filter((r) => r.built && (!o.mic || AXIS_INFO[r.axis].mic));
  for (const s of scope.subs) {
    if (o.mic && MIC_WAIVED.has(s)) continue;
    if (scope.kind === 'credited') {
      // a value credits it and another axis can ride with it
      const own = built.filter((r) => AXIS_INFO[r.axis].sub === s);
      if (own.length && built.some((r) => !own.some((x) => x.axis === r.axis))) return true;
    } else if (built.some((r) => subAxisFrom(s, r.axis) !== null)) return true;
  }
  return false;
}
/** The R3 scope of a piano area (its rank is the area's, so one combination in any of these sub-areas meets it;
 *  Technique too since owner 2026-12-15). Build, By ear, Reading and Repertoire: n/a (COMBO_NA). */
export const AREA_COMBO_SCOPE: Readonly<Record<string, ComboScope>> = {
  touch: { kind: 'credited', subs: new Set<PianoSubId>(['dynamics', 'articulation', 'balance', 'pedal']) },
  time: { kind: 'credited', subs: new Set<PianoSubId>(['pulse', 'subdivision', 'oddmeter']) },
  harmony: { kind: 'material', subs: new Set<PianoSubId>(['connect']) },
  comping: { kind: 'material', subs: new Set<PianoSubId>(['comping']) },
  solo: { kind: 'material', subs: new Set<PianoSubId>(['bass', 'lhharmony', 'chordmelody']) },
  technique: { kind: 'material', subs: new Set<PianoSubId>(['scales', 'arpeggios', 'fingers', 'hands']) },
};
/** Improvisation's concurrency is its constraint stack (variation.ts pickConstraints, K's improvisation column), not a
 *  `:x-` combination: the stage takes carry no expression value (coach.ts: no candidates on a stage take), so R3 is
 *  waived there until the constraint stacks write a record R3 can read (else Improvisation would stall at Level 3). */
export const COMBO_WAIVED: ReadonlySet<PianoSubId> = new Set<PianoSubId>(['lines', 'vocabulary']);
/** The R3 scope of one piano sub-area (null: n/a). */
export function subComboScope(sub: PianoSubId): ComboScope | null {
  if (COMBO_NA.has(sub) || COMBO_WAIVED.has(sub)) return null;
  const area = SUB_AREA[sub].area;
  return { kind: area === 'touch' || area === 'time' ? 'credited' : 'material', subs: new Set([sub]) };
}

/** Every kind of material the openings of the value table tell apart (expr.ts `ExprMaterial`): what `comboTop` reads them on. */
const MATERIALS: readonly ExprMaterial[] = (['R', 'L', 'RL'] as const).flatMap((hands) =>
  [1, 2, 8].flatMap((bars) =>
    [1, 2, 3, 4].flatMap((cell) =>
      [undefined, 'pattern'].flatMap((role) =>
        [false, true].map((chords) => ({ line: !chords, perHand: 16 * bars, hands, ...(role ? { role } : {}), beats: 16 * bars, bars, cell, triplets: false, eighthPairs: true, thinnable: true, chords, ownMarks: false })),
      ),
    ),
  ),
);
/**
 * R3, owner 2026-12-22: the highest level a combination can count at in a Touch / Time scope — the best grade a built value
 * that credits it has on any material (`gradeLevel`, the one value table: a value added later raises it by itself). A
 * material-owned scope has no such ceiling (every axis counts there, whatever its own grade).
 */
export function comboTop(scope: ComboScope, o: { mic?: boolean } = {}): number {
  if (scope.kind === 'material') return 8;
  let top = -1;
  for (const r of EXPR_ROWS) {
    if (!r.built || !scope.subs.has(AXIS_INFO[r.axis].sub) || (o.mic && !AXIS_INFO[r.axis].mic)) continue;
    for (const m of MATERIALS) top = Math.max(top, gradeLevel({ axis: r.axis, value: r.value }, m) ?? -1);
  }
  return top;
}
/** The rank input of an R3 scope: the `combo` condition and its tier check, or nothing where it is waived on this input
 *  (n/a, no combination offerable, or none that counts from Level 4). Above the scope's `comboTop` the level's own steps are
 *  enough, beside the combination of that highest level: a learner never jumps over the levels that ask one. `combos` is read
 *  lazily (only a tier ≥ 4 asks). */
export function comboChecks(scope: ComboScope | null, ev: { combos: () => readonly ComboItem[]; mic?: boolean }): { conditions?: AxisCondition[]; tierChecks?: TierChecks } {
  if (!scope || !comboSource(scope, { mic: ev.mic })) return {};
  const top = comboTop(scope, { mic: ev.mic });
  if (top < COMBO_FROM) return {};
  return { conditions: ['combo'], tierChecks: { combo: { source: (t) => t >= COMBO_FROM, met: (t) => comboMet(Math.min(t, top), ev.combos(), scope) } } };
}

// ───────────────────────────── R4: the `slow` condition in Time ─────────────────────────────

/** A slow record (`<id>:x-slow-<♩>`, VL §9.6: its own record, never a fast take) with its base. */
export interface SlowItem {
  id: string;
  bpm: number;
  base: ComboBase;
  takes: { at: string; bpm: number }[];
}
/** The learner's slow records. */
export function slowItemsOf(items: Record<string, ItemState | undefined>, resolve: BaseResolver): SlowItem[] {
  const out: SlowItem[] = [];
  for (const st of Object.values(items)) {
    if (!st || !isExprId(st.itemId) || !st.history?.length) continue;
    const combo = parseExpr(st.itemId);
    const v = combo.length === 1 && combo[0].axis === 'slow' ? Number(combo[0].value) : NaN;
    if (!Number.isFinite(v)) continue;
    const base = resolve(plainOfExpr(st.itemId), st);
    if (base) out.push({ id: st.itemId, bpm: v, base, takes: st.history.filter((x) => !x.kind && x.bpm > 0).map((x) => ({ at: x.at, bpm: x.bpm })) });
  }
  return out;
}
/** R4 at tier t for a Time sub-area: ≥ 1 slow record at S(t) or slower on material of content tier ≥ t − 2 (red team
 *  #17), clean and mastered (2 sessions ≥ 2 h apart, VL §5.4 read at the slow ♩ itself). */
export function slowMet(t: number, xs: readonly SlowItem[], sub: PianoSubId): boolean {
  const floor = slowReq(sub, t);
  if (floor === null) return true;
  return xs.some((s) => s.bpm <= floor && s.base.tier >= t - 2 && isMastered({ history: s.takes.filter((x) => x.bpm <= floor + 0.5).map((x) => ({ ...x, cv: 0 })) } as unknown as ItemState, s.bpm));
}
/** Whether a slow take is served (a built `slow` value in the one value table). None is yet (VL §9.6: the coach's own slow
 *  path writes no record), so R4 is waived everywhere until it is, as the band step is with no band source. */
export const SLOW_SERVED = (): boolean => EXPR_ROWS.some((r) => r.built && r.axis === 'slow');
/** The rank input of R4 for a set of Time sub-areas (the area: Pulse and Subdivision; a sub-area: itself). */
export function slowChecks(subs: readonly PianoSubId[], ev: { slows: () => readonly SlowItem[] }): { conditions?: AxisCondition[]; tierChecks?: TierChecks } {
  const gated = subs.filter((s) => SLOW_FROM[s] !== undefined);
  if (!gated.length || !SLOW_SERVED()) return {};
  // the area: met at t when every gated sub-area that asks at t has its record
  return { conditions: ['slow'], tierChecks: { slow: { source: (t) => gated.some((s) => slowReq(s, t) !== null), met: (t) => gated.every((s) => slowMet(t, ev.slows(), s)) } } };
}
/** Two rank inputs of one area or sub-area as one (conditions and checks joined). */
export function joinChecks(...cs: { conditions?: AxisCondition[]; tierChecks?: TierChecks }[]): { conditions?: AxisCondition[]; tierChecks?: TierChecks } {
  const conditions = cs.flatMap((c) => c.conditions ?? []);
  return conditions.length ? { conditions, tierChecks: Object.assign({}, ...cs.map((c) => c.tierChecks ?? {})) } : {};
}
