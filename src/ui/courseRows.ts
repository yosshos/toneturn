// Which rows and games the Practice page shows per course (pure tables, moved out of Arcade.tsx in 0.67 so tests can
// read them without the UI).
import { JAZZ_GAMES, type CourseId } from '../engine/courses';
import { gameVerified } from '../engine/verifiedContent';
import { gamesInTracks } from '../engine/gameTrack';
import type { TrackId } from '../engine/styles';
import { mapCourses } from '../engine/registry/owner';

/** The games each course offers (0.64, owner: every bottom-tab screen is the course's — no guitar game in piano).
 *  AUDIT-GAMES §5 (games fix): Technique left the lists (it is the Technique row), Odd-meter Echo is a mode of Groove
 *  Echo, Pitch Memory is a Today card, the groove trainer a tool; in drums Groove Echo replaces Beat Echo. Their
 *  routes and saved progress stay. */
const ALL_COURSE_GAMES: Record<CourseId, string[]> = {
  // SPEC-JAZZ-FOLD: the old Jazz course's ear games are Ear's (Euclid, Mirror joined); its played ones (Which Brother,
  // Comp Caller, Guide-Tone Runner, Enclosure, 5-4-3-2, Barry Harris in Time) are the instrument courses'. The jazz
  // games (courses.ts JAZZ_GAMES) show only while the jazz pack is open (courseGames).
  ear: ['melody', 'rhythm', 'truefalse', 'ghost', 'duel', 'daily', 'rush-interval', 'rush-chord', 'rush-progression', 'highway', 'melodypuzzle', 'nametune', 'rush-note', 'rush-keysig', 'peakhunter', 'rush-voicing', 'reharm', 'rush-scale', 'transcribe', 'rush-standard', 'polylock', 'bordercontrol', 'crossword', 'holdnote', 'thirdjump', 'darkside', 'whichpair', 'tonnetz', 'euclid', 'mirror'],
  voice: ['flight', 'melody', 'nametune', 'rush-interval', 'rush-scale', 'singinterval', 'harmonyhold', 'runcatcher', 'singback'],
  keys: ['rush-note', 'rush-chord', 'rush-keysig', 'highway', 'melodypuzzle', 'rhythm', 'bhtime', 'rush-voicing', 'transcribe', 'riffecho', 'polylock', 'playback', 'voicingsprint', 'whichbrother', 'compcaller', 'elevator', 'guidetone', 'call5432', 'enclosure', 'holdnote', 'staffrunner', 'thirdjump', 'whichpair', 'singline'],
  guitar: ['rush-fretboard', 'tuneup', 'rush-chord', 'highway', 'rush-note', 'rhythm', 'rush-voicing', 'riffecho', 'changerace', 'playback', 'rootsear', 'compcaller', 'elevator', 'guidetone', 'call5432', 'enclosure', 'strumchange'],
  bass: ['rush-fretboard', 'tuneup', 'highway', 'rush-note', 'rhythm', 'riffecho', 'walkchanges', 'rootsear', 'playback', 'guidetone', 'call5432', 'enclosure', 'rootcatch'],
  // 0.65: technique on the kit, Highway with drum lanes, beat echo, the groove trainer.
  // DRUMS_NICHE_PLAN §3 (P1): Land It, Groove Echo, Odd-meter Echo — measured takes on the kit.
  drums: ['highway', 'land', 'groove-echo', 'polylock', 'time-lock', 'ghost-control', 'rudiment-rush', 'groove-off', 'kitread', 'namegroove', 'rebound'],
};
/** The games on show: hidden-until-verified games (verifiedContent.ts) left out; their routes and saved progress stay. */
export const COURSE_GAMES: Record<CourseId, string[]> = mapCourses(ALL_COURSE_GAMES, (gs) => gs.filter(gameVerified));
/** SPEC-JAZZ-FOLD: a course's games for a player — the jazz games only while the jazz pack is open there; the learner's own
 *  tracks (gameTrack.ts) leave out another track's games (a classical-only learner has no Comp Caller). */
export const courseGames = (course: CourseId, jazzOn: boolean, tracks?: readonly TrackId[]): string[] => gamesInTracks(jazzOn ? COURSE_GAMES[course] : COURSE_GAMES[course].filter((g) => !JAZZ_GAMES.includes(g)), tracks);
/**
 * What Practice shows in each course: its places (BUILD-PLAN-2026-11 phase 3, SPEC-PRACTICE-IA-3 §2 and §8, owner
 * 2026-11-22). Four places in the playing courses — Technique, Licks, Repertoire, Improvise — then the games; Charts &
 * lead sheets, My pieces, My song and Ear's jazz standards live inside Repertoire, the transcription coach inside Licks.
 *   keys / guitar / bass: Technique, Licks, Repertoire, Improvise (for every player: the jazz pack changes the content).
 *   voice: Technique (the voice), Licks (sung), Repertoire, and Improvise (scat over a progression) with the jazz pack.
 *   drums: Technique, Repertoire (grooves and songs), Games, Improvise (fills, solos, trading fours); no Licks.
 *   ear: Lessons, Repertoire (by ear), Puzzle, Games; in exam prep, Exams first.
 */
export const COURSE_ROWS: Record<CourseId, string[]> = {
  ear: ['lessons', 'repertoire', 'puzzle', 'games'],
  voice: ['drills', 'licks', 'repertoire', 'games'],
  // IA 2026-12-07 (owner preview): keys also studies — Lessons and the Progression of the day under "Study".
  // SPEC-IMPROV-FOLD D5 (owner 2026-12-20): no Improvise place on the piano — its one take lives in Drills › Improvisation
  keys: ['drills', 'licks', 'repertoire', 'games', 'lessons', 'puzzle'],
  guitar: ['drills', 'licks', 'repertoire', 'improv', 'games'],
  bass: ['drills', 'licks', 'repertoire', 'improv', 'games'],
  drums: ['drills', 'repertoire', 'games', 'improv'],
};
/** A course with a Licks place (keys, guitar, bass, voice): only there do Today's licks cards show. */
export const courseHasLicks = (course: CourseId): boolean => COURSE_ROWS[course].includes('licks');
/** The places the jazz pack adds (the voice's scat improvising); the other jazz content sits inside the places. */
export const JAZZ_ROWS: Record<CourseId, string[] | null> = {
  voice: ['improv'],
  ear: null,
  keys: null,
  guitar: null,
  bass: null,
  drums: null,
};
/** The tools a course's strip shows, in their order (navRegistry.ts: the Practice tools strip, the side menu and the menu
 *  sheet all read this, then "All tools"). The kit has no pitch to tune or drone under. */
export type ToolId = 'tuner' | 'chordfinder' | 'chordbuilder' | 'metronome' | 'drone' | 'groove' | 'slowdown' | 'mixer' | 'charts';
/** A course's own navigation (owner 2026-12-04: the side menu always matches the screens' menus): its tools, the places
 *  it adds after its rows (none since IA 2026-12-07: the classical library is Repertoire's Classical tab, RepTabs.tsx), and the screen its Drills
 *  place opens (the voice's drills are the vocal programs). */
export interface CourseNav {
  tools: ToolId[];
  extras: 'classical'[];
  drills: 'drills' | 'vocal';
  /** Repertoire has a Classical tab (the classical library exists for the instrument; RepTabs.tsx). */
  classicalTab: boolean;
  /** SPEC-IMPROV-FOLD D5/D8 (owner 2026-12-20): the improvisation is one take inside Drills (the stage ladder) — no
   *  Improvise place, no studio in the daily plan; the course's studio doors open Drills › Improvisation. The piano only:
   *  guitar, bass, voice and ear keep the studio until each has its own ladder. */
  improvInDrills?: true;
}
export const COURSE_NAV: Record<CourseId, CourseNav> = {
  // SPEC-DESIGN-PASS §6.3: the strip (at most 3 + "All tools"): drone and pitch tools in voice and ear; the tuner in
  // guitar, bass and voice, never piano or drums; the metronome everywhere. Every tool stays on the All tools page.
  ear: { tools: ['drone', 'metronome', 'slowdown'], extras: [], drills: 'drills', classicalTab: false },
  voice: { tools: ['tuner', 'drone', 'metronome'], extras: [], drills: 'vocal', classicalTab: false },
  keys: { tools: ['metronome', 'chordbuilder', 'slowdown'], extras: [], drills: 'drills', classicalTab: true, improvInDrills: true },
  guitar: { tools: ['tuner', 'metronome', 'chordfinder'], extras: [], drills: 'drills', classicalTab: true },
  bass: { tools: ['tuner', 'metronome', 'groove'], extras: [], drills: 'drills', classicalTab: false },
  drums: { tools: ['metronome', 'groove', 'slowdown'], extras: [], drills: 'drills', classicalTab: false },
};
/** SPEC-IMPROV-FOLD: does this course's improvisation live inside Drills (CourseNav.improvInDrills)? */
export const improvInDrills = (c: string | null | undefined): boolean => !!c && COURSE_NAV[c as CourseId]?.improvInDrills === true;
/** The four places a course's Practice page shows as its main cards (the rows without Games). */
export const PLACE_ROWS = ['drills', 'licks', 'repertoire', 'improv', 'lessons', 'puzzle', 'exams'];
/** 0.67: the Ear course in exam-prep mode (was the Exams course) puts the mock exams first. */
export const EXAM_PREP_ROWS = ['exams', 'lessons', 'repertoire', 'puzzle', 'games'];
export function courseRows(course: CourseId, examPrep = false, jazz: 'off' | 'on' | 'focus' = 'off'): string[] {
  if (course === 'ear' && examPrep) return EXAM_PREP_ROWS;
  const base = COURSE_ROWS[course];
  const jz = jazz === 'off' ? [] : (JAZZ_ROWS[course] ?? []).filter((r) => !base.includes(r));
  if (!jz.length) return base;
  const at = base.indexOf('games');
  return at < 0 ? [...base, ...jz] : [...base.slice(0, at), ...jz, ...base.slice(at)];
}
