// Channels, visible (BUILD-PLAN-2026-11 phase 6; docs/SPEC-EAR-AND-READING.md §2, §3.1, §8, §8a). The glue between the
// pure channel model (drills/channel.ts, presentation.ts) and the screens:
// - presentation by mastery in a technique run: how much notation an item shows and whether it starts by ear, with the
//   weekly channel mix choosing page / ear / memory for known items, and the channel a take is recorded under;
// - the weekly mix kept in the settings (moved ≤ 5 points a week toward the profile's target);
// - the daily sight dose: one short NEW reading exercise a day in the key of the day (no demo → a sight take);
// - the level test's two channel checks: one phrase by ear, one exercise at sight (fresh items).
// Pure.

import type { Drill, DrillSettings, FamilyId, ItemState } from './drills/types';
import { channelProfile, defaultChannel, type Channel } from './drills/channel';
import { itemStatus, type ItemStatus } from './drills/itemStatus';
import { itemPass } from './drills/ladder';
import { generate, type FamilyDef, type LevelDef } from './drills/generate';
import { contentTier } from './contentTier';
import { readingTierOfDrill, type ReadInstrument } from './measure/readingTier';
import { weekOf } from './drills/keyIndex';
import { currentLevel, familyById, levelKeys } from './drills/plan';
import { FADES, nextChannel, presentation, START_MIX, strongOf, targetMix, weeklyMix, type Fade, type Mix, type Strong } from './presentation';import { levelOffered } from './drills/offerLevel';
import { specStoredAs, storedCourse } from './registry/owner';


type Instrument = NonNullable<DrillSettings['instrument']>;

// ───────────────────────────── the self-ratings (course start) ─────────────────────────────

/** Settings.channelSelf[course]: the two 1–5 self-ratings asked when the player chooses an instrument (owner §8.3). */
export interface ChannelSelf {
  ear?: number;
  reading?: number;
}
/** The instrument courses that ask the two ratings. */
export const RATED_COURSES = ['keys', 'guitar', 'bass', 'drums'] as const;
export const courseOfInstrument = (inst: Instrument | undefined): (typeof RATED_COURSES)[number] => storedCourse(inst) as (typeof RATED_COURSES)[number]; // every stored-instrument course is rated; anything else → keys

/**
 * The player's channel profile with the course's self-ratings as the prior. `families`: the course's own families
 * (courseSections.courseFamilies) — another instrument's takes never count (AUDIT-SKILL-MAP F7).
 */
export function profileOf(items: Record<string, ItemState>, self?: ChannelSelf, families?: ReadonlySet<string>): { ear: number | null; reading: number | null } {
  return channelProfile(items, self ?? {}, families);
}

// ───────────────────────────── presentation in a run ─────────────────────────────

/** Ear and reading families present themselves (ear = hidden until the result, reading = full notation, at sight). */
const OWN_PRESENTATION = new Set(['k-ear', 'k-phrase', 'g-ear', 'g-phrase', 'b-ear', 'b-phrase', 'k-read', 'g-reading', 'b-read', 'b-posread', 'b-up-read', 'd-read', 'd-ear']);

/**
 * Items whose notation may fade: written technique on a staff (not drums, songs, charts, improvised or sung items, and
 * not the ear / reading families, which measure exactly what fading would change).
 */
export function fadeable(d: Drill): boolean {
  const fam = String(d.spec.family);
  if (OWN_PRESENTATION.has(fam)) return false;
  if (d.show || d.sung || d.write || d.drumWrite || d.untimed || d.listen || d.phrase || d.goal.improv || d.goal.free || d.chart?.length || d.form) return false;
  if (specStoredAs(d.spec, 'drums')) return false;
  return d.notes.length > 0;
}

/** The pattern of an item: its id without the key (the same rung of the same level in another key). */
export function patternIdOf(itemId: string): string {
  const p = itemId.split(':');
  return p.length > 3 ? [p[0], p[1], ...p.slice(3)].join(':') : itemId;
}

const closedItem = (st: ItemState, fallbackTarget: number): boolean => itemPass(st, 0, st.targetBpm ?? fallbackTarget).target;

/** Keys (other than the item's own) where the same pattern is closed. */
export function patternKeys(d: Pick<Drill, 'itemId' | 'startBpm'> & { key?: number }, items: Record<string, ItemState>, targetBpm: number): number {
  const pid = patternIdOf(d.itemId);
  const keys = new Set<number>();
  for (const st of Object.values(items)) {
    if (st.itemId === d.itemId || patternIdOf(st.itemId) !== pid) continue;
    if (closedItem(st, targetBpm)) keys.add(((st.key % 12) + 12) % 12);
  }
  return keys.size;
}

/** Passed from memory: a clean take with nothing shown (the "unaided" channel). */
export const memoryPassed = (st: ItemState | undefined): boolean => (st?.channels?.unaided?.clean ?? 0) > 0;

/** The share of closed items also passed from memory ("in the fingers", SPEC-EAR-AND-READING §4). */
export function inFingersShare(items: Record<string, ItemState>): number {
  let closed = 0, mem = 0;
  for (const st of Object.values(items)) {
    if (!st.takes || !st.targetBpm || !closedItem(st, st.targetBpm)) continue;
    closed++;
    if (memoryPassed(st)) mem++;
  }
  return closed ? mem / closed : 0;
}

/** A deterministic draw in [0, 1) from a string (the mix's choice per item per day: stable across reloads). */
export function drawOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * The fade gate (owner 2026-12-14, a display gate only — pass rules are frozen): an item is faded only at or below the
 * tempo it was closed at (its target). A take aiming above it — the coach's tempo climb, a By key Speed stage — reads
 * the full notation: a new tempo is new material for the hands, and the rhythm-only view once showed stand-in pitches.
 */
export const aboveClosedTempo = (takeBpm: number | undefined, targetBpm: number): boolean => takeBpm !== undefined && takeBpm > targetBpm + 0.5;

export interface RunPresentation {
  fade: Fade;
  byEar: boolean;
  /** Why: the item's stage, or the mix's channel for a known item. */
  why: 'off' | 'new' | 'learning' | 'known' | 'pattern' | 'memory' | 'mix-ear' | 'mix-memory' | 'tempo';
  status: ItemStatus;
}

/**
 * What a technique item shows when a run reaches it (SPEC-EAR-AND-READING §8a), and — for a known item (closed here,
 * or the pattern closed in ≥ 3 keys) — the weekly mix's channel (nextChannel): ear plays it first with the notation
 * hidden, memory shows nothing, page keeps the mastery default.
 */
export function runPresentation(o: { drill: Drill; items: Record<string, ItemState>; targetBpm: number; /** Owner 2026-12-14 (the fade gate): the take's own tempo in the item's note value — above `targetBpm` (the tempo the item closes at) the notation shows in full. */ takeBpm?: number; strong: Strong; mix?: Mix | null; day: string; missedLast?: boolean; /** SPEC-PATH-TODAY-PRACTICE §4.4 / §5.2: a step or an assignment that requires a channel — it wins over the mix. */ force?: 'ear' | 'memory' }): RunPresentation {
  const st = o.items[o.drill.itemId];
  const status = itemStatus(st, o.drill.startBpm, o.targetBpm);
  if (!fadeable(o.drill)) return { fade: 'full', byEar: false, why: 'off', status };
  if (aboveClosedTempo(o.takeBpm, o.targetBpm)) return { fade: 'full', byEar: false, why: 'tempo', status };
  if (o.force === 'ear') return { fade: 'full', byEar: true, why: 'mix-ear', status };
  if (o.force === 'memory') return { fade: 'none', byEar: false, why: 'mix-memory', status };
  const pk = patternKeys(o.drill, o.items, o.targetBpm);
  const mem = memoryPassed(st);
  const missed = o.missedLast ?? (!!st && st.fails > 0);
  const base = presentation({ status, patternKeys: pk, memoryPassed: mem, missedLast: missed, strong: o.strong });
  const known = status === 'closed' || pk >= 3 || mem;
  if (!known) return { ...base, why: status === 'new' ? 'new' : 'learning', status };
  const ch = nextChannel(o.mix ?? START_MIX, o.strong, drawOf(`${o.drill.itemId}|${o.day}`));
  if (ch === 'memory') return { fade: missed ? 'name' : 'none', byEar: false, why: 'mix-memory', status };
  if (ch === 'ear') return { fade: base.fade, byEar: true, why: 'mix-ear', status };
  return { ...base, why: mem ? 'memory' : pk >= 3 ? 'pattern' : 'known', status };
}

/**
 * The channel a take is recorded under: notation shown in full (or the "show notes" button pressed) → the item's
 * default (page, known — or a reading family's sight take); by ear with the notation hidden → ear, known (a coached
 * take after a demo is never "fresh", BUILD-PLAN §0.2); rhythm only → page, known; a name or nothing → unaided.
 */
export function takeChannel(o: { drill: Drill; st: ItemState | undefined; fade: Fade; byEar: boolean; shown: boolean; /** SPEC-DIAGNOSTIC-FEEDBACK §6.1: the looked mark, passed through. */ looked?: boolean }): Channel {
  if (o.shown) return defaultChannel(o.drill, o.st, o.looked);
  if (o.byEar) return 'ear-known';
  if (o.fade === 'full' || o.fade === 'rhythm') return defaultChannel(o.drill, o.st, o.looked);
  return 'unaided';
}

/** One step more notation (after a miss), never past full. */
export const fadeBack = (f: Fade): Fade => FADES[Math.max(0, FADES.indexOf(f) - 1)];

/**
 * The rhythm-only view of an item (owner 2026-12-14): its onsets on ONE percussion line — no clef, no key signature, no
 * fingering, no pitch (DrillStaff `rhythmOnly` draws it; the heads' pitch is only a place on the line, never shown). One
 * line for both hands when they play the same rhythm, else a line per hand. A chord is one head; a note held over the
 * next onset of its hand is cut there (a rhythm, not voices); performance marks and ornaments are left out.
 */
export function rhythmDrill(d: Drill): Drill {
  const onsetsOf = (h: 'R' | 'L') => {
    const m = new Map<number, number>();
    for (const n of d.notes) if ((n.hand === 'L' ? 'L' : 'R') === h) {
      const k = Math.round(n.beat * 1000) / 1000;
      m.set(k, Math.max(m.get(k) ?? 0, n.dur));
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  };
  const R = onsetsOf('R'), L = onsetsOf('L');
  const same = R.length === L.length && R.every(([b], i) => Math.abs(b - L[i][0]) < 1e-6);
  const line = (os: [number, number][], hand: 'R' | 'L') =>
    os.map(([beat, dur], i) => ({ pitch: hand === 'L' ? 50 : 71, beat, dur: Math.max(0.125, Math.min(dur, i + 1 < os.length ? os[i + 1][0] - beat : dur)), hand }));
  const notes = R.length && L.length && !same ? [...line(R, 'R'), ...line(L, 'L')] : line(R.length ? R : L, 'R');
  return { ...d, notes: notes.sort((a, b) => a.beat - b.beat), keySig: 'C', ornaments: undefined, pedalMarks: undefined, chart: undefined, lane: undefined };
}

// ───────────────────────────── the weekly mix ─────────────────────────────

/** Settings.channelMix: this week's mix and the week it was set for (moved once a week). */
export interface StoredMix {
  week: string;
  mix: Mix;
}

/** The week (its Monday) a local day falls in — the mix moves once per week. */
export const weekOfDay = (day: string): string => weekOf(`${day}T12:00:00Z`);

/** This week's mix: the stored one if it is this week's, else last week's moved toward the target (≤ 5 points). */
export function mixForWeek(stored: StoredMix | null | undefined, profile: { ear: number | null; reading: number | null }, inFingers: number, week: string): StoredMix {
  if (stored && stored.week === week) return stored;
  return { week, mix: weeklyMix(stored?.mix ?? null, targetMix(profile, inFingers)) };
}

/** The weekly mix as words: "by ear 64% · reading 26% · memory 10%". */
export function mixLine(mix: Mix, strong: Strong, lang: 'he' | 'en'): string {
  const name = (c: 'ear' | 'page' | 'memory') => (c === 'memory' ? (lang === 'he' ? 'מהזיכרון' : 'memory') : c === 'ear' ? (lang === 'he' ? 'משמיעה' : 'by ear') : lang === 'he' ? 'קריאה' : 'reading');
  const weak: 'ear' | 'page' = strong === 'ear' ? 'page' : 'ear';
  const p = (v: number) => `${Math.round(v * 100)}%`;
  return `${name(strong)} ${p(mix.strong)} · ${name(weak)} ${p(mix.weak)} · ${name('memory')} ${p(mix.memory)}`;
}

export { strongOf };

// ───────────────────────────── the measured week and the channel's XP ─────────────────────────────

/** A channel as the mix counts it: by ear, from the page, from memory (nothing shown). */
export const channelGroup = (c: Channel): 'ear' | 'page' | 'memory' => (c === 'ear-fresh' || c === 'ear-known' ? 'ear' : c === 'unaided' ? 'memory' : 'page');

/** Settings.channelWeek: this week's takes per channel group — every take, in every place (technique, licks, Repertoire, Pieces, Improvise). */
export interface ChannelWeek {
  week: string;
  n: Partial<Record<'ear' | 'page' | 'memory', number>>;
}

/** One more take in a channel (a new week starts from zero). */
export function noteChannelWeek(cw: ChannelWeek | null | undefined, ch: Channel, day: string, takes = 1): ChannelWeek {
  const week = weekOfDay(day);
  const base: ChannelWeek = cw && cw.week === week ? cw : { week, n: {} };
  const g = channelGroup(ch);
  return { week, n: { ...base.n, [g]: (base.n[g] ?? 0) + Math.max(1, takes) } };
}

/** This week's measured shares (SPEC-EAR-AND-READING §5, the weekly balance); null before any take this week. */
export function weekShares(cw: ChannelWeek | null | undefined, week: string): { ear: number; page: number; memory: number; n: number } | null {
  if (!cw || cw.week !== week) return null;
  const ear = cw.n.ear ?? 0, page = cw.n.page ?? 0, memory = cw.n.memory ?? 0;
  const n = ear + page + memory;
  return n ? { ear: ear / n, page: page / n, memory: memory / n, n } : null;
}

/** The measured week as words, beside the target: "measured: by ear 64% · reading 22% · memory 14%". */
export function weekLine(s: { ear: number; page: number; memory: number }, lang: 'he' | 'en'): string {
  const p = (v: number) => `${Math.round(v * 100)}%`;
  return lang === 'he' ? `נמדד: משמיעה ${p(s.ear)} · קריאה ${p(s.page)} · מהזיכרון ${p(s.memory)}` : `Measured: by ear ${p(s.ear)} · reading ${p(s.page)} · memory ${p(s.memory)}`;
}

/** The channel a drill take was recorded under: the one whose count went up between the item's two states. */
export function takeChannelOf(prev: ItemState['channels'] | undefined, next: ItemState['channels'] | undefined): Channel | null {
  for (const c of ['page-sight', 'page-known', 'ear-fresh', 'ear-known', 'unaided'] as Channel[]) if ((next?.[c]?.n ?? 0) > (prev?.[c]?.n ?? 0)) return c;
  return null;
}

/** A clean take from memory (nothing shown) earns this much more (SPEC-EAR-AND-READING §5: "a small extra"). */
export const MEMORY_XP = 2;
/**
 * XP by channel (SPEC-EAR-AND-READING §5): the same base everywhere; a take in the player's weaker channel earns ×(1 +
 * gap / 2), the gap between the two profile numbers (0–1) — at most ×1.5, back to ×1 as the gap closes; a clean take
 * from memory earns MEMORY_XP more. The strong channel is never cut.
 */
export function channelXp(xp: number, ch: Channel | null, profile: { ear: number | null; reading: number | null }, clean: boolean): number {
  if (!ch || xp <= 0) return xp;
  const g = channelGroup(ch);
  if (g === 'memory') return xp + (clean ? MEMORY_XP : 0);
  const strong = strongOf(profile);
  const gap = profile.ear !== null && profile.reading !== null ? Math.min(1, Math.abs(profile.ear - profile.reading)) : 0;
  return g !== strong ? Math.round(xp * (1 + gap / 2)) : xp;
}

// ───────────────────────────── the daily sight dose and the level-test checks ─────────────────────────────

/** The reading family of an instrument (fresh reading material, SPEC-EAR-AND-READING §3.1). */
export const READING_FAMILY: Record<Instrument, FamilyId> = { piano: 'k-read', guitar: 'g-reading', bass: 'b-read', drums: 'd-read' };
/** The by-ear phrase family of an instrument (drums: none). */
export const EAR_FAMILY: Record<Instrument, FamilyId | null> = { piano: 'k-phrase', guitar: 'g-phrase', bass: 'b-phrase', drums: null };

const dayIndex = (day: string): number => Math.floor(Date.parse(`${day}T12:00:00Z`) / 86400000) || 0;
const mod12 = (k: number) => ((k % 12) + 12) % 12;

/** The first item of a level (from `from`) whose state is empty — a spec × key not played yet, the key of `key` first. */
function unseenIn(fam: { levels: import('./drills/generate').LevelDef[] }, from: number, items: Record<string, ItemState>, order: DrillSettings['keyOrder'], key: number | null, salt: number): Drill | null {
  for (let li = from; li >= 0; li--) {
    const lv = fam.levels[li];
    const keys = levelKeys(lv, order);
    const ordered = key !== null && keys.includes(mod12(key)) ? [mod12(key), ...keys.filter((k) => k !== mod12(key))] : keys;
    const specs = lv.specs.map((_, i) => lv.specs[(i + salt) % lv.specs.length]);
    for (const k of ordered)
      for (const s of specs) {
        try {
          const d = generate({ ...s, key: k });
          if (!items[d.itemId]?.takes) return d;
        } catch {
          /* a spec that can't be generated here: next */
        }
      }
  }
  return null;
}

/** C5: the level's spec of the day with the day's salt, in the day's key (the level's first key when it has no such key);
 *  null when it can't be generated or was already played. */
export function saltedSight(lv: LevelDef, order: DrillSettings['keyOrder'], key: number | null, di: number, items: Record<string, ItemState>): Drill | null {
  if (!lv?.specs.length) return null;
  const spec = lv.specs[di % lv.specs.length];
  const keys = levelKeys(lv, order);
  const k = key !== null && keys.includes(mod12(key)) ? mod12(key) : keys.length ? keys[di % keys.length] : 0;
  try {
    const d = generate({ ...spec, key: k, seed: 50 + (di % 5000) });
    return items[d.itemId]?.takes ? null : d;
  } catch {
    return null;
  }
}

/** The sight dose's inputs. `tier` = the player's current Reading tier (the Sight-reading row's level, progressView
 *  `readingArea`; null = not measured yet); absent (the level test's sight check) = the one-below pick. */
export interface SightOpts {
  instrument: Instrument;
  items: Record<string, ItemState>;
  order: DrillSettings['keyOrder'];
  start?: number;
  /** SPEC-REPERTOIRE-READING §4.3: the current reading tier (null = none yet: one tier below the content tier of
   *  the drill ladder's level, the placed / drilled start). */
  tier?: number | null;
  /** The key of the day (null = the level's key of the day). */
  key?: number | null;
  day?: string;
}

/** How many fresh excerpts of one level the tiered pick looks at in a day (salt 0 = the day's legacy excerpt). */
const SIGHT_SALTS = 5;

/** A fresh excerpt of a level for day `di`, salt `j` (0 = the day's one excerpt as before): the piano a new option seed
 *  (its parity picks the metre of the quick study), the other instruments the day's salt (`spec.seed`, C5). Null when it
 *  can't be generated or was already played. */
function freshOfLevel(lv: LevelDef, o: SightOpts, di: number, j: number): Drill | null {
  const dj = di + 1009 * j;
  if (o.instrument !== 'piano') return saltedSight(lv, o.order, o.key ?? null, dj, o.items);
  const spec = lv.specs[dj % lv.specs.length];
  const keys = levelKeys(lv, o.order);
  if (!spec || !keys.length) return null;
  const key = o.key != null && keys.includes(mod12(o.key)) ? mod12(o.key) : keys[dj % keys.length];
  try {
    const d = generate({ ...spec, key, option: (spec.option ?? 0) + 2 * (50 + (dj % 5000)) });
    return o.items[d.itemId]?.takes ? null : d;
  } catch {
    return null;
  }
}

/** The §3.3 reading tier of a generated excerpt, memoised by item id (bounded: the excerpts of a few days). */
const READ_TIER = new Map<string, number>();
function excerptTier(d: Drill, inst: Instrument): number {
  const k = `${inst}|${d.itemId}`;
  let t = READ_TIER.get(k);
  if (t === undefined) {
    if (READ_TIER.size > 4000) READ_TIER.clear();
    t = readingTierOfDrill(d, inst as ReadInstrument);
    READ_TIER.set(k, t);
  }
  return t;
}

/**
 * SPEC-REPERTOIRE-READING §4.3 "the dose picks fresh excerpts at the current tier and one tier above, 2:1": the wanted
 * tier is the current reading tier, one above every third day (as the library excerpt's pick, excerpts.ts). The tier is
 * the excerpt's own §3.3 reading tier (`readingTierOfDrill`, the scale the Reading rank counts in), so the levels are
 * searched nearest content tier first (the day rotating among equals, so several levels are met), a few fresh excerpts
 * each, and the first at exactly the wanted tier is taken; none: the nearest (below before above). Every level through
 * the one offer gate. Null when no level has a fresh excerpt.
 */
function tieredSight(fam: FamilyDef, o: SightOpts & { tier: number | null }, di: number): { d: Drill; li: number } | null {
  const n = fam.levels.length;
  const ct = fam.levels.map((l) => contentTier(l.id));
  // not measured yet: a tier below the drill ladder's level (the placed / drilled start; sight-reading is set below
  // the level placed into)
  const base = o.tier ?? Math.max(0, (ct[fam.levels.indexOf(currentLevel(fam, o.items, o.order, o.start))] ?? 1) - 1);
  const want = Math.min(8, base + (di % 3 === 2 ? 1 : 0));
  const dist = (i: number) => (ct[i] === null ? 99 : Math.abs(ct[i]! - want));
  const turn = (i: number) => (((i - di) % n) + n) % n;
  const order = fam.levels.map((_, i) => i).sort((a, b) => dist(a) - dist(b) || turn(a) - turn(b));
  const miss = (t: number) => (t <= want ? want - t : t - want + 0.5);
  let best: { d: Drill; li: number; m: number } | null = null;
  for (const li of order) {
    // PM §15.4 dose.sight: every level through the one offer gate (no reading level carries an edge today)
    if (!levelOffered(fam.id, fam.levels[li], 'dose.sight', o.items)) continue;
    for (let j = 0; j < SIGHT_SALTS; j++) {
      const d = freshOfLevel(fam.levels[li], o, di, j);
      if (!d) continue;
      const m = miss(excerptTier(d, o.instrument));
      if (m === 0) return { d, li };
      if (!best || m < best.m) best = { d, li, m };
    }
  }
  return best;
}

/** The level today's sight dose reads from (the offer gate checks this level); null = no dose today. */
export function sightLevelOf(o: SightOpts): LevelDef | null {
  const fam = familyById(READING_FAMILY[o.instrument]);
  if (!fam || !fam.levels.length) return null;
  if (o.tier !== undefined) {
    const p = tieredSight(fam, { ...o, tier: o.tier }, o.day ? dayIndex(o.day) : 0);
    return p ? fam.levels[p.li] : null;
  }
  const cur = currentLevel(fam, o.items, o.order, o.start);
  return fam.levels[Math.max(0, fam.levels.indexOf(cur) - 1)];
}

/**
 * Today's sight dose: one short NEW reading excerpt in the key of the day. With the reading tier (App, dailyPlan,
 * Drills): §4.3's current tier and one above, 2:1 (`tieredSight`). Without (the level test's sight check): a level below
 * the ladder's (sight-reading is set below the level placed into). The piano's graded reading is generated fresh every
 * day (a new seed); the other instruments take the day's salt, else a reading item not played yet. Null when there is
 * nothing new to read.
 */
export function sightDrill(o: SightOpts & { key: number | null; day: string }): Drill | null {
  const fam = familyById(READING_FAMILY[o.instrument]);
  if (!fam || !fam.levels.length) return null;
  const di = dayIndex(o.day);
  const titled = (d: Drill, lv: LevelDef): Drill => ({ ...d, title: { en: `Sight dose · ${lv.title.en}`, he: `קריאה יומית · ${lv.title.he}` } });
  if (o.tier !== undefined) {
    const p = tieredSight(fam, { ...o, tier: o.tier }, di);
    return p ? titled(p.d, fam.levels[p.li]) : null;
  }
  const cur = currentLevel(fam, o.items, o.order, o.start);
  const li = Math.max(0, fam.levels.indexOf(cur) - 1);
  // PM §15.4 dose.sight: the level through the one offer gate (no reading level carries an edge today: a no-op guard)
  if (!levelOffered(fam.id, fam.levels[li], 'dose.sight', o.items)) return null;
  // the day's excerpt of the level (SPEC-SKILL-MAP C5: guitar, bass and drums take the day's salt at the same level,
  // never walking down: new material from the level's spec every day)
  let d = freshOfLevel(fam.levels[li], o, di, 0);
  // (an item this salt can't make: a reading item not played yet — none left: no dose)
  d ??= unseenIn(fam, li, o.items, o.order, o.key, di);
  if (!d) return null;
  return titled(d, cur);
}

/** The level test's by-ear check: one phrase not heard before, a level below the placed level of the ear family. */
export function earCheckDrill(o: { instrument: Instrument; items: Record<string, ItemState>; order: DrillSettings['keyOrder']; level?: number; key: number; salt?: number }): Drill | null {
  const id = EAR_FAMILY[o.instrument];
  const fam = id ? familyById(id) : undefined;
  if (!fam || !fam.levels.length) return null;
  const li = Math.max(0, Math.min(fam.levels.length - 1, (o.level ?? 1) - 2));
  // PM §15.4 dose.ear: through the gate (no by-ear level carries an edge today)
  if (!levelOffered(fam.id, fam.levels[li], 'dose.ear', o.items, o.key)) return null;
  return unseenIn(fam, li, o.items, o.order, o.key, o.salt ?? 0);
}

/** The level test's sight check: one reading exercise not seen before, a level below the placed reading level. */
export function sightCheckDrill(o: { instrument: Instrument; items: Record<string, ItemState>; order: DrillSettings['keyOrder']; level?: number; key: number; day: string }): Drill | null {
  return sightDrill({ instrument: o.instrument, items: o.items, order: o.order, start: o.level, key: o.key, day: o.day });
}

/** Settings.sightDose: the day's pick, kept so the dose stays the same item all day (and "done" once played). */
export interface StoredSight {
  day: string;
  spec: Drill['spec'];
  title: { en: string; he: string };
}

/**
 * Today's sight dose: the kept pick when it is today's (regenerated from its spec), else a new pick to keep. `done` =
 * the item has a take (it had none when picked).
 */
export function sightForToday(stored: StoredSight | null | undefined, o: Parameters<typeof sightDrill>[0]): { drill: Drill; keep: StoredSight | null; done: boolean } | null {
  if (stored && stored.day === o.day) {
    try {
      const d = { ...generate(stored.spec), title: stored.title };
      return { drill: d, keep: null, done: (o.items[d.itemId]?.takes ?? 0) > 0 };
    } catch {
      /* the stored spec no longer generates: pick again */
    }
  }
  const d = sightDrill(o);
  if (!d) return null;
  return { drill: d, keep: { day: o.day, spec: d.spec, title: d.title }, done: false };
}
