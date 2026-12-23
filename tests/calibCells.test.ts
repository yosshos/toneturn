// CALIBRATION-PIANO-GRADES §5.1–§5.2 guard (coordinator 2026-12-12): after the grade calibration no piano area × level
// cell that had steps before it goes empty, except the cells the approved §5.2 moves empty on purpose (listed with the
// reason). BEFORE = the step counts per area and level 0–8 on 0.200.1, before the calibration.
import { describe, expect, it } from 'vitest';
import { families } from '../src/engine/drills/plan';
import { axisOfFamily } from '../src/engine/axes';
import { contentTier } from '../src/engine/contentTier';
import { firstLevelOf, SUB_AREAS } from '../src/engine/subAreas';
import { KNOWN_EMPTY, stepsOfSub } from '../src/engine/subAreaLevels';

const BEFORE: Record<string, number[]> = {
  technique: [12, 8, 20, 18, 18, 11, 15, 11, 46],
  harmony: [7, 2, 14, 17, 16, 28, 48, 39, 68],
  touch: [1, 1, 5, 4, 3, 2, 1, 0, 0],
  reading: [1, 2, 3, 2, 1, 1, 2, 1, 4],
  improv: [1, 1, 9, 7, 4, 18, 22, 19, 54],
  comping: [0, 0, 12, 12, 12, 9, 11, 9, 10],
  solo: [1, 3, 10, 6, 7, 3, 5, 5, 18],
  byear: [2, 1, 3, 1, 2, 2, 3, 2, 8],
  time: [0, 0, 2, 1, 4, 2, 3, 1, 1],
  repertoire: [1, 1, 4, 4, 4, 5, 11, 11, 21],
};
/** Cells the §5.2 moves empty on purpose (each step moved to its ABRSM grade; the area ranks past an empty level by its
 *  lower levels, axisRank rankRange). Content to refill them is a follow-up (PIANO-SUBAREAS §5). */
const EMPTIED: Record<string, string> = {
  // 2026-12-23: a drill step of Repertoire's families ranks where its sub-area is (no area reads a drill pass in Repertoire);
  // Repertoire Level 8 is the library's pieces (KNOWN_EMPTY pieces@8)
  'repertoire@8': 'areaMap.ts rankAreaOf 2026-12-23',
  // touch@0 (control-1 → L5) was refilled by SPEC-PRACTICE-BY-SUBAREA §10 B10: control-17 / -19 (five-finger staccato, f / p)
  // byear@3 (k-ear-7 → L8) is refilled at the area by B10's transposition L3 (k-ear-19); harmonic@3 itself stays empty
  // time@3 (k-rhythm-4 → L6) and time@5 (k-rhythm-6 → beyond L8) were refilled by SPEC-PIANO-DEPTH (k-rhythm-9, k-rhythm-11)
};

describe('piano area × level cells after the grade calibration', () => {
  it('no cell with steps before goes empty, except the listed §5.2 moves', () => {
    const now: Record<string, number[]> = {};
    for (const f of families('piano')) for (const l of f.levels) {
      const ax = axisOfFamily('keys', f.id, l.id);
      const t = contentTier(l.id);
      if (!ax || t === null || t > 8) continue;
      (now[ax] ??= Array(9).fill(0))[t]++;
    }
    const emptied: string[] = [];
    for (const [ax, row] of Object.entries(BEFORE)) for (let t = 0; t <= 8; t++) if (row[t] > 0 && !(now[ax]?.[t] ?? 0)) emptied.push(`${ax}@${t}`);
    expect(emptied.sort()).toEqual(Object.keys(EMPTIED).sort());
    // the old Level 2 never empties Level 3: the content tiers keep their level (only the speed tables move)
    for (const ax of Object.keys(BEFORE)) if (BEFORE[ax][3] > 0 && !EMPTIED[`${ax}@3`]) expect(now[ax][3], ax).toBeGreaterThan(0);
  });
});

// SPEC-PRACTICE-BY-SUBAREA v2 B0 / Q15: every sub-area that gates at level L (in a jazz or a classical focus) has a drill
// step at L, or its cell is in KNOWN_EMPTY with the reason (an empty cell is not required until content exists). The
// list is exact both ways: a cell that gains a step must leave it, so the list never hides a filled cell.
describe('piano sub-area × level cells', () => {
  it('every gating cell has a step or is a listed known-empty cell', () => {
    const empty: string[] = [];
    for (const s of SUB_AREAS) {
      // owner 2026-12-19: Repertoire · Études holds library études, never drill steps — outside this drill-cell check (its
      // floor is the catalogue's, tests/etudesArea.test.ts), and no KNOWN_EMPTY rows
      if (s.id === 'etudes') continue;
      const firsts = [firstLevelOf(s.id, 'jazz'), firstLevelOf(s.id, 'classical')].filter((x): x is number => x !== null);
      if (!firsts.length) continue;
      for (let l = Math.min(...firsts); l <= 8; l++) if (stepsOfSub(s.id, l).length === 0) empty.push(`${s.id}@${l}`);
    }
    expect(empty.sort()).toEqual(Object.keys(KNOWN_EMPTY).sort());
  });
  it("the calibration's emptied area cells are listed, seen per sub-area", () => {
    // byear@3 → harmonic@3, time@5 → subdivision@5; harmony@1 is refilled by k-first-10 (block chords, Harmony · building)
    // and k-vl-1 (connect@1, SPEC-PIANO-DEPTH Q3)
    // and time@3 (k-rhythm-4) is odd meters below their first level L6; touch@0 → articulation@0 was refilled by B10
    const perSub: Record<string, string | null> = { 'repertoire@8': null };
    expect(Object.keys(perSub).sort()).toEqual(Object.keys(EMPTIED).sort());
    // (byear@3 was refilled at the area by transposition L3, k-ear-19, B10; harmonic@3 by AUDIT-PIANO-READY S4: k-ear-26 / -27)
    expect(KNOWN_EMPTY['harmonic@3']).toBeUndefined();
    expect(stepsOfSub('harmonic', 3)).toEqual(['k-ear-26', 'k-ear-27']);
    expect(stepsOfSub('transpose', 3)).toEqual(['k-ear-19']);
    for (const cell of Object.values(perSub)) if (cell) expect(KNOWN_EMPTY[cell], cell).toMatch(/CALIBRATION/);
    expect(stepsOfSub('subdivision', 3)).toContain('k-rhythm-9');
    expect(stepsOfSub('subdivision', 5)).toContain('k-rhythm-11');
    expect(stepsOfSub('build', 1)).toContain('k-first-10');
  });
});
