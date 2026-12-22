// The placed learner's offers, one list per selector (owner BLOCKER 2026-12-22: a placement must set what is offered). Every
// selector the app has on the piano is read through the same calls its screens make; each offer carries its content level and
// whether the learner played it. Shared by tests/placedWorkingLevel.test.ts.
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { contentTier } from '../src/engine/contentTier';
import { STEP_SUB } from '../src/engine/subAreas';
import { keyLadderPicks, ladderRungs, laterRungs, rungIdOf, type KeyPick, type LadderRung } from '../src/engine/drills/keyIndex';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { playbackPick, readingPick, transposePick } from '../src/engine/practice/freshSlot';
import { lickPool } from '../src/engine/vocab';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import { matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import { courseView, pieceShelf, standardsLevel } from '../src/engine/progressView';
import type { Settings } from '../src/storage/progress';
import { improvAreaOf, progressStores, readingTierOf, sourcesOf, studioSubLevel } from '../src/ui/courseProgress';
import { sightLevelOf } from '../src/engine/channelPlan';
import { daPlan, matrixSource, type Ctx } from '../src/ui/dailyPlan';
import type { ItemState } from '../src/engine/drills/types';
import type { AxisRow } from '../src/storage/axisRows';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { SUB_AREAS } from '../src/engine/subAreas';
import { registerProgressStores } from '../src/ui/courseProgress';
import { DS, S } from './frontierLib';

export interface Offer {
  sub: string;
  id: string;
  tier: number;
  played: boolean;
}
export interface PlacedLearner {
  rows: Record<string, AxisRow>;
  items?: Record<string, ItemState>;
  starts?: Record<string, number>;
  /** The learner's tracks, main first (default: jazz only). */
  tracks?: readonly ('jazz' | 'classical')[];
}
/** The learner's settings: the default learner's, with their own track record when one is given. */
export const settingsOf = (l: PlacedLearner, s: Settings = S): Settings => (l.tracks ? ({ ...s, courseTracks: { keys: { tracks: [...l.tracks], electives: [] } } } as unknown as Settings) : s);
const P = families('piano');
/** A rung's own level (a speed step's top; a view's: the ladder writes it, contentTier knows only the step it plays). */
const rungTop = (r: LadderRung): number => Math.max(r.min, r.max ?? 0, contentTier(r.id) ?? 0);
const RUNG_LEVEL = new Map([...(['major', 'minor'] as const)].flatMap((g) => [...ladderRungs(g, 'piano'), ...laterRungs(g, 'piano')]).map((r) => [rungIdOf(r), rungTop(r)] as const));

export const DAY = '2026-12-22';
const NOW = Date.parse(`${DAY}T12:00:00Z`);

/** A learner placed at `level` in every sub-area of every area (`areas`: which). */
export function placedAt(level: number, areas: readonly string[] = [...new Set(SUB_AREAS.map((s) => s.area as string))]): Record<string, AxisRow> {
  const placedTier = Object.fromEntries(areas.map((a) => [a, { t: level, src: 'test', at: '2026-12-21T10:00:00.000Z', subs: Object.fromEntries(SUB_AREAS.filter((s) => s.area === a).map((s) => [s.id, level])) }]));
  return mergeAxisRows({}, axisStoreRow('keys', { placedTier } as never))!;
}

export function register(l: PlacedLearner): void {
  const r = axisReaders(l.rows);
  registerProgressStores({ axis: r, earTrials: r, earRounds: r, levelUps: r, improv: r, track: l.tracks?.[0] ?? 'jazz', tracks: l.tracks ?? ['jazz'], pieces: [], tunes: null } as never);
}

const playedOf = (specs: readonly { itemId: string }[], items: Record<string, ItemState>): boolean => specs.some((d) => (items[d.itemId]?.takes ?? 0) > 0);

/** Every selector's offers. `roots`: the keys of the by-key session (default C and E♭). */
export function offersOf(l: PlacedLearner, roots: readonly number[] = [0, 3]): Record<string, Offer[]> {
  register(l);
  const S = settingsOf(l);
  const items = l.items ?? {};
  const starts = (l.starts ?? {}) as never;
  const tier = matrixTierOf(S, DS, items, starts);
  const gates = pianoGatesOf(S, DS, items, starts, NOW);
  const tracks = planRecordOf(S, 'keys');
  const licks = lickPool(items, undefined);
  const jazz = inJazz(S, 'keys');
  const lickLv = new Map(licks.map((x) => [`lick-${x.id}`, x.level ?? 1]));
  const offer = (id: string, lvl: { specs: unknown[] }, minTier: number): Offer => {
    const ds = (lvl as { specs: unknown[] }).specs.flatMap((_, k) => specDrills(lvl as never, k, 'fifths-up'));
    return { sub: STEP_SUB[id] ?? '-', id, tier: lickLv.get(id) ?? contentTier(id) ?? minTier, played: playedOf(ds, items) };
  };
  const out: Record<string, Offer[]> = { session: [], improv: [], byKey: [], matrix: [], daily: [], fresh: [], reading: [], standards: [], pieces: [], etudes: [], doses: [] };
  const base = { instrument: 'piano' as const, jazz, licks, gates, tracks, now: NOW };
  for (const root of roots)
    for (const g of ['major', 'minor'] as const) {
      const p = keyLadderPicks(P, root, g, tier, items, base as never);
      const push = (xs: readonly KeyPick[], to: string) => {
        for (const x of xs) {
          const o = { ...offer(x.rung.id, x.lvl, x.rung.min), ...(x.rung.block === 'G' ? {} : { tier: rungTop(x.rung) }) };
          out[to].push(o);
          if (x.rung.fam === 'k-stage' || STEP_SUB[x.rung.id] === 'lines') out.improv.push(o);
        }
      };
      push(p?.chosenR ?? [], 'session');
      push(p?.all ?? [], 'byKey');
      for (const f of [readingPick, playbackPick, transposePick]) {
        const pick = f({ root, minor: g === 'minor', tier, gates, items });
        if (pick) out.fresh.push({ sub: pick.sub, id: pick.stepId ?? 'transpose', tier: pick.lvl, played: false });
      }
    }
  for (const c of keyMatrix(P, tier, items, { jazz, day: DAY, instrument: 'piano', licks, gates, tracks } as never)) {
    const id = c.rung.replace(/^[^:]*:/, '');
    out.matrix.push({ sub: STEP_SUB[id] ?? '-', id, tier: lickLv.get(id) ?? RUNG_LEVEL.get(c.rung) ?? contentTier(id) ?? 0, played: c.need.s > 0 });
  }
  const ctx = { s: S, ds: DS, items, course: 'keys', day: DAY, T: 45, reviewsDue: 0, view: { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null }, midi: true, input: true, cover: {}, starts } as unknown as Ctx;
  const src = matrixSource(ctx)!;
  for (const c of src.candidates()) if (c.offered) { const id = c.rung.replace(/^[^:]*:/, ''); out.daily.push({ sub: STEP_SUB[id] ?? '-', id, tier: lickLv.get(id) ?? RUNG_LEVEL.get(c.rung) ?? contentTier(id) ?? 0, played: c.s > 0 }); }
  const d = src.doses({ time: true, touch: true });
  for (const id of [...d.time, ...d.touch]) out.doses.push({ sub: STEP_SUB[id] ?? '-', id, tier: contentTier(id) ?? 0, played: false });
  const sight = sightLevelOf({ instrument: 'piano', items, order: 'fifths-up', start: undefined, tier: readingTierOf('keys', items, NOW), day: DAY, key: 0 } as never);
  if (sight) out.reading.push({ sub: 'reading', id: sight.id, tier: contentTier(sight.id) ?? 0, played: false });
  const ps = { ...sourcesOf({ drillItems: items, vocal: undefined }), ...progressStores(), now: NOW };
  for (const [name, track, sub] of [['standards', 'jazz', 'standards'], ['pieces', 'classical', 'pieces'], ['etudes', 'classical', 'etudes']] as const) {
    const sh = pieceShelf('keys', { ...ps, track } as never, sub);
    for (const x of sh?.picks ?? []) out[name].push({ sub, id: x.exId, tier: x.tier, played: false });
    if (sh) out[name].push({ sub, id: `target`, tier: sh.target, played: false });
  }
  return out;
}

/** Everything a learner reads that the working level can touch, as one text (the no-placement golden): each selector's offers,
 *  three daily plans, the course view on each track, the studio, reading and matrix levels. */
export function dumpOf(l: PlacedLearner, s0: Settings = S): string {
  const s = settingsOf(l, s0);
  const o = offersOf(l);
  const items = l.items ?? {};
  const starts = (l.starts ?? {}) as never;
  const view = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null };
  const plans = ['2026-12-22', '2026-12-23', '2026-12-24'].map((day) => daPlan({ s, ds: DS, items, course: 'keys', day, T: 45, reviewsDue: 0, view, midi: true, input: true, cover: {}, starts } as unknown as Ctx));
  const src = { ...sourcesOf({ drillItems: items, vocal: undefined }), now: NOW };
  const views = (['jazz', 'classical'] as const).map((track) => courseView('keys', { ...src, track }));
  return JSON.stringify({
    o,
    plans: plans.map((p) => p && { blocks: p.blocks, axes: p.axes, waiting: p.waiting, dose: p.dose }),
    views: views.map((v) => ({ level: v.level, areas: v.areas })),
    studio: studioSubLevel(improvAreaOf('keys', { drillItems: items, vocal: undefined })),
    reading: readingTierOf('keys', items, NOW),
    tier: matrixTierOf(s, DS, items, starts),
    gates: pianoGatesOf(s, DS, items, starts, NOW),
    standards: standardsLevel(src),
  });
}

/** "min–max (n)" of the unplayed offers of a selector. */
export const span = (xs: readonly Offer[]): string => {
  const t = xs.filter((x) => !x.played).map((x) => x.tier);
  return t.length ? `${Math.min(...t)}-${Math.max(...t)} (${t.length})` : 'none';
};
