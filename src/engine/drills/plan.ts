// Technique drills: where the player is in each family, and which drills are candidates for Today / the workout
// block / the path's drill steps. Pure.

import { sharedSig, type ExerciseSig } from './exerciseSig';
import type { CustomDrill, Drill, DrillSettings, FamilyId, ItemState } from './types';
import { catalog, generate, keysInOrder, type FamilyDef, type LevelDef } from './generate';
import { customIncluded, customKeys, customToDrill } from './custom';
import { drillKeyOf, PASS_TAKES, todaysItems, type TodayItem } from './ladder';
import { wasPlayed } from './played';
import { MEASURE_TAKES } from './measure';
import { micUnmeasurable } from './analyze';
import { targetBpmOf } from './targetTempo';
import { FRETLESS_LEVELS } from './bassNiche2';
import { guitarCatalog, type GuitarFamilyDef } from './guitar';
import { tuningById } from '../fretboard';
import type { DrumFamilyDef } from './drums';
import { kitLevels } from '../drumAcoustic';
import { lickSpecDrill } from './lickRungs';
import { focusRank, keyMastery, type SkillKeys } from '../analysis/keyMastery';
import { BOUNDARY_DEFAULTS, familyPrefixIs } from '../registry/owner';
import { itemPassIn, passTwins, twinStates } from '../practice/passUnion';
import { stagedAsCatalogue } from '../practice/stageAlias';

type Instrument = NonNullable<DrillSettings['instrument']>;
const CAT = catalog();
const GCAT = guitarCatalog();
/** The catalogue of an instrument (default piano). */
export const families = (instrument: Instrument = BOUNDARY_DEFAULTS.instrumentDefault): FamilyDef[] => (instrument === 'piano' ? CAT : GCAT.filter((f) => f.instruments.includes(instrument)));
export const familyById = (id: FamilyId): FamilyDef | undefined => CAT.find((f) => f.id === id) ?? GCAT.find((f) => f.id === id);

/** What the hub filters by: the instrument, the guitar style (genre); bass: the bass tuning. */
export type ShowSettings = Partial<Pick<DrillSettings, 'instrument' | 'guitarStyle' | 'pianoMicOnly' | 'bassTrack' | 'guitarAddOns'>> & { bassTuning?: string; /** Drums by microphone: a practice pad (single-surface levels, DRUMS_CURRICULUM §3.8) or an acoustic kit (those + basic grooves). */ drumMic?: DrumMic };
/** The drums setup for the level filters (drumKit.drumMicOf): false / undefined = MIDI; true = a practice pad (old callers). */
export type DrumMic = boolean | 'pad' | 'acoustic';

/** Levels written for a low B string (B13): on a bass without one (lowest open string above B0) they are hidden (N10). */
export const LOW_B_LEVELS = ['b-walk-17', 'b-styles-14'];
/** The bass tuning has a low B (B0 = 23; the default 4-string E1 = 28 and drop D's D1 = 26 don't). */
export const hasLowB = (bassTuning?: string): boolean => {
  const tu = tuningById(bassTuning ?? 'bass');
  return tu.instrument === 'bass' && Math.min(...tu.open) <= 24;
};
/** Levels written for six strings (0.66: three notes per string across the neck): only on a 6-string bass. */
export const SIX_STRING_LEVELS = ['b-scale-11'];
/** The bass tuning has six strings. */
export const isSixString = (bassTuning?: string): boolean => {
  const tu = tuningById(bassTuning ?? 'bass');
  return tu.instrument === 'bass' && tu.open.length >= 6;
};
/** Level ids hidden on this bass tuning (path and hub). */
/** The old one-chorus standards levels, replaced by the standards ladder (b-std; owner 2026-11-11). Their ids and
 * progress stay; they are never shown. */
export const RETIRED_BASS_LEVELS = ['b-walk-11', 'b-walk-13', 'b-walk-14', 'b-walk-18'];
export const hiddenBassLevels = (bassTuning?: string): string[] => [...RETIRED_BASS_LEVELS, ...(hasLowB(bassTuning) ? [] : LOW_B_LEVELS), ...(isSixString(bassTuning) ? [] : SIX_STRING_LEVELS), ...(isFretlessBass(bassTuning) ? [] : FRETLESS_LEVELS)];
/** BASS_NICHE_PLAN P4: the fretless-intonation level shows only on a fretless bass or an upright (unfretted tunings). */
export const isFretlessBass = (bassTuning?: string): boolean => {
  const tu = tuningById(bassTuning ?? 'bass');
  return tu.instrument === 'bass' && tu.fretted === false;
};

/**
 * The families the player's settings show. Piano (default): every family. Guitar / bass:
 * the families of that instrument whose genres match the guitar style, each with only its matching levels.
 */
let micHiddenCache: string[] | null = null;
/** Piano levels a microphone can't measure (any item whose goal is loudness, release or the pedal — PIANO_AUDIT A2). */
export function pianoMicHiddenLevels(): string[] {
  if (micHiddenCache) return micHiddenCache;
  const out: string[] = [];
  for (const f of CAT)
    for (const l of f.levels) {
      let ds: Drill[] = [];
      try {
        ds = levelDrills(l, 'fifths-up');
      } catch {
        /* a level that can't generate here is not hidden */
      }
      if (ds.some((d) => micUnmeasurable(d).length > 0)) out.push(l.id);
    }
  return (micHiddenCache = out);
}

export function shownFamilies(settings: ShowSettings): FamilyDef[] {
  const inst = settings.instrument ?? 'piano';
  // SPEC-STYLE-FOCUS §2 (owner 2026-11-22, no locks): every family of every style is shown from day one — the old piano
  // setting, guitar add-ons / style and bass track no longer hide anything.
  // 0.67 (owner): "microphone only" hides the MIDI-only levels.
  if (inst === 'piano') {
    const fams = CAT;
    if (!settings.pianoMicOnly) return fams;
    const hidden = pianoMicHiddenLevels();
    return fams.map((f) => ({ ...f, levels: f.levels.filter((l) => !hidden.includes(l.id)) })).filter((f) => f.levels.length > 0);
  }
  // Drums: no genre filter (v1); by microphone a practice pad gets the single-surface levels, an acoustic kit those and the basic grooves.
  if (inst === 'drums') {
    const fams = GCAT.filter((f) => f.instruments.includes('drums'));
    return settings.drumMic ? kitLevels(fams as DrumFamilyDef[], settings.drumMic) : fams;
  }
  // Guitar: the core and every add-on family / level (flamenco, fingerstyle, prog, country …) — no lock.
  if (inst === 'guitar') return GCAT.filter((f) => f.instruments.includes('guitar') && !f.retired);
  const hidden = inst === 'bass' ? hiddenBassLevels(settings.bassTuning) : [];
  // Retired families (the old g-bass starter) keep their ids for progress but are not shown. Bass: every family on
  // both old tracks (jazz and prog); only the tuning hides levels it can't play.
  return GCAT.filter((f) => f.instruments.includes(inst) && !f.retired)
    .map((f): GuitarFamilyDef => ({ ...f, levels: f.levels.filter((l) => !hidden.includes(l.id)) }))
    .filter((f) => f.levels.length > 0);
}

/** Keys of a level in the player's order. */
export function levelKeys(level: LevelDef, order: DrillSettings['keyOrder']): number[] {
  if (Array.isArray(level.keys)) return level.keys;
  return keysInOrder(order, level.keys === 'minor');
}

const genCache = new Map<string, Drill>();
const gen = (spec: Parameters<typeof generate>[0]): Drill => {
  // AUDIT-DEPTH-3 C6: the written solo chorus follows the player's saved plan, so it is never cached.
  if (spec.kind === 'sl-chorus') return generate(spec);
  // Language in the key (block G, phase 4): a lick rung — never cached (the player's own licks can be edited).
  if (spec.family === 'licks') return lickSpecDrill(spec);
  const k = JSON.stringify(spec);
  let d = genCache.get(k);
  if (!d) {
    d = generate(spec);
    genCache.set(k, d);
  }
  return d;
};

/** A drill from its spec through the shared generation cache (the tests' frozen readings reuse generation, which they don't test). */
export const cachedDrill = (spec: Parameters<typeof generate>[0]): Drill => gen(spec);

/** Each item once: a key-free item (guitar natural harmonics) generates the same item in every key of its level. */
const uniq = (ds: Drill[]): Drill[] => {
  const seen = new Set<string>();
  return ds.filter((d) => !seen.has(d.itemId) && !!seen.add(d.itemId));
};

/**
 * Drills perf (2026-12-04): a level's drill lists, kept per level object and key order. The drills hub asks for every
 * level of every family on each render (the level pips, the hub's level, the gate's "done"); each call re-keyed every
 * spec × key through `gen` (a JSON.stringify per drill). A level whose specs `gen` never caches (the written solo
 * chorus, lick rungs) is never kept here either. The kept entry checks the level's `specs` and `keys` are still the
 * same arrays; callers get a copy (the list may be filtered or pushed onto).
 */
type ListMemo = { specs: LevelDef['specs']; keys: LevelDef['keys']; by: Map<string, Drill[]> };
const LEVEL_LISTS = new WeakMap<LevelDef, ListMemo>();
const cachableLevel = (level: LevelDef): boolean => level.specs.every((s) => s.kind !== 'sl-chorus' && s.family !== 'licks');
function levelList(level: LevelDef, k: string, build: () => Drill[]): Drill[] {
  if (!cachableLevel(level)) return build();
  let m = LEVEL_LISTS.get(level);
  if (!m || m.specs !== level.specs || m.keys !== level.keys) LEVEL_LISTS.set(level, (m = { specs: level.specs, keys: level.keys, by: new Map() }));
  let ds = m.by.get(k);
  if (!ds) m.by.set(k, (ds = build()));
  return ds.slice();
}

/**
 * The level's drills, or null when no item of its families was ever played (Load speed 2: then the level is not
 * generated — every item id of a level starts with its spec's family, tests/loadSpeedCaches.test.ts). A level already
 * generated skips the families test (it reads every key of the items map; the drills hub asks it of every level), since
 * a lookup of its items gives the same answer.
 */
function levelDrillsIfPlayed(level: LevelDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder']): Drill[] | null {
  const kept = cachableLevel(level) ? LEVEL_LISTS.get(level) : undefined;
  if (!kept || kept.specs !== level.specs || kept.keys !== level.keys || !kept.by.has(`L|${String(order)}`)) {
    // drills perf (cold open): not even an item of the level's kinds → nothing of it was played, as above
    if (!levelPlayed(level, itemKinds(items))) return null;
  }
  return levelDrills(level, order);
}

/** Is the level's drill list already built (in this key order)? */
export function levelWarm(level: LevelDef, order: DrillSettings['keyOrder']): boolean {
  if (!cachableLevel(level)) return true;
  const kept = LEVEL_LISTS.get(level);
  return !!kept && kept.specs === level.specs && kept.keys === level.keys && kept.by.has(`L|${String(order)}`);
}

/**
 * Idle-time warming (drills perf, cold open): the level's drills as small steps, one generated drill each (the same
 * specs levelDrills and specDrills generate), the last step building its list. Run between frames (ui/idleWork.ts), they
 * leave nothing to generate when the hub or the key matrix asks for the level.
 */
export function levelWarmSteps(level: LevelDef, order: DrillSettings['keyOrder']): (() => void)[] {
  if (levelWarm(level, order)) return [];
  const steps: (() => void)[] = [];
  for (const key of levelKeys(level, order))
    for (const s of level.specs) {
      const { stdKey, ...sp } = s as LevelDef['specs'][number] & { stdKey?: number };
      steps.push(() => void gen({ ...s, key }));
      if (stdKey !== undefined) steps.push(() => void gen({ ...sp, key: (((key - stdKey) % 12) + 12) % 12 }));
    }
  steps.push(() => void levelDrills(level, order));
  return steps;
}

/**
 * specDrills' idle-time warming (drills freeze 2026-12-05: the key matrix's shape read a whole spec through its 12 keys in
 * one step — up to 700 ms on the owner's machine): one generated drill a step, then its target tempo a step, the last
 * step building the list. Nothing when the list is kept.
 */
export function specWarmSteps(level: LevelDef, specIndex: number, order: DrillSettings['keyOrder']): (() => void)[] {
  // never cached: nothing to warm (levelWarm's rule)
  if (!cachableLevel(level)) return [];
  const kept = cachableLevel(level) ? LEVEL_LISTS.get(level) : undefined;
  if (kept && kept.specs === level.specs && kept.keys === level.keys && kept.by.has(`S${specIndex}|${String(order)}`)) return [];
  const { stdKey, ...sp } = level.specs[specIndex] as LevelDef['specs'][number] & { stdKey?: number };
  const keys = levelKeys(level, order).map((key) => (stdKey === undefined ? key : (((key - stdKey) % 12) + 12) % 12));
  return [
    ...keys.map((key) => () => void gen({ ...sp, key })),
    ...keys.map((key) => () => void itemTargetBpm(gen({ ...sp, key }))),
    () => void specDrills(level, specIndex, order),
  ];
}

/** Every drill of a level: key by key, each spec (e.g. RH then LH). */
export function levelDrills(level: LevelDef, order: DrillSettings['keyOrder']): Drill[] {
  return levelList(level, `L|${String(order)}`, () => {
    const out: Drill[] = [];
    for (const key of levelKeys(level, order)) for (const s of level.specs) out.push(gen({ ...s, key }));
    return uniq(out);
  });
}

/** One spec of a level through all its keys. */
export function specDrills(level: LevelDef, specIndex: number, order: DrillSettings['keyOrder']): Drill[] {
  return levelList(level, `S${specIndex}|${String(order)}`, () => {
    // a bass standard as a key rung (RESEARCH-TOP-TIERS §1.5): its key is an offset from the lead sheet, so the rung's
    // row tonic becomes (tonic − std.key) mod 12; the marker never reaches the drill (its item id stays the path's)
    const { stdKey, ...sp } = level.specs[specIndex] as LevelDef['specs'][number] & { stdKey?: number };
    return uniq(levelKeys(level, order).map((key) => gen({ ...sp, key: stdKey === undefined ? key : (((key - stdKey) % 12) + 12) % 12 })));
  });
}

const LEVEL_SIGS = new WeakMap<LevelDef, ExerciseSig | null>();
/** A step's signature for its list row (exerciseSig.ts sharedSig): what its items share, one drill read per kind of item. */
export function levelSig(level: LevelDef, order: DrillSettings['keyOrder']): ExerciseSig | null {
  const kept = LEVEL_SIGS.get(level);
  if (kept !== undefined) return kept;
  const seen = new Set<string>();
  const sigs: (ExerciseSig | undefined)[] = [];
  level.specs.forEach((s, i) => {
    const k = [s.family, s.kind, s.hands, s.part, s.motion, s.octaves, s.articulation, s.swing, s.kind.includes('~') || s.octaves ? '' : (s.option ?? 0) % 16].join('|');
    if (seen.has(k) || seen.size >= 12) return;
    seen.add(k);
    sigs.push(firstSpecDrill(level, i, order)?.sig);
  });
  const sig = sharedSig(sigs);
  LEVEL_SIGS.set(level, sig);
  return sig;
}

/**
 * specDrills(level, specIndex, order)[0] without generating the other keys (drills perf, cold open: the hub asks it of
 * every family to know whether its card opens straight to practice) — the first key's drill, which uniq keeps first.
 */
export function firstSpecDrill(level: LevelDef, specIndex: number, order: DrillSettings['keyOrder']): Drill | undefined {
  const kept = cachableLevel(level) ? LEVEL_LISTS.get(level) : undefined;
  const ds = kept && kept.specs === level.specs && kept.keys === level.keys ? kept.by.get(`S${specIndex}|${String(order)}`) : undefined;
  if (ds) return ds[0];
  const key = levelKeys(level, order)[0];
  if (key === undefined) return undefined;
  const { stdKey, ...sp } = level.specs[specIndex] as LevelDef['specs'][number] & { stdKey?: number };
  return gen({ ...sp, key: stdKey === undefined ? key : (((key - stdKey) % 12) + 12) % 12 });
}

/**
 * firstSpecDrill has nothing to generate that waiting would save: its drill is kept already, or it is one never kept
 * (a written chorus, a lick rung: made afresh on every call, as gen always did — cheap, one drill).
 */
export function firstSpecDrillWarm(level: LevelDef, specIndex: number, order: DrillSettings['keyOrder']): boolean {
  const kept = cachableLevel(level) ? LEVEL_LISTS.get(level) : undefined;
  if (kept && kept.specs === level.specs && kept.keys === level.keys && kept.by.has(`S${specIndex}|${String(order)}`)) return true;
  const key = levelKeys(level, order)[0];
  if (key === undefined) return true;
  const { stdKey, ...sp } = level.specs[specIndex] as LevelDef['specs'][number] & { stdKey?: number };
  const spec = { ...sp, key: stdKey === undefined ? key : (((key - stdKey) % 12) + 12) % 12 };
  return spec.kind === 'sl-chorus' || spec.family === 'licks' || genCache.has(JSON.stringify(spec));
}

// The target tempo of a level's item lives in targetTempo.ts (licks.ts uses it without the catalog's import cycle).
export { DEFAULT_TARGET_FACTOR, targetBpmOf } from './targetTempo';

const TEMPLATE_ENTRIES = new WeakMap<LevelDef['specs'], [string, string | undefined][][]>();
/** Each spec template's entries (tempo, target and key left out), values stringified. */
function templateEntries(specs: LevelDef['specs']): [string, string | undefined][][] {
  let es = TEMPLATE_ENTRIES.get(specs);
  if (!es) TEMPLATE_ENTRIES.set(specs, (es = specs.map((t) => Object.entries(t).filter(([k]) => k !== 'tempo' && k !== 'target' && k !== 'key').map(([k, v]): [string, string | undefined] => [k, JSON.stringify(v)]))));
  return es;
}
/**
 * Levels listed under a family other than the family of their templates (fingers-7 lives in `fingers` and plays scale and
 * arpeggio items), by the family of the template. Built once.
 */
let FOREIGN: Map<string, LevelDef[]> | undefined;
function foreignLevels(family: string): readonly LevelDef[] {
  if (!FOREIGN) {
    FOREIGN = new Map();
    for (const f of [...CAT, ...GCAT])
      for (const lv of f.levels) for (const fid of new Set(lv.specs.map((x) => String(x.family)))) if (fid !== String(f.id)) FOREIGN.set(fid, [...(FOREIGN.get(fid) ?? []), lv]);
  }
  return FOREIGN.get(family) ?? [];
}
const TEMPLATE_PACE = new WeakMap<LevelDef['specs'], string[]>();
/** Each spec template's start tempo and target as one string (the tie-break between templates equal in everything else). */
function templatePace(specs: LevelDef['specs']): string[] {
  let ps = TEMPLATE_PACE.get(specs);
  if (!ps) TEMPLATE_PACE.set(specs, (ps = specs.map((t) => `${JSON.stringify((t as { tempo?: number }).tempo)}|${JSON.stringify((t as { target?: number }).target)}`)));
  return ps;
}
/** The level a drill belongs to: the level (of its family, or listing its family's items) with a spec template the drill was made from. */
export function levelOfDrill(drill: Drill): LevelDef | undefined {
  const fam = familyById(drill.spec.family);
  const foreign = foreignLevels(String(drill.spec.family));
  if (!fam && !foreign.length) return undefined;
  // the spec the template asked for: a generator may have rewritten some of its fields (Drill.asked)
  const sp = (drill.asked ? { ...drill.spec, ...drill.asked } : drill.spec) as unknown as Record<string, unknown>;
  // Every template whose keys all equal the drill's spec matches; a template that is a subset of a later level's
  // (b-pluck-1 ⊂ b-pluck-2, b-up-pizz-1 ⊂ 2 ⊂ 3 …) would match first, so take the most specific one: the template
  // with the most matching keys. Generation adds keys of its own (instrument, tuning, hands), so an exact match on
  // the union of keys can't be used. Levels that list their keys (b-up-scales-3 = scales-1/2's specs in B♭, E♭, E)
  // match only their own keys.
  let best: LevelDef | undefined;
  let bestN = -1;
  // drills freeze (2026-12-05): the templates' values are stringified once per level (kept per specs array), the drill's
  // once per key — the key matrix asks this of every drill it builds
  const mine = new Map<string, string | undefined>();
  const val = (k: string): string | undefined => {
    if (!mine.has(k)) mine.set(k, JSON.stringify(sp[k]));
    return mine.get(k);
  };
  let bestPace = false;
  const pace = (): string => `${val('tempo')}|${val('target')}`;
  // the drill's own family first; a level that lists the family's items under another family (foreign) when none of its own
  // matches or the match asks another start tempo (the drill's pace is the step's own: fingers-7 plays arpeggios-5's items at 50)
  for (const list of [fam?.levels ?? [], foreign]) {
    if (best && bestPace) break;
    for (const lv of list) {
      if (Array.isArray(lv.keys) && !lv.keys.includes(drill.spec.key)) continue;
      const tes = templateEntries(lv.specs);
      for (let i = 0; i < tes.length; i++) {
        const es = tes[i];
        if (!es.every(([k, v]) => val(k) === v)) continue;
        // equal templates (an item two steps share): the one asking this start tempo and target is the drill's own
        if (es.length > bestN || (es.length === bestN && !bestPace && pace() === templatePace(lv.specs)[i])) {
          best = lv;
          bestN = es.length;
          bestPace = pace() === templatePace(lv.specs)[i];
        }
      }
    }
  }
  return best;
}

/** The target tempo of an item (pass it to ladder.applyTake as opts.targetBpm). */
/** 0.151.1: memoised per drill object (the level lookup scans its family; the answer depends on the drill alone). */
const TARGET_MEMO = new WeakMap<Drill, number>();
export const itemTargetBpm = (drill: Drill): number => {
  let v = TARGET_MEMO.get(drill);
  if (v === undefined) TARGET_MEMO.set(drill, (v = targetBpmOf(levelOfDrill(drill), drill)));
  return v;
};
/** A target known already (a key index read back from the device: keyIndexCache.ts), so reading it generates nothing. */
export const seedItemTarget = (drill: Drill, bpm: number): void => void TARGET_MEMO.set(drill, bpm);

/** The families (item-id prefixes) the player has items in, per items map (load speed 2; a map that gained or lost
 *  keys since is read again). */
type ItemIndex = { ids: string[]; fams: Set<string>; kinds?: Set<string>; staged?: Set<string>; pass?: { states: (ItemState | undefined)[]; logs: number[]; kinds: Set<string> }; ok?: object; passOk?: object };
const ITEM_FAMILIES = new WeakMap<Record<string, ItemState>, ItemIndex>();
/**
 * L-024 (Drills took 9.9 s to open): the index and the passable kinds check the whole map on every read (a key list and a
 * pass over every item), and the hub reads them once per level of every family — thousands of full passes on a long
 * history. Inside a snapshot (a read-only stretch: one card's numbers) the map is checked once, then trusted.
 */
let snapshot: { items: Record<string, ItemState>; token: object } | null = null;
export function withItemsSnapshot<T>(items: Record<string, ItemState>, fn: () => T): T {
  if (snapshot?.items === items) return fn();
  const prev = snapshot;
  snapshot = { items, token: {} };
  try {
    return fn();
  } finally {
    snapshot = prev;
  }
}
const snapToken = (items: Record<string, ItemState>): object | undefined => (snapshot?.items === items ? snapshot.token : undefined);
function itemIndex(items: Record<string, ItemState>): ItemIndex {
  const hit = ITEM_FAMILIES.get(items);
  const tok = snapToken(items);
  if (hit && tok && hit.ok === tok) return hit;
  const ids = Object.keys(items);
  if (hit && hit.ids.length === ids.length && hit.ids.every((k, i) => k === ids[i])) {
    hit.ok = tok;
    return hit;
  }
  const fams = new Set(ids.map((k) => k.slice(0, k.indexOf(':') >>> 0)));
  const ix: ItemIndex = { ids, fams, ok: tok };
  ITEM_FAMILIES.set(items, ix);
  return ix;
}
/** The catalogue items a key session's staged ids among the items stand for (practice/stageAlias.ts), per items map. */
export function stagedItems(items: Record<string, ItemState>): ReadonlySet<string> {
  const ix = itemIndex(items);
  return (ix.staged ??= stagedAsCatalogue(ix.ids));
}
export function itemFamilies(items: Record<string, ItemState>): Set<string> {
  return itemIndex(items).fams;
}
/** The first two parts of an item id ("family:kind"; the whole id when it has fewer). */
export const kindOfId = (id: string): string => {
  const a = id.indexOf(':');
  const b = a < 0 ? -1 : id.indexOf(':', a + 1);
  return b < 0 ? id : id.slice(0, b);
};
/**
 * Every prefix of an item id that ends right before one of its colons, from the second part on ("family:kind",
 * "family:kind:x", …). Drills freeze (2026-12-05): a spec kind with a colon of its own ("chart~cad:sus-9~…", the cadence
 * library, the voicings) is then matched exactly — before, such a level always counted as played, so the drills hub and
 * the warm-up generated every level of those families (thousands of drills) for every pianist with the jazz focus.
 */
function addKindPrefixes(out: Set<string>, id: string): void {
  let i = id.indexOf(':');
  if (i < 0) return void out.add(id);
  for (i = id.indexOf(':', i + 1); i >= 0; i = id.indexOf(':', i + 1)) out.add(id.slice(0, i));
  out.add(id);
}
/** The item kinds ("family:kind", and the longer colon prefixes a kind with a colon of its own needs) the player has
 *  items in, per items map (read again like itemFamilies). */
export function itemKinds(items: Record<string, ItemState>): Set<string> {
  const ix = itemIndex(items);
  if (!ix.kinds) {
    const s = new Set<string>();
    // (Q12: a twin's pass reads as the item's own, so a level of the twin's kind counts as played — passUnion.ts)
    for (const id of ix.ids) {
      addKindPrefixes(s, id);
      for (const t of passTwins(id)) addKindPrefixes(s, t);
    }
    ix.kinds = s;
  }
  return ix.kinds;
}
const specKindOf = (sp: LevelDef['specs'][number]): string => `${sp.family}:${String((sp as { kind?: unknown }).kind)}`;
/**
 * Could the player have an item of this level: one of its specs' "family:kind" is among the item kinds (every item of
 * a level starts "family:kind:" of one of its specs — tests/loadSpeedCaches.test.ts sweeps the catalogues; a kind with a
 * colon of its own is matched by the longer prefixes itemKinds / passableKinds hold).
 */
export function levelPlayed(level: LevelDef, kinds: ReadonlySet<string>): boolean {
  return level.specs.some((sp) => kinds.has(specKindOf(sp)));
}
/**
 * Drills freeze (2026-12-05): could the level be done — one of its specs' kinds has an item that could have passed
 * (passableKinds). A level that can't is not done without generating it; only such levels need their drills read for
 * the hub's pips and level (hubCards.ts, drillWarm.ts).
 */
export const levelMaybeDone = (level: LevelDef, passable: ReadonlySet<string>): boolean => levelPlayed(level, passable);

/**
 * Stars of a level from measured takes (A4): 1 = min(3, items) items clean at the start tempo, 2 = half the items
 * passed at the target tempo (3 clean on 2 days, ladder.itemPass); see the five-star scale below. Self-report never counts.
 */
export function levelStars(level: LevelDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder']): number {
  // Load speed 2: no item of the level's families at all → 0 stars without generating the level (every item id of a
  // level starts with its spec's family — tests/loadSpeedCaches.test.ts sweeps it; the path asks this of every level).
  const ds = levelDrillsIfPlayed(level, items, order);
  if (!ds?.length) return 0;
  const ps = ds.map((d) => itemPassIn(items, d.itemId, d.startBpm, targetBpmOf(level, d)));
  const n = ps.filter((p) => p.target).length;
  // 0.64 (owner): five stars. 5 = every key at the target tempo, 4 = half, 3 = three keys at target, 2 = a first key
  // at target. SPEC-PATH-ROLE §8 (owner 2026-11-14): 1 = three KEYS clean at the base tempo (every item of the key) —
  // the step is opened (✓ on the path); the stars above it are the depth the workout builds.
  if (n >= ds.length) return 5;
  if (n >= Math.ceil(ds.length / 2)) return 4;
  if (n >= Math.min(3, ds.length)) return 3;
  if (n >= 1) return 2;
  const kp = levelKeyProgress(level, items, order);
  return kp.keys.filter((k) => k.start).length >= Math.min(3, kp.keys.length) ? 1 : 0;
}

/** Per key of a level: every item of the key clean at the base tempo (`start`) / passed at the target tempo (`target`). */
export interface LevelKeyProgress {
  keys: { key: number; start: boolean; target: boolean }[];
  /** The level's target tempo (median over its items, ♩). */
  targetBpm: number;
  /** The level's base tempo (median start, ♩). */
  baseBpm: number;
}
export function levelKeyProgress(level: LevelDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder']): LevelKeyProgress {
  const ds = levelDrills(level, order);
  const by = new Map<number, { start: boolean; target: boolean }>();
  for (const d of ds) {
    const p = itemPassIn(items, d.itemId, d.startBpm, targetBpmOf(level, d));
    const k = ((d.spec.key % 12) + 12) % 12;
    const cur = by.get(k) ?? { start: true, target: true };
    by.set(k, { start: cur.start && (p.start || p.target), target: cur.target && p.target });
  }
  const med = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[xs.length >> 1] : 0);
  return { keys: [...by.entries()].map(([key, v]) => ({ key, ...v })), targetBpm: med(ds.map((d) => targetBpmOf(level, d))), baseBpm: med(ds.map((d) => d.startBpm)) };
}

/** The most stars a technique level shows. */
export const LEVEL_MAX_STARS = 5;
/** A level counts as done at 3 stars: three keys passed at the target tempo (the path's rule too, owner 0.64). */
export const LEVEL_DONE_STARS = 3;
const passLogOf = (st: ItemState | undefined) => (st ? (st.passLog ?? st.history ?? []) : []);
const couldPass = (st: ItemState | undefined): boolean => {
  const all = passLogOf(st);
  // (owner Q44/Q46: a measured item passes on MEASURE_TAKES entries — fewer than the legacy PASS_TAKES; owner 2026-12-08:
  // the margin and retention passes take one day, so any number of days)
  return all.length >= Math.min(PASS_TAKES, MEASURE_TAKES);
};
/**
 * The item kinds ("family:kind" and its longer colon prefixes, as itemKinds) with an item that could have passed at a target: at
 * least MEASURE_TAKES log entries at any tempo (itemPass reads the same log; a one-day pass exists since 2026-12-08). Every item of a level starts
 * "family:kind:" of one of its specs (tests/loadSpeedCaches.test.ts sweeps the catalogues), so a level none of whose
 * specs is in the set has no item passed at its target: not done, without generating it. For one item snapshot the
 * caller keeps (the drills hub).
 */
export function passableKinds(items: Record<string, ItemState>): Set<string> {
  const out = new Set<string>();
  for (const [id, st] of Object.entries(items)) {
    // (Q12, passUnion.ts: a twin's pass is the item's, and pooled logs may pass where neither twin's alone could)
    const tw = passTwins(id);
    if (!couldPass(st) && !(tw.length && passLogOf(st).length)) continue;
    addKindPrefixes(out, id);
    for (const t of tw) addKindPrefixes(out, t);
  }
  return out;
}
/**
 * passableKinds, kept per items map (drills freeze 2026-12-05: levelDone reads it when its caller passes none — the hub's
 * level, today's level, the sight dose — so a level no item could have passed is never generated). Read again when the
 * map's keys, an item state or the length of its log changed (item states are replaced on a take, never edited).
 */
function passableOf(items: Record<string, ItemState>): Set<string> {
  const ix = itemIndex(items);
  const p = ix.pass;
  const tok = snapToken(items);
  if (p && tok && ix.passOk === tok) return p.kinds;
  ix.passOk = tok;
  if (p && p.states.length === ix.ids.length && ix.ids.every((id, i) => items[id] === p.states[i] && passLogOf(items[id]).length === p.logs[i])) return p.kinds;
  const states = ix.ids.map((id) => items[id]);
  ix.pass = { states, logs: states.map((st) => passLogOf(st).length), kinds: passableKinds(items) };
  return ix.pass.kinds;
}

export function levelDone(level: LevelDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder'], passable: ReadonlySet<string> = passableOf(items)): boolean {
  // = levelStars(…) >= LEVEL_DONE_STARS (3), counted with an early exit: 3 stars or more ⇔ at least
  // min(⌈n/2⌉, 3) of the level's n items passed at the target (4 stars at half, 3 at three; tests/drillsHubPerf)
  if (!levelMaybeDone(level, passable)) return false;
  const ds = levelDrillsIfPlayed(level, items, order);
  if (!ds?.length) return false;
  const need = Math.min(Math.ceil(ds.length / 2), 3);
  let n = 0;
  for (const d of ds) {
    if ((items[d.itemId] || passTwins(d.itemId).length) && itemPassIn(items, d.itemId, d.startBpm, targetBpmOf(level, d)).target && ++n >= need) return true;
  }
  return false;
}

/** A step's measured progress for the topic row's bar: `need` = the items that must pass for the step to be done (the
 *  levelDone rule), `passed` = items passed at the target, `played` = items played (any take, or a twin's) but not passed. */
export interface LevelProgress { need: number; passed: number; played: number; n: number }
export function levelProgress(level: LevelDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder']): LevelProgress {
  const ds = levelDrillsIfPlayed(level, items, order);
  if (!ds?.length) return { need: 1, passed: 0, played: 0, n: 0 };
  const stagedSet = stagedItems(items);
  let passed = 0;
  let played = 0;
  for (const d of ds) {
    // (a key session's staged forms of the item — the left hand, one octave, both hands — are practice of the level too)
    const staged = stagedSet.has(d.itemId);
    if (!items[d.itemId] && !passTwins(d.itemId).length && !staged) continue;
    if (itemPassIn(items, d.itemId, d.startBpm, targetBpmOf(level, d)).target) passed++;
    else if (staged || wasPlayed(items[d.itemId]) || twinStates(items, d.itemId).some((t) => (t.takes ?? 0) > 0)) played++;
  }
  return { need: Math.min(Math.ceil(ds.length / 2), 3), passed, played, n: ds.length };
}

/** The level the player works on in a family: the first not-done level, never below the level test's start. */
export function currentLevel(fam: FamilyDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder'], start?: number): LevelDef {
  const from = Math.max(1, start ?? 1);
  const passable = passableOf(items);
  const lv = fam.levels.find((l) => l.level >= from && !levelDone(l, items, order, passable));
  return lv ?? fam.levels[fam.levels.length - 1];
}

/** Families the player has started (any take) — Today prefers them; new players get scales + fingers (+ harris when the
 *  track record holds jazz: `tracks`, trackRecord.tracksOf; absent = the default record). */
export function activeFamilies(settings: DrillSettings & { bassTuning?: string; drumMic?: DrumMic; tracks?: readonly string[] }, items: Record<string, ItemState>, start: Partial<Record<FamilyId, number>> = {}): FamilyDef[] {
  const shown = shownFamilies(settings);
  const used = shown.filter((f) => Object.values(items).some((s) => s.family === f.id && s.takes > 0) || start[f.id] !== undefined);
  if (used.length) return used;
  const inst = settings.instrument ?? 'piano';
  if (inst !== 'piano') {
    const firstG: FamilyId[] = inst === 'drums' ? ['d-strokes', 'd-time', 'd-rock'] : inst === 'bass' ? ['b-pluck', 'b-time'] : ['g-fretting', 'g-chords', 'g-scales'];
    const fs = shown.filter((f) => firstG.includes(f.id));
    return fs.length ? fs : shown.slice(0, 2);
  }
  // PIANO_AUDIT §3: the pianist's ear from day one, in every track. SPEC-WORKOUT-SUBAREA §8: the shared technique (S) for
  // everyone, Harris when the track record holds jazz (no style focus, no old piano setting)
  const jazz = !settings.tracks || settings.tracks.includes('jazz');
  const first: FamilyId[] = jazz ? ['scales', 'fingers', 'harris', 'k-ear'] : ['scales', 'fingers', 'k-ear'];
  return shown.filter((f) => first.includes(f.id));
}

/** Candidates for Today: the current level of each active family, plus the player's own drills (first 3 keys). */
export function candidates(settings: DrillSettings & { bassTuning?: string; drumMic?: DrumMic; tracks?: readonly string[] }, items: Record<string, ItemState>, start: Partial<Record<FamilyId, number>> = {}, customs: CustomDrill[] = [], /** PM §15 class H: the level a family serves (offerLevel.hubLevel); default today's current level. */ pick?: (f: FamilyDef) => LevelDef): Drill[] {
  const out: Drill[] = [];
  const seen = new Set<string>();
  for (const f of activeFamilies(settings, items, start)) for (const d of levelDrills(pick ? pick(f) : currentLevel(f, items, settings.keyOrder, start[f.id]), settings.keyOrder)) if (!seen.has(d.itemId)) (seen.add(d.itemId), out.push(d));
  // The player's own drills (drill creator), for this instrument and included in Today: their first 3 keys.
  const ci = settings.instrument ?? 'piano';
  if (ci !== 'drums') for (const c of customs) if (customIncluded(c, 'today', ci)) for (const k of customKeys(c, settings.keyOrder).slice(0, 3)) out.push(customToDrill(c, k));
  return out;
}

/** Today's technique items (spec AI §9) for the hub, the workout block and the path's drill steps. */
export function todayDrills(settings: DrillSettings & { bassTuning?: string; drumMic?: DrumMic; tracks?: readonly string[] }, items: Record<string, ItemState>, start: Partial<Record<FamilyId, number>> = {}, customs: CustomDrill[] = [], n = 5, now: number | string = Date.now(), pick?: (f: FamilyDef) => LevelDef): TodayItem[] {
  return planWithFocus(items, candidates(settings, items, start, customs, pick), n, now, settings.focusWeakKeys !== false);
}

/** At most this share of a session's slots goes to weak / untried keys, so no key is starved (owner 2026-11-14). */
export const WEAK_KEY_CAP = 0.6;
/** And at least this share, when there are weak keys to work on. */
export const WEAK_KEY_MIN = 0.4;

/**
 * Today's items with the weak-key weighting (key mastery): the candidates in weak keys first, then untried keys of a
 * skill already known, then the rest in the player's key order; after the ladder's pick, between WEAK_KEY_MIN and
 * WEAK_KEY_CAP of the slots go to those keys, the others rotate through the remaining keys (longest unplayed first).
 * A skill with nothing measured keeps the key order. `focus` false = the plain ladder pick.
 */
export function planWithFocus(items: Record<string, ItemState>, pool: Drill[], n = 5, now: number | string = Date.now(), focus = true): TodayItem[] {
  if (!focus) return todaysItems(items, pool, n, now);
  const sk = new Map<FamilyId, SkillKeys>(keyMastery(items, now).map((s) => [s.family, s]));
  const rank = (d: Drill) => focusRank(sk.get(d.spec.family), drillKeyOf(d));
  const mastery = (d: Drill) => sk.get(d.spec.family)?.cells[((drillKeyOf(d) % 12) + 12) % 12].mastery ?? 0;
  // Stable: within the same rank the pool's (key-order) order stays.
  const ordered = pool.map((d, i) => ({ d, i, r: rank(d) })).sort((a, b) => a.r - b.r || (a.r === 0 ? mastery(a.d) - mastery(b.d) : 0) || a.i - b.i).map((x) => x.d);
  const picked = todaysItems(items, ordered, n, now);
  return emphasizeWeakKeys(picked, ordered, items, n, rank);
}

const lastOf = (items: Record<string, ItemState>, d: Drill) => items[d.itemId]?.last ?? '';

/** The share rule on a ladder pick: top up weak / untried keys to WEAK_KEY_MIN, cut them to WEAK_KEY_CAP. */
export function emphasizeWeakKeys(picked: TodayItem[], pool: Drill[], items: Record<string, ItemState>, n: number, rank: (d: Drill) => 0 | 1 | 2): TodayItem[] {
  const out = picked.slice();
  const isF = (d: Drill) => rank(d) < 2;
  const has = (d: Drill) => out.some((p) => p.drill.itemId === d.itemId);
  const known = (d: Drill) => (items[d.itemId] && items[d.itemId].takes > 0 ? items[d.itemId] : undefined);
  const maxF = Math.max(1, Math.floor(n * WEAK_KEY_CAP));
  const minF = Math.min(maxF, Math.ceil(n * WEAK_KEY_MIN));
  const count = () => out.filter((p) => isF(p.drill)).length;
  // Top up: weak keys first (pool order = weakest first), a key not yet in the session first.
  if (count() < minF) {
    const keysIn = () => new Set(out.map((p) => drillKeyOf(p.drill)));
    const extra = pool.filter((d) => isF(d) && !has(d));
    extra.sort((a, b) => rank(a) - rank(b) || Number(keysIn().has(drillKeyOf(a))) - Number(keysIn().has(drillKeyOf(b))));
    for (const d of extra) {
      if (count() >= minF) break;
      const item: TodayItem = { drill: d, role: known(d) ? 'weak' : 'new', state: known(d) };
      if (out.length < n) {
        out.push(item);
        continue;
      }
      // Replace the last slot that is not a focus key and not the warm-up.
      let j = -1;
      for (let i = out.length - 1; i >= 1; i--)
        if (!isF(out[i].drill)) {
          j = i;
          break;
        }
      if (j < 0) break;
      out[j] = item;
    }
  }
  // Cap: the least urgent focus items (untried before weak, from the end) give way to the other keys, longest unplayed first.
  if (count() > maxF) {
    const others = pool.filter((d) => !isF(d) && !has(d)).sort((a, b) => lastOf(items, a).localeCompare(lastOf(items, b)));
    while (count() > maxF && others.length) {
      let j = -1;
      for (const r of [1, 0] as const) {
        for (let i = out.length - 1; i >= 0 && j < 0; i--) if (rank(out[i].drill) === r) j = i;
        if (j >= 0) break;
      }
      if (j < 0) break;
      const d = others.shift()!;
      out[j] = { drill: d, role: known(d) ? 'maintenance' : 'new', state: known(d) };
    }
  }
  // Keys interleaved after the first item (as the ladder does).
  const res = out.slice(0, 1);
  const rest = out.slice(1);
  while (rest.length) {
    const prev = res.length ? drillKeyOf(res[res.length - 1].drill) : -1;
    const k = rest.findIndex((p) => drillKeyOf(p.drill) !== prev);
    res.push(rest.splice(k >= 0 ? k : 0, 1)[0]);
  }
  return res;
}

/** Best tempo band reached per key for a family (heat map): 0 = not played. */
export function keyHeat(family: FamilyId, items: Record<string, ItemState>): number[] {
  const out = Array<number>(12).fill(0);
  for (const s of Object.values(items)) {
    if (s.family !== family || s.cleanBpm <= 0) continue;
    const band = Math.min(3, 1 + Math.floor(s.cleanBpm / 60));
    out[s.key] = Math.max(out[s.key], band);
  }
  return out;
}

/**
 * The player's bass tuning on a run of drills (5-string, 6-string, drop D): bass-course drills without a tuning of
 * their own are rebuilt on it. Their item ids ignore the tuning, so progress is the same item on any bass.
 */
export function withBassTuning(drills: Drill[], tuning: string | undefined): Drill[] {
  if (!tuning || tuning === 'bass' || !tuningById(tuning) || tuningById(tuning).instrument !== 'bass' || tuningById(tuning).id !== tuning) return drills;
  return drills.map((d) => (familyPrefixIs(d.spec.family, 'bass') && !d.spec.tuning ? gen({ ...d.spec, tuning }) : d));
}
/**
 * A skill in one key (the key map's tap): the current level's drills in that key; when that level has no such key
 * (levels with listed keys), the nearest level below, then above, that has it. [] when no level of the family has it.
 */
export function skillDrillsInKey(fam: FamilyDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder'], key: number, start?: number, /** PM §15.4 drills.inKey: a level narrowed to its offered specs in this key (null = none); default all. */ allow?: (l: LevelDef) => LevelDef | null): Drill[] {
  const cur = currentLevel(fam, items, order, start);
  const at = fam.levels.indexOf(cur);
  const byDist = fam.levels.map((l, i) => ({ l, d: i <= at ? at - i : 100 + i - at })).sort((a, b) => a.d - b.d);
  for (const { l: l0 } of byDist) {
    const l = allow ? allow(l0) : l0;
    if (!l) continue;
    const ds = levelDrills(l, order).filter((d) => drillKeyOf(d) === key);
    if (ds.length) return ds;
  }
  return [];
}
