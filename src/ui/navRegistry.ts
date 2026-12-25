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
import { hasTracks, trackImprov, type TrackId } from '../engine/styles';
import { soleTrack } from '../engine/tracks';

export type { ToolId };
export type NavId =
  | TabId
  | 'songs' | 'repertoire' | 'drills' | 'learned' | 'classical' | 'improv' | 'encore' | 'puzzle' | 'exams' | 'gamelist'
  | 'insights' | 'badges' | 'diary' | 'recordings' | 'log'
  | ToolId
  | 'alltools'
  | 'placement' | 'diagnostics' | 'settings';

export type Tx = { en: string; he: string };
type Tx2 = { en: [string, string]; he: [string, string] };

/** What decides which entries a course shows: the course, the Ear course's exam prep, the jazz pack. */
export interface NavCtx {
  course: CourseId;
  examPrep?: boolean;
  jazz?: 'off' | 'on' | 'focus';
  /** The learner's own tracks on the course (tracks.ts): the places and their lines follow them. Absent = a course without tracks. */
  tracks?: readonly TrackId[];
}
export const navCtxOf = (c: { active: CourseId; examPrep: boolean; jazzOn: boolean; jazzFocus: boolean; tracks?: readonly TrackId[] }): NavCtx => ({ course: c.active, examPrep: c.examPrep, jazz: c.jazzFocus ? 'focus' : c.jazzOn ? 'on' : 'off', ...(c.tracks?.length ? { tracks: c.tracks } : {}) });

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
  repertoire: { en: ['Repertoire', 'Jazz and classical: standards, pieces and études'], he: ['רפרטואר', 'ג׳אז וקלאסי: סטנדרטים, יצירות ואטיודים'] },
  drills: { en: ['Drills', 'By exercise or by key · licks included'], he: ['תרגילים', 'לפי תרגיל או לפי סולם · כולל ליקים'] },
  improv: { en: ['Improvise', 'Over a progression, over a chart, call and response'], he: ['אלתור', 'על מהלך, על צ׳ארט, שאלה ותשובה'] },
  // IA 2026-12-07 (owner): licks fold into Drills (a Licks topic and My phrases); the Licks row's card is Encore.
  licks: { en: ['Encore', 'Capture a phrase and practice it in every key'], he: ['הדרן', 'לתפוס פראזה ולתרגל אותה בכל הסולמות'] },
  games: { en: ['Games', 'Ear, reading, rhythm'], he: ['משחקים', 'אוזן, קריאה, קצב'] },
  lessons: { en: ['Lessons', 'A short explanation, then you play'], he: ['שיעורים', 'הסבר קצר, ואז מנגנים'] },
  exams: { en: ['Programs & exams', 'Bagrut and conservatory entrance, section by section'], he: ['תכניות לימוד ומבחנים', 'בגרות ומבחני כניסה לקונסרבטוריון, חלק אחר חלק'] },
  puzzle: { en: ['Progression of the day', 'One progression, in every key'], he: ['מהלך היום', 'מהלך אחד, בכל הסולמות'] },
  // Owner 2026-12-01: the classical library is a card in the same grid (keys; the guitar's in Beta).
  classical: { en: ['Library', 'Pieces, études and jazz roots by level'], he: ['ספרייה', 'יצירות, אטיודים ושורשי ג׳אז לפי רמה'] },
};
/** Drills in an instrument course without its own row words (the guitar): the instrument only. */
const INSTR_DRILLS_TX: Tx2 = PLACE_TX.drills;
/** Each course's own words on its places (PIANO_AUDIT I7, DRUMS_AUDIT I10, the final bass check, SPEC-PRACTICE-IA-3 §8). */
export const COURSE_PLACE_TX: Record<CourseId, Record<string, Tx2>> = {
  // The Ear course's Repertoire is played by ear.
  ear: { repertoire: { en: ['Repertoire', 'By ear: tunes, standards, my recordings'], he: ['רפרטואר', 'בשמיעה: מנגינות, סטנדרטים, ההקלטות שלי'] } },
  voice: {
    drills: { en: ['Voice drills', DRILLS_BLURB.voice.en], he: ['תרגילי קול', DRILLS_BLURB.voice.he] },
    licks: { en: ['Encore', 'Capture a sung phrase, practice it in every key'], he: ['הדרן', 'לתפוס פראזה מושרת ולתרגל בכל הסולמות'] },
    improv: { en: ['Improvise', 'Scat over a progression'], he: ['אלתור', 'סקאט על מהלך'] },
  },
  // IA 2026-12-07: the instruments' Drills hold the licks too (one hint line: by exercise or by key, licks included)
  guitar: {
    drills: INSTR_DRILLS_TX,
    classical: { en: ['Classical guitar', 'Pieces by difficulty · Beta'], he: ['גיטרה קלאסית', 'יצירות לפי קושי · בטא'] },
  },
  // SPEC-IMPROV-FOLD §8: the Drills line says the improvisation is inside (the Improvise place is gone on the piano)
  keys: { drills: { en: ['Drills', 'By exercise or by key · licks and improvisation included'], he: ['תרגילים', 'לפי תרגיל או לפי סולם · כולל ליקים ואלתור'] } },
  bass: { drills: PLACE_TX.drills },
  drums: {
    drills: { en: ['Drills', DRILLS_BLURB.drums.en], he: ['תרגילים', DRILLS_BLURB.drums.he] },
    repertoire: { en: ['Repertoire', 'Grooves and songs'], he: ['רפרטואר', 'גרובים ושירים'] },
    improv: { en: ['Improvise', 'Fills, solos, trading fours'], he: ['אלתור', 'מעברים, סולו, חילופי ארבע'] },
    games: { en: ['Games', 'Rhythm games and the kit Highway'], he: ['משחקים', 'משחקי קצב והייווי למערכת'] },
  },
};
/** A Practice row → the screen id the menus open. */
const PLACE_ID: Record<string, NavId> = { drills: 'drills', licks: 'encore', repertoire: 'repertoire', improv: 'improv', lessons: 'learned', puzzle: 'puzzle', exams: 'exams', games: 'gamelist', classical: 'classical' };
/** The palette's wider lines (what lives inside a place). */
const PLACE_SEARCH: Partial<Record<NavId, Tx>> = {
  encore: { en: 'Encore · my phrases · licks', he: 'הדרן · הפראזות שלי · ליקים' },
  repertoire: { en: 'Repertoire · charts, lead sheets, my pieces, my song', he: 'רפרטואר · מהלכים, דפי אקורדים, היצירות שלי, השיר שלי' },
  exams: { en: 'Exams: Bagrut & conservatory', he: 'מבחנים: בגרות וקונסרבטוריון' },
  classical: { en: 'Library · pieces, études, jazz roots', he: 'ספרייה · יצירות, אטיודים, שורשי ג׳אז' },
};

/** A place's line for a learner with ONE track on a course with tracks (owner 2026-12-19, AUDIT-FIRSTRUN S5): the line names
 *  that track's content only; two tracks keep the shared line. */
const TRACK_PLACE_TX: Partial<Record<TrackId, Record<string, Tx2>>> = {
  classical: {
    repertoire: { en: ['Repertoire', 'Classical pieces and études'], he: ['רפרטואר', 'יצירות קלאסיות ואטיודים'] },
    classical: { en: ['Library', 'Pieces and études by level'], he: ['ספרייה', 'יצירות ואטיודים לפי רמה'] },
    // the shared line says "licks included": the licks are the jazz track's
    drills: { en: ['Drills', 'By exercise or by key'], he: ['תרגילים', 'לפי תרגיל או לפי סולם'] },
  },
  jazz: {
    repertoire: { en: ['Repertoire', 'Jazz standards, charts and my pieces'], he: ['רפרטואר', 'סטנדרטים של ג׳אז, צ׳ארטים והיצירות שלי'] },
  },
};
const placeEntry = (row: string, course: CourseId, tracks?: readonly TrackId[]): NavEntry | null => {
  const only = hasTracks(course) ? soleTrack(tracks) : null;
  // the track's own line comes first: the course's line (the piano Drills line, "licks and improvisation included") is the shared one
  const tx = (only ? TRACK_PLACE_TX[only]?.[row] : undefined) ?? COURSE_PLACE_TX[course][row] ?? PLACE_TX[row];
  const id = PLACE_ID[row];
  if (!tx || !id) return null;
  // A course's own name for a place still answers to the shared name in search (review 2026-12-04: the voice's
  // "תרגילי קול" must be found by "תרגילים").
  const base = PLACE_TX[row];
  const aliases = [...(base ? [base.en[0], base.he[0]].filter((w) => w !== tx.en[0] && w !== tx.he[0]) : []), ...(row === 'licks' ? ['Licks', 'ליקים', 'My phrases', 'הפראזות שלי'] : [])];
  return { id, hub: row, label: { en: tx.en[0], he: tx.he[0] }, blurb: { en: tx.en[1], he: tx.he[1] }, ...(PLACE_SEARCH[id] ? { search: PLACE_SEARCH[id] } : {}), ...(aliases.length ? { aliases } : {}) };
};

/**
 * The course's places, in the order the Practice page shows its cards: the rows (courseRows.ts, Games left for last),
 * the course's extra places (the classical library), then Games. The side menu's Practice lists exactly these.
 */
export function practicePlaces(ctx: NavCtx): NavEntry[] {
  // owner 2026-12-19: a place the learner's tracks have no mode for is not listed (a classical-only learner has repertoire,
  // not improvisation: trackRecord.improvModeOf, the same rule as the daily workout's improvisation share)
  const noImprov = hasTracks(ctx.course) && !!ctx.tracks?.length && ctx.tracks.every((t) => trackImprov(t) === 'repertoire');
  const rows = courseRows(ctx.course, !!ctx.examPrep, ctx.jazz ?? 'off').filter((r) => !(noImprov && r === 'improv'));
  const keys = [...rows.filter((r) => r !== 'games'), ...COURSE_NAV[ctx.course].extras, ...(rows.includes('games') ? ['games'] : [])];
  // IA 2026-12-07: the Practice page shows its places in three quiet groups (Play / Train / Study); the side menu keeps
  // the same order (a stable sort by group, the rows' own order inside a group). Exam prep keeps Exams first: Study leads.
  const groupOrder: string[] = ctx.examPrep ? ['study', 'play', 'train'] : ['play', 'train', 'study'];
  const order = (r: string) => groupOrder.indexOf(practiceGroupOf(r));
  const grouped = keys.map((r, i) => ({ r, i })).sort((a, b) => order(a.r) - order(b.r) || a.i - b.i).map((x) => x.r);
  return grouped.map((r) => placeEntry(r, ctx.course, ctx.tracks)).filter((e): e is NavEntry => !!e);
}

/** The Practice page's groups (IA 2026-12-07, owner): quiet labels over the place tiles. A row in no list is a Train place. */
export const PRACTICE_GROUPS: { id: 'play' | 'train' | 'study'; name: { en: string; he: string }; items: string[] }[] = [
  // Phase 3 (SPEC-PRACTICE-IA-3 §2): the four places; Charts, My pieces, My song and the standards live in Repertoire.
  { id: 'play', name: { en: 'Play', he: 'לנגן' }, items: ['repertoire', 'improv', 'classical'] },
  { id: 'train', name: { en: 'Train', he: 'להתאמן' }, items: ['drills', 'licks', 'games'] },
  { id: 'study', name: { en: 'Study', he: 'ללמוד' }, items: ['lessons', 'exams', 'puzzle'] },
];
export const practiceGroupOf = (row: string): 'play' | 'train' | 'study' => PRACTICE_GROUPS.find((g) => g.items.includes(row))?.id ?? 'train';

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
  // SPEC-IMPROV-FOLD §4 (owner Q3, Q5): free play over a chart with the band, ungraded — the chart player; All tools only
  charts: { id: 'charts', label: { en: 'Play-along', he: 'נגינה עם להקה' }, search: { en: 'Play-along · free play with a band', he: 'נגינה עם להקה · נגינה חופשית' } },
};
export const ALL_TOOLS = Object.keys(TOOL) as ToolId[];
/** §6.3: the last tile of every strip, the full tool list (every tool of every course). */
export const ALL_TOOLS_ENTRY: NavEntry = { id: 'alltools', label: { en: 'All tools', he: 'כל הכלים' } };
/** The All tools page's groups (§6.3: Pitch · Time · Listen); every tool sits in exactly one. */
export const TOOL_GROUPS: { id: 'pitch' | 'time' | 'listen'; name: Tx; tools: NavEntry[] }[] = [
  { id: 'pitch', name: { en: 'Pitch', he: 'גובה' }, tools: (['tuner', 'drone', 'chordfinder', 'chordbuilder'] as const).map((t) => TOOL[t]) },
  { id: 'time', name: { en: 'Time', he: 'זמן' }, tools: (['metronome', 'groove', 'charts'] as const).map((t) => TOOL[t]) },
  { id: 'listen', name: { en: 'Listen', he: 'האזנה' }, tools: (['slowdown', 'mixer'] as const).map((t) => TOOL[t]) },
];
/** The course's tools strip, in order, then "All tools": the Practice tools strip, the side menu's Tools and the menu
 *  sheet's Tools (one list, §6.3). */
export const practiceTools = (ctx: NavCtx): NavEntry[] => [...COURSE_NAV[ctx.course].tools.map((t) => TOOL[t]), ALL_TOOLS_ENTRY];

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
  { id: 'diagnostics', label: { en: 'Instruments & devices', he: 'כלים וציוד' }, search: { en: 'Mic, MIDI & sound check', he: 'בדיקת מיקרופון, MIDI וצליל' } },
];
const ENTRY = {
  home: { id: 'home', label: { en: 'Today', he: 'היום' } },
  arcade: { id: 'arcade', label: { en: 'Practice', he: 'תרגול' } },
  skills: { id: 'skills', label: { en: 'Progress', he: 'התקדמות' } },
  friends: { id: 'friends', label: { en: 'Community & league', he: 'קהילה וליגה' } },
  me: { id: 'me', label: { en: 'Me', he: 'אני' } },
  badges: { id: 'badges', label: { en: 'Badges', he: 'תגים' } },
  settings: { id: 'settings', label: { en: 'Settings', he: 'הגדרות' } },
} satisfies Record<string, NavEntry>;
/** The menu sheet's "You" group. */
export const YOU_LINKS: NavEntry[] = [ENTRY.settings];
/** Screens only the search palette offers (no menu holds them). */
export const PALETTE_ONLY: NavEntry[] = [{ id: 'songs', label: { en: 'Songbook', he: 'שירון' } }];

// ───────────────────────────── the side menu's tree ─────────────────────────────

export type SectionKey = 'home' | 'arcade' | 'skills' | 'friends' | 'me' | 'badges' | 'tools' | 'check' | 'settings';
export interface NavSection {
  key: SectionKey;
  head: NavEntry;
  /** Where it sits: the course's screens, what every course shares, the tools, check yourself, settings. */
  zone: 'course' | 'shared' | 'tools' | 'check' | 'settings';
  /** A heading only (no screen of its own): it opens and closes its children; on the narrow rail it opens `rail`. */
  group?: { rail: NavId };
  children?: NavEntry[];
}
/** The side menu (SPEC-DESKTOP §3.1; IA 2026-12-07): Today · Practice · Progress, then Community and Me, the tools,
 *  check yourself and settings — every child list is the one its screen shows. The path screen is gone (its order
 *  feeds Today and Progress's "What's next"). */
export function navTree(ctx: NavCtx): NavSection[] {
  return [
    { key: 'home', head: ENTRY.home, zone: 'course' },
    { key: 'arcade', head: ENTRY.arcade, zone: 'course', children: practicePlaces(ctx) },
    { key: 'skills', head: ENTRY.skills, zone: 'course', children: PROGRESS_LINKS },
    { key: 'friends', head: ENTRY.friends, zone: 'shared' },
    { key: 'me', head: ENTRY.me, zone: 'shared' },
    // SPEC-DESIGN-PASS §7: Badges is a Progress tab (no menu entry of its own)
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
  // every tool is one search away, in every course (the All tools page holds them all)
  for (const g of TOOL_GROUPS) for (const t of g.tools) if (!out.has(t.id)) out.set(t.id, t);
  return [...out.values()];
}

// ───────────────────────────── where an id leads, and what lights ─────────────────────────────

/** The route an id opens in a course (the voice's Drills are the vocal programs; Lessons is 'learned'). */
export const navRoute = (id: NavId, course: CourseId): string => (id === 'drills' ? COURSE_NAV[course].drills : id);
/** Whether a menu entry is the screen on show. */
// (the classical library is Repertoire's Classical tab: the same place in the menu)
export const isHere = (e: NavEntry, route: string, course: CourseId): boolean => route === e.id || route === navRoute(e.id, course) || (e.id === 'repertoire' && route === 'classical');

/** Screens inside Practice that no menu lists by name (a place's own pages, the engine screens). */
const PRACTICE_ROUTES = ['games', 'songs', 'repertoire', 'pieces', 'classical', 'charts', 'mysong', 'drills', 'improv', 'encore', 'challenges', 'transcribe', 'transcribe-coach', 'learned', 'exams', 'puzzle', 'vocal', 'singalong'];
/** Which side-menu section a screen belongs to (its highlight and the open section); null = outside the menu. */
export function sectionOf(route: string): SectionKey | null {
  if (PRACTICE_ROUTES.includes(route)) return 'arcade';
  if ((ALL_TOOLS as string[]).includes(route) || route === 'alltools') return 'tools';
  if (CHECK_LINKS.some((c) => c.id === route)) return 'check';
  if (PROGRESS_LINKS.some((c) => c.id === route)) return 'skills';
  if (route === 'path') return 'skills';
  return (['home', 'arcade', 'skills', 'friends', 'me', 'badges', 'settings'] as string[]).includes(route) ? (route as SectionKey) : null;
}
