// Where each standards-library record is read (SPEC-STANDARDS-LIBRARY v1.1 section 1.5, test T9). One scan, shared by the
// generator (scripts/standards-check.ts --feeds, which writes src/content/standards/feeds.ts) and the test, so the list
// stays true: a source file that names a record id as a quoted string or as `std:<id>` feeds that record.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export interface Feed {
  area: string;
  use: string;
}

/** The area a source file belongs to, from its path. */
export function areaOfFile(rel: string): string {
  if (/^src\/engine\/drills\/bass/.test(rel)) return 'bass';
  if (/^src\/engine\/drills\/guitar/.test(rel)) return 'guitar';
  if (/^src\/engine\/improv\/|^src\/engine\/lickImprov|^src\/ui\/Improv/.test(rel)) return 'improv';
  if (/^src\/engine\/repertoire|^src\/engine\/repLibrary/.test(rel)) return 'repertoire';
  if (/^src\/engine\/drills\//.test(rel)) return 'chart-drills';
  if (/^src\/engine\/topics/.test(rel)) return 'games';
  if (/^src\/content\/references/.test(rel)) return 'listen';
  if (/^src\/ui\//.test(rel)) return 'ui';
  return 'engine';
}

function walk(dir: string, out: string[]): void {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(n)) out.push(p);
  }
}

/** The files under src (outside the library's own data and helpers) that name each id. `root` = the repo root. */
export function scanFeeds(root: string, ids: readonly string[]): Record<string, Feed[]> {
  const files: string[] = [];
  walk(join(root, 'src'), files);
  const out: Record<string, Feed[]> = Object.fromEntries(ids.map((i) => [i, []]));
  for (const f of files.sort()) {
    const rel = f.slice(root.length + 1).replace(/\\/g, '/');
    if (rel.startsWith('src/content/standards/') || rel.startsWith('src/engine/standardsLib/')) continue;
    const text = readFileSync(f, 'utf8');
    for (const id of ids) {
      const re = new RegExp(`['"\`]${id}['"\`]|std:${id}(?![\\w-])`);
      if (re.test(text)) out[id].push({ area: areaOfFile(rel), use: rel });
    }
  }
  return out;
}
