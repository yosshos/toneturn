// The kind table (SPEC-TEACHER-VIEW v32.4 §4.2, canonical; one table, client and server). Every result row has exactly
// one kind, by the first rule that matches. Its SQL twin is toneturn_result_kind(p_session, p_lesson) (immutable,
// internal; supabase/migrations/20270102000000_toneturn_teacher_view_0.sql). `tv-kind-parity-sql` runs both over every enumerated id;
// the client fallback is `other`, the server's `ear` (a lesson shipped without a migration still counts as Ear there),
// and the test forbids any known id from landing in `other`. Pure.

import type { LessonId } from './lesson';
import { XP_ONLY_IDS } from './xpOnly';
import type { PracticeKind } from './practiceTime';

/** Bumped whenever the table changes; CI compares it with the deployed SQL twin's comment. */
export const RESULT_KIND_VERSION = 1;

export type ResultKind = 'reward' | 'test' | 'self' | 'technique' | 'improv' | 'repertoire' | 'games' | 'ear' | 'other';

/** The closed set of level-test lesson ids (A-PM-3 step 0). A future level test adds its id here first. */
export const TEST_LESSON_IDS: ReadonlySet<string> = new Set(['technique-test', 'placement']);

/** Technique lesson ids (labels of drill runs; §4.2.1). `repertoire-*` are drill practice (v27). */
const TECH_LESSONS: ReadonlySet<string> = new Set([
  'technique', 'technique-assign', 'checkpoint-tech', 'licks', 'transcribe', 'technique-custom', 'technique-songs', 'encore',
  'repertoire-melody', 'repertoire-voicings', 'repertoire-comping',
]);

/** The path catalogue's lesson ids (engine/lesson.ts LessonId), exhaustive at compile time. `placement` is `test`. */
const PATH_LESSONS: Record<Exclude<LessonId, 'placement'>, true> = {
  'bflat-two-homes': true, 'degrees-135': true, 'major-minor': true, cadences: true, 'sing-home-five': true, intervals: true,
  inversions: true, 'notes-degrees': true, 'sing-names': true, 'sing-degrees': true, 'rhythm-r1': true, 'rhythm-r2': true,
  'rhythm-r3': true, 'rhythm-r4': true, 'rhythm-r5': true, 'rhythm-r6': true, 'rhythm-r7': true, 'rhythm-r8': true, runs: true,
  'note-sequences': true, 'jazz-1': true, songs: true, 'runs-workshop': true, topic: true, 'absolute-pitch': true,
  'slash-chords': true, dictation: true, 'jazz-2': true, modes: true, 'wrong-notes': true, review: true, 'weekly-puzzle': true,
  'basics-pitch': true, 'basics-shape': true, 'basics-beat': true, 'basics-voice': true, transpose: true, 'rhythm-shift': true,
  'chord-tones': true, 'chord-intro': true, 'chord-numbers': true, sevenths: true, 'scales-mm': true, 'mode-colours': true,
  'six-dim': true, 'jazz-welcome': true,
};
export const PATH_LESSON_IDS: readonly string[] = Object.keys(PATH_LESSONS);

/** The explicit Ear set beside the catalogue (§4.2 kind table). */
const EAR_LESSONS: ReadonlySet<string> = new Set([...PATH_LESSON_IDS, 'topic', 'review', 'weekly-puzzle', 'runs-workshop', 'ear-bingo']);

/** A row's kind (first match). */
export function resultKind(sessionId: string, lessonId: string): ResultKind {
  const s = sessionId ?? '';
  const l = lessonId ?? '';
  // 1. XP only first: `improv-vocab` can reuse a `tech-` session id
  if (XP_ONLY_IDS.has(l)) return 'reward';
  // 2. level tests, after reward and before every other kind
  if (TEST_LESSON_IDS.has(l)) return 'test';
  // 3. the piece coach: measured on its own clock
  if (s.startsWith('piece-') && l === 'log:piece') return 'repertoire';
  // 4. self-reported: every session `log-*` row whatever its lesson, and every other `log:*` row
  if (s.startsWith('log-') || l.startsWith('log:')) return 'self';
  // 5. technique
  if (s.startsWith('tech-') || TECH_LESSONS.has(l) || l.startsWith('tech:') || l.startsWith('vocal')) return 'technique';
  // 6. improvisation
  if (l.startsWith('improv-') || s.startsWith('improv:')) return 'improv';
  // 7. repertoire
  if (l.startsWith('rep-') || l === 'chart-comp' || l.startsWith('my-song-') || s.startsWith('comp-')) return 'repertoire';
  // 8. games (before the Ear set and the fallback)
  if (l.startsWith('game-') || s.startsWith('game:')) return 'games';
  // 9. Ear: the catalogue, topics, the named Ear ids
  if (EAR_LESSONS.has(l) || l.startsWith('topic:')) return 'ear';
  return 'other';
}

/** The ledger kind a row books under (§4.2 "Ledger kinds match row kinds", N2). Null: never booked (reward rows; game
 *  rows are booked by bookGameRun, never as a row). */
export function ledgerKindOf(kind: ResultKind, lessonId = ''): PracticeKind | null {
  switch (kind) {
    case 'reward':
      return null;
    case 'test':
      return 'test';
    case 'self':
      return 'offapp';
    case 'technique':
      return lessonId.startsWith('vocal') ? 'vocal' : 'technique';
    case 'improv':
      return 'improv';
    case 'repertoire':
      return lessonId === 'log:piece' ? 'piece' : lessonId === 'chart-comp' ? 'chart' : 'song';
    case 'games':
      return 'game';
    default:
      return 'lesson';
  }
}

/** Every id the parity test enumerates beside the catalogue (§4.2 `other` row): none may land in `other`. */
export const NON_CATALOGUE_IDS: readonly { sessionId: string; lessonId: string }[] = [
  { sessionId: 'test-ear-c-1764000000000', lessonId: 'placement' },
  { sessionId: 'a1b2c3-x9y8z7', lessonId: 'review' },
  { sessionId: 'a1b2c3-x9y8z7', lessonId: 'weekly-puzzle' },
  { sessionId: 'a1b2c3-x9y8z7', lessonId: 'runs-workshop' },
  { sessionId: 'vocal-3-mi9xk2a1', lessonId: 'vocal' },
  { sessionId: 'vocal-3-mi9xk2a1', lessonId: 'vocal-3' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'checkpoint-tech' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'technique' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'technique-assign' },
  { sessionId: 'unit-mastered-abc1234-1764000000000', lessonId: 'unit-mastered' },
  { sessionId: 'vocab-1764000000000', lessonId: 'improv-vocab' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'improv-vocab' },
  { sessionId: 'bonus-abc-mi9xk2a1', lessonId: 'momentum-bonus' },
  { sessionId: 'lrn-0a1b2c3d4e5f6a7b', lessonId: 'challenge-learned' },
  { sessionId: 'testxp-keys-20261201', lessonId: 'test-xp' },
  { sessionId: 'xpc-tech-keys-1764000000000-0', lessonId: 'xp-carry' },
  { sessionId: 'test-keys-c-1764000000000', lessonId: 'technique-test' },
  { sessionId: 'bingo-ABCD-1764000000000', lessonId: 'ear-bingo' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'technique-custom' },
  { sessionId: 'game:prog-puzzle:20261201', lessonId: 'game-prog-puzzle' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'encore' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'technique-songs' },
  { sessionId: 'log-1764000000000', lessonId: 'log:other' },
  { sessionId: 'log-1764000000000', lessonId: 'log:piece' },
  { sessionId: 'piece-1764000000000', lessonId: 'log:piece' },
  { sessionId: 'wk-abc', lessonId: 'log:other' },
  { sessionId: 'rep-1764000000000', lessonId: 'rep-keys-autumn-leaves' },
  { sessionId: 'rep-1764000000000', lessonId: 'rep-jazz-blue-bossa' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'repertoire-melody' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'repertoire-voicings' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'repertoire-comping' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'licks' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'transcribe' },
  { sessionId: 'comp-keys-1764000000000-120', lessonId: 'chart-comp' },
  { sessionId: 'comp-1764000000000-120', lessonId: 'chart-comp' },
  { sessionId: 'mysong-keys-mi9xk2a1', lessonId: 'my-song-keys' },
  { sessionId: 'improv:keys:scale:mi9xk2a1', lessonId: 'improv-scale' },
  { sessionId: 'step-pquick-topic.intervals-all.3-mi9xk2a1', lessonId: 'topic' },
  { sessionId: 'step-step-topic.intervals-all.3~u12p2-mi9xk2a1', lessonId: 'topic' },
  { sessionId: 'a1b2c3-x9y8z7', lessonId: 'topic:intervals-all' },
  { sessionId: 'game:rush-scale-abc', lessonId: 'game-rush-scale' },
  { sessionId: 'tech-keys-1764000000000', lessonId: 'tech:k-scales-2' },
];
