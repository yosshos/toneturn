// SPEC-PRACTICE-LOOP Q12 (owner approved 2026-12-11): a pass on one identical item counts for the other — the union, read
// at read time through one shared lookup (practice/passUnion.ts). The pass rule is frozen (ladder.ts itemPass): only which
// records are read together changes. Identical = P7's material identity under one comfort record plus the same marks.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { itemPass, newItem } from '../src/engine/drills/ladder';
import { itemStatus } from '../src/engine/drills/itemStatus';
import type { ItemState } from '../src/engine/drills/types';
import { absentTwinStates, itemPassIn, itemStatusIn, PASS_TWINS, passTwins, pooledState } from '../src/engine/practice/passUnion';
import { lickGrid, lickItemId, lickStars, lineLicks } from '../src/engine/licks';
import { familyById, levelDone } from '../src/engine/drills/plan';

const T = 100;
const START = 60;
const at = (d: number, m = 0) => new Date(Date.UTC(2026, 10, 20, 18) + d * 86_400_000 + m * 60_000).toISOString();
const stateOf = (id: string, log: { d: number; m?: number; meas?: true }[], extra: Partial<ItemState> = {}, bpm = T): ItemState => ({
  ...newItem({ itemId: id, spec: { family: id.split(':')[0], key: Number(id.split(':')[2]) || 0, hands: 'R' }, startBpm: START } as never),
  key: Number(id.split(':')[2]) || 0,
  takes: log.length,
  cleanBpm: log.length ? bpm : 0,
  last: log.length ? at(log[log.length - 1].d, log[log.length - 1].m) : '',
  passLog: log.map((x) => ({ at: at(x.d, x.m ?? 0), bpm, ...(x.meas ? { meas: true as const } : {}) })),
  ...extra,
});
/** A pass by the legacy rule (3 clean takes at the target in 2 sessions) — never measured, no cold record; ♩300 passes
 *  any target the readers use here (a lick's or a level's), ♩T the tests' own. */
const passed = (id: string, bpm = 300) => stateOf(id, [{ d: 0 }, { d: 0, m: 5 }, { d: 1 }], {}, bpm);
const fill = (tpl: string, k: number) => tpl.replace(/\{(\d+)\}/, (_, n: string) => String((k + Number(n)) % 12));

const DRILL = 'k-hlfast:k-harrisline>hl-chrom:5:R:op1';
const LINE = 'k-harrisline:hl-chrom:5:R:op1';

describe('Q12: one pass for identical material (practice/passUnion.ts)', () => {
  it('the twin table: identical items under one comfort record, both directions, never the item itself', () => {
    expect(passTwins(DRILL)).toEqual([LINE]);
    expect(passTwins(LINE)).toEqual([DRILL]);
    expect(passTwins('scales:scale:0:RL:o2')).not.toContain('scales:scale:0:RL:o2');
    expect(PASS_TWINS.length).toBeGreaterThan(50);
  });

  it('a drill pass shows passed in the identical lick (Licks grid, stars, level) and the reverse', () => {
    const lick = lineLicks().find((l) => l.src?.item.startsWith('k-harrisline:') && passTwins(lickItemId(l, 'piano', 5)).length);
    expect(lick, 'a Harris line lick whose item has a fast-track twin').toBeTruthy();
    const lid = lickItemId(lick!, 'piano', 5);
    const twin = passTwins(lid)[0];
    // the drill passed → the lick's key 5 reads passed (its own state has never been played)
    const items: Record<string, ItemState> = { [twin]: passed(twin) };
    expect(itemPass(items[lid], START, T).target).toBe(false);
    expect(itemPassIn(items, lid, START, T).target).toBe(true);
    expect(itemStatusIn(items, lid, START, T)).toBe('closed');
    const t = lickGrid(lick!, 'piano', items).find((c) => c.key === 5)!;
    expect(t.passed).toBe(true);
    expect(lickGrid(lick!, 'piano', {}).find((c) => c.key === 5)!.passed).toBe(false);
    // the reverse: the lick (the line's own item) passed → the fast-track drill reads passed
    const back: Record<string, ItemState> = { [lid]: passed(lid) };
    expect(itemPassIn(back, twin, START, T).target).toBe(true);
    expect(itemStatusIn(back, twin, START, T)).toBe('closed');
    // the lick's stars count the twin's pass (all 12 keys passed on the drill side → 5 stars)
    const all: Record<string, ItemState> = {};
    for (let k = 0; k < 12; k++) {
      const id = passTwins(lickItemId(lick!, 'piano', k))[0];
      if (id) all[id] = passed(id);
    }
    if (Object.keys(all).length === 12) expect(lickStars(lick!, 'piano', all)).toBe(5);
  });

  it('a pass in one module opens the level of its twin (the path and level test read levelDone)', () => {
    const fam = familyById('k-hlfast' as never);
    const lv = fam?.levels.find((l) => l.specs.some((s) => String((s as { kind?: string }).kind).includes('hl-chrom')));
    if (!fam || !lv) return;
    // every item of the fast-track level passed on the Harris-line side only
    const items: Record<string, ItemState> = {};
    for (const [tpls, keys] of PASS_TWINS) {
      if (!tpls.some((t) => t.startsWith('k-hlfast:k-harrisline>hl-chrom'))) continue;
      const own = tpls.find((t) => t.startsWith('k-harrisline:'))!;
      for (const k of keys ? [...keys].map((c) => parseInt(c, 16)) : [...Array(12).keys()]) items[fill(own, k)] = passed(fill(own, k));
    }
    expect(Object.keys(items).length).toBeGreaterThan(0);
    expect(Object.keys(items).every((id) => id.startsWith('k-harrisline:'))).toBe(true);
    // (the fast-track level's own items were never played: only the union can open it)
    expect(levelDone(lv, items, 'fifths-up')).toBe(true);
    expect(levelDone(lv, {}, 'fifths-up')).toBe(false);
  });

  it('split evidence: one measuring take in the drill and one in its twin, in two sessions, make a pass', () => {
    const a = stateOf(DRILL, [{ d: 0, meas: true }], { measSince: at(0) });
    const b = stateOf(LINE, [{ d: 1, meas: true }], { measSince: at(1) });
    expect(itemPass(a, START, T).target).toBe(false);
    expect(itemPass(b, START, T).target).toBe(false);
    const items = { [DRILL]: a, [LINE]: b };
    expect(itemPassIn(items, DRILL, START, T).target).toBe(true);
    expect(itemPassIn(items, LINE, START, T).target).toBe(true);
    // the legacy rule too: 2 clean takes in one twin's session, 1 in the other's next session
    const c = stateOf(DRILL, [{ d: 0 }, { d: 0, m: 5 }]);
    const e = stateOf(LINE, [{ d: 1 }]);
    expect(itemPass(c, START, T).target || itemPass(e, START, T).target).toBe(false);
    expect(itemPassIn({ [DRILL]: c, [LINE]: e }, LINE, START, T).target).toBe(true);
    // both in ONE session: still no pass (the frozen rule: 2 sessions)
    const f = stateOf(LINE, [{ d: 0, m: 30 }]);
    expect(itemPassIn({ [DRILL]: c, [LINE]: f }, LINE, START, T).target).toBe(false);
  });

  it('the pool never loosens the rule: the earliest rule date of any twin governs the pooled entries', () => {
    const a = stateOf(DRILL, [{ d: 0 }, { d: 0, m: 5 }], { measSince: at(0) });
    const b = stateOf(LINE, [{ d: 1 }]);
    const p = pooledState(a, [b])!;
    expect(p.measSince).toBe(at(0));
    expect(p.passLog!.length).toBe(3);
    expect(p.itemId).toBe(DRILL);
    // under the measuring rule the 3 unmeasured takes do not pass
    expect(itemPassIn({ [DRILL]: a, [LINE]: b }, LINE, START, T).target).toBe(false);
  });

  it('non-identical material does not share: other marks (legato, crescendo, balance), another key, an unrelated item', () => {
    // the plain scale and the control drills of the same notes share a tempo memory (P7) but not a pass: other marks
    const plain = 'scales:scale:0:L:o2';
    for (const other of ['control:scale:0:L:o2:legato', 'control:scale:0:L:o2:staccato', 'control:scale:0:L:o2:cresc']) {
      expect(passTwins(plain)).not.toContain(other);
      expect(itemPassIn({ [plain]: passed(plain) }, other, START, T).target).toBe(false);
    }
    // another key of the twin: related, never identical (Q6)
    expect(itemPassIn({ [DRILL]: passed(DRILL) }, 'k-harrisline:hl-chrom:6:R:op1', START, T).target).toBe(false);
    // an item with no twin reads exactly its own pass
    const solo = 'scales:scale:0:RL:major:o2';
    expect(itemPassIn({ [DRILL]: passed(DRILL) }, solo, START, T)).toEqual(itemPass(undefined, START, T));
  });

  it('the bass slap twins (owner OK’d) share like any other: slap double = alternate picking 16ths, octave pops = octaves', () => {
    for (let k = 0; k < 12; k++) {
      const pick = `b-pick:alt16:${k}:R:pb4:inbass`;
      const slap = `b-slap:double:${k}:R:pb4:inbass`;
      expect(passTwins(slap)).toContain(pick);
      expect(itemPassIn({ [pick]: passed(pick) }, slap, START, T).target).toBe(true);
      expect(itemPassIn({ [slap]: passed(slap) }, pick, START, T).target).toBe(true);
      const oct = `b-fret:oct10:${k}:R:inbass`;
      const pop = `b-slap:octpop:${k}:R:inbass`;
      expect(itemPassIn({ [oct]: passed(oct) }, pop, START, T).target).toBe(true);
    }
  });

  it('a played twin with no state of its own is seen by the area readers as played (pooled, read only)', () => {
    const items = { [DRILL]: passed(DRILL) };
    const v = absentTwinStates(items);
    expect(v.map((s) => s.itemId)).toEqual([LINE]);
    expect(v[0].family).toBe('k-harrisline');
    expect(v[0].key).toBe(5);
    expect(items).not.toHaveProperty(LINE);
  });

  it('an own pass is never lost to a twin’s misses (the union is own OR twin OR pooled)', () => {
    const own = passed(LINE);
    const twin = stateOf(DRILL, [{ d: 2 }], { cold: [{ at: at(2), bpm: T, clean: false, gap: null }], coldSince: at(2) });
    expect(itemPass(own, START, T).target).toBe(true);
    expect(itemPassIn({ [LINE]: own, [DRILL]: twin }, LINE, START, T).target).toBe(true);
    expect(itemStatusIn({ [LINE]: own, [DRILL]: twin }, LINE, START, T)).toBe(itemStatus(own, START, T));
  });
});

// Principle sweep (memory principle-sweep-tests): every twin group of every aliased activity kind — drills, fast tracks,
// licks' lines, band and cadence-library kinds, bass and upright, guitar — in every key it holds: a pass on any member reads
// passed on every other member, both ways, split evidence pools, and a member of another group never shares.
describe('Q12 sweep: every aliasing activity kind shares one pass', () => {
  it('every group, every key, every direction', () => {
    let pairs = 0;
    const kinds = new Set<string>();
    for (const [tpls, keys] of PASS_TWINS) {
      for (const k of keys ? [...keys].map((c) => parseInt(c, 16)) : [...Array(12).keys()]) {
        const ids = tpls.map((t) => fill(t, k));
        for (const a of ids) {
          kinds.add(a.split(':').slice(0, 2).join(':'));
          for (const b of ids) {
            if (a === b) continue;
            expect(passTwins(a), `${a} ↔ ${b}`).toContain(b);
            expect(itemPassIn({ [a]: passed(a) }, b, START, T).target, `${a} → ${b}`).toBe(true);
            expect(itemStatusIn({ [a]: passed(a) }, b, START, T)).toBe('closed');
            // split: 2 takes in a's session, 1 in b's later session
            const split = { [a]: stateOf(a, [{ d: 0 }, { d: 0, m: 5 }]), [b]: stateOf(b, [{ d: 1 }]) };
            expect(itemPassIn(split, b, START, T).target, `split ${a} + ${b}`).toBe(true);
            pairs++;
          }
        }
        // a member of another key never shares (another key is related, not identical) — unless that key's id is in the group
        const other = fill(tpls[0], k + 1);
        if (!ids.includes(other)) expect(itemPassIn({ [ids[0]]: passed(ids[0]) }, other, START, T).target).toBe(false);
      }
    }
    expect(pairs).toBeGreaterThan(2000);
    expect(kinds.size).toBeGreaterThan(60);
  });
});
