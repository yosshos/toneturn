// SPEC-REPERTOIRE-READING P5 (§3.1, §3.3, §3.5): the tempo factor in the Sight-reading rank, the secondary pool (a
// piece's first read after "Read it first"), and the one-role rule for piece reads.
import { describe, expect, it } from 'vitest';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { defaultChannel } from '../src/engine/drills/channel';
import { generate } from '../src/engine/drills/generate';
import { familyById, levelKeys } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { readingPassRecords, type ReadingAttempt } from '../src/engine/measure/readingRank';
import { creditedReadingTier, npsRef, readFactsOf } from '../src/engine/measure/readingTier';
import { pieceReadAttempts } from '../src/engine/measure/readingPool';
import { mergePassRecords, type AxisPass } from '../src/engine/axisRank';
import { readingArea } from '../src/engine/progressView';
import { initPlan, type PlanState } from '../src/engine/piece/coach';
import { heardOnMeet, heardPassage, initFlow, listenCostsRead, meet, recordPre } from '../src/engine/piece/stages';
import { mergeStoredPiece } from '../src/engine/piece/pieceMerge';
import { pieceReadTakes, pieceTakes } from '../src/engine/takes/read';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';
import type { StoredPiece } from '../src/storage/pieceStore';

const iso = (day: number, h = 10) => new Date(Date.UTC(2026, 11, 1 + day, h, 0, 0)).toISOString();
const clean = (bpm: number): TakeMetrics => ({ verdict: 'clean', bpm, nps: 4, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;

/** n salted piano excerpts of a reading level, read once each at `speed` × the start tempo (with the read facts). */
function readAt(items: Record<string, ItemState>, level: number, n: number, perDay: number, speed: number, day0 = 0, salt = 0): Drill[] {
  const lv = familyById('k-read')!.levels[level];
  const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
  const out: Drill[] = [];
  for (let i = 0; i < n; i++) {
    const spec = lv.specs[i % lv.specs.length];
    const d = generate({ ...spec, key: keys[i % keys.length], option: (spec.option ?? 0) + 2 * (50 + i + 100 * level + salt) });
    const bpm = Math.round(d.startBpm * speed);
    const st = items[d.itemId] ?? newItem(d);
    items[d.itemId] = applyTake(st, clean(bpm), bpm, iso(day0 + Math.floor(i / perDay), 9 + (i % perDay)), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]), read: readFactsOf(d, 'piano') }).state;
    out.push(d);
  }
  return out;
}

describe('the first page-sight take stores the excerpt tier and the credited R (ladder.ts)', () => {
  it('set once, on the first fresh take; R at the reference speed is the tier, half the speed one tier less', () => {
    const items: Record<string, ItemState> = {};
    const [d] = readAt(items, 4, 1, 1, 1);
    const ch = items[d.itemId].channels!['page-sight']!;
    const f = readFactsOf(d, 'piano');
    expect(ch.tr).toBe(f.tier);
    expect(ch.r0).toBeCloseTo(creditedReadingTier(f.tier, (d.startBpm * f.npb) / 60, true), 5);
    // a second take of the same excerpt: prepared, the first take's facts stay
    items[d.itemId] = applyTake(items[d.itemId], clean(200), 200, iso(1), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]), read: f }).state;
    expect(items[d.itemId].channels!['page-sight']!.r0).toBe(ch.r0);
    const ref = npsRef(f.tier, 'piano');
    expect(creditedReadingTier(f.tier, ref, true)).toBe(f.tier);
    expect(creditedReadingTier(f.tier, ref / 2, true)).toBeCloseTo(Math.max(0, f.tier - 1), 5);
  });
});

const att = (i: number, R: number | undefined, clean = true): ReadingAttempt => ({ itemId: `k-read:x:0:R:op${i}`, pattern: `k-read:x:R:op${i}`, family: 'k-read', key: 0, at: iso(Math.floor(i / 3), 9 + (i % 3)), day: '', clean, bpm: 80, ...(R !== undefined ? { R } : {}) });

describe('§3.3 the tempo factor in the pass records (readingPassRecords)', () => {
  const lv = () => ({ levelId: 'read:k-read-5', tier: 4, keyed: false });
  it('attempts read at the tier pass the level at the tier', () => {
    const p = readingPassRecords(Array.from({ length: 9 }, (_, i) => att(i, 4)), lv);
    expect(p.map((x) => x.tier)).toEqual([4]);
  });
  it('a slow reader (R one tier lower) passes the same level one tier lower; never above the attempts', () => {
    const p = readingPassRecords(Array.from({ length: 9 }, (_, i) => att(i, 3.2)), lv);
    expect(p.map((x) => x.tier)).toEqual([3]);
  });
  it('an attempt from before P5 (no R) counts at its level tier (P0 rule)', () => {
    const p = readingPassRecords(Array.from({ length: 9 }, (_, i) => att(i, undefined)), lv);
    expect(p.map((x) => x.tier)).toEqual([4]);
  });
  it('mixed speeds: the level passes at the highest t whose attempts with R ≥ t pass', () => {
    const xs = [...Array.from({ length: 6 }, (_, i) => att(i, 4)), ...Array.from({ length: 6 }, (_, i) => att(i + 6, 2.5))];
    const p = readingPassRecords(xs, lv);
    expect(p.map((x) => x.tier)).toEqual([2]);
  });
  it('a pool attempt group records one exercise per tier (`pool-<t>`)', () => {
    const p = readingPassRecords(Array.from({ length: 9 }, (_, i) => att(i, 3)), () => ({ levelId: 'read:pool', tier: 0, keyed: false, pool: true }));
    expect(p.map((x) => x.exerciseId)).toEqual(['read:pool-3']);
  });
  it('the sticky store keeps the higher tier of a reading record (high-water), else the earliest', () => {
    const a: AxisPass = { exerciseId: 'read:k-read-5', tier: 3, key: null, at: 1 };
    const b: AxisPass = { exerciseId: 'read:k-read-5', tier: 4, key: null, at: 2 };
    expect(mergePassRecords([a], [b])).toEqual([b]);
    expect(mergePassRecords([b], [a])).toEqual([b]);
    const c: AxisPass = { exerciseId: 'k-tech-1', tier: 4, key: 0, at: 2 };
    const d: AxisPass = { exerciseId: 'k-tech-1', tier: 4, key: 0, at: 1 };
    expect(mergePassRecords([c], [d])).toEqual([d]);
  });
});

describe('§3.3 the Sight-reading area through the one engine with the tempo factor', () => {
  it('the same excerpts read at the reference speed rank at least as high as read at a quarter of it', () => {
    const fast: Record<string, ItemState> = {};
    const slow: Record<string, ItemState> = {};
    for (const [items, sp] of [[fast, 1], [slow, 0.25]] as const) {
      readAt(items, 4, 9, 3, sp);
      readAt(items, 5, 9, 3, sp, 3);
      readAt(items, 8, 9, 3, sp, 6);
    }
    const f = readingArea('keys', { items: fast })!;
    const s = readingArea('keys', { items: slow })!;
    const tiersOf = (r: typeof f) => (r.persist?.passes ?? []).map((p) => p.tier).sort();
    const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
    expect(sum(tiersOf(f))).toBeGreaterThan(sum(tiersOf(s)));
    // rr-no-zero: the slow reader still has every pass (at lower tiers), never a lost attempt
    expect(s.persist?.passes.length).toBe(f.persist?.passes.length);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// "Read it first" (§3.1 forfeits, §3.5): a piece's first read-through feeds Reading, never Repertoire

const piece = () => pdToPiece(pdPiece('minuet-g')!, 'en');

function firstProbe(read: boolean, heard: boolean): PlanState {
  const p = piece();
  let flow = initFlow(p, initPlan(p, { target: 112 }, 'd1'));
  if (heard) flow = heardOnMeet(flow);
  flow = meet(flow, read);
  const plan = initPlan(p, { target: 112 }, 'd1');
  const c = plan.chunks.find((x) => x.id === plan.order[0])!;
  return recordPre(plan, flow, c.id, 'probe', { acc: 0.9, stopped: false, bpm: null }, { read: { tier: 3, at: iso(0) } }).plan;
}

describe('"Read it first": the probe of each passage is one fresh reading attempt (untimed: R = tier − 2)', () => {
  it('read first, nothing heard: one read with R = tier − 2, clean at notes ≥ 85 % with no stop; never in the log', () => {
    const pl = firstProbe(true, false);
    expect(pl.reads).toHaveLength(1);
    expect(pl.reads![0].R).toBe(1);
    expect(pl.reads![0].clean).toBe(true);
    // rr-one-role: the read is not a Repertoire take (the plan log stays empty)
    expect(pl.log).toHaveLength(0);
  });
  it('a listen first (or a plan met before P5) keeps no read', () => {
    expect(firstProbe(true, true).reads ?? []).toHaveLength(0);
    expect(firstProbe(false, false).reads ?? []).toHaveLength(0);
  });
  it('a second probe of the same bars never adds a read', () => {
    const p = piece();
    const plan0 = initPlan(p, { target: 112 }, 'd1');
    const flow = meet(initFlow(p, plan0), true);
    const c = plan0.chunks.find((x) => x.id === plan0.order[0])!;
    const a = recordPre(plan0, flow, c.id, 'probe', { acc: 0.6, stopped: true }, { read: { tier: 3, at: iso(0) } });
    const b = recordPre(a.plan, a.flow, c.id, 'probe', { acc: 1, stopped: false }, { read: { tier: 3, at: iso(0, 11) } });
    expect(b.plan.reads).toHaveLength(1);
    expect(b.plan.reads![0].clean).toBe(false);
  });
  it('the reads reach the take read model as page-sight takes and the Sight-reading pool; a merge keeps both copies’ reads', () => {
    const pl = firstProbe(true, false);
    const sp = { id: 'p1', libId: undefined, instrument: undefined, plan: pl } as unknown as StoredPiece;
    const t = pieceReadTakes([sp]);
    expect(t).toHaveLength(1);
    expect(t[0].channel).toBe('page-sight');
    expect(t[0].R).toBe(1);
    expect(pieceTakes([sp]).filter((x) => x.channel === 'page-sight')).toHaveLength(1);
    const a = pieceReadAttempts('keys', [sp]);
    expect(a).toHaveLength(1);
    expect(a[0].family).toBe('piece');
    const other = { ...sp, plan: { ...pl, reads: [{ ...pl.reads![0], from: 4, to: 7, at: iso(1) }] } } as StoredPiece;
    const m = mergeStoredPiece(sp, other);
    expect(m.plan.reads).toHaveLength(2);
  });
  it('enough clean first reads pass the pool exercise at their R tier', () => {
    const reads = Array.from({ length: 9 }, (_, i) => ({ at: iso(Math.floor(i / 3), 9 + (i % 3)), from: i * 4, to: i * 4 + 3, acc: 0.95, clean: true, tier: 4, R: 2 }));
    const sp = { id: 'p1', plan: { ...initPlan(piece(), { target: 112 }, 'd1'), reads } } as unknown as StoredPiece;
    const r = readingArea('keys', { items: {}, pieces: [sp as never] })!;
    expect(r.persist?.passes.map((p) => p.exerciseId)).toEqual(['read:pool-2']);
  });
});

// 2026-12-10: Listen between takes (the take screen) plays the next take's passage. Before that passage's first
// read-through it really forfeits the passage's reading credit (§3.1 "a demo or listen of the same notes before the take");
// after it, listening is free. The reading score and evidence are as if the listened passage had never been read.
describe('Listen before a passage’s first read-through: that passage never counts for reading', () => {
  const run = (listenFirst: boolean) => {
    const p = piece();
    let plan = initPlan(p, { target: 112 }, 'd1');
    let flow = meet(initFlow(p, plan), true);
    const reads: string[] = [];
    const notes: boolean[] = [];
    plan.order.slice(0, 4).forEach((id, i) => {
      const c = plan.chunks.find((x) => x.id === id)!;
      notes.push(listenCostsRead(plan, flow, c.from, c.to));
      // the second passage: Listen pressed on its take screen before its read-through
      if (listenFirst && i === 1) flow = heardPassage(plan, flow, c.from, c.to);
      const r = recordPre(plan, flow, c.id, 'probe', { acc: 0.95, stopped: false, bpm: null }, { read: { tier: 4, at: iso(Math.floor(i / 2), 9 + i) } });
      plan = r.plan;
      flow = r.flow;
      reads.push(`${c.from}-${c.to}`);
      // after its first read-through the note is gone and listening is free
      expect(listenCostsRead(plan, flow, c.from, c.to)).toBe(listenFirst && i === 1 ? true : false);
    });
    return { plan, flow, reads, notes, second: plan.chunks.find((x) => x.id === plan.order[1])! };
  };
  it('the listened passage adds no read; the others do; the note shows before each first read-through', () => {
    const a = run(false);
    const b = run(true);
    expect(a.notes).toEqual([true, true, true, true]);
    expect(a.plan.reads).toHaveLength(4);
    expect(b.plan.reads).toHaveLength(3);
    expect(b.plan.reads!.some((x) => x.from === b.second.from)).toBe(false);
    // listening after the first read-through changes nothing
    const again = heardPassage(a.plan, a.flow, a.second.from, a.second.to);
    expect(again).toBe(a.flow);
  });
  it('reading evidence and score: as if that passage had never been read', () => {
    const b = run(true);
    const without = { ...b.plan, reads: (run(false).plan.reads ?? []).filter((x) => x.from !== b.second.from) };
    const sp = (pl: PlanState) => ({ id: 'p1', plan: pl }) as unknown as StoredPiece;
    const strip = (t: ReturnType<typeof pieceReadTakes>) => t.map((x) => `${x.part} ${x.verdict} R${x.R}`);
    expect(strip(pieceReadTakes([sp(b.plan)]))).toEqual(strip(pieceReadTakes([sp(without)])));
    expect(pieceReadAttempts('keys', [sp(b.plan)]).length).toBe(pieceReadAttempts('keys', [sp(without)]).length);
    const ra = readingArea('keys', { items: {}, pieces: [sp(b.plan) as never] });
    const rb = readingArea('keys', { items: {}, pieces: [sp(without) as never] });
    expect(JSON.stringify(ra)).toBe(JSON.stringify(rb));
  });
});

describe('library excerpts in the pool (§3.1 source 2) and the seen-material rule (§3.5)', () => {
  it('a library excerpt item is a pool attempt with its stored R', () => {
    const items: Record<string, ItemState> = {};
    const reads = Array.from({ length: 9 }, (_, i) => `k-read:lib:0:RL:piece-${i}:0-3`);
    reads.forEach((id, i) => {
      items[id] = { itemId: id, family: 'k-read', key: 0, takes: 1, channels: { 'page-sight': { n: 1, clean: 1, best: 80, t0: iso(Math.floor(i / 3), 9 + (i % 3)), c0: true, b0: 80, tr: 5, r0: 4.4 } } } as unknown as ItemState;
    });
    const r = readingArea('keys', { items })!;
    expect(r.persist?.passes.map((p) => p.exerciseId)).toEqual(['read:pool-4']);
  });
  it('bars first read as a library excerpt are not fresh again when the piece is opened', () => {
    const before = [{ itemId: 'k-read:lib:0:RL:minuet-lib:0-3', at: iso(0) }];
    const plan = { ...initPlan(piece(), { target: 112 }, 'd1'), reads: [{ at: iso(2), from: 0, to: 3, acc: 1, clean: true, tier: 3, R: 1 }, { at: iso(2, 11), from: 4, to: 7, acc: 1, clean: true, tier: 3, R: 1 }] };
    const sp = { id: 'x', libId: 'minuet-lib', plan } as unknown as StoredPiece;
    const a = pieceReadAttempts('keys', [sp], before);
    expect(a.map((x) => x.itemId)).toEqual(['piece:lib:minuet-lib:4-7']);
  });
});
