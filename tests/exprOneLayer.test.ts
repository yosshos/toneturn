// Owner rule "no two layers" (CLAUDE.md; SPEC-VARIATIONS v2): the expression-axis table (expr.ts) replaced the dynamics
// lens, the swing feel, the tier stacking of parameter axes and the coach's own click-thinning constants. A grep over
// src/ keeps them gone; the one place allowed to name the old ids is the migration map (expr.ts OLD_EXPR_IDS).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx|css)$/.test(f) ? [p] : [];
  });
}
const SRC = files(join(__dirname, '..', 'src'));
const MIGRATION = join('src', 'engine', 'drills', 'expr.ts');

const GONE: [string, RegExp][] = [
  ['the dynamics lens', /\bwithLens\b|\bLENSES\b|\bLENS_NAME\b|\bLENS_SHORT\b|\blensesFor\b|\btype Lens\b|toneturn\.lens|kind: 'lens'|\bbk-lens\b|\bkp-lens\b/],
  ['the lens / feel ids', /:lens-|:feel-swing|'feel:swing'/],
  ['the swing feel axis', /kind: 'feel'|\bfeelOk\b|\bFEEL_FAMILIES\b/],
  ['the tier stacking', /\bctx\.tier\b/],
  ['the coach click constants', /\bTHIN_LADDER(_JAZZ)?\b|\bthinLadder\b|\bwithThin\b|\bthinSay\b|\bTHIN_SAY\b|\bTHIN_SHORT\b/],
  ['the varyFirst share for expression takes', /kind === 'lens'/],
];

describe('one layer: the expression-axis table only', () => {
  for (const [what, re] of GONE)
    it(`no ${what} left in src/`, () => {
      const hits = SRC.filter((f) => !f.endsWith(MIGRATION))
        .flatMap((f) => readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l] as const))
        .filter(([, , l]) => re.test(l))
        .map(([f, i, l]) => `${f}:${i}: ${l.trim().slice(0, 120)}`);
      expect(hits).toEqual([]);
    });
  it('the migration map is the one place that names the old ids', () => {
    const s = readFileSync(join(__dirname, '..', MIGRATION), 'utf8');
    expect(s).toContain("':lens-cresc'");
    expect(s).toContain("':feel-swing'");
  });
});
