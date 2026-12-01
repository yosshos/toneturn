// PM v12.7 §15 (OG-0 / OG-1 for the new daily workout's selectors): the one offer gate, the graph's parity with the old
// key-ladder tables, the og-cadlib-first and og-level2-never-t8 fixtures, and a property test over random learners.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { currentLevel, families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyMatrix, cellKey, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { cadPrereqMet, cadPrereqOf, harrisPrereqOf, openKeyRungs, prereqEstablished } from '../src/engine/drills/keyIndex';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';
import { assertOffered, canOffer, offerFilter, type OfferItem, type OfferLearner } from '../src/engine/offer/gate';
import { edgesInto } from '../src/engine/offer/graph';
import { pickCells, type CandCell } from '../src/engine/dailyAllocation';
import { cellAxis, cellItem, daLearner } from '../src/ui/dailyPlan';
import type { Settings } from '../src/storage/progress';

const fams = families('piano');
const order = 'fifths-up' as const;
const DAY = '2026-11-30';
const ctx = { selector: 'da.coverage', mode: 'plan' as const, course: 'keys' as const, day: DAY };

const closeLevel = (l: LevelDef, items: Record<string, ItemState>, pick?: (sp: LevelDef['specs'][number]) => boolean) => {
  l.specs.forEach((sp, k) => {
    if (pick && !pick(sp)) return;
    for (const d of specDrills(l, k, order)) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  });
};
const learnerFor = (items: Record<string, ItemState>, tier: number, jazz = true, stamp = false) => {
  const s = { courseStart: {}, drillStart: {} } as unknown as Settings;
  const { learner } = daLearner({ s, ds: { instrument: 'piano', keyOrder: order } as never, items, course: 'keys' }, { jazz, tier, fams });
  return stamp ? { ...learner, stamp: true } : learner;
};
/** The new daily workout's matrix picks for a learner: every cell through the gate, then coverage-first per area. */
const daPicks = (items: Record<string, ItemState>, tier: number, jazz: boolean, learner: OfferLearner): MatrixCell[] => {
  const cells = keyMatrix(fams, tier, items, { jazz, day: DAY });
  const cands: CandCell[] = cells.map((c) => ({ key: cellKey(c), axis: cellAxis('keys', c) ?? '', rung: c.rung, root: c.root, group: c.group, i: c.i, offered: canOffer(cellItem(c, 'piano', []), learner, { ...ctx, mode: c.need.s > 0 ? 'retained' : 'plan', e4: 'entered' as const }).ok, s: c.need.s, share: c.need.share, last: c.need.last, minutes: c.minutes }));
  const by = new Map(cells.map((c) => [cellKey(c), c]));
  const out: MatrixCell[] = [];
  for (const ax of ['technique', 'harmony', 'comping', 'improv', 'byear']) for (const k of pickCells(cands, ax, 30, { weekRoot: 0 })) out.push(by.get(k)!);
  return out;
};

describe('graph parity with the old key-ladder tables (OG-0)', () => {
  it('every k-cadlib / g-cadlib / cadences rung: the same sources as cadPrereqOf, per row', () => {
    for (const inst of ['piano', 'guitar'] as const)
      for (const group of ['major', 'minor'] as const) {
        const ids = inst === 'piano' ? [...Array.from({ length: 40 }, (_, i) => `k-cadlib-${i + 1}`), 'cadences-1', 'cadences-2'] : [...Array.from({ length: 14 }, (_, i) => `g-cadlib-${i + 1}`), 'g-jazz-1'];
        for (const id of ids) {
          const fam = id.replace(/-\d+$/, '');
          const old = cadPrereqOf(inst, { fam, id }, group) ?? [];
          const now = edgesInto(`tech:${id}`, { group }).filter((e) => e.source === 'cad');
          const oldIds = old.map((p) => `tech:${p.id}`).sort();
          const nowIds = now.flatMap((e) => e.from.map((f) => f.node)).sort();
          expect(nowIds, `${inst} ${group} ${id}`).toEqual(oldIds);
          expect(now.length <= 1).toBe(true); // one edge, several sources (OR), as "any one of which"
        }
      }
  });
  it('Harris options and HS rungs have their edges', () => {
    expect(edgesInto('tech:k-sharm-12', { option: 9, tag: 'harris' }).map((e) => e.from[0].node)).toEqual(['tech:harris-1']);
    expect(edgesInto('tech:k-sharm-12', { option: 9 })).toEqual([]);
    expect(harrisPrereqOf('piano', { fam: 'k-sharm', id: 'k-sharm-12', tag: 'harris' }, { kind: 'x', option: 9 } as never)).toEqual({ fam: 'harris', id: 'harris-1' });
    expect(edgesInto('tech:harris-29').map((e) => e.from[0].node).sort()).toEqual(['tech:harris-25', 'tech:harris-28']);
    expect(edgesInto('tech:harris-27', { kind: 'h24-m6chain' }).length).toBe(2);
  });
  it('keyed rule: closed in this key or in 2 other keys (the cadence rule), as cadPrereqMet', () => {
    const items: Record<string, ItemState> = {};
    const l27 = (root: number) => openKeyRungs(fams, root, 'major', 5, { jazz: true }).built.find((b) => b.rung.id === 'k-cadlib-27')!.lvl;
    const tri = (sp: LevelDef['specs'][number]) => /set:iivi-triads~/.test(String((sp as { kind: string }).kind));
    closeLevel(l27(2), items, tri);
    const L = learnerFor(items, 5);
    const it28 = (root: number): OfferItem => ({ kind: 'rung', inst: 'piano', fam: 'k-cadlib', levelId: 'k-cadlib-28', root, group: 'major' });
    const old = (root: number) => cadPrereqMet(fams, root, cadPrereqOf('piano', { fam: 'k-cadlib', id: 'k-cadlib-28' }, 'major')!, items);
    expect(canOffer(it28(2), L, ctx).unmet.filter((e) => e.source === 'cad')).toEqual([]);
    expect(canOffer(it28(0), L, ctx).unmet.some((e) => e.source === 'cad')).toBe(true);
    expect(old(2)).toBe(true);
    expect(old(0)).toBe(false);
    closeLevel(l27(7), items, tri);
    const L2 = learnerFor(items, 5);
    expect(canOffer(it28(0), L2, ctx).unmet.filter((e) => e.source === 'cad')).toEqual([]);
    expect(old(0)).toBe(true);
    expect(prereqEstablished(fams, 7, { fam: 'k-cadlib', id: 'k-cadlib-27', pick: tri }, items)).toBe(true);
  });
});

describe('og-cadlib-first (PM §15.6)', () => {
  it('fresh learner, any key, T2–T8: the only cadence rung the new daily workout offers is the flow entry; never k-cadlib-3', () => {
    for (let tier = 2; tier <= 8; tier++)
      for (const jazz of [false, true]) {
        const L = learnerFor({}, tier, jazz);
        const cells = keyMatrix(fams, tier, {}, { jazz, day: DAY });
        const offered = cells.filter((c) => canOffer(cellItem(c, 'piano', []), L, ctx).ok);
        for (const c of offered.filter((c) => /^k-cadlib-\d+$|^cadences-2$/.test(c.rung))) expect(['k-cadlib-27', 'cadences-1'], `T${tier} ${jazz} ${c.root} ${c.group} ${c.rung}`).toContain(c.rung);
        expect(daPicks({}, tier, jazz, L).some((c) => c.rung === 'k-cadlib-3')).toBe(false);
      }
  }, 180000);
  it('k-cadlib-3 waits until k-cadlib-29 is closed in that key (or 2 other keys)', () => {
    const items: Record<string, ItemState> = {};
    const lvl = (id: string) => openKeyRungs(fams, 0, 'major', 5, { jazz: true }).built.find((b) => b.rung.id === id)!.lvl;
    const k3: OfferItem = { kind: 'rung', inst: 'piano', fam: 'k-cadlib', levelId: 'k-cadlib-3', root: 0, group: 'major' };
    for (const [id, re] of [['k-cadlib-27', /set:iivi-triads~/], ['k-cadlib-28', /set:iivi-sevenths~/]] as const) closeLevel(lvl(id), items, (sp) => re.test(String((sp as { kind: string }).kind)));
    expect(canOffer(k3, learnerFor(items, 5), ctx).ok).toBe(false);
    closeLevel(lvl('k-cadlib-29'), items, (sp) => /set:iivi-(triads|sevenths)~/.test(String((sp as { kind: string }).kind)));
    expect(canOffer(k3, learnerFor(items, 5), ctx).unmet.filter((e) => e.source === 'cad')).toEqual([]);
  });
});

describe('og-level2-never-t8 (PM §15.6, interim ceiling)', () => {
  it('a learner at Level 2 with no placement: no pick of tier > 3 (and none above the ceiling)', () => {
    for (const jazz of [false, true]) {
      const L = learnerFor({}, 2, jazz);
      for (const c of daPicks({}, 2, jazz, L)) {
        const t = L.tierOf(cellItem(c, 'piano', []));
        expect(t, `${c.rung}`).toBeLessThanOrEqual(3);
        expect(t).toBeLessThanOrEqual(2);
      }
      const t8: OfferItem = { kind: 'rung', inst: 'piano', fam: 'scales', levelId: 'scales-40', root: 0, group: 'major' };
      expect(canOffer({ ...t8 }, { ...L, tierOf: () => 8 }, ctx).ok).toBe(false);
      expect(canOffer({ ...t8 }, { ...L, tierOf: () => 8 }, ctx).beyond).toBe(true);
    }
  });
  it('library licks are under the ceiling; the learner\'s own captured licks are exempt', () => {
    const L = learnerFor({}, 2, true);
    expect(canOffer({ kind: 'lick', id: 'x', level: 5 }, L, ctx).ok).toBe(false);
    expect(canOffer({ kind: 'lick', id: 'x', level: 5, own: true }, L, ctx).ok).toBe(true);
    expect(canOffer({ kind: 'lick', id: 'x', level: 2 }, L, ctx).ok).toBe(true);
  });
});

describe('exceptions and the runtime assertion (§15.2, §15.4)', () => {
  const L = learnerFor({}, 2, true, true);
  const hi: OfferItem = { kind: 'lick', id: 'hi', level: 6 };
  it('browse / test waive and label; teacher needs its assignment id; retained ≤ base + 2', () => {
    expect(canOffer(hi, L, { ...ctx, mode: 'browse' })).toMatchObject({ ok: true, beyond: true, exception: 'browse' });
    expect(() => canOffer(hi, L, { ...ctx, mode: 'teacher' })).toThrow();
    expect(canOffer(hi, L, { ...ctx, mode: 'teacher', assignmentId: 'a1' }).ok).toBe(true);
    // items already entered pass (review decision): a started cell or a due review is never blocked
    expect(canOffer(hi, L, { ...ctx, mode: 'retained', e4: 'entered' as const })).toMatchObject({ ok: true, exception: 'retained' });
  });
  it('assertOffered: passes what went through the gate, throws on an item that did not', () => {
    const ok: OfferItem[] = [{ kind: 'lick', id: 'a', level: 1 }, hi];
    const out = offerFilter(ok, (x) => x, L, ctx);
    expect(out.map((x) => (x as { id: string }).id)).toEqual(['a']);
    expect(() => assertOffered('da.coverage', out, (x) => x, L)).not.toThrow();
    expect(() => assertOffered('da.coverage', [hi], (x) => x, L)).toThrow();
    expect(() => assertOffered('da.coverage', [{ kind: 'lick', id: 'never', level: 1 } as OfferItem], (x) => x, L)).toThrow();
  });
});

describe('offer-gate property: random learners, every new-workout pick passes the gate', () => {
  /** A tiny seeded generator (mulberry32). */
  const rng = (seed: number) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /** The UNGATED shape per tier and style (every rung open at the tier in every row), cached: the gate must filter it. */
  const shapes = new Map<string, MatrixCell[]>();
  const shapeOf = (tier: number, jazz: boolean): MatrixCell[] => {
    const k = `${tier}|${jazz}`;
    let v = shapes.get(k);
    if (!v) {
      v = [];
      for (const group of ['major', 'minor'] as const)
        for (let root = 0; root < 12; root++)
          for (const b of openKeyRungs(fams, root, group, tier, { jazz }).built)
            v.push({ root, group, rung: b.rung.tag ? `${b.rung.tag}:${b.rung.id}` : b.rung.id, block: b.rung.block, i: b.i, level: b.lvl, need: { s: 0, share: 0, last: '' }, minutes: 2 } as MatrixCell);
      shapes.set(k, v);
    }
    return v;
  };
  it('a stratified sample of 306 learners (9 tiers × jazz on / off × 17): tier ≤ ceiling, every edge met (cadPrereqMet as oracle)', () => {
    let n = 0;
    for (let tier = 0; tier <= 8; tier++)
      for (const jazz of [false, true])
        for (let i = 0; i < 17; i++) {
          const seed = tier * 1000 + (jazz ? 500 : 0) + i;
          const r = rng(seed);
          const shape = shapeOf(tier, jazz);
          const items: Record<string, ItemState> = {};
          const started = new Set<string>();
          // a random history: cadence flow steps closed in 0–3 keys (this key only, 1 other, 2 others …), random rungs started
          for (const id of ['k-cadlib-27', 'k-cadlib-28', 'k-cadlib-29']) {
            const keys = Math.floor(r() * 4);
            for (let k = 0; k < keys; k++) {
              const c = shape.find((x) => x.rung === id && x.group === 'major' && x.root === (k * 5) % 12);
              if (c) closeLevel(c.level, items);
            }
          }
          for (const c of shape) if (r() < 0.03) started.add(cellKey(c));
          const L = learnerFor(items, tier, jazz, true);
          const cands: CandCell[] = shape.map((c) => {
            const s = started.has(cellKey(c)) ? 1 : 0;
            return { key: cellKey(c), axis: cellAxis('keys', c) ?? '', rung: c.rung, root: c.root, group: c.group, i: c.i, offered: canOffer(cellItem(c, 'piano', []), L, { ...ctx, mode: s ? 'retained' : 'plan', e4: 'entered' as const }).ok, s, share: 0, last: '', minutes: 2 };
          });
          const by = new Map(shape.map((c) => [cellKey(c), c]));
          for (const ax of ['technique', 'harmony', 'comping', 'improv', 'byear'])
            for (const k of pickCells(cands, ax, 40, { weekRoot: 0 })) {
              const c = by.get(k)!;
              const it = cellItem(c, 'piano', []);
              const isNew = !started.has(k);
              const v = canOffer(it, L, { ...ctx, mode: isNew ? 'plan' : 'retained', e4: 'entered' as const });
              expect(v.ok, `seed ${seed} T${tier} ${c.rung} ${c.root}`).toBe(true);
              if (!isNew || it.kind !== 'rung') continue;
              n++;
              expect(v.tier, `seed ${seed} ${c.rung}`).toBeLessThanOrEqual(v.ceiling);
              const cp = cadPrereqOf('piano', { fam: it.fam, id: it.levelId }, it.group);
              if (cp) expect(cadPrereqMet(fams, it.root, cp, items), `seed ${seed} ${c.rung} in ${c.root} ${c.group}`).toBe(true);
            }
        }
    expect(n).toBeGreaterThan(1000);
  }, 180000);
});

describe('round 14: entered items and placed learners', () => {
  it('an item with takes but an unmet explicit edge stays blocked, its reviews too (k-cadlib-3 played before the plain ii–V–I)', () => {
    const L = learnerFor({}, 5);
    const k3: OfferItem = { kind: 'rung', inst: 'piano', fam: 'k-cadlib', levelId: 'k-cadlib-3', root: 0, group: 'major' };
    expect(canOffer(k3, L, { ...ctx, mode: 'retained', e4: 'entered' as const }).ok).toBe(false);
    expect(canOffer(k3, L, ctx).ok).toBe(false);
    // an entered item with no unmet explicit edge still passes (E4)
    expect(canOffer({ kind: 'lick', id: 'r', level: 7 }, L, { ...ctx, mode: 'retained', e4: 'entered' as const }).ok).toBe(true);
  });
  it('a learner placed at stage 5 of a family (drillStart) gets stage 5, not a reset to stage 1', () => {
    const s = { courseStart: {}, drillStart: { scales: 5, fingers: 5 } } as unknown as Settings;
    const { learner } = daLearner({ s, ds: { instrument: 'piano', keyOrder: order } as never, items: {}, course: 'keys' }, { jazz: false, tier: 8, fams });
    for (const fam of ['scales', 'fingers']) {
      const f = fams.find((x) => x.id === fam)!;
      const l5 = f.levels.find((l) => l.level === 5)!;
      const l4 = f.levels.find((l) => l.level === 4)!;
      expect(learner.placed!(`tech:${l4.id}`), fam).toBe(true);
      expect(learner.placed!(`tech:${l5.id}`), fam).toBe(false);
      expect(canOffer({ kind: 'level', fam, levelId: l5.id }, learner, ctx).ok, `${fam} stage 5`).toBe(true);
      expect(currentLevel(f, {}, order, 5).level).toBe(5);
    }
    // without the placement, the default chain waits for the level below (no reset is needed: stage 1 is the root)
    const { learner: fresh } = daLearner({ s: { courseStart: {}, drillStart: {} } as unknown as Settings, ds: { instrument: 'piano', keyOrder: order } as never, items: {}, course: 'keys' }, { jazz: false, tier: 8, fams });
    expect(fresh.placed!('tech:scales-4')).toBe(false);
  });
});
