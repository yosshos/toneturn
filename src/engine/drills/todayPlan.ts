// Today's technique block from the key × exercise matrix (docs/BUILD-PLAN-2026-11.md phase 2, D2–D3): one plan for
// the day, run from today's workout and from the technique screen alike (never two "todays"). About half its cells come
// from the key of the week (in teaching order), the rest weakest-first (or the player's chosen view) from every key;
// maintenance — closed cells due for review by the FSRS (growing intervals), the most overdue first — sits inside the
// block (D2: 15–20 % of the technique share). Cells resting after a plateau are skipped (matrixOrder). Pure.

import type { FamilyDef } from './generate';
import { cellItemIds, cellKey, fillMinutes, sharedMaterial, matrixOrder, type MatrixCell, type MatrixGroup, type MatrixView } from './keyMatrix';
import { allocateSlots, drawStyle, seedOf, tierShares, type StyleFocus, type StyleTier } from '../styleFocus';
import { type WeightedFocus } from '../trackRecord';
import type { StyleId } from '../styles';

/** Why a cell is in today's plan (SPEC-PATH-TODAY-PRACTICE §2 "why today"). */
/** 'confirm': a quick confirmation take of an unconfirmed step (SPEC-LEVEL-TEST-ADAPTIVE §6.6). */
/** 'check': the return session's cold check of something already passed (comeback.ts, owner 2026-12-22). */
export type CellWhy = 'week' | 'strengthen' | 'review' | 'style' | 'confirm' | 'check';
export interface PlanCell {
  cell: MatrixCell;
  why: CellWhy;
}

/** D3: the key of the week's share of the technique block. */
export const WEEK_SHARE = 0.5;
/** D2: maintenance (closed cells revisited) inside the technique share. */
export const MAINT_SHARE = 0.15;
/** SPEC-STYLE-FOCUS §4–5: the style block's (H) share of the technique block, split 60/30/10 by the focus. */
export const STYLE_SHARE = 0.15;

const DEFAULT_ORDER = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];

export interface TechPlanOpts {
  /** The block's minutes. */
  minutes: number;
  /** The key of the week (null: none — the whole block by the view). */
  weekRoot: number | null;
  weekGroup?: MatrixGroup;
  /** The order of the rest (the player's view, remembered; default weakest first). */
  view?: MatrixView;
  keyOrder?: number[];
  /** SPEC-STYLE-FOCUS: the focus (block H's 60/30/10) and the day (its rounding). Absent: block H runs as any block. */
  focus?: StyleFocus;
  day?: string;
}

/**
 * SPEC-STYLE-FOCUS §4: today's style cells (block H) within `minutes` — about 60 % from the main style, 30 % from the
 * "also" styles, 10 % from the rest (never zero over the weeks: the day's seed rounds the fractions). Inside a tier the
 * neediest cell first, one style after another.
 */
export function pickStyleCells(cells: MatrixCell[], focus: StyleFocus, minutes: number, day: string): MatrixCell[] {
  const open = matrixOrder(cells.filter((c) => c.block === 'H' && c.style), 'weak').filter((c) => c.need.s < 2 && !c.need.cool);
  if (!open.length || minutes <= 0) return [];
  const avg = open.reduce((n, c) => n + c.minutes, 0) / open.length;
  const n = Math.max(1, Math.round(minutes / Math.max(0.5, avg)));
  const present = [...new Set(open.map((c) => c.style as StyleId))];
  const out: MatrixCell[] = [];
  // SPEC-TRACKS §3 (T3): with the track split the weights alone draw every slot (a style with no weight is not drawn)
  const wf = focus as WeightedFocus;
  if (wf.byWeight && wf.w) {
    for (let k = 0; k < n; k++) {
      const left = present.filter((x) => (wf.w![x] ?? 0) > 0 && open.some((c) => c.style === x && !out.includes(c)));
      if (!left.length) break;
      const st = drawStyle(left, (x) => wf.w![x] ?? 0, seedOf(`${day}|w|${k}`)) ?? left[0];
      const c = open.find((x) => x.style === st && !out.includes(x));
      if (c) out.push(c);
    }
    return out;
  }
  const slots = allocateSlots(n, tierShares(focus, present), seedOf(`${day}|styleblock`));
  for (const t of ['main', 'also', 'rest'] as StyleTier[]) {
    // (a track record's 'exposure' style is the old "rest": SPEC-WORKOUT-SUBAREA §8)
    const pool = open.filter((c) => (c.tier === 'exposure' ? 'rest' : c.tier ?? 'rest') === t);
    // one style after another inside the tier (the rest: a different style each day first)
    const styles = [...new Set(pool.map((c) => c.style as StyleId))];
    const rot = styles.length ? Math.floor(seedOf(`${day}|${t}`) * styles.length) : 0;
    const order = [...styles.slice(rot), ...styles.slice(0, rot)];
    // SPEC-STYLE-FOCUS §4 / §9.2: a focus carrying THE weights (trackRecord.weightedFocus → styleWeight) draws each slot's
    // style by them — the rest by taste (liked ×2, declined ×0.4) — instead of in turn
    const w = (focus as WeightedFocus).w;
    let k = 0;
    while (slots[t] > 0 && pool.some((c) => !out.includes(c))) {
      const left = styles.filter((x) => pool.some((c) => c.style === x && !out.includes(c)));
      const st = w ? (drawStyle(left, (x) => w[x] ?? 0, seedOf(`${day}|${t}|${k++}`)) ?? left[0]) : order[k++ % order.length];
      const c = pool.find((x) => x.style === st && !out.includes(x));
      if (c) {
        out.push(c);
        slots[t]--;
      }
    }
  }
  return out;
}

const sum = (cs: MatrixCell[]) => cs.reduce((n, c) => n + c.minutes, 0);

/**
 * Maintenance (SPEC-DAILY-WORKOUT §4): the closed cells due for review on `day` (FSRS, keyMatrix.cellDue), the most
 * overdue first; without a day every closed cell, by its due date. Ties: the longest since played, key order, teaching
 * order.
 */
export function dueClosed(cells: MatrixCell[], day: string | undefined, order: number[] = DEFAULT_ORDER): MatrixCell[] {
  const end = day ? `${day}T23:59:59.999Z` : null;
  return cells
    .filter((c) => c.need.s === 2 && (!end || (c.need.due ?? '') <= end))
    .sort((a, b) => (a.need.due ?? '').localeCompare(b.need.due ?? '') || a.need.last.localeCompare(b.need.last) || order.indexOf(a.root) - order.indexOf(b.root) || a.i - b.i);
}

/** Today's technique cells: review (closed cells due, most overdue first) → the key of the week → the rest by the view. */
export function todayTechPlan(all: MatrixCell[], o: TechPlanOpts): PlanCell[] {
  // (the plan chooses the keys of the learner's level only: practice/plannedKeys.ts)
  const cells = all.filter((c) => !c.outKey);
  const minutes = Math.max(1, o.minutes);
  const order = o.keyOrder ?? DEFAULT_ORDER;
  const taken = new Set<string>();
  // (one exercise in one key is one cell: a cell whose items another cell taken already holds is not taken again — sharedMaterial)
  const shared = sharedMaterial(cells);
  const takenMat = new Set<string>();
  const fresh = (c: MatrixCell): boolean => !taken.has(cellKey(c)) && !takenMat.has(shared.get(cellKey(c)) ?? '');
  const take = (cs: MatrixCell[], why: CellWhy): PlanCell[] =>
    cs.filter(fresh).map((c) => {
      taken.add(cellKey(c));
      const m = shared.get(cellKey(c));
      if (m) takenMat.add(m);
      return { cell: c, why };
    });
  // Maintenance: closed cells revisited at growing intervals (the FSRS) — the most overdue first.
  const closed = dueClosed(cells, o.day, order);
  const maintBudget = closed.length ? minutes * MAINT_SHARE : 0;
  const review: MatrixCell[] = [];
  for (const c of closed) {
    // a due cell over what is left of the budget is skipped, not the end: smaller due cells still fit
    if (sum(review) + c.minutes > maintBudget) continue;
    review.push(c);
  }
  const plan = take(review, 'review');
  let left = minutes - sum(review);
  // SPEC-STYLE-FOCUS §4–5: with a focus, block H has its own slice (60/30/10) and stays out of the other parts.
  const styled = !!o.focus && cells.some((c) => c.block === 'H');
  const notH = (c: MatrixCell) => !styled || c.block !== 'H';
  if (styled) {
    const st = pickStyleCells(cells.filter((c) => !taken.has(cellKey(c))), o.focus!, left * STYLE_SHARE, o.day ?? '');
    plan.push(...take(st, 'style'));
    left -= sum(st);
  }
  // The key of the week: its open cells in teaching order, about half of what is left.
  if (o.weekRoot !== null) {
    const g = o.weekGroup ?? 'major';
    const wk = cells.filter((c) => notH(c) && c.root === o.weekRoot && c.group === g && c.need.s < 2 && !c.need.cool).sort((a, b) => a.i - b.i);
    if (wk.length) {
      const w = fillMinutes(wk, left * WEEK_SHARE);
      plan.push(...take(w, 'week'));
      left -= sum(w);
    }
  }
  // The rest: weakest first (or the chosen view) from every key, to the block's minutes.
  if (left >= 1 || plan.length === 0) {
    const rest = matrixOrder(cells.filter(notH), o.view ?? 'weak', order).filter((c) => !taken.has(cellKey(c)));
    plan.push(...take(fillMinutes(rest, Math.max(1, left)), 'strengthen'));
  }
  return plan;
}

/**
 * The key of the week from the matrix (BUILD-PLAN §0.2: one per-key model): the key whose open cells are weakest (the
 * lowest mean share of target), the never-played counted as 0; ties by the player's key order. Null when nothing is open.
 */
export function weekKeyFromMatrix(cells: MatrixCell[], group: MatrixGroup = 'major', keyOrder: number[] = DEFAULT_ORDER, /** B3 §3.4: the key suggestion's rank by B7a key state (practice/keyRound keySuggestRank; lower first) — required keys not passed yet first, then fading, then the rest; absent = need only. */ prefer?: (root: number) => number): number | null {
  const rows = new Map<number, MatrixCell[]>();
  for (const c of cells) if (c.group === group && !c.outKey && c.need.s < 2 && !c.need.cool) rows.set(c.root, [...(rows.get(c.root) ?? []), c]);
  if (!rows.size) return null;
  const mean = (cs: MatrixCell[]) => cs.reduce((n, c) => n + c.need.share, 0) / cs.length;
  const pr = (r: number) => (prefer ? prefer(r) : 0);
  return [...rows.entries()].sort((a, b) => pr(a[0]) - pr(b[0]) || mean(a[1]) - mean(b[1]) || keyOrder.indexOf(a[0]) - keyOrder.indexOf(b[0]))[0][0];
}

/**
 * The key of the week as a level's key (D3 with the minor rows): a level in the week's own group plays the week's root;
 * a major level in a minor week plays its relative major (the same signature: C minor → E♭), a minor level in a major
 * week its relative minor (C → A minor). One answer for a path step's run and its "full practice" (the key page).
 */
export function weekKeyForLevel(week: { root: number; group: MatrixGroup } | null | undefined, levelMinor: boolean): number | null {
  if (!week) return null;
  const r = ((week.root % 12) + 12) % 12;
  if ((week.group === 'minor') === levelMinor) return r;
  return week.group === 'minor' ? (r + 3) % 12 : (r + 9) % 12;
}

/** The Monday-based week number (for alternating the week key's group). */
const weekNo = (week: string) => Math.floor(Date.parse(`${week}T12:00:00Z`) / (7 * 86400000));

/**
 * D3 with the minor rows (SPEC-DAILY-WORKOUT §1, T2+): the key of the week alternates week by week between the major and
 * the harmonic-minor rows (even weeks major, odd weeks minor), each by need inside its rows; when one group has nothing
 * open, the other one. Without minor rows, always major.
 */
export function weekGroupFor(cells: MatrixCell[], week: string): MatrixGroup {
  const open = (g: MatrixGroup) => cells.some((c) => c.group === g && !c.outKey && c.need.s < 2 && !c.need.cool);
  if (!open('minor')) return 'major';
  if (!open('major')) return 'minor';
  return weekNo(week) % 2 === 0 ? 'major' : 'minor';
}

/**
 * The plan as one coach family (the coach walks it cell by cell: one-key levels, in the plan's order).
 * `reserve` (owner 2026-12-23): the cells served when the plan is played and the block still has time — other exercises of
 * the same area at the learner's level, then of another area due today (dailyPlan.ts), never one the plan holds.
 */
export function planFamily(plan: PlanCell[], title = { en: "Today's drills", he: 'התרגילים של היום' }, reserve: PlanCell[] = []): FamilyDef {
  const all = [...plan, ...reserve];
  return { id: 'scales', title, levels: all.map((p, k) => ({ ...p.cell.level, level: k + 1, ...(p.why === 'confirm' || p.why === 'check' ? { confirm: true as const } : {}), ...(p.why === 'check' ? { each: true as const } : {}) })), ...(reserve.length ? { planned: plan.length } : {}) } as FamilyDef;
}

/** What a frozen plan keeps for the day (the cells by identity, their reasons, their items, where the run stopped). */
export interface FrozenPlan {
  day: string;
  minutes: number;
  cells: string[];
  why: CellWhy[];
  items: string[];
  /** The coach's step reached (resume at the cell). */
  at: number;
}

export function freezePlan(plan: PlanCell[], day: string, minutes: number): FrozenPlan {
  return { day, minutes, cells: plan.map((p) => cellKey(p.cell)), why: plan.map((p) => p.why), items: [...new Set(plan.flatMap((p) => cellItemIds(p.cell)))], at: 0 };
}

/**
 * Never lose progress: today's kept plan when the block's length (or the view) changes. The cells already reached
 * (up to `at`) stay where they are; with `keepRest` the kept cells after them stay too (a longer block: "+2 min"); then
 * cells from the fresh plan not yet in it fill to `minutes`. A shorter block trims the tail, never a reached cell.
 */
export function resizePlan(kept: PlanCell[], fresh: PlanCell[], minutes: number, at: number, keepRest = true): PlanCell[] {
  const out = kept.slice(0, keepRest ? kept.length : Math.max(0, at + 1));
  const has = new Set(out.map((p) => cellKey(p.cell)));
  let total = sum(out.map((p) => p.cell));
  for (const p of fresh) {
    if (total >= minutes) break;
    if (has.has(cellKey(p.cell))) continue;
    out.push(p);
    has.add(cellKey(p.cell));
    total += p.cell.minutes;
  }
  while (out.length > at + 1 && total - out[out.length - 1].cell.minutes >= minutes) total -= out.pop()!.cell.minutes;
  return out;
}

/** A frozen plan back on today's matrix (cells that left the matrix — a tier change — drop out). */
export function thawPlan(f: FrozenPlan, cells: MatrixCell[]): PlanCell[] {
  const by = new Map(cells.map((c) => [cellKey(c), c]));
  return f.cells.flatMap((k, i) => {
    const c = by.get(k);
    return c ? [{ cell: c, why: f.why[i] ?? 'strengthen' }] : [];
  });
}

/**
 * SPEC-DAILY-WORKOUT §5: when the tier rises and new cells open, "+N new exercises opened". `prev`: what was seen last
 * (tier and cell count). Returns the cells gained by a tier change (0 without one, or on the first look).
 */
export function openedByTier(prev: { tier: number; n: number } | null, tier: number, n: number): number {
  if (!prev || tier <= prev.tier) return 0;
  return Math.max(0, n - prev.n);
}

/** SPEC-DAILY-WORKOUT §2: "an exercise through the 12 keys ≈ N minutes" — a rung's estimated minutes over its keys. */
export function rungMinutes(cells: MatrixCell[], rung: string, group: MatrixGroup): number {
  return cells.filter((c) => c.rung === rung && c.group === group).reduce((n, c) => n + c.minutes, 0);
}

/** How many of each reason (the button's line: "4 in the key of the week · 3 to strengthen · 1 review"). */
export function whyCounts(plan: { why: CellWhy }[]): Record<CellWhy, number> {
  const out: Record<CellWhy, number> = { week: 0, strengthen: 0, review: 0, style: 0, confirm: 0, check: 0 };
  for (const p of plan) out[p.why]++;
  return out;
}
