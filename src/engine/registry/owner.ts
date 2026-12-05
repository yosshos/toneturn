// SPEC-COURSE-REGISTRY §4.3 (R1 step 3): who owns a family, from the registry alone, and one LEGACY VIEW per classifier
// that answers exactly what that classifier answered before R1 (D4), wrong answers included: each wrong answer is a named
// KNOWN_GAP (index.ts), marked at its branch, and fixed alone in step 13. Imports at runtime only ./index (CR-IMPORT-1);
// never a catalogue, an adapter or a table. A prefix check here is `startsWith(<registry prefix>)`, so the R3 ratchets see
// no course prefix outside the registry.
import { COURSE_DEFS, COURSE_IDS, INSTRUMENT_DEFS, INSTRUMENT_IDS, UNOWNED_FAMILIES, type CourseId, type HubInst, type IdsIn, type InstrumentDef, type InstrumentId, type KnownGap } from './index';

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
