// Practice by key (docs/SPEC-PRACTICE-KEYS.md, SPEC-COACH-2 §6): the shown families folded into pages — a root (0–11),
// its group tabs (major · minor · melodic/harmonic-minor modes · symmetric), and on each tab its rows (scale, arpeggio,
// cadence …), each row a list of (family, level) entries with that level's drills in this root and group. Key-neutral
// families go to "General technique". Pure: the screen asks for one page; mastery reuses keyMastery's item measure.

import type { Drill, DrillSettings, ItemState } from './types';
import { countNoun } from '../plural';
import type { FamilyDef, LevelDef } from './generate';
import { itemTargetBpm, levelDone, specDrills } from './plan';
import { coolingDown, itemStatus } from './itemStatus';
import { playedTakes } from './played';
import { itemStatusIn } from '../practice/passUnion';
import { tpDec } from './tpairDrills';
import { FACET_GROUPS, FAMILY_FACETS, keyFacet, type FacetGroup, type FacetRole } from './keyFacet';
import { itemMastery, MIN_TAKES, STRONG_FROM, WEAK_BELOW, type KeyStatus } from '../analysis/keyMastery';
import type { Lick } from '../licks';
import { STAGES, STAGE_FAMILY, stageRunsIn, stageStepId } from '../improv/stageLadder';
import { lickGroup, lickRungLevel } from './lickRungs';
import { canOffer, offerSpecs, stamping, type OfferLearner } from '../offer/gate';
import { closedIndexOf, hasEdgesInto, pickMatches } from '../offer/graph';
import { SUB_SPEC_ROWS } from '../offer/subSpecs';
import { styleOfLevel, type StyleId } from '../styles';
import { trackRank, type CourseTracks, type TrackRank } from '../trackRecord';
import { formOutOfTracks, formsInTracks, itemTrack, levelsInTracks, stepInTracks } from '../tracks';
import type { TrackId } from '../styles';
import type { RungRows, TopRung } from './ladders';
import { openUntil, topRungs, LATER_MINS } from './topLadder';
import { classifyOption, rowAdmits } from './tonality';
import { BASS_STD } from './bass';
import { STD_LADDER } from './bassNiche2';
import { linkReady } from './switchFamily';
import { BOUNDARY_DEFAULTS, familyStored, keyFamilyPrefix, profileOf, storedCourse } from '../registry/owner';
import type { IdsIn } from '../registry';
import { localDayOf } from '../localDay';
import { daysBetween, weekStartOf } from '../streak';
import { contentTier } from '../contentTier';
import { belowPlaced, gateOf, rungLevelOf, rungSubOf, subWindow, type SubGates } from '../practice/subGate';
import { STEP_SUB, type SubId } from '../subAreas';
import { PIANO_SUB_RUNGS } from './subRungs';
import { harmonyNeedsOf } from '../offer/needsEdges';
import type { KeyLeadMap, KeyRoundMap } from '../practice/keyRound';
import { stageFrontier, type FrontierCand } from '../improv/closer';
import { COLD_GAP_MS } from '../measureSession';
import { knownLevelsFor, levelKnownBy, placedFloorsOf } from '../knownLevels';

type Order = DrillSettings['keyOrder'];

/** The rows of a key page, in teaching order (technique first, then application). */
export const ROLE_ORDER: FacetRole[] = ['scale', 'arpeggio', 'cadence', 'pattern', 'control', 'harris', 'harmony', 'voicing', 'line', 'colour', 'comping', 'apply'];

export interface KeyEntry {
  family: FamilyDef;
  level: LevelDef;
  /** The level's drills in this root and group. */
  drills: Drill[];
}

export interface KeyIndex {
  /** pages[root][group][role] */
  pages: Record<number, Record<FacetGroup, Partial<Record<FacetRole, KeyEntry[]>>>>;
  /** Families with no key page (rhythm, independence, mechanics): General technique. */
  general: FamilyDef[];
}

/**
 * One spec of a level folded into the pages; `at` holds the level's entries by (root, group, role) across its specs
 * (shared by the sync and the sliced build: the same entries in the same order).
 */
/**
 * Where each folded drill was generated (family, level, spec index): the save (keyIndexCache.ts) reads it here instead of
 * generating every level again (that doubled the save's time, and a reload before the save ended found nothing).
 */
const BUILT_AT = new WeakMap<Drill, { f: string; l: string; k: number }>();
export const builtAt = (d: Drill): { f: string; l: string; k: number } | undefined => BUILT_AT.get(d);

function foldSpec(pages: KeyIndex['pages'], at: Map<string, KeyEntry>, f: FamilyDef, l: LevelDef, k: number, order: Order) {
  for (const d of specDrills(l, k, order)) {
    if (!BUILT_AT.has(d)) BUILT_AT.set(d, { f: f.id, l: l.id, k });
    const fc = keyFacet(d);
    if (!fc || fc.scope === 'neutral') continue;
    const key = `${fc.root}|${fc.group}|${fc.role}`;
    let e = at.get(key);
    if (!e) {
      e = { family: f, level: l, drills: [] };
      at.set(key, e);
      const row = (pages[fc.root][fc.group][fc.role] ??= []);
      row.push(e);
    }
    e.drills.push(d);
  }
}

const emptyPages = (): KeyIndex['pages'] => {
  const pages: KeyIndex['pages'] = {};
  for (let r = 0; r < 12; r++) pages[r] = { major: {}, minor: {}, mmhm: {}, symmetric: {} };
  return pages;
};

/** Fold families into key pages. */
export function buildKeyIndex(fams: FamilyDef[], order: Order): KeyIndex {
  const pages = emptyPages();
  const general: FamilyDef[] = [];
  for (const f of fams) {
    if (FAMILY_FACETS[f.id]?.scope === 'neutral') {
      general.push(f);
      continue;
    }
    for (const l of f.levels) {
      const at = new Map<string, KeyEntry>();
      for (let k = 0; k < l.specs.length; k++) foldSpec(pages, at, f, l, k, order);
    }
  }
  return { pages, general };
}

/**
 * The first of `keys` whose page lists the level, from the level's own items alone (a level's entries never depend on another's): the
 * whole index is 20–27 s of work on a cold device, and one level's place needs none of it. It stops at the first item that puts the
 * level on the first key asked for. Null: the level is on no key's page.
 */
export function levelPageKey(f: FamilyDef, l: LevelDef, order: Order, keys: readonly number[]): number | null {
  if (!keys.length || FAMILY_FACETS[f.id]?.scope === 'neutral') return null;
  const pages = emptyPages();
  const at = new Map<string, KeyEntry>();
  const on = (k: number) => Object.values(pages[k]).some((g) => Object.values(g).some((es) => es?.length));
  for (let k = 0; k < l.specs.length; k++) {
    foldSpec(pages, at, f, l, k, order);
    if (on(keys[0])) return keys[0];
  }
  return keys.find(on) ?? null;
}

/**
 * A learner's own tracks decide what a key page lists (owner 2026-12-19, tracks.ts stepInTracks, the rule By topic and the
 * skill map use): the built index with every entry whose step is tagged only for a track the learner did not pick left
 * out (a classical-only learner's key page holds no Barry Harris or ii–V row). The index itself stays whole and shared
 * (the device's save, the background job); this is the view of it. No tracks recorded = the index itself. One view per
 * (index, tracks), so the screens keep a stable object. `kept`: other-track steps the learner passed (keptSteps.ts) stay.
 */
const NARROWED = new WeakMap<KeyIndex, Map<string, KeyIndex>>();
export function narrowKeyIndex(idx: KeyIndex, tracks: readonly TrackId[] | undefined, kept?: ReadonlySet<string>): KeyIndex;
export function narrowKeyIndex(idx: KeyIndex | null, tracks: readonly TrackId[] | undefined, kept?: ReadonlySet<string>): KeyIndex | null;
export function narrowKeyIndex(idx: KeyIndex | null, tracks: readonly TrackId[] | undefined, kept?: ReadonlySet<string>): KeyIndex | null {
  if (!idx || !tracks?.length) return idx;
  const key = `${tracks.join()}|${kept ? [...kept].join() : ''}`;
  const seen = NARROWED.get(idx);
  const hit = seen?.get(key);
  if (hit) return hit;
  const pages: KeyIndex['pages'] = {};
  for (const r of Object.keys(idx.pages)) {
    const root = Number(r);
    pages[root] = { major: {}, minor: {}, mmhm: {}, symmetric: {} };
    for (const g of Object.keys(idx.pages[root]) as FacetGroup[]) {
      for (const [role, es] of Object.entries(idx.pages[root][g]) as [FacetRole, KeyEntry[] | undefined][]) {
        const own = (es ?? [])
          .filter((e) => stepInTracks(e.level.id, tracks, kept))
          .flatMap((e) => {
            const drills = e.drills.filter((d) => !formOutOfTracks(d.spec, e.level.specs, tracks));
            return drills.length === e.drills.length ? [e] : drills.length ? [{ ...e, level: formsInTracks(e.level, tracks), drills }] : [];
          });
        if (own.length) pages[root][g][role] = own;
      }
    }
  }
  const out: KeyIndex = { pages, general: idx.general.filter((f) => levelsInTracks(f.levels, tracks, kept).length > 0) };
  (seen ?? NARROWED.set(idx, new Map()).get(idx)!).set(key, out);
  return out;
}

/**
 * L-024: the build as steps, one spec each (one level of tunes alone took a second), shared by the sliced build and the
 * background job (ui/keyIndexStore.ts): the same entries in the same order as buildKeyIndex. Drain `steps`, then read
 * `index`. `onProgress` gets the share of specs folded (whole percents, only rising, 100 after the last step).
 */
export function keyIndexBuild(fams: FamilyDef[], order: Order, onProgress?: (pct: number) => void): { steps: Generator<() => void>; index: KeyIndex; total: number } {
  const pages = emptyPages();
  const general: FamilyDef[] = [];
  let total = 0;
  for (const f of fams) if (FAMILY_FACETS[f.id]?.scope !== 'neutral') for (const l of f.levels) total += l.specs.length;
  let done = 0;
  let shown = -1;
  const report = () => {
    const pct = total ? Math.floor((done * 100) / total) : 100;
    if (pct > shown) onProgress?.((shown = pct));
  };
  function* steps(): Generator<() => void> {
    yield report;
    for (const f of fams) {
      if (FAMILY_FACETS[f.id]?.scope === 'neutral') {
        general.push(f);
        continue;
      }
      for (const l of f.levels) {
        const at = new Map<string, KeyEntry>();
        for (let k = 0; k < l.specs.length; k++)
          yield () => {
            foldSpec(pages, at, f, l, k, order);
            done++;
            report();
          };
      }
    }
    if (shown < 100) yield () => onProgress?.((shown = 100));
  }
  return { steps: steps(), index: { pages, general }, total };
}

/**
 * L-024 (acceptance 2026-12-08): the same index built in slices, giving the page back between them. Every drill of every
 * level in every key is generated here (the piano's 37 000 drills took 13 s cold on one blocked main thread: "By key"
 * froze the app). `yieldNow` is awaited whenever a slice ran past `sliceMs`; null when `signal` aborted.
 */
export async function buildKeyIndexSliced(fams: FamilyDef[], order: Order, o: { signal?: AbortSignal; sliceMs?: number; yieldNow?: () => Promise<void>; onProgress?: (pct: number) => void } = {}): Promise<KeyIndex | null> {
  const sliceMs = o.sliceMs ?? 24;
  const yieldNow = o.yieldNow ?? (() => new Promise<void>((r) => setTimeout(r, 0)));
  const b = keyIndexBuild(fams, order, o.onProgress);
  let t0 = Date.now();
  for (const step of b.steps) {
    if (Date.now() - t0 > sliceMs) {
      await yieldNow();
      if (o.signal?.aborted) return null;
      t0 = Date.now();
    }
    step();
  }
  return o.signal?.aborted ? null : b.index;
}

/** The groups a root has items in, in tab order. */
export const groupsOf = (idx: KeyIndex, root: number): FacetGroup[] => FACET_GROUPS.filter((g) => Object.keys(idx.pages[root][g]).length > 0);

/** Clean at the drill's own tempo (a slowed take never counts). */
/** Closed by the one rule (BUILD-PLAN D1, itemStatus.ts): 3 clean takes at ≥ 95 % of the target on 2 days. */
export const cleanAt = (st: ItemState | undefined, d: Drill): boolean => itemStatus(st, d.startBpm, itemTargetBpm(d)) === 'closed';

export interface Measure {
  /** Drills in the set / clean at tempo / tried. */
  total: number;
  clean: number;
  tried: number;
  /** 0..1 over the tried drills (keyMastery's item measure), and its status. */
  mastery: number;
  status: KeyStatus;
  /** Best clean tempo (♩) and the mean accuracy / timing evenness (IOI CV) of the tried drills. */
  bestBpm: number;
  accuracy: number | null;
  evenness: number | null;
  /**
   * 2026-11-29 (owner: G, D, B♭, E♭ each showed "0 clean" after 26–40 mostly clean takes): `clean` counts CLOSED items
   * (the one rule: 3 clean takes at ≥ 95 % of the target on 2 days). What was really played shows too — takes, clean
   * takes (by channel, else the pass log), the measured minutes on the items (activeMs syncs with the item) and the
   * items almost at the target — so a key that was practised never reads as nothing.
   */
  takes: number;
  cleanTakes: number;
  activeMs: number;
  almost: number;
}

/** Measures over a set of drills. */
export function measure(drills: Drill[], items: Record<string, ItemState>, now: number | string = Date.now()): Measure {
  let clean = 0;
  let tried = 0;
  let takes = 0;
  let stage = 0;
  let m = 0;
  let best = 0;
  let acc = 0;
  let accN = 0;
  let cv = 0;
  let cvN = 0;
  let cleanTakes = 0;
  let activeMs = 0;
  let almost = 0;
  for (const d of drills) {
    const st = items[d.itemId];
    if (cleanAt(st, d)) clean++;
    // (takes in free time are practice too: the card's line counts them, the key's measure reads the takes at a tempo)
    stage += st ? playedTakes(st) - (st.takes ?? 0) : 0;
    if (!st || !st.takes) continue;
    tried++;
    takes += st.takes;
    cleanTakes += itemCleanTakes(st);
    activeMs += st.activeMs ?? 0;
    if (itemStatus(st, d.startBpm, itemTargetBpm(d)) === 'almost') almost++;
    m += itemMastery(st, 0, now);
    best = Math.max(best, st.cleanBpm);
    if (st.ewma?.acc !== undefined) (acc += st.ewma.acc), accN++;
    if (st.ewma?.cv !== undefined) (cv += st.ewma.cv), cvN++;
  }
  const mastery = tried ? m / tried : 0;
  const status: KeyStatus = takes < MIN_TAKES ? 'untried' : mastery < WEAK_BELOW ? 'weak' : mastery >= STRONG_FROM ? 'strong' : 'ok';
  return { total: drills.length, clean, tried, mastery, status, bestBpm: best, accuracy: accN ? acc / accN : null, evenness: cvN ? cv / cvN : null, takes: takes + stage, cleanTakes, activeMs, almost };
}

/** The status a key card shows: a key with takes is never "untried" (owner rule 2026-11-29: never an empty state). */
export const shownStatus = (m: Pick<Measure, 'status' | 'takes'>): KeyStatus => (m.status === 'untried' && m.takes > 0 ? 'weak' : m.status);

/** An item's clean takes: summed over its channels (every measured take since the channels), else its pass log. */
export function itemCleanTakes(st: ItemState): number {
  const ch = Object.values(st.channels ?? {}).reduce((a, c) => a + (c?.clean ?? 0), 0);
  return Math.min(st.takes, Math.max(ch, st.passLog?.length ?? 0));
}

/**
 * A key card's line (owner rule 2026-11-29: a player who practised never sees "0 clean" or an empty state): not started,
 * practised (clean takes · minutes), or passed (closed items).
 */
export function keyLine(m: Pick<Measure, 'takes' | 'cleanTakes' | 'activeMs' | 'clean' | 'tried'>, lang: 'he' | 'en'): string {
  const he = lang === 'he';
  if (!m.takes) return he ? 'לא התחלתם' : 'Not started';
  const min = Math.round(m.activeMs / 60000);
  const mins = min >= 1 ? (he ? ` · ${min} דק׳` : ` · ${min} min`) : '';
  if (m.clean > 0) return (he ? `${m.clean} עברו` : `${m.clean} passed`) + mins;
  if (m.cleanTakes > 0) return (he ? countNoun(m.cleanTakes, 'נקיות', 'he') : `${m.cleanTakes} clean`) + mins;
  return (he ? countNoun(m.takes, 'נגינות', 'he') : countNoun(m.takes, 'takes', 'en')) + mins;
}

/** Every drill on a page tab (technique rows only, or with the application rows). */
export function tabDrills(idx: KeyIndex, root: number, group: FacetGroup, withApply = false): Drill[] {
  const rows = idx.pages[root][group];
  return ROLE_ORDER.filter((r) => withApply || r !== 'apply').flatMap((r) => (rows[r] ?? []).flatMap((e) => e.drills));
}

/** The level worked on in a row: the first entry (lowest level) not all clean. */
export function currentEntry(entries: KeyEntry[], items: Record<string, ItemState>): KeyEntry | null {
  const sorted = [...entries].sort((a, b) => a.level.level - b.level.level);
  return sorted.find((e) => !e.drills.every((d) => cleanAt(items[d.itemId], d))) ?? sorted[sorted.length - 1] ?? null;
}

/**
 * The key's continuous session (owner 2026-11-21: continuous practice is the default): one drill from the current
 * level of each technique row — scale, arpeggio, cadence, pattern, control (dynamics) … — then the round again, so the
 * session interleaves the key's exercises (SPEC-COACH-2 §4.2). At most `rows` rows a round.
 */
export function keySession(idx: KeyIndex, root: number, group: FacetGroup, items: Record<string, ItemState>, rows = 6, rounds = 2, /** PM §15.4 key.tab: the drills the gate offers (offerLevel.gateDrills); default all. */ allow?: (d: Drill) => boolean): Drill[] {
  const tab = idx.pages[root][group];
  const picks: Drill[] = [];
  for (const r of ROLE_ORDER) {
    if (r === 'apply' || picks.length >= rows) continue;
    const entries = (tab[r] ?? []).map((e) => (allow ? { ...e, drills: e.drills.filter(allow) } : e)).filter((e) => e.drills.length);
    const e = currentEntry(entries, items);
    if (!e) continue;
    const d = e.drills.find((x) => !cleanAt(items[x.itemId], x)) ?? e.drills[0];
    if (d) picks.push(d);
  }
  const out: Drill[] = [];
  for (let k = 0; k < rounds; k++) out.push(...picks);
  return out;
}

/** The Monday of the learner's local week (a stored key: the key of the week, a weekly nudge; never moves with the week-start setting). */
export function weekOf(now: number | string = Date.now()): string {
  return weekStartOf(localDayOf(now));
}

/**
 * The key of the week (owner 2026-11-21): a weak key first (the weakest), else the first key in the player's order not
 * played yet, else the key played least well. Kept for the week by the screen (it asks once a week).
 */
export function pickWeekKey(idx: KeyIndex, group: FacetGroup, items: Record<string, ItemState>, order: number[], now: number | string = Date.now(), /** PM §15.4 today.week (C24): measure only the drills the gate offers. */ allow?: (d: Drill) => boolean): number | null {
  const ms = order
    .map((r) => {
      const d = allow ? tabDrills(idx, r, group).filter(allow) : tabDrills(idx, r, group);
      return d.length ? { r, m: measure(d, items, now) } : null;
    })
    .filter((x): x is { r: number; m: Measure } => x !== null);
  if (!ms.length) return null;
  const weak = ms.filter((x) => x.m.status === 'weak').sort((a, b) => a.m.mastery - b.m.mastery);
  if (weak.length) return weak[0].r;
  const fresh = ms.find((x) => x.m.status === 'untried');
  if (fresh) return fresh.r;
  return ms.slice().sort((a, b) => a.m.mastery - b.m.mastery)[0].r;
}

// (the dynamics lens of 2026-11-21 is the expression-axis table now: expr.ts, SPEC-VARIATIONS v2)

/**
 * The key's continuous session as a coach ladder (owner 2026-11-22, docs/SPEC-KEY-SESSION.md): the scale at the
 * player's tier as the warm-up, then the rungs open at the tier — the scale in contrary motion / apart / in rhythms, two
 * hands at different dynamics, the scale harmonised along its whole length (3rds, triads, 7th chords, block, drop 2),
 * the approach licks, Hanon and hand independence in the key, octaves and double notes, a cadence at the tier, and the
 * jazz top (6th-diminished, colours) — the ones the player needs most first: never played at this tier, then the lowest
 * share of their target tempo, then the longest since played. The coach climbs each rung's tempo to its target or the
 * player's limit, then moves on; a closing visit returns to the first harmonised rung, faster.
 */
export interface LadderRung {
  fam: string;
  id: string;
  min: number;
  max?: number;
  pick?: (sp: LevelDef['specs'][number]) => boolean;
  jazz?: boolean;
  /** A the scale, S the harmonised spine (3rds, triads, 7ths), B its other forms, C licks, D fingers/hands, E cadence, F jazz,
   *  G language in the key (the player's licks, phase 4), H the style block (SPEC-STYLE-FOCUS §5: comping patterns and
   *  grooves of the styles, in the key), K the key linked to its neighbours (SPEC-SCALE-SWITCHING §6.1: switching scales). */
  block: 'A' | 'S' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'R' | 'K';
  /** Block R (SPEC-EAR-AND-READING §3.1): the rung played by ear — "continue" = hear and continue (repMelody.hearAndContinue). */
  ear?: 'continue';
  /**
   * BUILD-PLAN phase 7 (matrix breadth): a later rung inside the row — the Aeolian of a major key (from its 6th degree),
   * melodic minor in a minor row, a mode from the root in a major row. Not a new key family: the cell stays in its row.
   */
  mode?: KeyMode;
  /** Makes the rung's id unique in the row (`aeolian:k-sharm-3`); a tag with a name (RUNG_TAG_NAME) starts the title. */
  tag?: string;
  /** SPEC-PRACTICE-BY-SUBAREA §10 B3a (subRungs.ts): served by the key session only — not a key-matrix cell, so the
   *  daily workout's Technique segment and the key grid keep their cells until they adopt the sub-areas. */
  keyOnly?: true;
  /** The rung's tonic in semitones above the row's root (the Aeolian: 9, the major key's 6th degree). */
  off?: number;
  /** The rung's own title (after the mode's name); else the level's. */
  title?: { en: string; he: string };
  /** Block H: the rung's style and its rank in the learner's track record (trackRecord.trackRank: main / also). */
  style?: StyleId;
  tier?: TrackRank;
  /** RESEARCH-TOP-TIERS §1.5: the area the rung counts in (family + kind + option; ladderAreas.ts). */
  area?: string;
  /** BYKEY-AUDIT P5 (owner wish 2026-12-18): a Harmony step added to the key session because it opens a Comping / Solo
   *  sub-area that waits for it (offer/needsEdges.ts): the session steers to it first (openKeyRungs `unlockIds`). */
  unlock?: true;
  /** The rows the rung sits on ('M' major, 'm' minor, 'b' both: one cell); the row filter admits only fitting options. */
  rows?: RungRows;
  /** Bass: the nps rungs only at the RSL tempo steps. */
  steps?: number[];
  /** Open up to this tier (a form a later form replaces); default the top of the nps span. */
  until?: number;
  /** A view of another row's cell (shown, counted once there). */
  view?: true;
  /** The bass standards: the rung passes (row tonic − std.key) mod 12 (the key is an offset from the lead sheet). */
  std?: true;
  /** Picks by tier (g-harm-1: each scale's option opens with its scale). */
  pickAt?: (sp: LevelDef['specs'][number], tier: number) => boolean;
}

/** SPEC-STYLE-FOCUS §5: a styled level opens as a style rung at this technique tier (beginner style rungs from T0). */
export const styleRungTier = (l: Pick<LevelDef, 'level'>): number => Math.max(0, Math.min(5, Math.floor((l.level - 1) / 3)));
/** A piano style rung's level: its step's path level (contentTier), the position rule only for a level with none. */
const STYLE_LEVEL = new Map<string, number>();
export const pianoStyleLevel = (l: Pick<LevelDef, 'id' | 'level'>): number => {
  if (!STYLE_LEVEL.has(l.id)) STYLE_LEVEL.set(l.id, contentTier(l.id) ?? styleRungTier(l));
  return STYLE_LEVEL.get(l.id)!;
};
/** Style rungs per style in a key: the two closest to the player's tier (the matrix stays a manageable size). */
export const STYLE_RUNGS_PER_STYLE = 2;
/**
 * A styled level that is practised in every key ('major' / 'minor', or all 12 listed), so every key has the same rungs
 * — and the key's cell items are the level's own catalogue items and a take counts for the cell, the level,
 * the path and the level test at once (never a key the level doesn't have).
 */
const keyable = (l: LevelDef, root?: number): boolean => l.keys === 'major' || l.keys === 'minor' || (Array.isArray(l.keys) && l.keys.length === 12 && (root === undefined || l.keys.includes(root)));

/**
 * Block H (SPEC-STYLE-FOCUS §5): the style rungs of the families given, open at the tier — every styled level that can
 * be played in any key (tagged on the level / family, styles.ts), the two nearest the tier per style. With a track
 * record (SPEC-WORKOUT-SUBAREA §8, SPEC-TRACKS §1/§6: an elective is a track tag), each rung carries its rank, and a
 * style the record gives no weight is left out (its content stays open in Practice; the taster brings it). Without a
 * record (a course without a track table: one track holding all its content) every style ranks 'main'.
 */
export function styleRungs(fams: FamilyDef[], tier: number, tracks?: CourseTracks, o: { /** Only levels practised in this key. */ root?: number; /** B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): the sub-area gate decides instead of styleRungTier ≤ tier. */ admit?: (l: LevelDef) => boolean; /** The rung's level (the piano: the level's content tier, owner 2026-12-18); default styleRungTier. */ levelOf?: (l: LevelDef) => number } = {}): LadderRung[] {
  const t = Math.max(0, tier);
  const by = new Map<StyleId, { f: FamilyDef; l: LevelDef }[]>();
  for (const f of fams)
    for (const l of f.levels) {
      const st = styleOfLevel(l, f);
      if (!st || !keyable(l, o.root) || (o.admit ? !o.admit(l) : styleRungTier(l) > t)) continue;
      if (tracks && !trackRank(tracks, st)) continue;
      by.set(st, [...(by.get(st) ?? []), { f, l }]);
    }
  const out: LadderRung[] = [];
  for (const [st, xs] of by) {
    const sorted = xs.sort((a, b) => a.l.level - b.l.level);
    const top = sorted.slice(-STYLE_RUNGS_PER_STYLE);
    // B3 (the sub-area gate admits by level only): when every level at the top of the window waits on the plain ii–V–I
    // (all its specs substitution charts, offer/subSpecs), the style also keeps its highest level that does not — so a
    // learner without the ii–V–I yet still plays the style in the key (a focus style never vanishes from block H)
    if (o.admit && top.every(({ l }) => subGated(l))) {
      const open = sorted.filter(({ l }) => !subGated(l)).at(-1);
      if (open) top.unshift(open);
    }
    for (const { f, l } of top) out.push({ fam: f.id, id: l.id, min: (o.levelOf ?? styleRungTier)(l), block: 'H', style: st, tier: tracks ? trackRank(tracks, st)! : 'main' });
  }
  return out;
}

/** The (level, spec kind, option) keys of the substitution specs that wait on the plain ii–V–I (offer/subSpecs). */
let SUB_KEYS: Set<string> | null = null;
/** Does every spec of the level wait on the plain ii–V–I (a substitution chart)? */
function subGated(l: LevelDef): boolean {
  SUB_KEYS ??= new Set(SUB_SPEC_ROWS.map(([lv, kind, opt]) => `${lv}|${kind}|${opt ?? 0}`));
  return l.specs.length > 0 && l.specs.every((sp) => SUB_KEYS!.has(`${l.id}|${String((sp as { kind: string }).kind)}|${(sp as { option?: number }).option ?? 0}`));
}

/** The instruments with a per-key ladder (drums have no keys: their 70/30 is technique / grooves, fills, trading). */
export type LadderInst = IdsIn<'inLadderInst'>;
export type KeyMode = 'aeolian' | 'melodic' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'locrian';
/** The Aeolian inside every major key opens just past the first steps (SPEC-DAILY-WORKOUT §1); piano. Per instrument: LATER_MINS. */
export const AEOLIAN_FROM_TIER = LATER_MINS.piano.aeolian;
/** Piano: melodic minor (the minor rows) and the modes from the root (the major rows) open at T4 (SPEC-DAILY-WORKOUT §1).
 *  Guitar and bass follow their syllabi (RESEARCH-TOP-TIERS §7): Dorian / Mixolydian T5, Lydian / Phrygian / melodic T6, Locrian T7. */
export const MELODIC_FROM_TIER = LATER_MINS.piano.melodic;
export const MODES_FROM_TIER = LATER_MINS.piano.dorian;
/** Per instrument (RESEARCH-TOP-TIERS §7 "later-rung mins"). */
export const melodicFromTier = (inst: LadderInst): number => LATER_MINS[inst].melodic;
export const modesFromTier = (inst: LadderInst): number => LATER_MINS[inst].dorian;
/** The name a later rung's title starts with. */
export const RUNG_TAG_NAME: Record<string, { en: string; he: string }> = {
  hc: { en: 'By ear: hear and continue', he: 'בשמיעה: לשמוע ולהמשיך' },
  aeolian: { en: 'Aeolian, from the 6th degree', he: 'איאולי, מהדרגה השישית' },
  melodic: { en: 'Melodic minor', he: 'מינור מלודי' },
  m6dim: { en: 'Minor 6th-diminished', he: 'מינור שישית-מוקטן' },
  dorian: { en: 'Dorian', he: 'דורי' },
  phrygian: { en: 'Phrygian', he: 'פריגי' },
  lydian: { en: 'Lydian', he: 'לידי' },
  mixolydian: { en: 'Mixolydian', he: 'מיקסולידי' },
  locrian: { en: 'Locrian', he: 'לוקרי' },
  harris: { en: 'The 6th-diminished harmonization', he: 'ההרמוניזציה בשישית-מוקטן' },
  ctx: { en: 'In context', he: 'בהקשר' },
};
/** A rung's id in its row (the cell's `rung`): the level id, prefixed by its tag. */
export const rungIdOf = (r: Pick<LadderRung, 'id' | 'tag'>): string => (r.tag ? `${r.tag}:${r.id}` : r.id);

type Spec = LevelDef['specs'][number];
const optIs = (o: number) => (sp: Spec) => ((sp as { option?: number }).option ?? 0) === o;
const isMinorSp = (sp: Spec) => !!(sp as { minor?: boolean }).minor;
const T = (en: string, he: string) => ({ en, he });

/**
 * The key's scale at a tier, per instrument (RESEARCH-TOP-TIERS §7): the key ladder's first level. Its cell is the same
 * cell as its rung: it counts for rank and coverage (the rung is only not played twice). SPEC-WARMUP Q6 (2026-12-18): it no
 * longer opens every session as "the warm-up" — the key session leads with it only while it is a prerequisite (`must`,
 * keyCoach keySelect), else it rotates like any exercise; the warm-up is each item's own first take (tempo/warm.ts).
 */
export function keyScaleOf(inst: LadderInst, minor: boolean, t: number): KeyScale | null {
  const r = KEY_SCALES.find((x) => x.minor === minor && t <= x.to && familyStored(x.fam) === inst);
  return r ? { fam: r.fam, id: r.id, ...(r.pick ? { pick: r.pick } : {}) } : null;
}
type KeyScale = { fam: string; id: string; pick?: (sp: Spec) => boolean };
const notMinorSp = (sp: Spec) => !isMinorSp(sp);
/** The key scales as content: a row serves the instrument its family belongs to, up to tier `to`, the first that fits.
 *  (Piano Levels 4–5 warm up on the 2-octave hands-together scale: the a-3rd / a-6th-apart scales (scales-8, scales-13) are
 *  Level 7–8 since CALIBRATION-PIANO-GRADES §5.2, and a warm-up is never above the learner's level.) */
const KEY_SCALES: readonly (KeyScale & { minor: boolean; to: number })[] = [
  { minor: false, to: 1, fam: 'scales', id: 'scales-1', pick: notMinorSp },
  { minor: false, to: 5, fam: 'scales', id: 'scales-3', pick: notMinorSp },
  { minor: false, to: Infinity, fam: 'scales', id: 'scales-10', pick: notMinorSp },
  { minor: true, to: 1, fam: 'scales', id: 'scales-17' },
  { minor: true, to: 5, fam: 'scales', id: 'scales-5' },
  { minor: true, to: Infinity, fam: 'scales', id: 'scales-33' },
  { minor: false, to: 2, fam: 'g-scales', id: 'g-scales-3' },
  { minor: false, to: 3, fam: 'g-scales', id: 'g-scales-4' },
  { minor: false, to: 5, fam: 'g-scales', id: 'g-scales-5' },
  { minor: false, to: Infinity, fam: 'g-scales', id: 'g-scales-9' },
  { minor: true, to: 3, fam: 'g-scales', id: 'g-scales-1' },
  { minor: true, to: 4, fam: 'g-scales', id: 'g-scales-13', pick: optIs(7) },
  { minor: true, to: Infinity, fam: 'g-scales', id: 'g-scales-17' },
  { minor: false, to: 5, fam: 'b-scale', id: 'b-scale-2' },
  { minor: false, to: Infinity, fam: 'b-fret', id: 'b-fret-5' },
  { minor: true, to: 0, fam: 'b-scale', id: 'b-scale-1', pick: optIs(8) },
  { minor: true, to: 3, fam: 'b-scale', id: 'b-scale-3', pick: optIs(5) },
  { minor: true, to: 5, fam: 'b-scale', id: 'b-scale-7', pick: optIs(6) },
  { minor: true, to: 6, fam: 'b-scale', id: 'b-scale-7', pick: optIs(7) },
  { minor: true, to: Infinity, fam: 'b-scale', id: 'b-scale-12', pick: optIs(0) },
];

/** A §4 rung (topLadder.ts) as a ladder rung. */
const asRung = (r: TopRung): LadderRung => ({ ...r });
const onRow = (r: TopRung, group: 'major' | 'minor'): boolean => r.rows === 'b' || (r.rows === 'M') === (group === 'major');

/** Triad-pair specs (k-tpair / g-tpair / b-tpair options) whose pair is one of these, on the key's root (over the I). */
export const tpairOver = (ids: string[]) => (sp: LevelDef['specs'][number]): boolean => ids.includes(tpDec((sp as { option?: number }).option ?? 0).c.id);

/**
 * The later rungs of a row (BUILD-PLAN phase 7, after the row's own ladder; behind the tier, so a beginner never sees
 * them):
 * - major rows: the Aeolian of the key, played from its 6th degree (A Aeolian in C major: the C major scale, the
 *   relative major's signature) — the scale, the harmonised spine and its forms, the approach licks (piano) — from T1;
 *   then (T4+) the modes from the root: each mode only its scale, its 7th chords along it and lick 1 into them (piano);
 * - minor rows (harmonic minor): melodic minor on the same tonic (T4+) — the scale, its harmonisation, the licks; the
 *   minor 6th-diminished (Harris) at the jazz top.
 * The items are the catalogue's own (k-sharm / g-harm / b-chord options, the scales families, k-keylick 16–20), so a
 * take counts once for the cell, the level, the path and the level test.
 */
export function laterRungs(group: 'major' | 'minor', inst: LadderInst = BOUNDARY_DEFAULTS.instrumentDefault): LadderRung[] {
  const views = topRungs(inst).filter((r) => r.mode && !r.credit && onRow(r, group)).map(asRung);
  if (familyStored(KEY_LICK_FAMILY) !== inst) return views;
  // the approach licks into the later rows (block C: the owner's licks, not an area ladder), on the instrument they are written for
  const L = LATER_MINS[inst];
  if (group === 'minor')
    return [...views, { fam: 'k-keylick', id: 'k-keylick-20', min: L.melodic, block: 'C', mode: 'melodic', tag: 'melodic', title: T('licks 1 and 2 into the triads and 7th chords', 'ליקים 1 ו־2 אל המשולשים והספטאקורדים') }];
  const aeolC = (id: string, min: number, title: { en: string; he: string }): LadderRung => ({ fam: 'k-keylick', id, min: Math.max(L.aeolian, min), block: 'C', mode: 'aeolian', tag: 'aeolian', off: 9, title });
  const MODES: [Exclude<KeyMode, 'aeolian' | 'melodic'>, number][] = [['dorian', 1], ['mixolydian', 4], ['lydian', 3], ['phrygian', 2], ['locrian', 6]];
  return [
    ...views,
    aeolC('k-keylick-16', 2, T('approach lick 1 into 3rds, triads and 7th chords', 'ליק גישה 1 אל הטרצות, המשולשים והספטאקורדים')),
    aeolC('k-keylick-17', 3, T('lick 2, the enclosure, into triads and 7th chords', 'ליק 2, כיתור, אל המשולשים והספטאקורדים')),
    aeolC('k-keylick-18', 4, T('lick 3, the long enclosure, into triads and 7th chords', 'ליק 3, הכיתור הארוך, אל המשולשים והספטאקורדים')),
    ...MODES.map(([mode, o]): LadderRung => ({ fam: 'k-keylick', id: 'k-keylick-19', min: L[mode], pick: optIs(o), block: 'C', mode, tag: mode, title: T('approach lick 1 into the 7th chords', 'ליק גישה 1 אל הספטאקורדים') })),
  ];
}

/** The owner's approach licks in the key (SPEC-KEY-SESSION §C), and the family of harmonised scales (hear and continue). */
const KEY_LICK_FAMILY = 'k-keylick';
const HARM_FAMILY = 'k-sharm';

/** The candidate rungs of a key, in teaching order (minor: the harmonic-minor rows), per instrument. */
export function ladderRungs(group: 'major' | 'minor', inst: LadderInst = BOUNDARY_DEFAULTS.instrumentDefault): LadderRung[] {
  return [...ladderRungsOf(group, inst), ...earRungs(group === 'minor', inst)];
}

/**
 * Block R, by ear in the key session (SPEC-EAR-AND-READING §3.1; one a session, by need):
 * - call and response: a one-bar call over the key's chord (the phrases-by-ear family's first level: chord tones —
 *   the major 7th / the dominant in a major row, the minor 7th in a minor row), answered on the instrument;
 * - hear and continue (piano): the triads along the scale — the coach plays the first two, the player continues by ear.
 */
function earRungs(minor: boolean, inst: LadderInst): LadderRung[] {
  const ctOpt = (sp: Spec) => (minor ? [1] : [0, 2]).includes(((sp as { option?: number }).option ?? 0) % 3);
  const fam = `${keyFamilyPrefix(inst)}-phrase`;
  const title = { en: 'By ear: call and response in the key', he: 'בשמיעה: שאלה ותשובה בסולם' };
  // AUDIT-BY-EAR G17 (difficulty rises with the learner): on the piano the call follows the tier — each k-phrase step
  // opens at its content tier (contentTier.ts) and closes when the next one opens, so the block serves one step that
  // fits; the first step (one bar of chord tones) stays the entry below its own tier, as before.
  const out: LadderRung[] = fam === 'k-phrase' ? phraseEarRungs(minor, ctOpt, title) : [{ fam, id: `${fam}-1`, min: 0, pick: ctOpt, block: 'R', title }];
  if (familyStored(HARM_FAMILY) === inst) out.push({ fam: HARM_FAMILY, id: `k-sharm-${minor ? 8 : 7}`, min: 1, pick: optIs(minor ? 7 : 0), block: 'R', tag: 'hc', ear: 'continue' });
  return out;
}

/**
 * The piano's call-and-response rungs by tier (major / minor rows): the k-phrase steps short enough for a key session's
 * by-ear block (1–2 bars; the 4- and 8-bar phrases stay in Drills), each from its content tier to the tier before the
 * next one. A minor row takes only the minor options, so it keeps the minor chord-tone bar until the minor ii–V–i line.
 */
export const PHRASE_EAR_STEPS = {
  major: [
    { n: 1, opts: [0, 2] },
    { n: 2, opts: null },
    { n: 3, opts: null },
    { n: 4, opts: null },
    { n: 5, opts: [0] },
    { n: 6, opts: null },
  ],
  minor: [
    { n: 1, opts: [1] },
    { n: 5, opts: [1] },
  ],
} as const;
const phraseFrom = new Map<string, number[]>();
function phraseEarRungs(minor: boolean, ctOpt: (sp: Spec) => boolean, title: { en: string; he: string }): LadderRung[] {
  const row = minor ? 'minor' : 'major';
  const steps = PHRASE_EAR_STEPS[row];
  if (!phraseFrom.has(row)) phraseFrom.set(row, steps.map((s, i) => (i === 0 ? 0 : (contentTier(`k-phrase-${s.n}`) ?? 8))));
  const from = phraseFrom.get(row)!;
  return steps.map((s, i): LadderRung => {
    // the next step that opens at a higher tier closes this one (steps of one tier stay open together)
    const next = from.slice(i + 1).find((f) => f > from[i]);
    const opts = s.opts as readonly number[] | null;
    const pick = s.n === 1 ? ctOpt : opts ? (sp: Spec) => opts.includes((sp as { option?: number }).option ?? 0) : undefined;
    return { fam: 'k-phrase', id: `k-phrase-${s.n}`, min: from[i], ...(next !== undefined ? { until: next - 1 } : {}), ...(pick ? { pick } : {}), block: 'R', title };
  });
}

/** The approach licks the key ladder serves (block C), in teaching order. */
const KEY_LICKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;
const LICK_TIER = new Map<number, number>();
const lickTier = (n: number): number => {
  if (!LICK_TIER.has(n)) LICK_TIER.set(n, contentTier(`k-keylick-${n}`) ?? 0);
  return LICK_TIER.get(n)!;
};
let SUB_RUNGS: LadderRung[] | null = null;
/** B3a's sub-area rungs, each at its level's content tier (derived, never written: owner 2026-12-18). */
function pianoSubRungs(): LadderRung[] {
  if (SUB_RUNGS) return SUB_RUNGS;
  SUB_RUNGS = PIANO_SUB_RUNGS.map(([id, block]): LadderRung => {
    const min = contentTier(id);
    if (min === null) throw new Error(`subRungs: ${id} has no content tier`);
    return { fam: id.replace(/-\d+$/, ''), id, min, block, rows: 'b', keyOnly: true };
  });
  return SUB_RUNGS;
}

function ladderRungsOf(group: 'major' | 'minor', inst: LadderInst): LadderRung[] {
  const area = topRungs(inst).filter((r) => !r.mode && !r.credit && onRow(r, group)).map(asRung);
  if (familyStored(KEY_LICK_FAMILY) !== inst) return area;
  const minor = group === 'minor';
  const notMinor = (sp: LevelDef['specs'][number]) => !(sp as { minor?: boolean }).minor;
  const isMinor = (sp: LevelDef['specs'][number]) => !!(sp as { minor?: boolean }).minor;
  // the owner's approach licks (k-keylick, SPEC-KEY-SESSION §C): lick 1, 2, 3 into the scale degrees, 3rds, triads and
  // 7ths (each hand), then hands together — block C, outside the area ladders (memorised material)
  // each at its level's content tier (derived, owner 2026-12-18; the sub-area gate already read it: rungLevelOf)
  const licks = KEY_LICKS.map((n): LadderRung => ({ fam: 'k-keylick', id: `k-keylick-${n}`, min: lickTier(n), pick: minor ? isMinor : notMinor, block: 'C' }));
  // SPEC-PRACTICE-BY-SUBAREA §10 B3a: the sub-areas outside the area ladders (melody with chords, left hand L0–L1 /
  // L7–L8, the native Touch / Time steps) — subRungs.ts; both rows, the row filter admits each option by its tonality
  const sub = pianoSubRungs();
  // B5 (SPEC-PRACTICE-BY-SUBAREA §5): the improvisation ladder's lines stages in the key — block F, opened by the
  // Improvisation · lines gate (pianoRungGate: the stage's content tier against the sub-area's window); the row picks the
  // stage's mode (an "either" stage plays its minor twin in a minor row). The vocabulary "use it" stages enter By key as
  // the closer's lick bridge only (improv/closer.ts; stages.ts keySessionLadder). Build item 6 (AUDIT-IMPROV-FINAL §5):
  // the key round owes Improvisation · lines; a session of 20 minutes or more serves it as the closer.
  const stages = STAGES.flatMap((st, i): LadderRung[] => (st.sub === 'lines' && stageRunsIn(st, minor) ? [{ fam: STAGE_FAMILY, id: stageStepId(i), min: st.level, pick: minor ? isMinor : notMinor, block: 'F' }] : []));
  return [...area, ...licks, ...sub, ...stages];
}

/** A key-session level for one improvisation stage in a key (the row's mode: an "either" stage's minor twin in a minor
 *  key), as openKeyRungs builds its rungs — the closer's level (stages.ts). Null when the stage does not run in the mode. */
export function stageKeyLevel(fams: FamilyDef[], i: number, root: number, minor: boolean): LevelDef | null {
  const st = STAGES[i];
  if (!st || !stageRunsIn(st, minor)) return null;
  const l = fams.find((f) => f.id === STAGE_FAMILY)?.levels.find((x) => x.id === stageStepId(i));
  if (!l) return null;
  const specs = l.specs.filter((sp) => !!(sp as { minor?: boolean }).minor === minor);
  if (!specs.length) return null;
  return { ...l, id: `key-${((root % 12) + 12) % 12}-${l.id}`, title: st.name, level: 0, specs, keys: [((root % 12) + 12) % 12] };
}

/** A rung's takes in this key by hand (the By key map's R / L / Both columns): the hands its items offer, 0 when unplayed. */
export function rungHandTakes(l: LevelDef, items: Record<string, ItemState>): Map<string, number> {
  const out = new Map<string, number>();
  for (let k = 0; k < l.specs.length; k++)
    for (const d of specDrills(l, k, 'fifths-up')) {
      const h = (d.spec as { hands?: string }).hands;
      const hand = h === 'R' || h === 'L' ? h : 'RL';
      out.set(hand, (out.get(hand) ?? 0) + playedTakes(items[d.itemId]));
    }
  return out;
}

/**
 * How much a rung of the key needs work: s 0 never played in this key, 1 played below its target, 2 at its target;
 * share = the slowest item's best clean tempo over its target; last = when it was last played.
 */
export function rungNeed(l: LevelDef, items: Record<string, ItemState>): { s: 0 | 1 | 2; share: number; last: string } {
  const ds = l.specs.flatMap((_, k) => specDrills(l, k, 'fifths-up'));
  const sts = ds.map((d) => items[d.itemId]).filter((x): x is ItemState => !!x && x.takes > 0);
  if (!sts.length) return { s: 0, share: 0, last: '' };
  const share = Math.min(...ds.map((d) => (items[d.itemId]?.cleanBpm ?? 0) / Math.max(1, itemTargetBpm(d))));
  const last = sts.map((x) => x.last ?? '').sort()[0] ?? '';
  const closed = ds.every((d) => itemStatusIn(items, d.itemId, d.startBpm, itemTargetBpm(d)) === 'closed');
  return { s: closed ? 2 : 1, share, last };
}

/** The rung a key's session leans on: the played one furthest below its target, else the first new one past the warm-up. */
export function ladderFocus(fam: FamilyDef, items: Record<string, ItemState>): LevelDef | null {
  const ls = fam.levels.slice(1).filter((l) => !l.id.endsWith('-again'));
  const played = ls.map((l) => ({ l, n: rungNeed(l, items) })).filter((x) => x.n.s === 1).sort((a, b) => a.n.share - b.n.share);
  return played[0]?.l ?? ls.find((l) => rungNeed(l, items).s === 0) ?? null;
}

/** A rung's title for one key: no "and the modes" / "in C, G, F" / "all keys" (the session is in one key). */
const ONE_KEY_TITLE: Record<string, { en: string; he: string }> = {
  'cadences-1': { en: 'I–IV–V–I', he: 'I–IV–V–I' },
  'cadences-3': { en: 'Minor cadence: i–iv–i6/4–V–i', he: 'קדנצה במינור: i–iv–i6/4–V–i' },
  'cadences-7': { en: 'Minor: deceptive, plagal, Picardy 3rd', he: 'מינור: מטעה, פלגאלית, טרצה פיקרדית' },
  'advanced-9': { en: 'Scales in octaves, double 3rds in the left hand', he: 'סולם באוקטבות, טרצות כפולות ביד שמאל' },
  'scales-13': { en: 'Contrary motion, a 3rd / 6th / 10th apart', he: 'תנועה נגדית, בהפרש טרצה / סקסטה / דצימה' },
};
/** Level-id content (not a course classifier): the levels of the k-sharm family, and its Harris-scale rows. */
const SHARM_FAMILY = 'k-sharm';
const H_SHARM_ROWS = new Set(['k-sharm-4', 'k-sharm-6', 'k-sharm-8', 'k-sharm-10', 'k-sharm-12', 'k-sharm-14', 'k-sharm-16', 'k-sharm-18', 'k-sharm-50']);
const oneKeyTitle = (l: LevelDef): { en: string; he: string } => {
  const o = ONE_KEY_TITLE[l.id];
  if (o) return o;
  if (!l.id.startsWith(`${SHARM_FAMILY}-`)) return l.title;
  const cut = (t: string) => t.replace(/[:;] *(מז׳ור והמודוסים|מינור וסולמות האריס|major and the modes|minor and the Harris scales|מינור|minor)(?![A-Za-z]).*$/u, '').replace(/[:;] *(מינור הרמוני|harmonic).*$/u, '');
  return { en: cut(l.title.en), he: cut(l.title.he) };
};

/** Key-neutral finger technique whose key list is a list of neck positions (g-fretting-6, b-fret-6 stretches). */
const POSITION_FAMS = new Set(['g-fretting', 'b-fret']);
/** Tags of the mode views: they keep their rows and pick only their mode (the row filter does not apply). */
const VIEW_TAGS = new Set(['aeolian', 'melodic', 'm6dim', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian']);
/** Does the row admit this option of the rung (RESEARCH-TOP-TIERS §1.5: by the option's tonality class)? */
export function rowAdmitsSpec(r: Pick<LadderRung, 'fam' | 'tag' | 'block'>, sp: LevelDef['specs'][number], group: 'major' | 'minor'): boolean {
  if ((r.tag && VIEW_TAGS.has(r.tag)) || r.block === 'C' || r.block === 'R' || r.block === 'G' || r.block === 'H') return true;
  return rowAdmits(classifyOption(r.fam, sp as unknown as Parameters<typeof classifyOption>[1]).cls, group);
}

/** A built rung of a key: its teaching order i, the rung, its level in this key; `warm` = the warm-up's own cell. */
export type BuiltRung = { i: number; rung: LadderRung; lvl: LevelDef; warm?: true; /** Below its sub-area's placement (belowPlacement): offered only when played in the key — the caller without items (the matrix's shape) drops the untouched ones. */ below?: true };
export type OpenKeyOpts = {
  jazz?: boolean;
  /** The player's lick pool (vocab.lickPool): block G (piano). */
  licks?: Lick[];
  /** The instrument's ladder (default the piano's). */
  instrument?: LadderInst;
  /** SPEC-WORKOUT-SUBAREA §8: the course's track record (trackRecord.tracksOf; absent on a course without a track table)
   *  — block H's ranks and the sub-area windows' tracks. */
  tracks?: CourseTracks;
  /** The player's items: the jazz track opens a rung two tiers early only once every exercise one tier up is passed. */
  items?: Record<string, ItemState>;
  /** B3 (SPEC-PRACTICE-BY-SUBAREA §3.3), piano: the gate level per sub-area (practice/subGate.ts); absent sub-areas
   *  gate at `tier`. The piano always gates by sub-area; guitar and bass keep the rung's own tier. */
  gates?: SubGates;
  /** The time now (the improvisation frontier's lead rotation: a stage played this same session is no last lead). */
  now?: number | string;
  /** BYKEY-AUDIT P5: Harmony steps to add as unlock rungs, whatever the sub-area's window (keyLadderPicks finds them). */
  unlockIds?: readonly string[];
};

/**
 * Owner 2026-12-20: the piano's by-ear call (block R, not hear-and-continue) has ONE owner, the key session's fresh slot
 * (practice/freshSlot.ts playbackPick: the melody-by-ear level, EAR_PREREQ, one step at a time). The key matrix, the daily
 * workout's Technique block and the key session's rung picks leave it out — a tier rule alone served an enclosure call to a
 * learner who had only done the first echoes.
 */
export const isEarCallRung = (r: { block: string; ear?: string; fam?: string }): boolean => r.block === 'R' && !r.ear && r.fam === 'k-phrase';

/**
 * B3 §3.3: does a piano rung open at the learner's level in its sub-area — its level (content tier, never below its min)
 * at most the top of the sub-area's window (gate + 1, the next content level past an empty one); a jazz rung outside a
 * jazz focus only at the gate itself (no stretch); a form a later form replaces (`until` / `max`) closes past it. The
 * window's floor (gate − 2) is the session's review rule for a CLOSED rung (`belowReview`); for an UNTOUCHED one it is the
 * placement floor (`belowPlacement`, owner 2026-12-22: a placed learner is never offered the untouched steps far below the
 * placement); a played, unfinished lower step stays reachable. The by-ear call
 * (isEarCallRung) opens by the melody-by-ear window too, and by the fresh slot's prerequisites (keyMatrix earStepOpen); hear-and-continue
 * keeps the tier rule, and so does a rung outside STEP_SUB. Returns the gate (the tier the rung's picks
 * read), -1 when it stays shut, or null when the tier rule applies.
 */
export function pianoRungGate(r: LadderRung, tier: number, gates: SubGates | undefined, jazz: boolean, tracks?: CourseTracks): number | null {
  const sub = STEP_SUB[r.id] as SubId | undefined;
  // the by-ear call follows its sub-area's window like every rung (owner 2026-12-20); hear-and-continue keeps the tier rule
  if ((r.block === 'R' && !isEarCallRung(r)) || !sub) return null;
  const g = gateOf(gates, sub, tier, itemTrack(r.id));
  const w = subWindow(sub, g, tracks?.tracks);
  if (!w) return -1;
  const lvl = rungLevelOf(r);
  const until = openUntil(r);
  // no stretch (open at the gate itself): the later rungs (the Aeolian, melodic minor, the modes: owner, a beginner never
  // gets melodic minor or the modes, the Aeolian from its own level, a focus never opens them earlier) and the spine (the
  // harmonised 3rds / triads / 7ths, §3.3 "stays a special case": it is in every session, so never above the level)
  // (and the by-ear call: one step at the melody-by-ear level, the next opens at the next level — the fresh slot's own stretch is
  // one more, earStepOpen)
  const atGate = (r.jazz && !jazz) || !!r.mode || r.block === 'S' || isEarCallRung(r);
  const ok = lvl <= (atGate ? g : w.hi) && (until === undefined || g <= until);
  return ok ? g : -1;
}

/** B3 §3.3 the review floor: a piano rung whose level (an nps span: its top) lies below its sub-area's gate − 2. */
export function belowReview(r: LadderRung, tier: number, gates: SubGates | undefined, tracks?: CourseTracks): boolean {
  const sub = STEP_SUB[r.id] as SubId | undefined;
  if (r.block === 'R' || !sub || (r.block === 'S' && !r.mode)) return false;
  const w = subWindow(sub, gateOf(gates, sub, tier, itemTrack(r.id)), tracks?.tracks);
  return !!w && Math.max(rungLevelOf(r), r.max ?? 0) < w.lo;
}

/** Owner 2026-12-22: does a piano rung lie wholly below its sub-area's placement (subGate.ts belowPlaced, the one floor)? It
 *  is then offered only where the learner already played it in the key. */
const belowPlacement = (r: LadderRung, gates: SubGates | undefined): boolean => !!gates?.floors && belowPlaced(r.id, gates.floors, Math.max(rungLevelOf(r), r.max ?? 0, r.block === 'H' ? (contentTier(r.id) ?? 0) : 0));

/**
 * The jazz early opening (RESEARCH-TOP-TIERS §1.3): with a jazz main style a `jazz` rung opens early only if its content
 * tier is ≤ 5 (T6–T8 open at their own min for everyone), and v15 entry caps it — content ≤ tier + 1, + 2 only once every
 * exercise at + 1 is passed in this key.
 */
const jazzShift = (r: LadderRung, jazz: boolean, plus2: boolean): number => (r.jazz && jazz && r.min <= 5 ? (plus2 ? 2 : 1) : 0);

/**
 * Drills perf (cold open): the row filter's tonality classes (classifyOption generates each option once, memoised) of
 * every ladder rung of a row, as small steps — run between frames before the first openKeyRungs, they leave it only
 * lookups. Classing an option the rung later leaves out only fills the memo.
 */
export function rungClassSteps(fams: FamilyDef[], group: 'major' | 'minor', inst: LadderInst = BOUNDARY_DEFAULTS.instrumentDefault): (() => void)[] {
  const steps: (() => void)[] = [];
  for (const r of [...ladderRungs(group, inst), ...laterRungs(group, inst)]) {
    const l = fams.find((f) => f.id === r.fam)?.levels.find((x) => x.id === r.id);
    if (!l) continue;
    for (const sp of r.pick ? l.specs.filter(r.pick) : l.specs) steps.push(() => void rowAdmitsSpec(r, sp, group));
  }
  return steps;
}

/** Does the instrument's key session open each sub-area at the learner's own level in it (registry; the piano's gates)? */
const opensBySubArea = (inst: string): boolean => !!profileOf(inst).keySession?.bySubArea;

/** Every rung of a key open at the tier, built for that key: the warm-up scale, then the ladder's rungs (teaching order i). */
export function openKeyRungs(fams: FamilyDef[], root: number, group: 'major' | 'minor', tier: number, opts: OpenKeyOpts = {}): { warm: LevelDef | null; built: BuiltRung[] } {
  const minor = group === 'minor';
  const inst = opts.instrument ?? 'piano';
  const t = Math.max(0, tier);
  const byId = (fam: string, id: string) => fams.find((f) => f.id === fam)?.levels.find((l) => l.id === id);
  // B3: an instrument whose sub-areas open one by one (the piano) warms up at its Scales gate (the warm-up is never above the
  // learner's level in scales)
  const piano = opensBySubArea(inst);
  const w = keyScaleOf(inst, minor, piano ? gateOf(opts.gates, 'scales', t) : t);
  const jazz = !!opts.jazz;
  /** The tier a rung's picks read: its sub-area gate on the piano (B3), else the tier. */
  const tierOf = (r?: LadderRung): number => {
    if (!piano || !r) return t;
    const g = pianoRungGate(r, t, opts.gates, jazz, opts.tracks);
    return g === null || g < 0 ? t : g;
  };
  const make = (fam: string, id: string, pick?: LadderRung['pick'], r?: LadderRung): LevelDef | null => {
    const l = byId(fam, id);
    if (!l) return null;
    // the rung's pick, then the row filter (only options whose tonality fits the row; mode views keep their pick)
    const tr = tierOf(r);
    const specs0 = (pick ? l.specs.filter(pick) : l.specs).filter((sp) => (!r || ((!r.pickAt || r.pickAt(sp, tr)) && rowAdmitsSpec(r, sp, group))) && !formOutOfTracks(sp, l.specs, opts.tracks?.tracks));
    // block R: the same exercise heard first and continued by ear (its own item ids); the bass standards: each option's
    // offset from its lead sheet, so the chart sounds in the row's key (the minor tunes from the row's minor tonic)
    const stdOf = (x: LevelDef['specs'][number]) => { const o = (x as { option?: number }).option ?? 0; return fam === 'b-std' ? STD_LADDER[o % STD_LADDER.length].key : BASS_STD[o % BASS_STD.length].key; };
    const specs = r?.ear ? specs0.map((x) => ({ ...x, ear: r.ear })) : r?.std ? specs0.map((x) => ({ ...x, stdKey: stdOf(x) })) : specs0;
    if (!specs.length) return null;
    // a later rung (phase 7): its tag in the level id, its tonic from the row's root (the Aeolian: the 6th degree)
    const tag = r?.tag;
    const base = r?.title ?? oneKeyTitle(l);
    const name = tag ? RUNG_TAG_NAME[tag] : undefined;
    const title = name ? { en: `${name.en}: ${base.en}`, he: `${name.he}: ${base.he}` } : base;
    // key-neutral position drills (stretches: the list is of neck positions, not keys) keep a listed position
    const k0 = (((root + (r?.off ?? 0)) % 12) + 12) % 12;
    const k = Array.isArray(l.keys) && l.keys.length < 12 && !l.keys.includes(k0) && POSITION_FAMS.has(fam) ? l.keys[root % l.keys.length] : k0;
    return { ...l, id: `key-${root}-${tag ? `${tag}-` : ''}${l.id}`, title, level: 0, specs, keys: [k] };
  };
  const warm = w && make(w.fam, w.id, w.pick);
  const warmSig = warm ? JSON.stringify(warm.specs) : '';
  const all = [...ladderRungs(group, inst), ...laterRungs(group, inst)];
  const tierOpens = (r: LadderRung, plus2: boolean) => t >= r.min - jazzShift(r, jazz, plus2) && (openUntil(r) === undefined || t <= openUntil(r)!) && (!r.jazz || jazz || t >= r.min);
  // B3 §3.3: the piano gates each rung at the learner's level in its sub-area (the stretch replaces the jazz early
  // opening: gate + 1 for everyone, the next content level past an empty one); block R and rungs outside STEP_SUB keep
  // the tier rule
  const opensAt = (r: LadderRung, plus2: boolean): boolean => {
    if (!piano) return tierOpens(r, plus2);
    const g = pianoRungGate(r, t, opts.gates, jazz, opts.tracks);
    return g === null ? tierOpens(r, false) : g >= 0;
  };
  // + 2 for a jazz focus only once every rung one tier up that the focus opens is passed in this key (v15 entry)
  let plus2 = false;
  if (jazz && opts.items && !piano) {
    const up = all.filter((r) => r.min === t + 1 && opensAt(r, false)).map((r) => make(r.fam, r.id, r.pick, r)).filter((l): l is LevelDef => !!l);
    plus2 = up.length > 0 && up.every((l) => rungNeed(l, opts.items!).s === 2);
  }
  // BYKEY-AUDIT P5: a Harmony step that opens a waiting Comping / Solo sub-area joins the key ladder at any level (it is
  // a step the learner is owed in the sub-area it sits in; never beyond the Harmony the closed step needs)
  const unl = new Set(opts.unlockIds ?? []);
  const isUnl = (r: LadderRung) => unl.has(r.id) && !r.mode && !r.tag;
  const opened = all.filter((r) => opensAt(r, plus2)).map((r): LadderRung => (isUnl(r) ? { ...r, unlock: true } : r));
  const unlockRungs = [...unl].filter((id) => !opened.some((r) => r.id === id && !r.mode && !r.tag)).map((id): LadderRung => ({ ...(all.find((r) => r.id === id && !r.mode && !r.tag) ?? { fam: id.replace(/-\d+$/, ''), id, min: contentTier(id) ?? 0, block: 'E' as const, rows: 'b' as const, keyOnly: true as const }), unlock: true }));
  const open = [...opened, ...unlockRungs];
  // owner 2026-12-22: an untouched rung wholly below its sub-area's placement is not opened (a played one keeps its place);
  // without items (the matrix's shape, one for every item set) it is marked and the caller asks its own need
  const placedOut = (r: LadderRung, lvl: LevelDef): boolean => piano && belowPlacement(r, opts.gates) && !!opts.items && rungNeed(lvl, opts.items).s === 0;
  const built: BuiltRung[] = open
    .map((r, i) => ({ i, rung: r, lvl: make(r.fam, r.id, r.pick, r) }))
    .filter((x): x is { i: number; rung: LadderRung; lvl: LevelDef } => !!x.lvl && !placedOut(x.rung, x.lvl))
    .map((x): BuiltRung => (piano && belowPlacement(x.rung, opts.gates) ? { ...x, below: true } : x))
    // the warm-up's own rung stays (rank and coverage count it) but is marked so it is not played twice
    .map((x) => (warm && w && x.rung.fam === w.fam && x.rung.id === w.id && x.lvl.keys[0] === warm.keys[0] && JSON.stringify(x.lvl.specs) === warmSig ? { ...x, warm: true as const } : x));
  // B5 (SPEC-PRACTICE-BY-SUBAREA §5.5): the improvisation ladder offers its frontier only — the first open stage not yet
  // at its target in this key (a, b, c … then the next level's), else the last; the stages are one climb, not a rung each
  // (each would owe its own week visits and crowd the other sub-areas out of the session)
  // Build item 6 (AUDIT-IMPROV-FINAL §5 point 3, owner lead-rotation-rule): the frontier prefers a stage that did not lead
  // the last session in this key, except a tempo build mid-climb and the hierarchy gate (improv/closer.ts stageFrontier)
  const stages = built.map((b, k) => (b.rung.fam === STAGE_FAMILY ? k : -1)).filter((k) => k >= 0);
  // (without items the marked stages below the placement are no frontier: the shape keeps the first one the placement offers)
  const placedStages = opts.items ? stages : stages.filter((k) => !built[k].below);
  const stageAt = placedStages.length ? placedStages : stages;
  if (stages.length > 1) {
    const its = opts.items ?? {};
    const cands = stageAt.map((k): FrontierCand => {
      const n = rungNeed(built[k].lvl, its);
      const ds = built[k].lvl.specs.flatMap((_, j) => specDrills(built[k].lvl, j, 'fifths-up'));
      const last = ds.map((d) => its[d.itemId]?.last ?? '').sort().pop() ?? '';
      return { k, s: n.s, gap: n.s === 0 ? 1 : Math.max(0, 1 - n.share), started: ds.some((d) => (its[d.itemId]?.cleanBpm ?? 0) > 0), last };
    });
    const now = typeof opts.now === 'number' ? opts.now : opts.now ? Date.parse(opts.now) : Date.now();
    const front = stageFrontier(cands, now, COLD_GAP_MS)?.k ?? stageAt[stageAt.length - 1];
    for (const k of [...stages].reverse()) if (k !== front) built.splice(k, 1);
  }
  // block G, language in the key (SPEC-DAILY-WORKOUT §6, phase 4): every lick of the pool in this key, after the ladder (piano)
  if (piano)
    // Q-OG-5 (owner 2026-12-01, PM §15.4 licks.today block G): library licks under the tier's ceiling (the interim
    // LICK_TIER = the library level); the player's own captured licks are exempt (their own choice)
    // B3: at the learner's level in Improvisation · vocabulary
    for (const l of (opts.licks ?? []).filter((x) => lickGroup(x) === group && (x.own || (x.level ?? 1) <= gateOf(opts.gates, 'vocabulary', t))))
      built.push({ i: open.length + built.length, rung: { fam: 'licks', id: `lick-${l.id}`, min: 0, block: 'G' }, lvl: lickRungLevel(l, root) });
  // block H, the style block (SPEC-STYLE-FOCUS §5): comping patterns / grooves of the styles in this key (major rows)
  if (!minor)
    // B3: the piano's style rungs open by their sub-area gate (comping, left hand, odd meters …), not styleRungTier
    // (owner 2026-12-18: a piano style rung's level is its step's path level, contentTier — never a second rule)
    for (const r of styleRungs(fams, t, opts.tracks, { root, ...(piano ? { levelOf: pianoStyleLevel, admit: (l: LevelDef) => { const g = pianoRungGate({ fam: '', id: l.id, min: pianoStyleLevel(l), block: 'H' }, t, opts.gates, true, opts.tracks); return g === null ? pianoStyleLevel(l) <= t : g >= 0; } } : {}) })) {
      const lvl = make(r.fam, r.id);
      const below = piano && belowPlacement(r, opts.gates);
      if (lvl && !placedOut(r, lvl)) built.push({ i: open.length + built.length, rung: r, lvl, ...(below ? { below: true as const } : {}) });
    }
  return { warm, built };
}

/**
 * Cross-area Harris prerequisites (RESEARCH-TOP-TIERS §7, v15 §1.6 `established`): each Harris harmonisation option waits
 * for its scale rung — the 6th-dim harmonisation (k-sharm 12 / 14 / 16 / 18 options 9–12, k-sharm-35; g-harris-2, -7;
 * g-harm-9's drop 2&4) for the 6th-dim scale, the minor 6th-dim scale, the dominant 6th-dim scales. The planner skips an
 * option until then; it never locks (the rung stays open and manual play stays open).
 * TODO(SPEC-HOLISTIC-2 step 1): "established" is approximated for now (see prereqEstablished below).
 */
type Prereq = { fam: string; id: string; pick?: (sp: LevelDef['specs'][number]) => boolean };
const H_SCALE_OF: Record<number, Prereq> = {
  9: { fam: 'harris', id: 'harris-1' },
  10: { fam: 'scales', id: 'scales-31' },
  11: { fam: 'harris', id: 'harris-26' },
  12: { fam: 'harris', id: 'harris-26' },
};
export function harrisPrereqOf(inst: LadderInst, r: Pick<LadderRung, 'fam' | 'id' | 'tag'>, sp: LevelDef['specs'][number]): Prereq | null {
  if (familyStored(r.fam) !== inst) return null;
  const o = (sp as { option?: number }).option ?? 0;
  const kind = String((sp as { kind: string }).kind);
  if ((r.tag === 'harris' && H_SHARM_ROWS.has(r.id)) || r.id === 'k-sharm-35') return H_SCALE_OF[o] ?? null;
  if (r.id === 'g-harris-2' || r.id === 'g-harris-7' || (r.id === 'g-harm-9' && kind === 'hl-d24')) return { fam: 'g-harris', id: 'g-harris-1' };
  return null;
}
/**
 * SPEC-SCALE-SWITCHING §2.1 (P4): the Harris HS rungs' planner prerequisites (never a lock: the planner skips the option
 * until every listed rung is established in at least HS_PREREQ_KEYS keys, any keys). HS1 (harris-27): its dominant
 * options wait for harris-16, its m6 twin (h24-m6chain op 4–5) also for harris-18 (the important minor); HS2 (harris-28)
 * for HS1's dominant options; HS3 (harris-29) for HS2 and harris-25 (the minor 6th-diminished scale).
 */
export const HS_PREREQ_KEYS = 2;
export function hsPrereqOf(inst: LadderInst, r: Pick<LadderRung, 'fam' | 'id'>, sp: LevelDef['specs'][number]): Prereq[] | null {
  if (familyStored(r.fam) !== inst || r.fam !== 'harris') return null;
  const kind = String((sp as { kind: string }).kind);
  const h16 = (x: LevelDef['specs'][number]) => String((x as { kind: string }).kind) === 'h16-chains';
  if (r.id === 'harris-27') return kind === 'h24-m6chain' ? [{ fam: 'harris', id: 'harris-16' }, { fam: 'harris', id: 'harris-18' }] : [{ fam: 'harris', id: 'harris-16' }];
  if (r.id === 'harris-28') return [{ fam: 'harris', id: 'harris-27', pick: h16 }];
  if (r.id === 'harris-29') return [{ fam: 'harris', id: 'harris-28' }, { fam: 'harris', id: 'harris-25' }];
  return null;
}
/** Every HS prerequisite established in at least HS_PREREQ_KEYS keys. */
export function hsPrereqMet(fams: FamilyDef[], ps: Prereq[], items: Record<string, ItemState>, memo?: PrereqMemo): boolean {
  if (!Object.values(items).some((x) => x.cleanBpm > 0 && x.itemId.startsWith('harris:'))) return false;
  return ps.every((p) => {
    let n = 0;
    for (let k = 0; k < 12 && n < HS_PREREQ_KEYS; k++) if (established(fams, k, p, items, memo)) n++;
    return n >= HS_PREREQ_KEYS;
  });
}
/**
 * Is a prerequisite scale `established` in this key: every item of it closed (3 clean takes at target on 2 days, a later day).
 *
 * TODO(SPEC-HOLISTIC-2 step 1): APPROXIMATION. v15 §1.6 asks for `established`, which has no helper yet; this stands in
 * as "every item of the scale rung passed (closed, rungNeed s === 2) in this key": the rung's specs (the prereq's pick
 * when it has one) in this root only, no other key, no 'almost', no decay or recency. Step 1 builds `established` and
 * replaces this body (and the call in keyLadderPicks' `ready`); tests/topTiers.test.ts "Harris prerequisite: current
 * approximation" pins the behaviour now, so update that test with the switch.
 */
export function prereqEstablished(fams: FamilyDef[], root: number, p: Prereq, items: Record<string, ItemState>): boolean {
  const l = fams.find((f) => f.id === p.fam)?.levels.find((x) => x.id === p.id);
  if (!l) return true;
  const specs = p.pick ? l.specs.filter(p.pick) : l.specs;
  return rungNeed({ ...l, specs, keys: [root] }, items).s === 2;
}

/**
 * AUDIT-KEY-SESSION-FLOW #5 (owner 2026-11-29: "first any ii–V–I should be OK, then start refining inversions, then
 * slash chords"): the key session's harmony flow on the piano - k-cadlib-27 (ii–V–I with root-position triads) →
 * k-cadlib-28 (ii7–V7–Imaj7 in root position) → k-cadlib-29 (both in inversions, voice-led) → every other cadence rung
 * (shells, guide tones, rootless A / B, drop 2 / 3, quartal, Barron …) and the classical I–IV–I6/4–V7–I (its 6/4 is a
 * slash chord, its V a 7th: after I–IV–V–I or the plain triads). On the guitar: g-cadlib-11 (root-position triads) →
 * g-cadlib-12 (root-position 7th grips) → the shells (g-jazz-1, g-cadlib 1–3) → g-cadlib-13 (triads and drop 2 in
 * inversions) → the drop 2 / drop 3 / rootless levels (g-cadlib 4–10). Returns the rungs any one of which must be established first; null = no
 * prerequisite (the flow's entry, or not a cadence rung).
 */
export function cadPrereqOf(inst: LadderInst, r: Pick<LadderRung, 'fam' | 'id'>, group: 'major' | 'minor'): Prereq[] | null {
  if (familyStored(r.fam) !== inst) return null;
  const minor = group === 'minor';
  // each pick carries its pattern (`src`): the matrix's prerequisite memo tells the picks apart by it
  const k = (re: RegExp) => Object.assign((sp: LevelDef['specs'][number]) => re.test(String((sp as { kind: string }).kind)), { src: re.source });
  const tri = minor ? /set:iivi-m-triads~/ : /set:iivi-triads~/;
  const sev = minor ? /set:iivi-m-sevenths~/ : /set:iivi-sevenths~/;
  if (r.fam === 'g-cadlib' || r.fam === 'g-jazz') {
    // the flow on the neck, in the standard jazz-guitar order (shells before the drop 2 inversions): g-cadlib-11
    // (root-position triads) → 12 (root-position 7th grips) → the shells (g-jazz-1's ii–V–I shells, g-cadlib 1–3) →
    // 13 (triads and drop 2 in inversions) → the 4-note inversion voicings (drop 2, drop 3, rootless: g-cadlib 4–10)
    const all = minor ? /set:iivi-m-/ : /set:iivi-(triads|sevenths)~/;
    const grips: Prereq = { fam: 'g-cadlib', id: 'g-cadlib-12', pick: k(sev) };
    if (r.id === 'g-cadlib-11') return null;
    if (r.id === 'g-cadlib-12') return [{ fam: 'g-cadlib', id: 'g-cadlib-11', pick: k(tri) }];
    // the shells: g-jazz-1 (its ii–V–I shells; the major row's rung) or, for either row, the library's shells on this
    // row's ii–V–I (g-cadlib-1)
    if (r.id === 'g-cadlib-13') return [{ fam: 'g-jazz', id: 'g-jazz-1', pick: k(/^shells$/) }, { fam: 'g-cadlib', id: 'g-cadlib-1', pick: k(minor ? /^cad~m-ii-v-i~/ : /^cad~ii-v-i~/) }];
    if (r.id === 'g-jazz-1') return [grips];
    if (r.fam === 'g-cadlib') {
      // the level number of a g-cadlib level id (g-cadlib-<n>), else null
      const tail = r.id.startsWith(`${r.fam}-`) ? r.id.slice(r.fam.length + 1) : '';
      const lv = /^\d+$/.test(tail) ? Number(tail) : null;
      // the shell levels (g-cadlib 1–3) wait for the grips; the drop 2 / drop 3 / rootless levels for the inversions
      return lv !== null && lv <= 3 ? [grips] : [{ fam: 'g-cadlib', id: 'g-cadlib-13', pick: k(all) }];
    }
    return null;
  }
  if (r.fam === 'k-cadlib') {
    if (r.id === 'k-cadlib-27') return null;
    if (r.id === 'k-cadlib-28') return [{ fam: 'k-cadlib', id: 'k-cadlib-27', pick: k(tri) }];
    if (r.id === 'k-cadlib-29') return [{ fam: 'k-cadlib', id: 'k-cadlib-28', pick: k(sev) }];
    return [{ fam: 'k-cadlib', id: 'k-cadlib-29', pick: k(minor ? /set:iivi-m-/ : /set:iivi-(triads|sevenths)~/) }];
  }
  if (r.id === 'cadences-2') return [{ fam: 'cadences', id: 'cadences-1' }, { fam: 'k-cadlib', id: 'k-cadlib-27', pick: k(tri) }];
  return null;
}
/** Other keys a prerequisite established in counts for a new key (the placement is real: measured clean at target there). */
export const CAD_TRANSFER_KEYS = 2;
/** A cadence prerequisite is met: established in this key, or in CAD_TRANSFER_KEYS other keys (never by tier alone). */
export function cadPrereqMet(fams: FamilyDef[], root: number, ps: Prereq[], items: Record<string, ItemState>, memo?: PrereqMemo): boolean {
  return ps.some((p) => {
    // nothing of the family played clean anywhere: no key can have it established (skips 12 rung builds)
    if (!Object.values(items).some((x) => x.cleanBpm > 0 && x.itemId.startsWith(`${p.fam}:`))) return false;
    if (established(fams, root, p, items, memo)) return true;
    let n = 0;
    for (let k = 0; k < 12 && n < CAD_TRANSFER_KEYS; k++) if (k !== root % 12 && established(fams, k, p, items, memo)) n++;
    return n >= CAD_TRANSFER_KEYS;
  });
}

/** A memo of prerequisite checks for one item snapshot (prereqEstablished by key + prerequisite). */
export type PrereqMemo = Map<string, boolean>;
const prereqKey = (root: number, p: Prereq): string => `${root % 12}|${p.fam}|${p.id}|${p.pick ? ((p.pick as { src?: string }).src ?? p.pick.toString()) : ''}`;
const established = (fams: FamilyDef[], root: number, p: Prereq, items: Record<string, ItemState>, memo?: PrereqMemo): boolean => {
  if (!memo) return prereqEstablished(fams, root, p, items);
  const k = prereqKey(root, p);
  let v = memo.get(k);
  if (v === undefined) memo.set(k, (v = prereqEstablished(fams, root, p, items)));
  return v;
};

/** The registered selectors that ask through `rungReady` (PM §15.4). */
export type KeySelector = 'key.matrix' | 'key.session' | 'today.tech' | 'review.dueClosed' | 'strengthen' | 'key.week' | 'today.week' | 'key.tab';

/**
 * The offer learner of one item snapshot (PM §15.2, C11): built once per (items, catalogue) and shared by every selector
 * that asks the gate about drills — the key matrix, the key session, strengthen, the hub, the coach, the key tabs. The
 * keyed "closed in this key" test reads the per-snapshot closed index (C13: no gate check scans the items list); a level
 * asked without a key meets an unpicked edge also by its own closing rule (`levelDone`, C28). No tier ceiling here (drill
 * levels keep their family floors until OG-2b, §15.5); `available` is the catalogue itself (an edge whose sources are all
 * outside this learner's catalogue is void).
 */
/** The catalogue's levels by id (one map per catalogue array). */
const LEVEL_IX = new WeakMap<FamilyDef[], Map<string, LevelDef>>();
function levelIndexOf(fams: FamilyDef[]): Map<string, LevelDef> {
  let m = LEVEL_IX.get(fams);
  if (!m) {
    m = new Map();
    for (const f of fams) for (const l of f.levels) if (!m.has(l.id)) m.set(l.id, l);
    LEVEL_IX.set(fams, m);
  }
  return m;
}
/** perf (keyMatrix warm): is a node in this catalogue (keyLearner's `available`), per catalogue array and node. */
const IN_CATALOGUE = new WeakMap<FamilyDef[], Map<string, boolean>>();
function inCatalogue(fams: FamilyDef[], node: string): boolean {
  let m = IN_CATALOGUE.get(fams);
  if (!m) IN_CATALOGUE.set(fams, (m = new Map()));
  let v = m.get(node);
  if (v === undefined) m.set(node, (v = !node.startsWith('tech:') || levelIndexOf(fams).has(node.slice(5))));
  return v;
}
/** A source level's item ids by key (its pick's specs only): catalogue data, cached once per level and pick. */
const SRC_IDS = new Map<string, Map<number, string[]>>();
function srcIdsByKey(l: LevelDef, pick?: string): Map<number, string[]> {
  const ck = `${l.id}|${pick ?? ''}`;
  let m = SRC_IDS.get(ck);
  if (!m) {
    m = new Map();
    l.specs.forEach((sp, k) => {
      if (pick && !pickMatches(pick, sp as { kind?: string; option?: number })) return;
      for (const d of specDrills(l, k, 'fifths-up')) {
        const key = ((d.spec.key % 12) + 12) % 12;
        m!.set(key, [...(m!.get(key) ?? []), d.itemId]);
      }
    });
    SRC_IDS.set(ck, m);
  }
  return m;
}
/** Drills freeze (cold open): can any item of this level (its pick's specs) hold a clean take? Item ids start with
 *  "family:kind:" (tests/closedIndexHeads.test.ts pins it over the catalogue), so the answer comes from the snapshot's clean
 *  ids alone; a "no" costs no generation (a Harmony step the learner never touched generated 24 drills in one step). */
function anyCleanSpec(l: LevelDef, ix: ReturnType<typeof closedIndexOf>, pick?: string): boolean {
  return l.specs.some((sp) => {
    if (pick && !pickMatches(pick, sp as { kind?: string; option?: number })) return false;
    const s = sp as { family: string; kind?: string };
    const pre = `${s.family}:${s.kind}:`;
    return (ix.cleanByHead.get(`${s.family}:${String(s.kind).split(':')[0]}`) ?? []).some((id) => id.startsWith(pre));
  });
}
/** Owner 2026-12-22: is a step wholly below this learner's placement (the known levels' floors, the session gates' own)?
 *  undefined without a placement. */
export function placedHidden(items: Record<string, ItemState>): ((levelId: string) => boolean) | undefined {
  const floors = placedFloorsOf(knownLevelsFor(items));
  return floors ? (id) => belowPlaced(id, floors) : undefined;
}
const LEARNERS = new WeakMap<object, Map<FamilyDef[], { learner: OfferLearner; floors: ReturnType<typeof placedFloorsOf> }>>();
export function keyLearner(fams: FamilyDef[], inst: LadderInst | 'drums', items: Record<string, ItemState>, opts: { stamp?: boolean } = {}): OfferLearner {
  let byFams = LEARNERS.get(items);
  if (!byFams) LEARNERS.set(items, (byFams = new Map()));
  // (a verdict is kept per learner object: a placement read later — a re-test, the course view built after — is a new one)
  const floors = placedFloorsOf(knownLevelsFor(items));
  const hit = byFams.get(fams);
  if (hit && hit.floors === floors && !opts.stamp) return hit.learner;
  const ix = closedIndexOf(items);
  const m: PrereqMemo = ix.closed;
  const levelOf = (node: string): LevelDef | undefined => levelIndexOf(fams).get(node.replace(/^tech:/, ''));
  const learner: OfferLearner = {
    course: storedCourse(inst),
    areas: {},
    items,
    ticked: new Set(),
    available: (n) => inCatalogue(fams, n),
    memo: opts.stamp ? new Map(m) : m,
    tierOf: () => 0,
    areaOf: () => '',
    famOrder: (fam) => fams.findIndex((f) => f.id === fam),
    // a cheap "no" first (C13): a key where some item of the source (its pick) has no clean take cannot be closed
    closedIn: (k, src) => {
      const l = levelOf(src.id);
      if (l) {
        // a pick whose specs hold no clean item is closed in no key (rungNeed: closed needs a clean take): no generation
        if (!anyCleanSpec(l, ix, src.pick)) return false;
        const ids = srcIdsByKey(l, src.pick).get(((k % 12) + 12) % 12);
        if (ids && ids.some((id) => !((items[id]?.cleanBpm ?? 0) > 0))) return false;
      }
      return established(fams, k, { fam: src.fam, id: src.id, ...(src.pick ? { pick: Object.assign((sp: LevelDef['specs'][number]) => pickMatches(src.pick!, sp as { kind?: string; option?: number }), { src: src.pick }) } : {}) }, items, m);
    },
    touched: (fam) => ix.cleanFams.has(fam),
    cleanTake: (node) => {
      const k = `clean|${node}`;
      let v = m.get(k);
      if (v === undefined) {
        const l = levelOf(node);
        v = !!l && ix.cleanFams.has(node.replace(/^tech:/, '').replace(/-\d+$/, '')) && anyCleanSpec(l, ix) && [...srcIdsByKey(l).values()].some((ids) => ids.some((id) => (items[id]?.cleanBpm ?? 0) > 0));
        m.set(k, v);
      }
      return v;
    },
    // (a family with no clean take answers at once: a level's ids in 12 keys are generated only for a played family)
    cleanIn: (node, key) => {
      const l = levelOf(node);
      return !!l && ix.cleanFams.has(node.replace(/^tech:/, '').replace(/-\d+$/, '')) && anyCleanSpec(l, ix) && (srcIdsByKey(l).get(((key % 12) + 12) % 12) ?? []).some((id) => (items[id]?.cleanBpm ?? 0) > 0);
    },
    cleanKeys: (node) => {
      const l = levelOf(node);
      if (!l || !ix.cleanFams.has(node.replace(/^tech:/, '').replace(/-\d+$/, '')) || !anyCleanSpec(l, ix)) return 0;
      return [...srcIdsByKey(l).values()].filter((ids) => ids.some((id) => (items[id]?.cleanBpm ?? 0) > 0)).length;
    },
    levelDone: (node) => {
      const k = `done|${node}`;
      let v = m.get(k);
      if (v === undefined) {
        const l = levelOf(node);
        m.set(k, (v = !!l && ix.cleanFams.has(node.replace(/^tech:/, '').replace(/-\d+$/, '')) && levelDone(l, items, 'fifths-up')));
      }
      return v;
    },
    // SPEC-CONTENT-PREREQ A.1 (the graph's learner adapter): a step at or below the known level of its sub-area
    knownLevel: (node) => {
      const id = node.replace(/^tech:/, '');
      const sub = STEP_SUB[id];
      const t = sub ? contentTier(id) : null;
      return t !== null && levelKnownBy(knownLevelsFor(items), sub, t) !== null;
    },
    ...(floors ? { hidden: (node: string) => belowPlaced(node.replace(/^tech:/, ''), floors) } : {}),
    ...(opts.stamp ? { stamp: true } : {}),
  };
  if (!opts.stamp) byFams.set(fams, { learner, floors });
  return learner;
}
/**
 * Is a rung of a key ready to be offered (the key session's planner and every key × exercise matrix cell agree): a
 * cadence rung waits for the step before it in the harmony flow (AUDIT-KEY-SESSION-FLOW #5: plain ii–V–I, then
 * inversions, then voicings and substitutions); Harris / HS options wait for their scales (the options left out).
 * Returns the rung's level (its specs narrowed when some options wait), or null when nothing of it is ready yet.
 * `e4` = 'due-closed': the caller decided the cell is closed and due (E4 (i)); it is served whole, only stamped.
 */
export function rungReady(fams: FamilyDef[], root: number, group: 'major' | 'minor', inst: LadderInst, b: { rung: LadderRung; lvl: LevelDef }, items: Record<string, ItemState>, memo?: PrereqMemo, selector: KeySelector = 'key.matrix', e4?: 'due-closed', learner0?: OfferLearner): LevelDef | null {
  // SPEC-PROGRESS-MODEL §15 (OG-1): one caller of the one offer gate — the explicit edges of the graph (the harmony
  // flow, the Harris options, the HS rungs), each met in this key or in 2 other keys (HS: 2 keys, any)
  // the fast "no edge" path: most rungs have no explicit edge (the gate would only confirm them)
  void memo; // the shared learner keeps the per-snapshot memo (closedIndexOf)
  // SPEC-SCALE-SWITCHING §6.1 linkPrereqOf (block K): an item waits for the scales it links — its own one-octave scale
  // at its key-session stage in this key (A-1 / A-2, together A-3) and, for a pair, at least one open partner side (the
  // neighbour's A-2; the fixed distant pairs the partner's A-3). Planner only (Train and the path keep the level open).
  if (b.rung.block === 'K') {
    const hidden = placedHidden(items);
    const specs = b.lvl.specs.filter((sp) => linkReady({ ...(sp as LevelDef['specs'][number]), key: b.lvl.keys[0] as number } as Parameters<typeof linkReady>[0], items, hidden));
    if (!specs.length) return null;
    if (specs.length !== b.lvl.specs.length) b = { ...b, lvl: { ...b.lvl, specs } };
  }
  if (!hasEdgesInto(`tech:${b.rung.id}`) && !stamping(learner0 ?? {})) return b.lvl;
  const learner = learner0 ?? keyLearner(fams, inst, items);
  const base = { kind: 'rung' as const, inst, fam: b.rung.fam, levelId: b.rung.id, root, group, ...(b.rung.tag ? { tag: b.rung.tag } : {}) };
  if (e4) {
    if (stamping(learner)) canOffer(base, learner, { selector, mode: 'retained', e4, course: learner.course, day: '' });
    return b.lvl;
  }
  return offerSpecs(b.lvl, base, learner, { selector, mode: 'plan', course: learner.course, day: '' });
}

// ───────────────────────────── the week, the rung just passed, the ceilings (SPEC-KEY-SESSION §1c, §2, §3) ─────────────────────────────

/** §3: by the end of the week every rung open at the player's tier has been visited at least this many times. */
export const WEEK_VISITS = 2;
const rungDrills = (l: LevelDef): Drill[] => l.specs.flatMap((_, k) => specDrills(l, k, 'fifths-up'));
/** The local day ('YYYY-MM-DD') of a time. */
const localDay = (now: number | string = Date.now()): string => {
  const d = new Date(typeof now === 'number' ? now : Date.parse(now));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** §3: the days of this week (Monday weeks, weekOf) the rung was played in this key — clean days and the last take's day. */
export function rungWeekVisits(l: LevelDef, items: Record<string, ItemState>, now: number | string = Date.now()): number {
  const wk = weekOf(now);
  const days = new Set<string>();
  for (const d of rungDrills(l)) {
    const st = items[d.itemId];
    if (!st || !st.takes) continue;
    for (const at of [...(st.history ?? []).map((h) => h.at), st.last]) if (at && weekOf(at) === wk) days.add(localDayOf(at));
  }
  return days.size;
}

export interface WeekCoverage {
  /** Rungs open at the tier in this key (the warm-up and the style block's rest tier left out). */
  open: number;
  /** Visited at least WEEK_VISITS times this week. */
  done: number;
  /** The rungs still short of WEEK_VISITS, in teaching order, with their visits so far. */
  short: { rung: LadderRung; lvl: LevelDef; visits: number }[];
}

/** §3 the week: how many of the key's open rungs were visited twice this week, and which are short. */
export function keyWeekCoverage(fams: FamilyDef[], root: number, group: 'major' | 'minor', tier: number, items: Record<string, ItemState>, opts: Parameters<typeof openKeyRungs>[4] = {}, now: number | string = Date.now()): WeekCoverage {
  // C24 (PM §15.4 key.week): only the rungs the gate keeps (the session can never serve a waiting cadence rung)
  const inst = opts.instrument ?? 'piano';
  const gated = openKeyRungs(fams, root, group, tier, opts).built.flatMap((b) => {
    // (an untouched rung below the placement is never served: it is no debt of the week)
    if (b.below && rungNeed(b.lvl, items).s === 0) return [];
    if (b.warm) return [b];
    const lvl = rungReady(fams, root, group, inst, b, items, undefined, 'key.week');
    return lvl ? [lvl === b.lvl ? b : { ...b, lvl }] : [];
  });
  return coverageOf(gated, items, now);
}
function coverageOf(built: BuiltRung[], items: Record<string, ItemState>, now: number | string): WeekCoverage {
  const rows = built.filter((b) => b.rung.block !== 'H' || b.rung.tier !== 'exposure').map((b) => ({ rung: b.rung, lvl: b.lvl, visits: rungWeekVisits(b.lvl, items, now) }));
  return { open: rows.length, done: rows.filter((r) => r.visits >= WEEK_VISITS).length, short: rows.filter((r) => r.visits < WEEK_VISITS) };
}

/**
 * §1c "the rung that was just passed is not picked again": its every item reached its target tempo (or its ceiling for
 * now, the limit rule) and its last take was today. The coach moved on from it; the next session takes another rung.
 */
export function justPassed(l: LevelDef, items: Record<string, ItemState>, day: string = localDay()): boolean {
  const ds = rungDrills(l);
  if (!ds.length) return false;
  let last = '';
  for (const d of ds) {
    const st = items[d.itemId];
    if (!st || !st.takes) return false;
    if ((st.cleanBpm ?? 0) < itemTargetBpm(d) - 0.5 && !coolingDown(st, day)) return false;
    if (st.last > last) last = st.last;
  }
  return localDay(last) === day;
}

export interface RungCeiling {
  /** The rung's source level id (as the matrix cell's rung). */
  rung: string;
  title: { en: string; he: string };
  /** The ceiling for now (♩): the lowest among the rung's items at their limit. */
  bpm: number;
  /** That item's target tempo (♩). */
  target: number;
}

/**
 * §1c / §2: the key page shows each rung's ceiling — where the coach's limit rule stopped the climb in this key (the
 * best clean tempo saved as "a ceiling for now", BUILD-PLAN §0.2), until a faster clean take beats it. Teaching order.
 */
export function keyCeilings(fams: FamilyDef[], root: number, group: 'major' | 'minor', tier: number, items: Record<string, ItemState>, opts: Parameters<typeof openKeyRungs>[4] = {}): RungCeiling[] {
  const { warm, built } = openKeyRungs(fams, root, group, tier, opts);
  const out: RungCeiling[] = [];
  for (const { rung, lvl } of [...(warm ? [{ rung: null, lvl: warm }] : []), ...built.filter((b) => !b.warm).map((b) => ({ rung: b.rung as LadderRung | null, lvl: b.lvl }))]) {
    let best: RungCeiling | null = null;
    for (const d of rungDrills(lvl)) {
      const st = items[d.itemId];
      const c = st?.ceiling;
      if (!st || !c || (st.cleanBpm ?? 0) > c.bpm + 0.5) continue;
      if (!best || c.bpm < best.bpm) best = { rung: rung ? rungIdOf(rung) : lvl.id.replace(`key-${root}-`, ''), title: lvl.title, bpm: c.bpm, target: itemTargetBpm(d) };
    }
    if (best) out.push(best);
  }
  return out;
}

export type KeyLadderOpts = {
  jazz?: boolean;
  rungs?: number;
  licks?: Lick[];
  instrument?: LadderInst;
  /** SPEC-WORKOUT-SUBAREA §8: the course's track record (block H's ranks, the sub-area windows' tracks). */
  tracks?: CourseTracks;
  /** The time now (the week's visits, "just passed" today); default now. */
  now?: number | string;
  /** B3 (SPEC-PRACTICE-BY-SUBAREA §3.3), piano: the learner's gate level per sub-area (practice/subGate.ts). */
  gates?: SubGates;
  /** B3 §3.4: the key rounds' starts (DrillSettings.keyRound, practice/keyRound.ts); absent = no round open yet. */
  keyRound?: KeyRoundMap;
  /** Lead rotation (owner 2026-12-12): the last session's lead per key (DrillSettings.keyLead). */
  keyLead?: KeyLeadMap;
  /** Build item 6: the improvisation closers played before this session (DrillSettings.keyCloser.n): every third is
   *  the unseen stage (improv/closer.ts). */
  closerN?: number;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: the unconfirmed ("Not yet checked") steps → how many unconfirmed steps a clean take
   *  of each confirms (practice/unconfirmedOf.ts); their visits carry `confirm` for the one selector. */
  unconfirmed?: ReadonlyMap<string, number>;
};

export function keyLadder(fams: FamilyDef[], root: number, group: FacetGroup, tier: number, items: Record<string, ItemState> = {}, opts: KeyLadderOpts = {}): FamilyDef | null {
  const p = keyLadderPicks(fams, root, group, tier, items, opts);
  if (!p) return null;
  const { warm, chosenR } = p;
  const chosen = chosenR.map((x) => x.lvl);
  const steps: LevelDef[] = [];
  if (warm) steps.push(warm);
  steps.push(...chosen);
  // a closing visit to the first harmonised rung: it starts just under the best clean tempo just reached
  const back = chosenR.find((x) => x.rung.block === 'S' && !x.rung.mode)?.lvl;
  if (back) steps.push({ ...back, id: `${back.id}-again`, title: { en: `${back.title.en}: again, from your best tempo`, he: `${back.title.he}: שוב, מהטמפו הכי טוב שלך` } });
  steps.forEach((l, k) => (l.level = k + 1));
  if (steps.length < 2) return null;
  return { id: 'scales' as FamilyDef['id'], title: { en: 'Practice in the key', he: 'תרגול בסולם' }, levels: steps };
}

/** A gated rung of the key with its group (B3: its sub-area on the piano, its block elsewhere). */
/** `base`: the rung the need ranking alone would have picked, when the owed-hand tie-break swapped another equally needy one
 *  in — the key round (stages.ts) orders and slots the sub-area by it, so the round's promise never moves. */
export type KeyPick = { i: number; rung: LadderRung; lvl: LevelDef; sub: string; base?: { rung: LadderRung; lvl: LevelDef }; unlock?: true };

/**
 * BYKEY-AUDIT P5 (owner wish 2026-12-18): the Harmony steps that open the Comping / Solo sub-areas the key session offers
 * nothing in. A sub-area whose built rungs are ALL closed by an unmet Harmony prerequisite (offer/needsEdges.ts; the edge
 * is met as known.ts's step rule says: a clean take, its level closing, or the placed / practice level of its sub-area) names, for its lowest closed rung, the first-taught Harmony
 * step not yet met; the session adds that step as a rung and steers to it, so the sub-area opens within a round instead of
 * waiting for a learner to wander into the step. One shared rule for every sub-area; the sub-area opens at once when the
 * step has a clean take, and the step leaves the ladder by itself.
 */
function unlockStepsOf(built: readonly BuiltRung[], gated: readonly BuiltRung[], fams: FamilyDef[], items: Record<string, ItemState>): string[] {
  const open = new Set(gated.map((b) => b.lvl.id));
  const bySub = new Map<string, BuiltRung[]>();
  for (const b of built) if (!b.warm && b.rung.block !== 'R' && b.rung.block !== 'G') (bySub.get(rungSubOf(b.rung)) ?? bySub.set(rungSubOf(b.rung), []).get(rungSubOf(b.rung))!).push(b);
  // the one step rule (known.ts): the placed / practice level of its sub-area (the adapter), a clean take, its level closed
  const learner = keyLearner(fams, 'piano', items);
  const met = (s: string): boolean => !!learner.knownLevel?.(`tech:${s}`) || !!learner.cleanTake?.(`tech:${s}`) || !!learner.levelDone?.(`tech:${s}`);
  const out: string[] = [];
  for (const bs of bySub.values()) {
    if (bs.some((b) => open.has(b.lvl.id))) continue;
    for (const b of [...bs].sort((x, y) => rungLevelOf(x.rung) - rungLevelOf(y.rung))) {
      const u = harmonyNeedsOf(b.rung.id).filter((s) => !met(s)).sort((a, c) => (contentTier(a) ?? 9) - (contentTier(c) ?? 9))[0];
      if (u) {
        if (!out.includes(u)) out.push(u);
        break;
      }
    }
  }
  return out;
}

/**
 * The key ladder's picks (keyLadder's rungs before they are laid out): the warm-up scale and the chosen rungs, in
 * teaching order. B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): ONE candidate per sub-area — the one it needs most (never played
 * at this level, then the focus styles, then short of this week's visits, the lowest share of its target, the longest
 * since played) — plus the spine (the harmonised 3rds, triads and 7ths: every session). No block quotas: which
 * sub-areas a session plays is the coach's set (keyCoach keySelect, by need and the key round's coverage term).
 * `all` = every gated rung (the round reads which sub-areas are open in the key).
 */
export function keyLadderPicks(fams: FamilyDef[], root: number, group: FacetGroup, tier: number, items: Record<string, ItemState> = {}, opts: KeyLadderOpts = {}): { warm: LevelDef | null; chosenR: KeyPick[]; all: KeyPick[]; more: KeyPick[] } | null {
  if (group !== 'major' && group !== 'minor') return null;
  let { warm, built } = openKeyRungs(fams, root, group, tier, { ...opts, items });
  const now = opts.now ?? Date.now();
  const day = localDay(now);
  const score = (l: LevelDef) => rungNeed(l, items);
  // block H in a key session: the record's styles only (styleRungs), the first track's before the others'
  const tierRank = (r: LadderRung) => (r.block !== 'H' || r.tier !== 'also' ? 0 : 1);
  // §3: among the rungs played below their target, those not yet visited twice this week come first
  const weekShort = (l: LevelDef, s: number) => (s === 1 && rungWeekVisits(l, items, now) >= WEEK_VISITS ? 1 : 0);
  // the warm-up's own cell is played as the warm-up (not twice); Harris options wait for their scale (never a lock)
  const inst = opts.instrument ?? 'piano';
  const memo: PrereqMemo = new Map();
  const ready = (b: BuiltRung): BuiltRung | null => {
    // C11: the key session's verdicts are stamped under its own selector id
    const lvl = rungReady(fams, root, group, inst, b, items, memo, 'key.session');
    return lvl === b.lvl ? b : lvl ? { ...b, lvl } : null;
  };
  // C24: the gated set only — the week's coverage counts what the session can serve, or a week can never complete
  const gatedOf = (bs: readonly BuiltRung[]) => bs.map((b) => (b.warm ? b : ready(b))).filter((b): b is BuiltRung => !!b);
  let gated = gatedOf(built);
  const piano = opensBySubArea(inst);
  // P5: a sub-area closed whole by an unmet Harmony prerequisite steers the session to the step that opens it
  if (piano) {
    const unlockIds = unlockStepsOf(built, gated, fams, items);
    if (unlockIds.length) {
      ({ warm, built } = openKeyRungs(fams, root, group, tier, { ...opts, items, unlockIds }));
      gated = gatedOf(built);
    }
  }
  const all = gated
    .filter((b) => !b.warm)
    .filter((b) => b.rung.block !== 'H' || b.rung.tier !== 'exposure')
    .map((b) => ({ ...b, sub: rungSubOf(b.rung), sc: score(b.lvl) }))
    .map((b) => ({ ...b, wk: weekShort(b.lvl, b.sc.s) }));
  const spine = (r: LadderRung) => r.block === 'S' && !r.mode;
  // §3 enforced (keyWeekCoverage): every open rung twice a week — inside a sub-area, a rung short of WEEK_VISITS whose
  // sub-area owes more visits than the days left this week goes first (the most short first)
  const cov = coverageOf(gated, items, now);
  const visits = new Map(cov.short.map((x) => [x.lvl.id, x.visits]));
  const utcDay = new Date(typeof now === 'number' ? now : Date.parse(now)).toISOString().slice(0, 10);
  const dow = daysBetween(weekStartOf(utcDay), utcDay);
  const daysLeft = 7 - dow;
  const owed: Record<string, number> = {};
  for (const x of all) if (visits.has(x.lvl.id)) owed[x.sub] = (owed[x.sub] ?? 0) + (WEEK_VISITS - visits.get(x.lvl.id)!);
  const urgent = (b: { lvl: LevelDef; sub: string }) => (visits.has(b.lvl.id) && (owed[b.sub] ?? 0) >= daysLeft ? 0 : 1);
  const owes = (b: { lvl: LevelDef }) => (visits.has(b.lvl.id) ? visits.get(b.lvl.id)! : WEEK_VISITS);
  // §1c: the rung just passed today is not picked again (unless nothing else is open); B3 §3.3 the review floor: a rung
  // at its target in this key below its sub-area's gate − 2 is not reviewed any more (unless nothing else is left)
  const fresh = all.filter((b) => !justPassed(b.lvl, items, day) && !(piano && b.sc.s === 2 && belowReview(b.rung, tier, opts.gates, opts.tracks)));
  // block G, the player's lick pool (SPEC-DAILY-WORKOUT §6, language in the key): at equal need the player's own
  // chosen licks go before the catalogue's licks of Improvisation · vocabulary (one candidate per sub-area, B3), so the
  // pool never starves behind the k-keylick ladder
  const poolRank = (r: LadderRung) => (r.block === 'G' ? 0 : 1);
  const unlockRank = (r: LadderRung) => (r.unlock ? 0 : 1);
  const ranked = (fresh.length ? fresh : all).sort((a, b) => unlockRank(a.rung) - unlockRank(b.rung) || a.sc.s - b.sc.s || tierRank(a.rung) - tierRank(b.rung) || poolRank(a.rung) - poolRank(b.rung) || a.wk - b.wk || a.sc.share - b.sc.share || a.sc.last.localeCompare(b.sc.last) || a.i - b.i);
  const bySub = new Map<string, typeof ranked>();
  for (const x of ranked) if (!spine(x.rung)) bySub.set(x.sub, [...(bySub.get(x.sub) ?? []), x]);
  const picked: typeof ranked = ranked.filter((x) => spine(x.rung));
  const second: typeof ranked = [];
  // Owner rule (hand-split-axis, 2026-12-13 G-flat session): a sub-area serves each hand, the left hand alone too. Among
  // candidates equally in need (the same state, focus, pool and week standing) the one that serves the sub-area's owed
  // hand goes first — the hand (R / L / both) the sub-area's rungs offer with the fewest takes in this key (a tie: the
  // left hand, then the right). One shared selector, never per sub-area (the arpeggios, sight-reading, vocabulary, …).
  const handTakes = new Map<string, Map<string, number>>();
  for (const x of all) {
    const m = handTakes.get(x.sub) ?? handTakes.set(x.sub, new Map()).get(x.sub)!;
    for (const [h, n] of rungHandTakes(x.lvl, items)) m.set(h, (m.get(h) ?? 0) + n);
  }
  const handDebt = (b: { lvl: LevelDef; sub: string }): number => {
    const m = handTakes.get(b.sub);
    const hs = [...rungHandTakes(b.lvl, items).keys()];
    return m && hs.length ? Math.min(...hs.map((h) => (m.get(h) ?? 0))) : 0;
  };
  // (a tie in the sense of `ranked`'s own keys — state, focus, pool, week standing, share of target, last played — so the
  // candidate swapped in has the need the coach and the key round already read for the sub-area: the round's promise, which
  // sub-areas a session serves, never moves; this only chooses among rungs equally in need)
  const needKey = (b: (typeof ranked)[number]) => [b.sc.s, tierRank(b.rung), poolRank(b.rung), b.wk, b.sc.share];
  const sameFirst = (p: (typeof ranked)[number], q: (typeof ranked)[number]) => needKey(p).reduce((d, v, i) => d || v - needKey(q)[i], 0) || p.sc.last.localeCompare(q.sc.last);
  const swapped = new Map<(typeof ranked)[number], (typeof ranked)[number]>();
  for (const xs of bySub.values()) {
    const pool = xs.map((x, k) => ({ x, k }));
    const ahead = (p: { x: (typeof ranked)[number]; k: number }, q: typeof p) => urgent(p.x) - urgent(q.x) || (urgent(p.x) === 0 ? owes(p.x) - owes(q.x) : 0) || sameFirst(p.x, q.x);
    const base = [...pool].sort((p, q) => ahead(p, q) || p.k - q.k)[0];
    pool.sort((p, q) => ahead(p, q) || handDebt(p.x) - handDebt(q.x) || p.k - q.k);
    picked.push(pool[0].x);
    if (pool[0].x !== base.x) swapped.set(pool[0].x, base.x);
    if (pool[1]) second.push(pool[1].x);
  }
  // (a swapped-in candidate keeps the place, the standing and the need of the one it replaces)
  const strip = (x: (typeof ranked)[number]): KeyPick => {
    const b = swapped.get(x);
    const u = x.rung.unlock ? { unlock: true as const } : {};
    return b ? { i: b.i, rung: x.rung, lvl: x.lvl, sub: x.sub, base: { rung: b.rung, lvl: b.lvl }, ...u } : { i: x.i, rung: x.rung, lvl: x.lvl, sub: x.sub, ...u };
  };
  // the neediest sub-areas first when the caller cuts (`rungs`), then back in teaching order; §3 enforced across the
  // sub-areas too: a candidate whose sub-area owes more week visits than days are left goes before the rest (late in the
  // week a short rung takes the slot over a rung already visited twice — no open rung unvisited all week)
  const byNeed = picked.map((x) => ({ x, r: ranked.indexOf(swapped.get(x) ?? x), u: urgent(swapped.get(x) ?? x) })).sort((a, b) => a.u - b.u || a.r - b.r).map((y) => y.x);
  const chosenR = byNeed.slice(0, opts.rungs ?? 99).sort((a, b) => (swapped.get(a) ?? a).i - (swapped.get(b) ?? b).i).map(strip);
  // B3: each sub-area's next candidate, for a session longer than one visit per sub-area (SPEC-KEY-SESSION-2 B1)
  const more = opts.rungs !== undefined ? [] : second.sort((a, b) => a.i - b.i).map(strip);
  return { warm, chosenR, all: [...all].sort((a, b) => a.i - b.i).map(strip), more };
}
