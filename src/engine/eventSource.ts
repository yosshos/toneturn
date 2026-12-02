// PM §3A.1 the source rule's tag (docs/SPEC-PROGRESS-MODEL.md v12.18): the `src` a result row's rating events carry.
// Lesson, topic and path-step answers are `lesson`; measured takes (technique, improvisation, repertoire drills, the
// piece coach) are `drill`; games `game`; chart comping `chart`; My song `mysong`; self-reports `self`. Only `lesson` and
// `drill` pass the allow-list (progressSources.ts `LEVEL_SOURCES`). Level-test events carry `test` and are refused anyway.
// Kept apart from earWriters.ts so the store can import it without the topic generators.

import { resultKind } from './resultKind';

export function srcOfResult(sessionId: string, lessonId: string): string | undefined {
  const k = resultKind(sessionId, lessonId);
  if (k === 'reward') return undefined;
  if (k === 'games') return 'game';
  if (lessonId.startsWith('my-song-')) return 'mysong';
  if (lessonId === 'chart-comp' || sessionId.startsWith('comp-')) return 'chart';
  if (k === 'technique' || k === 'improv' || k === 'repertoire') return 'drill';
  if (k === 'self') return 'self';
  return 'lesson';
}
