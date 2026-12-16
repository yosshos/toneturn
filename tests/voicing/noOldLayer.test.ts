// SPEC-VOICING-ENGINE §13 item 20 (owner rule: no two layers): the tables and readers the engine replaced never come back.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
});
const GONE = [/\bautoScale\s*[(=]/, /\bMELODY_OK\b/, /\bholdsMelody\b/, /\bholdsNote\b/, /\brbHolds\b/, /\bidentifyChord\s*\(/, /\bustRead\b/, /\ballowOf\s*=/, /\bok: MELODY/];
// names that are generic elsewhere (lessonFeel's inChord is a lesson check): gone from the graders they named
const GONE_IN: [string, RegExp][] = [['soloPiano.ts', /\binChord\b/], ['chartDrills.ts', /\bMODE_STEPS\[chordScales\(c\.iv\)\[0\]\]\.map\(\(x\) => mod\(c\.root/]];

describe('no old voicing layer beside the engine', () => {
  it('none of the deleted tables or readers is defined or called in src', () => {
    const hits: string[] = [];
    for (const f of files(join(__dirname, '..', '..', 'src'))) {
      const code = readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      for (const re of GONE) if (re.test(code)) hits.push(`${f}: ${re}`);
      for (const [name, re] of GONE_IN) if (f.endsWith(name) && re.test(code)) hits.push(`${f}: ${re}`);
    }
    expect(hits).toEqual([]);
  });
});
