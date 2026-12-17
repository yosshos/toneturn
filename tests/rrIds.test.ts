// SPEC-REPERTOIRE-READING §7.1 rr-ids (P8): no level, axis, library or technique-tag id the repertoire / reading build
// relied on is renamed or removed (§5 "no existing id changes"). The golden is the id set at P8; new ids may be added.
//   TZ=UTC npx vitest run tests/rrIds.test.ts
//   RR_IDS_WRITE=1 TZ=UTC npx vitest run tests/rrIds.test.ts      rewrites the golden (only with a reviewed reason)
import { EAR_AREA_ALIAS } from '../src/engine/earAreas';
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COURSE_IDS } from '../src/engine/courses';
import { axesOf } from '../src/engine/axes';
import { familyById } from '../src/engine/drills/plan';
import { LIBRARY_ALL, libraryPieceId } from '../src/content/classicalLibrary';
import { TECHNIQUE_TAGS } from '../src/engine/library/schema';
import type { FamilyId } from '../src/engine/drills/types';

const FILE = 'tests/fixtures/rrIds.json';

function current() {
  const axes: Record<string, string[]> = {};
  const levels = new Set<string>();
  for (const c of COURSE_IDS) {
    axes[c] = axesOf(c).map((a) => a.id);
    for (const a of axesOf(c)) for (const f of a.families) for (const lv of familyById(f as FamilyId)?.levels ?? []) levels.add(lv.id);
  }
  return {
    axes,
    levels: [...levels].sort(),
    library: LIBRARY_ALL.map((it) => libraryPieceId(it.id)).sort(),
    techniqueTags: [...TECHNIQUE_TAGS],
  };
}

describe('rr-ids: no level / axis / library / technique-tag id differs from the P8 golden (additions only)', () => {
  const now = current();
  if (process.env.RR_IDS_WRITE) writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
  const gold = JSON.parse(readFileSync(FILE, 'utf8')) as ReturnType<typeof current>;
  it('every axis id of every course is still there', () => {
    // A retired axis id still counts when a declared read-time alias resolves it (Ear: melody → pitch, theory → reading).
    const alias: Record<string, Readonly<Record<string, string>>> = { ear: EAR_AREA_ALIAS };
    const kept = (c: string, x: string) => (now.axes[c] ?? []).includes(x) || (alias[c]?.[x] !== undefined && (now.axes[c] ?? []).includes(alias[c][x]));
    for (const [c, ids] of Object.entries(gold.axes)) expect(ids.filter((x) => !kept(c, x)), c).toEqual([]);
  });
  it('every level id is still there', () => {
    const have = new Set(now.levels);
    expect(gold.levels.filter((x) => !have.has(x))).toEqual([]);
  });
  it('every library piece id (the `rep:` record key) is still there', () => {
    const have = new Set(now.library);
    expect(gold.library.filter((x) => !have.has(x))).toEqual([]);
  });
  it('TECHNIQUE_TAGS is append-only (never renamed or reordered)', () => {
    expect(now.techniqueTags.slice(0, gold.techniqueTags.length)).toEqual(gold.techniqueTags);
  });
});
