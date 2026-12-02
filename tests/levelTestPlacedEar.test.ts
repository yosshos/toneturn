// SPEC-PLACEMENT v3.13 §9.5 / SPEC-LEVEL-TEST v2.12 §6.2: Placed Ear topic steps from the placement rows, the quick
// check (`pquick`, built fitted), own answers, and the rating rules without the placement's lift.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { earPlacedBy, quickCheckLesson, quickCheckSeed, stepCatalogue, stepVerdict, type PathInput, type PathStep } from '../src/engine/path';
import { applyResult, emptyProgress, type LessonResult, type Progress } from '../src/storage/progress';
import { stepSessionId } from '../src/engine/sessionIds';
import { parsePathStepKey, pathStepKey } from '../src/storage/resume';
import { PLACEMENT_EVIDENCE } from '../src/engine/placement';
import type { RatingEvent } from '../src/engine/rating';
import { sungNotes } from '../src/engine/voiceFit';

const NOW = new Date('2026-12-01T10:00:00Z');
const iso = (h: number) => new Date(NOW.getTime() + h * 3600_000).toISOString();
const topicSteps = stepCatalogue().filter((s) => s.kind === 'topic' && s.topic);
const step = topicSteps.find((s) => s.skill === 'intervals' && s.level === 1)!;

type SetItem = { skill: string; low?: number; asked?: number; setN?: number; correct?: boolean };
const placementRow = (h: number, sets: SetItem[]): LessonResult => ({
  lessonId: 'placement', lessonVersion: 3, sessionId: `test-ear-c-${NOW.getTime() + h}`, completedAt: iso(h), firstTry: 0, total: 1, xp: 0, missed: [],
  items: sets.map((x) => ({ id: `p${h}:place:${x.skill}`, skill: x.skill as never, difficulty: 1000, correct: x.correct ?? true, tag: `place:${x.skill}`, set: 1000, setN: x.setN ?? PLACEMENT_EVIDENCE.follow, ...(x.low !== undefined ? { low: x.low } : {}), asked: x.asked ?? 3 })),
});
const stepRow = (mode: 'step' | 'pquick' | 'quick', id: string, h: number, answers: boolean[], extra: { id: string; correct: boolean }[] = [], total = answers.length): LessonResult => {
  const sid = stepSessionId(mode, id, NOW.getTime() + h * 3600_000);
  return { lessonId: 'topic', lessonVersion: 1, sessionId: sid, completedAt: iso(h), firstTry: answers.filter(Boolean).length, total, xp: 0, missed: [], items: [...answers.map((c, i) => ({ id: `${sid}:q-${i + 1}`, skill: 'intervals' as never, difficulty: 900, correct: c, tag: 't' })), ...extra.map((x) => ({ ...x, id: `${sid}:${x.id}`, skill: 'timing' as never, difficulty: 900, tag: 't' }))] };
};
const fold = (rows: LessonResult[], p: Progress = emptyProgress()) => rows.reduce((q, r) => applyResult(q, r, new Date(r.completedAt)), p);

const input = (p: Progress, events: RatingEvent[] = []): PathInput => ({
  track: 'hobby', goal: 'general', hidden: [], noSing: false, noMic: false, priorities: null, leaveOut: [], packs: [], plays: [], minutes: 10,
  ratings: { intervals: { r: 1500, n: 40, correct: 35, recent: [] } } as never, events, facts: { placedBy: earPlacedBy(p.earPlaced) }, keep: [], reviewDue: 0, now: NOW,
  ...(p.ownAnswered ? { ownAnswered: p.ownAnswered } : {}), ...(p.quickPassed ? { quickPassed: p.quickPassed } : {}), course: 'ear',
});
/** Free practice of the step's sub-skill: 3 right answers in 2 sessions (the rating rules' ✓). */
const practice = (s: PathStep): RatingEvent[] => [0, 1, 2].map((i) => ({ id: `free${i < 2 ? 'a' : 'b'}:${i}`, skill: s.skill, difficulty: s.difficulty, correct: true, at: iso(-48 + i), tags: [{ skill: s.skill, sub: s.sub, w: 1 }] }) as RatingEvent);

describe('pl-ear-placed-from-rows', () => {
  it('a placing skill marks its topic steps at or below `low`; a rebuild from the rows reproduces it', () => {
    const p = fold([placementRow(0, [{ skill: 'intervals', low: step.difficulty }])]);
    expect(p.earPlaced?.intervals?.low).toBe(step.difficulty);
    const placed = earPlacedBy(p.earPlaced);
    expect(placed[step.id]).toBe(true);
    expect(Object.keys(placed).every((id) => topicSteps.find((s) => s.id === id)!.skill === 'intervals')).toBe(true);
    expect(fold(p.history).earPlaced).toEqual(p.earPlaced);
  });
  it('asked ≥ 2 replaces the skill\'s marks; asked 1 missed keeps them; a derived skill leaves them; no `low` gives none', () => {
    const a = fold([placementRow(0, [{ skill: 'intervals', low: 1200 }]), placementRow(1, [{ skill: 'intervals', low: 900, asked: 2 }])]);
    expect(a.earPlaced?.intervals?.low).toBe(900);
    const b = fold([placementRow(0, [{ skill: 'intervals', low: 1200 }]), placementRow(1, [{ skill: 'intervals', low: 700, asked: 1, correct: false }])]);
    expect(b.earPlaced?.intervals?.low).toBe(1200);
    const c = fold([placementRow(0, [{ skill: 'intervals', low: 1200 }]), placementRow(1, [{ skill: 'intervals', low: 700, setN: PLACEMENT_EVIDENCE.derived }])]);
    expect(c.earPlaced?.intervals?.low).toBe(1200);
    expect(fold([placementRow(0, [{ skill: 'intervals' }])]).earPlaced).toBeUndefined();
    const d = fold([placementRow(0, [{ skill: 'intervals', low: 1200 }]), placementRow(1, [{ skill: 'intervals', low: 700, asked: 3, correct: false }])]);
    expect(d.earPlaced?.intervals?.low).toBeNull();
    expect(fold([placementRow(0, [{ skill: 'timing', low: 1200 }])]).earPlaced).toBeUndefined();
  });
});

describe('pl-ear-no-tick-from-set / lt-own-answer-scope', () => {
  const p0 = fold([placementRow(0, [{ skill: 'intervals', low: step.difficulty + 10 }])]);
  it('a placement alone, and a placement plus free practice, is Placed (never a ✓ from the set)', () => {
    expect(stepVerdict(step, input(p0)).state).toBe('placed');
    expect(stepVerdict(step, input(p0)).why?.en).toBe('Placed · answer to confirm');
    expect(stepVerdict(step, input(p0, practice(step))).state).toBe('placed');
  });
  it('one own answer alone keeps it placed; with the rating rules\' ✓ it ticks', () => {
    const p1 = fold([stepRow('step', step.id, 1, [true])], p0);
    expect(p1.ownAnswered?.[step.id]).toBeTruthy();
    expect(stepVerdict(step, input(p1)).state).toBe('placed');
    expect(stepVerdict(step, input(p1, practice(step))).state).toBe('tested');
  });
  it('free practice still ticks an unplaced step; the set no longer lifts a ✓ there', () => {
    const empty = emptyProgress();
    expect(stepVerdict(step, input(empty, practice(step))).state).toBe('tested');
    const setEv = { id: 'p:place:intervals', skill: 'intervals', difficulty: 1500, correct: true, set: 1500, setN: 4, at: iso(-1) } as RatingEvent;
    expect(stepVerdict(step, input(empty, [setEv])).state).not.toBe('tested');
    expect(JSON.stringify(stepVerdict(step, input(empty, [setEv, ...practice(step)])))).not.toContain('level test');
  });
});

describe('pl-ear-placed-then-practised (the quick check)', () => {
  const p0 = fold([placementRow(0, [{ skill: 'intervals', low: step.difficulty + 10 }])]);
  it('a pquick 3 of 3 → ✓ with the quick-check reason, without the rating rules', () => {
    const p = fold([stepRow('pquick', step.id, 1, [true, true, true])], p0);
    const v = stepVerdict(step, { ...input(p), ratings: {} as never });
    expect(v.state).toBe('tested');
    expect(v.why?.en).toBe('✓ because: 3 right in a quick check');
    expect(p.pquickCount?.[step.id]).toBe(1);
  });
  it('2 of 3 then 3 of 3 → ✓; a second-try (first-try wrong) answer → not; a `quick` row → not', () => {
    const a = fold([stepRow('pquick', step.id, 1, [true, false, true])], p0);
    expect(a.quickPassed?.[step.id]).toBeUndefined();
    expect(fold([stepRow('pquick', step.id, 2, [true, true, true])], a).quickPassed?.[step.id]?.n).toBe(3);
    expect(fold([stepRow('pquick', step.id, 2, [true, true, true])], a).pquickCount?.[step.id]).toBe(2);
    expect(fold([stepRow('quick', step.id, 1, [true, true, true])], p0).quickPassed).toBeUndefined();
  });
  it('the `:timing` / `:mem` sub-items never count; every question must be answered (total)', () => {
    expect(fold([stepRow('pquick', step.id, 1, [true, true, true], [{ id: 'q-1:timing', correct: false }])], p0).quickPassed?.[step.id]).toBeTruthy();
    expect(fold([stepRow('pquick', step.id, 1, [true, true], [], 3)], p0).quickPassed).toBeUndefined();
    expect(fold([stepRow('pquick', step.id, 1, [true, true])], p0).quickPassed?.[step.id]?.n).toBe(2);
  });
  it('the pass survives 120 later rows (rebuilt over every row)', () => {
    let p = fold([stepRow('pquick', step.id, 1, [true, true, true])], p0);
    for (let i = 0; i < 120; i++) p = fold([stepRow('step', 'topic:other:1', 2 + i, [true])], p);
    expect(p.quickPassed?.[step.id]).toBeTruthy();
  });
  it('a test row never counts as an own answer', () => {
    const r = { ...stepRow('step', step.id, 1, [true]), sessionId: 'test-ear-c-1' };
    expect(fold([r], p0).ownAnswered).toBeUndefined();
  });
});

describe('lt-quick-check-fitted', () => {
  it('3 questions, unique renumbered ids; the same seed builds the same lesson; a new count draws anew', () => {
    const l = quickCheckLesson(step, quickCheckSeed(step.id, 0), null)!;
    expect(l.questions).toHaveLength(3);
    expect(l.questions.map((q) => q.id)).toEqual([`${step.topic}-1`, `${step.topic}-2`, `${step.topic}-3`]);
    expect(JSON.stringify(quickCheckLesson(step, quickCheckSeed(step.id, 0), null))).toBe(JSON.stringify(l));
    expect(quickCheckSeed(step.id, 1)).not.toBe(quickCheckSeed(step.id, 0));
  });
  it('a sung topic with no range set → null (only non-sung questions are offered); with a range, fitted questions only', () => {
    const sung = topicSteps.find((s) => {
      const l = quickCheckLesson(s, 1, { low: 36, high: 96 } as never);
      return !!l && l.questions.every((q) => sungNotes(q));
    });
    expect(sung).toBeTruthy();
    expect(quickCheckLesson(sung!, 1, null)).toBeNull();
    const narrow = { low: 60, high: 64 } as never;
    const l = quickCheckLesson(sung!, 1, narrow);
    if (l) for (const q of l.questions) for (const m of sungNotes(q) ?? []) expect(m >= 60 && m <= 64).toBe(true);
  });
});

describe('lt-step-session-id (save keys)', () => {
  it('each mode saves under its own key; unit-scoped ids name their course', () => {
    expect(pathStepKey('ear', 'topic:basics-highlow:1', 'pquick')).toBe('pathstep:topic:basics-highlow:1:pquick');
    expect(pathStepKey('keys', 'check:u3')).toBe('pathstep:keys/check:u3');
    expect(pathStepKey('keys', 'topic:intervals:2~u5p1', 'step')).toBe('pathstep:keys/topic:intervals:2~u5p1:step');
    expect(parsePathStepKey('pathstep:keys/topic:intervals:2~u5p1:step')).toEqual({ course: 'keys', stepId: 'topic:intervals:2~u5p1', mode: 'step' });
    expect(parsePathStepKey('pathstep:topic:x:2:pquick')).toEqual({ course: null, stepId: 'topic:x:2', mode: 'pquick' });
    expect(parsePathStepKey('pathstep:keys/check:u3')).toEqual({ course: 'keys', stepId: 'check:u3', mode: null });
    expect(parsePathStepKey('topic:x:2')).toBeNull();
  });
});
