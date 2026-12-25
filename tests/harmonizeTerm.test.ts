// Owner 2026-12-16: one Hebrew term for "harmonize a melody" — "הרמוניזציה של מנגינה". "הרמון" alone is the reharm
// word (הרמון מחדש), so "הרמון מנגינה" / "הרמון של מנגינה" / "להרמן מנגינה" / "הרמוניזציה למנגינה" must not return.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SUB_AREA } from '../src/engine/subAreas';

const TERM = 'הרמוניזציה של מנגינה';
const STALE = ['הרמון מנגינה', 'הרמון של מנגינה', 'להרמן מנגינה', 'הרמוניזציה למנגינה'];

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|json)$/.test(n) && n !== 'version.ts') out.push(p);
  }
  return out;
}

describe('harmonize a melody: one Hebrew term', () => {
  it('the sub-area is named in English in every language, as every sub-area', () => {
    expect(SUB_AREA.reharm.name.he).toBe('\u2068Harmonize a melody\u2069');
  });
  it('no source file spells it another way', () => {
    const bad: string[] = [];
    for (const f of walk('src')) {
      const s = readFileSync(f, 'utf8');
      for (const w of STALE) if (s.includes(w)) bad.push(`${f}: ${w}`);
    }
    expect(bad).toEqual([]);
  });
  it('the family, the topic, the skill and the sub-area all use it', () => {
    const all = walk('src').map((f) => readFileSync(f, 'utf8'));
    const uses = (file: string) => readFileSync(file, 'utf8').includes(`'${TERM}'`);
    expect(uses('src/engine/drills/headDrills.ts')).toBe(true);
    expect(uses('src/engine/taxonomy.ts')).toBe(true);
    expect(uses('src/engine/topicsAD.ts')).toBe(true);
    expect(all.some((s) => s.includes(TERM))).toBe(true);
  });
});
