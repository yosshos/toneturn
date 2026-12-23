// Owner 2026-12-23: "I do not want to hear again that it is in the spec or the research but not in the code." Every row and
// listed point of the two piano researches has a line in docs/research/ledger/ledger.csv (built by build.py beside it). A
// line can not vanish, and can not be called done without its code, a test that exists, and how it was seen working.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const COLS = ['id', 'line', 'section', 'kind', 'text', 'status', 'decision', 'code', 'test', 'seen', 'notes'] as const;
type Line = Record<(typeof COLS)[number], string>;
function parse(csv: string): Line[] {
  const rows: string[][] = [[]];
  let cell = '';
  let q = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (q) {
      if (c === '"' && csv[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') (rows[rows.length - 1].push(cell), (cell = ''));
    else if (c === '\n') (rows[rows.length - 1].push(cell), (cell = ''), rows.push([]));
    else if (c !== '\r') cell += c;
  }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  expect(head).toEqual([...COLS]);
  return body.map((r) => Object.fromEntries(COLS.map((k, i) => [k, r[i] ?? ''])) as Line);
}
const SOURCES = { P: 'docs/research/PIANO-ORDER-FABLE-2026-12-23.md', I: 'docs/research/IMPROV-PATH-FABLE-REV2-2026-12-23.md' };
const STATUS = ['unsorted', 'info', 'question', 'rejected', 'todo', 'building', 'built', 'done'];
/** Lines nobody has read against the code yet: only ever fewer. */
const UNSORTED_MAX = 1402;

describe('the research ledger', () => {
  const all = parse(readFileSync('docs/research/ledger/ledger.csv', 'utf8'));
  it('holds every table row and listed point of both researches', () => {
    for (const [tag, path] of Object.entries(SOURCES)) {
      const src = readFileSync(path, 'utf8').split(/\r?\n/);
      const sep = (s: string | undefined) => !!s && /^\|[\s:|-]+\|\s*$/.test(s);
      const want = src.filter((l, i) => (l.startsWith('|') ? !sep(l) && !sep(src[i + 1]) : /^\s*(\d+\.|-) \S/.test(l))).length;
      expect(all.filter((r) => r.id.startsWith(tag)).length, path).toBeGreaterThanOrEqual(want);
    }
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length);
  });
  it('every line has a known status, and the unread ones only get fewer', () => {
    expect(all.filter((r) => !STATUS.includes(r.status)).map((r) => r.id)).toEqual([]);
    expect(all.filter((r) => r.status === 'unsorted').length).toBeLessThanOrEqual(UNSORTED_MAX);
  });
  it('done = code, a test that exists, and how it was seen; built = code that exists, not seen yet; rejected = who decided and why', () => {
    const bad = all.filter((r) => {
      if (r.status === 'done') return !r.code || !r.seen || !r.test || !r.test.split(';').every((t) => existsSync(t.trim())) || !r.code.split(';').every((c) => existsSync(c.trim().split(':')[0]));
      // in the code, nobody has seen it work: the code path must exist, and so must every test it names
      if (r.status === 'built') return !r.code || !!r.seen || !r.code.split(';').every((c) => existsSync(c.trim().split(':')[0])) || (!!r.test && !r.test.split(';').every((t) => existsSync(t.trim())));
      if (r.status === 'rejected') return !r.decision || !r.notes;
      return false;
    });
    expect(bad.map((r) => `${r.id} ${r.status}: ${r.text.slice(0, 60)}`)).toEqual([]);
  });
});
