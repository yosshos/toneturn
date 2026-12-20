// The writer registry (SPEC-TEACHER-VIEW v32.4 §4.2, one definition with SPEC-PROGRESS-MODEL's G8-m). Every UI call
// site of the ROW writers (TV's half) and of the RAW rating-event writers (PM's half), as `store.<name>(` member calls
// in src/, counted per file. An unlisted call of any of these eleven names fails CI (tests/tvGuards.test.ts:
// `tv-result-writers-listed`, `tv-writers-registry-raw`). Adding a writer: add its site here, with what it writes, and
// make sure the kind table (engine/resultKind.ts) classifies its lesson id (`tv-kind-parity-sql`).

/** TV's half: functions that write a `LessonResult` row. `applyResult` / `applyGameRun` are progress.ts internals. */
export const ROW_WRITERS = ['recordCompletion', 'recordVocal', 'recordTierRun', 'payBonuses', 'recordPuzzleSolve'] as const;
/** PM's half: raw rating-event writers (and the practice-day mark). */
export const RAW_WRITERS = ['recordRatingEvents', 'recordGameRounds', 'recordTrueFalse', 'recordGame2', 'gameEvents', 'markPracticeDay'] as const;
export type WriterName = (typeof ROW_WRITERS)[number] | (typeof RAW_WRITERS)[number];

/** PM §3A.1 sources a raw writer may tag (none for lesson and channelled drill events). `perform` is forbidden. */
export const RAW_SOURCES = ['game', 'tool', 'chart', 'lick-use', 'mysong'] as const;
export const FORBIDDEN_SOURCES = ['perform'] as const;

export interface WriterSite {
  name: WriterName;
  file: string;
  /** How many `store.<name>(` calls the file holds. */
  count: number;
  /** What the calls write (lesson ids / events), for the reviewer. */
  what: string;
}

export const WRITER_SITES: WriterSite[] = [
  // ---- row writers
  { name: 'recordCompletion', file: 'src/ui/App.tsx', count: 12, what: 'Ear Bingo (ear-bingo, bingo-<code>-<ts>: Online.tsx Bingo branch onResult, row from engine/bingo.ts bingoResult; SPEC-SOCIAL §3.8), instrument level test (technique-test, test-<course>-<c|a>-<ts>, from TechLevelTest onTestEnd), practice log (log:*), sharer bonus (challenge-learned), unit-mastered, improv-vocab, techResult (technique labels, xpCounted), repertoire after drills ×2 (rep-*, xpCounted), workout off-app block (wk- log:other), piece coach (piece- log:piece), My song (my-song-*), improv check take (improv-check; onCheckTake: the round check is its own screen and never also goes through the studio onTake, so one completion per take; the block evidence goes through writeBlockTake), ladder chart take (SPEC-IMPROV-FOLD chartTakeTip: the piano chart take and round take as engine takes, the studio one completion per take moved here; the drill row itself is not written for it)' },
  { name: 'recordPuzzleSolve', file: 'src/ui/App.tsx', count: 1, what: 'the progression puzzle (game-prog-puzzle, game:prog-puzzle:<yyyymmdd>; §4.2.2)' },
  { name: 'recordCompletion', file: 'src/ui/Lesson.tsx', count: 1, what: 'every Lesson (catalogue ids, topic, review, weekly-puzzle, placement)' },
  { name: 'recordCompletion', file: 'src/ui/Vocal.tsx', count: 1, what: 'voice level test (technique-test, test-voice-c-<ts>, A-LT-TV-1)' },
  { name: 'recordVocal', file: 'src/ui/Vocal.tsx', count: 1, what: 'vocal levels (vocal*)' },
  { name: 'recordVocal', file: 'src/ui/VoiceTimed.tsx', count: 1, what: 'timed voice levels (vocal*)' },
  { name: 'recordTierRun', file: 'src/ui/Tournament.tsx', count: 2, what: 'tiered game rows (game-*) through applyGameRun' },
  { name: 'recordTierRun', file: 'src/ui/TrueFalse.tsx', count: 1, what: 'Truth or Bluff tier rows (game-*)' },
  { name: 'payBonuses', file: 'src/ui/App.tsx', count: 3, what: 'momentum-bonus rows (weekly goal, session end, drill gains; the rank-promotion bonus retired with the ranks moment, SPEC-BADGES §3.3)' },
  // ---- raw writers (PM's half)
  { name: 'recordRatingEvents', file: 'src/ui/App.tsx', count: 2, what: 'Licks onUsed and onLickUsed events (lick-use)' },
  { name: 'recordGameRounds', file: 'src/ui/Games.tsx', count: 1, what: 'memory-game rounds (g:*), tiered rows through applyGameRun' },
  { name: 'recordTrueFalse', file: 'src/ui/TrueFalse.tsx', count: 1, what: 'True or false events' },
  { name: 'recordGame2', file: 'src/ui/App.tsx', count: 14, what: 'single-player games (game events, tiered rows through applyGameRun), the groove, groove-off, duel, pitch memory, Sing Your Line (no rating events: gameRating has no entry for it, pinned in singLine.test.ts); the cadence builder with src: tool (§4.2.2: tagged events and the best only)' },
  { name: 'markPracticeDay', file: 'src/ui/App.tsx', count: 2, what: 'the measured-day listener, the five-answer mark' },
];

/** progress.ts internal calls (no UI call sites): the payBonuses → recordCompletion step, applyGameRun from the game
 *  writers, the pure gameEvents, and momentum.ts's pure payBonuses. Counted by the same test. */
export const INTERNAL_CALLS: { file: string; pattern: string; count: number; what: string }[] = [
  { file: 'src/storage/progress.ts', pattern: 'this.recordCompletion(', count: 1, what: 'payBonuses step 2: the bonus row in its own section' },
  { file: 'src/storage/progress.ts', pattern: 'applyGameRun(n,', count: 2, what: 'recordGameRounds and recordGame2 tiered runs' },
  { file: 'src/storage/progress.ts', pattern: 'applyGameRun(p,', count: 1, what: 'recordTierRun' },
  { file: 'src/storage/progress.ts', pattern: 'gameEvents(game,', count: 1, what: 'recordGame2: the pure game events' },
  { file: 'src/storage/progress.ts', pattern: 'payBonuses(p.paidBonuses,', count: 1, what: 'withBonuses: momentum.ts pure payBonuses' },
];

/** Known non-writers: they re-apply rows that already exist. */
export const KNOWN_NON_WRITERS = ['rebuildProgress (src/storage/sync.ts)', 'mergeSyncedPure (src/storage/progress.ts)', 'ProgressStore.replaceProgress (fresh start)'];

/** Every writer that sets `xpCounted` (each must reduce `openTakeXp`: applyResult subtracts the row's own XP). */
export const XP_COUNTED_WRITERS: { file: string; pattern: string; count: number }[] = [
  { file: 'src/ui/App.tsx', pattern: 'xpCounted: true', count: 1 }, // techResult
  { file: 'src/ui/App.tsx', pattern: 'new Date(), true))', count: 2 }, // repResult(…, true) after a drill run
];
