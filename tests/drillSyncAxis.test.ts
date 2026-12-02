// SM §4.8 phase 2b / PM §3.2a, §3.3: the `ax:` rows travel between devices through the drill sync. Two simulated devices
// (each its own ProgressStore and sync bookkeeping) against a server like 20261212000000 converge; no level falls; the
// rows stay under 24 KB; a row over it is refused with a logged error, never dropped.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  axisReaders, axisStoreRow, cleanAxisRow, compactRoundRow, earRoundRow, earTrialRows, levelUpRow, mergeAxisRows, normalizeAxisRows, parseTrialRowId, stableJson, type AxisRow,
} from '../src/storage/axisRows';
import { earTrialId, newRound, abandonRound, answerRound, resumeRound, roundView, roundRowId, earLevelOf, type EarRound, type EarTrial } from '../src/engine/earLevel';
import { AX_ROW_MAX_BYTES } from '../src/storage/testRows';
import { ProgressStore } from '../src/storage/progress';
import { memoryKV } from '../src/storage/kv';
import type { LevelUp } from '../src/engine/progressModel';

const mem: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem[k] ?? null,
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};

const H = 3_600_000;
const D = 24 * H;
const T0 = Date.parse('2026-11-01T08:00:00Z');

const trial = (dev: string, ts: number, ex = 'intervals-asc:2', o: Partial<EarTrial> = {}): EarTrial => ({
  id: earTrialId(dev, ts, ex), area: 'melody', t: 2, ex, k: 4, s: 1, v: 1, aided: false, twoChoice: false, inRound: true, roundAnswer: false, cold: true, ch: 'ear-fresh', ts, deviceId: dev, ...o,
});
const up = (id: string, area: string, to: number, at: string) => ({ id, course: 'keys', area, from: to - 1, to, at, day: at.slice(0, 10) }) as unknown as LevelUp;

/** A server like 20261212000000 (+ the paged get of 20261213000000): rows with updated_at; a put on an unseen row is refused. */
function server() {
  const rows = new Map<string, { state: unknown; at: string }>();
  let clock = Date.parse('2026-12-01T09:00:00Z');
  let puts = 0;
  const fn = async (name: string, args: Record<string, unknown>) => {
    if (name === 'toneturn_drill_items_get') {
      const since = (args.p_since as string | null) ?? '';
      const after = (args.p_after as string | null) ?? null;
      const lim = (args.p_limit as number) ?? 500;
      return [...rows]
        .map(([id, r]) => ({ item_id: id, state: JSON.parse(JSON.stringify(r.state)), updated_at: r.at }))
        .filter((r) => r.updated_at > since || (r.updated_at === since && after !== null && r.item_id > after))
        .sort((a, b) => (a.updated_at < b.updated_at ? -1 : a.updated_at > b.updated_at ? 1 : a.item_id < b.item_id ? -1 : 1))
        .slice(0, lim);
    }
    const out: { item_id: string; updated_at: string }[] = [];
    for (const x of args.p_items as { id: string; state: unknown; base: string | null }[]) {
      expect(JSON.stringify(x.state).length).toBeLessThanOrEqual(32_768);
      const cur = rows.get(x.id);
      if (cur && !(x.base && cur.at <= x.base)) continue;
      clock += 1000;
      puts++;
      const at = new Date(clock).toISOString();
      rows.set(x.id, { state: JSON.parse(JSON.stringify(x.state)), at });
      out.push({ item_id: x.id, updated_at: at });
    }
    return out;
  };
  return { rows, fn, puts: () => puts };
}

type SyncMod = typeof import('../src/cloud/drillSync');
/** A device: its own store and its own sync bookkeeping (swapped into the shared localStorage while it runs). */
function device() {
  let ls: Record<string, string> = {};
  const store = new ProgressStore(memoryKV());
  const run = async <T,>(f: () => Promise<T>): Promise<T> => {
    for (const k of Object.keys(mem)) delete mem[k];
    Object.assign(mem, ls);
    try {
      return await f();
    } finally {
      ls = { ...mem };
    }
  };
  return {
    store,
    write: (rows: Record<string, AxisRow>) => run(() => store.recordAxisRows(rows)),
    rows: async () => (await store.loadProgress()).axisRows ?? {},
    sync: (S: SyncMod) =>
      run(() =>
        S.drillSync({
          epoch: 'E',
          userId: 'u',
          items: async () => (await store.loadProgress()).drillItems ?? {},
          merge: async (remote) => {
            const r = await store.mergeDrillItems(remote);
            return { items: r.progress.drillItems ?? {}, changed: r.changed };
          },
          axis: {
            rows: async () => (await store.loadProgress()).axisRows ?? {},
            merge: async (remote) => {
              const r = await store.mergeAxisRowsRemote(remote);
              return { rows: r.progress.axisRows ?? {}, changed: r.changed };
            },
          },
        }),
      ),
    dirty: () => run(async () => Object.keys((await import('../src/storage/drillDirty')).drillDirty())),
  };
}

describe('ax: rows between two devices (SM-PASS-2)', () => {
  beforeEach(() => {
    for (const k of Object.keys(mem)) delete mem[k];
  });
  afterEach(async () => (await import('../src/cloud/drillSync')).setDrillSyncBackend(null));

  it('disjoint and overlapping rows converge to the union; no high-water or level falls; no ping-pong', async () => {
    const S = await import('../src/cloud/drillSync');
    const srv = server();
    S.setDrillSyncBackend(srv.fn);
    const A = device();
    const B = device();
    await A.write({
      ...axisStoreRow('keys', { rankHW: { tech: 3 }, shownHW: { tech: 3 }, barHW: { tech: { next: 4, into: 0.2 } }, courseHW: { l: 2, nLast: 10 } }),
      ...levelUpRow('keys', [up('a1', 'tech', 3, '2026-11-20T10:00:00Z')]),
      ...earTrialRows([trial('devA', T0), trial('devA', T0 + 60_000)]),
    });
    await B.write({
      ...axisStoreRow('keys', { rankHW: { tech: 2, improv: 4 }, shownHW: { improv: 4 }, barHW: { tech: { next: 4, into: 0.7 } }, courseHW: { l: 1, nLast: 30 } }),
      ...levelUpRow('keys', [up('b1', 'improv', 4, '2026-11-21T10:00:00Z')]),
      ...earTrialRows([trial('devB', T0 + 5 * D)]),
    });
    for (const d of [A, B, A]) expect(await d.sync(S)).toBe(true);
    const ra = await A.rows();
    const rb = await B.rows();
    expect(stableJson(ra)).toBe(stableJson(rb));
    const r = axisReaders(ra);
    expect([r.rankHW('keys', 'tech'), r.rankHW('keys', 'improv'), r.shownHW('keys', 'tech'), r.shownHW('keys', 'improv')]).toEqual([3, 4, 3, 4]);
    expect(r.barHW('keys', 'tech')).toEqual({ next: 4, into: 0.7 });
    expect(r.courseHW('keys')).toEqual({ l: 2, nLast: 10 });
    expect(r.levelUps('keys').map((x) => x.id).sort()).toEqual(['a1', 'b1']);
    expect(r.trials('melody')).toHaveLength(3);
    // the server holds the same rows as the devices
    for (const [id, row] of Object.entries(ra)) expect(stableJson(srv.rows.get(id)!.state)).toBe(stableJson(row));
    // a stale write on one device (a lower high-water) never lowers the merged one
    await B.write(axisStoreRow('keys', { rankHW: { tech: 1 } }));
    await B.sync(S);
    await A.sync(S);
    expect(axisReaders(await A.rows()).rankHW('keys', 'tech')).toBe(3);
    // nothing new: repeated syncs write nothing
    const n = srv.puts();
    for (const d of [A, B, A, B]) expect(await d.sync(S)).toBe(true);
    expect(srv.puts()).toBe(n);
    expect(await A.dirty()).toEqual([]);
    expect(await B.dirty()).toEqual([]);
  });

  it('both push orders give the same rows (order-free)', async () => {
    const S = await import('../src/cloud/drillSync');
    const results: string[] = [];
    for (const order of [0, 1]) {
      for (const k of Object.keys(mem)) delete mem[k];
      const srv = server();
      S.setDrillSyncBackend(srv.fn);
      const A = device();
      const B = device();
      await A.write({ ...axisStoreRow('ear', { shownHW: { melody: 2 } }), ...earTrialRows([trial('devA', T0), trial('devA', T0 + H)]) });
      await B.write({ ...axisStoreRow('ear', { shownHW: { melody: 3, harmony: 1 } }), ...earTrialRows([trial('devB', T0 + 2 * H)]) });
      const [x, y] = order ? [B, A] : [A, B];
      await x.sync(S);
      await y.sync(S);
      await x.sync(S);
      results.push(stableJson(await A.rows()), stableJson(await B.rows()));
    }
    expect(new Set(results).size).toBe(1);
  });

  it('markCold is recomputed over both devices: two offline devices cannot each bank 5 cold trials', async () => {
    const S = await import('../src/cloud/drillSync');
    S.setDrillSyncBackend(server().fn);
    const A = device();
    const B = device();
    await A.write(earTrialRows(Array.from({ length: 5 }, (_, i) => trial('devA', T0 + i * 60_000))));
    await B.write(earTrialRows(Array.from({ length: 5 }, (_, i) => trial('devB', T0 + 30_000 + i * 60_000))));
    expect(axisReaders(await A.rows()).trials().filter((x) => x.cold)).toHaveLength(5);
    await A.sync(S);
    await B.sync(S);
    await A.sync(S);
    for (const d of [A, B]) {
      const xs = axisReaders(await d.rows()).trials();
      expect(xs).toHaveLength(10);
      expect(xs.filter((x) => x.cold)).toHaveLength(5);
    }
  });

  it('device-bound resume: B sees A abandoned round as closed and cannot resume it; A still can', async () => {
    const S = await import('../src/cloud/drillSync');
    S.setDrillSyncBackend(server().fn);
    const A = device();
    const B = device();
    let r: EarRound = newRound({ area: 'melody', t: 2, deviceId: 'devA', startedAt: T0, localDay: '2026-11-01', retry: false });
    for (let i = 0; i < 4; i++) r = answerRound(r, { k: 4, correct: true }, T0 + i * 1000);
    r = abandonRound(r, T0 + 5000);
    expect(r.status).toBe('abandoned');
    await A.write(earRoundRow('melody', [r]));
    await A.sync(S);
    await B.sync(S);
    const onB = axisReaders(await B.rows()).rounds('melody');
    expect(onB).toHaveLength(1);
    expect(resumeRound(onB[0], 'devB')).toBeNull();
    expect(roundView(onB, 'melody', 2, 'devB').own).toBeNull();
    expect(roundView(onB, 'melody', 2, 'devB').k).toBe(1);
    const onA = axisReaders(await A.rows()).rounds('melody');
    expect(resumeRound(onA[0], 'devA')?.status).toBe('open');
    // a pass shown on A survives B's closed view, and the level never falls on either device
    const passed: EarRound = { ...resumeRound(onA[0], 'devA')!, status: 'passed', shown: true, closedAt: T0 + D };
    await A.write(earRoundRow('melody', [passed]));
    await A.sync(S);
    await B.sync(S);
    for (const d of [A, B]) expect(earLevelOf(axisReaders(await d.rows()).rounds('melody'), 'melody')).toBe(2);
  });
});

describe('ax: row sizes, retention and compaction', () => {
  const NOW = T0 + 2 * 365 * D;

  it('pm-ear-trial-shard: a 30 000-trial history stays ≤ 24 KB per row, 400 per exercise kept, ids parse', () => {
    const exs = ['intervals-asc:2', 'intervals-desc:2', 'triads:2', 'scale-degrees:2', 'melodic-dictation:2'];
    const xs = Array.from({ length: 30_000 }, (_, i) => trial(`dev-${i % 3}-a1b2c3d4`, T0 + i * 7 * 60_000, exs[i % exs.length]));
    const rows = normalizeAxisRows(earTrialRows(xs), NOW);
    const ids = Object.keys(rows);
    expect(ids.length).toBeGreaterThan(1);
    for (const id of ids) {
      expect(parseTrialRowId(id)).toMatchObject({ area: 'melody', t: 2 });
      expect(JSON.stringify(rows[id]).length).toBeLessThanOrEqual(AX_ROW_MAX_BYTES);
    }
    const kept = axisReaders(rows).trials();
    expect(kept).toHaveLength(exs.length * 400);
    for (const ex of exs) expect(kept.filter((x) => x.ex === ex)).toHaveLength(400);
    // idempotent; the same union in another shape gives the same rows
    expect(stableJson(normalizeAxisRows(rows, NOW))).toBe(stableJson(rows));
    const half = normalizeAxisRows(earTrialRows(xs.slice(0, 15_000)), NOW);
    const rest = normalizeAxisRows(earTrialRows(xs.slice(15_000)), NOW);
    expect(stableJson(normalizeAxisRows(mergeAxisRows(half, rest), NOW))).toBe(stableJson(normalizeAxisRows(mergeAxisRows(rest, half), NOW)));
    expect(stableJson(normalizeAxisRows(mergeAxisRows(half, rest), NOW))).toBe(stableJson(rows));
  });

  it('retention keeps every trial since the last failed round (the freshness boundary)', () => {
    const xs = Array.from({ length: 900 }, (_, i) => trial('devA', T0 + i * H));
    const fail: EarRound = { ...newRound({ area: 'melody', t: 2, deviceId: 'devA', startedAt: T0 + 100 * H, localDay: '2026-11-05', retry: false }), status: 'failed', llr: -2, closedAt: T0 + 100 * H };
    const rows = normalizeAxisRows({ ...earTrialRows(xs), ...earRoundRow('melody', [fail]) }, T0 + 1000 * H);
    expect(axisReaders(rows).trials()).toHaveLength(799);
  });

  it('a round folded into a summary on one device is not counted twice when the other still holds it', () => {
    const old: EarRound = { ...newRound({ area: 'melody', t: 2, deviceId: 'devB', startedAt: T0, localDay: '2026-11-01', retry: false }), status: 'failed', llr: -3, answered: 12, closedAt: T0 + H };
    const raw = earRoundRow('melody', [old]);
    const compacted = { [roundRowId('melody')]: compactRoundRow(raw[roundRowId('melody')] as Extract<AxisRow, { kind: 'rounds' }>, T0 + 400 * D) };
    expect(axisReaders(compacted).rounds()).toHaveLength(0);
    for (const m of [mergeAxisRows(raw, compacted)!, mergeAxisRows(compacted, raw)!]) {
      const r = axisReaders(m);
      const sum = r.summaries().find((s) => s.area === 'melody' && s.t === 2);
      expect(roundView(r.rounds('melody'), 'melody', 2, 'devA', sum).k).toBe(1);
      expect(stableJson(normalizeAxisRows(m, T0 + 400 * D))).toBe(stableJson(compacted));
    }
  });

  it('a pulled row is cleaned to its known fields (an older build that took it for a drill item)', () => {
    const mangled = { kind: 'store', rankHW: { tech: 3, bad: 'x' }, cleanBpm: 0, takes: 0, history: [], itemId: 'ax:keys:store' };
    expect(cleanAxisRow(mangled)).toEqual({ kind: 'store', rankHW: { tech: 3 } });
    expect(cleanAxisRow({ kind: 'nope' })).toBeNull();
    expect(cleanAxisRow({ kind: 'trials', trials: [{ id: 1 }, trial('d', T0)] })).toMatchObject({ kind: 'trials', trials: [{ deviceId: 'd' }] });
  });
});

describe('the push and the store', () => {
  beforeEach(() => {
    for (const k of Object.keys(mem)) delete mem[k];
  });
  afterEach(async () => (await import('../src/cloud/drillSync')).setDrillSyncBackend(null));

  it('a row over 24 KB is refused with a logged error, never sent and never dropped', async () => {
    const S = await import('../src/cloud/drillSync');
    const srv = server();
    S.setDrillSyncBackend(srv.fn);
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const A = device();
    const passes = Object.fromEntries(Array.from({ length: 400 }, (_, i) => [`axis-${i}`, [{ exerciseId: `ex-${i}-${'x'.repeat(40)}`, tier: 3, key: 0, at: '2026-11-01T00:00:00Z', src: 'take' }]]));
    await A.write({ ...axisStoreRow('keys', { passes } as never), ...axisStoreRow('ear', { shownHW: { melody: 1 } }) });
    expect(JSON.stringify((await A.rows())['ax:keys:store']).length).toBeGreaterThan(AX_ROW_MAX_BYTES);
    expect(await A.sync(S)).toBe(true);
    expect(srv.rows.has('ax:keys:store')).toBe(false);
    expect(srv.rows.has('ax:ear:store')).toBe(true);
    expect(err).toHaveBeenCalled();
    expect(S.axisSyncRefusals().some((r) => r.id === 'ax:keys:store')).toBe(true);
    expect((await A.rows())['ax:keys:store']).toBeDefined();
    err.mockRestore();
  });

  it('every local writer marks its changed rows; a pulled merge does not, and lifts strays out of the drill items', async () => {
    const D0 = await import('../src/storage/drillDirty');
    const store = new ProgressStore(memoryKV());
    await store.recordAxisRows(axisStoreRow('keys', { rankHW: { tech: 1 } }));
    expect(Object.keys(D0.drillDirty())).toEqual(['ax:keys:store']);
    await store.updateProgress((p) => ({ ...p, axisRows: { ...(p.axisRows ?? {}), 'ax:all:ticked:8:1': { kind: 'days', days: { k: 20261201 } } } }));
    expect(Object.keys(D0.drillDirty()).sort()).toEqual(['ax:all:ticked:8:1', 'ax:keys:store']);
    D0.clearDrillDirty(D0.drillDirty());
    await store.updateProgress((p) => ({ ...p, drillItems: { 'ax:ear:store': { kind: 'store' } as never } }));
    const r = await store.mergeAxisRowsRemote(axisStoreRow('keys', { rankHW: { tech: 4 } }));
    expect(r.changed).toEqual(['ax:keys:store']);
    expect(Object.keys(D0.drillDirty())).toEqual([]);
    expect(r.progress.drillItems).toEqual({});
    expect(axisReaders(r.progress.axisRows).rankHW('keys', 'tech')).toBe(4);
  });

  it('without the axis option, pulled ax: rows never become drill items', async () => {
    const S = await import('../src/cloud/drillSync');
    S.setDrillSyncBackend(async (fn) => (fn === 'toneturn_drill_items_get' ? [{ item_id: 'ax:keys:store', state: { kind: 'store', rankHW: { tech: 2 } }, updated_at: '2026-12-01T09:00:00Z' }] : []));
    let got: unknown[] = [];
    await S.pullDrillItems('E', 'E|u', async (remote) => ((got = remote), { items: {}, changed: [] }));
    expect(got).toEqual([]);
  });
});
