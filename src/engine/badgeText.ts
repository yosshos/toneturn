// SPEC-BADGES §1.1 "Fact templates", §2.5, §5.3, §5.7: the badge words. Pure: names (plain ones from the catalogue,
// composed L01–L04 from `LEVEL_WORDS` / `levelLabel()` and the axis name), the fact line as segments (dynamic names
// render in `<span data-name>`, numbers in `<bdi dir="ltr">`), "Next up" wording, family headers, tier numerals and
// dates. No emoji, no metal words, never "x / y" or "x of y" in rendered text (B1, B2).

import { areaDef } from './areaMap';
import { STYLE_TEXT, type StyleId } from './styles';
import { courseOf, type CourseId } from './courses';
import { LEVEL_WORDS, levelLabel } from './levelLabel';
import { activeLocale } from '../i18n/translate';
import type { BadgeDef, BadgeFamily, EarnedBadge, FactArgs, Lang, Remains, RemainsUnit } from './badgeTypes';
import { COURSE_IDS as REGISTRY_COURSE_IDS } from './registry';
import { AXIS_NAME } from './drills/axisNames';
import type { ExprAxis } from './drills/expr';

/** §5.3: the shelf order of the family cards. */
export const FAMILY_ORDER: BadgeFamily[] = ['L', 'F', 'D', 'T', 'C', 'R', 'E', 'B', 'V', 'P', 'S', 'G', 'K'];

/** §5.3 headers (K shows under D on the shelf; its header is used only in galleries). */
export const FAMILY_HEADER: Record<BadgeFamily, { en: string; he: string }> = {
  L: LEVEL_WORDS.levelsFamily,
  F: { en: 'Firsts', he: 'ראשונים' },
  D: { en: 'Depth', he: 'עומק' },
  T: { en: 'Tempo', he: 'טמפו' },
  C: { en: 'Path', he: 'מסלול' },
  R: { en: 'Pieces & songs', he: 'יצירות ושירים' },
  E: { en: 'Hearing & reading', he: 'שמיעה וקריאה בתווים' },
  B: { en: 'Breadth', he: 'רוחב' },
  V: { en: 'Voice', he: 'קול' },
  P: { en: 'Persistence', he: 'התמדה' },
  S: { en: 'Together', he: 'ביחד' },
  G: { en: 'Games', he: 'משחקים' },
  K: { en: 'Depth', he: 'עומק' },
};

/** The family a def is shown under (K specials show under D, §1.3 K "Display"). */
export const shelfFamily = (f: BadgeFamily): BadgeFamily => (f === 'K' ? 'D' : f);

/** §5.3 the order inside P (O4: steady weeks and hours lead). */
export const P_ORDER = ['P02', 'P03', 'P01', 'P04', 'P05', 'P06'];

const ROMAN = ['I', 'II', 'III', 'IV'];
export const tierRoman = (k: number): string => ROMAN[Math.max(0, Math.min(3, k - 1))] ?? String(k);

/** The disc's aria-label tier phrase ("II of IV" / "II מתוך IV"): only in aria-labels, never rendered (§5.3). */
export const tierAria = (k: number, of: number, lang: Lang): string =>
  of <= 1 ? '' : lang === 'he' ? `${tierRoman(k)} מתוך ${tierRoman(of)}` : `${tierRoman(k)} of ${tierRoman(of)}`;

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  he: ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'],
};

/** "3 Dec 2026" (the year only when it is not the current one). Local day of an ISO time or a `YYYY-MM-DD` day. */
export function dateText(iso: string, lang: Lang, now = new Date()): string {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : localDayOf(iso);
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return '';
  // a translated locale (the screen runs on English underneath): the locale's own short date
  const loc = activeLocale();
  if (loc) {
    try {
      return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(loc, { day: 'numeric', month: 'short', ...(y === now.getFullYear() ? {} : { year: 'numeric' }), timeZone: 'UTC' });
    } catch {
      /* an engine without the locale: the English form below */
    }
  }
  const mon = MONTHS[lang][m - 1];
  return y === now.getFullYear() ? `${d} ${mon}` : `${d} ${mon} ${y}`;
}
/** "Nov 2026" from `YYYY-MM`. */
export function monthText(month: string, lang: Lang): string {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  const loc = activeLocale();
  if (loc) {
    try {
      return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(loc, { month: 'short', year: 'numeric', timeZone: 'UTC' });
    } catch {
      /* fall through */
    }
  }
  return `${MONTHS[lang][m - 1]} ${y}`;
}
function localDayOf(iso: string): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return '';
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

export const courseName = (c: string, lang: Lang): string => {
  try {
    return courseOf(c as CourseId)?.short[lang] ?? c;
  } catch {
    return c;
  }
};
const axisName = (course: string, area: string): string => areaDef(course as CourseId, area)?.name ?? area;
/** SPEC-MULTI-TRACK §3.7: a track's own level badge names its track after the course or area (" · Jazz"). */
const trackPart = (track: string | undefined, lang: Lang): string => (track ? ` · ${STYLE_TEXT[track as StyleId]?.[lang] ?? track}` : '');

/** The badge's name as plain text (aria-labels, share files, the "Also" line). Composed names use only the axis
 *  name, `levelLabel()` and `LEVEL_WORDS` (D9). */
export function badgeName(b: { def: Pick<BadgeDef, 'id' | 'name'>; inst?: string }, lang: Lang): string {
  const { def, inst } = b;
  if (def.name !== 'composed') return def.name[lang];
  const parts = (inst ?? '').split(':');
  switch (def.id) {
    case 'L01':
      return `${axisName(parts[0], parts[1] ?? '')}${trackPart(parts[2], lang)} · ${LEVEL_WORDS.first[lang]}`;
    case 'L02':
      return `${axisName(parts[0], parts[1] ?? '')}${trackPart(parts[3], lang)} · ${levelLabel(Number(parts[2]) || 0, lang)}`;
    case 'L03':
      return `${courseName(parts[0], lang)}${trackPart(parts[2], lang)} · ${levelLabel(Number(parts[1]) || 0, lang)}`;
    case 'L04':
      return LEVEL_WORDS.allAreas[lang].replace('{n}', '1');
    default:
      return def.id;
  }
}

/** A per-instance badge whose name is shared by its instances (F22 New Expression, one per axis): the instance's own
 *  name, shown under the name on a tile and after it in the sheet, so the tiles can be told apart. Null otherwise. */
export function badgeSub(b: { def: Pick<BadgeDef, 'id'>; inst?: string }, lang: Lang): string | null {
  if (b.def.id === 'F22' && b.inst) return axisLabel(b.inst, lang);
  return null;
}

/** The kicker of the card and share: "Badge · Piano" / "תג · פסנתר". */
export function badgeKicker(course: string | null | undefined, lang: Lang): string {
  const word = lang === 'he' ? 'תג' : 'Badge';
  return course ? `${word} · ${courseName(course, lang)}` : word;
}

/** The course an instance belongs to (its first segment, when it names a course). */
export function instCourse(def: Pick<BadgeDef, 'courses'>, inst?: string): CourseId | null {
  const c = inst?.split(':')[0];
  if (c && (REGISTRY_COURSE_IDS as readonly string[]).includes(c)) return c as CourseId;
  if (Array.isArray(def.courses) && def.courses.length === 1) return def.courses[0];
  return null;
}

export type FactSeg = { t: 'text' | 'name' | 'num'; s: string };
/** The app's piece-title lookup (storage/pieceTitles): a fact that names a piece by id (`pieceId`, P06) shows its title. */
let pieceTitleOf: (id: string, lang: Lang) => string | undefined = () => undefined;
export const setPieceTitles = (f: (id: string, lang: Lang) => string | undefined): void => {
  pieceTitleOf = f;
};
/** The improvisation rule names (ruleCards / variationAxes conName), set by the app: a fact names a rule by its id
 *  (D10). Without it the plain word "rule" stands in, never the id. */
let ruleNameOf: (id: string, lang: Lang) => string | undefined = () => undefined;
export const setRuleNames = (f: (id: string, lang: Lang) => string | undefined): void => {
  ruleNameOf = f;
};
const RULE_WORD = { en: 'The rule', he: 'הכלל' };
/** The drill families' titles (plan.ts familyById), set by the app: a fact names an item by its family id. Without it the
 *  id stands (tests, galleries that do not set it). */
let itemNameOf: (family: string, lang: Lang) => string | undefined = () => undefined;
export const setItemNames = (f: (family: string, lang: Lang) => string | undefined): void => {
  itemNameOf = f;
};
/** An axis's name from the one axis-name table (axisNames.ts). */
export const axisLabel = (axis: string, lang: Lang): string => AXIS_NAME[axis as ExprAxis]?.[lang] ?? axis;
const NAME_KEYS = new Set(['item', 'key', 'level', 'tune', 'piece', 'lick', 'phrase', 'unit', 'topic', 'friend', 'axis', 'rule', 'variant']);
const NUM_KEYS = new Set(['bpm', 'from', 'n', 'k']);

/** The fact line as segments (§1.1): a missing fill-in drops its piece together with the separator before it. */
export function factParts(def: Pick<BadgeDef, 'fact'>, fact: FactArgs | undefined, lang: Lang, now = new Date()): FactSeg[] {
  const tpl = def.fact[lang];
  const args: FactArgs = { ...(fact ?? {}) };
  if (typeof args.date === 'string') args.date = dateText(args.date, lang, now);
  if (typeof args.month === 'string') args.month = monthText(args.month, lang);
  if (typeof args.course === 'string') args.course = courseName(args.course, lang);
  // a piece named by id shows its title — or no name at all, never the id (review N5)
  if (args.pieceId !== undefined) {
    if (args.piece === undefined) args.piece = pieceTitleOf(String(args.pieceId), lang);
    delete args.pieceId;
  }
  // §12.3: an axis and a rule show their names; a variant's axes stay one name each (no isolate holds a list)
  if (args.item !== undefined) args.item = itemNameOf(String(args.item), lang) ?? args.item;
  // (a record from before 2026-12-25 may hold the key's number: no key then, never the number)
  if (typeof args.key === 'number') delete args.key;
  if (args.axis !== undefined) args.axis = axisLabel(String(args.axis), lang);
  if (args.rule !== undefined) args.rule = ruleNameOf(String(args.rule), lang) ?? RULE_WORD[lang];
  // split by the " · " separator so a missing value drops its whole piece
  const pieces = tpl.split(' · ').filter((piece) => {
    const keys = [...piece.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    return keys.every((k) => args[k as keyof FactArgs] !== undefined && args[k as keyof FactArgs] !== '');
  });
  const out: FactSeg[] = [];
  pieces.forEach((piece, i) => {
    if (i > 0) out.push({ t: 'text', s: ' · ' });
    let last = 0;
    for (const m of piece.matchAll(/\{(\w+)\}/g)) {
      if (m.index! > last) out.push({ t: 'text', s: piece.slice(last, m.index) });
      const k = m[1];
      const v = String(args[k as keyof FactArgs]);
      if (k === 'variant')
        v.split(',').filter(Boolean).forEach((a, j) => {
          if (j > 0) out.push({ t: 'text', s: ' + ' });
          out.push({ t: 'name', s: axisLabel(a, lang) });
        });
      else if (NUM_KEYS.has(k) && m.index! > last && out[out.length - 1]?.t === 'text' && /♩ ?$/.test(out[out.length - 1].s)) {
        // a tempo ("♩{bpm}") is ONE isolate that starts with the note: the ♩ outside the number's own isolate showed "92♩" in
        // a Hebrew line (owner 2026-12-15); the note moves into the number's segment, one tempo per segment (never a list)
        const note = out.pop()!;
        const at = note.s.search(/♩ ?$/);
        if (at > 0) out.push({ t: 'text', s: note.s.slice(0, at) });
        out.push({ t: 'num', s: `${note.s.slice(at)}${v}` });
      } else out.push({ t: NAME_KEYS.has(k) ? 'name' : NUM_KEYS.has(k) ? 'num' : 'text', s: v });
      last = m.index! + m[0].length;
    }
    if (last < piece.length) out.push({ t: 'text', s: piece.slice(last) });
  });
  return out;
}
export const factText = (def: Pick<BadgeDef, 'fact'>, fact: FactArgs | undefined, lang: Lang, now = new Date()): string =>
  factParts(def, fact, lang, now)
    .map((x) => x.s)
    .join('');

const UNIT: Record<RemainsUnit, { en: [string, string]; he: [string, string] }> = {
  keys: { en: ['key', 'keys'], he: ['סולם', 'סולמות'] },
  exercises: { en: ['exercise', 'exercises'], he: ['תרגיל', 'תרגילים'] },
  weeks: { en: ['steady week', 'steady weeks'], he: ['שבוע יציב', 'שבועות יציבים'] },
  days: { en: ['day', 'days'], he: ['יום', 'ימים'] },
  hours: { en: ['hour', 'hours'], he: ['שעה', 'שעות'] },
  fullDays: { en: ['full day', 'full days'], he: ['יום מלא', 'ימים מלאים'] },
  months: { en: ['month', 'months'], he: ['חודש', 'חודשים'] },
  licks: { en: ['lick', 'licks'], he: ['ליק', 'ליקים'] },
  concepts: { en: ['concept', 'concepts'], he: ['מושג', 'מושגים'] },
  units: { en: ['unit', 'units'], he: ['יחידה', 'יחידות'] },
  topics: { en: ['topic', 'topics'], he: ['נושא', 'נושאים'] },
  standards: { en: ['standard', 'standards'], he: ['סטנדרט', 'סטנדרטים'] },
  fresh: { en: ['fresh item', 'fresh items'], he: ['פריט חדש', 'פריטים חדשים'] },
  sight: { en: ['item at sight', 'items at sight'], he: ['פריט ממבט ראשון', 'פריטים ממבט ראשון'] },
  puzzles: { en: ['puzzle', 'puzzles'], he: ['חידה', 'חידות'] },
  friends: { en: ['friend', 'friends'], he: ['חבר', 'חברים'] },
  assignments: { en: ['assignment', 'assignments'], he: ['משימה', 'משימות'] },
  pieces: { en: ['piece', 'pieces'], he: ['יצירה', 'יצירות'] },
  phrases: { en: ['phrase', 'phrases'], he: ['משפט', 'משפטים'] },
  games: { en: ['game', 'games'], he: ['משחק', 'משחקים'] },
  courses: { en: ['course', 'courses'], he: ['קורס', 'קורסים'] },
  bpm: { en: ['bpm', 'bpm'], he: ['פעימות', 'פעימות'] },
  levels: { en: ['level', 'levels'], he: ['רמה', 'רמות'] },
  steps: { en: ['step', 'steps'], he: ['צעד', 'צעדים'] },
  kinds: { en: ['kind of expression', 'kinds of expression'], he: ['סוג הבעה', 'סוגי הבעה'] },
  // (§12.4 rows with their own sentence: remainsText words them)
  together: { en: ['', ''], he: ['', ''] },
  fullTempo: { en: ['', ''], he: ['', ''] },
  rulePlus: { en: ['', ''], he: ['', ''] },
};
const ONE_HE: Partial<Record<RemainsUnit, string>> = {
  keys: 'עוד סולם אחד', exercises: 'עוד תרגיל אחד', weeks: 'עוד שבוע יציב אחד', days: 'עוד יום אחד', hours: 'עוד שעה אחת',
  fullDays: 'עוד יום מלא אחד', months: 'עוד חודש אחד', licks: 'עוד ליק אחד', concepts: 'עוד מושג אחד', units: 'עוד יחידה אחת',
  topics: 'עוד נושא אחד', standards: 'עוד סטנדרט אחד', puzzles: 'עוד חידה אחת', friends: 'עוד חבר אחד', games: 'עוד משחק אחד',
  courses: 'עוד קורס אחד', pieces: 'עוד יצירה אחת', phrases: 'עוד משפט אחד', assignments: 'עוד משימה אחת', levels: 'עוד רמה אחת', steps: 'עוד צעד אחד', kinds: 'עוד סוג הבעה אחד',
};

/** §2.5 "2 more keys" / "עוד 2 סולמות". */
export function remainsText(r: Remains, lang: Lang): string {
  const n = Math.max(1, Math.ceil(r.n));
  // §12.4: D09 / D10 name the next size itself, not a count still to go
  if (r.unit === 'together') return lang === 'he' ? `ביצוע נקי עם ${n} יחד` : `A clean take with ${n} together`;
  if (r.unit === 'fullTempo') return lang === 'he' ? `\u200f${n} יחד במלוא הטמפו` : `${n} together at full tempo`;
  if (r.unit === 'rulePlus') return lang === 'he' ? `הכלל ועוד ${n}, נקי` : `The rule + ${n}, clean`;
  const u = UNIT[r.unit] ?? UNIT.exercises;
  if (lang === 'he') return n === 1 && ONE_HE[r.unit] ? ONE_HE[r.unit]! : `עוד ${n} ${u.he[n === 1 ? 0 : 1]}`;
  return `${n} more ${u.en[n === 1 ? 0 : 1]}`;
}

/** §5.3 header count: "8 badges" / "8 תגים"; "1 badge" / "תג אחד". */
export function badgeCount(n: number, lang: Lang): string {
  if (lang === 'he') return n === 1 ? 'תג אחד' : `${n} תגים`;
  return n === 1 ? '1 badge' : `${n} badges`;
}

/** §6.2 the SessionEnd line: "+2 badges on the shelf" / "‏2 תגים חדשים על המדף". */
export function shelfLine(n: number, lang: Lang): string {
  if (lang === 'he') return n === 1 ? 'תג חדש על המדף' : `‏${n} תגים חדשים על המדף`;
  return n === 1 ? '+1 badge on the shelf' : `+${n} badges on the shelf`;
}

/** §6.2 the "Also" line: at most two names. */
export function alsoLine(names: readonly string[], lang: Lang): string | null {
  const two = names.filter(Boolean).slice(0, 2);
  if (!two.length) return null;
  return `${lang === 'he' ? 'וגם' : 'Also'}: ${two.join(' · ')}`;
}

/** §6.5 the feed line. */
export const activityLine = (name: string, lang: Lang): string => (lang === 'he' ? `קיבלו תג: ${name}` : `earned a badge: ${name}`);

/** §6.2 card priority (D15): F04, F05 > L01 > the rest of F > D / T > C / R / E / B / V / K > P02, P03, P01, P04, P05 > S.
 *  G02 never cards. Ties: earlier evidence first. */
export function cardRank(e: Pick<EarnedBadge, 'def'>): number {
  const { id, family } = e.def;
  if (id === 'F04' || id === 'F05') return 0;
  if (id === 'L01') return 1;
  if (family === 'F') return 2;
  if (family === 'L') return 3;
  if (family === 'D' || family === 'T') return 4;
  if (family === 'C' || family === 'R' || family === 'E' || family === 'B' || family === 'V' || family === 'K') return 5;
  if (family === 'P') return 6 + Math.max(0, P_ORDER.indexOf(id)) / 10;
  if (family === 'S') return 7;
  return 8;
}

/** Card priority order: rank, then earlier evidence first. */
export const byCardRank = (a: Pick<EarnedBadge, 'def' | 'at'>, b: Pick<EarnedBadge, 'def' | 'at'>): number => cardRank(a) - cardRank(b) || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);

/** The session's one card and its "Also" names (≤ 2 more), by priority; null when nothing may card. D22 (§12.5): badges
 *  sharing one evidence id are one moment — the highest cards, and the others of its event lead the "Also" line. */
export function cardPick(cands: readonly EarnedBadge[]): { badge: EarnedBadge; also: EarnedBadge[] } | null {
  const list = cands.filter((e) => e.def.family !== 'G').sort(byCardRank);
  if (!list.length) return null;
  const [badge, ...rest] = list;
  const same = rest.filter((e) => !!badge.ev && e.ev === badge.ev);
  return { badge, also: [...same, ...rest.filter((e) => !same.includes(e))].slice(0, 2) };
}
