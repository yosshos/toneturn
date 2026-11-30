// The spec library guard (ZOOMOUT-PLAN-2026-11-30, technical decision 1): no builder follows a stale spec.
// Every docs/SPEC-*.md carries a `Doc status:` line under its title, docs/SPECS-INDEX.md lists every spec (and no
// file that doesn't exist), and the versions the index records and pins equal each spec's current header version.
// When a spec's header version changes, this fails until its index row and every row that pins it are re-checked.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const DOCS = 'docs';
const STATUSES = ['canonical', 'partly superseded', 'superseded', 'historical'] as const;

// Specs whose `Doc status:` line is still pending: other writers were editing them on 2026-11-30, so the
// librarian pass left their bodies alone. Remove a name from this list as soon as that spec gets its line;
// the test below fails if a listed spec already has one, so the list can only shrink.
const STATUS_LINE_PENDING = new Set([
  'SPEC-PROGRESS-MODEL.md',
  'SPEC-LEVEL-TEST.md',
  'SPEC-PLACEMENT.md',
  'SPEC-SOCIAL.md',
  'SPEC-TEACHER-VIEW.md',
  'SPEC-BADGES.md',
  'SPEC-DAILY-ALLOCATION.md',
]);

const specFiles = readdirSync(DOCS).filter((f) => /^SPEC-.*\.md$/.test(f)).sort();
const lines = (f: string) => readFileSync(`${DOCS}/${f}`, 'utf8').replace(/^﻿/, '').split(/\r?\n/);

/** The header version: `vN[.N]` in the title, else Hebrew `גרסה N` in the title, else a `**גרסה:** vN` line. */
function headerVersion(f: string): string | null {
  const ls = lines(f);
  const m = ls[0].match(/\bv(\d+(?:\.\d+)*)\b/) ?? ls[0].match(/גרסה\s+(\d+(?:\.\d+)*)/);
  if (m) return m[1];
  for (const l of ls.slice(1, 10)) {
    const g = l.match(/^\*\*גרסה:\*\*\s*v?(\d+(?:\.\d+)*)/);
    if (g) return g[1];
  }
  return null;
}

const statusLine = (f: string) => lines(f).slice(0, 10).find((l) => l.startsWith('Doc status:'));

type Row = { file: string; status: string; version: string; pins: string };
const index = readFileSync(`${DOCS}/SPECS-INDEX.md`, 'utf8');
const rows: Row[] = index
  .split(/\r?\n/)
  .filter((l) => l.startsWith('| `'))
  .map((l) => {
    const c = l.split('|').map((s) => s.trim());
    return { file: c[1].replace(/`/g, ''), status: c[2], version: c[3], pins: c[6] };
  });

describe('spec library: status lines, SPECS-INDEX and pinned versions', () => {
  it('finds the specs and the index rows', () => {
    expect(specFiles.length).toBeGreaterThan(50);
    expect(rows.length).toBeGreaterThan(50);
  });

  it('every spec has a `Doc status:` line in its first 10 lines (except the commented allow-list)', () => {
    const missing = specFiles.filter((f) => !STATUS_LINE_PENDING.has(f) && !statusLine(f));
    expect(missing).toEqual([]);
    for (const f of specFiles) {
      const s = statusLine(f);
      if (!s) continue;
      expect(s, f).toMatch(new RegExp(`^Doc status: (${STATUSES.join('|')}) — .+ \\(\\d{4}-\\d{2}-\\d{2}\\)$`));
    }
  });

  it('the allow-list only shrinks: each name is a real spec still without its status line', () => {
    for (const f of STATUS_LINE_PENDING) {
      expect(existsSync(`${DOCS}/${f}`), `${f} exists`).toBe(true);
      expect(statusLine(f), `${f} has its line now: remove it from STATUS_LINE_PENDING`).toBeUndefined();
    }
  });

  it('the index lists every spec exactly once, and no file that does not exist', () => {
    const listed = rows.map((r) => r.file);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual(specFiles);
  });

  it("each row's status matches the spec's own `Doc status:` line", () => {
    for (const r of rows) {
      const pending = r.status === 'canonical (status line pending)';
      if (STATUS_LINE_PENDING.has(r.file)) {
        expect(pending, r.file).toBe(true);
        continue;
      }
      expect(STATUSES as readonly string[], r.file).toContain(r.status);
      expect(statusLine(r.file)!.startsWith(`Doc status: ${r.status} — `), r.file).toBe(true);
    }
  });

  it("the index version and every pinned version equal the spec's header version", () => {
    for (const r of rows) {
      const v = headerVersion(r.file);
      expect(r.version, `${r.file} version`).toBe(v ? `v${v}` : '—');
      for (const m of r.pins.matchAll(/`(SPEC-[^`]+\.md)` v(\d+(?:\.\d+)*)/g)) {
        expect(existsSync(`${DOCS}/${m[1]}`), `${r.file} pins a missing ${m[1]}`).toBe(true);
        expect(`v${m[2]}`, `${r.file} pins ${m[1]}`).toBe(`v${headerVersion(m[1])}`);
      }
    }
  });
});
