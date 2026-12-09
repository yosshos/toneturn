// SPEC-REPERTOIRE-READING P4 principle sweep — over EVERY figure kind and EVERY library piece, not one example:
//   • each figure kind credits its own family on its own axis, lightly: transfer cells alone never make a rank;
//   • each figure kind links to a real drill level of that same family (the reverse link);
//   • every library piece's links are valid (a real level, a key 0–11, bars inside the piece);
//   • one path: only engine/library/transfer.ts mints transfer ids, and only repertoireArea.transferPasses feeds them
//     to the rank (every take kind — a full run, a section, a spot-fix run — enters through the piece log there).
//   TZ=UTC npx vitest run tests/p4Sweep.test.ts
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FIGURE_TAGS, type Figure } from '../src/engine/piece/passageFigures';
import { FIGURE_DRILL, pieceDrillLinks } from '../src/engine/piece/drillLink';
import { passageTransfers, xferFamily } from '../src/engine/library/transfer';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { axisOfFamily } from '../src/engine/axes';
import { techLevel } from '../src/engine/ladderFacts';
import { familyOfLevel } from '../src/engine/techniqueAreas';
import { TAG_FAMILY } from '../src/engine/library/schema';
import { TECH_SPANS } from '../src/content/library/techSpans';
import { decodeRows, figureOfRow } from '../src/engine/library/techSpans';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';

const fig = (tag: (typeof FIGURE_TAGS)[number], key: number): Figure => ({ from: 0, to: 3, hand: 'R', tag, family: TAG_FAMILY[tag]!, nps: 4, key, minor: false, tier: 3, conf: 1 });

describe('every figure kind', () => {
  it.each(FIGURE_TAGS)('%s: credits its own family on a keys axis, never a rank by itself', (tag) => {
    const passes: AxisPass[] = [];
    for (let k = 0; k < 12; k++) passes.push(...passageTransfers([fig(tag, k)], [{ at: `2026-12-0${(k % 9) + 1}T10:00:00Z`, from: 0, to: 7, u: 1, clean: true }]));
    expect(passes.length, tag).toBeGreaterThan(0);
    for (const p of passes) {
      expect(p.transfer).toBe(true);
      expect(xferFamily(p.exerciseId)).toBe(TAG_FAMILY[tag]);
    }
    expect(axisOfFamily('keys', TAG_FAMILY[tag]!), tag).toBeTruthy();
    const ex: AxisExercise[] = [1, 2, 3, 4].map((i) => ({ id: `d-${i}`, tier: 1, available: true, keys: 12 }));
    const tiers = new Set(passes.map((p) => p.tier));
    for (const t of tiers) {
      const r = axisRankStageA({ exercises: ex.map((e) => ({ ...e, tier: t })), passes, rankHW: null, placedTier: null, courseTop: 8, started: true });
      expect(r.rank, `${tag} tier ${t}`).toBeNull();
    }
  });
  it.each(FIGURE_TAGS)('%s: links to a real drill level of its own family', (tag) => {
    const [l] = pieceDrillLinks({ done: false, trouble: {} } as never, [fig(tag, 2)]);
    expect(techLevel(l.levelId)).toBeTruthy();
    expect(familyOfLevel(l.levelId)).toBe(TAG_FAMILY[tag]);
    expect(l.levelId).toBe(FIGURE_DRILL[tag]);
  });
});

describe('every library piece', () => {
  it('its links are valid: a real level, a key 0–11, bars inside the piece', () => {
    let n = 0;
    for (const [id, enc] of Object.entries(TECH_SPANS)) {
      const bars = PIECE_FACTS[id]?.b;
      const figs = decodeRows(enc).map((r) => figureOfRow(r, 'piano')).filter((f): f is Figure => !!f);
      for (const l of pieceDrillLinks({ done: false, trouble: {} } as never, figs)) {
        n++;
        expect(techLevel(l.levelId), `${id} ${l.levelId}`).toBeTruthy();
        expect(l.key >= 0 && l.key < 12, id).toBe(true);
        expect(l.from <= l.to, id).toBe(true);
        if (bars) expect(l.to < bars, `${id} ${l.to}/${bars}`).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(1000);
  });
});

describe('one path into the rank', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));
  const src = files('src').map((f) => [f.replace(/\\/g, '/'), readFileSync(f, 'utf8')] as const);
  it('only engine/library/transfer.ts mints transfer ids', () => {
    const minters = src.filter(([, s]) => /`xfer:\$\{|'xfer:'\s*\+|\$\{XFER_PREFIX\}|\bxferId\(/.test(s.replace(/\/\/.*$/gm, ''))).map(([f]) => f);
    expect(minters).toEqual(['src/engine/library/transfer.ts']);
  });
  it('only repertoireArea.transferPasses calls passageTransfers', () => {
    const callers = src.filter(([f, s]) => f !== 'src/engine/library/transfer.ts' && /\bpassageTransfers\(/.test(s)).map(([f]) => f);
    expect(callers).toEqual(['src/engine/repertoireArea.ts']);
  });
});
