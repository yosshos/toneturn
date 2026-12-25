// The return harness (owner 2026-12-22, docs/audit-piano/QUEUE.md #5, #8, #13): a simulated piano learner over whole weeks,
// through the calls the screens make. A session is the daily workout (App.tsx: daPlan → runTargetBlock → coachStart / coachTake /
// applyDrillTake / coachAfter) or a By key session (keySessionLadder → the same coach). After every session the items go
// through JSON, and the week's cover log is kept as the app keeps it. Shared by tests/returnSpacing.sim.test.ts.
import { vi } from 'vitest';
import '../src/engine/topics';
import { families, familyById, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachBackground, type CoachState } from '../src/engine/drills/coach';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { itemPass, newItem, PASS_SHARE } from '../src/engine/drills/ladder';
import { QUARTERS_BPM, withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { withCeiling } from '../src/engine/drills/itemStatus';
import { planFamily } from '../src/engine/drills/todayPlan';
import { cellKey, keyMatrix } from '../src/engine/drills/keyMatrix';
import { chalMemSet } from '../src/engine/challenge';
import { noteCover, type CoverLog } from '../src/engine/dailyAllocation';
import { subGapShares } from '../src/engine/practice/subGate';
import { comebackBlocks, comebackOf, returnBlocks } from '../src/engine/comeback';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { localDayOf } from '../src/engine/localDay';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import { lickPool } from '../src/engine/vocab';
import { daPlan, type Ctx } from '../src/ui/dailyPlan';
import { ensureDayKey, matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import { placedAt, register, settingsOf } from './placedLib';
import { DS, S } from './frontierLib';
import type { TrackId } from '../src/engine/styles';

export interface SimTake { s: number; item: string; bpm: number; target: number; share: number; clean: boolean; warm: boolean; chal: boolean; free: boolean; check: boolean; nps: number; tnps: number }
export interface SimSession { day: number; shape: string; takes: SimTake[]; passed: number; newItems: number; lead: string; cells: string[]; line: string }
export interface SimOut { sessions: SimSession[]; items: Record<string, ItemState>; passedAt: Map<string, number> }
export interface SimOpts {
  /** Clean share of the takes (independent draws), or a rule of the take's tempo share of the target. */
  p: number | ((share: number, rng: () => number, s: number) => boolean);
  days: readonly number[];
  mod?: 'workout' | 'key';
  tracks?: readonly TrackId[];
  /** Placed by the level test at this level in every sub-area; else the self-report. */
  placed?: number;
  report?: 'bit' | 'well';
  minutes?: number;
  seed?: number;
  items?: Record<string, ItemState>;
  root?: (s: number) => number;
  /** The last practice day before the first session (a continued sim). */
  lastDay?: string;
}

const P = families('piano');
const VIEW = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null };
const T0 = Date.UTC(2026, 11, 1, 8);

/** A take's metrics, as the analyser would write them (tests/noStall/drills.ts metrics). */
function metrics(d: Drill, bpm: number, nps: number, clean: boolean, free: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: clean ? 'clean' : 'not', bpm, nps, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 3, missing: 0, timingMean: 0, timingSD: free ? null : (clean ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, velSD: 5, balance: null, overlap: null } as unknown as TakeMetrics;
}

/** The passed items (the frozen rule: ladder.ts itemPass at the item's target). */
export const passedOf = (items: Record<string, ItemState>): string[] => Object.values(items).filter((st) => (st.targetBpm ?? 0) > 0 && itemPass(st, 0, st.targetBpm!).target).map((st) => st.itemId);

export function simulate(o: SimOpts): SimOut {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) };
  chalMemSet(null);
  // the wall clock follows the sim (some reads take no `now`)
  vi.useFakeTimers({ toFake: ['Date'] });
  const rng = mulberry32(o.seed ?? 20261222);
  const tracks = [...(o.tracks ?? ['jazz'])] as TrackId[];
  let items: Record<string, ItemState> = JSON.parse(JSON.stringify(o.items ?? {}));
  const l = { rows: o.placed !== undefined ? placedAt(o.placed) : {}, tracks: tracks as never, items };
  const s = settingsOf(l, o.report ? ({ ...S, courseStart: { keys: { report: o.report } } } as never) : S);
  let cover: CoverLog = {};
  const out: SimOut = { sessions: [], items, passedAt: new Map() };
  const minutes = o.minutes ?? 30;
  o.days.forEach((dayN, k) => {
    l.items = items;
    register(l);
    let now = T0 + dayN * 86_400_000;
    vi.setSystemTime(now);
    const day = new Date(now).toISOString().slice(0, 10);
    const tier = matrixTierOf(s, DS, items, {});
    const gates = pianoGatesOf(s, DS, items, {}, Date.parse(`${day}T12:00:00Z`));
    const rec = planRecordOf(s, 'keys');
    const licks = lickPool(items, undefined);
    // Drills.tsx coachBg: the learner's working level per sub-area (subWOf), jazz as the main style (the click's order), past the basics from T2
    const gap = subGapShares(gates);
    const base: CoachBackground = { skilled: tier >= 2 || !!o.report, noProbe: true, subW: gates as never, ...(Object.keys(gap).length ? { subGap: gap } : {}), ...(inJazz(s, 'keys') ? { jazz: true } : {}) };
    const runs: { fam: FamilyDef; bg: CoachBackground; minutes: number; tag: string }[] = [];
    let cells: string[] = [];
    if ((o.mod ?? 'workout') === 'key') {
      const root = o.root ? o.root(k) : 0;
      const fam = keySessionLadder(P, root, 'major', tier, items, { jazz: inJazz(s, 'keys'), instrument: 'piano', now, licks, gates, tracks: rec } as never) as FamilyDef;
      if (fam) runs.push({ fam, bg: { ...base, minutes }, minutes, tag: 'key' });
    } else {
      ensureDayKey(s, DS, items, day, {});
      // App.tsx: a return after a gap plays the comeback's short plan, after more than 30 days the return session
      const prev = k > 0 ? new Date(T0 + o.days[k - 1] * 86_400_000).toISOString().slice(0, 10) : (o.lastDay ?? null);
      const cb = comebackOf(prev, day, minutes);
      const plan = daPlan({ s, ds: DS, items, course: 'keys', day, T: minutes, ...(cb?.back ? { back: true } : {}), reviewsDue: 0, view: VIEW, midi: true, input: true, cover, now: `${day}T08:00`, starts: {} } as unknown as Ctx);
      const by = new Map(keyMatrix(P, tier, items, { jazz: inJazz(s, 'keys'), day, instrument: 'piano', licks, gates, tracks: rec } as never).map((c) => [cellKey(c), c]));
      const axes: string[] = [];
      const blocks = plan ? (cb?.back ? returnBlocks(plan.blocks, cb.minutes, plan.back) : cb ? comebackBlocks(plan.blocks, cb.minutes) : plan.blocks) : [];
      for (const b of blocks) {
        const t = b.target as { kind: string; cells?: string[]; confirm?: string[]; family?: string; levels?: string[]; sight?: boolean; axis?: string; back?: true };
        if (t.axis) axes.push(t.axis);
        if (b.id === 'da-time') axes.push('dose-time');
        if (b.id === 'da-touch') axes.push('dose-touch');
        if (t.kind === 'rung' && t.cells?.length) {
          const cs = t.cells.map((x) => by.get(x)!).filter(Boolean);
          cells.push(...cs.map(cellKey));
          runs.push({ fam: planFamily(cs.map((cell) => ({ cell, why: t.back ? ('check' as const) : t.confirm?.includes(cellKey(cell)) ? ('confirm' as const) : ('strengthen' as const) }))), bg: { ...base, walk: true, resumeAt: 0, spiral: true, minutes: b.minutes }, minutes: b.minutes, tag: t.cells.map((x) => x.split(':').slice(2).join(':')).join('+') });
        } else if (t.kind === 'family' && t.levels?.length) {
          const f = familyById(t.family as never)!;
          runs.push({ fam: { ...f, levels: f.levels.filter((x) => t.levels!.includes(x.id)) } as FamilyDef, bg: { ...base, minutes: b.minutes }, minutes: b.minutes, tag: `dose:${t.family}` });
        } else runs.push({ fam: null as never, bg: {}, minutes: b.minutes, tag: t.sight ? 'sight' : t.kind });
      }
      cover = noteCover(cover, 'keys', `${day}T08:00`, axes);
    }
    const seen = new Set(Object.keys(items).filter((id) => items[id].takes > 0));
    const ses: SimSession = { day: dayN, shape: runs.map((r) => r.tag).join(' | '), takes: [], passed: 0, newItems: 0, lead: '', cells, line: '' };
    for (const run of runs) {
      const end = now + run.minutes * 60_000;
      if (run.fam) {
        let c: CoachState = coachStart(run.fam, items, 'fifths-up', now, run.bg);
        for (let n = 0; n < 200 && now < end; n++) {
          const t = coachTake(run.fam, c, items, 'fifths-up', () => true);
          const d = t.drill;
          const free = t.stage === 'free';
          const shown = free ? null : t.stage === 'quarters' ? QUARTERS_BPM : (t.play?.bpm ?? t.bpm);
          const nps = free ? 0 : t.stage === 'quarters' ? QUARTERS_BPM / 60 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60);
          const target = itemTargetBpm(d);
          const share = t.bpm / Math.max(1, target);
          const clean = free ? true : typeof o.p === 'number' ? rng() < o.p : o.p(share, rng, k);
          const m = metrics(d, t.bpm, t.nps ?? nps, clean, free);
          const st0 = items[d.itemId] ?? newItem(d);
          const at = new Date(now).toISOString();
          if (t.stage === 'free' || t.stage === 'quarters') items[d.itemId] = withStageTake(st0, t.stage, m);
          else items[d.itemId] = applyDrillTake(items, st0, m, t.bpm, at, DEFAULT_DRILL_SETTINGS, { targetBpm: target, activeMs: 20_000, ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
          ses.takes.push({ s: k, item: d.itemId, bpm: t.bpm, target, share, clean, warm: !!t.warm || !!t.declared, chal: !!t.challenge, free: free || t.stage === 'quarters', check: !!t.coldCheck || !!t.confirm, nps, tnps: (target * notesPerBeat(d)) / 60 });
          const played = t.play ? subDrill(d, t.play.per) : d;
          now += (free ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (shown ?? t.bpm) + 6) * 1000;
          vi.setSystemTime(now);
          const nx = coachAfter(run.fam, c, t, m, items, 'fifths-up', now, () => true);
          if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, localDayOf(new Date(now).toISOString()));
          for (const x of nx.items ?? []) {
            const { ceil: _c, ...cur } = items[x.itemId] ?? x;
            items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
          }
          c = nx.state;
          if (nx.end) break;
        }
      }
      now = Math.max(now, end);
      vi.setSystemTime(now);
    }
    items = JSON.parse(JSON.stringify(items));
    const done = passedOf(items);
    for (const id of done) if (!out.passedAt.has(id)) out.passedAt.set(id, k);
    ses.passed = done.length;
    ses.newItems = new Set(ses.takes.map((x) => x.item).filter((id) => !seen.has(id))).size;
    ses.lead = ses.takes[0]?.item ?? '';
    out.sessions.push(ses);
  });
  vi.useRealTimers();
  out.items = items;
  return out;
}

/** The diligent learner: 92 % clean up to 10 % over the item's target, 60 % up to 30 % over, 20 % past that. */
export const diligent = (p = 0.92) => (share: number, rng: () => number): boolean => rng() < (share <= 1.1 ? p : share <= 1.3 ? Math.min(p, 0.6) : Math.min(p, 0.2));

export const atTarget = (st: ItemState | undefined): boolean => !!st && (st.targetBpm ?? 0) > 0 && st.cleanBpm >= PASS_SHARE * st.targetBpm!;
const tally = (ids: string[]): Record<string, number> => ids.reduce((m, id) => ((m[id.split(':')[0]] = (m[id.split(':')[0]] ?? 0) + 1), m), {} as Record<string, number>);
/** The sessions between two visits of an item that was at its target and not passed at the first of them. */
export function owedGaps(r: SimOut): number[] {
  const out: number[] = [];
  const last = new Map<string, number>();
  const best = new Map<string, number>();
  r.sessions.forEach((s, i) => {
    for (const id of new Set(s.takes.map((t) => t.item))) {
      if (last.has(id) && (best.get(id) ?? 0) >= PASS_SHARE && !(r.passedAt.has(id) && r.passedAt.get(id)! < i)) out.push(i - last.get(id)!);
      last.set(id, i);
    }
    for (const t of s.takes) if (t.clean && !t.free && !t.warm) best.set(t.item, Math.max(best.get(t.item) ?? 0, t.share));
  });
  return out;
}
/** How long the items still owing checks at the end have waited (sessions since their last visit): [≤ 3, 4–6, 7 or more]. */
export function owedNow(r: SimOut): number[] {
  const last = new Map<string, number>();
  r.sessions.forEach((s, i) => s.takes.forEach((t) => last.set(t.item, i)));
  const w = Object.values(r.items).filter((x) => atTarget(x) && !r.passedAt.has(x.itemId) && last.has(x.itemId)).map((x) => r.sessions.length - last.get(x.itemId)!);
  return [w.filter((x) => x <= 3).length, w.filter((x) => x > 3 && x < 7).length, w.filter((x) => x >= 7).length];
}
/** The first timed take of every item new to the learner, as a share (%) of its target. */
export function newOpens(r: SimOut): number[] {
  const seen = new Set<string>();
  const out: number[] = [];
  for (const s of r.sessions)
    for (const t of s.takes) {
      if (t.free || seen.has(t.item) || t.item.includes(':x-') || /:(reg|rhy|split|col|con)-/.test(t.item)) continue;
      seen.add(t.item);
      out.push(Math.round(100 * t.share));
    }
  return out;
}
/** The check takes of items that had ALREADY reached their target (a clean take at the target before it): the returns that owe a check at the
 *  target. A check on an item still climbing is asked at the tempo it has reached, under the target, and is not one (2026-12-25). */
function owedChecks(r: SimOut): { all: number; atTarget: number } {
  const best = new Map<string, number>();
  const o = { all: 0, atTarget: 0 };
  for (const s of r.sessions)
    for (const t of s.takes) {
      if (t.check && (best.get(t.item) ?? 0) >= PASS_SHARE - 1e-9) {
        o.all++;
        if (t.share >= PASS_SHARE - 1e-9) o.atTarget++;
      }
      if (t.clean) best.set(t.item, Math.max(best.get(t.item) ?? 0, t.share));
    }
  return o;
}
/** The sim's numbers in one line each (the report's table). */
export function numbers(r: SimOut) {
  const items = Object.values(r.items).filter((x) => x.takes > 0);
  const gaps: number[] = [];
  const last = new Map<string, number>();
  r.sessions.forEach((s, i) => {
    for (const id of new Set(s.takes.map((t) => t.item))) {
      if (last.has(id)) gaps.push(i - last.get(id)!);
      last.set(id, i);
    }
  });
  const med = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
  return {
    sessions: r.sessions.length,
    takes: r.sessions.reduce((n, s) => n + s.takes.length, 0),
    items: items.length,
    atTarget: items.filter(atTarget).length,
    passed: r.passedAt.size,
    firstPass: r.passedAt.size ? Math.min(...r.passedAt.values()) + 1 : null,
    shapes: new Set(r.sessions.map((s) => s.shape)).size,
    leads: new Set(r.sessions.map((s) => s.lead)).size,
    newItems: r.sessions.map((s) => s.newItems),
    newShare: Math.round((100 * r.sessions.reduce((n, s) => n + s.newItems, 0)) / Math.max(1, r.sessions.reduce((n, s) => n + new Set(s.takes.map((t) => t.item)).size, 0))),
    chal: r.sessions.map((s) => s.takes.filter((t, i, a) => t.chal && !a[i - 1]?.chal).length),
    checks: r.sessions.map((s) => s.takes.filter((t) => t.check).length),
    checksAtTarget: r.sessions.map((s) => s.takes.filter((t) => t.check && t.share >= PASS_SHARE - 1e-9).length),
    owedChecks: owedChecks(r),
    medGap: med(gaps),
    passedBy: tally([...r.passedAt.keys()]),
    atBy: tally(items.filter(atTarget).map((x) => x.itemId)),
    owedGap: med(owedGaps(r)),
    owedHist: owedGaps(r).reduce((m, g) => ((m[Math.min(g, 9)] = (m[Math.min(g, 9)] ?? 0) + 1), m), {} as Record<number, number>),
    owedNow: owedNow(r),
    newOpen: med(newOpens(r)),
    speed: r.sessions.map((s) => Math.round(100 * med(s.takes.filter((t) => !t.free && !t.warm).map((t) => t.nps))) / 100),
  };
}
