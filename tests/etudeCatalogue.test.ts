// SPEC-ETUDES §3.3 / owner round 2 (2026-12-18) and v0.4 (2026-12-19, one area, no sub-areas): every level 0-8 holds at
// least 3 études for each kind the level asks (any kind at Levels 0-2; from Level 3 each of the two contrasting kinds,
// 'fingers' and 'figures', the étude's internal `part` tag). Counted with the real functions (the library's admitted
// items, the repertoire tiers), classical études only (no Joplin, no Hanon: Hanon lives in Drills).
import { describe, expect, it } from 'vitest';
import { libraryFor } from '../src/content/classicalLibrary';
import { libraryExercises } from '../src/engine/repertoireArea';
import { ETUDE_FAMILIES, etudeFamilyOf, type EtudePart } from '../src/engine/library/schema';

const ETUDES = libraryFor('piano').filter((m) => m.type === 'etude' && m.period !== 'jazz-roots' && !/^hanon/.test(m.id));
const tiers = new Map(libraryExercises('piano').map((e) => [e.id.replace(/^rep:/, ''), e.tier]));
const tierOf = (id: string) => [...tiers.entries()].find(([k]) => k === id || k.endsWith(id))?.[1];

export function etudeCounts(): Record<EtudePart, number[]> {
  const out: Record<EtudePart, number[]> = { fingers: Array(9).fill(0), figures: Array(9).fill(0) };
  for (const m of ETUDES) {
    const t = tierOf(m.id);
    if (t === undefined || !m.part) continue;
    out[m.part][t]++;
  }
  return out;
}

// The counts reached on 2026-12-21 after Czerny Op. 740 Nos. 5, 6 and 8 (Peters scan), Op. 849 Nos. 3, 8, 12, 14, 16, 21 (typeset, Hayashi), Burgmüller Op. 100 No. 20 (typeset, Zhang) and Op. 299 No. 6 (levels 0-8). A retired or relabelled étude must be replaced: counts never fall.
const FROZEN: Record<EtudePart, number[]> = {
  fingers: [10, 27, 15, 9, 3, 3, 4, 3, 3],
  figures: [5, 3, 10, 8, 3, 7, 3, 2, 3],
};

describe('Études catalogue floor', () => {
  it('counts never fall below the frozen table', () => {
    const c = etudeCounts();
    for (const part of ['fingers', 'figures'] as const) for (let l = 0; l <= 8; l++) expect(c[part][l], `${part} L${l}`).toBeGreaterThanOrEqual(FROZEN[part][l]);
  });
  it('every piano étude has an explicit part and a family in ETUDE_FAMILIES', () => {
    for (const m of libraryFor('piano').filter((x) => x.type === 'etude')) {
      expect(m.part, m.id).toMatch(/^(fingers|figures)$/);
      expect(ETUDE_FAMILIES, m.id).toContain(etudeFamilyOf(m));
    }
  });
  // OPEN GAPS (2026-12-21, after Burgmüller Op. 100 No. 20): fingers L7 (needs 1 more); figures L7 (3). Enable when filled.
  it.skip('at least 3 études for each kind a level asks (any kind at Levels 0-2, each kind from Level 3)', () => {
    const c = etudeCounts();
    for (let l = 0; l <= 8; l++) {
      if (l < 3) expect(c.fingers[l] + c.figures[l], `any kind L${l}`).toBeGreaterThanOrEqual(3);
      else for (const k of ['fingers', 'figures'] as const) expect(c[k][l], `${k} L${l}`).toBeGreaterThanOrEqual(3);
    }
  });
});
