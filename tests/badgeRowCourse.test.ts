import { describe, expect, it } from 'vitest';
import { TOPIC_GEN } from '../src/engine/topics';
import '../src/engine/topicsInstrument';
import { badgeRowCourse, INSTRUMENT_TOPIC_COURSE } from '../src/engine/badgeRows';
import { badgeKicker } from '../src/engine/badgeText';
import { COURSE_IDS as REGISTRY_COURSE_IDS } from '../src/engine/registry';

// 2026-12-08 (owner): the keys session's "First Session" badge said "Badge · Ear" — the session's first row was the
// keys course's reading lesson (topic key-read), and every topic row booked under Ear.
describe('badge row course: an instrument course’s own topics belong to that course', () => {
  it('the table is the generators’ single-course topics (forPlays, piano = keys)', () => {
    const courses = new Set<string>(REGISTRY_COURSE_IDS as readonly string[]);
    const want: Record<string, string> = {};
    for (const [id, t] of Object.entries(TOPIC_GEN)) {
      const fp = (t as { forPlays?: string[] }).forPlays;
      if (!fp) continue;
      const cs = [...new Set(fp.map((x) => (x === 'piano' ? 'keys' : x)).filter((x) => courses.has(x) && x !== 'ear'))];
      if (cs.length === 1) want[id] = cs[0];
    }
    expect(INSTRUMENT_TOPIC_COURSE).toEqual(want);
  });

  it('the workout’s reading lesson (a path step) is a keys row; its First Session kicker names Piano', () => {
    const r = { sessionId: 'step-step-topic.key-read.1-mxdr9amg', lessonId: 'topic' };
    expect(badgeRowCourse(r, 'ear')).toBe('keys');
    expect(badgeKicker(badgeRowCourse(r, 'ear'), 'en')).not.toMatch(/Ear/);
  });

  it('a topic practice outside the path reads its topic from the items’ tags', () => {
    expect(badgeRowCourse({ sessionId: 'abc123', lessonId: 'topic', items: [{ tag: 'topic:fret-notes:2:99' }] } as never, 'ear')).toBe('guitar');
  });

  it('shared topics and Ear lessons stay under Ear', () => {
    expect(badgeRowCourse({ sessionId: 'step-step-topic.play-back.1-abc123', lessonId: 'topic' }, 'ear')).toBe('ear');
    expect(badgeRowCourse({ sessionId: 's1', lessonId: 'bflat-two-homes' }, 'ear')).toBe('ear');
  });
});
