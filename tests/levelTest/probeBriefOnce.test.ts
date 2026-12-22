// Coordinator 2026-12-22 (level test walk): the probe's one-line task says each fact once — action, what, hands, tempo.
// "תנועה מקבילה · 3 אוק׳ · ידיים יחד · שתי ידיים · תנועה מקבילה · 3 אוקטבות", "יד ימין … יד ימין" and a stray "· 1 ·"
// came from the item title repeating the how line. Swept over every piano level-test step, in every mode it can be probed.
import { describe, expect, it } from 'vitest';
import { testUnits } from '../../src/engine/testUnits';
import { families, firstSpecDrill } from '../../src/engine/drills/plan';
import { taskBriefOf, briefMeaning, briefPhrases } from '../../src/engine/drills/taskBrief';
import type { Drill } from '../../src/engine/drills/types';

const units = testUnits('keys');
const levelById = new Map(families('piano').flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
const drillOf = (id: string): Drill | null => {
  const l = levelById.get(id);
  return l ? (firstSpecDrill(l, 0, 'fifths-up') ?? null) : null;
};
const strip = (t: string) => t.replace(/[⁦-⁩⁨‎‏]/g, '');

const lines: { id: string; lang: 'en' | 'he'; line: string }[] = [];
for (const u of units)
  for (const s of u.steps) {
    const d = drillOf(s.id);
    if (!d) continue;
    for (const mode of [undefined, 'read', 'ear'] as const) {
      const b = taskBriefOf(d, { section: u.sub, level: s.id, ...(mode ? { mode } : {}) });
      for (const lang of ['en', 'he'] as const) lines.push({ id: `${s.id}${mode ? `/${mode}` : ''}`, lang, line: strip(`${b.what[lang]} · ${b.how[lang]}`) });
    }
  }

describe('the probe task line says each thing once', () => {
  it('covers the piano test', () => {
    expect(lines.length).toBeGreaterThan(1500);
  });
  it('no phrase and no meaning (hands, octaves, motion, note value, feel) twice; no bare number', () => {
    const bad: string[] = [];
    for (const l of lines) {
      const segs = briefPhrases(l.line);
      const seen = new Map<string, string>();
      for (const g of segs) {
        const m = briefMeaning(g);
        if (m === 'number') bad.push(`${l.id} ${l.lang}: bare number in "${l.line}"`);
        const k = m ?? `=${g.toLowerCase()}`;
        if (seen.has(k)) bad.push(`${l.id} ${l.lang}: "${seen.get(k)}" and "${g}" in "${l.line}"`);
        seen.set(k, g);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
  });
});
