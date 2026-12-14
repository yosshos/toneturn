// SPEC-LEVELS-BY-COMBINATION §8 T10 (no two layers): the old cell-tier rules are gone and comboTier is the one tier
// function of a Touch or Time cell; the fast target lives beside BENCH_NPS (one source of speeds).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const srcFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? srcFiles(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
const files = srcFiles('src').map((f) => ({ f: f.replace(/\\/g, '/'), s: readFileSync(f, 'utf8') }));

describe('T10 one layer', () => {
  it('variantTier and densityBonus are gone', () => {
    expect(files.filter((x) => /\bvariantTier\b|\bdensityBonus\b/.test(x.s)).map((x) => x.f)).toEqual([]);
  });
  it('comboTier, the combination speeds and the cell records are defined once', () => {
    expect(files.filter((x) => /export function comboTier\b/.test(x.s)).map((x) => x.f)).toEqual(['src/engine/levelReq.ts']);
    for (const c of ['COMBO_NPS', 'COMBO_R', 'TRINITY_NPS']) expect(files.filter((x) => new RegExp(`export const ${c}\\b`).test(x.s)).map((x) => x.f)).toEqual(['src/engine/drills/stages.ts']);
    expect(files.filter((x) => /export const K_REQ\b/.test(x.s)).map((x) => x.f)).toEqual(['src/engine/levelReq.ts']);
  });
  it('no lens or time cell tier is capped at 3', () => {
    expect(files.filter((x) => /(lens|cell)\w*\s*[:=][^;\n]*Math\.min\([^)]*,\s*3\)/i.test(x.s)).map((x) => x.f)).toEqual([]);
  });
});
