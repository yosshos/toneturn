// SPEC-SESSION-FRAME §3.2: the drills adapter — the key session (By key) and the family coach (By topic) in the one
// frame. A unit is a cell of the map: By key = a sub-area of the key's ladder × hands (R / L / both), By topic = a spec
// of the current level × a key. A cell's share is the mean of its items' min(best ÷ target, 1), best = bestBpmOf (the
// one record model), target = itemTargetBpm. Readiness per session is replayed from the items' own records (history
// without warm / lead points, passLog; takeLog for the session split and the minutes), split with sessionsOf (the 2 h
// rule). Today's result comes from the session's summary takes (engine/drills/sessionEnd.ts). Words never show a zero.
// Pure.

import { stageDrill } from '../drills/stages';
import { itemTargetBpm, specDrills } from '../drills/plan';
import { bestBpmOf, reachedAt, tempoShare } from '../drills/itemStatus';
import { drillSummary, type DrillSumTake } from '../drills/sessionEnd';
import { keyName } from '../drills/generate';
import { isoLatin } from '../drills/isoLatin';
import type { Drill, ItemState } from '../drills/types';
import type { FamilyDef, LevelDef } from '../drills/generate';
import { subShortName } from '../practice/keyGridView';
import { isFreeGroup } from '../practice/subGate';
import { alsoCreditsOf, isPianoSub, SUB_AREA } from '../subAreas';
import type { KsPlanRow } from '../drills/keyCoach';
import { sessionsOf } from '../measureSession';
import { isNewSession, type Bi, type Frame, type FrameGoal, type FrameSession, type FrameToday, type FrameUnit, type UnitState } from './model';
import { countNoun } from '../plural';

/** At most this many sessions are drawn (§4.3); the numbers and the footer count all of them. */
export const DRAWN_SESSIONS = 30;

/** One cell of the map: its items with their level targets. */
export interface DrillCell {
  id: string;
  row: string;
  col: string;
  items: { id: string; target: number }[];
}

const HANDS: { k: 'R' | 'L' | 'RL'; label: Bi }[] = [
  { k: 'R', label: { en: 'R', he: 'ימין' } },
  { k: 'L', label: { en: 'L', he: 'שמאל' } },
  { k: 'RL', label: { en: 'Both', he: 'יחד' } },
];
const handsOf = (d: Drill): 'R' | 'L' | 'RL' => (d.spec.hands === 'R' || d.spec.hands === 'L' ? d.spec.hands : 'RL');

/** A key's name: "A major" / "A מז׳ור" (the letter stays Latin in Hebrew, as the app names keys). */
export const keyTitle = (root: number, minor: boolean): Bi => {
  const k = keyName(root, minor);
  return minor ? { en: `${k} minor`, he: `${k} מינור` } : { en: `${k} major`, he: `${k} מז׳ור` };
};
/**
 * A key's name as a screen string, its Latin key isolated in Hebrew (⁨C⁩ מז׳ור; <BidiText> draws it as
 * `<bdi dir="ltr">C</bdi> מז׳ור`). The ONE pattern of every key name on the By key screens (the key page's title, the
 * session frame's header, the round's title and its lines): the key letter is an isolate, the mode word outside it, so the
 * title and the lines read the same whatever direction the box around them has.
 */
export const keyTitleIso = (root: number, minor: boolean, lang: 'he' | 'en'): string => (lang === 'he' ? isoLatin(keyTitle(root, minor).he) : keyTitle(root, minor).en);

// ---------------------------------------------------------------- the cells

/** By key: the key ladder's items by sub-area (rows, in the ladder's order) × hands (columns that occur). */
/** A grid's item → its step id (the rung / level id), for the debrief's also-credits (SOLO v0.6 §10.6 item 11). */
export type StepOf = Map<string, string>;

export function keyCells(fam: FamilyDef): { cells: DrillCell[]; rows: string[]; rowLabels: Bi[]; cols: string[]; colLabels: Bi[]; drillOf: Map<string, Drill>; stepOf?: StepOf } {
  const byCell = new Map<string, DrillCell>();
  const rows: string[] = [];
  const cols = new Set<string>();
  const seen = new Set<string>();
  const drillOf = new Map<string, Drill>();
  const stepOf: StepOf = new Map();
  for (const l of fam.levels) {
    const area = l.stage?.area ?? 'other';
    for (let k = 0; k < l.specs.length; k++) {
      const d = stageDrill(l, k);
      if (seen.has(d.itemId)) continue;
      seen.add(d.itemId);
      drillOf.set(d.itemId, d);
      stepOf.set(d.itemId, l.stage?.rung ?? l.id);
      const h = handsOf(d);
      if (!rows.includes(area)) rows.push(area);
      cols.add(h);
      const id = `${area}|${h}`;
      const c = byCell.get(id) ?? byCell.set(id, { id, row: area, col: h, items: [] }).get(id)!;
      c.items.push({ id: d.itemId, target: itemTargetBpm(d) });
    }
  }
  const hs = HANDS.filter((x) => cols.has(x.k));
  const name = (a: string): Bi => {
    // the sub-area's short name; Hebrew reads the sub-area's Hebrew name (owner 2026-12-14: no English sub-area names on
    // the Hebrew entry)
    const short = a === 'other' ? 'other' : isFreeGroup(a) ? a : subShortName(a);
    const n = short.charAt(0).toUpperCase() + short.slice(1);
    return { en: n, he: isPianoSub(a) ? SUB_AREA[a].name.he : a === 'touch' ? 'מגע' : a === 'time' ? 'זמן' : a === 'other' ? 'אחר' : n };
  };
  return { cells: [...byCell.values()], rows, rowLabels: rows.map(name), cols: hs.map((x) => x.k), colLabels: hs.map((x) => x.label), drillOf, stepOf };
}

/** By topic: the current level's specs (rows, named by hands) × its keys (columns, in the circle of fifths). */
export function topicCells(level: LevelDef): { cells: DrillCell[]; rows: string[]; rowLabels: Bi[]; cols: string[]; colLabels: Bi[]; drillOf: Map<string, Drill>; stepOf?: StepOf } {
  const cells: DrillCell[] = [];
  const rows: string[] = [];
  const rowLabels: Bi[] = [];
  const cols: string[] = [];
  const colLabels: Bi[] = [];
  const drillOf = new Map<string, Drill>();
  const stepOf: StepOf = new Map();
  const handsSeen = new Map<string, number>();
  level.specs.forEach((_, k) => {
    const ds = specDrills(level, k, 'fifths-up');
    if (!ds.length) return;
    const h = handsOf(ds[0]);
    const n = (handsSeen.get(h) ?? 0) + 1;
    handsSeen.set(h, n);
    const lb = HANDS.find((x) => x.k === h)!.label;
    const row = `s${k}`;
    rows.push(row);
    rowLabels.push(n > 1 ? { en: `${lb.en} ${n}`, he: `${lb.he} ${n}` } : lb);
    for (const d of ds) {
      const col = keyName(d.spec.key, !!d.spec.minor);
      if (!cols.includes(col)) (cols.push(col), colLabels.push({ en: col, he: col }));
      drillOf.set(d.itemId, d);
      stepOf.set(d.itemId, level.id);
      cells.push({ id: `${row}|${col}`, row, col, items: [{ id: d.itemId, target: itemTargetBpm(d) }] });
    }
  });
  return { cells, rows, rowLabels, cols, colLabels, drillOf, stepOf };
}

/**
 * §3.3 licks and Encore (engine unification wave 1): a list run's map from the session's own takes — one cell per item
 * played, rows = what was practised (the lick, the phrase: the title's head), columns = the rest of its title (the key),
 * in the order played. Its target is the take's level target (the item's own when the take did not carry one).
 */
export function listCells(takes: readonly DrillSumTake[], items: Record<string, ItemState>): ReturnType<typeof keyCells> {
  const cells: DrillCell[] = [];
  const rows: string[] = [];
  const rowLabels: Bi[] = [];
  const cols: string[] = [];
  const colLabels: Bi[] = [];
  const seen = new Set<string>();
  for (const t of takes) {
    if (seen.has(t.unit)) continue;
    seen.add(t.unit);
    const [rEn, ...cEn] = t.title.en.split(' · ');
    const [rHe, ...cHe] = t.title.he.split(' · ');
    const row = rEn;
    const col = cEn.join(' · ') || t.unit;
    if (!rows.includes(row)) (rows.push(row), rowLabels.push({ en: rEn, he: rHe }));
    if (!cols.includes(col)) (cols.push(col), colLabels.push({ en: cEn.join(' · ') || col, he: cHe.join(' · ') || col }));
    const target = t.target && t.target > 0 ? t.target : (items[t.unit]?.targetBpm ?? 0);
    cells.push({ id: `${row}|${col}`, row, col, items: [{ id: t.unit, target: target > 0 ? target : Math.max(1, items[t.unit]?.goalBpm ?? 1) }] });
  }
  return { cells, rows, rowLabels, cols, colLabels, drillOf: new Map() };
}

// ---------------------------------------------------------------- shares and states

const cellShare = (c: DrillCell, best: (id: string) => number): number => c.items.reduce((a, it) => a + (best(it.id) > 0 ? tempoShare(best(it.id), it.target) : 0), 0) / Math.max(1, c.items.length);

function cellState(c: DrillCell, best: (id: string) => number, takes: (id: string) => number): UnitState {
  if (c.items.every((it) => best(it.id) > 0 && reachedAt(best(it.id), it.target))) return 'target';
  if (c.items.some((it) => best(it.id) > 0)) return 'clean';
  return c.items.some((it) => takes(it.id) > 0) ? 'learning' : 'none';
}

/** §2.1 over cells: the mean cell share, 1 only when every cell is at its target (else ≤ 0.99). */
export function cellReadiness(cells: readonly DrillCell[], best: (id: string) => number): number {
  if (!cells.length) return 0;
  if (cells.every((c) => c.items.every((it) => best(it.id) > 0 && reachedAt(best(it.id), it.target)))) return 1;
  return Math.min(0.99, cells.reduce((a, c) => a + cellShare(c, best), 0) / cells.length);
}

// ---------------------------------------------------------------- the replay

interface Ev {
  at: string;
  id: string;
  bpm?: number;
  ms?: number;
}

/** §3.2: the sessions replayed from the items' records, oldest first; `before`: each item's best before `since`. */
export function replayDrillSessions(cells: readonly DrillCell[], items: Record<string, ItemState>, since: number | null = null): { sessions: FrameSession[]; minutesAll: number; before: Map<string, number>; lastAt: string | null } {
  const ids = [...new Set(cells.flatMap((c) => c.items.map((it) => it.id)))];
  const evs: Ev[] = [];
  for (const id of ids) {
    const st = items[id];
    if (!st) continue;
    for (const h of st.history ?? []) if (!h.kind && h.bpm > 0) evs.push({ at: h.at, id, bpm: h.bpm });
    for (const p of st.passLog ?? []) if (p.bpm > 0) evs.push({ at: p.at, id, bpm: p.bpm });
    for (const t of st.takeLog ?? []) evs.push({ at: t.at, id, ms: t.ms ?? 0 });
  }
  const groups = sessionsOf(evs.filter((e) => Number.isFinite(Date.parse(e.at))));
  const best = new Map<string, number>();
  const before = new Map<string, number>();
  const out: FrameSession[] = [];
  let minutesAll = 0;
  let lastAt: string | null = null;
  for (const g of groups) {
    let ms = 0;
    for (const e of g) {
      if (since !== null && Date.parse(e.at) < since && e.bpm) before.set(e.id, Math.max(before.get(e.id) ?? 0, e.bpm));
      if (e.bpm) best.set(e.id, Math.max(best.get(e.id) ?? 0, e.bpm));
      if (e.ms) ms += e.ms;
      lastAt = e.at;
    }
    const minutes = ms > 0 ? Math.max(1, Math.round(ms / 60_000)) : 0;
    minutesAll += minutes;
    out.push({ i: out.length + 1, at: g[0].at, ready: cellReadiness(cells, (id) => best.get(id) ?? 0), minutes });
  }
  return { sessions: out, minutesAll, before, lastAt };
}

// ---------------------------------------------------------------- the frame

export interface DrillFrameInput {
  module: 'key' | 'topic' | 'lick' | 'encore';
  mode: 'entry' | 'exit';
  title: Bi;
  /** The chart's scope words ("A major at level target"). */
  scope: Bi;
  grid: ReturnType<typeof keyCells>;
  items: Record<string, ItemState>;
  now: number;
  /** EXIT: the session's summary takes and its start (ms). */
  takes?: readonly DrillSumTake[];
  since?: number;
  /** ENTRY: the plan (lead) and its brief (the small line). */
  plan?: { text: Bi; brief: Bi } | null;
  /** The item(s) today's plan starts on: the outline at ENTRY and today's goal row. */
  focus?: readonly string[];
  /** No goal rows (By key: the key round's chips are the session's plan in that band). */
  noGoals?: boolean;
}

/**
 * By key's ENTRY lead (owner Q5 2026-12-14, the numbered plan approved 12-13, mockup p4): the main line names the session's
 * lead exercise and how many follow ("A major scale · then 2 more exercises, then improvise"); `steps` lists the same
 * exercises by name, one per line, the improvisation closer last. The warm-up and the closing return to the scale are not
 * counted in the line, so they are not steps either. A plan of one exercise has no list (it would repeat the line).
 */
export function keyPlanLead(rows: readonly Pick<KsPlanRow, 'kind' | 'title'>[], first: Bi): { text: Bi; brief: Bi; steps: Bi[] } {
  const play = rows.filter((r) => r.kind !== 'closing');
  const lead = play.find((r) => r.kind !== 'warm') ?? play[0];
  const closers = play.filter((r) => r.kind === 'closer' && r !== lead);
  const others = play.filter((r) => r !== lead && r.kind !== 'warm' && r.kind !== 'closer');
  const more = others.length;
  const t = lead ? lead.title : first;
  const en = more ? `${t.en} · then ${more === 1 ? 'one more exercise' : `${more} more exercises`}` : t.en;
  const he = more ? `${t.he} · ${more === 1 ? 'ועוד תרגיל אחד' : `ועוד ${countNoun(more, 'תרגילים', 'he')}`}` : t.he;
  const closer = closers.length > 0;
  const steps = [t, ...others.map((r) => r.title), ...closers.map((r) => r.title)].map((x) => ({ en: x.en, he: x.he }));
  return {
    text: { en: closer ? `${en}${more ? ',' : ' ·'} then improvise` : en, he: closer ? `${he}${more ? ',' : ' ·'} ואז אלתור` : he },
    // no small line: the session's length is the header's subtitle (keySessionSub), as mockup p4 has it
    brief: { en: '', he: '' },
    steps: steps.length > 1 ? steps : [],
  };
}

/** By key's header subtitle (mockup p4: the session's length under the key): "Session 3 · 30 min". */
export const keySessionSub = (session: number, minutes: number): Bi => ({ en: `Session ${session} · ${minutes} min`, he: `סשן ${session} · ${minutes} דק׳` });

/** An item title's head ("A major scale · 1 oct · RH" → "A major scale"): one headline segment, never split. */
const head = (t: { en: string; he: string }): Bi => ({ en: t.en.split(' · ')[0], he: t.he.split(' · ')[0] });

/** The drills frame (key or topic), ENTRY or EXIT. */
export function drillFrame(o: DrillFrameInput): Frame {
  const { grid, items } = o;
  const exit = o.mode === 'exit';
  const since = exit ? (o.since ?? null) : null;
  const rep = replayDrillSessions(grid.cells, items, since);
  const bestNow = (id: string) => bestBpmOf(items[id]);
  const takesOf = (id: string) => items[id]?.takes ?? 0;
  const bestPrev = (id: string) => (since === null ? bestNow(id) : (rep.before.get(id) ?? 0));
  const focus = new Set(o.focus ?? []);
  const summary = exit && o.takes?.length ? drillSummary(o.takes) : null;
  const playedNow = new Set((o.takes ?? []).map((t) => t.unit));
  const units: FrameUnit[] = grid.cells.map((c) => {
    const share = cellShare(c, bestNow);
    const target = Math.max(...c.items.map((it) => it.target));
    const u: FrameUnit = { id: c.id, row: c.row, col: c.col, best: share > 0 ? share * target : 0, target, state: cellState(c, bestNow, takesOf) };
    if (exit && since !== null) {
      const wasClean = c.items.some((it) => bestPrev(it.id) > 0);
      const nowClean = c.items.some((it) => bestNow(it.id) > 0);
      if (!wasClean && nowClean) u.today = 'new';
      else if (c.items.some((it) => playedNow.has(it.id) && bestNow(it.id) > bestPrev(it.id))) u.today = 'up';
    } else if (!exit && c.items.some((it) => focus.has(it.id))) u.today = 'focus';
    return u;
  });
  const done = units.length > 0 && units.every((u) => u.state === 'target');
  const sessions = rep.sessions;
  const drawn = sessions.slice(-DRAWN_SESSIONS);
  const lastAt = rep.lastAt;
  const newSession = isNewSession(lastAt, o.now);
  const session = exit ? Math.max(1, sessions.length) : sessions.length + (newSession ? 1 : 0) || 1;
  const toLearn = units.filter((u) => u.state === 'none' || u.state === 'learning').length;
  const below = units.filter((u) => u.state === 'clean').length;
  // goals: the cells today's plan starts on (at most 2)
  const goalCells = o.noGoals ? [] : grid.cells.filter((c) => c.items.some((it) => focus.has(it.id))).slice(0, 2);
  const goals: FrameGoal[] = goalCells.map((c) => {
    const lbl = cellLabel(grid, c);
    const target = Math.max(...c.items.map((it) => it.target));
    if (!exit) return { text: lbl, state: 'todo', value: { en: `♩${target}`, he: `♩${target}` } };
    const met = c.items.every((it) => bestNow(it.id) > 0 && reachedAt(bestNow(it.id), it.target));
    const moved = c.items.some((it) => bestNow(it.id) > bestPrev(it.id));
    const top = Math.max(0, ...(o.takes ?? []).filter((t) => c.items.some((it) => it.id === t.unit) && t.clean && t.tempo > 0).map((t) => t.tempo));
    return { text: lbl, state: met ? 'met' : moved ? 'part' : 'todo', ...(top > 0 ? { value: { en: `♩${top}`, he: `♩${top}` } } : {}) };
  });
  let today: FrameToday | null = null;
  if (exit && summary) {
    // §3.2 newUnits = the items played clean at a tempo for the first time (a new item inside a cell already clean counts
    // too), at least the cells that turned clean
    const freshItems = new Set((o.takes ?? []).filter((t) => t.clean && t.tempo > 0 && bestPrev(t.unit) <= 0).map((t) => t.unit)).size;
    const newUnits = Math.max(freshItems, units.filter((u) => u.today === 'new').length);
    const reached = grid.cells.filter((c) => c.items.every((it) => bestNow(it.id) > 0 && reachedAt(bestNow(it.id), it.target)) && !c.items.every((it) => bestPrev(it.id) > 0 && reachedAt(bestPrev(it.id), it.target))).length;
    const r = summary.rose[0];
    const chal = (o.takes ?? []).find((t) => t.chal && t.clean);
    const first = sessions.length <= 1 && newUnits > 0 ? { bpm: Math.min(...(o.takes ?? []).filter((t) => t.clean && t.tempo > 0).map((t) => t.tempo)) } : null;
    today = {
      newUnits,
      tempo: r ? { label: head(r.title), from: r.from, to: r.to } : null,
      reached,
      chal: chal ? { bpm: chal.tempo } : null,
      effort: { minutes: summary.minutes, takes: summary.takes, clean: summary.clean, closest: summary.closest },
      fallback: fallbackOf(o.takes ?? []),
      slower: null,
      ...(first && Number.isFinite(first.bpm) ? { first } : {}),
    };
    const also = alsoLine(grid.stepOf, items, since);
    if (also) today.also = also;
  }
  const work = summary?.work[0];
  const next: Bi | null = exit && work ? { en: `Next: ${head(work.title).en}`, he: `הבא: ${head(work.title).he}` } : null;
  return {
    module: o.module,
    mode: o.mode,
    title: o.title,
    scope: o.scope,
    target: null,
    layout: { kind: 'grid', rows: grid.rows, cols: grid.cols, rowLabels: grid.rowLabels, colLabels: grid.colLabels, ltr: o.module !== 'key' },
    units,
    sessions: drawn,
    totals: { sessions: sessions.length, minutes: rep.minutesAll },
    session,
    left: done ? null : { toLearn, belowTarget: below },
    plan: exit ? null : (o.plan ?? null),
    goals,
    today,
    next,
    done,
    spark: summary?.spark ?? null,
  };
}

/** A cell's words: "Scales, both hands" / "D♭, right hand". */
function cellLabel(grid: ReturnType<typeof keyCells>, c: DrillCell): Bi {
  const r = grid.rowLabels[grid.rows.indexOf(c.row)] ?? { en: c.row, he: c.row };
  const k = grid.colLabels[grid.cols.indexOf(c.col)] ?? { en: c.col, he: c.col };
  const hands: Record<string, Bi> = { R: { en: 'right hand', he: 'יד ימין' }, L: { en: 'left hand', he: 'יד שמאל' }, RL: { en: 'hands together', he: 'בשתי ידיים' } };
  const h = hands[c.col];
  if (h) return { en: `${r.en}, ${h.en}`, he: `${r.he}, ${h.he}` };
  // By topic: the key and the row's hands in words ("A, right hand"); a second spec of the same hands keeps its number
  const m = /^(R|L|Both|ימין|שמאל|יחד)( \d+)?$/.exec(r.en);
  const hw = m ? hands[m[1] === 'Both' ? 'RL' : m[1]] : null;
  return hw ? { en: `${k.en}, ${hw.en}${m![2] ?? ''}`, he: `${k.he}, ${hw.he}${m![2] ?? ''}` } : { en: `${k.en}, ${r.en}`, he: `${k.he}, ${r.he}` };
}

/** §6 fallback for drills when nothing rose: a clean untimed item, else a clean item at its tempo (never a zero). */
function fallbackOf(takes: readonly DrillSumTake[]): Bi | null {
  const untimed = takes.find((t) => t.clean && t.tempo <= 0);
  const timed = [...takes].filter((t) => t.clean && t.tempo > 0).sort((a, b) => b.tempo - a.tempo)[0];
  if (timed) return { en: `${head(timed.title).en} clean at ♩${timed.tempo}`, he: `${head(timed.title).he} נקי ב־♩${timed.tempo}` };
  if (untimed) return { en: `${head(untimed.title).en} clean, untimed`, he: `${head(untimed.title).he} נקי, בלי טמפו` };
  return null;
}

/**
 * SOLO v0.6 §10.6 item 11: the debrief's "also counts for" line — the sub-areas a take of this session also credited by a
 * clean LH component (STEP_ALSO / HOME_ALSO: the take's `partLog`, ladder.ts), in SUB_AREAS order; null when none.
 */
export function alsoLine(stepOf: StepOf | undefined, items: Record<string, ItemState>, since: number | null): Bi | null {
  if (!stepOf || since === null) return null;
  const subs = new Set<string>();
  for (const [id, step] of stepOf) {
    const cs = alsoCreditsOf(step);
    if (!cs.length) continue;
    for (const e of items[id]?.partLog ?? []) {
      if (Date.parse(e.at) < since) continue;
      for (const c of cs) if (e[c.part]) subs.add(c.sub);
    }
  }
  const names = Object.keys(SUB_AREA).filter((s) => subs.has(s)).map((s) => SUB_AREA[s as keyof typeof SUB_AREA].name);
  if (!names.length) return null;
  return { en: `also counts for ${names.map((n) => n.en).join(', ')}`, he: `נחשב גם ל${names.map((n) => n.he).join(', ')}` };
}
