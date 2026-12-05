// Fix list 2026-12-02 item 6 (owner): finished homework took a large part of Home and would pile up for a student who
// gets homework all the time. The card lists only what is open; the week's done ones sit closed under "Done (n)".
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { homeworkLists, HOMEWORK_ROWS } from '../src/ui/Classes';
import type { AssignItem } from '../src/cloud/teacher';

const NOW = Date.parse('2026-12-02T12:00:00Z');
const item = (id: string, dueOn: string, score: number | null, at = '2026-12-01T19:50:00Z'): AssignItem => ({
  id,
  kind: 'drill',
  lessonId: 'drill',
  ref: `drill:scales-3@${id.length % 12}/5`,
  dueOn,
  strictness: 'moderate',
  targetBpm: null,
  note: null,
  createdAt: '2026-11-26T16:00:00Z',
  submissions: score === null ? [] : [{ id: `s-${id}`, createdAt: at, score, minutes: 5, comment: null, mark: null }],
});

describe('Home homework card: open only, done closed (item 6)', () => {
  // the owner's class on 2026-12-01: five passed, F major sent at 0.64 (below "moderate"), one new
  const items = [item('c', '2026-11-26', 0.85, '2026-11-27T10:30:00Z'), item('g', '2026-11-26', 0.85, '2026-11-27T12:49:00Z'), item('eb', '2026-11-26', 0.88, '2026-11-27T14:00:00Z'), item('bb', '2026-11-26', 0.85, '2026-11-27T15:13:00Z'), item('d', '2026-11-28', 0.85, '2026-11-28T07:13:00Z'), item('f', '2026-11-27', 0.64), item('new', '2026-12-05', null)];
  it('open = not passed (sent below the bar stays open), in the teacher’s order; done = every passed one, newest first', () => {
    const { open, done } = homeworkLists(items, NOW);
    expect(open.map((a) => a.id)).toEqual(['f', 'new']);
    expect(done.map((a) => a.id)).toEqual(['d', 'bb', 'eb', 'g', 'c']);
  });
  it('2026-12-05 (owner: "Done (1)" after five passed): a done one older than a week stays in the folded list', () => {
    // the owner's class on 2026-12-05: c, g, eb, bb (27 Nov) and d (28 Nov) passed, then F major passed today
    const dec5 = Date.parse('2026-12-05T18:00:00Z');
    const later = [...items.slice(0, 5), item('f', '2026-11-27', 0.9, '2026-12-05T17:00:00Z')];
    expect(homeworkLists(later, dec5).done.map((a) => a.id)).toEqual(['f', 'd', 'bb', 'eb', 'g', 'c']);
    expect(homeworkLists([item('old', '2026-11-01', 0.9, '2026-11-20T10:00:00Z')], NOW).done.map((a) => a.id)).toEqual(['old']);
  });
  it('source: done rows only inside the closed <details>, at most HOMEWORK_ROWS open rows on Home', () => {
    const src = readFileSync('src/ui/Classes.tsx', 'utf8');
    const card = src.slice(src.indexOf('export function AssignedCard'), src.indexOf("const ASK_KEY = 'tt.classPushAsk';"));
    expect(card).toMatch(/<details className="ac-done"[^>]*>\s*<summary>/);
    expect(card).not.toMatch(/<details[^>]*\bopen\b/);
    expect(card).toMatch(/open\.slice\(0, HOMEWORK_ROWS\)/);
    expect(HOMEWORK_ROWS).toBeLessThanOrEqual(4);
  });
});
