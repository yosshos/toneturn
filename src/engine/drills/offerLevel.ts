// Class H of the one offer gate (docs/SPEC-PROGRESS-MODEL.md v12.18 §15.2 (b) class H, §15.8 C23, C27): the hub's and the
// coach's level through the gate. Today's current level stays (the hub's `currentLevel` from `drillStart`, the coach's
// `coachStart`), with one change: a level whose every spec is blocked by an unmet rows 1–3 edge (the cadence flow, the
// Harris options, the HS rungs; each spec judged on its own row) is replaced by the source level the first unmet edge
// names, recursing while that level is itself blocked — in the same family or another. A level with some allowed specs
// is served narrowed to them. A narrowed level is done only when every row (Harris: option) whose edges are met now is
// done by its own drills (stateless, v12.18). Built as a wrapper the class H selectors use, never inside
// `currentLevel` (its other readers — the doses, the channel plan, `skillDrillsInKey` — must not inherit cross-family
// results). Pure.

import type { Drill, DrillSettings, ItemState } from './types';
import type { FamilyDef, LevelDef } from './generate';
import type { TodayItem } from './ladder';
import { currentLevel, families, firstSpecDrill, levelDone, levelOfDrill, levelStars, skillDrillsInKey, targetBpmOf, todayDrills } from './plan';
import { PASS_SHARE } from './ladder';
import { TOO_EASY } from '../tempo/start';
import { reachedOf } from './reached';
import { contentTier } from '../contentTier';
import { placedFloor } from '../workingLevel';
import { keyLearner } from './keyIndex';
import { classifyOption, rowOfClass } from './tonality';
import { assertOffered, canOffer, stamping, type OfferCtx, type OfferItem, type OfferLearner, type OfferVerdict } from '../offer/gate';
import { edgesInto, hasEdgesInto, isRows13, type PrereqEdge } from '../offer/graph';
import { familyOwner } from '../registry/owner';
import type { HubInst as RegistryHubInst } from '../registry';

type Order = DrillSettings['keyOrder'];
type Spec = LevelDef['specs'][number];
export type HubInst = RegistryHubInst;

/** v12.16: the row a spec sits on — `rowOfClass(classifyOption(fam, spec).cls)`; 'both' fits either row. */
export function specRowOf(fam: string, sp: Spec): 'major' | 'minor' | 'both' {
  const r = rowOfClass(classifyOption(fam, sp as unknown as Parameters<typeof classifyOption>[1]).cls);
  return r === 'major' || r === 'minor' ? r : 'both';
}

const specItem = (fam: string, level: LevelDef, k: number, group: 'major' | 'minor', key?: number): OfferItem => {
  const sp = level.specs[k] as Spec & { option?: number; kind?: string };
  return { kind: 'level', fam, levelId: level.id, specIdx: k, group, ...(sp.option !== undefined ? { option: sp.option } : {}), specKind: String(sp.kind ?? ''), ...(key !== undefined ? { key } : {}) };
};

/** One spec's verdict, on its own row ('both': allowed when either row allows it; the unmet edges of the first row asked). */
export function specVerdict(fam: string, level: LevelDef, k: number, learner: OfferLearner, ctx: OfferCtx, key?: number): OfferVerdict {
  const row = specRowOf(fam, level.specs[k]);
  const rows: ('major' | 'minor')[] = row === 'both' ? ['major', 'minor'] : [row];
  let first: OfferVerdict | null = null;
  for (const g of rows) {
    const v = canOffer(specItem(fam, level, k, g, key), learner, ctx);
    if (v.ok) return v;
    first ??= v;
  }
  return first!;
}

/** The level narrowed to its allowed specs (the same object when all are allowed; null when none is). */
export function gateLevel(fam: string, level: LevelDef, learner: OfferLearner, ctx: OfferCtx, key?: number): LevelDef | null {
  if (!hasEdgesInto(`tech:${level.id}`) && !stamping(learner)) return level;
  const ok = level.specs.map((_, k) => specVerdict(fam, level, k, learner, ctx, key).ok);
  if (ok.every(Boolean)) return level;
  if (!ok.some(Boolean)) return null;
  return { ...level, specs: level.specs.filter((_, k) => ok[k]) };
}

/**
 * The level's specs grouped by the edges that hold them (one group per row, Harris option or HS kind), each with its
 * verdict now; null for a level with no explicit edge. The stateless "narrowed level comes back" rule reads it.
 */
export function rowGroups(fam: string, level: LevelDef, learner: OfferLearner, ctx: OfferCtx): { level: LevelDef; open: boolean }[] | null {
  const node = `tech:${level.id}`;
  if (!hasEdgesInto(node)) return null;
  const by = new Map<string, { specs: Spec[]; open: boolean }>();
  level.specs.forEach((sp, k) => {
    const row = specRowOf(fam, sp);
    const o = sp as Spec & { option?: number; kind?: string };
    const sig = (g: 'major' | 'minor') => edgesInto(node, { group: g, ...(o.option !== undefined ? { option: o.option } : {}), kind: String(o.kind ?? '') }).map((e) => `${e.source}:${e.from.map((f) => `${f.node}~${f.pick ?? ''}`).join('|')}`).join(';');
    const key = `${row}#${row === 'minor' ? sig('minor') : sig('major')}${row === 'both' ? `#${sig('minor')}` : ''}`;
    const open = specVerdict(fam, level, k, learner, ctx).ok;
    const g = by.get(key) ?? { specs: [], open: true };
    g.specs.push(sp);
    g.open = g.open && open;
    by.set(key, g);
  });
  return [...by.values()].map((g) => ({ level: { ...level, specs: g.specs }, open: g.open }));
}

/** An item id without its key field: the same exercise in any key. */
const keyless = (id: string): string => {
  const p = id.split(':');
  return p.length > 2 && /^\d+$/.test(p[2]) ? [...p.slice(0, 2), '*', ...p.slice(3)].join(':') : id;
};
/**
 * Owner 2026-12-22 (Hanon No. 6 clean at Level 4, and Finger independence still opened on the five-finger pattern): the steps of
 * a family the learner's own takes show to be far too easy. The evidence is the hardest step of the family with an item
 * reached at its target; a step more than the review span under it (workingLevel.ts placedFloor: the one floor the level
 * test's placement uses) is passed over when a run or the hub picks where to start. A step in progress (an item played and
 * still under its target) keeps its place, and nothing is marked done: the step stays open in the family's list. A step the
 * coach itself left because it was too easy (each of its forms reached at TOO_EASY x its target, hands together standing for
 * each hand) is passed over the same way: the next session does not open on it again.
 */
export function easyLevels(fam: FamilyDef, items: Record<string, ItemState>, order: Order, now: number = Date.now()): ReadonlySet<string> {
  const out = new Set<string>();
  const fids = new Set(fam.levels.flatMap((l) => l.specs.map((s) => String(s.family))));
  const seen = new Map<string, { hi: number; lo: number }>();
  let any = false;
  for (const [id, s] of Object.entries(items)) {
    if (!s || !(s.takes > 0) || !fids.has(id.slice(0, id.indexOf(':')))) continue;
    const b = reachedOf(s, now);
    any ||= b > 0;
    const k = keyless(id);
    const x = seen.get(k);
    seen.set(k, x ? { hi: Math.max(x.hi, b), lo: Math.min(x.lo, b) } : { hi: b, lo: b });
  }
  if (!any) return out;
  // (only an exercise the learner has played is generated: the hub reads this for every family)
  const heads = new Set([...seen.keys()].map((k) => k.split(':').slice(0, 2).join(':')));
  let top: number | null = null;
  const open = new Set<string>();
  const left = new Set<string>();
  const tiers = fam.levels.map((l) => {
    const t = contentTier(l.id);
    const forms = new Map<string, boolean>();
    const rl = l.specs.some((s) => s.hands === 'RL');
    l.specs.forEach((s, i) => {
      const d = heads.has(`${s.family}:${s.kind}`) ? firstSpecDrill(l, i, order) : undefined;
      const x = d ? seen.get(keyless(d.itemId)) : undefined;
      const tgt = d && x ? targetBpmOf(l, d) : 0;
      const form = `${s.kind}|${!!(s as { minor?: boolean }).minor}|${(s as { scale?: string }).scale ?? ''}|${(s as { option?: number }).option ?? 0}|${rl ? '' : s.hands}`;
      forms.set(form, !!forms.get(form) || ((!rl || s.hands === 'RL') && !!x && x.hi >= TOO_EASY * tgt - 0.5));
      if (!x) return;
      if (x.lo < PASS_SHARE * tgt - 0.5) open.add(l.id);
      if (x.hi >= PASS_SHARE * tgt - 0.5 && t !== null) top = Math.max(top ?? 0, t);
    });
    if (forms.size && [...forms.values()].every(Boolean)) left.add(l.id);
    return t;
  });
  for (const l of fam.levels.slice(0, -1)) if (left.has(l.id) && !open.has(l.id)) out.add(l.id);
  const lo = placedFloor(top);
  if (lo !== undefined) fam.levels.forEach((l, i) => void (tiers[i] !== null && tiers[i]! < lo && !open.has(l.id) && out.add(l.id)));
  return out;
}

/** The hub's "done" (v12.18): `levelDone`, and every open row (option) at 3 stars over its own drills. */
export function hubDone(fam: FamilyDef, level: LevelDef, items: Record<string, ItemState>, order: Order, learner: OfferLearner, ctx: OfferCtx): boolean {
  if (!levelDone(level, items, order)) return false;
  const gs = rowGroups(fam.id, level, learner, ctx);
  return !gs || gs.every((g) => !g.open || levelStars(g.level, items, order) >= 3);
}

/** The family of a level id in a catalogue. */
export function levelHome(fams: FamilyDef[], node: string): { fam: FamilyDef; level: LevelDef } | null {
  const id = node.replace(/^tech:/, '');
  const fid = id.replace(/-\d+$/, '');
  const fam = fams.find((f) => f.id === fid);
  const level = fam?.levels.find((l) => l.id === id);
  return fam && level ? { fam, level } : null;
}

export interface ClassHPick {
  fam: FamilyDef;
  /** The level to serve, narrowed to its allowed specs. */
  level: LevelDef;
  /** The redirect chain (today's level first), when the level served is a source of an unmet rows 1–3 edge. */
  chain?: string[];
  /** The edge the served source has to meet (on the redirect chain), for the coach's "stay until it is met". */
  edge?: PrereqEdge;
}

/**
 * §15.2 class H (1): serve `level`, narrowed; when no spec is allowed and the block is a rows 1–3 edge, the source level the
 * first unmet edge of the first blocked spec names (graph order, its first source), recursing. Anything else that blocks
 * (no rows 1–3 edge in the way) keeps today's level, as before OG-1.
 */
export function classH(fams: FamilyDef[], fam: FamilyDef, level: LevelDef, learner: OfferLearner, ctx: OfferCtx): ClassHPick {
  const chain: string[] = [];
  let edge: PrereqEdge | undefined;
  let f = fam;
  let l = level;
  for (let hop = 0; hop < 16; hop++) {
    const g = gateLevel(f.id, l, learner, ctx);
    if (g) return chain.length ? { fam: f, level: g, chain: [...chain, l.id], ...(edge ? { edge } : {}) } : { fam: f, level: g };
    const v = specVerdict(f.id, l, 0, learner, ctx);
    const e = v.unmet.find(isRows13);
    const src = e ? e.from.map((x) => levelHome(fams, x.node)).find((x) => !!x) : null;
    if (!e || !src || chain.includes(src.level.id)) break;
    chain.push(l.id);
    edge = e;
    f = src.fam;
    l = src.level;
  }
  // nothing names an allowed source (a cycle, or a source outside this catalogue): today's level, as before
  return { fam, level };
}

const ctxH = (selector: 'drills.hub' | 'coach.start' | 'coach.next', course: OfferCtx['course'], day = ''): OfferCtx => ({ selector, mode: 'plan', course, day });
const courseOf = (inst: HubInst): OfferCtx['course'] => (inst === 'piano' ? 'keys' : inst);

const FAMS = new Map<HubInst, FamilyDef[]>();
/** The hub's offer learner for an instrument (the shared per-snapshot learner over the whole catalogue; one catalogue
 *  array per instrument, so the per-snapshot cache hits). */
export function hubLearner(inst: HubInst, items: Record<string, ItemState>): { fams: FamilyDef[]; learner: OfferLearner } {
  let fams = FAMS.get(inst);
  if (!fams) FAMS.set(inst, (fams = families(inst)));
  return { fams, learner: keyLearner(fams, inst === 'piano' || inst === 'guitar' || inst === 'bass' ? inst : 'drums', items) };
}

/**
 * `drills.hub` (§15.4, C23): today's current level (catalogue order from `drillStart`, the per-row "done"), then class H.
 * Today's all-done fallback (the last level) stays.
 */
const HUB_MEMO = new WeakMap<object, Map<string, ClassHPick>>();
export function hubLevel(fam: FamilyDef, items: Record<string, ItemState>, order: Order, start: number | undefined, inst: HubInst): ClassHPick {
  // per item snapshot (M4 shape): the hub cards re-render often on one snapshot; a take makes a new snapshot
  let memo = HUB_MEMO.get(items);
  if (!memo) HUB_MEMO.set(items, (memo = new Map()));
  const mk = `${inst}|${fam.id}|${fam.levels.length}|${String(order)}|${start ?? ''}`;
  const hit = memo.get(mk);
  if (hit && (hit.fam.id !== fam.id || hit.fam === fam || hit.fam.levels.length === fam.levels.length)) return hit.fam.id === fam.id ? { ...hit, fam } : hit;
  const { fams, learner } = hubLearner(inst, items);
  const ctx = ctxH('drills.hub', courseOf(inst));
  let p: ClassHPick;
  const from0 = Math.max(1, start ?? 1);
  const easy = easyLevels(fam, items, order);
  // families without an explicit edge keep exactly today's level (and its cost)
  if (!fam.levels.some((l) => hasEdgesInto(`tech:${l.id}`))) p = { fam, level: easy.size ? (fam.levels.find((l) => l.level >= from0 && !easy.has(l.id) && !levelDone(l, items, order)) ?? currentLevel(fam, items, order, start)) : currentLevel(fam, items, order, start) };
  else {
    const cur = fam.levels.find((l) => l.level >= from0 && !easy.has(l.id) && !hubDone(fam, l, items, order, learner, ctx)) ?? fam.levels[fam.levels.length - 1];
    const h = classH(fams, fam, cur, learner, ctx);
    p = h.fam.id === fam.id ? { ...h, fam } : h;
  }
  memo.set(mk, p);
  return p;
}

/** The hub card's / family page's level of a family: the class H pick when it stays in the family, else today's level
 *  (a family listing is the learner's browse, E1; a cross-family source shows on its own family's card). */
export function hubFamilyLevel(fam: FamilyDef, items: Record<string, ItemState>, order: Order, start: number | undefined, inst: HubInst): LevelDef {
  const p = hubLevel(fam, items, order, start, inst);
  return p.fam.id === fam.id ? (fam.levels.find((l) => l.id === p.level.id) ?? currentLevel(fam, items, order, start)) : currentLevel(fam, items, order, start);
}

/** `drills.hub` (§15.4): today's technique items for the path / workout queue — each active family's class H level. */
export function hubTodayDrills(settings: Parameters<typeof todayDrills>[0], items: Record<string, ItemState>, start: Parameters<typeof todayDrills>[2] = {}, customs: Parameters<typeof todayDrills>[3] = [], n = 5, now: number | string = Date.now()): TodayItem[] {
  const inst = settings.instrument ?? 'piano';
  const out = todayDrills(settings, items, start, customs, n, now, (f) => hubLevel(f, items, settings.keyOrder, start[f.id], inst).level);
  const { learner } = hubLearner(inst, items);
  const ctx: OfferCtx = { selector: 'drills.hub', mode: 'plan', course: courseOf(inst), day: '' };
  const lv = out.map((t) => drillSpecOf(t.drill));
  if (stamping(learner)) for (const x of lv) if (x) specVerdict(x.fam, x.level, x.k, learner, ctx);
  return assertOffered('drills.hub', out.filter((_, i) => !!lv[i]), (t) => drillItem(drillSpecOf(t.drill)!), learner) && out;
}

/** A catalogue drill's level and spec (the player's own drills have none). */
export function drillSpecOf(d: Drill): { fam: string; level: LevelDef; k: number } | null {
  const level = levelOfDrill(d);
  if (!level) return null;
  const o = (d.spec as { option?: number }).option;
  const k = level.specs.findIndex((sp) => String((sp as { kind?: string }).kind) === String(d.spec.kind) && (sp as { option?: number }).option === o);
  return k >= 0 ? { fam: String(d.spec.family), level, k } : null;
}
/** The stamp shape of a spec verdict (non-keyed level item). */
export const drillItem = (x: { fam: string; level: LevelDef; k: number }): OfferItem => {
  const o = (x.level.specs[x.k] as { option?: number }).option;
  return { kind: 'level', fam: x.fam, levelId: x.level.id, ...(o !== undefined ? { option: o } : {}) };
};

/** `drills.inKey` (§15.4): a family's drills in one key, each level narrowed to its offered specs in that key. */
export function inKeyDrills(fam: FamilyDef, items: Record<string, ItemState>, order: Order, key: number, start: number | undefined, inst: HubInst): Drill[] {
  const { learner } = hubLearner(inst, items);
  const ctx: OfferCtx = { selector: 'drills.inKey', mode: 'plan', course: courseOf(inst), day: '' };
  return skillDrillsInKey(fam, items, order, key, start, (l) => gateLevel(fam.id, l, learner, ctx, key));
}

/**
 * A library lick through the gate (Q-OG-5, owner 2026-12-01): the interim LICK_TIER (the library level) under the
 * ceiling (today's tier, when the caller has one; Repertoire, C10) and the lick-step edges (the blues scale before the
 * blues licks); the player's own captured licks are exempt from the ceiling (their own choice), not from the edges.
 */
export function lickOffered(l: { id: string; level?: number; own?: boolean }, key: number | undefined, inst: HubInst, items: Record<string, ItemState>, selector: string, tier?: number, mode: OfferCtx['mode'] = 'plan'): boolean {
  const { learner: base } = hubLearner(inst, items);
  const learner: OfferLearner = tier === undefined ? base : { ...base, tierOf: (it) => (it.kind === 'lick' ? Math.max(0, it.level ?? 1) : 0), areaOf: (it) => (it.kind === 'lick' ? 'repertoire' : ''), areas: { repertoire: { level: null, placed: null, ceiling: tier } } };
  return canOffer({ kind: 'lick', id: l.id, ...(key !== undefined ? { key } : {}), ...(l.level !== undefined ? { level: l.level } : {}), ...(l.own ? { own: true } : {}) }, learner, { selector, mode, course: courseOf(inst), day: '', ...(mode === 'retained' ? { e4: 'entered' as const } : {}) }).ok;
}

/** A class D selector's level (a dose, a check): offered at all (some spec allowed) through the gate. */
export function levelOffered(fam: string, level: LevelDef, selector: string, items: Record<string, ItemState>, key?: number): boolean {
  const inst = instOfFamily(fam);
  const { learner } = hubLearner(inst, items);
  return !!gateLevel(fam, level, learner, { selector, mode: 'plan', course: courseOf(inst), day: '' }, key);
}

/** `improv.level` (§15.4): an improvisation level through the gate (the blues level after the blues scale, Q-OG-4c). */
export function improvOffered(levelId: string, inst: HubInst, items: Record<string, ItemState>, selector = 'improv.level'): boolean {
  return canOffer({ kind: 'improv', levelId }, hubLearner(inst, items).learner, { selector, mode: 'plan', course: courseOf(inst), day: '' }).ok;
}

/**
 * `start.taste` / `start.real` (§15.2 E3, Q-OG-6 accepted 2026-12-01): is any catalogue pick of a card beyond — a drill
 * level whose every spec is held by an unmet real musical edge (rows 1–3 or an owner-named edge), the card's earlier
 * picks counted as met (it is a ramp)? Then the card is shown under the E3 waiver with "A taste of what's ahead".
 * Non-catalogue picks (melody, synthetic `real:` levels) are never beyond; no tier ceiling applies to drill levels
 * before OG-2b.
 */
export function tasteBeyond(picks: readonly { level: string }[], inst: HubInst, items: Record<string, ItemState>): boolean {
  const { fams, learner } = hubLearner(inst, items);
  const ctx: OfferCtx = { selector: 'start.taste', mode: 'plan', course: courseOf(inst), day: '' };
  const earlier = new Set<string>();
  for (const p of picks) {
    const home = levelHome(fams, p.level);
    if (home) {
      const blocked = home.level.specs.every((_, k) => specVerdict(home.fam.id, home.level, k, learner, ctx).unmet.some((e) => isRows13(e) && !e.from.some((f) => earlier.has(f.node))));
      if (blocked) return true;
    }
    earlier.add(`tech:${p.level}`);
  }
  return false;
}

/** The instrument of a family id (the catalogue prefixes). */
export const instOfFamily = (fam: string): HubInst => familyOwner({ family: fam }, { legacy: 'instOfFamily' }); // SPEC-COURSE-REGISTRY step 3 (gaps voiceAsPianoInHub / gBassAsGuitar / unownedAsKeys)

/**
 * The drills a selector may offer (PM §15.2, class H / D): each catalogue drill judged as its own spec, on its own row, in
 * its own key (`specVerdict` with the drill's key); the player's own drills and levels with no explicit edge pass at once.
 * Keeps the input order (§15.2 (c)).
 */
export function gateDrills(ds: readonly Drill[], selector: string, inst: HubInst, items: Record<string, ItemState>, mode: OfferCtx['mode'] = 'plan'): Drill[] {
  const { learner } = hubLearner(inst, items);
  const ctx: OfferCtx = { selector, mode, course: courseOf(inst), day: '' };
  const memo = new Map<string, boolean>();
  return ds.filter((d) => {
    const lv = levelOfDrill(d);
    if (!lv || (!hasEdgesInto(`tech:${lv.id}`) && !stamping(learner))) return true;
    const x = drillSpecOf(d);
    if (!x) return true;
    const key = ((d.spec.key % 12) + 12) % 12;
    const k = `${x.level.id}|${x.k}|${key}`;
    let ok = memo.get(k);
    if (ok === undefined) memo.set(k, (ok = specVerdict(x.fam, x.level, x.k, learner, ctx, key).ok));
    return ok;
  });
}
