// SPEC-TEACHER-VIEW v32.5 phase 0, pass 2 (docs/BUILD-TV-PHASE0.md): the level-test writers (§4.2 step 5), the §4.2.2
// writers, the dated setters and the per-epoch progress key. Runs on a real ProgressStore over a memory KV.
const mem: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem[k] ?? null,
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};

import { beforeEach, describe, expect, it } from 'vitest';
import { applyResult, emptyProgress, ProgressStore, testResult, testXpRow, type LessonResult } from '../src/storage/progress';
import { memoryKV } from '../src/storage/kv';
import { resultKind } from '../src/engine/resultKind';
import { testOf } from '../src/engine/sessionIds';
import { _resetPractice } from '../src/storage/practice';

let store: ProgressStore;
beforeEach(() => {
  for (const k of Object.keys(mem)) delete mem[k];
  _resetPractice();
  store = new ProgressStore(memoryKV());
});

describe('level-test writers (§4.2 step 5)', () => {
  it('testResult: 0 takes writes nothing; the row is technique-test, test kind, no XP, total ≤ 50, firstTry scaled', () => {
    expect(testResult('keys', 0, 0, true)).toBeNull();
    const r = testResult('keys', 80, 40, true, new Date('2026-12-01T10:00:00Z'))!;
    expect(r.lessonId).toBe('technique-test');
    expect(resultKind(r.sessionId, r.lessonId)).toBe('test');
    expect(testOf(r.sessionId)).toEqual({ course: 'keys', complete: true });
    expect(r.xp).toBe(0);
    expect(r.total).toBe(50);
    expect(r.firstTry).toBe(25);
    expect(r.durationMs).toBeUndefined();
    expect(testOf(testResult('guitar', 2, 1, false)!.sessionId)).toEqual({ course: 'guitar', complete: false });
  });

  it('tv-test-end-unmount-complete: a complete test sets testsDone and pays the one test-xp row; an abandoned one neither', async () => {
    const done = await store.recordCompletion(testResult('keys', 6, 4, true)!);
    expect(done.testsDone?.keys).toBe(true);
    expect(done.history.filter((h) => h.lessonId === 'test-xp')).toHaveLength(1);
    expect(done.xp).toBe(20);
    const ab = await store.recordCompletion(testResult('guitar', 2, 0, false)!);
    expect(ab.testsDone?.guitar).toBeUndefined();
    expect(ab.history.filter((h) => h.lessonId === 'test-xp')).toHaveLength(1);
  });

  it('tv-voice-test-row: the voice test row counts for voice, never for keys (tv-voice-test-not-keys-tested)', async () => {
    const p = await store.recordCompletion(testResult('voice', 3, 2, true)!);
    expect(p.testsDone).toEqual({ voice: true });
  });

  it('a test row is a streak day with no practice XP and no measured minutes (owner 2026-12-01)', () => {
    const r: LessonResult = testResult('keys', 4, 4, true, new Date('2026-12-01T10:00:00Z'))!;
    const p = applyResult(emptyProgress(), r, new Date('2026-12-01T10:00:00Z'));
    expect(p.xp).toBe(0);
    expect(p.stats?.days).toContain('2026-12-01');
    expect(testXpRow(p, r)?.xp).toBe(20);
  });

});
