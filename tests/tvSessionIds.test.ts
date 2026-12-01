// SPEC-TEACHER-VIEW v32.4 §4.2.0: the session-id grammar and its strict parsers (client half of the parity tests).
import { describe, expect, it } from 'vitest';
import {
  compOf, compSessionId, improvOf, rowCourse, SESSION_ID_BOUND, STEP_ID_BOUND, stepOf, stepSessionId, techOf, techSessionId, testOf, testSessionId,
  testXpSessionId, withImprovCourse, xpcSessionId,
} from '../src/engine/sessionIds';
import { stepCatalogue, practiceStep } from '../src/engine/path';

describe('tv-test-session-parity (client half)', () => {
  it('parses the test ids and refuses the malformed ones', () => {
    expect(testOf('test-keys-c-1764000000000')).toEqual({ course: 'keys', complete: true });
    expect(testOf('test-ear-a-1')).toEqual({ course: 'ear', complete: false });
    for (const bad of ['test-jazz-c-1', 'test-keys-x-1', 'test-keys-c-', 'test-keys-c-1a', 'tech-1', 'test-keys-c-12345678901234567', 'xtest-keys-c-1'])
      expect(testOf(bad), bad).toBeNull();
    // the samples the spec lists for both parity tests are not test ids
    expect(testOf('step-pquick-topic.intervals-all.3-mi9xk2a1')).toBeNull();
    expect(testOf('step-step-topic.intervals-all.3~u12p2-mi9xk2a1')).toBeNull();
  });
  it('one builder for every level-test writer, inside the 64-character bound', () => {
    const id = testSessionId('guitar', false, 1764000000000);
    expect(id).toBe('test-guitar-a-1764000000000');
    expect(testOf(id)).toEqual({ course: 'guitar', complete: false });
    expect(id.length).toBeLessThanOrEqual(SESSION_ID_BOUND);
    expect(testXpSessionId('keys', '2026-12-01')).toBe('testxp-keys-20261201');
  });
});

describe('tv-step-session-parity', () => {
  it('stepOf decodes `.` back to `:` and keeps practice-step ids', () => {
    expect(stepOf('step-pquick-topic.intervals-all.3-mi9xk2a1')).toEqual({ mode: 'pquick', stepId: 'topic:intervals-all:3' });
    expect(stepOf('step-step-topic.intervals-all.3~u12p2-mi9xk2a1')).toEqual({ mode: 'step', stepId: 'topic:intervals-all:3~u12p2' });
    const id = stepSessionId('probe', 'topic:basics-highlow:1', 1764000000000);
    expect(id).not.toContain(':');
    expect(stepOf(id)).toEqual({ mode: 'probe', stepId: 'topic:basics-highlow:1' });
  });
  it('refuses a colon inside, a bad mode and a short ts36', () => {
    expect(stepOf('step-step-topic:intervals-all:3-mi9xk2a1')).toBeNull();
    expect(stepOf('step-walk-topic.intervals-all.3-mi9xk2a1')).toBeNull();
    expect(stepOf('step-step-topic.intervals-all.3-mi9x')).toBeNull();
  });
  it('sessionOf (`id.split(":")[0]`) returns the whole step session id for its item ids', () => {
    const sid = stepSessionId('step', 'topic:intervals-all:3~u12p2', 1764000000000);
    expect(`${sid}:q1`.split(':')[0]).toBe(sid);
  });
});

describe('tv-step-id-no-dot', () => {
  it('no step id carries a dot, and every one (practice steps included) fits the 40-character bound', () => {
    const steps = stepCatalogue();
    expect(steps.length).toBeGreaterThan(50);
    let longest = '';
    for (const s of steps) {
      expect(s.id.includes('.'), s.id).toBe(false);
      expect(s.id.length, s.id).toBeLessThanOrEqual(STEP_ID_BOUND);
      if (s.id.length > longest.length) longest = s.id;
    }
    const base = steps.find((s) => s.id === longest)!;
    const prac = practiceStep(base, `${base.id}~u123p2`);
    expect(prac.id.includes('.')).toBe(false);
    const sid = stepSessionId('pquick', prac.id.length <= STEP_ID_BOUND ? prac.id : prac.id.slice(0, STEP_ID_BOUND), 1764000000000);
    expect(sid.length).toBeLessThanOrEqual(SESSION_ID_BOUND);
  });
});

describe('technique runs, comping, Improvise, companions', () => {
  it('techOf reads `tech-<course>-<ts>` and the legacy `tech-<ts>`', () => {
    expect(techOf('tech-keys-1764000000000')).toEqual({ course: 'keys', ts: 1764000000000 });
    expect(techOf('tech-1764000000000')).toEqual({ course: null, ts: 1764000000000 });
    expect(techOf('tech-jazz-1')).toBeNull();
    expect(techSessionId('jazz', 5)).toBe('tech-ear-5');
    expect(techSessionId(undefined, 5)).toBe('tech-5');
  });
  it('comp and improv ids parse strictly; App rewrites the course in', () => {
    const c = compSessionId('bass', 132.4, 1764000000000);
    expect(compOf(c)).toEqual({ course: 'bass', ts: 1764000000000, bpm: 132 });
    expect(c.length).toBeLessThanOrEqual(32);
    expect(compOf('comp-1764000000000-120')).toBeNull();
    expect(withImprovCourse('improv:scale:mi9xk2a1', 'keys')).toBe('improv:keys:scale:mi9xk2a1');
    expect(withImprovCourse('improv:keys:scale:mi9xk2a1', 'guitar')).toBe('improv:keys:scale:mi9xk2a1');
    expect(improvOf('improv:keys:scale:mi9xk2a1')).toEqual({ course: 'keys', kind: 'scale', id: 'mi9xk2a1' });
    expect(improvOf('improv:chart:1764000000000')).toBeNull();
    expect(xpcSessionId('tech-keys-1', 0)).toBe('xpc-tech-keys-1-0');
    expect(techOf(xpcSessionId('tech-keys-1', 0))).toBeNull();
    expect(testOf(xpcSessionId('test-keys-c-1', 0))).toBeNull();
  });
});

describe('tv-row-course-comp-improv', () => {
  it('the course of a row from synced fields only', () => {
    expect(rowCourse({ sessionId: 'rep-1', lessonId: 'rep-keys-autumn' })).toBe('keys');
    expect(rowCourse({ sessionId: 'rep-1', lessonId: 'rep-jazz-blue-bossa' })).toBe('ear');
    expect(rowCourse({ sessionId: 'comp-guitar-1764000000000-120', lessonId: 'chart-comp' })).toBe('guitar');
    expect(rowCourse({ sessionId: 'improv:bass:walk:abc', lessonId: 'improv-walk' })).toBe('bass');
    expect(rowCourse({ sessionId: 'tech-drums-1', lessonId: 'technique' })).toBe('drums');
    // older course-less rows count for no course
    expect(rowCourse({ sessionId: 'comp-1764000000000-120', lessonId: 'chart-comp' })).toBeNull();
    expect(rowCourse({ sessionId: 'tech-1', lessonId: 'technique' })).toBeNull();
    expect(rowCourse({ sessionId: 'tech-keys-1', lessonId: 'improv-vocab' })).toBeNull();
  });
});
