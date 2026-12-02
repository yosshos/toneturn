// PM phase E0 writers and the Ear level runtime (docs/SPEC-PROGRESS-MODEL.md v12.18 §3.2a, §3.3, §3A.1, §2.8, §10.1).
import { describe, expect, it } from 'vitest';
import { earTrialsOfSession, earRoundHousekeeping, earRoundLesson, engineTable, roundAfter, roundAnswerOf, ROUND_SESSION_PREFIX } from '../src/engine/earWriters';
import { srcOfResult } from '../src/engine/eventSource';
import { axisSessionWrite, silentByTakes, SILENT_JUMP } from '../src/engine/axisWrite';
import { EAR_TIER, earEligible, quickAnswer } from '../src/content/earTier';
import { genTopic, type TopicItem } from '../src/engine/topicKit';
import { createSession, type QuestionRecord, type SessionState } from '../src/engine/session';
import { ageRound, earLevelOf, mergeRound, newRound, type EarRound } from '../src/engine/earLevel';
import { axisReaders, earRoundRow, earTrialRows, mergeAxisRows, type AxisRow } from '../src/storage/axisRows';
import { applyResult, emptyProgress, type LessonResult } from '../src/storage/progress';
import type { LessonDef, Question } from '../src/engine/lesson';

const ELIG = earEligible();
/** A round-eligible exercise at the lowest melody tier that has one. */
const melodyTier = ELIG.melody.findIndex((xs) => xs.length > 0);
const EX = ELIG.melody[melodyTier][0];
const topicOf = (ex: string) => ex.slice(0, ex.lastIndexOf(':'));
const levelOf = (ex: string) => Number(ex.slice(ex.lastIndexOf(':') + 1));
const qOf = (ex: string, seed: number, id = `q${seed}`) => genTopic(topicOf(ex), seed, levelOf(ex), id) as Question;
const rec = (correct: boolean, extra: Partial<QuestionRecord> = {}): QuestionRecord => ({ attempts: [{ answer: 'x', correct, via: 'buttons' }], outcome: correct ? 'correct' : 'revealed', xp: 0, unclear: 0, ...extra });
const lessonOf = (questions: Question[], id: LessonDef['id'] = 'topic'): LessonDef => ({ id, version: 1, skill: 'intervals', scoring: { xpPerCorrect: 10, attemptLimit: 2 }, intro: [], questions });
const state = (questions: Question[], records: QuestionRecord[], id: LessonDef['id'] = 'topic'): Pick<SessionState, 'lesson' | 'records'> => ({ lesson: lessonOf(questions, id), records });

describe('E0 Ear trials (§3.2a)', () => {
  it('one trial per answered question of a placed exercise, with its flags and deterministic ids', () => {
    const qs = [qOf(EX, 1), qOf(EX, 2), qOf(EX, 3)];
    const s = state(qs, [rec(true), rec(false, { hinted: true }), { attempts: [], outcome: 'pending', xp: 0, unclear: 0 }]);
    const a = earTrialsOfSession(s, { sessionId: 'sess1', deviceId: 'dev', now: 10_000 });
    expect(a.map((x) => [x.id, x.area, x.t, x.ex, x.s, x.aided, x.roundAnswer, x.ch])).toEqual([
      ['dev:sess1:0', EAR_TIER[EX].area, EAR_TIER[EX].t, EX, 1, false, false, 'lesson'],
      ['dev:sess1:1', EAR_TIER[EX].area, EAR_TIER[EX].t, EX, 0, true, false, 'lesson'],
    ]);
    expect(a[0].inRound).toBe(quickAnswer(qs[0] as TopicItem));
    expect(a[0].ts).toBeLessThan(a[1].ts);
    // a second write (the end of the lesson) gives the same ids
    expect(earTrialsOfSession(s, { sessionId: 'sess1', deviceId: 'dev', now: 20_000 }).map((x) => x.id)).toEqual(a.map((x) => x.id));
  });

  it('an aid on screen is aided; level tests and games write none; round answers are flagged', () => {
    const q = { ...qOf(EX, 4), aid: 'keymap' as const };
    expect(earTrialsOfSession(state([q], [rec(true)]), { sessionId: 's', deviceId: 'd', now: 1 })[0].aided).toBe(true);
    expect(earTrialsOfSession(state([qOf(EX, 5)], [rec(true)], 'placement'), { sessionId: 's', deviceId: 'd', now: 1 })).toEqual([]);
    expect(earTrialsOfSession(state([qOf(EX, 6)], [rec(true)]), { sessionId: 'game:x', deviceId: 'd', now: 1 })).toEqual([]);
    expect(earTrialsOfSession(state([qOf(EX, 7)], [rec(true)]), { sessionId: `${ROUND_SESSION_PREFIX}m`, deviceId: 'd', now: 1 })[0].roundAnswer).toBe(true);
  });

  it("a trial row's first write already carries the contrast rule (first 5 per exercise per 8 h are cold)", () => {
    const qs = Array.from({ length: 7 }, (_, i) => qOf(EX, 20 + i));
    const trials = earTrialsOfSession(state(qs, qs.map(() => rec(true))), { sessionId: 'c', deviceId: 'd', now: 50_000 });
    const row = Object.values(earTrialRows(trials))[0];
    expect(row.kind === 'trials' && row.trials.filter((x) => x.cold).length).toBe(5);
  });

  it('a skipped round item counts as a wrong answer', () => {
    expect(roundAnswerOf(qOf(EX, 30), { attempts: [], outcome: 'skipped', xp: 0, unclear: 0 })).toMatchObject({ correct: false });
    expect(roundAnswerOf(qOf(EX, 31), { attempts: [], outcome: 'pending', xp: 0, unclear: 0 })).toBeNull();
  });

  it('a question outside EAR_TIER writes nothing', () => {
    const q = { ...qOf(EX, 8), topic: 'not-a-topic' } as Question;
    expect(earTrialsOfSession(state([q], [rec(true)]), { sessionId: 's', deviceId: 'd', now: 1 })).toEqual([]);
  });
});

describe('E0 source tags (§3A.1)', () => {
  it('lesson and drill pass the allow-list; games, chart and My song never do', () => {
    expect(srcOfResult('abc', 'topic')).toBe('lesson');
    expect(srcOfResult('step-x', 'intervals')).toBe('lesson');
    expect(srcOfResult('tech-1', 'technique')).toBe('drill');
    expect(srcOfResult('game:x', 'game-flight')).toBe('game');
    expect(srcOfResult('s', 'my-song-keys')).toBe('mysong');
    expect(srcOfResult('comp-keys-1', 'chart-comp')).toBe('chart');
  });

  it('applyResult writes the source on every event of the row', () => {
    const r: LessonResult = { lessonId: 'topic', lessonVersion: 1, sessionId: 'abc', completedAt: '2026-12-01T10:00:00.000Z', firstTry: 1, total: 1, xp: 10, missed: [], items: [{ id: 'abc:q1', skill: 'intervals', difficulty: 1000, correct: true, tag: 't' }] };
    const p = applyResult(emptyProgress(), r, new Date('2026-12-01T10:00:00Z'));
    expect(p.ratingEvents?.find((e) => e.id === 'abc:q1')?.src).toBe('lesson');
  });
});

describe('E0 the promotion round (§3.3)', () => {
  const table = engineTable();
  it('fresh quick-answer items in equal shares from E(t), no aids, one attempt', () => {
    const l = earRoundLesson({ table, area: 'melody', t: melodyTier, seed: 42 })!;
    expect(l.questions.length).toBe(30);
    expect(l.noAids && l.exam).toBe(true);
    expect(l.scoring.attemptLimit).toBe(1);
    const E = ELIG.melody[melodyTier];
    const counts = new Map<string, number>();
    for (const q of l.questions) {
      const x = q as { topic: string; level: number };
      counts.set(`${x.topic}:${x.level}`, (counts.get(`${x.topic}:${x.level}`) ?? 0) + 1);
      expect(quickAnswer(q as TopicItem)).toBe(true);
    }
    expect([...counts.keys()].every((k) => E.includes(k))).toBe(true);
    const c = [...counts.values()];
    expect(Math.max(...c) - Math.min(...c)).toBeLessThanOrEqual(1);
    expect(earRoundLesson({ table, area: 'melody', t: melodyTier, seed: 1, dueToday: () => true })).toBeNull();
  });

  it('the SPRT folds over the lesson; a clean run passes, a wrong run fails', () => {
    const l = earRoundLesson({ table, area: 'melody', t: melodyTier, seed: 7 })!;
    const base = newRound({ area: 'melody', t: melodyTier, deviceId: 'd', startedAt: 1, localDay: '2026-12-01', retry: false });
    const all = (ok: boolean) => ({ ...createSession(l), records: l.questions.map(() => rec(ok)) });
    expect(roundAfter(base, all(true), 5).status).toBe('passed');
    expect(roundAfter(base, all(false), 5).status).toBe('failed');
    const nine = { ...createSession(l), records: l.questions.map((_, i) => (i < 9 ? rec(true) : { attempts: [], outcome: 'pending' as const, xp: 0, unclear: 0 })) };
    expect(roundAfter(base, nine, 5)).toMatchObject({ status: 'open', answered: 9 });
    expect(roundAnswerOf(l.questions[0], rec(true))?.correct).toBe(true);
  });

  it('housekeeping: a crashed open round is abandoned, a resumed one left again fails, the close ages once a day', () => {
    const r0 = newRound({ area: 'melody', t: 2, deviceId: 'me', startedAt: 1, localDay: '2026-12-01', retry: false });
    const other = { ...r0, id: 'other', deviceId: 'them' };
    const resumed: EarRound = { ...r0, id: 'res', status: 'abandoned', resumed: true };
    const out = earRoundHousekeeping([r0, other, resumed], 'me', { now: 100, today: '2026-12-02', offerable: true });
    expect(out.map((r) => [r.id, r.status, r.offerableDays])).toEqual([[r0.id, 'abandoned', 1], ['res', 'failed', 0]]);
    const again = earRoundHousekeeping(out.slice(0, 1), 'me', { now: 200, today: '2026-12-02', offerable: true });
    expect(again).toEqual([]);
    expect(earRoundHousekeeping([r0], 'me', { now: 1, today: 'x', offerable: false, running: r0.id })).toEqual([]);
  });

  it('a stored round keeps its growing close count through the merge (tie on status)', () => {
    const r0: EarRound = { ...newRound({ area: 'melody', t: 2, deviceId: 'me', startedAt: 1, localDay: '2026-12-01', retry: false }), status: 'abandoned' };
    const aged = ageRound(r0, true, 5, '2026-12-02');
    expect(mergeRound(r0, aged).offerableDays).toBe(1);
    expect(ageRound(aged, true, 6, '2026-12-02')).toBe(aged);
  });
});

describe('E0 the session-end write (§2.8, §10.1)', () => {
  const now = new Date('2026-12-01T10:00:00Z');
  const base = { course: 'ear' as const, items: {}, deviceId: 'me', now, day: '2026-12-01' };
  it('the first write seeds silently; a passed round is then a level-up with its XP, once', () => {
    const first = axisSessionWrite({ ...base, rows: undefined });
    expect(first.seeded).toBe(true);
    expect(first.ups).toEqual([]);
    let rows: Record<string, AxisRow> = first.rows;
    const passed: EarRound = { ...newRound({ area: 'melody', t: 2, deviceId: 'me', startedAt: now.getTime() - 1000, localDay: '2026-12-01', retry: false }), status: 'passed', shown: true, closedAt: now.getTime() };
    rows = mergeAxisRows(rows, earRoundRow('melody', [passed]))!;
    expect(earLevelOf(axisReaders(rows).rounds(), 'melody')).toBe(2);
    const w = axisSessionWrite({ ...base, rows });
    expect(w.ups.map((u) => [u.id, u.from, u.to])).toContainEqual(['ear:melody:2', -1, 2]);
    expect(w.xp).toEqual([{ key: 'levelup:ear:melody:2', xp: 100 }]);
    rows = mergeAxisRows(rows, w.rows)!;
    expect(axisReaders(rows).shownHW('ear', 'melody')).toBe(2);
    expect(axisReaders(rows).levelUps('ear').map((u) => u.id)).toContain('ear:melody:2');
    // a repeat writes no new level-up
    expect(axisSessionWrite({ ...base, rows }).ups).toEqual([]);
  });

  it('a silent write records the level without a moment (a history that arrived by sync)', () => {
    const seeded = axisSessionWrite({ ...base, rows: undefined }).rows;
    const passed: EarRound = { ...newRound({ area: 'harmony', t: 3, deviceId: 'me', startedAt: 1, localDay: '2026-12-01', retry: false }), status: 'passed', shown: true, closedAt: 2 };
    const rows = mergeAxisRows(seeded, earRoundRow('harmony', [passed]))!;
    const w = axisSessionWrite({ ...base, rows, silent: true });
    expect(w.ups).toEqual([]);
    expect(axisReaders(mergeAxisRows(rows, w.rows)).shownHW('ear', 'harmony')).toBe(3);
  });

  it('the silence rule by takes: no marker, or a jump bigger than one session', () => {
    expect(silentByTakes(undefined, 5)).toBe(true);
    expect(silentByTakes(100, 100 + SILENT_JUMP + 1)).toBe(true);
    expect(silentByTakes(100, 160)).toBe(false);
  });
});
