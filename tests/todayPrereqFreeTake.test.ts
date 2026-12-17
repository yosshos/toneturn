// 0.150.4 (owner): the Today daily workout's technique block (the key × exercise matrix) opened k-cadlib-3 — a tritone
// sub in shells — with no prerequisite, and its first take came at ~94 % of target with no free-time take. The rules:
// plain ii–V–I first, then inversions, then voicings and substitutions (the key session's cadPrereqOf, now every matrix
// cell too); every new technique item starts rubato, then climbs from its own start tempo (no carry from other items).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { hasRubato } from '../src/engine/drills/rubato';
import { coachStart, coachTake } from '../src/engine/drills/coach';
import { keyMatrix, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { openKeyRungs } from '../src/engine/drills/keyIndex';
import { planFamily, todayTechPlan, weekKeyFromMatrix } from '../src/engine/drills/todayPlan';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';
import { afterMiss } from '../src/engine/drills/tempoRule';
import { notesPerBeat } from '../src/engine/drills/analyze';

const fams = families('piano');
const order = 'fifths-up' as const;
const DAY = '2026-11-30';

/** Every item of a level closed (3 clean takes at target on 2 days). */
const closeLevel = (l: LevelDef, items: Record<string, ItemState>, pick?: (sp: LevelDef['specs'][number]) => boolean) => {
  l.specs.forEach((sp, k) => {
    if (pick && !pick(sp)) return;
    for (const d of specDrills(l, k, order)) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  });
};
const rungLevel = (root: number, id: string, tier = 5): LevelDef | undefined => openKeyRungs(fams, root, 'major', tier, { jazz: true }).built.find((b) => b.rung.id === id)?.lvl;
const cadCells = (cells: MatrixCell[]) => cells.filter((c) => /^k-cadlib-\d+$|^cadences-2$/.test(c.rung));

describe('Today matrix: the harmony flow waits for plain ii–V–I (as the key session)', () => {
  it('a fresh T3 player (and jazz T3–T5): no cadence cell but the plain ii–V–I in triads, in any key; never k-cadlib-3 in the plan', () => {
    for (const [tier, jazz] of [[3, false], [3, true], [4, true], [5, true]] as const) {
      const cells = keyMatrix(fams, tier, {}, { jazz, day: DAY });
      for (const c of cadCells(cells)) expect(c.rung, `T${tier} ${jazz ? 'jazz' : ''} root ${c.root} ${c.group}`).toBe('k-cadlib-27');
      const wk = weekKeyFromMatrix(cells);
      const plan = todayTechPlan(cells, { minutes: 240, weekRoot: wk, day: DAY });
      expect(plan.some((p) => p.cell.rung === 'k-cadlib-3')).toBe(false);
    }
  });
  it('plain triads closed in C: 7ths open in C, but no inversion, voicing or substitution (k-cadlib-3) anywhere yet', () => {
    const items: Record<string, ItemState> = {};
    const l27 = rungLevel(0, 'k-cadlib-27');
    expect(l27).toBeTruthy();
    closeLevel(l27!, items, (sp) => /set:iivi-triads~/.test(String((sp as { kind: string }).kind)));
    const cells = keyMatrix(fams, 3, items, { jazz: true, day: DAY });
    const cad = cadCells(cells);
    expect(cad.some((c) => c.root === 0 && c.group === 'major' && c.rung === 'k-cadlib-28')).toBe(true);
    // (the classical I–IV–I6/4–V7–I, cadences-2, waits for I–IV–V–I or the plain triads: open now too)
    for (const c of cad) expect(['k-cadlib-27', 'k-cadlib-28', 'cadences-2'], `root ${c.root} ${c.group}: ${c.rung}`).toContain(c.rung);
  });
  it('once inversions are closed in C, k-cadlib-3 (the tritone sub) opens in C — the gate opens, it is not a lock', () => {
    const items: Record<string, ItemState> = {};
    for (const [id, re] of [['k-cadlib-27', /set:iivi-triads~/], ['k-cadlib-28', /set:iivi-sevenths~/], ['k-cadlib-29', /set:iivi-(triads|sevenths)~/]] as const) {
      const l = rungLevel(0, id);
      expect(l, id).toBeTruthy();
      closeLevel(l!, items, (sp) => re.test(String((sp as { kind: string }).kind)));
    }
    const cells = keyMatrix(fams, 5, items, { jazz: true, day: DAY });
    expect(cells.some((c) => c.root === 0 && c.group === 'major' && c.rung === 'k-cadlib-3')).toBe(true);
    // one key is not enough for another key (two other keys transfer, as in the key session)
    expect(cells.some((c) => c.root === 7 && c.group === 'major' && c.rung === 'k-cadlib-3')).toBe(false);
  });
});

describe('Today run (skilled, the matrix ladder): a new item starts rubato, then from its own start tempo', () => {
  // the run the screen starts for Today: past the basics (techTier ≥ 2), a walk through the plan's cells
  const bg = { skilled: true, walk: true, resumeAt: 1, noProbe: true };
  const cells = keyMatrix(fams, 3, {}, { day: DAY }).filter((c) => c.root === 0 && c.group === 'major' && c.block !== 'W');
  const first = cells.find((c) => c.rung === 'k-sharm-3') ?? cells[0];
  const second = cells.find((c) => c !== first && c.level.specs.some((_, k) => specDrills(c.level, k, order).some(hasRubato)))!;

  it('a never-played rung after a clean-at-target item: the first take is free time, then its own start tempo (no carry)', () => {
    const items: Record<string, ItemState> = {};
    closeLevel(first.level, items);
    const fam = planFamily([{ cell: first, why: 'week' }, { cell: second, why: 'week' }]);
    const c = coachStart(fam, items, order, Date.parse(`${DAY}T10:00:00`), bg);
    expect(c.step).toBe(1);
    // the item before was played clean at its target (the share the old code carried into the new item)
    c.carry = 1;
    const t0 = coachTake(fam, c, items, order);
    expect(t0.stage).toBe('free');
    // after its clean free take: on to tempo, at the item's own start (not 94 % of the target)
    items[t0.drill.itemId] = { ...newItem(t0.drill), rubato: { free: 1, quarters: 0 } };
    const t1 = coachTake(fam, c, items, order);
    expect(t1.stage).toBeNull();
    expect(t1.drill.itemId).toBe(t0.drill.itemId);
    // its own start (never below the tempo arc's comfortable floor by note density, achievement.ts startBpm), never ~94 % of the target
    expect(t1.bpm).toBeGreaterThanOrEqual(Math.max(30, Math.round(newItem(t1.drill).goalBpm)));
    expect(t1.bpm).toBeLessThan(Math.round(itemTargetBpm(t1.drill) * 0.94));
    expect(t1.bpm).toBeLessThan(Math.round(itemTargetBpm(t1.drill) * 0.94));
  });
  it('an item with its own clean history still starts near its best (the carry is for items it applies to)', () => {
    const items: Record<string, ItemState> = {};
    closeLevel(first.level, items);
    const fam = planFamily([{ cell: first, why: 'week' }, { cell: second, why: 'week' }]);
    const c = coachStart(fam, items, order, Date.parse(`${DAY}T10:00:00`), bg);
    const d = coachTake(fam, c, items, order).drill;
    const target = itemTargetBpm(d);
    // (measured today already — owner Q42, warmUp.ts: an item due for its measuring take opens at last time's finishing
    // tempo instead, tests/warmUpMeasure.test.ts; this case is the carry)
    items[d.itemId] = { ...newItem(d), takes: 3, cleanBpm: Math.round(target * 0.8), rubato: { free: 2, quarters: 2 }, last: `${DAY}T09:00:00`, endBpm: { day: DAY, bpm: Math.round(target * 0.8) }, measAt: `${DAY}T09:00:00` };
    c.carry = 1;
    // a run already under way (the carry was earned by takes before): past the session's warm-up take (tempoRule.ts)
    c.takes = 1;
    const t = coachTake(fam, c, items, order);
    expect(t.stage).toBeNull();
    // SPEC-CLIMB-SYNC §9.2b (2026-12-06): "a notch under" the carried share is the one rule's single drop (tempoRule
    // afterMiss: 5 % at a slow tempo, less when faster), no longer a fixed × 0.94
    expect(t.bpm).toBe(Math.min(target, afterMiss(target, notesPerBeat(d))));
  });
  it('the tritone-sub rung itself (k-cadlib-3, once open): a never-clean item in skilled mode gets a free-time first take', () => {
    const l = rungLevel(0, 'k-cadlib-3');
    expect(l).toBeTruthy();
    const items: Record<string, ItemState> = {};
    closeLevel(first.level, items);
    const fam = planFamily([{ cell: first, why: 'week' }, { cell: { ...first, rung: 'k-cadlib-3', level: l! }, why: 'week' }]);
    const c = coachStart(fam, items, order, Date.parse(`${DAY}T10:00:00`), bg);
    c.carry = 1;
    const t = coachTake(fam, c, items, order);
    expect(hasRubato(t.drill)).toBe(true);
    expect(t.stage).toBe('free');
    // after it, the tempo ladder from its own start (not ~94 % of the target)
    items[t.drill.itemId] = { ...newItem(t.drill), rubato: { free: 1, quarters: 0 } };
    const t1 = coachTake(fam, c, items, order);
    expect(t1.stage).toBeNull();
    // its own start (never below the tempo arc's comfortable floor by note density, achievement.ts startBpm), never ~94 % of the target
    expect(t1.bpm).toBeGreaterThanOrEqual(Math.max(30, Math.round(newItem(t1.drill).goalBpm)));
    expect(t1.bpm).toBeLessThan(Math.round(itemTargetBpm(t1.drill) * 0.94));
  });
});
