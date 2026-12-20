// SPEC-CROSS-MODULE-CREDIT (v2): practice anywhere counts toward today's plan. ONE credit function: `matchTake` decides
// where a take belongs (a block of today's plan, or off plan with a reason); `creditDay` turns the day's log into block
// progress with DA's rules (the sounding minimum, the wall-clock idle guard, the per-cell cap, the clamp). Every module's
// take end builds a `TakeFact` and goes through `ui/dayCreditStore.ts` `recordTake`; nothing else adds to a block.
// Pure: no React, no storage.

import type { CourseId } from './courses';
import type { DomainId } from './rating';
import type { SkillId } from './lesson';
import type { BlockTarget, KeyGroup } from './workout2';

// ---------------------------------------------------------------- constants (§2.4, §2.4a: set from real takes)

/** A take credits only when it sounded at least this long… */
export const SOUND_MIN_MS = 1000;
/** …and at least this share of its own expected length (its notes at its tempo). */
export const SOUND_MIN_SHARE = 0.5;
/** One cell or item gives a block of n cells at most CELL_CAP_SHARE × B ÷ n. */
export const CELL_CAP_SHARE = 3.5;
/** DA §9.1: a sitting whose sounding time E is under this share of its wall time is capped at E ÷ IDLE_GUARD. */
export const IDLE_GUARD = 0.3;
/** creditTodayTake's "same sitting" window: the active time since the previous take counts when it was this recent. */
export const SITTING_GAP_MS = 5 * 60000;
/** The log keeps at most this many rows a day (the row travels as one `ax:` row, under 24 KB). */
export const LOG_MAX = 150;
/** Readers look this many days back. */
export const KEEP_DAYS = 14;

// ---------------------------------------------------------------- types (§2.1, §2.5)

export type TakeModule = 'drills-key' | 'drills-topic' | 'workout' | 'piece' | 'licks' | 'ear' | 'reading' | 'voice' | 'game' | 'improv' | 'path' | 'teacher';

export interface TakeFact {
  course: CourseId;
  module: TakeModule;
  /** The module's session id (a reload that resumes the session keeps it). */
  sitting: string;
  /** The matrix cell key `group:root:rung`, when the caller knows it. */
  cell?: string;
  item?: string;
  family?: string;
  level?: string;
  sight?: true;
  piece?: string;
  /** A tune Role take (the tunes take store's tune id). */
  tune?: string;
  area?: DomainId;
  skill?: SkillId;
  topic?: string;
  game?: string;
  vocal?: { axis?: string; ref?: number };
  /** The key played (improv; drills carry it in the item id). */
  key?: { root: number; group: KeyGroup };
  /** Improv studio takes: improvisation or grooves / fills / trading. */
  mode?: 'improv' | 'grooves';
  path?: string;
  assignment?: string;
  /** Inside the workout: the block is known (creditBlock / creditLive); matching is skipped. */
  block?: string;
  /** The take's active time (the one input log), before the clamp. */
  activeMs: number;
  /** The take's sounding time (E). */
  soundingMs: number;
  /** The take's own expected length (its notes at its tempo); absent = no share check (answers, live blocks). */
  expectedMs?: number;
}

export type OffReason = 'key' | 'piece' | 'exercise' | 'area' | 'game-only' | 'other-course' | 'none';
/** What the note names on the plan's side (the UI turns it into words in both languages). */
export type PlanTarget = { kind: 'key'; root: number; group: KeyGroup } | { kind: 'piece'; piece: string } | { kind: 'level'; family: string; level: string } | { kind: 'areas'; areas: DomainId[] } | { kind: 'none' };
export type PlanMatch = { kind: 'block'; blockKey: string } | { kind: 'off'; reason: OffReason; planTarget: PlanTarget };

export interface PlanBlock {
  id: string;
  target: BlockTarget;
  minutes: number;
  /** Frozen at build time: matrix cells (cellKey) and item ids a take can fill from outside (§2.5). */
  cells?: string[];
  items?: string[];
}
export interface DayPlan {
  course: CourseId;
  /** When the first device built it (ISO); the earlier wins a creation race. */
  created: string;
  device: string;
  /** +1 on every edit (a goal change, +5 min, an edited block); the higher wins. */
  rev: number;
  total: number;
  blocks: PlanBlock[];
  /** Today's technique cells (keptPlan) and the key of the week, the same on every device. */
  cells: string[];
  week: { root: number; group: KeyGroup } | null;
  view?: string;
  inst?: string;
  at: number;
}
/** A compact fact kept with the row, so `creditDay` can re-match after an edit. */
export type FactKeep = Omit<TakeFact, 'activeMs' | 'soundingMs' | 'expectedMs' | 'sitting'>;
export interface CreditRow {
  /** Credited active ms (takes that passed the sounding minimum). */
  ms: number;
  /** Sounding ms. */
  e: number;
  /** Foreground wall time from the first take to the last. */
  wall: number;
  takes: number;
  cell?: string;
  match: PlanMatch;
  /** The last take (ISO). */
  at: string;
  f: FactKeep;
}
export interface DayCreditDay {
  plan?: DayPlan[];
  log: Record<string, CreditRow>;
}

// ---------------------------------------------------------------- facts

/** The fields of an item id with the key (3rd) and hands (4th) removed: the exercise across keys. */
export const itemShape = (id: string): string => {
  const p = id.split(':');
  if (p.length < 3) return id;
  const out = [p[0], p[1], ...p.slice(p[3] === 'R' || p[3] === 'L' || p[3] === 'RL' ? 4 : 3)];
  return out.join(':');
};
/** The key of a drill item id (root mod 12 and major / minor), or null. */
export function itemKey(id: string): { root: number; group: KeyGroup } | null {
  const p = id.split(':');
  const r = Number(p[2]);
  if (p.length < 3 || !Number.isInteger(r)) return null;
  return { root: ((r % 12) + 12) % 12, group: p.slice(3).includes('m') ? 'minor' : 'major' };
}
/** The target a fact names (the log row's key part). */
export function factKey(f: Pick<TakeFact, 'module'> & Partial<TakeFact>): string {
  if (f.block) return `b:${f.block}`;
  const t = f.cell ?? f.item ?? f.piece ?? f.game ?? f.path ?? f.assignment ?? (f.family ? `${f.family}/${f.level ?? ''}${f.sight ? '/s' : ''}` : '');
  const ax = [f.area, f.skill, f.topic].filter(Boolean).join('/');
  const v = f.vocal ? `v:${f.vocal.axis ?? ''}:${f.vocal.ref ?? ''}` : '';
  const k = f.key ? `k:${f.key.root}:${f.key.group}` : '';
  return [f.module, t || ax || v || k || '-', f.mode ?? ''].join(':').slice(0, 120);
}
const keepOf = (f: TakeFact): FactKeep => {
  const { activeMs: _a, soundingMs: _s, expectedMs: _e, sitting: _t, ...rest } = f;
  return rest;
};

// ---------------------------------------------------------------- matching (§2.2)

const blockB = (b: PlanBlock): number => b.minutes * 60000;
/** Workout blocks kept as `game` targets that are modules, not games: the piece coach, Licks and Encore (their takes fill
 *  them; a game take never does). */
export const MODULE_BLOCKS: Readonly<Record<string, TakeModule>> = { pieces: 'piece', licks: 'licks', encore: 'licks' };
const isGameTarget = (t: BlockTarget): boolean => t.kind === 'game' && !(t.game === 'rep-review' && t.piece) && !MODULE_BLOCKS[t.game];
/** A drill-like take: its item id carries a key (an Ear lesson's item is a lesson id, never read as a key). */
/** A frozen strengthen / mistakes item that names a skill, not an item (§2.5). */
export const SKILL_ITEM = 'skill:';
const drillLike = (f: FactKeep): boolean => f.module !== 'ear' && f.module !== 'path' && f.module !== 'reading';
const factIsGame = (f: FactKeep): boolean => f.module === 'game' && !!f.game;
const sameKey = (a: { root: number; group: KeyGroup } | null | undefined, b: { root: number; group: KeyGroup } | null | undefined) => !!a && !!b && a.root === b.root && a.group === b.group;
/** The major sheet the studio improvises on for a key: the key itself, a minor key's relative major (todayTech
 *  improvRootOf: C minor improvises on E♭ major's sheet). */
const sheetKey = (k: { root: number; group: KeyGroup }): { root: number; group: KeyGroup } => (k.group === 'minor' ? { root: (k.root + 3) % 12, group: 'major' } : k);
const cellKeyParts = (c: string): { group: KeyGroup; root: number; rung: string } | null => {
  const [g, r, ...rest] = c.split(':');
  return (g === 'major' || g === 'minor') && Number.isInteger(Number(r)) ? { group: g, root: Number(r), rung: rest.join(':') } : null;
};

/** Whether block `b` takes fact `f` (no room check). */
function takes(plan: DayPlan, b: PlanBlock, f: FactKeep): boolean {
  const t = b.target;
  if (f.block) return f.block === b.id;
  // games never cross (PM M6; zoom-out: games never tick Path)
  if (factIsGame(f) || isGameTarget(t)) return factIsGame(f) && isGameTarget(t) && t.kind === 'game' && t.game === f.game;
  const holds = (b.cells && f.cell && b.cells.includes(f.cell)) || (b.items && f.item && b.items.includes(f.item));
  switch (t.kind) {
    case 'warmup':
    case 'practice':
    // SKILLS-FIX §1.4 (K7): the round block's takes come from its host with the block id (above), never from outside
    case 'round':
      return false;
    case 'keys':
    case 'rubato':
      return !!holds;
    case 'strengthen':
    case 'mistakes':
      // frozen at build time (§2.5): drill items / cells, the review session (`review`), or a skill (`skill:<id>`, an Ear
      // course's weakest step or skill: any take on that skill fills it)
      return !!holds || (!!f.skill && !!b.items?.includes(`${SKILL_ITEM}${f.skill}`));
    case 'rung': {
      if (b.cells?.length || b.items?.length) return !!holds;
      const c = f.cell ? cellKeyParts(f.cell) : null;
      return !!c && c.rung === t.rung && c.group === t.group;
    }
    case 'key': {
      if (holds) return true;
      const k = f.cell ? cellKeyParts(f.cell) : f.item && drillLike(f) ? itemKey(f.item) : null;
      return !!k && k.root === t.root && k.group === t.group && !b.cells?.length && !b.items?.length;
    }
    case 'item':
      return !!f.item && drillLike(f) && (f.item === t.id || itemShape(f.item) === itemShape(t.id));
    case 'family':
      if (f.family !== t.family) return false;
      if (t.sight) return !!f.sight;
      return !t.levels?.length || (!!f.level && t.levels.includes(f.level));
    case 'game':
      // the module blocks: the piece coach's block takes any piece-coach take; Licks and Encore, a licks take
      if (MODULE_BLOCKS[t.game]) return f.module === MODULE_BLOCKS[t.game] && (t.game !== 'pieces' || !!f.piece);
      // the Repertoire review block (rep-review with a piece): a piece take on that piece
      return !!f.piece && f.piece === t.piece;
    case 'improv': {
      const mode = t.mode ?? 'improv';
      // SPEC-WORKOUT-PICKER §5.3: the block's piece, or its tune; an empty block takes either
      if (mode === 'repertoire') return t.tune ? f.tune === t.tune.id : t.piece ? f.piece === t.piece : !!f.piece || !!f.tune;
      if (mode === 'grooves') return f.module === 'improv' && f.mode === 'grooves';
      if (f.module !== 'improv' || f.mode === 'grooves') return false;
      const want = t.root !== undefined ? { root: t.root, group: t.group ?? 'major' } : plan.week;
      // the studio picks the key itself (the rotation and the Harris way on today's key, phrasing, trading and the rules
      // on the level's chart), so its takes carry none and count; a take that names its key must be the plan's
      return !want || !f.key || sameKey(sheetKey(f.key), sheetKey(want));
    }
    case 'area':
      return f.area === t.area;
    case 'skill':
      return f.skill === t.skill;
    case 'topic':
      return f.topic === t.topic;
    case 'vocal':
      if (f.module !== 'voice' || !f.vocal) return false;
      if (t.axis && f.vocal.axis !== t.axis) return false;
      return !t.refs?.length || (f.vocal.ref !== undefined && t.refs.includes(f.vocal.ref));
    case 'path':
      return !!f.path;
    case 'teacher':
      return !!f.assignment || !!holds || (!!f.item && !!t.ids?.includes(f.item));
  }
}

/** The off-plan reason when no block takes the fact (rule 3: the note names the plan's nearest target). */
function offOf(plan: DayPlan, f: FactKeep): PlanMatch {
  const off = (reason: OffReason, planTarget: PlanTarget = { kind: 'none' }): PlanMatch => ({ kind: 'off', reason, planTarget });
  if (factIsGame(f)) return off('game-only');
  const bs = plan.blocks;
  if ((f.item || f.cell) && drillLike(f)) {
    // same exercise, a key no block holds today → `key`
    const shape = f.item ? itemShape(f.item) : null;
    const rung = f.cell ? cellKeyParts(f.cell)?.rung : null;
    const same = bs.find((b) => (shape && b.items?.some((i) => itemShape(i) === shape)) || (rung && b.cells?.some((c) => cellKeyParts(c)?.rung === rung)) || (b.target.kind === 'rung' && rung === b.target.rung));
    if (same) {
      const k = same.target.kind === 'key' ? { root: same.target.root, group: same.target.group } : plan.week ?? (same.items?.find((i) => itemShape(i) === shape) ? itemKey(same.items.find((i) => itemShape(i) === shape)!) : null);
      return off('key', k ? { kind: 'key', ...k } : { kind: 'none' });
    }
  }
  if (f.family) {
    const fam = bs.find((b) => b.target.kind === 'family' && b.target.family === f.family && !b.target.sight);
    if (fam && fam.target.kind === 'family' && fam.target.levels?.length) return off('exercise', { kind: 'level', family: f.family, level: fam.target.levels[0] });
  }
  if (f.piece) {
    const rep = bs.find((b) => (b.target.kind === 'improv' && b.target.mode === 'repertoire' && b.target.piece) || (b.target.kind === 'game' && b.target.game === 'rep-review' && b.target.piece));
    const p = rep && (rep.target.kind === 'improv' || rep.target.kind === 'game') ? rep.target.piece : undefined;
    if (p) return off('piece', { kind: 'piece', piece: p });
  }
  if (f.module === 'improv' && f.mode !== 'grooves' && f.key) {
    const imp = bs.find((b) => b.target.kind === 'improv' && (b.target.mode ?? 'improv') === 'improv');
    if (imp && imp.target.kind === 'improv') {
      const want = imp.target.root !== undefined ? { root: imp.target.root, group: imp.target.group ?? 'major' } : plan.week;
      if (want) return off('key', { kind: 'key', ...want });
    }
  }
  if (f.area) {
    const areas = [...new Set(bs.flatMap((b) => (b.target.kind === 'area' ? [b.target.area] : [])))];
    if (areas.length) return off('area', { kind: 'areas', areas });
  }
  return off('none');
}

/**
 * §2.2: where a take belongs. Course first; the first block that takes it and has room, from the block in progress on
 * (the order the technique block used before); with every taking block full, the last one (surplus there, never another block).
 */
export function matchTake(plan: DayPlan, f: TakeFact | FactKeep, used: Readonly<Record<string, number>> = {}): PlanMatch {
  if (f.course !== plan.course) return { kind: 'off', reason: 'other-course', planTarget: { kind: 'none' } };
  const keep = 'activeMs' in f ? keepOf(f) : f;
  const cand = plan.blocks.map((b, i) => ({ b, i })).filter((x) => takes(plan, x.b, keep));
  if (!cand.length) return offOf(plan, keep);
  const room = (x: { b: PlanBlock }) => blockB(x.b) - (used[x.b.id] ?? 0) > 0;
  const pick = cand.find((x) => x.i >= plan.at && room(x)) ?? cand.find(room) ?? cand[cand.length - 1];
  return { kind: 'block', blockKey: pick.b.id };
}

// ---------------------------------------------------------------- the log (§2.5)

/** Whether a take sounded enough to credit (§2.4). */
export const takeSounds = (f: Pick<TakeFact, 'soundingMs' | 'expectedMs'>): boolean => f.soundingMs >= SOUND_MIN_MS && (!f.expectedMs || f.soundingMs >= SOUND_MIN_SHARE * f.expectedMs);

/** One take added to the day's log under (device, sitting, fact): the row's minutes, sounding time, wall time and takes. */
export function addTake(day: DayCreditDay, device: string, f: TakeFact, match: PlanMatch, now: number): DayCreditDay {
  const key = `${device}|${f.sitting}|${factKey(f)}`;
  const cur = day.log[key];
  // a block known inside the workout is the run's own measure (active time); a take must sound (§2.4)
  const ok = !!f.block || takeSounds(f);
  const ms = ok ? Math.max(0, f.activeMs) : 0;
  const last = cur ? Date.parse(cur.at) : now;
  const row: CreditRow = {
    ms: (cur?.ms ?? 0) + ms,
    e: (cur?.e ?? 0) + Math.max(0, f.soundingMs),
    wall: cur ? cur.wall + Math.max(0, now - last) : Math.max(f.activeMs, f.soundingMs, 0),
    takes: (cur?.takes ?? 0) + 1,
    ...(f.cell ?? f.item ? { cell: f.cell ?? f.item } : {}),
    match,
    at: new Date(now).toISOString(),
    f: keepOf(f),
  };
  let log = { ...day.log, [key]: row };
  const keys = Object.keys(log);
  if (keys.length > LOG_MAX) {
    // the oldest rows with no credit go first, then the oldest
    const drop = keys.sort((a, b) => (log[a].ms > 0 ? 1 : 0) - (log[b].ms > 0 ? 1 : 0) || log[a].at.localeCompare(log[b].at)).slice(0, keys.length - LOG_MAX);
    log = Object.fromEntries(Object.entries(log).filter(([k]) => !drop.includes(k)));
  }
  return { ...day, log };
}

// ---------------------------------------------------------------- the credit (§2.4)

export type BlockState = 'done' | 'part' | 'todo';
export interface BlockProgress {
  id: string;
  /** Planned ms. */
  b: number;
  /** Credited ms (clamped to b). */
  credited: number;
  /** Matched beyond b (or capped by the per-cell cap): unplanned time on the axis. */
  surplus: number;
  state: BlockState;
  /** The modules the credit came from (outside the workout first seen first). */
  from: TakeModule[];
  /** Credited ms from outside the workout. */
  outside: number;
}
export interface OffLine {
  reason: OffReason;
  planTarget: PlanTarget;
  ms: number;
  f: FactKeep;
}
export interface DayProgress {
  blocks: BlockProgress[];
  /** Σ credited over the plan, and the plan's length (ms). */
  credited: number;
  total: number;
  outside: number;
  /** Off-plan time with a note (not `none`, `game-only` or `other-course`), grouped by what was played and why. */
  off: OffLine[];
  /** Credit on blocks that are gone after an edit: surplus on their axis. */
  orphan: number;
}

/**
 * The day's log → per-block progress (§2.4): rows re-matched against the plan in time order (so an edit or a move keeps
 * credit by target, and the room rule holds), the wall-clock idle guard per sitting, the per-cell cap, the clamp.
 */
export function creditDay(plan: DayPlan, log: Readonly<Record<string, CreditRow>>): DayProgress {
  const rows = Object.entries(log)
    .filter(([, r]) => r.f.course === plan.course)
    .sort((a, b) => a[1].at.localeCompare(b[1].at) || (a[0] < b[0] ? -1 : 1));
  // the idle guard per sitting (device|sitting): credit ≤ E ÷ 0.3 when E < 0.3 × wall
  const sit = new Map<string, { ms: number; e: number; wall: number }>();
  for (const [k, r] of rows) {
    const s = k.split('|').slice(0, 2).join('|');
    const cur = sit.get(s) ?? { ms: 0, e: 0, wall: 0 };
    sit.set(s, { ms: cur.ms + r.ms, e: cur.e + r.e, wall: Math.max(cur.wall, r.wall) });
  }
  const factor = (k: string): number => {
    const s = sit.get(k.split('|').slice(0, 2).join('|'))!;
    if (s.ms <= 0 || s.e >= IDLE_GUARD * s.wall) return 1;
    return Math.min(1, s.e / IDLE_GUARD / s.ms);
  };
  const ids = new Set(plan.blocks.map((b) => b.id));
  const used: Record<string, number> = {};
  const raw: Record<string, number> = {};
  const perCell: Record<string, Record<string, number>> = {};
  const from: Record<string, TakeModule[]> = {};
  const outside: Record<string, number> = {};
  const offs = new Map<string, OffLine>();
  let orphan = 0;
  for (const [k, r] of rows) {
    const ms = r.ms * factor(k);
    let m: PlanMatch;
    if (r.f.block) m = ids.has(r.f.block) ? { kind: 'block', blockKey: r.f.block } : { kind: 'off', reason: 'none', planTarget: { kind: 'none' } };
    else m = matchTake(plan, r.f, used);
    if (m.kind === 'off') {
      if (r.f.block) orphan += ms;
      else if (m.reason !== 'none' && m.reason !== 'game-only' && m.reason !== 'other-course' && r.takes > 0) {
        const gk = `${m.reason}|${r.f.item ? itemShape(r.f.item) + '|' + JSON.stringify(itemKey(r.f.item)) : factKey(r.f)}`;
        const cur = offs.get(gk);
        offs.set(gk, { reason: m.reason, planTarget: m.planTarget, ms: (cur?.ms ?? 0) + Math.max(r.ms, r.e), f: cur?.f ?? r.f });
      }
      continue;
    }
    const b = plan.blocks.find((x) => x.id === m.blockKey)!;
    const n = (b.cells?.length ?? 0) || (b.items?.length ?? 0);
    const cellId = r.cell ?? factKey(r.f);
    const pc = (perCell[b.id] ??= {});
    const cap = n > 0 ? (CELL_CAP_SHARE * blockB(b)) / n : Infinity;
    const take = Math.max(0, Math.min(ms, cap - (pc[cellId] ?? 0)));
    pc[cellId] = (pc[cellId] ?? 0) + take;
    raw[b.id] = (raw[b.id] ?? 0) + ms;
    used[b.id] = (used[b.id] ?? 0) + take;
    if (take > 0) {
      const mod = r.f.module;
      if (!(from[b.id] ??= []).includes(mod)) from[b.id].push(mod);
      if (mod !== 'workout') outside[b.id] = (outside[b.id] ?? 0) + take;
    }
  }
  const blocks = plan.blocks.map((b): BlockProgress => {
    const B = blockB(b);
    const credited = Math.min(B, used[b.id] ?? 0);
    return { id: b.id, b: B, credited, surplus: Math.max(0, (raw[b.id] ?? 0) - credited), state: credited >= B ? 'done' : credited > 0 ? 'part' : 'todo', from: from[b.id] ?? [], outside: Math.min(credited, outside[b.id] ?? 0) };
  });
  return {
    blocks,
    credited: blocks.reduce((a, x) => a + x.credited, 0),
    total: blocks.reduce((a, x) => a + x.b, 0),
    outside: blocks.reduce((a, x) => a + x.outside, 0),
    off: [...offs.values()],
    orphan,
  };
}

/** `WorkoutRun.used` as a cache of the log (§2.5): per block, the credited ms. */
export const usedOf = (p: DayProgress): Record<string, number> => Object.fromEntries(p.blocks.filter((b) => b.credited > 0).map((b) => [b.id, b.credited]));
/** The first block with room (the run's `at`), or the plan's length when all are full. */
export const atOf = (p: DayProgress): number => {
  const i = p.blocks.findIndex((b) => b.credited < b.b);
  return i < 0 ? p.blocks.length : i;
};

// ---------------------------------------------------------------- merge (§2.5)

const stable = (x: unknown): string => JSON.stringify(x, (_k, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
/** Which of two plans of one course wins: the higher rev, then the earlier created, then the lower device id. */
export function planWins(a: DayPlan, b: DayPlan): DayPlan {
  if (a.rev !== b.rev) return a.rev > b.rev ? a : b;
  if (a.created !== b.created) return a.created < b.created ? a : b;
  if (a.device !== b.device) return a.device < b.device ? a : b;
  return stable(a) >= stable(b) ? a : b;
}
/** Two rows under one key: the whole row with the larger `ms` (never field by field), then more takes, then the text. */
export function rowWins(a: CreditRow, b: CreditRow): CreditRow {
  if (a.ms !== b.ms) return a.ms > b.ms ? a : b;
  if (a.takes !== b.takes) return a.takes > b.takes ? a : b;
  return stable(a) >= stable(b) ? a : b;
}
/** Two devices' copies of one day: the plans per course by `planWins`, the log by union with `rowWins` per key. */
export function mergeDayCredit(a: DayCreditDay | undefined, b: DayCreditDay | undefined): DayCreditDay | undefined {
  if (!a) return b;
  if (!b) return a;
  const plans = new Map<string, DayPlan>();
  for (const p of [...(a.plan ?? []), ...(b.plan ?? [])]) {
    const cur = plans.get(p.course);
    plans.set(p.course, cur ? planWins(cur, p) : p);
  }
  const log: Record<string, CreditRow> = { ...a.log };
  for (const [k, r] of Object.entries(b.log ?? {})) log[k] = log[k] ? rowWins(log[k], r) : r;
  const plan = [...plans.values()].sort((x, y) => (x.course < y.course ? -1 : 1));
  return { ...(plan.length ? { plan } : {}), log };
}
/** Today's plan of a course in a day record. */
export const planOf = (day: DayCreditDay | undefined, course: CourseId): DayPlan | null => day?.plan?.find((p) => p.course === course) ?? null;
/** A plan written into the day (a new one at rev 0, or an edit at rev + 1 keeping created). */
export function withPlan(day: DayCreditDay | undefined, plan: DayPlan): DayCreditDay {
  const d = day ?? { log: {} };
  return { ...d, plan: [...(d.plan ?? []).filter((p) => p.course !== plan.course), plan] };
}

// ---------------------------------------------------------------- the resume rule's warm-up gap (§3)

/** Modules whose takes sound on the course's instrument or voice. An Ear lesson, a path lesson or a game answered by
 *  tapping is not warm (§3: 5 min of a tap-answer Ear game does not count as warm). */
export const WARM_MODULES: ReadonlySet<TakeModule> = new Set<TakeModule>(['drills-key', 'drills-topic', 'workout', 'piece', 'licks', 'reading', 'voice', 'improv', 'teacher']);
/**
 * §3 resume rule: the last sounding take on the course's instrument (or voice), in any module, from the day records
 * given (today and yesterday: a sitting across midnight). Inside the workout only its drill takes count (a live lesson or
 * game block books bare minutes). Null: none.
 */
export function lastSoundingAt(days: readonly (DayCreditDay | undefined)[], course: CourseId): number | null {
  let best: number | null = null;
  for (const d of days)
    for (const r of Object.values(d?.log ?? {})) {
      if (r.f.course !== course || !(r.e > 0) || !WARM_MODULES.has(r.f.module)) continue;
      if (r.f.module === 'workout' && !r.f.item) continue;
      const t = Date.parse(r.at);
      if (Number.isFinite(t) && (best === null || t > best)) best = t;
    }
  return best;
}
