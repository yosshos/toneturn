// SPEC-SUNG-TIME step 3: the tempo ladder for reviews of fast sung runs (§4.1, §13.3, §15.2, §16.1–16.2, §17, §18.1, §19).
import { describe, expect, it } from 'vitest';
import { nextRungs, parseRunRungs, rungOutcomes, type RungOutcome } from '../src/engine/runRung';
import { questionFromTag, reviewLesson } from '../src/engine/adaptive';
import { questionTag, runsWorkshop, type SingRunQuestion } from '../src/engine/lesson';
import { advance, createSession, grade, newTurn } from '../src/engine/session';
import { resultFromSession } from '../src/storage/progress';
import { gradeRun, runTolerance, syntheticRun } from '../src/engine/runs';

const out = (level: number, rung: 0.6 | 0.8 | 1, result: RungOutcome['result']): RungOutcome => ({ level, rung, result });

describe('nextRungs', () => {
  it('a first-try pass climbs a rung: 60 → 80 → 100, and stays at 100', () => {
    let r = nextRungs({}, [out(4, 0.6, 'pass')]);
    expect(r[4]).toEqual({ rung: 0.8, misses: 0 });
    r = nextRungs(r, [out(4, 0.8, 'pass')]);
    expect(r[4]).toEqual({ rung: 1, misses: 0 });
    r = nextRungs(r, [out(4, 1, 'pass')]);
    expect(r[4]).toEqual({ rung: 1, misses: 0 });
  });
  it('two misses in a row at one rung step down (kept across sessions), never below 60', () => {
    let r = nextRungs({ 5: { rung: 0.8, misses: 0 } }, [out(5, 0.8, 'miss')]);
    expect(r[5]).toEqual({ rung: 0.8, misses: 1 });
    r = nextRungs(r, [out(5, 0.8, 'miss')]);
    expect(r[5]).toEqual({ rung: 0.6, misses: 0 });
    r = nextRungs(r, [out(5, 0.6, 'miss')]);
    r = nextRungs(r, [out(5, 0.6, 'miss')]);
    expect(r[5]).toEqual({ rung: 0.6, misses: 0 });
  });
  it('a pass between misses resets the count', () => {
    let r = nextRungs({ 3: { rung: 0.8, misses: 1 } }, [out(3, 0.8, 'pass')]);
    expect(r[3]).toEqual({ rung: 1, misses: 0 });
    r = nextRungs({ 3: { rung: 0.6, misses: 1 } }, [out(3, 0.6, 'pass')]);
    expect(r[3]).toEqual({ rung: 0.8, misses: 0 });
  });
  it('a miss at 100 % goes back to 80 % with no misses counted', () => {
    expect(nextRungs({ 6: { rung: 1, misses: 0 } }, [out(6, 1, 'miss')])[6]).toEqual({ rung: 0.8, misses: 0 });
  });
  it("a second-try pass, a skip or no answer ('none') changes nothing", () => {
    const s = { 4: { rung: 0.8 as const, misses: 1 as const } };
    expect(nextRungs(s, [out(4, 0.8, 'none')])).toEqual(s);
    expect(nextRungs({}, [out(4, 0.6, 'none')])).toEqual({});
  });
  it('two questions at one level: the worse result wins; other levels move on their own', () => {
    const r = nextRungs({}, [out(4, 0.6, 'pass'), out(4, 0.6, 'miss'), out(7, 0.6, 'pass')]);
    expect(r[4]).toEqual({ rung: 0.6, misses: 1 });
    expect(r[7]).toEqual({ rung: 0.8, misses: 0 });
  });
  it('the stored value is checked', () => {
    expect(parseRunRungs({ 3: { rung: 0.8, misses: 1 }, 4: { rung: 0.7 }, x: { rung: 1 }, 5: null })).toEqual({ 3: { rung: 0.8, misses: 1 } });
    expect(parseRunRungs('junk')).toEqual({});
  });
});

describe('the review builds a fast run at its rung', () => {
  const tag = 'srun:C0:4:min-penta:turn:4:echo';
  it('slowed: the rung speed, the full speed kept, the item id unchanged', () => {
    const q = questionFromTag(tag, 7, 'r1', { runRung: {} }) as SingRunQuestion;
    expect(q.run).toMatchObject({ nps: 2.4, fullNps: 4, slowed: true, rung: 0.6 });
    expect(questionTag(q)).toBe(tag);
    const q8 = questionFromTag(tag, 7, 'r1', { runRung: { 4: { rung: 0.8, misses: 0 } } }) as SingRunQuestion;
    expect(q8.run).toMatchObject({ nps: 3.2, fullNps: 4, slowed: true, rung: 0.8 });
    const q1 = questionFromTag(tag, 7, 'r1', { runRung: { 4: { rung: 1, misses: 0 } } }) as SingRunQuestion;
    expect(q1.run).toMatchObject({ nps: 4, fullNps: 4, rung: 1 });
    expect(q1.run.slowed).toBeUndefined();
  });
  it("a fast level ignores an old tag's slowed speed; slow levels and no ladder stay as they were", () => {
    const old = questionFromTag('srun:C0:4:min-penta:turn:2.4:echo', 7, 'r1') as SingRunQuestion;
    expect(old.run.nps).toBe(4);
    expect(old.run.rung).toBeUndefined();
    const slow = questionFromTag('srun:C0:2:major:up:2.7:told', 7, 'r1', { runRung: {} }) as SingRunQuestion;
    expect(slow.run).toMatchObject({ nps: 2.7 });
    expect(slow.run.rung).toBeUndefined();
    expect(slow.run.slowed).toBeUndefined();
  });
  it('reviewLesson hands the rungs on; outcomes come from the records', () => {
    const items = [{ questionId: 'q1', key: tag, answer: 'accurate', addedAt: '2026-11-01T00:00:00Z' }];
    const def = reviewLesson(items, 3, 5, new Date('2026-12-03'), { runRung: { 4: { rung: 0.8, misses: 0 } } })!;
    const q = def.questions[0] as SingRunQuestion;
    expect(q.run.rung).toBe(0.8);
    let s = newTurn(createSession(def), 'listening');
    [s] = grade(s, s.turn, 0, 'accurate', 'voice', { accuracy: 0.9 });
    expect(rungOutcomes(s.lesson.questions, s.records)).toEqual([{ level: 4, rung: 0.8, result: 'pass' }]);
    expect(rungOutcomes(s.lesson.questions, [{ outcome: 'correct-retry' }])[0].result).toBe('none');
    expect(rungOutcomes(s.lesson.questions, [{ outcome: 'revealed' }])[0].result).toBe('miss');
    expect(rungOutcomes(s.lesson.questions, [{ outcome: 'skipped' }])[0].result).toBe('none');
    // not on the ladder: no outcome
    expect(rungOutcomes(runsWorkshop(4, 1).questions, [])).toEqual([]);
  });
  it('a slowed run keeps the full tempo’s pitch tolerance', () => {
    expect(runTolerance(4)).toBeGreaterThan(runTolerance(2.4));
    const fr = syntheticRun([60, 62, 64, 67, 69, 72], 2.4, { cents: [40, 40, 40, 40, 40, 40] });
    expect(gradeRun(fr, [60, 62, 64, 67, 69, 72], 2.4).notes[0].status).toBe('sharp');
    expect(gradeRun(fr, [60, 62, 64, 67, 69, 72], 2.4, 4).notes[0].status).toBe('ok');
  });
});

describe('slowed questions never reach the rating, the sequences row, the mistakes or the reviews', () => {
  it('the workshop: only the 100 % takes count', () => {
    const def = runsWorkshop(4, 11);
    const slowed = def.questions.filter((q) => q.kind === 'sing-run' && q.run.slowed);
    expect(slowed.map((q) => q.id)).toEqual(['q1', 'q2', 'q4', 'q5']);
    // the slowed takes keep the 100 % take's item id
    expect(questionTag(def.questions[0])).toBe(questionTag(def.questions[2]));
    let s = newTurn(createSession(def), 'listening');
    // q1 missed three times (revealed), every other take right first time
    for (let k = 0; k < 3; k++) [s] = grade(s, s.turn, 0, 'wrong', 'voice', { accuracy: 0.2 });
    s = advance(s);
    for (let i = 1; i < def.questions.length; i++) {
      [s] = grade(s, s.turn, i, 'accurate', 'voice', { accuracy: 0.95 });
      s = advance(s);
    }
    const r = resultFromSession(s, 'sess', new Date('2026-12-03T10:00:00Z'));
    expect(r.missed).toEqual([]);
    const rated = (r.items ?? []).filter((x) => !x.id.endsWith(':mem'));
    expect(rated.map((x) => x.id)).toEqual(['sess:q3', 'sess:q6']);
    expect((r.items ?? []).filter((x) => x.id.endsWith(':mem')).map((x) => x.id)).toEqual(['sess:q3:mem', 'sess:q6:mem']);
  });
});
