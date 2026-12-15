// SPEC-LEVEL-TEST §6.1 gaps (2026-12-02): every k-switch level is placed by some piano step, and a step can place its
// own level exactly (Rung.own → per-level placed records `ax:all:placedlv:*`), so the jazz-waltz step (k-comp-8) places
// the waltz without placing free comping (k-comp-7).
import { describe, expect, it } from 'vitest';
import { recordTake, startState, strandsFor, testedLevelIds, type Strand, type StrandState, type Verdict } from '../src/engine/drills/levelTest';
import { familyById } from '../src/engine/drills/plan';
import { techDifficulty, withLadderFacts } from '../src/engine/ladderFacts';
import { ownPlacedLevels, type Run } from '../src/engine/testPlacement';
import { emptyProgress } from '../src/storage/progress';
import { daysOf } from '../src/storage/testRows';
import { levelTestRows, type LevelTestResult } from '../src/ui/levelTestWrite';

function run(x: Strand, takes: [number, Verdict][]): Run {
  let s: StrandState = startState(x.rungs.length, takes[0][0]);
  for (const [i, v] of takes) s = recordTake({ ...s, at: i }, v);
  return { kind: 'section', x, s };
}

describe('k-switch levels 1–7 are placed by the piano test', () => {
  it('every k-switch level is placed by some step of some piano setup (starts, and own records for the top)', () => {
    const fam = familyById('k-switch')!;
    const placed = new Set<string>();
    for (const [, tracks] of [['classical', ['classical']], ['jazz', ['jazz']], ['both', ['classical', 'jazz']]] as const)
      for (const x of strandsFor('piano', tracks))
        for (const rg of x.rungs) {
          const st = rg.places['k-switch'];
          if (st) for (const id of testedLevelIds(fam.levels, st, techDifficulty)) placed.add(id);
          // the top level by the steps' own per-level records (a start can name the top number at most)
          for (const id of rg.own ?? []) placed.add(id);
        }
    expect(fam.levels.map((l) => l.id).filter((id) => !placed.has(id))).toEqual([]);
  });
  it('a step\'s k-switch place never falls along the hands section (cumulative)', () => {
    const hands = strandsFor('piano', ['classical', 'jazz']).find((x) => x.id === 'hands')!;
    let prev = 0;
    for (const rg of hands.rungs) {
      const v = rg.places['k-switch'] ?? 0;
      if (v) expect(v, rg.level).toBeGreaterThanOrEqual(prev);
      prev = Math.max(prev, v);
    }
  });
});

describe('per-level placed records (the jazz waltz, k-comp-8)', () => {
  const meter = strandsFor('piano', ['classical', 'jazz']).find((x) => x.rungs.some((r) => r.level === 'k-comp-8'))!;
  const i = meter.rungs.findIndex((r) => r.level === 'k-comp-8');
  const fam = familyById('k-comp')!;
  it('the family start the step names places the patterns, never the waltz nor free comping', () => {
    const byStart = testedLevelIds(fam.levels, meter.rungs[i].places['k-comp'], techDifficulty);
    expect(byStart.has('k-comp-8')).toBe(false);
    expect(byStart.has('k-comp-7')).toBe(false);
  });
  it('a clean waltz step writes its own level; a missed one writes none', () => {
    expect(ownPlacedLevels([run(meter, [[i, 'clean']])])).toEqual(['tech:k-comp-8']);
    expect(ownPlacedLevels([run(meter, [[i, 'not']])])).toEqual([]);
    expect(ownPlacedLevels([{ ...run(meter, [[i, 'clean']]), skipped: true } as Run])).toEqual([]);
  });
  it('the write keeps the record and its mark day; the path places the waltz and not free comping', () => {
    const r: LevelTestResult = { course: 'keys', starts: { 'k-comp': 7 }, runs: [run(meter, [[i, 'clean']])], setup: { byMic: false }, lowerAreas: [], takes: 1, clean: 1 };
    const out = levelTestRows(emptyProgress(), r, {}, new Date('2026-12-02T10:00:00Z'), '2026-12-02');
    const lv = new Set(Object.keys(daysOf(out.axisRows, 'placedlv')));
    expect(lv.has('tech:k-comp-8')).toBe(true);
    expect(daysOf(out.axisRows, 'marks')['tech:k-comp-8']).toBe(20261202);
    const f = withLadderFacts({}, { families: ['k-comp'], items: {}, order: 'fifths-up' as never, start: out.starts, vocalPassed: [], at: '2026-12-02T10:00:00Z', placedLevels: lv });
    expect(f.placedBy?.['tech:k-comp-8']).toBe(true);
    expect(f.placedBy?.['tech:k-comp-7']).toBeUndefined();
    expect(f.placedBy?.['tech:k-comp-6']).toBe(true);
  });
});
