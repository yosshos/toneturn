// SPEC-ETUDES §3.3 / owner round 2 (2026-12-18): every level 0-8 holds at least 3 études in each part of the Études
// area (Finger work from Level 0, Chords & hands from Level 3). Counted with the real functions (the library's admitted
// items, the repertoire tiers), classical études only (no Joplin, no Hanon: Hanon lives in Drills).
import { describe, expect, it } from 'vitest';
import { libraryFor } from '../src/content/classicalLibrary';
import { libraryExercises } from '../src/engine/repertoireArea';
import { ETUDE_FAMILIES, ETUDE_SUB, etudeFamilyOf, type EtudePart } from '../src/engine/library/schema';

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

// The counts reached on 2026-12-18 (batch 3: Czerny Op. 139 No. 51, Chords & hands L5) (levels 0-8). A retired or relabelled étude must be replaced: counts never fall.
const FROZEN: Record<EtudePart, number[]> = {
  fingers: [10, 27, 15, 9, 1, 0, 3, 2, 3],
  figures: [5, 3, 10, 8, 3, 4, 2, 0, 3],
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
    expect(Object.keys(ETUDE_SUB).sort()).toEqual([...ETUDE_FAMILIES].sort());
  });
  // OPEN GAPS (2026-12-18, after batch 3): Finger work L4 (1), L5 (0), L7 (2); Chords & hands L6 (2), L7 (0). Enable when filled.
  it.skip('at least 3 études per part at every level (Chords & hands from Level 3)', () => {
    const c = etudeCounts();
    for (let l = 0; l <= 8; l++) {
      expect(c.fingers[l], `Finger work L${l}`).toBeGreaterThanOrEqual(3);
      if (l >= 3) expect(c.figures[l], `Chords & hands L${l}`).toBeGreaterThanOrEqual(3);
    }
  });
});
