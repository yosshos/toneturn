// The one navigation registry (owner 2026-12-04: the side menu must always match the menus inside each screen). Every
// menu in the app chrome reads its entries from here: the side menu (Sidebar.tsx), the Practice page's cards and tools
// strip (Arcade.tsx PlayScreen), the Progress page's links (App.tsx), the phone menu sheet (Menu.tsx) and the search
// palette's screens (CommandPalette.tsx). An entry's id is what the menus hand to App's one opener (navOpen), so a menu
// item and its card open the same screen the same way (the first-time quick lesson, the voice's drills…).
// Per-course visibility comes from the course tables (courseRows.ts: COURSE_ROWS, COURSE_NAV), never from course ids
// written here. tests/navSync.test.ts renders every menu for every course and mode and fails on any drift. Pure.
import type { CourseId } from '../engine/courses';
import type { TabId } from './Arcade';
import { COURSE_NAV, courseRows, type ToolId } from './courseRows';
import { DRILLS_BLURB } from './drillAreas';

export type { ToolId };
export type NavId =
  | TabId
  | 'songs' | 'repertoire' | 'drills' | 'learned' | 'classical' | 'improv' | 'licks' | 'puzzle' | 'exams' | 'gamelist'
  | 'insights' | 'badges' | 'diary' | 'recordings' | 'log'
  | ToolId
  | 'placement' | 'diagnostics' | 'settings';

export type Tx = { en: string; he: string };
type Tx2 = { en: [string, string]; he: [string, string] };

/** What decides which entries a course shows: the course, the Ear course's exam prep, the jazz pack. */
export interface NavCtx {
  course: CourseId;
  examPrep?: boolean;
  jazz?: 'off' | 'on' | 'focus';
}
export const navCtxOf = (c: { active: CourseId; examPrep: boolean; jazzOn: boolean; jazzFocus: boolean }): NavCtx => ({ course: c.active, examPrep: c.examPrep, jazz: c.jazzFocus ? 'focus' : c.jazzOn ? 'on' : 'off' });

export interface NavEntry {
  id: NavId;
  /** The menus' name (side menu, menu sheet, palette). */
  label: Tx;
  /** A Practice card's line under its name (places). */
  blurb?: Tx;
  /** The Practice page's key for this entry (data-hub, its card colour and art, its status line). */
  hub?: string;
  /** The tools strip's short name, when the menus' name is longer. */
  short?: Tx;
  /** The search palette's line, when it says more than the label. */
  search?: Tx;
  /** More words the palette finds it by, in any language (never shown, so not translated): its earlier names. */
  aliases?: string[];
}

// ───────────────────────────── Practice: the course's places ─────────────────────────────

/** A place's card words (name, line); the course's own words below win. */
const PLACE_TX: Record<string, Tx2> = {
  repertoire: { en: ['Repertoire', 'Every piece: tunes, standards, my charts, scores and recordings'], he: ['רפרטואר', 'כל היצירות: מנגינות, סטנדרטים, המהלכים, התווים וההקלטות שלי'] },
  drills: { en: ['Drills', 'Your instrument and your voice, stage by stage'], he: ['תרגילים', 'הכלי שלכם והקול שלכם, שלב אחר שלב'] },
  improv: { en: ['Improvise', 'Rules, phrasing, trading fours — over any chart'], he: ['אלתור', 'כללים, פרייזינג, חילופי ארבע — על כל מהלך'] },
  licks: { en: ['Licks', 'The library, mine, challenges, transcribe — 12 keys'], he: ['ליקים', 'הספרייה, שלי, אתגרים, תמלול — ב־12 סולמות'] },
  games: { en: ['Games', 'Ear, rhythm and memory games'], he: ['משחקים', 'משחקי שמיעה, קצב וזיכרון'] },
  lessons: { en: ['Lessons', 'Short theory lessons by topic'], he: ['שיעורים', 'שיעורי תיאוריה קצרים לפי נושא'] },
  exams: { en: ['Programs & exams', 'Bagrut and conservatory entrance, section by section'], he: ['תכניות לימוד ומבחנים', 'בגרות ומבחני כניסה לקונסרבטוריון, חלק אחר חלק'] },
  puzzle: { en: ['Progression of the day', 'One daily puzzle to solve and share'], he: ['מהלך היום', 'חידה יומית לפתור ולשתף'] },
  // Owner 2026-12-01: the classical library is a card in the same grid (keys; the guitar's in Beta).
  classical: { en: ['Classical library', 'Pieces and études by difficulty'], he: ['ספרייה קלאסית', 'יצירות ואטיודים לפי קושי'] },
};
/** Drills in an instrument course without its own row words (the guitar): the instrument only. */
const INSTR_DRILLS_TX: Tx2 = { en: ['Drills', DRILLS_BLURB.guitar.en], he: ['תרגילים', DRILLS_BLURB.guitar.he] };
/** Each course's own words on its places (PIANO_AUDIT I7, DRUMS_AUDIT I10, the final bass check, SPEC-PRACTICE-IA-3 §8). */
export const COURSE_PLACE_TX: Record<CourseId, Record<string, Tx2>> = {
  // The Ear course's Repertoire is played by ear.
  ear: { repertoire: { en: ['Repertoire', 'By ear: tunes, standards, my recordings'], he: ['רפרטואר', 'בשמיעה: מנגינות, סטנדרטים, ההקלטות שלי'] } },
  voice: {
    drills: { en: ['Voice drills', DRILLS_BLURB.voice.en], he: ['תרגילי קול', DRILLS_BLURB.voice.he] },
    licks: { en: ['Licks', 'Sung lines in 12 keys'], he: ['ליקים', 'קווים מושרים ב־12 סולמות'] },
    improv: { en: ['Improvise', 'Scat over a progression'], he: ['אלתור', 'סקאט על מהלך'] },
  },
  keys: { drills: { en: ['Drills', DRILLS_BLURB.keys.en], he: ['תרגילים', DRILLS_BLURB.keys.he] } },
  guitar: {
    drills: INSTR_DRILLS_TX,
    classical: { en: ['Classical guitar', 'Pieces by difficulty · Beta'], he: ['גיטרה קלאסית', 'יצירות לפי קושי · בטא'] },
  },
  bass: { drills: { en: ['Drills', DRILLS_BLURB.bass.en], he: ['תרגילים', DRILLS_BLURB.bass.he] } },
  drums: {
    drills: { en: ['Drills', DRILLS_BLURB.drums.en], he: ['תרגילים', DRILLS_BLURB.drums.he] },
    repertoire: { en: ['Repertoire', 'Grooves and songs'], he: ['רפרטואר', 'גרובים ושירים'] },
    improv: { en: ['Improvise', 'Fills, solos, trading fours'], he: ['אלתור', 'מעברים, סולו, חילופי ארבע'] },
    games: { en: ['Games', 'Rhythm games and the kit Highway'], he: ['משחקים', 'משחקי קצב והייווי למערכת'] },
  },
};
/** A Practice row → the screen id the menus open. */
const PLACE_ID: Record<string, NavId> = { drills: 'drills', licks: 'licks', repertoire: 'repertoire', improv: 'improv', lessons: 'learned', puzzle: 'puzzle', exams: 'exams', games: 'gamelist', classical: 'classical' };
/** The palette's wider lines (what lives inside a place). */
const PLACE_SEARCH: Partial<Record<NavId, Tx>> = {
  licks: { en: 'Licks · transcribe', he: 'ליקים · תמלול' },
  repertoire: { en: 'Repertoire · charts, lead sheets, my pieces, my song', he: 'רפרטואר · מהלכים, דפי אקורדים, היצירות שלי, השיר שלי' },
  exams: { en: 'Exams: Bagrut & conservatory', he: 'מבחנים: בגרות וקונסרבטוריון' },
  classical: { en: 'Classical library · pieces and études', he: 'ספרייה קלאסית · יצירות ואטיודים' },
};

const placeEntry = (row: string, course: CourseId): NavEntry | null => {
  const tx = COURSE_PLACE_TX[course][row] ?? PLACE_TX[row];
  const id = PLACE_ID[row];
  if (!tx || !id) return null;
  // A course's own name for a place still answers to the shared name in search (review 2026-12-04: the voice's
  // "תרגילי קול" must be found by "תרגילים").
  const base = PLACE_TX[row];
  const aliases = base ? [base.en[0], base.he[0]].filter((w) => w !== tx.en[0] && w !== tx.he[0]) : [];
  return { id, hub: row, label: { en: tx.en[0], he: tx.he[0] }, blurb: { en: tx.en[1], he: tx.he[1] }, ...(PLACE_SEARCH[id] ? { search: PLACE_SEARCH[id] } : {}), ...(aliases.length ? { aliases } : {}) };
};

/**
 * The course's places, in the order the Practice page shows its cards: the rows (courseRows.ts, Games left for last),
 * the course's extra places (the classical library), then Games. The side menu's Practice lists exactly these.
 */
export function practicePlaces(ctx: NavCtx): NavEntry[] {
  const rows = courseRows(ctx.course, !!ctx.examPrep, ctx.jazz ?? 'off');
  const keys = [...rows.filter((r) => r !== 'games'), ...COURSE_NAV[ctx.course].extras, ...(rows.includes('games') ? ['games'] : [])];
  return keys.map((r) => placeEntry(r, ctx.course)).filter((e): e is NavEntry => !!e);
}

// ───────────────────────────── Tools ─────────────────────────────

const TOOL: Record<ToolId, NavEntry> = {
  tuner: { id: 'tuner', label: { en: 'Tuner', he: 'טיונר' } },
  chordfinder: { id: 'chordfinder', label: { en: 'Chord finder', he: 'מאתר אקורדים' } },
  chordbuilder: { id: 'chordbuilder', label: { en: 'Chord builder', he: 'בונה אקורדים' } },
  metronome: { id: 'metronome', label: { en: 'Metronome', he: 'מטרונום' } },
  drone: { id: 'drone', label: { en: 'Drone', he: 'צליל רקע' } },
  groove: { id: 'groove', label: { en: 'Groove trainer', he: 'מאמן גרוב' }, short: { en: 'Groove', he: 'גרוב' } },
  slowdown: { id: 'slowdown', label: { en: 'Slow down', he: 'האטה' }, search: { en: 'Slow down & loop', he: 'האטה ולופ' } },
  mixer: { id: 'mixer', label: { en: 'Mixer', he: 'מיקסר' } },
};
export const ALL_TOOLS = Object.keys(TOOL) as ToolId[];
/** The course's tools, in order: the Practice tools strip, the side menu's Tools and the menu sheet's Tools. */
export const practiceTools = (ctx: NavCtx): NavEntry[] => COURSE_NAV[ctx.course].tools.map((t) => TOOL[t]);

// ───────────────────────────── Progress, check yourself, you ─────────────────────────────

/** The Progress page's links, in its order (2026-11-29: one list with one icon column). */
export type ProgressLinkId = 'diary' | 'insights' | 'log' | 'recordings';
export const PROGRESS_LINKS: (NavEntry & { id: ProgressLinkId })[] = [
  // AUDIT-5: measured practice time, the quality ledger and the journal.
  { id: 'diary', label: { en: 'Practice diary', he: 'יומן אימון' } },
  { id: 'insights', label: { en: 'Insights', he: 'תובנות' } },
  // Phase 3: logging practice done away from the app sits beside the diary.
  { id: 'log', label: { en: 'Practice log', he: 'רישום אימון' } },
  // SPEC-PHRASE-STUDIO §6 / §17: every take, kept on the device.
  { id: 'recordings', label: { en: 'My recordings', he: 'ההקלטות שלי' } },
];
/** Check yourself (the menu sheet's group since 2026-11-08): the level test and the mic & sound check. */
export const CHECK_LINKS: NavEntry[] = [
  { id: 'placement', label: { en: 'Find my level', he: 'מציאת הרמה שלי' }, aliases: ['בדיקת רמה', 'מבחן רמה', 'level test', 'placement'] },
  // The screen's own name (strings.ts `diagnostics`); the palette also finds it by what it checks.
  { id: 'diagnostics', label: { en: 'Voice check', he: 'בדיקת קול' }, search: { en: 'Mic & sound check', he: 'בדיקת מיקרופון וצליל' } },
];
const ENTRY = {
  home: { id: 'home', label: { en: 'Today', he: 'היום' } },
  arcade: { id: 'arcade', label: { en: 'Practice', he: 'תרגול' } },
  path: { id: 'path', label: { en: 'Path', he: 'מסלול' } },
  skills: { id: 'skills', label: { en: 'Progress', he: 'התקדמות' } },
  friends: { id: 'friends', label: { en: 'Community & league', he: 'קהילה וליגה' } },
  badges: { id: 'badges', label: { en: 'Badges', he: 'תגים' } },
  settings: { id: 'settings', label: { en: 'Settings', he: 'הגדרות' } },
} satisfies Record<string, NavEntry>;
/** The menu sheet's "You" group. */
export const YOU_LINKS: NavEntry[] = [ENTRY.badges, ENTRY.settings];
/** Screens only the search palette offers (no menu holds them). */
export const PALETTE_ONLY: NavEntry[] = [{ id: 'songs', label: { en: 'Songbook', he: 'שירון' } }];

// ───────────────────────────── the side menu's tree ─────────────────────────────

export type SectionKey = 'home' | 'arcade' | 'path' | 'skills' | 'friends' | 'badges' | 'tools' | 'check' | 'settings';
export interface NavSection {
  key: SectionKey;
  head: NavEntry;
  /** Where it sits: the course's screens, what every course shares, the tools, check yourself, settings. */
  zone: 'course' | 'shared' | 'tools' | 'check' | 'settings';
  /** A heading only (no screen of its own): it opens and closes its children; on the narrow rail it opens `rail`. */
  group?: { rail: NavId };
  children?: NavEntry[];
}
/** The side menu (SPEC-DESKTOP §3.1, SPEC-PATH-TODAY-PRACTICE §1): Today · Practice · Path · Progress, then the shared
 *  screens, the tools, check yourself and settings — every child list is the one its screen shows. */
export function navTree(ctx: NavCtx): NavSection[] {
  return [
    { key: 'home', head: ENTRY.home, zone: 'course' },
    { key: 'arcade', head: ENTRY.arcade, zone: 'course', children: practicePlaces(ctx) },
    { key: 'path', head: ENTRY.path, zone: 'course' },
    { key: 'skills', head: ENTRY.skills, zone: 'course', children: PROGRESS_LINKS },
    { key: 'friends', head: ENTRY.friends, zone: 'shared' },
    { key: 'badges', head: ENTRY.badges, zone: 'shared' },
    // The rail has no room for nested items: Tools opens the Practice page, whose strip holds them.
    { key: 'tools', head: { id: 'tuner', label: { en: 'Tools', he: 'כלים' } }, zone: 'tools', group: { rail: 'arcade' }, children: practiceTools(ctx) },
    { key: 'check', head: { id: 'diagnostics', label: { en: 'Check yourself', he: 'בדיקה' } }, zone: 'check', group: { rail: 'diagnostics' }, children: CHECK_LINKS },
    { key: 'settings', head: ENTRY.settings, zone: 'settings' },
  ];
}

/** Every entry a course shows anywhere (the search palette's screens), each id once. */
export function allNavEntries(ctx: NavCtx): NavEntry[] {
  const out = new Map<NavId, NavEntry>();
  for (const s of navTree(ctx)) {
    if (!s.group) out.set(s.head.id, s.head);
    for (const c of s.children ?? []) if (!out.has(c.id)) out.set(c.id, c);
  }
  for (const e of PALETTE_ONLY) out.set(e.id, e);
  return [...out.values()];
}

// ───────────────────────────── where an id leads, and what lights ─────────────────────────────

/** The route an id opens in a course (the voice's Drills are the vocal programs; Lessons is 'learned'). */
export const navRoute = (id: NavId, course: CourseId): string => (id === 'drills' ? COURSE_NAV[course].drills : id);
/** Whether a menu entry is the screen on show. */
export const isHere = (e: NavEntry, route: string, course: CourseId): boolean => route === e.id || route === navRoute(e.id, course);

/** Screens inside Practice that no menu lists by name (a place's own pages, the engine screens). */
const PRACTICE_ROUTES = ['games', 'songs', 'repertoire', 'pieces', 'classical', 'charts', 'mysong', 'drills', 'improv', 'licks', 'encore', 'challenges', 'transcribe', 'transcribe-coach', 'learned', 'exams', 'puzzle', 'vocal', 'singalong'];
/** Which side-menu section a screen belongs to (its highlight and the open section); null = outside the menu. */
export function sectionOf(route: string): SectionKey | null {
  if (PRACTICE_ROUTES.includes(route)) return 'arcade';
  if ((ALL_TOOLS as string[]).includes(route)) return 'tools';
  if (CHECK_LINKS.some((c) => c.id === route)) return 'check';
  if (PROGRESS_LINKS.some((c) => c.id === route)) return 'skills';
  return (['home', 'arcade', 'path', 'skills', 'friends', 'badges', 'settings'] as string[]).includes(route) ? (route as SectionKey) : null;
}
