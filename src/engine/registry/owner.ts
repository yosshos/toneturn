// SPEC-COURSE-REGISTRY §4.3 (R1 step 3): who owns a family, from the registry alone, and one LEGACY VIEW per classifier
// that answers exactly what that classifier answered before R1 (D4), wrong answers included: each wrong answer is a named
// KNOWN_GAP (index.ts), marked at its branch, and fixed alone in step 13. Imports at runtime only ./index (CR-IMPORT-1);
// never a catalogue, an adapter or a table. A prefix check here is `startsWith(<registry prefix>)`, so the R3 ratchets see
// no course prefix outside the registry.
import { COURSE_DEFS, COURSE_IDS, INSTRUMENT_DEFS, INSTRUMENT_IDS, UNOWNED_FAMILIES, type CourseEntry, type CourseId, type CourseMode, type Flag, type HubInst, type IdsIn, type InstrumentDef, type InstrumentId, type InstrumentProfile, type KnownGap, type NeckProfile, type SettingKey } from './index';

type KeyInst = IdsIn<'inKeyInstrument'>; // not keyMastery's KeyInstrument (that one derives from here)
type Fam = { family: string };
type Item = { family: string; itemId: string };
export interface Owner {
  course: CourseId;
  instrument: InstrumentId;
}
/** The course every legacy view falls back to (today: keys / piano). Named once; the fallbacks are KNOWN_GAPS or unknown ids. */
const LEGACY_CATCH_ALL: CourseId = 'keys';
/** The gap a branch answers (documentation at the branch; R3 pins the values). */
const gap = <T>(_name: KnownGap, value: T): T => value;

export const instrumentDef = (i: InstrumentId): InstrumentDef => INSTRUMENT_DEFS[i];
/** The union key of an instrument: storedAs ?? id (D7). */
const unionKey = (i: InstrumentId): string => INSTRUMENT_DEFS[i].storedAs ?? i;
/** The main (stored) instrument of a course, or null (ear; and an id with no row, as the legacy views answered before R1:
 *  a stored course id the registry does not know has no predicate and no instrument, it does not throw). */
const mainInstrument = (c: CourseId): InstrumentId | null => (COURSE_DEFS as Partial<typeof COURSE_DEFS>)[c]?.modes[0].instrument ?? null;
/** The stored instrument of a course's main mode: a Drill hub (keys → piano), or null (ear, voice). */
const mainStored = (c: CourseId): HubInst | null => {
  const i = mainInstrument(c);
  return i ? INSTRUMENT_DEFS[i].storedAs : null;
};

// ── W6: the instrument profile (index.ts InstrumentProfile), the one way the engine asks what an instrument is like ──
const defOf = (v: string | null | undefined): InstrumentDef => INSTRUMENT_DEFS[v && Object.prototype.hasOwnProperty.call(INSTRUMENT_DEFS, v) ? (v as InstrumentId) : BOUNDARY_DEFAULTS.instrumentDefault];
/** The profile of an instrument (a stored value, a drill spec's `instrument`, an instrument id). Nothing given, or an id with
 *  no row: the default instrument's (a drill without an instrument is a piano drill, D5). */
export const profileOf = (v: string | null | undefined): InstrumentProfile => defOf(v).profile;
/** Sung: its takes count for singing, its range is the singer's own. */
export const singsOn = (v: string | null | undefined): boolean => profileOf(v).counts.skill === 'singing';
/** The mode a course is played in with these settings (D8): the one whose setting value is chosen (the double bass by its tuning),
 *  else the main one. */
export const modeOf = (c: CourseId, s: ModeSettings = {}): CourseMode => {
  const { modes } = courseEntry(c);
  return modes.find((m) => !!m.fromSetting && m.fromSetting.values.includes(s[m.fromSetting.key] ?? '')) ?? modes[0];
};
export type ModeSettings = { readonly [K in SettingKey]?: string };
/** The mode instrument a tuning is (the double bass's), or null. */
function tuningRow(tuning: string | undefined): InstrumentId | null {
  if (!tuning) return null;
  for (const c of COURSE_IDS) for (const m of COURSE_DEFS[c].modes as readonly CourseMode[]) if (m.fromSetting?.key === 'bassTuning' && m.fromSetting.values.includes(tuning)) return m.instrument;
  return null;
}
/** The profile of the instrument a course plays (its main mode's; with `s`, the mode those settings choose), or null (ear; an id
 *  with no row). */
export function courseProfile(c: string | null | undefined, s?: ModeSettings): InstrumentProfile | null {
  const main = c ? mainInstrument(c as CourseId) : null;
  const i = main && s ? modeOf(c as CourseId, s).instrument : main;
  return i ? INSTRUMENT_DEFS[i].profile : null;
}
/** The kind of instrument a course's main mode plays, or null (ear). */
export function courseKind(c: string | null | undefined): InstrumentDef['kind'] | null {
  const i = c ? mainInstrument(c as CourseId) : null;
  return i ? INSTRUMENT_DEFS[i].kind : null;
}
/** A course's top level (voice 7, every other 8); an id with no row: 8. */
export const courseTop = (c: string): number => (COURSE_DEFS as Partial<Record<string, CourseEntry>>)[c]?.topTier ?? 8;
/** A course whose takes are sung. */
export const singsIn = (c: string | null | undefined): boolean => courseProfile(c)?.counts.skill === 'singing';
/** Chords are held and strummed on its neck (guitar): what a chord question, a chord box or a strummed answer asks. */
export const chordsOnNeck = (p: InstrumentProfile | null): boolean => !!p?.neck && p.voices === 'many';
/** The strings of an instrument on a neck (guitar, bass), or null. */
export const neckOf = (v: string | null | undefined): NeckProfile | null => profileOf(v).neck;
/** The neck a tuning belongs to; a bowed string's tuning (violin, viola, cello: no row yet) reads as the shared play-back
 *  neck's, as before W6. */
export const neckOfTuning = (t: { readonly id: string; readonly instrument: string }): NeckProfile => {
  const row = tuningRow(t.id) ?? t.instrument;
  return (Object.prototype.hasOwnProperty.call(INSTRUMENT_DEFS, row) ? neckOf(row) : null) ?? INSTRUMENT_DEFS[BOUNDARY_DEFAULTS.neckDefault].profile.neck;
};
/** The voice an instrument's notes sound on in the app: `{ inst: 'bass' }` on the bass voice, nothing on the course's own. */
export const soundOf = (v: string | null | undefined): { inst?: 'bass' } => (v && profileOf(v).bassLine ? { inst: 'bass' } : {});
/** The `instrument` field of a stored spec: absent for the default instrument (every stored piano item), else named. */
export const instField = <I extends string>(v: I): { instrument?: Exclude<I, typeof BOUNDARY_DEFAULTS.instrumentDefault> } => (v === BOUNDARY_DEFAULTS.instrumentDefault ? {} : { instrument: v as Exclude<I, typeof BOUNDARY_DEFAULTS.instrumentDefault> });

// ── lookups, built once (§8.4: a Map, not a scan per call) ──
const BY_ID = new Map<string, CourseId>();
const PREFIXES: { prefix: string; course: CourseId }[] = [];
for (const c of COURSE_IDS) {
  for (const id of COURSE_DEFS[c].familyIds) BY_ID.set(id, c);
  for (const prefix of COURSE_DEFS[c].familyPrefixes) PREFIXES.push({ prefix, course: c });
}
PREFIXES.sort((a, b) => b.prefix.length - a.prefix.length); // the longest prefix wins (CR-PREFIX-1: none is a prefix of another)
const UNOWNED = new Set<string>(UNOWNED_FAMILIES);

/** The course whose family prefix the id carries, or null (the prefix alone: 'g-bass' → guitar). */
function prefixCourse(f: string): CourseId | null {
  for (const p of PREFIXES) if (f.startsWith(p.prefix)) return p.course;
  return null;
}
const ownerCourse = (f: string): CourseId | null => (UNOWNED.has(f) ? null : (BY_ID.get(f) ?? prefixCourse(f)));

/** The key instruments' family prefixes ('k', 'g', 'b', 'v'): the course whose main instrument has a key map. */
const KEY_PREFIX = new Map<string, string>();
for (const c of COURSE_IDS) {
  const i = mainInstrument(c);
  if (i && INSTRUMENT_DEFS[i].inKeyInstrument) for (const p of COURSE_DEFS[c].familyPrefixes) KEY_PREFIX.set(unionKey(i), p.replace(/-$/, ''));
}
const GAME_PREFIX = `^(?:${[...KEY_PREFIX.values()].join('|')})-game-`;
const GAME_FAMILY_RE = new RegExp(GAME_PREFIX);
const GAME_RE = new RegExp(`${GAME_PREFIX}(.+)$`);
const KEY_INSTS = INSTRUMENT_IDS.filter((i) => INSTRUMENT_DEFS[i].inKeyInstrument).map(unionKey);
const PHRASE_RE = new RegExp(`^lick:enc-[^:]+:(${KEY_INSTS.join('|')}):`);
/** The lick-segment instruments: the lick instruments, each to the course whose main instrument it is. */
const LICK_COURSE = new Map<string, CourseId>();
for (const c of COURSE_IDS) {
  const i = mainInstrument(c);
  if (i && INSTRUMENT_DEFS[i].inLickInstrument) LICK_COURSE.set(unionKey(i), c);
}

/** The family prefix of a key instrument's game skills ('k' piano, 'g' guitar, 'b' bass, 'v' voice). */
export function keyFamilyPrefix(i: KeyInst): string {
  const p = KEY_PREFIX.get(i);
  if (p === undefined) throw new Error(`no family prefix for key instrument ${i}`);
  return p;
}

/** The true owner, from the registry. null = no owner (custom, transcribe, licks) or an unknown prefix. b-up-* →
 *  { bass, bass } (the owner instrument is the STORED one; the upright mode is a reading of the settings, modeOf, step 9). */
export function familyOwner(x: Fam): Owner | null;
export function familyOwner(x: Fam, o: { legacy: 'courseOfFamily' }): CourseId;
export function familyOwner(x: Item, o: { legacy: 'itemCourse' }): CourseId | null;
export function familyOwner(x: Fam, o: { legacy: 'instrumentOf' }): KeyInst | null;
export function familyOwner(x: Fam, o: { legacy: 'instOfFamily' }): HubInst;
/** null = the course has no predicate (no ear / voice key today: voice counts vocal levels). */
export function familyOwner(x: Fam, o: { legacy: 'drillPrefix'; course: CourseId }): boolean | null;
export function familyOwner(x: Item, o: { legacy: 'evenCv' }): boolean;
export function familyOwner(x: Fam, o: { legacy: 'gameKey' }): boolean;
export function familyOwner(x: Fam, o: { legacy: 'gameTitle' }): string | null;
export function familyOwner(x: Fam, o: { legacy: 'gameVerified' }): string | null;
export function familyOwner(x: Fam | Item, o?: { legacy: string; course?: CourseId }): unknown {
  const f = x.family;
  if (!o) {
    const c = ownerCourse(f);
    const i = c ? mainInstrument(c) : null;
    return c && i ? { course: c, instrument: i } : null;
  }
  switch (o.legacy) {
    // snapshot.ts courseOfFamily: by prefix; voice and everything else → keys
    case 'courseOfFamily': {
      const c = prefixCourse(f); // 'g-bass' → guitar (gBassAsGuitar)
      if (c && mainStored(c) === null) return gap('voiceAsKeysInSnapshot', LEGACY_CATCH_ALL);
      return c ?? gap('unownedAsKeys', LEGACY_CATCH_ALL);
    }
    // badgeCtx.ts itemCourse: tx: → null; lick: by its instrument segment; else by family prefix, else keys
    case 'itemCourse': {
      const id = (x as Item).itemId;
      if (id.startsWith('tx:')) return null;
      if (id.startsWith('lick:')) return LICK_COURSE.get(id.split(':')[2]) ?? gap('lickItemByIdSegment', LEGACY_CATCH_ALL);
      return prefixCourse(f) ?? gap('unownedAsKeys', LEGACY_CATCH_ALL); // 'g-bass' → guitar (gBassAsGuitar)
    }
    // keyMastery.ts instrumentOf: the true owner's key instrument; no keys for drums and the unowned; unknown → piano
    case 'instrumentOf': {
      if (UNOWNED.has(f)) return null;
      const own = familyOwner(x);
      if (!own) return unionKey(mainInstrument(LEGACY_CATCH_ALL)!) as KeyInst;
      return INSTRUMENT_DEFS[own.instrument].inKeyInstrument ? (unionKey(own.instrument) as KeyInst) : null;
    }
    // offerLevel.ts instOfFamily: the prefix course's stored instrument; voice and everything else → piano
    case 'instOfFamily': {
      const c = prefixCourse(f); // 'g-bass' → guitar (gBassAsGuitar)
      const stored = c ? mainStored(c) : null;
      if (c && !stored) return gap('voiceAsPianoInHub', mainStored(LEGACY_CATCH_ALL)!);
      return stored ?? gap('unownedAsKeys', mainStored(LEGACY_CATCH_ALL)!);
    }
    // courseStart.ts DRILL_PREFIX: the course's prefix; keys takes every family no other course prefixes, but custom
    case 'drillPrefix': {
      const course = o.course!;
      if (!mainStored(course)) return null;
      const c = prefixCourse(f); // 'g-bass' → [guitar] (gBassAsGuitar)
      if (course === LEGACY_CATCH_ALL) return (c === null || c === LEGACY_CATCH_ALL) && f !== 'custom'; // licks, transcribe (unownedAsKeys)
      return c === course;
    }
    // progress.ts evenCvWrites: a piano evenness log for every family no other course prefixes, but custom and lick: items
    case 'evenCv': {
      const c = prefixCourse(f);
      if (c !== null && c !== LEGACY_CATCH_ALL) return false;
      if (f === 'custom' || (x as Item).itemId.startsWith('lick:')) return false;
      return f === 'transcribe' ? gap('transcribeAsPianoEvenness', true) : true;
    }
    case 'gameKey':
      return GAME_FAMILY_RE.test(f);
    case 'gameTitle':
    case 'gameVerified':
      return GAME_RE.exec(f)?.[1] ?? null;
  }
  throw new Error(`familyOwner: unknown legacy view ${o.legacy}`);
}

// ── step 3 (b)–(e): the drill and family predicates, each the exact answer of the prefix check it replaces ──
type SpecLike = { family: string; instrument?: string };
/** The main row a stored value names (MainRowOk: at most one), or null: undefined, or a value with no row ('sax' before
 *  SAX). Never a variant ('bass' → bass, never upright). */
function storedRow(v: string | undefined): InstrumentId | null {
  if (!v || !(INSTRUMENT_IDS as readonly string[]).includes(v)) return null;
  const i = v as InstrumentId;
  return INSTRUMENT_DEFS[i].variantOf === null ? i : null;
}
/** The course a family's prefix names (the prefix alone: 'g-bass' → guitar), or null (no course prefix). */
export const familyPrefixCourse = (f: string): CourseId | null => prefixCourse(String(f));
/** The family's true owner course (familyIds before prefixes: 'g-bass' → bass; the unprefixed piano families → keys), or
 *  null (custom, transcribe, licks, an unknown prefix). */
export const familyCourse = (f: string): CourseId | null => ownerCourse(String(f));
/** The stored instrument the family's true owner plays ('g-bass' → bass), or null (ear / voice owners, no owner). */
export const familyStored = (f: string): HubInst | null => {
  const c = familyCourse(f);
  return c ? mainStored(c) : null;
};
/** The stored instrument the family's PREFIX course plays ('g-bass' → guitar), or null. */
export const familyPrefixStored = (f: string): HubInst | null => {
  const c = familyPrefixCourse(f);
  return c ? mainStored(c) : null;
};
/** channelPlan.ts courseOfInstrument (legacy view): the course whose main instrument is stored as v (piano → keys, guitar,
 *  bass, drums); anything else (voice, undefined, a value with no row such as 'sax') → the legacy catch-all, keys. */
export function storedCourse(v: string | undefined): CourseId {
  for (const c of COURSE_IDS) if (v !== undefined && mainStored(c) === v) return c;
  return LEGACY_CATCH_ALL;
}
const kindOfStored = (v: string | null | undefined): InstrumentDef['kind'] | null => {
  const i = storedRow(v ?? undefined);
  return i ? INSTRUMENT_DEFS[i].kind : null;
};
/** A spec on a stored instrument: its spec.instrument is that value, or its family's true owner plays it ('g-bass' →
 *  bass). The legacy-exact form of isBassDrill ×2, isBass, isBassTechDrill (`b-` / 'g-bass' / instrument 'bass'),
 *  isDrumDrill (`d-` / instrument 'drums'), drillInst. Not `spec.instrument ?? owner` (§4.3 drillInstrument): a spec whose
 *  instrument and family disagree answers true for both today, and step 3 changes no answer. */
export const specStoredAs = (s: SpecLike, stored: HubInst): boolean => s.instrument === stored || familyStored(s.family) === stored;
/** A spec on strings on a neck (isGuitarDrill: "on a neck", true for bass too): its stored instrument, or its family's
 *  prefix course, is a strings-on-neck instrument (`g-` / `b-` / instrument guitar or bass). */
export const specOnNeck = (s: SpecLike): boolean => kindOfStored(s.instrument) === 'strings-on-neck' || kindOfStored(familyPrefixStored(s.family)) === 'strings-on-neck';
/** The one stored instrument a drill spec is played on: its family's owner, or the instrument it names. The two disagree on a
 *  shared family played on another instrument (a g- family on the bass) and on the old 'g-bass' starter: the lower neck wins,
 *  as every caller answered before W6. Nothing owned, nothing named: the default instrument. */
export function specInstrument(s: SpecLike): HubInst {
  const k = `${s.instrument ?? ''}|${s.family}`;
  let v = SPEC_INST.get(k);
  if (!v) {
    const c = [s.instrument, familyStored(s.family)].filter((x): x is HubInst => storedRow(x ?? undefined) !== null && x !== BOUNDARY_DEFAULTS.instrumentDefault && INSTRUMENT_DEFS[x as InstrumentId].storedAs === x);
    SPEC_INST.set(k, (v = c.find((x) => profileOf(x).bassLine) ?? c[0] ?? BOUNDARY_DEFAULTS.instrumentDefault));
  }
  return v;
}
const SPEC_INST = new Map<string, HubInst>();
/** The row a drill spec is read from: its stored instrument's, or the mode's its family is written for or its tuning is (the
 *  organ's comping, a line on the double bass). */
export function specRow(s: SpecLike & { tuning?: string }): InstrumentId {
  const main = specInstrument(s);
  const k = `${main}|${s.family}|${s.tuning ?? ''}`;
  let v = SPEC_ROW.get(k);
  if (!v) {
    const own = (COURSE_DEFS[storedCourse(main)].modes as readonly CourseMode[]).find((m) => m.families.some((p) => s.family.startsWith(p)))?.instrument;
    const tuned = tuningRow(s.tuning);
    SPEC_ROW.set(k, (v = own ?? (tuned && INSTRUMENT_DEFS[tuned].storedAs === main ? tuned : main)));
  }
  return v;
}
const SPEC_ROW = new Map<string, InstrumentId>();
/** The profile of the instrument a drill spec is played on. */
export const specProfile = (s: SpecLike & { tuning?: string }): InstrumentProfile => INSTRUMENT_DEFS[specRow(s)].profile;
/** A drill spec of a kit. */
export const specOnKit = (s: SpecLike): boolean => kindOfStored(specInstrument(s)) === 'kit';
/** The profile of the instrument the family's PREFIX course plays ('g-bass' → the guitar's: KNOWN_GAPS gBassAsGuitar); no
 *  prefix: the default instrument's. */
export const prefixProfile = (f: string): InstrumentProfile => profileOf(familyPrefixStored(f));

/** A family whose prefix course plays strings on a neck (`g-` / `b-`, 'g-bass' included). */
export const familyOnNeck = (f: string): boolean => kindOfStored(familyPrefixStored(f)) === 'strings-on-neck';
type NeckStored = { [I in InstrumentId]: (typeof INSTRUMENT_DEFS)[I]['kind'] extends 'strings-on-neck' ? NonNullable<(typeof INSTRUMENT_DEFS)[I]['storedAs']> : never }[InstrumentId];
/** The stored strings-on-neck instrument of the family's PREFIX course (`g-` guitar, 'g-bass' too; `b-` bass), or null. */
export const familyNeckStored = (f: string): NeckStored | null => (familyOnNeck(f) ? (familyPrefixStored(f) as NeckStored) : null);

/** A family of a drum kit (its true owner's instrument is a kit: today the d- families). */
export function isKitFamily(f: string): boolean {
  const o = familyOwner({ family: f });
  return !!o && INSTRUMENT_DEFS[o.instrument].kind === 'kit';
}

/** keyMastery.ts phraseInstrument: an Encore phrase item's key instrument (the id segment), null for any other. */
export const phraseItem = (itemId: string): KeyInst | null => (PHRASE_RE.exec(itemId)?.[1] as KeyInst | undefined) ?? null;
/** keyMastery.ts skillInstrument (its phrase half): the raw, unchecked segment of `licks:phrase:<inst>` (licks:phrase:sax
 *  → 'sax', where phraseItem answers null: two views, because today they disagree, S10); null = not a phrase skill. */
export const phraseSkill = (skill: string): string | null => (skill.startsWith('licks:phrase:') ? skill.split(':')[2] : null);

// ── step 4: the named boundary defaults (D5), and the asserts inside the wiring ──
/** D5: the only fallbacks, each named, each today's value. Data from outside (old storage, a teacher's link, server
 *  metrics) passes through one of these before the wiring. chainInstDefault and drillCourseDefault are not boundaries
 *  in the strict sense (an ear / voice course has no chain instrument; an unknown Drill instrument has no course): they
 *  are named here so the value does not move, until step 6 / 7 give those tables a row per course. */
export const BOUNDARY_DEFAULTS = {
  /** A missing or unknown course id (stored settings, a link): the Ear course (courses.ts courseOf). */
  activeCourseDefault: 'ear',
  /** An Encore wire character with no instrument (a teacher's link, server metrics; assign.ts:156, :383). Not a gap. */
  phraseWireDefault: 'piano',
  /** A daily-plan course with no chain instrument (ear, voice; dailyPlan.ts daLearner, cellAxis). */
  chainInstDefault: 'piano',
  /** A Drill instrument with no course (drillAreas.ts drillCourseOf). */
  drillCourseDefault: 'keys',
  /** An instrument nobody gave (step 4, §2.3): the piano-first parameter defaults (`inst = …` of the Encore, ladder, tier and
   *  lick functions) and a stored settings.instrument that is no lick / neck instrument. Today's value, named. */
  instrumentDefault: 'piano',
  /** A neck nobody named: a guitar family with no owner (a library piece), a tuning with no row (violin, viola, cello). */
  neckDefault: 'guitar',
  /** A course with no sound of its own in the play-back and riff games (ear, voice, drums): the keys sound. */
  soundCourseDefault: 'keys',
} as const;

/** D5: in development and tests an unregistered id throws; in production it is logged and passed through (today's value). */
function assertOr<T>(ok: boolean, what: string, v: T): T {
  if (ok) return v;
  const msg = `registry: ${what}`;
  if (!(import.meta as { env?: { PROD?: boolean } }).env?.PROD) throw new Error(msg);
  console.error(msg);
  return v;
}
/** A course id the registry knows (CR-ASSERT-1: mustCourse('sax' as CourseId) throws; normCourse('sax') is null). */
export const mustCourse = (c: CourseId): CourseId => assertOr(Object.prototype.hasOwnProperty.call(COURSE_DEFS, c), `unknown course ${String(c)}`, c);
/** An instrument id the registry knows. */
export const mustInstrument = (i: InstrumentId): InstrumentId => assertOr((INSTRUMENT_IDS as readonly string[]).includes(i), `unknown instrument ${String(i)}`, i);
/** A course's registry row (mustCourse inside). */
/** A regex alternation of every course id (registry order) plus the legacy ids given (§2.2.2, step 4): a registered
 *  course is in every list built from it, where a literal list answered null for a course it did not name. */
export const courseIdAlternation = (...legacy: string[]): string => [...COURSE_IDS, ...legacy].join('|');
/** The one stored main instrument a family is built for (FamilyDef.instruments; path.ts, step 4): no default. A list with
 *  none, or more than one, registered stored instrument throws in dev and tests (D5). Every catalogue family today lists
 *  exactly one (guitar 44, bass 50, drums 29), so the answer is today's. */
export function familyInstrumentOf(instruments: readonly string[]): HubInst {
  const own = instruments.filter((v) => {
    const i = storedRow(v);
    return i !== null && INSTRUMENT_DEFS[i].storedAs === i;
  });
  return assertOr(own.length === 1, `family instruments [${instruments.join(', ')}]: not exactly one stored instrument`, (own[0] ?? instruments[0]) as HubInst);
}
/** The union keys of the instruments with a flag, in registry order (step 4: the rule lists of §2.2.3 derive from here;
 *  LICK_INSTRUMENTS = idsIn('inLickInstrument') = piano, guitar, bass, voice). */
export function idsIn<F extends Flag>(flag: F): IdsIn<F>[] {
  return INSTRUMENT_IDS.filter((i) => INSTRUMENT_DEFS[i][flag]).map(unionKey) as IdsIn<F>[];
}
/** One value per instrument with the flag, from its row (a table no longer written by hand beside the registry). */
export const mapInstruments = <F extends Flag, T>(flag: F, f: (p: InstrumentProfile, i: IdsIn<F>) => T): { readonly [I in IdsIn<F>]: T } =>
  Object.fromEntries(idsIn(flag).map((i) => [i, f(profileOf(i), i)])) as { readonly [I in IdsIn<F>]: T };
/** The Drill hubs (HubInst), in registry order: the main instruments stored under their own id (piano, guitar, bass, drums). */
export const HUB_INSTRUMENTS: readonly HubInst[] = INSTRUMENT_IDS.filter((i) => INSTRUMENT_DEFS[i].variantOf === null && INSTRUMENT_DEFS[i].storedAs === i) as HubInst[];
/** One value per Drill hub, from its row. */
export const mapHubs = <T>(f: (p: InstrumentProfile, i: HubInst) => T): { readonly [I in HubInst]: T } =>
  Object.fromEntries(HUB_INSTRUMENTS.map((i) => [i, f(profileOf(i), i)])) as { readonly [I in HubInst]: T };
export const courseEntry = (c: CourseId): CourseEntry => COURSE_DEFS[mustCourse(c)];
/** A per-course table mapped value by value, in the table's own key order (step 6: no cast to a course record at
 *  the call site; tsc sees a full table in and a full table out). */
export function mapCourses<T, U>(t: { readonly [C in CourseId]: T }, f: (v: T, c: CourseId) => U): { [C in CourseId]: U } {
  const out: Partial<{ [C in CourseId]: U }> = {};
  for (const c of Object.keys(t) as CourseId[]) out[c] = f(t[c], c);
  return out as { [C in CourseId]: U };
}

// ── step 4 (c): the ternary chains that classify (§2.3), each today's answer, from the registry ──
type LickInst = IdsIn<'inLickInstrument'>;
type NeckCourse = { [C in CourseId]: (typeof COURSE_DEFS)[C]['modes'][0]['instrument'] extends infer I ? (I extends InstrumentId ? ((typeof INSTRUMENT_DEFS)[I]['kind'] extends 'strings-on-neck' ? C : never) : never) : never }[CourseId];
const isCourse = (c: unknown): c is CourseId => typeof c === 'string' && Object.prototype.hasOwnProperty.call(COURSE_DEFS, c);
const LICK_KEYS: readonly string[] = idsIn('inLickInstrument');
/** The stored instrument of a course's main mode (keys → piano, guitar, bass, drums), or null (ear, voice, jazz, unknown). */
export const courseStored = (c: string | null | undefined): HubInst | null => (isCourse(c) ? mainStored(c) : null);
/** The lick instrument of a course's main mode (keys → piano, guitar, bass, voice), or null (ear, drums, jazz, unknown). */
export function courseLick(c: string | null | undefined): LickInst | null {
  if (!isCourse(c)) return null;
  const i = mainInstrument(c);
  return i && INSTRUMENT_DEFS[i].inLickInstrument ? (unionKey(i) as LickInst) : null;
}
/** A stored value that is a lick instrument (piano, guitar, bass, voice), or null. */
export const lickStored = (v: string | null | undefined): LickInst | null => (v != null && LICK_KEYS.includes(v) ? (v as LickInst) : null);
const LADDER_KEYS: readonly string[] = idsIn('inLadderInst');
/** A stored value that has key ladders (piano, guitar, bass), or null. */
export const ladderStored = (v: string | null | undefined): IdsIn<'inLadderInst'> | null => (v != null && LADDER_KEYS.includes(v) ? (v as IdsIn<'inLadderInst'>) : null);
/** A stored value naming a main strings-on-neck instrument (guitar, bass), or null. */
export function neckStored(v: string | null | undefined): NeckStored | null {
  const i = storedRow(v ?? undefined);
  return i && INSTRUMENT_DEFS[i].kind === 'strings-on-neck' && INSTRUMENT_DEFS[i].storedAs === i ? (i as NeckStored) : null;
}
/** A course whose main instrument is strings on a neck (guitar, bass), or null. */
export const neckCourse = (c: string | null | undefined): NeckCourse | null => (isCourse(c) && neckStored(courseStored(c)) ? (c as NeckCourse) : null);
/** The item input a Drill hub listens to (piano → keys, guitar / bass → guitar, drums → drums); any other value reads the
 *  default instrument's (keys). */
export const hubItemInput = (v: string | null | undefined): (typeof INSTRUMENT_DEFS)[HubInst]['itemInput'] => {
  const hub = HUB_INSTRUMENTS.find((h) => h === v);
  return INSTRUMENT_DEFS[hub ?? BOUNDARY_DEFAULTS.instrumentDefault].itemInput;
};
/** Rule list `all-but-ear` (§2.2.3): the courses whose main mode plays an instrument, registry order (path.ts
 *  PLAYING_COURSES; read with includes only). */
export const PLAYING_COURSES: CourseId[] = COURSE_IDS.filter((c) => mainInstrument(c) !== null);
/** Rule list `all-but-drums` (§2.2.3): the courses whose main instrument is not a kit (ear included), registry order
 *  (repLibrary.ts STD_COURSES, IMPROV_COURSES; read with includes only). */
export const NON_KIT_COURSES: CourseId[] = COURSE_IDS.filter((c) => {
  const i = mainInstrument(c);
  return i === null || INSTRUMENT_DEFS[i].kind !== 'kit';
});

