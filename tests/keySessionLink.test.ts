// SPEC-SCALE-SWITCHING §6.1, §6.5, §6.6, §9 (P2): the piano's switching family placed — block K "link" in the key session
// (the least-recently-served rotation with stored stamps, the link gate on the scales it links), the family's levels and
// registries, the level-test row and its monotone placement, the prerequisite edges.
import { describe, expect, it, beforeEach } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import type { FamilyDef } from '../src/engine/drills/generate';
import { dayNo, keySessionLadder, ROTATION, rotationPick } from '../src/engine/drills/stages';
import { keyLadderPicks, type LadderRung, type RotLast } from '../src/engine/drills/keyIndex';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { linkOpenSides, linkReady, scaleItemId, SWITCH_TIER } from '../src/engine/drills/switchFamily';
import { drawVary } from '../src/engine/drills/generate';
import { drawTable } from '../src/engine/drills/switchLines';
import { mergeRotLast, readKeyRotLast, stampKeyRotLast } from '../src/storage/keyRotLast';
import { edgesInto, EXPLICIT_FAMILIES } from '../src/engine/offer/graph';
import { topRungs } from '../src/engine/drills/topLadder';
import { classifyOption } from '../src/engine/drills/tonality';
import { areaOf } from '../src/engine/drills/ladderAreas';
import { FAMILY_GLYPH } from '../src/ui/stepGlyphs';
import { GLYPHS } from '../src/ui/Glyph';
import { UNIT_LESSON } from '../src/content/units';
import { MINI_LESSONS } from '../src/content/minilessons';
import { COURSE_SECTIONS } from '../src/engine/courseSections';
import { pianoStrands } from '../src/engine/drills/levelTest';
import type { DrillSpec, ItemState } from '../src/engine/drills/types';

const FAMS = families('piano');
const NOW = Date.parse('2026-12-01T09:00:00');
const TODAY = dayNo(NOW);
const st = (id: string, stages: string[], clean = 0): ItemState => ({ itemId: id, family: 'scales', key: 0, hands: 'R', cleanBpm: clean, goalBpm: 60, streak: 0, fails: 0, takes: 1, last: '2026-11-28T09:00:00', history: [] , stages }) as unknown as ItemState;
/** The key's one-octave scales at their stages (A-1 right, A-2 left, A-3 together) in these keys. */
const staged = (keys: number[], hands: ('R' | 'L' | 'RL')[] = ['R', 'L', 'RL']): Record<string, ItemState> => {
  const out: Record<string, ItemState> = {};
  for (const k of keys) for (const h of hands) out[scaleItemId(k, h)] = st(scaleItemId(k, h), [h === 'R' ? 'A-1' : h === 'L' ? 'A-2' : 'A-3']);
  return out;
};
const ladder = (root: number, tier: number, items: Record<string, ItemState>, rotLast: RotLast = {}) =>
  keySessionLadder(FAMS, root, 'major', tier, items, { instrument: 'piano', now: NOW, rotLast }) as FamilyDef;
const visit2 = (fam: FamilyDef) => fam.levels.find((l) => l.stage?.rot);

describe('the k-switch family (§2.1)', () => {
  const f = FAMS.find((x) => x.id === 'k-switch')!;
  it('seven levels k-switch-1…7, every item in all 12 keys, every level with its tier', () => {
    expect(f.levels.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `k-switch-${n}`));
    for (const l of f.levels) {
      expect(l.keys).toBe('major');
      expect(SWITCH_TIER[l.id], l.id).toBeGreaterThanOrEqual(2);
    }
  });
  it('registries: Technique section, glyph (own Paper drawing), mini-lesson, ladder areas, tonality decided', () => {
    expect(COURSE_SECTIONS.keys!.find((s) => s.id === 'technique')!.families).toContain('k-switch');
    expect(FAMILY_GLYPH['k-switch']).toBe('switch');
    expect(GLYPHS).toHaveProperty('switch');
    expect(MINI_LESSONS[UNIT_LESSON['tech:k-switch']]).toBeDefined();
    for (const l of f.levels)
      for (const sp of l.specs) {
        expect(areaOf('k-switch', sp.kind, sp.option ?? 0), `${l.id} ${sp.kind}`).toBe('scales');
        expect(classifyOption('k-switch', sp as never).cls, `${sp.kind}:${sp.option}`).not.toBe('unresolved');
      }
  });
});

describe('block K in the ladder (§6.1)', () => {
  it("'K' is in ROTATION; the K rows carry block 'K', in the scales area, major rows only", () => {
    expect(ROTATION).toContain('K');
    const k = topRungs('piano').filter((r) => r.block === 'K');
    // + canon wave 1 (2026-12-07): the key change through the diminished (k-keys-7 / -8), harmony content in block K
    expect(k.map((r) => r.id)).toEqual(['k-switch-1', 'k-switch-2', 'k-switch-3', 'k-switch-5', 'k-keys-7', 'k-keys-8']);
    for (const r of k) {
      expect(r.area).toBe(r.fam === 'k-keys' ? 'harmony' : 'scales');
      expect(r.rows).toBe('M');
    }
  });

  it('the link gate: no K rung until the scales it links reached their key-session stage', () => {
    const none = keyLadderPicks(FAMS, 0, 'major', 3, {}, { instrument: 'piano', now: NOW })!;
    expect(none.all.some((x) => x.rung.block === 'K')).toBe(false);
    // C's own scale only: SW0 opens, the 5th pairs wait for a neighbour
    const own = keyLadderPicks(FAMS, 0, 'major', 3, staged([0]), { instrument: 'piano', now: NOW })!;
    expect(own.all.filter((x) => x.rung.block === 'K').map((x) => x.rung.id)).toEqual(['k-switch-1']);
    // G (a 5th up) staged too: the pairs' link gate is met, but SW1 also waits for SW0 closed (the 'sw' edge) …
    const both = keyLadderPicks(FAMS, 0, 'major', 3, staged([0, 7]), { instrument: 'piano', now: NOW })!;
    expect(both.all.filter((x) => x.rung.block === 'K').map((x) => x.rung.id)).toEqual(['k-switch-1']);
    const pair = (hands: 'R' | 'L') => ({ family: 'k-switch', kind: 'sw-pair', option: 0, key: 0, hands }) as DrillSpec;
    expect(linkReady(pair('R'), staged([0, 7]))).toBe(true);
    expect(linkReady(pair('R'), staged([0]))).toBe(false);
    // … the distant pairs (SW4) wait for the partner's hands-together stage
    const far = { family: 'k-switch', kind: 'sw-pair', option: 3, key: 0, hands: 'RL' } as DrillSpec;
    expect(linkReady(far, staged([0]))).toBe(false);
    expect(linkReady(far, staged([0, 6]))).toBe(true);
  });

  it('per item: the right hand waits for A-1, the left for A-2; a clean take counts as well as the stage', () => {
    const sp = (hands: 'R' | 'L', kind = 'sw-degree', option?: number): DrillSpec => ({ family: 'k-switch', kind, key: 0, hands, option } as DrillSpec);
    const onlyR = staged([0], ['R']);
    expect(linkReady(sp('R'), onlyR)).toBe(true);
    expect(linkReady(sp('L'), onlyR)).toBe(false);
    const clean = { [scaleItemId(0, 'L')]: st(scaleItemId(0, 'L'), [], 80) };
    expect(linkReady(sp('L'), clean)).toBe(true);
    // the partner sides: only the open ones are drawn
    const items = { ...staged([0]), ...staged([5], ['L']) };
    expect(linkOpenSides(sp('R', 'sw-pair', 0), items)).toEqual(['down']);
    const T = drawTable(sp('R', 'sw-pair', 0))!;
    for (let n = 0; n < 28; n++) expect(T[drawVary(sp('R', 'sw-pair', 0), n, ['down'])!].side).toBe('down');
  });

  it('K stays out of the key matrix (and so the daily workout) until the daily allocation takes it in', () => {
    const cells = keyMatrix(FAMS, 3, staged([0, 7]), { instrument: 'piano', day: '2026-12-01' });
    expect(cells.some((c) => c.block === 'K')).toBe(false);
  });
});

describe('the rotation: least recently served among the available blocks (§6.1)', () => {
  const lvl = (id: string) => ({ id, level: 0, title: { en: id, he: id }, specs: [], keys: [0] });
  const pick = (block: LadderRung['block'], id: string, i: number) => ({ i, rung: { fam: id.replace(/-\d+$/, ''), id, min: 0, block } as LadderRung, lvl: lvl(id) as never });
  const C = pick('C', 'k-keylick-1', 1), D = pick('D', 'fingers-1', 2), E = pick('E', 'cadences-1', 3), K = pick('K', 'k-switch-1', 4);

  it('no stamps: the old day order (C / D / E by the day number), K after them', () => {
    const p = { chosenR: [C, D, E, K], all: [C, D, E, K] };
    const order = ['C', 'D', 'E'];
    expect(rotationPick(p, new Set(), NOW, {}, {})!.blk).toBe(order[TODAY % 3]);
  });
  it('the oldest stamp wins; a never-served block is the oldest', () => {
    const p = { chosenR: [C, D, E, K], all: [C, D, E, K] };
    expect(rotationPick(p, new Set(), NOW, { C: TODAY - 1, D: TODAY - 2, E: TODAY - 3 }, {})!.blk).toBe('K');
    expect(rotationPick(p, new Set(), NOW, { C: TODAY - 1, D: TODAY - 4, E: TODAY - 3, K: TODAY - 2 }, {})!.blk).toBe('D');
  });
  it('a block without an unused candidate rung is never picked (no empty visit 2)', () => {
    const p = { chosenR: [D, E], all: [D, E] };
    expect(rotationPick(p, new Set(), NOW, { C: TODAY - 9, K: TODAY - 9 }, {})!.blk).not.toMatch(/C|K/);
  });
  it('today\'s stamped block stays visit 2 after its last fresh rung passed (it is still in `all`)', () => {
    const p = { chosenR: [C, D, E], all: [C, D, E, K] };
    expect(rotationPick(p, new Set(), NOW, { K: TODAY, C: TODAY - 1 }, {})).toEqual({ blk: 'K', lvl: K.lvl });
  });
  it('two blocks stamped today (a merge): the first in ROTATION order', () => {
    const p = { chosenR: [C, D, E, K], all: [C, D, E, K] };
    expect(rotationPick(p, new Set(), NOW, { E: TODAY, K: TODAY }, {})!.blk).toBe('E');
  });
  it('the key session: visit 2 is K when K is the oldest, and rebuilding gives the same block', () => {
    const items = staged([0, 7]);
    const rl = { C: TODAY - 1, D: TODAY - 2, E: TODAY - 3 };
    const v = visit2(ladder(0, 3, items, rl))!;
    expect(v.stage!.rot).toBe('K');
    expect(v.id).toMatch(/k-switch-/);
    expect(visit2(ladder(0, 3, items, { ...rl, K: TODAY }))!.id).toBe(v.id);
  });
  it('without the scales K is linked to, the session is the one it was (no K anywhere)', () => {
    const fam = ladder(0, 3, {}, { C: TODAY - 1, D: TODAY - 2, E: TODAY - 3 });
    expect(fam.levels.some((l) => /k-switch/.test(l.id))).toBe(false);
  });
});

describe('the stamps (device-local, §6.1 write rule)', () => {
  beforeEach(() => {
    const mem = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  });
  it('writes only if no block carries today; merges by max', () => {
    expect(stampKeyRotLast('piano', 'K', TODAY)).toBe(true);
    expect(stampKeyRotLast('piano', 'C', TODAY)).toBe(false);
    expect(readKeyRotLast('piano')).toEqual({ K: TODAY });
    expect(stampKeyRotLast('piano', 'C', TODAY + 1)).toBe(true);
    expect(readKeyRotLast('piano')).toEqual({ K: TODAY, C: TODAY + 1 });
    expect(readKeyRotLast('guitar')).toEqual({});
    expect(mergeRotLast({ C: 3, D: 9 }, { C: 5, K: 1 })).toEqual({ C: 5, D: 9, K: 1 });
  });
});

describe('prerequisites and the level test (§2.1, §6.5)', () => {
  it('the switching ladder\'s catalogue edges: SW1 after SW0, SW2 after SW1, SW3 after SW1 in 2 keys, SW4 after SW3', () => {
    const from = (n: string) => edgesInto(`tech:${n}`).map((e) => [e.from.map((f) => f.node).join(','), e.keys]);
    expect(from('k-switch-1')).toEqual([]);
    expect(from('k-switch-2')).toEqual([['tech:k-switch-1', 'same-or-transfer']]);
    expect(from('k-switch-3')).toEqual([['tech:k-switch-2', 'same-or-transfer']]);
    expect(from('k-switch-4')).toEqual([['tech:k-switch-2', { any: 2 }]]);
    expect(from('k-switch-5')).toEqual([['tech:k-switch-4', 'same-or-transfer']]);
    expect(EXPLICIT_FAMILIES.has('k-switch')).toBe(true);
  });
  it('the hands strand places k-switch from its row on, never lower on a later row', () => {
    const hands = pianoStrands('both').find((s) => s.id === 'hands')!;
    const i = hands.rungs.findIndex((r) => r.level === 'k-switch-2');
    expect(i).toBeGreaterThan(0);
    let last = 0;
    hands.rungs.forEach((r, k) => {
      const v = r.places['k-switch'] ?? 0;
      if (k >= i) expect(v, r.level).toBeGreaterThanOrEqual(Math.max(3, last));
      last = Math.max(last, v);
    });
  });
});
