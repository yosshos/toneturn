// The balance between the hands, simulated with the real coaches (coachStart / coachTake / coachAfter as the screen calls
// them; docs/SPEC-HAND-LOAD.md, owner 2026-12-24). One driver for every module that runs a coach: a list run (the workout's
// blocks, licks, one exercise's climb), By topic and the key session. A learner is a limit per hand (notes a second against
// the item's own target) and a slip rate; the clock runs by each take's real length, its count-in and its result line.
import '../../src/engine/topics';
import { families, itemTargetBpm } from '../../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachBackground, type CoachState } from '../../src/engine/drills/coach';
import type { FamilyDef } from '../../src/engine/drills/generate';
import { newItem } from '../../src/engine/drills/ladder';
import { applyDrillTake } from '../../src/engine/drills/exerciseGroup';
import { withStageTake } from '../../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../../src/engine/drills/types';
import { subDrill } from '../../src/engine/drills/stages';
import { planFamily } from '../../src/engine/drills/todayPlan';
import { cellKey, keyMatrix, type MatrixCell } from '../../src/engine/drills/keyMatrix';
import { daPlan, type Ctx } from '../../src/ui/dailyPlan';
import { matrixTierOf } from '../../src/ui/todayTech';
import { keySessionLadder } from '../../src/engine/drills/stages';
import { withCeiling } from '../../src/engine/drills/itemStatus';
import { chalMemSet } from '../../src/engine/challenge';
import type { PathView } from '../../src/engine/path';
import type { Settings } from '../../src/storage/progress';

export const order = 'fifths-up' as const;
export const P = families('piano');
const S = { courseStart: { keys: { report: 'bit' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings;
const DS = { instrument: 'piano', keyOrder: order } as never;
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
export const DAY = '2026-12-23';
export const T0 = Date.UTC(2026, 11, 23, 8, 0, 0);
const ctxOf = (items: Record<string, ItemState>, T: number): Ctx => ({ s: S, ds: DS, items, course: 'keys', day: DAY, T, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {} }) as Ctx;
export const matrix = (items: Record<string, ItemState> = {}, tier?: number): MatrixCell[] => keyMatrix(P, tier ?? matrixTierOf(S, DS, items, {}), items, { jazz: true, day: DAY, instrument: 'piano', tracks: { tracks: ['jazz' as const], electives: [] } });

/** A learner: how far each hand goes (a share of the item's target speed) and how often a take slips all the same. */
export interface Learner {
  name: string;
  R: number;
  L: number;
  slip: number;
  /** A slipped take is "almost", not a miss. */
  almost?: true;
}
export const CLEAN: Learner = { name: 'clean climber', R: 9, L: 9, slip: 0 };
export const WEAK_L: Learner = { name: 'weak left hand', R: 1.4, L: 0.7, slip: 0.08 };
export const SLOPPY: Learner = { name: 'sloppy', R: 0.95, L: 0.85, slip: 0.35 };
/** Short blocks (coordinator 2026-12-24: eight right-hand takes in three minutes and none left): half the takes slip; none is clean. */
export const MIXED: Learner = { name: 'mixed', R: 9, L: 9, slip: 0.5 };
export const ALMOST: Learner = { name: 'always almost', R: 9, L: 9, slip: 1, almost: true };

export interface HandTake {
  item: string;
  level: string;
  hands: 'R' | 'L' | 'RL';
  /** The other hand's form of this exercise is in the run too. */
  pair: boolean;
  bpm: number;
  nps: number;
  free: boolean;
  clean: boolean;
  /** Minutes this take filled (count-in, music, result). */
  min: number;
  at: number;
  kind: string;
  line: string;
  stage?: string;
  warm: boolean;
  cold: boolean;
  chal: boolean;
}
export interface HandRun {
  takes: HandTake[];
  items: Record<string, ItemState>;
  ended: boolean;
  left: number;
  c: CoachState;
}

const rngOf = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function metrics(d: Drill, bpm: number, nps: number, ok: boolean, free: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: ok ? 'clean' : 'not', bpm, nps, accuracy: ok ? 1 : 0.85, wrong: ok ? 0 : 3, missing: 0, timingMean: 0, timingSD: free ? null : (ok ? 0.6 : 1.4) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, kot: null, kdr: null, hesitations: 0, glitches: [], chordToneOnBeats: null, voiceLeading: null, perNote: [] } as unknown as TakeMetrics;
}

/** One coach run to its end (or `minutes`). */
export function play(fam: FamilyDef, bg: CoachBackground, L: Learner, minutes: number, o: { seed?: number; items?: Record<string, ItemState>; now?: number } = {}): HandRun {
  chalMemSet(null);
  const rng = rngOf(o.seed ?? 1);
  const items: Record<string, ItemState> = { ...(o.items ?? {}) };
  let now = o.now ?? T0;
  const end = now + minutes * 60_000;
  let c = coachStart(fam, items, order, now, { ...bg, minutes });
  const takes: HandTake[] = [];
  let ended = false;
  for (let n = 0; n < 500; n++) {
    const t = coachTake(fam, c, items, order, () => true);
    const d = t.drill;
    const free = t.stage === 'free';
    const nps = free ? 0 : (t.play ? (t.play.bpm * t.play.per) / 60 : (t.bpm * notesPerBeat(d)) / 60);
    targetOf.set(d.itemId, itemTargetBpm(d));
    const h = (d.spec.hands ?? 'RL') as 'R' | 'L' | 'RL';
    const lim = h === 'RL' ? Math.min(L.R, L.L) : L[h];
    const tgt = (itemTargetBpm(d) * notesPerBeat(d)) / 60;
    const ok = rng() >= L.slip && (free || nps <= lim * tgt + 1e-9);
    const m: TakeMetrics = { ...metrics(d, t.bpm, nps, ok, free), ...(!ok && L.almost ? { verdict: 'almost' as const, accuracy: 0.93, wrong: 1 } : {}) };
    const st0 = items[d.itemId] ?? newItem(d);
    if (t.stage === 'free' || t.stage === 'quarters') items[d.itemId] = withStageTake(st0, t.stage, m);
    else items[d.itemId] = applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    const secs = free ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6;
    now += secs * 1000;
    const nx = coachAfter(fam, c, t, m, items, order, now, () => true);
    for (const x of nx.items ?? []) {
      const { ceil: _c, ...cur } = items[x.itemId] ?? x;
      items[x.itemId] = { ...cur, ...(x.stages ? { stages: x.stages } : {}), ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
    }
    if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, DAY);
    const hs = (t.level.specs as { hands?: string }[]).map((s) => s.hands);
    takes.push({ item: d.itemId, level: t.level.id, hands: h, pair: hs.includes('R') && hs.includes('L'), bpm: t.bpm, nps, free, clean: ok, min: secs / 60, at: (now - (end - minutes * 60_000)) / 60_000, kind: t.kind, line: nx.line.en, ...(t.stageInfo ? { stage: `${t.stageInfo.rung}/${t.stageInfo.code}` } : {}), warm: !!t.warm, cold: !!t.coldCheck, chal: !!t.challenge });
    c = nx.state;
    if (nx.end) {
      ended = true;
      break;
    }
    if (now >= end + 120_000) break;
  }
  return { takes, items, ended, left: (end - now) / 60_000, c };
}

/** The workout block's run (App.tsx runTargetBlock): its cells, then its reserve. */
export function playCells(cells: MatrixCell[], reserve: MatrixCell[], L: Learner, minutes: number, o: { seed?: number; items?: Record<string, ItemState>; now?: number } = {}): HandRun {
  const w = (cell: MatrixCell) => ({ cell, why: 'strengthen' as const });
  return play(planFamily(cells.map(w), undefined, reserve.map(w)), { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true }, L, minutes, o);
}
/** The day's plan blocks that hold matrix cells, as the app plans them. */
export function planBlocks(items: Record<string, ItemState>, T: number): { axis: string; minutes: number; cells: MatrixCell[]; reserve: MatrixCell[] }[] {
  const all = new Map(matrix(items).map((x) => [cellKey(x), x]));
  const get = (ks: readonly string[] = []) => ks.map((k) => all.get(k)).filter((x): x is MatrixCell => !!x);
  return (daPlan(ctxOf(items, T))?.blocks ?? []).flatMap((b) => (b.target.kind === 'rung' && b.target.cells?.length ? [{ axis: String(b.target.axis), minutes: b.minutes, cells: get(b.target.cells), reserve: get((b.target as { reserve?: string[] }).reserve) }] : []));
}
export const cellOf = (pred: (c: MatrixCell) => boolean, tier = 8): MatrixCell => {
  const c = matrix({}, tier).find((x) => x.root === 0 && x.group === 'major' && pred(x));
  if (!c) throw new Error('no such cell');
  return c;
};
export const topicFam = (id: string, from = 0, n = 99): FamilyDef => {
  const f = P.find((x) => x.id === id)!;
  return { ...f, levels: f.levels.slice(from, from + n) } as FamilyDef;
};
export function playTopic(fam: FamilyDef, L: Learner, minutes: number, o: { seed?: number } = {}): HandRun {
  return play(fam, { skilled: true, noProbe: true, spiral: true }, L, minutes, o);
}
export function playKey(tier: number, L: Learner, minutes: number, o: { seed?: number; items?: Record<string, ItemState>; now?: number; root?: number } = {}): HandRun {
  const fam = keySessionLadder(P, o.root ?? 0, 'major', tier, o.items ?? {}, { instrument: 'piano', now: o.now ?? T0 }) as FamilyDef;
  return play(fam, { skilled: true, noProbe: true }, L, minutes, o);
}

/** Item targets (♩), filled as drills are met. */
export const targetOf = new Map<string, number>();

export interface HandSum {
  R: number;
  L: number;
  RL: number;
  /** The longest stretch of one hand alone, in minutes and takes (hands together ends it). */
  run: number;
  runTakes: number;
  /** …counted inside one exercise that has a form for each hand. */
  pairRun: number;
  /** Progress: Σ over the items played of min(1.3, best clean / target); items at their target; exercises met. */
  gain: number;
  done: number;
  levels: number;
  seq: string;
}
export function sum(r: HandRun): HandSum {
  const out: HandSum = { R: 0, L: 0, RL: 0, run: 0, runTakes: 0, pairRun: 0, gain: 0, done: 0, levels: new Set(r.takes.map((t) => t.level)).size, seq: '' };
  let cur = '';
  let min = 0;
  let n = 0;
  let pm = 0;
  let pk = '';
  for (const t of r.takes) {
    out[t.hands] += t.min;
    if (t.hands === cur) {
      min += t.min;
      n++;
    } else {
      cur = t.hands;
      min = t.min;
      n = 1;
    }
    if (cur !== 'RL' && min > out.run) {
      out.run = min;
      out.runTakes = n;
    }
    const k = `${t.hands}|${t.level}`;
    pm = k === pk ? pm + t.min : t.min;
    pk = k;
    if (t.pair && t.hands !== 'RL') out.pairRun = Math.max(out.pairRun, pm);
  }
  for (const id of new Set(r.takes.map((t) => t.item))) {
    const best = Math.max(0, ...r.takes.filter((x) => x.item === id && x.clean && !x.free).map((x) => x.bpm));
    const tgt = targetOf.get(id) ?? 0;
    if (tgt > 0) {
      out.gain += Math.min(1.3, best / tgt);
      if (best >= tgt - 0.5) out.done++;
    }
  }
  const parts: string[] = [];
  for (const t of r.takes) {
    const last = parts[parts.length - 1];
    const m = last?.match(/^([RL]+)(\d+)$/);
    if (m && m[1] === t.hands) parts[parts.length - 1] = `${m[1]}${Number(m[2]) + 1}`;
    else parts.push(`${t.hands}1`);
  }
  out.seq = parts.join(' ');
  return out;
}
