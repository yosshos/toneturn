// Tool, not a guard: the key x step matrices of docs/REPERTOIRE-GAPS-2026-12-13.md §6 and §8.
//   GAP_MATRIX=<out.json> [GAP_PROPOSALS=<manifest.json>] TZ=UTC npx vitest run tests/gapMatrix.test.ts
// Writes, for every listed piano piece and étude of the library: level, key, step; and for every proposal of the manifest
// ([{ id, file, level, levelBasis, tempo?, tempoMark? }], MusicXML files outside the library) the key, the model D at the
// target tempo, and the step it would take on the FIXED bands of the library as it stands (levelStep.ts: the same bands,
// the proposals never move them). Without GAP_MATRIX the test does nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../src/content/classicalLibrary';
import { labelOf } from '../src/content/library/pieceLabels';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { bandsOf, dAtTarget, STEPS, stepOf } from '../src/engine/library/levelStep';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { dTable, levelOfD, windowsOf } from '../src/engine/piece/pieceDifficulty';
import { tonicOf } from '../src/engine/piece/repState';
import { parseMusicXml } from '../src/engine/piece/score';

const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const MINOR = ['c', 'c♯', 'd', 'e♭', 'e', 'f', 'f♯', 'g', 'g♯', 'a', 'b♭', 'b'];
/** The key of a piece: capital = major, lower case = minor (as §6). */
export function keyName(fifths: number, tonic: number | null): string {
  if (tonic === null) return '?';
  const major = (((fifths * 7) % 12) + 12) % 12;
  const minor = (major + 9) % 12;
  return tonic === minor && tonic !== major ? MINOR[tonic] : NAMES[tonic];
}
/** The facts file keeps only the tonic, not the signature; the library pieces' key comes from the score (loadLibraryPiece). */
describe('gap matrix tool', () => {
  it('writes the matrix data', async () => {
    const out = process.env.GAP_MATRIX;
    if (!out) return;
    const { loadLibraryPiece } = await import('../src/content/classicalLibrary');
    const existing: unknown[] = [];
    for (const x of LIBRARY.filter((i) => i.instrument === 'piano')) {
      const p = await loadLibraryPiece(x, 'en');
      existing.push({ id: x.id, cat: x.catalogue, ck: x.composerKey, title: x.title.en, type: x.type, level: x.level, key: keyName(p.fifths, tonicOf(p)), step: stepOf(x), d: dAtTarget(x.id), checked: labelOf(x).verified });
    }
    const proposals: unknown[] = [];
    if (process.env.GAP_PROPOSALS) {
      const bands = bandsOf();
      for (const m of JSON.parse(readFileSync(process.env.GAP_PROPOSALS, 'utf8')) as { id: string; file: string; level?: number; levelBasis?: string; tempo?: number; tempoMark?: string }[]) {
        try {
          const p = parseMusicXml(readFileSync(m.file, 'utf8'));
          // no checked label: the model's level (levelOfD of D at the target); the target of an unmarked piece depends on the
          // level, so the level is iterated to a fixed point (at most 4 rounds)
          let lv = m.level ?? 3;
          let d: number | null = null;
          let target = 0;
          for (let round = 0; round < 4; round++) {
            target = libraryTarget({ tempo: m.tempo, tempoMark: m.tempoMark, level: lv }, p);
            d = dTable(windowsOf(p, target)).slice(-1)[0] ?? null;
            if (m.level !== undefined || d === null) break;
            const next = Math.max(0, Math.min(8, Math.round(levelOfD(d))));
            if (next === lv) break;
            lv = next;
          }
          const b = bands.get(`piano|${lv}`);
          let step = 3;
          if (d !== null && b) step = Math.max(1, Math.min(STEPS, 1 + Math.floor(Math.max(0, Math.min(1, (d - b.lo) / (b.hi - b.lo))) * STEPS)));
          proposals.push({ ...m, level: lv, levelBasis: m.levelBasis ?? 'model', key: keyName(p.fifths, tonicOf(p)), bars: p.bars.length, d, step, target, hasBand: !!b });
        } catch (e) {
          proposals.push({ ...m, error: (e as Error).message });
        }
      }
    }
    writeFileSync(out, JSON.stringify({ existing, proposals, bands: [...bandsOf().entries()], facts: Object.keys(PIECE_FACTS).length }, null, 1));
    expect(existing.length).toBeGreaterThan(0);
  }, 600_000);
});
