// SPEC-REPERTOIRE-READING §7.1 principle sweeps (P0: rr-one-engine, rr-fresh, rr-no-gate-low). Each sweep runs over every
// activity kind that makes a reading or piece take, never one screen.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { defaultChannel, READ_FAMILIES } from '../src/engine/drills/channel';
import { generate } from '../src/engine/drills/generate';
import { familyById, levelKeys } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { freshReadingAttempts } from '../src/engine/measure/readingRank';
import { READING_PASS } from '../src/engine/measure/readingPass';
import { courseAreas, readingArea, readingAttemptsOf } from '../src/engine/progressView';
import { pianoReadingLevel } from '../src/ui/notationPrefs';
import { fullRunsOf, initPlan, type PlanState } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet, musicGates, recordFlowRep, recordPre, MUSIC_GATE_FROM_LEVEL, type FlowState } from '../src/engine/piece/stages';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';
import type { Piece } from '../src/engine/piece/score';
import type { CourseId } from '../src/engine/courses';

const clean = (bpm: number): TakeMetrics => ({ verdict: 'clean', bpm, nps: 4, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;
const iso = (day: number, h = 10) => new Date(Date.UTC(2026, 11, 1 + day, h, 0, 0)).toISOString();

/** One take of a drill as the screens make it: the channel from `defaultChannel` (the writer's one rule). */
function take(items: Record<string, ItemState>, d: Drill, at: string, looked = false): void {
  const st = items[d.itemId] ?? newItem(d);
  const ch = defaultChannel(d, items[d.itemId], looked);
  items[d.itemId] = applyTake(st, clean(d.startBpm), d.startBpm, at, DEFAULT_DRILL_SETTINGS, { channel: ch }).state;
}

/** The first two drills of a family's first level in two different keys (the same pattern transposed), or null. */
function firstDrills(family: string): { a: Drill; b: Drill | null } | null {
  const lv = familyById(family as never)?.levels[0];
  if (!lv) return null;
  const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
  const spec = lv.specs[0];
  try {
    const a = generate({ ...spec, key: keys[0] ?? 0 });
    const b = keys.length > 1 ? generate({ ...spec, key: keys[1] }) : null;
    return { a, b };
  } catch {
    return null;
  }
}

describe('rr-fresh: a repeated, transposed or listened-to excerpt never adds a reading attempt (every reading family)', () => {
  for (const fam of READ_FAMILIES) {
    it(fam, () => {
      const dd = firstDrills(fam);
      expect(dd, `${fam} generates`).not.toBeNull();
      const { a, b } = dd!;
      const items: Record<string, ItemState> = {};
      const fams = new Set([fam]);
      take(items, a, iso(0));
      expect(freshReadingAttempts(items, fams).length).toBe(1);
      // the same excerpt again, on later days: prepared, never another attempt
      take(items, a, iso(1));
      take(items, a, iso(2));
      expect(freshReadingAttempts(items, fams).length).toBe(1);
      // the same pattern in another key: not fresh
      if (b && b.itemId !== a.itemId) {
        take(items, b, iso(3));
        expect(freshReadingAttempts(items, fams).length).toBe(1);
      }
      // a never-seen excerpt after a demo / Listen first / Show me (the looked mark): not fresh
      const lv = familyById(fam as never)!.levels;
      const other = lv.slice(1).flatMap((l) => l.specs.slice(0, 1).map((s) => ({ s, k: levelKeys(l, DEFAULT_DRILL_SETTINGS.keyOrder)[0] ?? 0 })))[0];
      if (other) {
        const c = generate({ ...other.s, key: other.k });
        if (!items[c.itemId]) {
          take(items, c, iso(4), true);
          expect(freshReadingAttempts(items, fams).length).toBe(1);
        }
      }
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------------

/** n salted (daily-seeded) excerpts of a piano reading level, one per day slot, each read once. */
function readSalted(items: Record<string, ItemState>, level: number, n: number, perDay: number, cleanShare = 1, day0 = 0, salt = 0): void {
  const lv = familyById('k-read')!.levels[level];
  const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
  for (let i = 0; i < n; i++) {
    const spec = lv.specs[i % lv.specs.length];
    const d = generate({ ...spec, key: keys[i % keys.length], option: (spec.option ?? 0) + 2 * (50 + i + 100 * level + salt) });
    const st = items[d.itemId] ?? newItem(d);
    const ok = (i + 1) / n <= cleanShare || i < n * cleanShare;
    const m = ok ? clean(d.startBpm) : ({ ...clean(d.startBpm), verdict: 'not', accuracy: 0.5 } as unknown as TakeMetrics);
    items[d.itemId] = applyTake(st, m, d.startBpm, iso(day0 + Math.floor(i / perDay), 9 + (i % perDay)), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]) }).state;
  }
}

describe('W1: the Sight-reading rank counts fresh first-contact takes only (READING_PASS)', () => {
  it('a memoriser (the same k-read items laddered for weeks) earns no reading level', () => {
    const items: Record<string, ItemState> = {};
    const lv = familyById('k-read')!.levels[1];
    const ds = lv.specs.slice(0, 3).map((s) => generate({ ...s, key: 0 }));
    for (let day = 0; day < 20; day++) for (const d of ds) for (let k = 0; k < 4; k++) take(items, d, iso(day, 9 + k));
    expect(readingAttemptsOf('keys', items).length).toBeLessThanOrEqual(3);
    const r = readingArea('keys', { items })!;
    expect(r.level).toBeNull();
    expect(r.fresh?.n).toBeLessThanOrEqual(3);
  });

  it('8 fresh clean excerpts in 3 sessions pass a level; three levels in two keys give a rank', () => {
    const items: Record<string, ItemState> = {};
    readSalted(items, 0, 9, 3);
    let r = readingArea('keys', { items })!;
    expect(r.passed).toBe(1);
    readSalted(items, 1, 9, 3, 1, 3);
    readSalted(items, 2, 9, 3, 1, 6);
    r = readingArea('keys', { items })!;
    expect(r.passed).toBe(3);
    expect(r.persist?.passes.every((p) => p.exerciseId.startsWith('read:'))).toBe(true);
    // SPEC-AREA-MEASURE §2.4: Level 0 needs no round
    expect(r.level).toBe(0);
    // a third level at the higher tier makes it READY; the promotion round (4 unseen excerpts in one session, ≥ 3 clean)
    // promotes it
    readSalted(items, 3, 9, 3, 1, 9);
    r = readingArea('keys', { items })!;
    expect(r.level).toBe(0);
    expect(r.round?.kind).toBe('fresh-items');
    const t = r.round!.tier;
    expect(t).toBeGreaterThan(0);
    readSalted(items, 2, 4, 4, 1, 13, 50);
    r = readingArea('keys', { items })!;
    // the row names the ready tier (owner 2026-12-09); the round promotes to it
    expect(r.level).toBe(t);
    expect(r.level).toBe(r.persist?.rankHW);
    expect(r.round).toBeUndefined();
  });

  it('§4.2 a failed reading round is no loss; a retry counts after 3 more practice sessions', () => {
    const items: Record<string, ItemState> = {};
    readSalted(items, 0, 9, 3);
    readSalted(items, 1, 9, 3, 1, 3);
    readSalted(items, 2, 9, 3, 1, 6);
    readSalted(items, 3, 9, 3, 1, 9);
    readSalted(items, 2, 4, 4, 0.5, 13, 50); // 2 of 4 clean
    let r = readingArea('keys', { items })!;
    expect(r.level).toBe(0);
    expect(r.round?.retryIn).toBe(3);
    const failedTier = r.round!.tier;
    // too soon: no try at the failed tier (it still waits); the failed round counts only at the tier it tried (P8
    // finding B, promotion.ts triedTier), so this clean round is the round of the lower ready tier
    readSalted(items, 2, 4, 4, 1, 14, 60);
    r = readingArea('keys', { items })!;
    expect(r.level).toBe(failedTier - 1);
    expect(r.round?.tier).toBe(failedTier);
    expect(r.round?.retryIn).toBeGreaterThan(0);
    // qualifying sessions (≥ 3 takes, SPEC-AREA-MEASURE v1.3 RT1)
    readSalted(items, 1, 3, 3, 1, 15, 70);
    readSalted(items, 1, 3, 3, 1, 16, 80);
    readSalted(items, 2, 4, 4, 1, 18, 90); // after 3 qualifying practice sessions (14, 15, 16) and ≥ 20 h
    r = readingArea('keys', { items })!;
    expect(r.level).toBe(r.persist?.rankHW);
    expect(r.level).toBe(failedTier);
  });

  it('fewer than READING_PASS.minAttempts, or a low clean share, never passes', () => {
    const items: Record<string, ItemState> = {};
    readSalted(items, 0, READING_PASS.minAttempts - 1, 3);
    expect(readingArea('keys', { items })!.passed).toBe(0);
    const items2: Record<string, ItemState> = {};
    readSalted(items2, 0, 12, 4, 0.4);
    expect(readingArea('keys', { items: items2 })!.passed).toBe(0);
  });

  it('an item-tempo pass stored before (a plain level id) no longer feeds the rank; the stored high-water stays', () => {
    const items: Record<string, ItemState> = {};
    const legacy = [1, 2, 3].map((i) => ({ exerciseId: `k-read-${i}`, tier: 0, key: i, at: 1 }));
    const axis = { passes: () => legacy, rankHW: () => null, shownHW: () => null, barHW: () => null, placedTier: () => null, courseHW: () => null } as never;
    expect(readingArea('keys', { items, axis })!.level).toBeNull();
    const kept = { passes: () => legacy, rankHW: () => 2, shownHW: () => 2, barHW: () => null, placedTier: () => null, courseHW: () => null } as never;
    expect(readingArea('keys', { items, axis: kept })!.level).toBe(2);
  });
});

// ---------------------------------------------------------------------------------------------------------------------

/** Every TS source file under src/. */
function sources(dir = 'src'): string[] {
  const out: string[] = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...sources(p));
    else if (/\.(ts|tsx)$/.test(f)) out.push(p.replace(/\\/g, '/'));
  }
  return out;
}

describe('rr-one-engine: only axisRankStageA derives a Sight-reading (or Repertoire) level', () => {
  const files = sources();
  it('axisRankStageA is called from the progress view only', () => {
    const callers = files.filter((f) => f !== 'src/engine/axisRank.ts' && /axisRankStageA\(/.test(readFileSync(f, 'utf8')));
    expect(callers).toEqual(['src/engine/progressView.ts']);
  });
  it('the reading pass records are built in one place, from the moved READING_PASS (no harness copy)', () => {
    expect(files.some((f) => f.endsWith('measure/sim/readingPass.ts'))).toBe(false);
    const builders = files.filter((f) => f !== 'src/engine/measure/readingRank.ts' && /readingPassRecords\(/.test(readFileSync(f, 'utf8')));
    expect(builders).toEqual(['src/engine/progressView.ts']);
  });
  it('no screen derives a reading level from the legacy section ranks', () => {
    const legacy = files.filter((f) => f.startsWith('src/ui/') && /sectionRanks\([^)]*\)\.find\(\(?\w+\)? => \w+\.id === 'reading'\)/.test(readFileSync(f, 'utf8')));
    expect(legacy).toEqual([]);
    expect(readFileSync('src/ui/notationPrefs.ts', 'utf8')).not.toMatch(/sectionRank/);
  });
  it('pianoReadingLevel equals the Sight-reading area level', () => {
    const items: Record<string, ItemState> = {};
    expect(pianoReadingLevel(items)).toBe(readingArea('keys', { items })!.level);
    readSalted(items, 0, 9, 3);
    readSalted(items, 1, 9, 3, 1, 3);
    readSalted(items, 2, 9, 3, 1, 6);
    const row = courseAreas('keys', { items }).find((a) => a.area === 'reading')!;
    expect(pianoReadingLevel(items)).toBe(row.level);
    expect(readingArea('keys', { items })!.level).toBe(row.level);
  });
  it('every instrument course builds its reading row through the same path', () => {
    for (const c of ['keys', 'guitar', 'bass', 'drums'] as CourseId[]) {
      const row = courseAreas(c, { items: {} }).find((a) => a.area === 'reading');
      expect(row, c).toBeTruthy();
      expect(row!.fresh, c).toBeTruthy();
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------

const piece = (): Piece => {
  const p = pdToPiece(pdPiece('minuet-g')!);
  return { ...p, notes: p.notes.map((n) => ({ ...n, dyn: 'mf' })) };
};

/** Drive the staged flow with clean takes and the music layer never met, until the first full run (or a cap). */
function driveNoMusic(level: number | null, cap = 2500): PlanState {
  const p = piece();
  let plan = initPlan(p, { target: 112 }, 'd1');
  let flow: FlowState = initFlow(p, plan);
  for (let i = 0; i < cap && !fullRunsOf(plan).length; i++) {
    const ft = flowTask(plan, flow, p);
    if (ft.stage === 'meet') {
      flow = meet(flow);
      continue;
    }
    if (!ft.task) break;
    if (ft.pre) {
      const r = recordPre(plan, flow, ft.task.chunk, ft.pre, { acc: 1 });
      plan = r.plan;
      flow = r.flow;
      continue;
    }
    const r = recordFlowRep(plan, flow, ft.task, { acc: 1, timingOk: true }, new Date('2026-12-01T10:00:00Z'), { ok: false }, level);
    plan = r.plan;
    flow = r.flow;
  }
  return plan;
}

describe('rr-no-gate-low: a Level ≤ 3 piece becomes learned with no expression mark met (W6, Q11)', () => {
  it('the gate starts at Level 4', () => {
    expect(MUSIC_GATE_FROM_LEVEL).toBe(4);
    for (let l = 0; l <= 3; l++) expect(musicGates(l)).toBe(false);
    for (let l = 4; l <= 8; l++) expect(musicGates(l)).toBe(true);
    expect(musicGates(null)).toBe(false);
  });
  for (const level of [0, 1, 2, 3, null]) {
    it(`level ${level}: the full run counts with every touch line missed`, () => {
      expect(fullRunsOf(driveNoMusic(level))).toEqual(['d1']);
    });
  }
  it('level 5: the same takes wait for the music layer', () => {
    expect(fullRunsOf(driveNoMusic(5, 1500))).toEqual([]);
  });
});

// SPEC-PROGRESS-MODEL §3A.2 row 2 (2026-12-10): by-ear playing earns By-ear credit on fresh material only — the first
// exposure of a pattern (the spec's number: one contact; "a few" is not in the spec). A repeat, a transposed repeat
// and a take after a demo / Listen first earn no credit on either channel (never a reading attempt either).
describe('by-ear credit: fresh material only (§3A.2 row 2), through the one ladder / channel path', () => {
  for (const fam of ['k-ear', 'k-phrase']) {
    it(fam, () => {
      const dd = firstDrills(fam);
      expect(dd, `${fam} generates`).not.toBeNull();
      const { a, b } = dd!;
      const items: Record<string, ItemState> = {};
      const fams = new Set([fam]);
      take(items, a, iso(0));
      expect(freshReadingAttempts(items, fams, 'ear-fresh')).toHaveLength(1);
      expect(items[a.itemId].channels?.['ear-fresh']?.t0).toBe(iso(0));
      take(items, a, iso(1));
      take(items, a, iso(2));
      if (b && b.itemId !== a.itemId) take(items, b, iso(3));
      expect(freshReadingAttempts(items, fams, 'ear-fresh')).toHaveLength(1);
      // heard first (a demo or Listen first: the looked mark) — no credit
      const lv = familyById(fam as never)!.levels;
      const other = lv.slice(1).flatMap((l) => l.specs.slice(0, 1).map((s) => ({ s, k: levelKeys(l, DEFAULT_DRILL_SETTINGS.keyOrder)[0] ?? 0 })))[0];
      if (other) {
        const c = generate({ ...other.s, key: other.k });
        if (!items[c.itemId]) {
          take(items, c, iso(4), true);
          expect(freshReadingAttempts(items, fams, 'ear-fresh')).toHaveLength(1);
        }
      }
      // and never a reading attempt
      expect(freshReadingAttempts(items, fams, 'page-sight')).toHaveLength(0);
    });
  }
});
