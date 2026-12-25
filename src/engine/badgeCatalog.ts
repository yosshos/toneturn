// SPEC-BADGES §1.3 / §12: the 78 definitions in 12 families (F 25, L 6, P 6, T 5, D 11, C 3, B 1, R 4, E 6, V 4, G 2, S 5),
// plus the 6 kept curated specials (K, 11 instances). Pure data + rules over `BadgeCtx` views only (B3: no storage
// module, no `Progress` / `Settings`). Every tier is dated by its crossing (§2.1): the date of the dated unit that
// makes the count reach the threshold, or the set-once date / `tier:` fact of an ordinal. No "now" fallback.

import type { BadgeCtx, ItemView } from './badgeCtx';
import { BADGE_COURSES } from './badgeCtx';
import type { BadgeDef, BadgeFamily, BadgeValue, Crossing, FactArgs, Remains, RemainsUnit, SourceLink } from './badgeTypes';
import type { CourseId } from './courses';
import { COURSE_DEFS, INSTRUMENT_DEFS } from './registry';
import type { ItemState } from './drills/types';
import { catalog, keyName } from './drills/generate';
import { guitarCatalog } from './drills/guitar';
import { familyById, levelDrills } from './drills/plan';
import { familyLevel } from './drills/ladder';
import { BASS_SUMMITS } from './drills/bassNiche';
import { SETLIST } from './drills/bassNiche2';
import { LICKS, lickItemId, type Lick, type LickInstrument } from './licks';
import { phraseRank } from './encore/phrase';
import { inMyLanguage } from './vocab';
import { REPERTOIRE, REP_LEARNED, REP_TOTAL, repLessonId, type RepCourse } from './repertoire';
import { challengeFor } from './ranks';
import { AREA_MAP, EAR_AXIS_SKILLS, rankAreaOf } from './areaMap';
import { VOICE_FAMILIES } from './voiceFamilies';
import { TX_LEVELS } from './transcribe';
import { COURSE_GAMES } from '../ui/courseRows';
import { GAME_STAGE_TIERS, gameTierKey } from './badgeFacts';
import { familyPrefixIs, idsIn } from './registry/owner';
import { localDayOf } from './localDay';
import { AXIS_INFO, EXPRESSION_AXES, isExprId, parseExpr, type ExprAxis } from './drills/expr';
import { comboCeil, masteredAtOf, MASTERED_SHARE } from './drills/load';

// ------------------------------------------------------------------ measures

/** A dated unit: an item, a row, a day, a month, a level-up, a fact. */
interface Dated {
  at: string;
  ev?: string;
  fact?: FactArgs;
}
/** What a def measures: count units (tier k crosses at the threshold-th unit by date), an ordinal (a value and the
 *  crossing of a threshold), or a single (one dated hit). */
type Measure = { t: 'units'; units: Dated[] } | { t: 'ord'; v: number; cross: (thr: number) => Dated | null } | { t: 'single'; hit: Dated | null; v?: number };

interface Spec extends Omit<BadgeDef<BadgeCtx, CatalogueView>, 'value'> {
  measure: (c: BadgeCtx, inst?: string) => Measure | null;
  unit?: RemainsUnit;
}

/** B11's catalogue view (the supplies are the spec's measured counts, §1.2 / §1.4). */
export interface CatalogueView {
  readonly items: Partial<Record<CourseId, number>>;
}
export const CATALOGUE_VIEW: CatalogueView = { items: { keys: 33915, guitar: 19042, bass: 11447, drums: 708 } };
/** The 5,000-row drill sync cap (drill_items_guard.sql). */
export const DRILL_ROW_CAP = 5000;

const byAt = (a: Dated, b: Dated) => (a.at < b.at ? -1 : a.at > b.at ? 1 : (a.ev ?? '') < (b.ev ?? '') ? -1 : 1);
const minDated = (xs: Iterable<Dated | null | undefined>): Dated | null => {
  let best: Dated | null = null;
  for (const x of xs) if (x && x.at && (!best || byAt(x, best) < 0)) best = x;
  return best;
};
const maxIso = (a: string, b: string): string => (a > b ? a : b);
const day = (iso: string): string => localDayOf(iso);

const tiersOf = (d: Pick<BadgeDef, 'tiers'>, inst?: string): number[] | null => {
  if (d.tiers === null) return null;
  if (Array.isArray(d.tiers)) return d.tiers;
  const c = (inst ?? '').split(':')[0] as CourseId;
  return d.tiers[c] ?? null;
};

/** §2.1: the measure → per-tier crossings. */
function toValue(s: Spec, m: Measure | null, inst?: string): BadgeValue | null {
  if (!m) return null;
  const tiers = tiersOf(s, inst);
  if (m.t === 'single') return m.hit ? { v: m.v ?? 1, cross: [m.hit], fact: m.hit.fact } : { v: m.v ?? 0, cross: [] };
  if (m.t === 'units') {
    const units = m.units.filter((u) => !!u.at).sort(byAt);
    const v = units.length;
    if (!tiers) return v ? { v, cross: [units[0]], fact: units[0].fact } : { v: 0, cross: [] };
    const cross: Crossing[] = [];
    for (const thr of tiers) {
      const u = units[thr - 1];
      if (!u) break;
      cross.push({ at: u.at, ev: u.ev, fact: { ...(u.fact ?? {}), n: thr, date: u.at } });
    }
    return { v, cross };
  }
  const cross: Crossing[] = [];
  for (const thr of tiers ?? [1]) {
    const u = m.cross(thr);
    if (!u) break;
    cross.push({ at: u.at, ev: u.ev, fact: { n: thr, ...(u.fact ?? {}), date: u.at } });
  }
  return { v: m.v, cross };
}

// ------------------------------------------------------------------ item helpers

const PIANO_FAMILIES = new Set(catalog().map((f) => f.id as string));
const INSTRUMENT_COURSES: CourseId[] = ['keys', 'guitar', 'bass', 'drums'];
const LICK_INST: Record<CourseId, LickInstrument | null> = { keys: 'piano', guitar: 'guitar', bass: 'bass', voice: 'voice', ear: null, drums: null };

const isClean = (st: ItemState): boolean => st.cleanBpm > 0;

/** One index per evaluation (the ctx is rebuilt per call): the item lists every def would otherwise re-filter, the id
 *  map, and each family's level and last first-clean date. Built lazily, once. */
interface ItemIndex {
  byCourse: Map<string, ItemView[]>;
  byFamily: Map<string, ItemView[]>;
  byId: Map<string, ItemState>;
  famDone: Map<string, { level: number; last: string | null }>;
}
const ITEM_INDEX = new WeakMap<BadgeCtx, ItemIndex>();
function indexOf(c: BadgeCtx): ItemIndex {
  let ix = ITEM_INDEX.get(c);
  if (ix) return ix;
  ix = { byCourse: new Map(), byFamily: new Map(), byId: new Map(), famDone: new Map() };
  for (const i of c.items) {
    if (i.course) (ix.byCourse.get(i.course) ?? ix.byCourse.set(i.course, []).get(i.course)!).push(i);
    (ix.byFamily.get(i.family) ?? ix.byFamily.set(i.family, []).get(i.family)!).push(i);
    ix.byId.set(i.id, i.st);
  }
  ITEM_INDEX.set(c, ix);
  return ix;
}
const NO_ITEMS: readonly ItemView[] = [];
const itemsOf = (c: BadgeCtx, course?: string): readonly ItemView[] => (course ? (indexOf(c).byCourse.get(course) ?? NO_ITEMS) : c.items);
/** The key as it is said ("B♭", "Cm"): the badge card showed its number, "Cadences · 0 · ♩60" (2026-12-25). None on the kit. */
const onKit = (c: string | null): boolean => {
  const inst = COURSE_DEFS[(c ?? '') as CourseId]?.modes[0].instrument;
  return !!inst && INSTRUMENT_DEFS[inst].kind === 'kit';
};
const keyFact = (i: ItemView): { key?: string } => (!onKit(i.course) && i.key >= 0 ? { key: keyName(i.key, /:m(:|$)/.test(i.id)) } : {});
const itemFact = (i: ItemView, bpm?: number): FactArgs => ({ item: i.family, ...keyFact(i), ...(bpm ? { bpm } : {}) });
// A dated unit is a pure function of its item, so the first-clean and closed units are built once and shared by every def.
const FIRST_CLEAN_UNIT = new WeakMap<ItemView, Dated | null>();
const firstCleanUnit = (i: ItemView): Dated | null => {
  let u = FIRST_CLEAN_UNIT.get(i);
  if (u === undefined) {
    u = i.st.firstClean ? { at: i.st.firstClean.at, ev: `item:${i.id}@${i.st.firstClean.at}`, fact: itemFact(i, i.st.firstClean.bpm) } : null;
    FIRST_CLEAN_UNIT.set(i, u);
  }
  return u;
};
const dateUnit = (i: ItemView, at: string | undefined | null, bpm?: number): Dated | null => (at ? { at, ev: `item:${i.id}@${at}`, fact: itemFact(i, bpm) } : null);
const CLOSED_UNIT = new WeakMap<ItemView, Dated | null>();
const closedUnit = (i: ItemView): Dated | null => {
  let u = CLOSED_UNIT.get(i);
  if (u === undefined) {
    u = dateUnit(i, i.st.closedAt);
    CLOSED_UNIT.set(i, u);
  }
  return u;
};

/** The earliest first clean take among items matching `f`. */
function firstCleanOf(c: BadgeCtx, f: (i: ItemView) => boolean): Dated | null {
  let best: Dated | null = null;
  for (const i of c.items) {
    if (!isClean(i.st) || !f(i)) continue;
    const u = firstCleanUnit(i);
    if (u && u.at && (!best || byAt(u, best) < 0)) best = u;
  }
  return best;
}

// Level item sets (D01 / D02 / F09), memoised per level.
const LEVEL_IDS = new Map<string, { ids: string[]; keys: number }>();
function levelItemIds(family: string, levelIndex: number): { ids: string[]; keys: number } | null {
  const k = `${family}#${levelIndex}`;
  const hit = LEVEL_IDS.get(k);
  if (hit) return hit;
  const fam = familyById(family as never);
  const lv = fam?.levels[levelIndex];
  if (!lv) return null;
  let out: { ids: string[]; keys: number };
  try {
    const ds = levelDrills(lv as never, 'fifths' as never);
    out = { ids: ds.map((d) => d.itemId), keys: new Set(ds.map((d) => d.spec.key ?? 0)).size };
  } catch {
    out = { ids: [], keys: 0 };
  }
  LEVEL_IDS.set(k, out);
  return out;
}

/** Levels (of the course's families) whose every item is done by `done`, dated by the latest item date. */
function doneLevels(c: BadgeCtx, course: CourseId, need12: boolean, done: (st: ItemState) => string | null | undefined): Dated[] {
  const byFam = new Map<string, Map<string, ItemState>>();
  for (const i of itemsOf(c, course)) {
    if (i.id.startsWith('lick:') || i.id.startsWith('tx:')) continue;
    if (!done(i.st)) continue;
    if (!byFam.has(i.family)) byFam.set(i.family, new Map());
    byFam.get(i.family)!.set(i.id, i.st);
  }
  const out: Dated[] = [];
  for (const [family, have] of byFam) {
    if (need12 && have.size < 12) continue;
    const fam = familyById(family as never);
    if (!fam) continue;
    fam.levels.forEach((lv, idx) => {
      const set = levelItemIds(family, idx);
      if (!set || !set.ids.length || (need12 && set.keys < 12)) return;
      let latest = '';
      for (const id of set.ids) {
        const st = have.get(id);
        const d = st ? done(st) : null;
        if (!d) return;
        if (d > latest) latest = d;
      }
      const name = (lv as { title?: { en: string } }).title?.en ?? `${family} ${lv.level}`;
      out.push({ at: latest, ev: `item:${set.ids[0]}@${latest}`, fact: { level: name } });
    });
  }
  return out;
}

/** Licks whose 12 key items all satisfy `done` (the "all 12 keys" mark), dated by the latest. */
function licksIn12(c: BadgeCtx, course: CourseId, done: (st: ItemState) => string | null | undefined): Dated[] {
  const inst = LICK_INST[course];
  if (!inst) return [];
  const map = new Map(itemsOf(c, course).map((i) => [i.id, i.st]));
  const out: Dated[] = [];
  for (const l of LICKS) {
    let latest = '';
    let ok = true;
    for (let k = 0; k < 12 && ok; k++) {
      const st = map.get(lickItemId(l, inst, k));
      const d = st ? done(st) : null;
      if (!d) ok = false;
      else if (d > latest) latest = d;
    }
    if (ok) out.push({ at: latest, fact: { lick: l.name.en, level: l.name.en } });
  }
  return out;
}
const closedOf = (st: ItemState) => st.closedAt;
const fingersOf = (st: ItemState) => (st.closedAt && st.channels?.unaided?.at ? maxIso(st.closedAt, st.channels.unaided.at) : null);

/** Learned repertoire items of a course with the date they were first learned (the earliest qualifying row). */
function learned(c: BadgeCtx, course: CourseId, pick: (it: (typeof REPERTOIRE)[RepCourse][number]) => boolean): Dated[] {
  const out: Dated[] = [];
  for (const it of REPERTOIRE[course] ?? []) {
    if (!pick(it)) continue;
    const lid = repLessonId(course, it.id);
    const l = c.lessons[lid];
    if (!l?.completions || l.best / REP_TOTAL < REP_LEARNED) continue;
    const row = c.rows.find((x) => x.r.lessonId === lid && x.r.total > 0 && x.r.firstTry / x.r.total >= REP_LEARNED);
    const at = row?.r.completedAt ?? l.lastAt;
    const name = (it as { title?: { en: string }; name?: { en: string } }).title?.en ?? (it as { name?: { en: string } }).name?.en ?? it.id;
    if (at) out.push({ at, ev: row ? `row:${row.r.sessionId}` : undefined, fact: { tune: name, piece: name } });
  }
  return out;
}

/** `vocal:<level>` facts. */
const vocalFacts = (c: BadgeCtx): Map<number, string> => {
  const m = new Map<number, string>();
  for (const [k, f] of Object.entries(c.facts)) if (k.startsWith('vocal:')) m.set(Number(k.slice(6)), f.at);
  return m;
};
const factDated = (c: BadgeCtx, key: string, fact?: FactArgs): Dated | null => (c.facts[key] ? { at: c.facts[key].at, ev: `fact:${key}@${c.facts[key].at}`, fact } : null);
const VOICE_REFS = (id: string): number[] => VOICE_FAMILIES.find((f) => f.id === id)?.refs ?? [];

/** An ordinal read from a single max / min fact: tier crossings from its `tier:` keys, else the fact's own date. */
function factOrdinal(c: BadgeCtx, key: string, def: string, tiers: number[], lowerBetter = false): Measure | null {
  const f = c.facts[key];
  if (!f) return null;
  return {
    t: 'ord',
    v: f.v,
    cross: (thr) => {
      if (lowerBetter ? f.v > thr : f.v < thr) return null;
      const k = tiers.indexOf(thr) + 1;
      const tk = c.facts[`tier:${def}#${k}`];
      return tk ? { at: tk.at, ev: `fact:tier:${def}#${k}@${tk.at}` } : { at: f.at, ev: `fact:${key}@${f.at}` };
    },
  };
}
function factSingle(c: BadgeCtx, key: string, def: string, thr: number): Measure {
  const f = c.facts[key];
  if (!f || f.v < thr) return { t: 'single', hit: null, v: f?.v ?? 0 };
  const tk = c.facts[`tier:${def}`];
  const at = tk?.at ?? f.at;
  return { t: 'single', hit: { at, ev: `fact:${key}@${f.at}`, fact: { n: f.v } }, v: f.v };
}

// ------------------------------------------------------------------ streak helpers

/** Runs of consecutive streak days. */
function consecutiveHit(days: readonly string[], len: number): Dated | null {
  let run = 0;
  let prev = '';
  for (const d of days) {
    run = prev && dayDiff(prev, d) === 1 ? run + 1 : 1;
    prev = d;
    if (run >= len) return { at: `${d}T12:00:00.000Z`, ev: `day:${d}` };
  }
  return null;
}
const dayDiff = (a: string, b: string): number => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86400000);
const dayIso = (d: string): string => `${d}T12:00:00.000Z`;

// ------------------------------------------------------------------ K helpers

const RHYTHM_KINDS = ['quarters', 'eighths', 'old-faithful', 'rock8', 'shuffle', 'boom-chick', 'reggae', 'ska', 'funk16', 'bossa', 'freddie', 'gallop'];
const BASS_KINDS = ['spider', 'major', 'r58', 'arp', 'octaves', 'walking'];
const optNum = (i: ItemView, pre: string): number | undefined => {
  const t = i.id.split(':').slice(4).find((r) => r.startsWith(pre) && /^-?[\d.]+$/.test(r.slice(pre.length)));
  return t === undefined ? undefined : Number(t.slice(pre.length));
};
const isMinor = (i: ItemView): boolean => i.id.split(':').slice(4).includes('m');
const cleanKinds = (c: BadgeCtx, family: string, kinds?: string[]): ItemView[] => (indexOf(c).byFamily.get(family) ?? []).filter((i) => isClean(i.st) && (!kinds || kinds.includes(i.kind)));
/** Per key, the date by which `need` distinct tags were clean (the need-th earliest first clean). */
function perKeyDates(items: ItemView[], tag: (i: ItemView) => string | number | undefined, need: number): Map<number, string> {
  const per = new Map<number, Map<string, string>>();
  for (const i of items) {
    const t = tag(i);
    const at = i.st.firstClean?.at;
    if (t === undefined || !at) continue;
    if (!per.has(i.key)) per.set(i.key, new Map());
    const m = per.get(i.key)!;
    const k = String(t);
    if (!m.has(k) || at < m.get(k)!) m.set(k, at);
  }
  const out = new Map<number, string>();
  for (const [key, m] of per) {
    const ds = [...m.values()].sort();
    if (ds.length >= need) out.set(key, ds[need - 1]);
  }
  return out;
}
const nth = (xs: string[], n: number): string | null => xs.slice().sort()[n - 1] ?? null;
const familyDone = (c: BadgeCtx, fam: string, level: number): string | null => {
  const ix = indexOf(c);
  let f = ix.famDone.get(fam);
  if (!f) {
    const items = ix.byFamily.get(fam) ?? [];
    let last = '';
    for (const i of items) {
      const at = i.st.firstClean?.at;
      if (at && at > last) last = at;
    }
    f = { level: familyLevel(items.map((i) => i.st), fam as never), last: last || null };
    ix.famDone.set(fam, f);
  }
  return f.level < level ? null : f.last;
};

// ------------------------------------------------------------------ v14: the combination records (§12.1)

/** The library's piece-style lookup (uploaded pieces have none): set by the app once a `pv:` record exists (F25). */
let pieceStyleOf: (pieceId: string) => string | undefined = () => undefined;
export const setPieceStyles = (f: (pieceId: string) => string | undefined): void => {
  pieceStyleOf = f;
};

/** Q-B14-1 (owner default 2026-12-14): Rule Plus III (rule + 3) stays off the shelf until a rule + 3 take exists. Its
 *  check is built; flipping this puts the tier on the shelf, in "Next up" and under B11. */
export const RULE_PLUS_III_OPEN = false;
const RULE_PLUS_TIERS = RULE_PLUS_III_OPEN ? [1, 2, 3] : [1, 2];

/** §12.1 `axesOf`: the expression axes an id carries (its `:x-` suffixes, `slow` included), sorted. Rule suffixes
 *  (`:con-`) are counted apart; notes, key, hands and base tempo are never axes. */
export const axesOf = (id: string): ExprAxis[] => [...new Set(parseExpr(id).map((v) => v.axis))].sort();
const conIdsOf = (id: string): string[] => (id.includes(':con-') ? [...id.matchAll(/:con-([a-z0-9-]+)/g)].map((m) => m[1]) : []);
const PV_PIECE = /^pv:([^#]+)#/;
const isPv = (id: string): boolean => id.startsWith('pv:');

/** A combination item, a piece variant record or an improvisation constraint item, as the v14 badges read it. */
interface ComboRec {
  i: ItemView;
  axes: ExprAxis[];
  cons: string[];
  /** The course it counts in (a piece variant is the piano's piece coach). */
  course: CourseId | null;
  /** The plain item it varies (its tempo ceiling, VL §5.3). */
  base?: ItemState;
}
const COMBO_MEMO = new WeakMap<BadgeCtx, ComboRec[]>();
function comboRecs(c: BadgeCtx): ComboRec[] {
  const hit = COMBO_MEMO.get(c);
  if (hit) return hit;
  const byId = indexOf(c).byId;
  const out: ComboRec[] = [];
  for (const i of c.items) {
    const cons = conIdsOf(i.id);
    if (!isExprId(i.id) && !cons.length) continue;
    const plain = i.id.split(/:x-|:con-/)[0];
    out.push({ i, axes: axesOf(i.id), cons, course: isPv(i.id) ? 'keys' : i.course, base: byId.get(plain) });
  }
  COMBO_MEMO.set(c, out);
  return out;
}
const comboItemFact = (r: ComboRec): FactArgs => (isPv(r.i.id) ? { pieceId: PV_PIECE.exec(r.i.id)?.[1] ?? '' } : { item: r.i.family });
/** A record's dated unit: its first clean take (set once, fully measured, A-VAR-B-2) or a later date of it. */
const comboUnit = (r: ComboRec, fact: FactArgs, at: string | undefined = r.i.st.firstClean?.at): Dated | null => (at ? { at, ev: `item:${r.i.id}@${at}`, fact: { ...comboItemFact(r), ...fact } } : null);
/** D09 IV's unit: the record's mastered date (never its first clean take: an unmastered record has none). */
const masteredUnit = (r: ComboRec): Dated | null => {
  const at = masteredAtOf(r.i.st, r.base);
  return at ? comboUnit(r, { n: r.axes.length, bpm: r.i.st.cleanBpm }, at) : null;
};
/** Rule Plus n: what a constraint take adds beyond its main rule (a second rule counts, and every axis, VL §4.1). */
const rulePlus = (r: ComboRec): number => r.cons.length - 1 + r.axes.length;
const bestOf = (xs: number[]): number => xs.reduce((a, b) => Math.max(a, b), 0);

/** D09: tier k ∈ 1..3 needs a clean take with k + 1 axes; IV a mastered ≥ 3-axis combination with III held. */
function comboTierDates(c: BadgeCtx, course: CourseId): (Dated | null)[] {
  const recs = comboRecs(c).filter((r) => !r.cons.length && r.course === course && r.axes.length >= 2);
  const clean = (n: number) => minDated(recs.filter((r) => r.axes.length >= n).map((r) => comboUnit(r, { n: r.axes.length, bpm: r.i.st.firstClean?.bpm ?? 0 })));
  const d1 = clean(2);
  const d2 = d1 && clean(3);
  const d3 = d2 && clean(4);
  const m = d3 && minDated(recs.filter((r) => r.axes.length >= 3).map((r) => masteredUnit(r)));
  const d4 = m && d3 ? { ...m, at: maxIso(m.at, d3.at) } : null;
  return [d1, d2, d3, d4];
}
/** D10: tier k needs a clean constraint take with the rule + k. */
function rulePlusDates(c: BadgeCtx, course: CourseId): (Dated | null)[] {
  const recs = comboRecs(c).filter((r) => r.cons.length && r.course === course);
  const out: (Dated | null)[] = [];
  for (let k = 1; k <= 3; k++) {
    const d = minDated(recs.filter((r) => rulePlus(r) >= k).map((r) => comboUnit(r, { rule: r.cons[0], n: rulePlus(r) })));
    out.push(k > 1 && !out[k - 2] ? null : d);
  }
  return out;
}
/** D11 / F22: each counted axis's first pass — the earliest first clean take of any record holding it. */
function axisFirsts(c: BadgeCtx): Map<ExprAxis, Dated> {
  const out = new Map<ExprAxis, Dated>();
  for (const r of comboRecs(c)) {
    if (!r.i.st.firstClean) continue;
    for (const a of r.axes) {
      if (!EXPRESSION_AXES.includes(a)) continue;
      const u = comboUnit(r, { axis: a });
      if (u && (!out.has(a) || byAt(u, out.get(a)!) < 0)) out.set(a, u);
    }
  }
  return out;
}
/** §12.7 strict reachability per input: MIDI reaches all 10 axes; the microphone the 4 it measures (VAR §11). A learner
 *  counts as MIDI once any record holds a measured mark on an axis the microphone cannot measure. */
const MIC_AXES = EXPRESSION_AXES.filter((a) => AXIS_INFO[a].mic);
function exprSupply(c: BadgeCtx): number {
  for (const r of comboRecs(c))
    for (const [mark, w] of Object.entries(r.i.st.ax ?? {})) {
      if (!(w?.[1] > 0)) continue;
      const v = parseExpr(`:x-${mark.slice(2)}`)[0];
      if (v && EXPRESSION_AXES.includes(v.axis) && !AXIS_INFO[v.axis].mic) return EXPRESSION_AXES.length;
    }
  return MIC_AXES.length;
}
const D09_TIERS: Partial<Record<CourseId, number[]>> = { keys: [1, 2, 3, 4], drums: [1, 2, 3, 4], guitar: [1, 2], bass: [1, 2] };
const SWING_FEEL = new Set(['light', 'triplet', 'heavy']);

// ------------------------------------------------------------------ the catalogue

const ALL = 'all' as const;
const S = (s: Spec): Spec => s;
const units = (u: (Dated | null)[]): Measure => ({ t: 'units', units: u.filter((x): x is Dated => !!x) });
const single = (hit: Dated | null): Measure => ({ t: 'single', hit });
/** SPEC-MULTI-TRACK §3.7: a level-up's track as the last instance segment (none: an S area or a course without tracks). */
const trackSeg = (u: { track?: string }): string => (u.track ? `:${u.track}` : '');
const sameTrack = (u: { track?: string }, track: string | undefined): boolean => (u.track ?? '') === (track ?? '');

/** An instance per course for the given courses. */
const perCourse = (courses: CourseId[]) => () => courses;

const F_EN_FACT_ITEM = { en: '{item} · {date}', he: '{item} · {date}' };
const F_ITEM_BPM = { en: '{item} · ♩{bpm} · {date}', he: '{item} · ♩{bpm} · {date}' };

const SPECS: Spec[] = [
  // ---------------------------------------------------------------- F · Firsts (21; hidden; single)
  S({ id: 'F01', slug: 'first-session', family: 'F', courses: ALL, hidden: true, tiers: null, feed: 'never', source: 'time', name: { en: 'First Session', he: 'אימון ראשון' }, fact: { en: '{course} · {date}', he: '{course} · {date}' },
    instances: () => BADGE_COURSES,
    measure: (c, inst) => {
      const course = inst as CourseId;
      const row = c.firstRow[course];
      const taste = c.firstWins.has(course) ? c.tasteDoneAt[course] : undefined;
      if (row && (!taste || row.at <= taste)) return single({ at: row.at, ev: `row:${row.id}`, fact: { course } });
      return single(taste ? { at: taste, fact: { course } } : null);
    } }),
  S({ id: 'F02', slug: 'clean-take', family: 'F', courses: INSTRUMENT_COURSES, hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'Clean Take', he: 'ביצוע נקי' }, fact: { en: '{item} · ♩{bpm} · {date}', he: '{item} · ♩{bpm} · {date}' },
    measure: (c) => single(firstCleanOf(c, (i) => !!i.course && INSTRUMENT_COURSES.includes(i.course) && !i.id.startsWith('lick:'))) }),
  S({ id: 'F03', slug: 'first-closed', family: 'F', courses: ALL, hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'First Closed', he: 'נסגר ראשון' }, fact: F_EN_FACT_ITEM,
    instances: () => BADGE_COURSES,
    measure: (c, inst) => {
      if (inst === 'voice') return single(minDated([...vocalFacts(c).entries()].map(([lv, at]) => ({ at, fact: { item: String(lv) } }))));
      if (inst === 'ear') return single(minDated(securedTopics(c, 'ear')));
      return single(minDated(itemsOf(c, inst).map(closedUnit)));
    } }),
  S({ id: 'F04', slug: 'hands-together', family: 'F', courses: ['keys'], hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'Hands Together', he: 'ידיים יחד' }, fact: { en: '{item} · {key} · ♩{bpm} · {date}', he: '{item} · {key} · ♩{bpm} · {date}' },
    measure: (c) => single(firstCleanOf(c, (i) => PIANO_FAMILIES.has(i.family) && i.hands === 'RL')) }),
  S({ id: 'F05', slug: 'contrary-motion', family: 'F', courses: ['keys'], hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'Contrary Motion', he: 'תנועה נגדית' }, fact: { en: '{item} · {key} · ♩{bpm} · {date}', he: '{item} · {key} · ♩{bpm} · {date}' },
    measure: (c) => single(firstCleanOf(c, (i) => PIANO_FAMILIES.has(i.family) && i.hands === 'RL' && i.id.split(':').includes('contrary'))) }),
  ...(
    [
      ['F06', 'first-sight', 'page-sight', 'First Sight', 'מבט ראשון'],
      ['F07', 'first-by-ear', 'ear-fresh', 'First by Ear', 'לראשונה בשמיעה'],
      ['F08', 'from-memory', 'unaided', 'From Memory', 'מהזיכרון'],
    ] as const
  ).map(([id, slug, ch, en, he]) =>
    S({ id, slug, family: 'F', courses: INSTRUMENT_COURSES, hidden: true, tiers: null, feed: 'never', source: 'item', name: { en, he }, fact: F_EN_FACT_ITEM,
      measure: (c) => single(minDated(c.items.filter((i) => i.course && INSTRUMENT_COURSES.includes(i.course)).map((i) => dateUnit(i, i.st.channels?.[ch]?.at)))) }),
  ),
  S({ id: 'F09', slug: 'all-twelve-keys', family: 'F', courses: ['keys', 'guitar', 'bass'], hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'All Twelve Keys', he: 'בכל 12 הסולמות' }, fact: { en: '{level} · {date}', he: '{level} · {date}' },
    measure: (c) => single(minDated((['keys', 'guitar', 'bass'] as CourseId[]).flatMap((co) => [...doneLevels(c, co, true, closedOf), ...licksIn12(c, co, closedOf)]))) }),
  S({ id: 'F10', slug: 'first-chorus', family: 'F', courses: ['keys', 'guitar', 'bass', 'voice'], hidden: true, tiers: null, feed: 'never', source: 'area', name: { en: 'First Chorus', he: 'כורוס ראשון' }, fact: { en: '{level} · {date}', he: '{level} · {date}' },
    measure: (c) => {
      const chorus = Object.entries(c.facts).filter(([k]) => k.startsWith('chorus:')).map(([k, f]) => ({ at: f.at, ev: `fact:${k}@${f.at}`, fact: { level: k.slice(7) } }));
      const scat = new Set(VOICE_REFS('v-scat'));
      const sung = [...vocalFacts(c).entries()].filter(([lv]) => scat.has(lv)).map(([lv, at]) => ({ at, ev: `fact:vocal:${lv}@${at}`, fact: { level: String(lv) } }));
      return single(minDated([...chorus, ...sung]));
    } }),
  S({ id: 'F11', slug: 'first-transcription', family: 'F', courses: ['keys', 'guitar', 'bass', 'ear'], global: true, hidden: true, tiers: null, feed: 'never', source: 'transcribe', name: { en: 'First Transcription', he: 'תמלול ראשון' }, fact: { en: '{level} · {date}', he: '{level} · {date}' },
    measure: (c) => single(firstCleanOf(c, (i) => /^tx:L\d+/.test(i.id))) }),
  S({ id: 'F12', slug: 'first-lick', family: 'F', courses: ['keys', 'guitar', 'bass', 'voice'], hidden: true, tiers: null, feed: 'never', source: 'licks', name: { en: 'First Lick', he: 'ליק ראשון' }, fact: { en: '{lick} · {key} · {date}', he: '{lick} · {key} · {date}' },
    measure: (c) => {
      const ids = new Map<string, Lick>();
      for (const l of LICKS) for (const inst of idsIn('inLickInstrument')) for (let k = 0; k < 12; k++) ids.set(lickItemId(l, inst, k), l);
      return single(minDated(c.items.filter((i) => ids.has(i.id) && isClean(i.st)).map((i) => {
        const u = firstCleanUnit(i);
        return u ? { ...u, fact: { lick: ids.get(i.id)!.name.en, ...keyFact(i) } } : null;
      })));
    } }),
  S({ id: 'F13', slug: 'first-standard', family: 'F', courses: ALL, hidden: true, tiers: null, feed: 'never', source: 'repertoire', name: { en: 'First Standard', he: 'סטנדרט ראשון' }, fact: { en: '{tune} · {date}', he: '{tune} · {date}' },
    instances: () => BADGE_COURSES,
    measure: (c, inst) => single(minDated(learned(c, inst as CourseId, (it) => !!it.standard))) }),
  S({ id: 'F14', slug: 'first-barre', family: 'F', courses: ['guitar'], hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'First Barre', he: 'ברה ראשון' }, fact: F_EN_FACT_ITEM,
    measure: (c) => single(firstCleanOf(c, (i) => i.family === 'g-chords' && i.kind === 'barre-check')) }),
  S({ id: 'F15', slug: 'bend-in-tune', family: 'F', courses: ['guitar'], hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'Bend in Tune', he: 'בנד מדויק' }, fact: F_EN_FACT_ITEM,
    measure: (c) => single(firstCleanOf(c, (i) => i.family === 'g-lead' && (i.kind === 'bend' || i.kind === 'prebend'))) }),
  S({ id: 'F16', slug: 'walking-line', family: 'F', courses: ['bass', 'guitar'], hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'Walking Line', he: 'קו מהלך' }, fact: F_ITEM_BPM,
    measure: (c) => single(firstCleanOf(c, (i) => ((i.family === 'b-walk' || i.family === 'b-up-walk') && i.kind !== 'two-feel') || (i.family === 'g-bass' && i.kind === 'walking'))) }),
  S({ id: 'F17', slug: 'first-groove', family: 'F', courses: ['drums'], hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'First Groove', he: 'גרוב ראשון' }, fact: F_ITEM_BPM,
    measure: (c) => single(firstCleanOf(c, (i) => ['d-rock', 'd-funk', 'd-shuffle', 'd-jazz', 'd-latin', 'd-mideast', 'd-prog'].includes(i.family) || (i.family === 'd-first' && i.kind === '5:rock'))) }),
  S({ id: 'F18', slug: 'phrase-in-tune', family: 'F', courses: ['voice'], hidden: true, tiers: null, feed: 'never', source: 'vocal', name: { en: 'Phrase in Tune', he: 'משפט מדויק' }, fact: { en: '{level} · {date}', he: '{level} · {date}' },
    measure: (c) => {
      const refs = new Set([...VOICE_REFS('v-pitch'), ...VOICE_REFS('v-songs')]);
      return single(minDated([...vocalFacts(c).entries()].filter(([lv]) => refs.has(lv)).map(([lv, at]) => ({ at, ev: `fact:vocal:${lv}@${at}`, fact: { level: String(lv) } }))));
    } }),
  S({ id: 'F19', slug: 'first-dictation', family: 'F', courses: ['ear', 'voice'], hidden: true, tiers: null, feed: 'never', source: 'ear', name: { en: 'First Dictation', he: 'הכתבה ראשונה' }, fact: { en: '{n} right · {date}', he: '{n} נכונות · {date}' },
    measure: (c) => {
      const by = new Map<string, { n: number; ok: number; at: string }>();
      for (const e of c.events) {
        if (e.skill !== 'dictation') continue;
        const s = e.id.split(':')[0];
        const g = by.get(s) ?? { n: 0, ok: 0, at: '' };
        g.n++;
        if (e.correct) g.ok++;
        if (e.at > g.at) g.at = e.at;
        by.set(s, g);
      }
      return single(minDated([...by.values()].filter((g) => g.n >= 4 && g.ok / g.n >= 0.8).map((g) => ({ at: g.at, fact: { n: g.ok } }))));
    } }),
  S({ id: 'F20', slug: 'three-days-running', family: 'F', courses: ALL, hidden: true, tiers: null, feed: 'never', source: 'time', name: { en: 'Three Days Running', he: 'שלושה ימים ברצף' }, fact: { en: '{date}', he: '{date}' },
    measure: (c) => single(consecutiveHit(c.streakDays, 3)) }),
  S({ id: 'F21', slug: 'back-at-it', family: 'F', courses: ALL, hidden: true, tiers: null, feed: 'never', source: 'time', name: { en: 'Back at It', he: 'חוזרים לשגרה' }, fact: { en: 'After {n} days away · {date}', he: 'אחרי {n} ימים בחוץ · {date}' },
    measure: (c) => {
      const d = c.streakDays;
      for (let i = 1; i < d.length; i++) {
        const gap = dayDiff(d[i - 1], d[i]);
        if (gap < 8) continue;
        const next = d[i + 1];
        if (next && dayDiff(d[i], next) <= 6) return single({ at: dayIso(next), ev: `day:${next}`, fact: { n: gap } });
      }
      return single(null);
    } }),

  // v14 (owner 2026-12-14, §12.3): firsts read from the combination records; one evidence id = one moment (D22)
  S({ id: 'F22', slug: 'new-expression', family: 'F', courses: INSTRUMENT_COURSES, global: true, hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'New Expression', he: 'הבעה חדשה' }, fact: { en: '{axis} · {item} · {piece} · {date}', he: '{axis} · {item} · {piece} · {date}' },
    instances: () => [...EXPRESSION_AXES],
    measure: (c, inst) => single(axisFirsts(c).get(inst as ExprAxis) ?? null) }),
  S({ id: 'F23', slug: 'slow-and-steady', family: 'F', courses: INSTRUMENT_COURSES, hidden: true, tiers: null, feed: 'never', source: 'item', name: { en: 'Slow and Steady', he: 'לאט ויציב' }, fact: { en: '♩{bpm} · {item} · {date}', he: '♩{bpm} · {item} · {date}' },
    measure: (c) =>
      single(minDated(comboRecs(c).map((r) => {
        const slow = Number(parseExpr(r.i.id).find((v) => v.axis === 'slow')?.value);
        return slow > 0 && slow <= 40 ? comboUnit(r, { bpm: slow }) : null;
      }))) }),
  S({ id: 'F24', slug: 'first-variant', family: 'F', courses: ['keys'], hidden: true, tiers: null, feed: 'never', source: 'repertoire', name: { en: 'First Variant', he: 'גרסה ראשונה' }, fact: { en: '{piece} · {variant} · {date}', he: '{piece} · {variant} · {date}' },
    measure: (c) => single(minDated(comboRecs(c).filter((r) => isPv(r.i.id)).map((r) => comboUnit(r, { variant: r.axes.join(',') })))) }),
  S({ id: 'F25', slug: 'swing-feel-study', family: 'F', courses: ['keys'], hidden: true, tiers: null, feed: 'never', source: 'repertoire', name: { en: 'Swing Feel Study', he: 'תרגיל בתחושת סווינג' }, fact: { en: '{piece} · swing feel exercise · {date}', he: '{piece} · תרגיל בתחושת סווינג · {date}' },
    measure: (c) =>
      single(minDated(comboRecs(c)
        .filter((r) => isPv(r.i.id) && parseExpr(r.i.id).some((v) => v.axis === 'swing' && SWING_FEEL.has(v.value)) && pieceStyleOf(PV_PIECE.exec(r.i.id)?.[1] ?? '') === 'classical')
        .map((r) => comboUnit(r, {})))) }),

  // ---------------------------------------------------------------- L · Levels (6)
  // SPEC-MULTI-TRACK §3.7 (owner Q7): a level-up of a track (LevelUp.track) is its own badge instance, the track last in
  // the instance (`keys:5:jazz`); an S area or a course without tracks has none, so a one-track learner sees no change
  S({ id: 'L01', slug: 'first-steps', family: 'L', courses: ALL, hidden: true, tiers: null, feed: 'never', source: 'area', name: 'composed', fact: { en: '{date}', he: '{date}' },
    instances: (c) => [...new Set(c.levelUps.filter((u) => u.area !== '*' && u.to >= 0 && u.from < 0).map((u) => `${u.course}:${u.area}${trackSeg(u)}`))],
    measure: (c, inst) => {
      const [course, area, track] = (inst ?? '').split(':');
      return single(minDated(c.levelUps.filter((u) => u.course === course && u.area === area && sameTrack(u, track) && u.to >= 0 && u.from < 0).map((u) => ({ at: u.at }))));
    } }),
  S({ id: 'L02', slug: 'area-level', family: 'L', courses: ALL, hidden: false, tiers: null, feed: 'never', source: 'area', name: 'composed', fact: { en: '{date}', he: '{date}' },
    instances: (c) => {
      const out = new Set<string>();
      for (const u of c.levelUps) if (u.area !== '*') for (let n = Math.max(1, u.from + 1); n <= u.to; n++) out.add(`${u.course}:${u.area}:${n}${trackSeg(u)}`);
      return [...out];
    },
    measure: (c, inst) => {
      const [course, area, n, track] = (inst ?? '').split(':');
      const lv = Number(n);
      return single(minDated(c.levelUps.filter((u) => u.course === course && u.area === area && sameTrack(u, track) && u.to >= lv && u.from < lv).map((u) => ({ at: u.at }))));
    } }),
  S({ id: 'L03', slug: 'course-level', family: 'L', courses: ALL, hidden: false, tiers: null, feed: 'never', source: 'area', name: 'composed', fact: { en: '{date}', he: '{date}' },
    instances: (c) => {
      const out = new Set<string>();
      for (const u of c.levelUps) if (u.area === '*') for (let n = Math.max(1, u.from + 1); n <= u.to; n++) out.add(`${u.course}:${n}${trackSeg(u)}`);
      return [...out];
    },
    measure: (c, inst) => {
      const [course, n, track] = (inst ?? '').split(':');
      const lv = Number(n);
      return single(minDated(c.levelUps.filter((u) => u.course === course && u.area === '*' && sameTrack(u, track) && u.to >= lv && u.from < lv).map((u) => ({ at: u.at }))));
    } }),
  S({ id: 'L04', slug: 'every-area-1', family: 'L', courses: ALL, hidden: false, tiers: null, feed: 'never', source: 'area', name: 'composed', fact: { en: '{course} · {date}', he: '{course} · {date}' },
    instances: () => BADGE_COURSES,
    measure: (c, inst) => {
      const course = inst as CourseId;
      const areas = (AREA_MAP[course] ?? []).filter((a) => !a.repertoire).map((a) => a.id);
      if (!areas.length) return single(null);
      const dates: string[] = [];
      for (const a of areas) {
        const d = minDated(c.levelUps.filter((u) => u.course === course && u.area === a && u.to >= 1).map((u) => ({ at: u.at })));
        if (!d) return single(null);
        dates.push(d.at);
      }
      return single({ at: dates.sort().pop()!, fact: { course } });
    } }),
  S({ id: 'L05', slug: 'area-peak', family: 'L', courses: ALL, hidden: false, tiers: null, feed: 'never', source: 'area', name: { en: 'Area Peak', he: 'פסגת תחום' }, fact: { en: '{area} · {date}', he: '{area} · {date}' },
    instances: (c) => [...new Set(c.levelUps.filter((u) => u.area !== '*' && u.to >= (u.course === 'voice' ? 7 : 8)).map((u) => `${u.course}:${u.area}${trackSeg(u)}`))],
    measure: (c, inst) => {
      const [course, area, track] = (inst ?? '').split(':');
      const top = course === 'voice' ? 7 : 8;
      return single(minDated(c.levelUps.filter((u) => u.course === course && u.area === area && sameTrack(u, track) && u.to >= top).map((u) => ({ at: u.at, fact: { area } }))));
    } }),
  S({ id: 'L06', slug: 'two-courses', family: 'L', courses: ALL, hidden: false, tiers: [2, 3], type: 'count', feed: 'never', source: 'area', unit: 'courses', name: { en: 'Two Courses', he: 'שני קורסים' }, fact: { en: '{n} courses · {date}', he: '{n} קורסים · {date}' },
    supply: () => 6,
    measure: (c) => units(BADGE_COURSES.map((co) => minDated(c.levelUps.filter((u) => u.course === co && u.area === '*' && u.to >= 1).map((u) => ({ at: u.at, fact: { course: co } }))))) }),

  // ---------------------------------------------------------------- P · Persistence (6; effort)
  S({ id: 'P01', slug: 'streak', family: 'P', courses: ALL, hidden: false, tiers: [7, 30, 100, 365], type: 'count', effort: true, feed: 'tiers3+', source: 'time', unit: 'days', name: { en: 'Streak', he: 'רצף' }, fact: { en: '{n} days · {date}', he: '{n} ימים · {date}' },
    supply: () => 'unbounded',
    measure: (c) => ({
      t: 'ord',
      v: Math.max(c.streak.best, c.streak.count),
      cross: (thr) => {
        if (c.streak.best < thr) return null;
        const m = c.streak.milestones.filter((x) => x.days === thr).map((x) => x.day).sort()[0];
        const d = m ?? (consecutiveHit(c.streakDays, thr)?.at ?? '').slice(0, 10);
        return d ? { at: dayIso(d), ev: `day:${d}` } : null;
      },
    }) }),
  S({ id: 'P02', slug: 'steady-weeks', family: 'P', courses: ALL, hidden: false, tiers: [3, 12, 26, 52], type: 'count', effort: true, feed: 'tiers3+', source: 'time', unit: 'weeks', name: { en: 'Steady Weeks', he: 'שבועות יציבים' }, fact: { en: '{n} weeks · {date}', he: '{n} שבועות · {date}' },
    supply: () => 'unbounded',
    measure: (c) => {
      const weeks = new Map<string, string[]>();
      for (const d of c.streakDays) {
        const w = c.weekOf(d).start;
        weeks.set(w, [...(weeks.get(w) ?? []), d]);
      }
      return units([...weeks.values()].filter((ds) => ds.length >= 3).map((ds) => ({ at: dayIso(ds.sort()[2]), ev: `day:${ds[2]}` })));
    } }),
  S({ id: 'P03', slug: 'hours-played', family: 'P', courses: ALL, hidden: false, tiers: [5, 25, 100, 500], type: 'count', effort: true, feed: 'tiers3+', source: 'time', unit: 'hours', name: { en: 'Hours Played', he: 'שעות נגינה' }, fact: { en: '{n} hours · {date}', he: '{n} שעות · {date}' },
    supply: () => 'unbounded',
    measure: (c) => {
      const ds = Object.keys(c.resultDays).sort();
      let sum = 0;
      const marks: { h: number; d: string }[] = [];
      for (const d of ds) {
        sum += c.resultDays[d].ms;
        marks.push({ h: sum / 3.6e6, d });
      }
      return {
        t: 'ord',
        v: Math.floor(sum / 3.6e6),
        cross: (thr) => {
          const m = marks.find((x) => x.h >= thr);
          return m ? { at: dayIso(m.d), ev: `row:${c.resultDays[m.d].id}` } : null;
        },
      };
    } }),
  S({ id: 'P04', slug: 'full-sessions', family: 'P', courses: ALL, hidden: false, tiers: [30, 90, 200, 365], type: 'count', effort: true, feed: 'tiers3+', source: 'time', unit: 'fullDays', name: { en: 'Full Sessions', he: 'אימונים מלאים' }, fact: { en: '{n} full days · {date}', he: '{n} ימים מלאים · {date}' },
    supply: () => 'unbounded',
    measure: (c) => {
      const streak = new Set(c.streakDays);
      return units(Object.entries(c.resultDays).filter(([d, r]) => streak.has(d) && Object.entries(r.c ?? {}).some(([co, ms]) => (ms ?? 0) >= 0.8 * c.minutesOn(co as CourseId, d) * 60000)).map(([d, r]) => ({ at: dayIso(d), ev: `row:${r.id}` })));
    } }),
  S({ id: 'P05', slug: 'monthly-challenges', family: 'P', courses: ALL, hidden: false, tiers: [1, 4, 8, 12], type: 'count', effort: true, feed: 'tiers3+', source: 'challenges', unit: 'months', name: { en: 'Monthly Challenges', he: 'אתגרי החודש' }, fact: { en: '{n} months · {month}', he: '{n} חודשים · {month}' },
    supply: () => 'unbounded',
    measure: (c) => units(challengeMonths(c).filter((m) => m.tier >= 1).map((m) => ({ at: maxIso(`${m.month}-01T00:00:00.000Z`, c.cutoff), ev: `month:${m.month}`, fact: { month: m.month } }))) }),
  // SPEC-SESSION-SUMMARY §9.3 (owner 2026-12-05): the longest run of days on one piece (5 active minutes or a clean take
  // a local day). The coach writes `piecerun:<piece>` (rule max) when a run beats the piece's record; a run of v days
  // ending at `at` reached a tier of t days exactly v − t days earlier. Never posted (the feed takes P01–P05 only).
  S({ id: 'P06', slug: 'steady-piece', family: 'P', courses: ['keys', 'guitar'], hidden: false, tiers: [3, 7, 14], type: 'ordinal', effort: true, feed: 'never', source: 'repertoire', unit: 'days', name: { en: 'Steady Piece', he: 'יצירה יציבה' }, fact: { en: '{piece} · {n} days · {date}', he: '{piece} · {n} ימים · {date}' },
    supply: () => 'unbounded',
    measure: (c) => {
      const runs = Object.entries(c.facts).filter(([k, f]) => k.startsWith('piecerun:') && f.v > 0).map(([k, f]) => ({ k, piece: k.slice(9), v: f.v, at: f.at }));
      if (!runs.length) return null;
      return {
        t: 'ord',
        v: Math.max(...runs.map((r) => r.v)),
        cross: (thr) => minDated(runs.filter((r) => r.v >= thr).map((r) => ({ at: new Date(Date.parse(r.at) - (r.v - thr) * 86400000).toISOString(), ev: `fact:${r.k}@${r.at}`, fact: { pieceId: r.piece } }))),
      };
    } }),

  // ---------------------------------------------------------------- T · Tempo (5)
  S({ id: 'T01', slug: 'at-target-tempo', family: 'T', courses: INSTRUMENT_COURSES, hidden: false, tiers: { keys: [25, 100, 250, 500], guitar: [25, 100, 250, 500], bass: [25, 100, 250, 500], drums: [25, 100, 250] }, type: 'count', feed: 'never', source: 'item', unit: 'exercises', name: { en: 'At Target Tempo', he: 'בטמפו היעד' }, fact: { en: '{n} exercises · {date}', he: '{n} תרגילים · {date}' },
    instances: perCourse(INSTRUMENT_COURSES),
    supply: (cat, co) => Math.min(cat.items[co] ?? 0, DRILL_ROW_CAP),
    measure: (c, inst) => units(itemsOf(c, inst).map(closedUnit)) }),
  S({ id: 'T02', slug: 'tempo-climb', family: 'T', courses: INSTRUMENT_COURSES, hidden: false, tiers: [1.4, 1.8], type: 'ordinal', feed: 'never', source: 'item', name: { en: 'Tempo Climb', he: 'טיפוס בטמפו' }, fact: { en: '{item} · ♩{from} → ♩{bpm} · {date}', he: '{item} · ♩{from} → ♩{bpm} · {date}' },
    instances: perCourse(INSTRUMENT_COURSES),
    supply: () => 2.0,
    measure: (c, inst) => {
      const its = itemsOf(c, inst).filter((i) => i.st.firstClean && i.st.firstClean.bpm > 0);
      const v = Math.max(0, ...its.filter((i) => i.st.climbAt?.some(Boolean)).map((i) => Math.round((i.st.cleanBpm / i.st.firstClean!.bpm) * 100) / 100));
      return {
        t: 'ord',
        v,
        cross: (thr) => {
          const k = thr >= 1.8 ? 1 : 0;
          return minDated(its.map((i) => (i.st.climbAt?.[k] ? { at: i.st.climbAt[k]!, ev: `item:${i.id}@${i.st.climbAt[k]}`, fact: { item: i.family, from: i.st.firstClean!.bpm, bpm: i.st.cleanBpm } } : null)));
        },
      };
    } }),
  S({ id: 'T03', slug: 'beyond-the-target', family: 'T', courses: ['keys', 'guitar', 'bass'], hidden: false, tiers: [1, 10, 50, 150], type: 'count', feed: 'never', source: 'item', unit: 'exercises', name: { en: 'Beyond the Target', he: 'מעבר ליעד' }, fact: { en: '{item} · ♩{bpm} · {date}', he: '{item} · ♩{bpm} · {date}' },
    instances: perCourse(['keys', 'guitar', 'bass']),
    supply: (cat, co) => Math.min(cat.items[co] ?? 0, DRILL_ROW_CAP),
    measure: (c, inst) => units(itemsOf(c, inst).map((i) => dateUnit(i, i.st.overAt, i.st.cleanBpm))) }),
  S({ id: 'T04', slug: 'chord-changes', family: 'T', courses: ['guitar'], hidden: false, tiers: [30, 45, 60], type: 'ordinal', feed: 'never', source: 'item', unit: 'bpm', name: { en: 'Chord Changes', he: 'החלפות אקורדים' }, fact: { en: '{n} a minute · {date}', he: '{n} בדקה · {date}' },
    supply: () => 96,
    measure: (c) => {
      const its = cleanKinds(c, 'g-chords', ['one-minute']);
      const per = (i: ItemView) => optNum(i, 'pb') ?? 0.25;
      const v = Math.floor(Math.max(0, ...its.map((i) => i.st.cleanBpm * per(i))));
      return { t: 'ord', v, cross: (thr) => minDated(its.flatMap((i) => (i.st.history ?? []).filter((h) => h.bpm * per(i) >= thr).map((h) => ({ at: h.at, ev: `item:${i.id}@${h.at}` })))) ?? (v >= thr ? minDated(its.map(firstCleanUnit)) : null) };
    } }),
  S({ id: 'T05', slug: 'rudiment-speed', family: 'T', courses: ['drums'], hidden: false, tiers: [100, 120, 140], type: 'ordinal', feed: 'never', source: 'games', unit: 'bpm', name: { en: 'Rudiment Speed', he: 'מהירות רודימנטים' }, fact: { en: '♩{n} · {date}', he: '♩{n} · {date}' },
    supply: () => 240,
    measure: (c) => factOrdinal(c, 'rushBpm', 'T05', [100, 120, 140]) }),

  // ---------------------------------------------------------------- D · Depth (8)
  S({ id: 'D01', slug: 'around-the-keys', family: 'D', courses: ['keys', 'guitar', 'bass'], hidden: false, tiers: [3, 10, 30, 60], type: 'count', feed: 'never', source: 'item', unit: 'exercises', name: { en: 'Around the Keys', he: 'סביב הסולמות' }, fact: { en: '{n} exercises in 12 keys · {date}', he: '{n} תרגילים ב־12 סולמות · {date}' },
    instances: perCourse(['keys', 'guitar', 'bass']),
    supply: (_c, co) => (({ ear: null, voice: null, keys: 733, guitar: 367, bass: 414, drums: null } satisfies Record<CourseId, number | null>)[co] ?? NaN) + LICKS.length,
    measure: (c, inst) => units([...doneLevels(c, inst as CourseId, true, closedOf), ...licksIn12(c, inst as CourseId, closedOf)]) }),
  S({ id: 'D02', slug: 'in-the-fingers', family: 'D', courses: INSTRUMENT_COURSES, hidden: false, tiers: [1, 5, 20, 50], type: 'count', feed: 'never', source: 'item', unit: 'levels', name: { en: 'In the Fingers', he: 'באצבעות' }, fact: { en: '{level} · from memory · {date}', he: '{level} · מהזיכרון · {date}' },
    instances: perCourse(INSTRUMENT_COURSES),
    supply: (_c, co) => (({ ear: null, voice: null, keys: 787, guitar: 436, bass: 483, drums: 226 } satisfies Record<CourseId, number | null>)[co] ?? NaN),
    measure: (c, inst) => units([...doneLevels(c, inst as CourseId, false, fingersOf), ...licksIn12(c, inst as CourseId, fingersOf)]) }),
  S({ id: 'D03', slug: 'in-my-language', family: 'D', courses: ['keys', 'guitar', 'bass'], global: true, hidden: false, tiers: [1, 5, 12, 20], type: 'count', feed: 'never', source: 'licks', unit: 'licks', name: { en: 'In My Language', he: 'בשפה שלי' }, fact: { en: '{lick} · {date}', he: '{lick} · {date}' },
    supply: () => LICKS.length,
    measure: (c) => {
      const uses = (c.lickBook.uses ?? []).slice().sort((a, b) => (a.at < b.at ? -1 : 1));
      const out: Dated[] = [];
      for (const l of LICKS) {
        const mine = uses.filter((u) => u.id === l.id);
        if (!inMyLanguage(mine, l.id)) continue;
        let at = mine[mine.length - 1]?.at;
        for (let k = 1; k <= mine.length; k++) if (inMyLanguage(mine.slice(0, k), l.id)) {
          at = mine[k - 1].at;
          break;
        }
        if (at) out.push({ at, ev: `set:lickBook.uses@${at}`, fact: { lick: l.name.en } });
      }
      return units(out);
    } }),
  S({ id: 'D04', slug: 'your-phrase', family: 'D', courses: ['keys', 'guitar', 'bass'], global: true, hidden: false, tiers: [1, 3, 10, 25], type: 'count', feed: 'never', source: 'licks', unit: 'phrases', name: { en: 'Your Phrase', he: 'המשפט שלכם' }, fact: { en: '{phrase} · all keys · {date}', he: '{phrase} · כל הסולמות · {date}' },
    supply: () => 'unbounded',
    measure: (c) => {
      const own = (c.lickBook.own ?? []).filter((l) => l.id.startsWith('enc-'));
      if (!own.length) return units([]);
      const items: Record<string, ItemState> = Object.fromEntries(c.items.map((i) => [i.id, i.st]));
      const out: Dated[] = [];
      for (const l of own) {
        const best = (['piano', 'guitar', 'bass'] as LickInstrument[]).find((inst) => phraseRank(l, items, c.lickBook as never, inst) >= 5);
        if (!best) continue;
        const at = c.items.filter((i) => i.id.startsWith(`lick:${l.id}:`)).map((i) => i.st.closedAt ?? '').filter(Boolean).sort().pop();
        if (at) out.push({ at, fact: { phrase: l.name.en } });
      }
      return units(out);
    } }),
  S({ id: 'D05', slug: 'even-hands', family: 'D', courses: ['keys'], hidden: false, tiers: [4, 3, 2], lowerBetter: true, type: 'ordinal', feed: 'never', source: 'item', name: { en: 'Even Hands', he: 'ידיים אחידות' }, fact: { en: '{n} % apart · {date}', he: '‏{n}% הפרש · {date}' },
    supply: () => 0,
    measure: (c) => factOrdinal(c, 'evenCvTarget', 'D05', [4, 3, 2], true) }),
  S({ id: 'D06', slug: 'neck-positions', family: 'D', courses: ['guitar'], hidden: false, tiers: [1, 2, 3, 4], type: 'ordinal', feed: 'never', source: 'item', name: { en: 'Neck Positions', he: 'מצבים על הצוואר' }, fact: { en: '{date}', he: '{date}' },
    supply: () => 4,
    measure: (c) => {
      const penta = perKeyDates(cleanKinds(c, 'g-scales', ['penta']).filter(isMinor), (i) => optNum(i, 'ps'), 5);
      const caged = perKeyDates(cleanKinds(c, 'g-scales', ['caged']), (i) => optNum(i, 'ps'), 5);
      const both = [...penta.keys()].filter((k) => caged.has(k)).map((k) => maxIso(penta.get(k)!, caged.get(k)!));
      const d1 = nth([...penta.values()], 1);
      const d2 = d1 && caged.size ? maxIso(d1, nth([...caged.values()], 1)!) : null;
      const d3 = d2 && both.length >= 3 ? maxIso(d2, nth(both, 3)!) : null;
      const d4 = d3 && both.length >= 6 ? maxIso(d3, nth(both, 6)!) : null;
      const ds = [d1, d2, d3, d4];
      const v = ds.filter(Boolean).length;
      return { t: 'ord', v, cross: (thr) => (ds[thr - 1] ? { at: ds[thr - 1]! } : null) };
    } }),
  S({ id: 'D07', slug: 'barre-six-keys', family: 'D', courses: ['guitar'], hidden: false, tiers: null, feed: 'never', source: 'item', name: { en: 'Barre, Six Keys', he: 'ברה בשישה סולמות' }, fact: { en: '{n} keys · {date}', he: '{n} סולמות · {date}' },
    measure: (c) => {
      const keys = perKeyDates(cleanKinds(c, 'g-chords', ['barre-check']), (i) => `${optNum(i, 'ps')}${isMinor(i) ? 'm' : ''}`, 4);
      const d = nth([...keys.values()], 6);
      return single(d ? { at: d, fact: { n: 6 } } : null);
    } }),
  S({ id: 'D08', slug: 'lick-vocabulary', family: 'D', courses: ['keys', 'guitar', 'bass', 'voice'], hidden: false, tiers: [5, 12, 20], type: 'count', feed: 'never', source: 'licks', unit: 'licks', name: { en: 'Lick Vocabulary', he: 'אוצר ליקים' }, fact: { en: '{n} licks · {date}', he: '{n} ליקים · {date}' },
    instances: perCourse(['keys', 'guitar', 'bass', 'voice']),
    supply: () => LICKS.length,
    measure: (c, inst) => {
      const li = LICK_INST[inst as CourseId];
      if (!li) return null;
      const map = indexOf(c).byId;
      return units(LICKS.map((l) => {
        let at = '';
        for (let k = 0; k < 12; k++) {
          const d = map.get(lickItemId(l, li, k))?.lickClosedAt;
          if (d && (!at || d < at)) at = d;
        }
        return at ? { at, fact: { lick: l.name.en } } : null;
      }));
    } }),

  // v14 (owner 2026-12-14, §12.3): the combination badges, one record engine (VAR / VL / LBC item records)
  S({ id: 'D09', slug: 'combinations', family: 'D', courses: INSTRUMENT_COURSES, hidden: false, tiers: D09_TIERS, type: 'ordinal', feed: 'never', source: 'item', name: { en: 'Combinations', he: 'שילובים' }, fact: { en: '{n} together · {item} · {piece} · ♩{bpm} · {date}', he: '‏{n} יחד · {item} · {piece} · ♩{bpm} · {date}' },
    supply: (_c, co) => D09_TIERS[co]?.length ?? 0,
    measure: (c, inst) => {
      const ds = comboTierDates(c, inst as CourseId);
      const v = ds.findIndex((d) => !d);
      return { t: 'ord', v: v < 0 ? ds.length : v, cross: (k) => ds[k - 1] ?? null };
    },
    nextUp: (c, inst, met) => {
      const recs = comboRecs(c).filter((r) => !r.cons.length && r.course === inst);
      if (met < 3) {
        const n = met + 2;
        if (!recs.some((r) => r.axes.length >= n && r.i.st.takes > 0)) return null;
        return { into: bestOf(recs.filter((r) => r.i.st.firstClean).map((r) => r.axes.length)) / n, remains: { n, unit: 'together' } };
      }
      const big = recs.filter((r) => r.axes.length >= 3 && r.i.st.firstClean);
      if (!big.length) return null;
      const now = c.now.getTime();
      return { into: bestOf(big.map((r) => r.i.st.cleanBpm / (comboCeil(r.base, now) || Infinity))) / MASTERED_SHARE, remains: { n: 3, unit: 'fullTempo' } };
    } }),
  S({ id: 'D10', slug: 'rule-plus', family: 'D', courses: ['keys', 'guitar', 'bass'], hidden: false, tiers: RULE_PLUS_TIERS, type: 'ordinal', feed: 'never', source: 'item', name: { en: 'Rule Plus', he: 'כלל ועוד' }, fact: { en: '{rule} + {n} · {item} · {date}', he: '{rule} + {n} · {item} · {date}' },
    instances: perCourse(['keys', 'guitar', 'bass']),
    supply: () => RULE_PLUS_TIERS.length,
    measure: (c, inst) => {
      const ds = rulePlusDates(c, inst as CourseId);
      const v = ds.findIndex((d) => !d);
      return { t: 'ord', v: v < 0 ? ds.length : v, cross: (k) => ds[k - 1] ?? null };
    },
    nextUp: (c, inst, met) => {
      const n = met + 1;
      const recs = comboRecs(c).filter((r) => r.cons.length && r.course === inst);
      if (!recs.some((r) => rulePlus(r) >= n && r.i.st.takes > 0)) return null;
      return { into: bestOf(recs.filter((r) => r.i.st.firstClean).map(rulePlus)) / n, remains: { n, unit: 'rulePlus' } };
    } }),
  S({ id: 'D11', slug: 'expression-range', family: 'D', courses: INSTRUMENT_COURSES, global: true, hidden: false, tiers: [3, 5, 8, 10], type: 'count', feed: 'never', source: 'item', unit: 'kinds', name: { en: 'Expression Range', he: 'מנעד הבעה' }, fact: { en: '{n} kinds of expression · {date}', he: '‏{n} סוגי הבעה · {date}' },
    supply: () => EXPRESSION_AXES.length,
    measure: (c) => units([...axisFirsts(c).values()]),
    nextUp: (c, _inst, met) => {
      const v = axisFirsts(c).size;
      const next = [3, 5, 8, 10][met];
      if (v < 1 || next === undefined || next > exprSupply(c)) return null;
      return { into: v / next, remains: { n: next - v, unit: 'kinds' } };
    } }),

  // ---------------------------------------------------------------- C · Path (3)
  S({ id: 'C01', slug: 'concepts-learned', family: 'C', courses: ALL, hidden: false, tiers: { ear: [20, 60, 120, 250], keys: [10, 20, 30], guitar: [8, 15, 22], bass: [8, 12, 19], voice: [5, 10, 18], drums: [3, 7] }, type: 'count', feed: 'never', source: 'path', unit: 'concepts', name: { en: 'Concepts Learned', he: 'מושגים במסלול' }, fact: { en: '{n} concepts · {date}', he: '{n} מושגים · {date}' },
    instances: () => BADGE_COURSES,
    supply: (_c, co) => ({ ear: 466, keys: 51, guitar: 37, bass: 33, voice: 30, drums: 12 } satisfies Record<CourseId, number>)[co],
    measure: (c, inst) => {
      const f = c.pathFacts[inst as CourseId];
      const tests = new Set(Object.keys(f?.tests ?? {}));
      return units(Object.entries(f?.steps ?? {}).filter(([id, s]) => (id.startsWith('topic:') || id.startsWith('lesson:')) && !tests.has(id) && s.stars >= 3).map(([id, s]) => ({ at: s.at, fact: { topic: id } })));
    } }),
  S({ id: 'C02', slug: 'units-sealed', family: 'C', courses: ALL, hidden: false, tiers: { ear: [3, 10, 25], keys: [3, 10, 25], guitar: [3, 8, 15], bass: [3, 8, 15], voice: [3, 6, 10], drums: [3, 8, 12] }, type: 'count', feed: 'never', source: 'path', unit: 'units', name: { en: 'Units Sealed', he: 'יחידות חתומות' }, fact: { en: '{unit} · {date}', he: '{unit} · {date}' },
    instances: () => BADGE_COURSES,
    supply: (_c, co) => ({ ear: 47, keys: 45, guitar: 26, bass: 30, voice: 19, drums: 22 } satisfies Record<CourseId, number>)[co],
    measure: (c, inst) => units(Object.entries(c.pathFacts[inst as CourseId]?.sealed ?? {}).map(([u, at]) => ({ at, ev: `set:pathFacts.sealed@${at}`, fact: { unit: u } }))) }),
  S({ id: 'C03', slug: 'topics-secured', family: 'C', courses: ['ear', 'voice'], hidden: false, tiers: { ear: [5, 20, 60, 150], voice: [3, 6, 12] }, type: 'count', feed: 'never', source: 'path', unit: 'topics', name: { en: 'Topics Secured', he: 'נושאים מבוססים' }, fact: { en: '{topic} · {date}', he: '{topic} · {date}' },
    instances: perCourse(['ear', 'voice']),
    supply: (_c, co) => (co === 'ear' ? 437 : 20),
    measure: (c, inst) => units(securedTopics(c, inst as CourseId)) }),

  // ---------------------------------------------------------------- B · Breadth (1)
  S({ id: 'B01', slug: 'full-week', family: 'B', courses: ['keys', 'guitar', 'bass', 'drums', 'ear'], hidden: false, tiers: { keys: [1, 8, 26], guitar: [1, 4, 8], bass: [1, 8, 20], drums: [1, 8, 15], ear: [1, 8, 26, 52] }, type: 'count', feed: 'never', source: 'time', unit: 'weeks', name: { en: 'Full Week', he: 'שבוע מלא' }, fact: { en: 'Week of {date}', he: 'שבוע {date}' },
    instances: perCourse(['keys', 'guitar', 'bass', 'drums', 'ear']),
    supply: (_c, co) => (co === 'ear' ? 'unbounded' : (({ ear: null, voice: null, keys: 51, guitar: 17, bass: 42, drums: 29 } satisfies Record<CourseId, number | null>)[co] ?? NaN)),
    measure: (c, inst) => units(fullWeeks(c, inst as CourseId)) }),

  // ---------------------------------------------------------------- R · Pieces & songs (4)
  S({ id: 'R01', slug: 'standards', family: 'R', courses: ALL, hidden: false, tiers: { keys: [3, 6, 12], guitar: [3, 5, 8], bass: [3, 6, 9], drums: [2, 4], voice: [2, 4], ear: [2, 4] }, type: 'count', feed: 'never', source: 'repertoire', unit: 'standards', name: { en: 'Standards', he: 'סטנדרטים' }, fact: { en: '{tune} · {date}', he: '{tune} · {date}' },
    instances: () => BADGE_COURSES,
    supply: (_c, co) => ({ keys: 22, guitar: 14, bass: 16, drums: 8, voice: 7, ear: 7 } satisfies Record<CourseId, number>)[co],
    measure: (c, inst) => units(learned(c, inst as CourseId, (it) => !!it.standard)) }),
  S({ id: 'R02', slug: 'advanced-piece', family: 'R', courses: ALL, hidden: false, tiers: null, feed: 'never', source: 'repertoire', name: { en: 'Advanced Piece', he: 'יצירה מתקדמת' }, fact: { en: '{piece} · {date}', he: '{piece} · {date}' },
    instances: () => BADGE_COURSES,
    measure: (c, inst) => single(minDated(learned(c, inst as CourseId, (it) => it.tier === 4))) }),
  S({ id: 'R03', slug: 'by-heart', family: 'R', courses: ['keys'], hidden: false, tiers: [1, 3, 10], type: 'count', feed: 'never', source: 'repertoire', unit: 'pieces', name: { en: 'By Heart', he: 'בעל פה' }, fact: { en: '{piece} · {n} bars · {date}', he: '{piece} · {n} תיבות · {date}' },
    supply: () => 'unbounded',
    measure: (c) => units(Object.entries(c.facts).filter(([k]) => k.startsWith('piece:')).map(([k, f]) => ({ at: f.at, ev: `fact:${k}@${f.at}`, fact: { piece: k.slice(6) } }))) }),
  S({ id: 'R04', slug: 'my-song', family: 'R', courses: ALL, hidden: false, tiers: null, feed: 'never', source: 'mysong', name: { en: 'My Song', he: 'השיר שלי' }, fact: { en: '{date}', he: '{date}' },
    instances: () => BADGE_COURSES,
    measure: (c, inst) => {
      if (inst === 'voice' && c.facts['vocal:1308']) return single(factDated(c, 'vocal:1308'));
      const lid = `my-song-${inst}`;
      if ((c.lessons[lid]?.share ?? 0) < 0.85) return single(null);
      const row = c.rows.find((x) => x.r.lessonId === lid && x.r.total > 0 && x.r.firstTry / x.r.total >= 0.85);
      return single(row ? { at: row.r.completedAt, ev: `row:${row.r.sessionId}` } : c.lessons[lid]?.lastAt ? { at: c.lessons[lid].lastAt } : null);
    } }),

  // ---------------------------------------------------------------- E · Hearing & reading (6)
  S({ id: 'E01', slug: 'fresh-ears', family: 'E', courses: ['keys', 'guitar', 'bass', 'drums', 'ear'], hidden: false, tiers: { keys: [5, 15, 30], guitar: [5, 15, 30], bass: [5, 15, 35], drums: [5, 10, 17], ear: [100, 500, 1500, 4000] }, type: 'count', feed: 'never', source: 'channels', unit: 'fresh', name: { en: 'Fresh Ears', he: 'אוזן רעננה' }, fact: { en: '{n} fresh · {date}', he: '{n} חדשים · {date}' },
    instances: perCourse(['keys', 'guitar', 'bass', 'drums', 'ear']),
    supply: (_c, co) => (co === 'ear' ? 'unbounded' : (({ ear: null, voice: null, keys: 51, guitar: 54, bass: 59, drums: 29 } satisfies Record<CourseId, number | null>)[co] ?? NaN)),
    measure: (c, inst) => {
      if (inst === 'ear') return units(c.earTrials.filter((t) => t.cold && !t.aided && !t.roundAnswer && t.s >= 1).map((t) => ({ at: new Date(t.ts).toISOString() })));
      return units(itemsOf(c, inst).filter((i) => (i.st.channels?.['ear-fresh']?.clean ?? 0) >= 1).map((i) => dateUnit(i, i.st.channels?.['ear-fresh']?.at)));
    } }),
  S({ id: 'E02', slug: 'read-at-sight', family: 'E', courses: INSTRUMENT_COURSES, hidden: false, tiers: { keys: [25, 100, 250], guitar: [3, 6, 10], bass: [5, 12, 25], drums: [5, 12, 25] }, type: 'count', feed: 'never', source: 'channels', unit: 'sight', name: { en: 'Read at Sight', he: 'קוראים ממבט ראשון' }, fact: { en: '{n} at sight · {date}', he: '{n} ממבט ראשון · {date}' },
    instances: perCourse(INSTRUMENT_COURSES),
    supply: (_c, co) => (co === 'keys' ? 'unbounded' : (({ ear: null, voice: null, keys: null, guitar: 17, bass: 42, drums: 42 } satisfies Record<CourseId, number | null>)[co] ?? NaN)),
    measure: (c, inst) => units(itemsOf(c, inst).filter((i) => (i.st.channels?.['page-sight']?.clean ?? 0) >= 1).map((i) => dateUnit(i, i.st.channels?.['page-sight']?.at))) }),
  S({ id: 'E03', slug: 'transcription', family: 'E', courses: ['keys', 'guitar', 'bass', 'ear'], global: true, hidden: false, tiers: [2, 4, 6, 8], type: 'ordinal', feed: 'never', source: 'transcribe', name: { en: 'Transcription', he: 'תמלול' }, fact: { en: 'L{n} · {date}', he: 'L{n} · {date}' },
    supply: () => TX_LEVELS.length,
    measure: (c) => {
      const tx = c.items.filter((i) => /^tx:L\d+/.test(i.id) && isClean(i.st)).map((i) => ({ n: Number(/^tx:L(\d+)/.exec(i.id)![1]), i }));
      const v = Math.max(0, ...tx.map((x) => x.n));
      return { t: 'ord', v, cross: (thr) => minDated(tx.filter((x) => x.n >= thr).map((x) => firstCleanUnit(x.i))) };
    } }),
  S({ id: 'E04', slug: 'pitch-memory', family: 'E', courses: ['ear', 'voice'], hidden: false, tiers: [30, 20, 10], lowerBetter: true, type: 'ordinal', feed: 'never', source: 'ear', name: { en: 'Pitch Memory', he: 'זיכרון גובה' }, fact: { en: '{n}¢ over 7 days · {date}', he: '{n}¢ במשך 7 ימים · {date}' },
    supply: () => 0,
    measure: (c) => factOrdinal(c, 'pitchMemoryBest', 'E04', [30, 20, 10], true) }),
  S({ id: 'E05', slug: 'fine-pitch', family: 'E', courses: ['ear', 'voice'], hidden: false, tiers: [50, 25, 10], lowerBetter: true, type: 'ordinal', feed: 'never', source: 'ear', name: { en: 'Fine Pitch', he: 'גובה עדין' }, fact: { en: '{n}¢ · {date}', he: '{n}¢ · {date}' },
    supply: () => 10,
    measure: (c) => {
      const cents = [50, 25, 10];
      const held = Object.entries(c.finePitch).filter(([, f]) => !!f.at).map(([L, f]) => ({ L: Number(L), at: f.at! }));
      if (!held.length) return null;
      const top = Math.max(...held.map((h) => h.L));
      return { t: 'ord', v: cents[Math.min(3, top) - 1] ?? 50, cross: (thr) => minDated(held.filter((h) => cents[h.L - 1] !== undefined && cents[h.L - 1] <= thr).map((h) => ({ at: h.at }))) };
    } }),
  S({ id: 'E06', slug: 'weekly-puzzle', family: 'E', courses: ALL, global: true, hidden: false, tiers: [4, 12, 26, 52], type: 'count', feed: 'never', source: 'ear', unit: 'puzzles', name: { en: 'Weekly Puzzle', he: 'החידה השבועית' }, fact: { en: '{n} puzzles · {date}', he: '{n} חידות · {date}' },
    supply: () => 'unbounded',
    measure: (c) => units(Object.values(c.puzzles).filter((p) => !!p.medal).map((p) => ({ at: p.completedAt }))) }),

  // ---------------------------------------------------------------- V · Voice (4)
  S({ id: 'V01', slug: 'singers-path', family: 'V', courses: ['voice'], hidden: false, tiers: [1, 2, 3, 4], type: 'ordinal', feed: 'never', source: 'vocal', name: { en: "Singer's Path", he: 'דרך הזמר' }, fact: { en: '{level} · {date}', he: '{level} · {date}' },
    supply: () => 4,
    measure: (c) => {
      const vf = vocalFacts(c);
      const dates: string[] = [];
      let acc = '';
      for (const refs of V01_REFS) {
        const ds = refs.map((r) => vf.get(r));
        if (ds.some((d) => !d)) break;
        acc = [acc, ...(ds as string[])].sort().pop()!;
        dates.push(acc);
      }
      return { t: 'ord', v: dates.length, cross: (thr) => (dates[thr - 1] ? { at: dates[thr - 1], fact: { level: V01_NAMES[thr - 1].en } } : null) };
    } }),
  S({ id: 'V02', slug: 'steady-note', family: 'V', courses: ['voice'], hidden: false, tiers: null, feed: 'never', source: 'vocal', name: { en: 'Steady Note', he: 'צליל יציב' }, fact: { en: '{n} s · {date}', he: '{n} שנ׳ · {date}' },
    measure: (c) => factSingle(c, 'steadySec', 'V02', 8) }),
  S({ id: 'V03', slug: 'octave-in-tune', family: 'V', courses: ['voice'], hidden: false, tiers: null, feed: 'never', source: 'vocal', name: { en: 'Octave in Tune', he: 'אוקטבה מדויקת' }, fact: { en: '{date}', he: '{date}' },
    measure: (c) => factSingle(c, 'vocalOctave', 'V03', 0.8) }),
  S({ id: 'V04', slug: 'range-mapped', family: 'V', courses: ['voice'], hidden: false, tiers: null, feed: 'never', source: 'vocal', name: { en: 'Range Mapped', he: 'מנעד ממופה' }, fact: { en: '{date}', he: '{date}' },
    measure: (c) => factSingle(c, 'rangeNotes', 'V04', 5) }),

  // ---------------------------------------------------------------- G · Games (2)
  S({ id: 'G01', slug: 'course-games', family: 'G', courses: ALL, hidden: false, tiers: [1, 2, 3], type: 'ordinal', feed: 'never', source: 'games', unit: 'games', name: { en: 'Course Games', he: 'משחקי הקורס' }, fact: { en: '{n} games · {date}', he: '{n} משחקים · {date}' },
    instances: () => BADGE_COURSES.filter((co) => (COURSE_GAMES[co] ?? []).length >= 3),
    supply: () => 3,
    measure: (c, inst) => {
      const games = COURSE_GAMES[inst as CourseId] ?? [];
      const at = (k: number): string | null => {
        const ds = games
          .map((g) => {
            const f = c.facts[`game:${g}`];
            if (!f || f.v < GAME_STAGE_TIERS[k - 1]) return null;
            return c.facts[gameTierKey(g, k)]?.at ?? f.at;
          })
          .filter((x): x is string => !!x)
          .sort();
        return ds[2] ?? null;
      };
      const ds = [at(1), at(2), at(3)];
      const v = ds.filter(Boolean).length;
      return { t: 'ord', v, cross: (thr) => (ds[thr - 1] ? { at: ds[thr - 1]!, fact: { n: 3 } } : null) };
    } }),
  // G02 (per-game stages) lives on game pages only (D7): not in the catalogue the shelf reads.

  // ---------------------------------------------------------------- S · Together (5)
  S({ id: 'S01', slug: 'friends', family: 'S', courses: ALL, global: true, hidden: false, tiers: [1, 5, 10, 25], type: 'count', feed: 'never', source: 'friends', unit: 'friends', name: { en: 'Friends', he: 'חברים' }, fact: { en: '{n} friends · {date}', he: '{n} חברים · {date}' },
    supply: () => 'unbounded',
    measure: (c) => units(c.social.friendsSince.filter(Boolean).map((at) => ({ at }))) }),
  S({ id: 'S02', slug: 'league', family: 'S', courses: ALL, global: true, hidden: false, tiers: [1, 2, 3, 4], type: 'ordinal', effort: true, feed: 'never', source: 'friends', name: { en: 'League', he: 'ליגה' }, fact: { en: 'Week of {date}', he: 'שבוע {date}' },
    supply: () => 4,
    measure: (c) => {
      const ds = [1, 2, 3, 4].map((k) => c.facts[`tier:S02#${k}`]?.at ?? null);
      const v = ds.filter(Boolean).length;
      return v ? { t: 'ord', v, cross: (thr) => (ds[thr - 1] ? { at: ds[thr - 1]! } : null) } : null;
    } }),
  S({ id: 'S03', slug: 'assignments-done', family: 'S', courses: ALL, global: true, hidden: false, tiers: [1, 10, 30, 100], type: 'count', feed: 'never', source: 'classes', unit: 'assignments', off: true, name: { en: 'Assignments Done', he: 'משימות שהושלמו' }, fact: { en: '{n} · {date}', he: '{n} · {date}' },
    supply: () => 'unbounded',
    measure: () => null }),
  S({ id: 'S04', slug: 'between-lessons', family: 'S', courses: ALL, global: true, hidden: false, tiers: [1, 5, 15, 40], type: 'count', feed: 'never', source: 'classes', unit: 'steps', off: true, name: { en: 'Between Lessons', he: 'בין השיעורים' }, fact: { en: '{n} closed before {date}', he: '{n} נסגרו לפני {date}' },
    supply: () => 'unbounded',
    measure: () => null }),
  S({ id: 'S05', slug: 'shared-and-learned', family: 'S', courses: ALL, global: true, hidden: false, tiers: [1, 5, 15], type: 'count', feed: 'never', source: 'friends', unit: 'phrases', name: { en: 'Shared and Learned', he: 'שיתוף שנלמד' }, fact: { en: '{date}', he: '{date}' },
    supply: () => 'unbounded',
    measure: (c) => units(Object.entries(c.facts).filter(([k]) => k.startsWith('ded:')).map(([, f]) => ({ at: f.at }))) }),
];

// ------------------------------------------------------------------ K · kept curated specials (11 instances)

const BOARD: Record<string, { en: string; he: string }> = { rsl: { en: 'RSL', he: 'RSL' }, trinity: { en: 'Trinity', he: 'טריניטי' }, abrsm: { en: 'ABRSM', he: 'ABRSM' }, bagrut: { en: 'Bagrut', he: 'בגרות' }, berklee: { en: 'Berklee', he: 'ברקלי' } };
const examLevels = (): Map<string, { fam: string; level: number }[]> => {
  const tagged = new Map<string, { fam: string; level: number }[]>();
  for (const f of guitarCatalog().filter((x) => familyPrefixIs(x.id, 'bass')))
    for (const l of f.levels as { level: number; exam?: { board: string }[] }[]) for (const e of l.exam ?? []) tagged.set(e.board.toLowerCase(), [...(tagged.get(e.board.toLowerCase()) ?? []), { fam: f.id, level: l.level }]);
  return tagged;
};
const EXAMS = examLevels();
const capsDone = (c: BadgeCtx, caps: { fam: string; level: number }[]): Dated | null => {
  const ds = caps.map((t) => familyDone(c, t.fam, t.level));
  return ds.every(Boolean) && ds.length ? { at: (ds as string[]).sort().pop()! } : null;
};
const K = (id: string, slug: string, name: { en: string; he: string }, courses: CourseId[], measure: Spec['measure'], fact = { en: '{date}', he: '{date}' }): Spec =>
  ({ id, slug, family: 'K', courses, hidden: false, tiers: null, feed: id.includes('summit') ? 'tiers3+' : 'never', source: 'hub', name, fact, measure });
const KSPECS: Spec[] = [
  K('tech:g-vibrato', 'vibrato-range', { en: 'Vibrato Range', he: 'טווח ויברטו' }, ['guitar'], (c) => {
    const d = perKeyDates(cleanKinds(c, 'g-lead', ['vibrato']).map((i) => ({ ...i, key: 0 })), (i) => optNum(i, 'op') ?? 0, 2).get(0);
    return single(d ? { at: d } : null);
  }),
  K('tech:g-jukebox', 'every-strum-pattern', { en: 'Every Strum Pattern', he: 'כל תבניות הפריטה' }, ['guitar'], (c) => {
    const d = perKeyDates(cleanKinds(c, 'g-rhythm', RHYTHM_KINDS).map((i) => ({ ...i, key: 0 })), (i) => i.kind, RHYTHM_KINDS.length).get(0);
    return single(d ? { at: d } : null);
  }),
  K('tech:g-bassist', 'every-bass-shape', { en: 'Every Bass Shape', he: 'כל צורות הבס' }, ['guitar'], (c) => {
    const d = nth([...perKeyDates(cleanKinds(c, 'g-bass', BASS_KINDS), (i) => i.kind, BASS_KINDS.length).values()], 1);
    return single(d ? { at: d } : null);
  }),
  ...['rsl', 'trinity', 'abrsm', 'bagrut', 'berklee'].map((b) =>
    K(`tech:g-bass:exam-${b}`, `${b}-covered`, { en: `${BOARD[b].en} Covered`, he: `${BOARD[b].he} מכוסה` }, ['bass'], (c) => single(capsDone(c, EXAMS.get(b) ?? [])), { en: 'Every bass stage for {course} closed — not an exam result', he: 'כל שלבי הבס ל־{course} נסגרו — לא תוצאת מבחן' }),
  ),
  ...(['jazz', 'prog'] as const).map((t) =>
    K(`tech:g-bass:summit-${t}`, `${t}-summit`, t === 'jazz' ? { en: 'Jazz Summit', he: 'פסגת הג׳אז' } : { en: 'Prog Summit', he: 'פסגת הפרוג' }, ['bass'], (c) =>
      single(capsDone(c, BASS_SUMMITS[t].levels.map((id) => ({ fam: id.replace(/-\d+$/, ''), level: Number(/-(\d+)$/.exec(id)![1]) })))),
    ),
  ),
  K('tech:g-bass:setlist', 'set-list', { en: 'Set List', he: 'רשימת שירים' }, ['bass'], (c) => {
    const d = familyDone(c, 'b-std', SETLIST.levels.length);
    return single(d ? { at: d } : null);
  }),
];

// ------------------------------------------------------------------ shared measures

/** C03 / F03-Ear: topic steps at 3★ that held across ≥ 2 sessions ≥ 3 days apart (the secured rule's spacing). */
function securedTopics(c: BadgeCtx, course: CourseId): Dated[] {
  const f = c.pathFacts[course];
  const tests = new Set(Object.keys(f?.tests ?? {}));
  return Object.entries(f?.steps ?? {})
    .filter(([id, s]) => id.startsWith('topic:') && !tests.has(id) && s.stars >= 3 && !!s.firstAt && dayDiff(day(s.firstAt), day(s.at)) >= 3)
    .map(([id, s]) => ({ at: s.at, fact: { topic: id, item: id } }));
}

/** P05 / the challenge card: `challengeMonth(p, month)` = row answers + every device's `chal:` count, or `chalwon:`. */
export function challengeMonthOf(c: Pick<BadgeCtx, 'resultAreas' | 'facts'>, month: string): { value: number; tier: number } {
  const ch = challengeFor(month);
  let value = c.resultAreas[month]?.[ch.area] ?? 0;
  for (const [k, f] of Object.entries(c.facts)) if (k.startsWith(`chal:${month}:`)) value += f.v;
  const tier = Math.max(ch.tiers.filter((t) => value >= t).length, c.facts[`chalwon:${month}`]?.v ?? 0);
  return { value, tier };
}
function challengeMonths(c: BadgeCtx): { month: string; tier: number }[] {
  const months = new Set<string>(Object.keys(c.resultAreas));
  for (const k of Object.keys(c.facts)) {
    const m = /^chal(?:won)?:(\d{4}-\d{2})/.exec(k);
    if (m) months.add(m[1]);
  }
  return [...months].sort().map((m) => ({ month: m, tier: challengeMonthOf(c, m).tier }));
}

/** B01: locale weeks in which every counted area of the course got a measured take or answer, dated by the day the
 *  week became full. */
function fullWeeks(c: BadgeCtx, course: CourseId): Dated[] {
  const areas = (AREA_MAP[course] ?? []).filter((a) => !a.repertoire && (course === 'ear' || a.families.length));
  if (!areas.length) return [];
  const first = new Map<string, Map<string, string>>(); // week → area → first day
  const note = (area: string | undefined, d: string) => {
    if (!area || !areas.some((a) => a.id === area)) return;
    const w = c.weekOf(d).start;
    if (!first.has(w)) first.set(w, new Map());
    const m = first.get(w)!;
    if (!m.has(area) || d < m.get(area)!) m.set(area, d);
  };
  if (course === 'ear') {
    for (const e of c.events) {
      const area = Object.entries(EAR_AXIS_SKILLS).find(([, sk]) => sk.includes(e.skill))?.[0];
      note(area, day(e.at));
    }
  } else {
    for (const i of itemsOf(c, course)) {
      const area = rankAreaOf(course, i.family);
      for (const h of i.st.passLog ?? i.st.history ?? []) note(area, day(h.at));
    }
  }
  const out: Dated[] = [];
  for (const [w, m] of first) if (m.size >= areas.length) out.push({ at: dayIso([...m.values()].sort().pop()!), fact: { date: w } });
  return out;
}

const V01_REFS = [[1303], [703, 1104, 405], [1405, 1503], [1407, 1504, 307]];
const V01_NAMES = [
  { en: 'Song singer', he: 'זמר שירים' },
  { en: 'Musician singer', he: 'זמר מוזיקאי' },
  { en: 'Jazz singer', he: 'זמר ג׳אז' },
  { en: 'Jazz artist', he: 'אמן ג׳אז' },
];

// ------------------------------------------------------------------ exports

const toDef = (s: Spec): BadgeDef<BadgeCtx, CatalogueView> & { measure: Spec['measure']; unit?: RemainsUnit } => ({ ...s, value: (c, inst) => toValue(s, s.measure(c, inst), inst) });

/** The 70 definitions (§1.3), G02 excluded (game pages only, D7), in catalogue order. */
export const BADGE_DEFS_70 = SPECS.map(toDef);
/** The kept curated specials (outside the 70). */
export const K_DEFS = KSPECS.map(toDef);
export const BADGE_DEFS: (BadgeDef<BadgeCtx, CatalogueView> & { unit?: RemainsUnit })[] = [...BADGE_DEFS_70, ...K_DEFS];
export const BADGE_BY_ID: ReadonlyMap<string, BadgeDef<BadgeCtx, CatalogueView> & { unit?: RemainsUnit }> = new Map(BADGE_DEFS.map((d) => [d.id, d]));
/** G02 is a definition of the 70 that has no shelf presence (§1.3 G; D7). */
export const G02_ID = 'G02';
export const DEF_COUNT = BADGE_DEFS_70.length + 1;

/** Which definition a log key belongs to (longest id prefix: K ids contain colons). */
export function defOfKey(key: string): BadgeDef | undefined {
  const base = key.split('#')[0];
  if (BADGE_BY_ID.has(base)) return BADGE_BY_ID.get(base);
  let best: BadgeDef | undefined;
  for (const d of BADGE_DEFS) if (base.startsWith(`${d.id}:`) && (!best || d.id.length > best.id.length)) best = d;
  return best;
}

export const familyOf = (id: string): BadgeFamily | undefined => BADGE_BY_ID.get(id)?.family;
export const sourceOf = (id: string): SourceLink | undefined => BADGE_BY_ID.get(id)?.source;
export type { Remains };
