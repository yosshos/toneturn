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

import { AXIS_INFO, exprOpen, isExprId, parseExpr, plainOfExpr, slotOf, type ExprAxis, type ExprCombo, type ExprMaterial, type ExprValue } from './drills/expr';
import { SESSION_GAP_MS, SLOW_FLOOR } from './drills/load';
import { BENCH_NPS, COMBO_NPS } from './drills/stages';
import { SUB_AREA, SUB_AREAS, type PianoSubId } from './subAreas';
import type { ItemState } from './drills/types';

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
 *  lines); `m`: the base's content tier; `targetNps`: the base's own target; `factor`: arpeggios 0.78 (CAL §5.1 item 7). */
export interface TakeTempo {
  nps: number;
  line: boolean;
  m: number;
  targetNps: number;
  factor?: number;
}
/** The arpeggio factor of the fast target (CALIBRATION-PIANO-GRADES §5.1 item 7). */
export const ARPEGGIO_FACTOR = 0.78;
/** The fast target at L on this material (nps), or null above the material floor (L > m + 2). */
export function fastNeed(L: number, t: Omit<TakeTempo, 'nps'>): number | null {
  if (L > t.m + 2) return null;
  const F = COMBO_NPS[clampL(L)];
  return t.line ? F * (t.factor ?? 1) : (t.targetNps * F) / BENCH_NPS[clampL(t.m)];
}
/** §2.3 `tempoLevel`: the highest level whose fast condition the take meets (null: none). */
export function tempoLevel(t: TakeTempo): number | null {
  let best: number | null = null;
  for (let L = 0; L <= 8; L++) {
    const need = fastNeed(L, t);
    if (need === null || t.nps < need - 1e-9) break;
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
export const COMBO_NA: ReadonlySet<PianoSubId> = new Set<PianoSubId>(['build', 'melodic', 'harmonic', 'transpose', 'sing', 'reading', 'pieces', 'memory']);
/** §4.1–§4.7 per-level anchors of the Touch and Time rows (the §1 cells), short; other rows use the common anchor. */
const ROW_CITE: Partial<Record<PianoSubId, string[]>> = {
  dynamics: ['A0-S f, p; T0-T mf', 'A1-S mf, mp, hairpins, accents', 'A2-S pp; T2-T f or p HT', 'T3-T f or p HT; offbeats [I]', 'T4-T dynamic + touch; cross-accents [I]', 'A5-S ff; T5-T', 'T6-T f / mf / p', 'T7-T cresc./dim. p–f–p', 'T8-S ff and pp, a level per hand'],
  articulation: ['R0-T, A0-S legato and staccato', 'A1-S slurs; T1-T 1 octave', 'A2-S ties', 'T3-S slurs', 'T4-T legato or staccato', 'A5-T staccato HS; portato [I]', 'A6-T legato or staccato HT', 'A7-T staccato 3rds', 'A8-T staccato 6ths; T8-S tenuto'],
  balance: ['—', 'Trinity group 1 tone and balance', 'KNOWN_EMPTY', 'Trinity G3; top [I]', 'CAL §3.6 Alberti', 'KNOWN_EMPTY', 'CAL §3.6 [I]', 'KNOWN_EMPTY', 'T8-S a level per hand'],
  pedal: ['—', '—', '—', '—', 'T5-S, A6-S; CAL §3.8', 'T5-S', 'T6-S unmarked pedalling', 'T7-S pedalling essential', 'T8-S'],
  pulse: ['A0, T0 clap the pulse', 'A1 strong beat', 'ABRSM Jazz G1–2', 'sparse click [A]; RST', 'A4-S pause; VS §10.1 [A]; RST', '1-only [A]; A5-S', 'RST; London', 'every 2 bars [A]', 'every 4 bars [A]'],
  subdivision: ['—', '—', 'A2-S', 'A3-S semiquavers, 3/8', 'A4-S 6/8; RST', 'A5-S syncopation', 'A6-S triplets, 9/8', 'A7-S tempo changes', 'T8-S duplets, triplets'],
  oddmeter: ['—', '—', '—', '—', '—', '—', 'A6-S 5/4, 5/8, 9/8', 'A7-S 7/8, 7/4', 'T8-S changing time'],
};
const tagsOf = (s: string): AnchorTag[] => {
  const out = new Set<AnchorTag>();
  if (/\[A\]/.test(s)) out.add('A');
  if (/\[I\]|KNOWN_EMPTY/.test(s)) out.add('I');
  if (/CAL|VS|RST|London|Trinity group/.test(s)) out.add('V-repo');
  if (/\b[ATR]\d-[TS]\b|ABRSM|Trinity/.test(s)) out.add('V-web');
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

const tempoOf = (b: ComboBase, bpm: number): TakeTempo => ({ nps: (bpm * b.npb) / 60, line: b.mat.line, m: b.tier, targetNps: (b.targetBpm * b.npb) / 60, ...(b.sub === 'arpeggios' ? { factor: ARPEGGIO_FACTOR } : {}) });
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
