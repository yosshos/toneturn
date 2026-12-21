// SKILLS-FIX §1.2 / §1.3 (chunk K5, re-applied 2026-12-14): the pure round planner. rf-compose-same, rf-order, rf-supply, rf-kind-route, and
// the planner's eligibility checked against promote() itself (served ⇔ the served round, played clean now, promotes).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { ItemState, Verdict } from '../src/engine/drills/types';
import { composeColdRound, validComposition, type ColdCand, type ColdRoundOpts } from '../src/engine/areaRound';
import { closedRecords, recordTries, roundKindOf, roundPasses, roundRid, type RoundRecord } from '../src/engine/promotion';
import { courseAreas, type AreaRow, type RoundPoolCand } from '../src/engine/progressView';
import { runPlayed, runStart, runStep, startRun } from '../src/engine/roundRun';
import { nextRound, roundQueue, ROUND2_MIN, type RoundCand, type RoundCtx, type RoundItem, type SessionRounds } from '../src/engine/roundPlan';
import { COLD_GAP_MS, sessionsOf } from '../src/engine/measure/sessionsAdapter';
import { keySet } from '../src/engine/practice/keySets';
import { roundTierOfSalt } from '../src/engine/practice/freshRound';
import { PIANO_ITEMS, PIANO_ROUNDS, roundStore } from './pmFixtures';

const H = 3600_000;
const DAY = 24 * H;
const T0 = Date.parse('2026-11-25T10:00:00Z');

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ctxOf = (over: Partial<RoundCtx> = {}): RoundCtx => ({
  course: 'keys', items: PIANO_ITEMS, sessions: [], now: T0, route: {}, deviceId: 'dev', claimed: new Set(), ...over,
});
const sess = (over: Partial<SessionRounds> = {}): SessionRounds => ({ records: [], deferred: new Set(), minutes: 20, ...over });

/** The record the round runner (K6) would write for a served round, every counted take with this verdict. */
function recordOf(c: RoundCand, verdicts: readonly Verdict[], at: number): RoundRecord {
  const takes = c.items.map((it, i) => {
    const d = it as Extract<RoundItem, { kind: 'drill' }>;
    return { exerciseId: d.exerciseId, key: d.key, tier: d.tier, at: at + i * 60_000, verdict: verdicts[i] };
  });
  const status = roundPasses(c.kind, takes) ? 'passed' : 'failed';
  return { id: roundRid('dev', c.course, c.area, at), course: c.course, area: c.area, t: c.t, kind: c.kind, deviceId: 'dev', startedAt: at, status, retry: false, shown: false, v: 1, items: takes.map((x) => x.exerciseId), takes };
}

/** The items after the round runner's counted takes (a cold entry carrying the round id, the item's last take). */
function itemsAfter(items: Record<string, ItemState>, c: RoundCand, rec: RoundRecord): Record<string, ItemState> {
  const out = { ...items };
  c.items.forEach((it, i) => {
    const d = it as Extract<RoundItem, { kind: 'drill' }>;
    const st = out[d.itemId];
    const at = new Date(rec.takes[i].at!).toISOString();
    const v = rec.takes[i].verdict;
    out[d.itemId] = { ...st, last: at, cold: [...(st?.cold ?? []), { at, bpm: d.bpm, clean: v === 'clean', gap: 2 * DAY, v, rid: rec.id }] } as ItemState;
  });
  return out;
}

const tech = (items: Record<string, ItemState>, recs: readonly RoundRecord[], now: number) => courseAreas('keys', { items, axis: roundStore(recs), now }).find((a) => a.area === 'technique')!;

describe('rf-compose-same (§1.3, §1.6): what the planner serves is what the reader counts', () => {
  it('PIANO_ITEMS: the served Technique round, played clean, gives one passing try (Level 2); with 2 not, one failing try', () => {
    const row = tech(PIANO_ITEMS, [], T0);
    expect(row.round).toMatchObject({ tier: 2, countsNow: true });
    const c = nextRound([row], ctxOf(), sess())!;
    expect(c).toMatchObject({ area: 'technique', t: 2, kind: 'cold-takes' });
    expect(c.items).toHaveLength(3);
    const clean = recordOf(c, ['clean', 'clean', 'clean'], T0);
    const up = tech(itemsAfter(PIANO_ITEMS, c, clean), [clean], T0 + H);
    expect(up.level).toBe(2);
    expect(up.round).toBeUndefined();
    const dirty = recordOf(c, ['not', 'clean', 'not'], T0);
    const down = tech(itemsAfter(PIANO_ITEMS, c, dirty), [dirty], T0 + H);
    expect(down.level).toBe(0);
    expect(down.round).toMatchObject({ tier: 2, countsNow: false });
    expect(down.round!.retryIn).toBeGreaterThan(0);
  });

  it('mixed sessions: other cold takes of passed exercises in the same session never change the round verdict', () => {
    const row = tech(PIANO_ITEMS, [], T0);
    const c = nextRound([row], ctxOf(), sess())!;
    const served = new Set(c.items.map((x) => (x as Extract<RoundItem, { kind: 'drill' }>).itemId));
    const others = Object.keys(PIANO_ITEMS).filter((id) => !served.has(id) && /^(scales|arpeggios)/.test(PIANO_ITEMS[id].family as string)).slice(0, 3);
    expect(others).toHaveLength(3);
    const withOthers = (items: Record<string, ItemState>, clean: boolean) => {
      const out = { ...items };
      others.forEach((id, i) => {
        const at = new Date(T0 + (10 + i) * 60_000).toISOString();
        out[id] = { ...out[id], last: at, cold: [...(out[id].cold ?? []), { at, bpm: out[id].targetBpm, clean, gap: 2 * DAY, v: clean ? 'clean' : 'not' }] } as ItemState;
      });
      return out;
    };
    const dirty = recordOf(c, ['not', 'not', 'clean'], T0);
    expect(tech(withOthers(itemsAfter(PIANO_ITEMS, c, dirty), true), [dirty], T0 + H).level).toBe(0);
    const clean = recordOf(c, ['clean', 'almost', 'clean'], T0);
    expect(tech(withOthers(itemsAfter(PIANO_ITEMS, c, clean), false), [clean], T0 + H).level).toBe(2);
  });

  it('500 generated learners: every composed round passes validComposition, every spare swap too; clean → one passing try, 2 not → one failing try', () => {
    let served = 0;
    for (let n = 0; n < 500; n++) {
      const r = rng(n + 7);
      const pick = (k: number) => Math.floor(r() * k);
      const t = 1 + pick(5);
      const keyed = r() < 0.7;
      const nEx = 1 + pick(8);
      const cands: ColdCand[] = [];
      const passed = new Map<string, number>();
      for (let e = 0; e < nEx; e++) {
        const id = `ex${e}`;
        const tier = Math.max(0, t - 1 + pick(3));
        passed.set(id, tier);
        const nk = keyed ? 1 + pick(3) : 1;
        for (let k = 0; k < nk; k++) cands.push({ exerciseId: id, tier, key: keyed ? pick(12) : null, last: r() < 0.2 ? null : T0 - pick(30) * DAY });
      }
      const o: ColdRoundOpts = { passed, keyed };
      const got = composeColdRound(cands, t, o);
      // the composer finds a round whenever one exists (brute force over every triple of the candidates)
      let exists = false;
      for (let i = 0; i < cands.length && !exists; i++) for (let j = 0; j < cands.length && !exists; j++) for (let k = 0; k < cands.length && !exists; k++) if (validComposition([cands[i], cands[j], cands[k]], t, o)) exists = true;
      expect(!!got, `learner ${n}`).toBe(exists);
      if (!got) continue;
      served++;
      expect(validComposition(got.items, t, o)).toBe(true);
      expect(got.items.some((x) => x.tier === t)).toBe(true);
      expect(got.spares.length).toBeLessThanOrEqual(2);
      for (const s of got.spares) for (let i = 0; i < 3; i++) expect(validComposition(got.items.map((x, j) => (j === i ? s : x)), t, o)).toBe(true);
      const cand = { course: 'keys', area: 'technique', t, kind: 'cold-takes', refresh: false, spares: [], leadIn: null, minutes: 3, items: got.items.map((x) => ({ kind: 'drill', levelId: x.exerciseId, exerciseId: x.exerciseId, tier: x.tier, key: x.key, bpm: 100, itemId: x.exerciseId, drill: null as never })) } as RoundCand;
      const validate = (rec: RoundRecord) => validComposition(rec.takes, rec.t, o);
      const s = sessionsOf([{ at: T0 }, { at: T0 + 2 * 60_000 }]);
      const ok = closedRecords([recordOf(cand, ['clean', 'clean', 'clean'], T0)], s, T0 + COLD_GAP_MS);
      expect(recordTries(ok, t, T0 - DAY, validate)).toEqual([expect.objectContaining({ pass: true })]);
      const bad = closedRecords([recordOf(cand, ['not', 'clean', 'not'], T0)], s, T0 + COLD_GAP_MS);
      expect(recordTries(bad, t, T0 - DAY, validate)).toEqual([expect.objectContaining({ pass: false })]);
    }
    expect(served).toBeGreaterThan(150);
  });

  it('the learner\'s pick is kept as the lead-in, never one of the random cold items (§1.5 rule 4, default 2026-12-20)', () => {
    const row = tech(PIANO_ITEMS, [], T0);
    const ids = [...new Set(row.round!.pool!.cands.map((c) => c.exerciseId))];
    let led = 0;
    for (const id of ids) {
      const c = nextRound([row], ctxOf({ first: { area: 'technique', exerciseId: id } }), sess());
      if (!c) continue;
      expect(c.leadIn).toMatchObject({ kind: 'drill', exerciseId: id });
      expect(c.items.map((x) => (x as Extract<RoundItem, { kind: 'drill' }>).exerciseId)).not.toContain(id);
      expect(c.spares.map((x) => (x as Extract<RoundItem, { kind: 'drill' }>).exerciseId)).not.toContain(id);
      expect(c.items).toHaveLength(3);
      // the brief says so, and the runner plays it first, never counted
      const run = runStart(startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 }), T0);
      if (!c.folded) expect(runStep(startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 }))).toMatchObject({ kind: 'brief', line: 'roundBriefPick' });
      expect(runStep(run)).toMatchObject({ kind: 'lead-in' });
      const after = runPlayed(run, { at: T0 + 60_000, verdict: 'clean' }).run;
      expect(after.record?.takes ?? []).toHaveLength(0);
      led++;
    }
    expect(led).toBeGreaterThan(0);
    const plain = nextRound([row], ctxOf({ first: { area: 'technique', exerciseId: 'nope' } }), sess());
    expect(plain).not.toBeNull();
    expect(plain!.leadIn).toBeNull();
  });
});

describe('the eligibility oracle: served ⇔ the served round, played clean now, promotes (promote() as reference)', () => {
  it('300 random histories × now on PIANO_ITEMS (failed rounds, fresh cold takes, sessions)', () => {
    let yes = 0;
    let no = 0;
    let supply = 0;
    const known = PIANO_ROUNDS[0];
    for (let n = 0; n < 300; n++) {
      const r = rng(n * 31 + 5);
      const pick = (k: number) => Math.floor(r() * k);
      // every event of the history lies before now (the session of now may still be running: ≥ 20 min after the last)
      const now = Date.parse('2026-11-24T10:00:00Z') + pick(30) * DAY + pick(24) * H;
      const span = Math.max(1, Math.floor((now - Date.parse('2026-11-23T10:00:00Z')) / DAY));
      let items = { ...PIANO_ITEMS };
      const ids = Object.keys(items).filter((id) => /^(scales|arpeggios)/.test(items[id].family as string));
      // extra clean cold takes on random days (the retry's fresh evidence and more sessions)
      const nCold = pick(6);
      for (let k = 0; k < nCold; k++) {
        const id = ids[pick(ids.length)];
        const at = new Date(Math.min(now - 20 * 60_000, Date.parse('2026-11-23T10:00:00Z') + pick(span) * DAY + pick(5) * H)).toISOString();
        items = { ...items, [id]: { ...items[id], last: at > (items[id].last ?? '') ? at : items[id].last, cold: [...(items[id].cold ?? []), { at, bpm: items[id].targetBpm, clean: true, gap: 2 * DAY, v: 'clean' }] } as ItemState };
      }
      // 0–2 failed rounds at tier 2
      const recs: RoundRecord[] = [];
      const nFail = pick(3);
      for (let k = 0; k < nFail; k++) {
        const at = Math.min(now - H, Date.parse('2026-11-23T09:00:00Z') + pick(span) * DAY);
        recs.push({ ...known, id: roundRid('x', 'keys', 'technique', at), startedAt: at, status: 'failed', takes: known.takes.map((x, i) => ({ ...x, at: at + i * 60_000, verdict: i === 0 ? 'not' : 'clean' })) });
        // the round's takes are logged takes (they make their session)
        for (const [i, x] of known.takes.entries()) {
          const id = ids.find((y) => y.startsWith(x.exerciseId.replace(/-(\d+)$/, '') + ':')) ?? ids[i];
          const iso = new Date(at + i * 60_000).toISOString();
          items = { ...items, [id]: { ...items[id], history: [...(items[id].history ?? []), { at: iso, bpm: items[id].targetBpm, cv: 0 }] } as ItemState };
        }
      }
      const row = tech(items, recs, now);
      const lvl = row.level ?? -1;
      const sessions = sessionsOf(Object.values(items).flatMap((st) => [...(st.history ?? []), ...(st.cold ?? [])].map((h) => ({ at: Date.parse(h.at) }))));
      const c = row.round ? nextRound([row], ctxOf({ items, now, sessions }), sess()) : null;
      if (c) {
        yes++;
        const rec = recordOf(c, ['clean', 'clean', 'clean'], now);
        expect(tech(itemsAfter(items, c, rec), [...recs, rec], now + H).level, `history ${n}`).toBeGreaterThanOrEqual(2);
      } else {
        no++;
        if (lvl >= 2) continue;
        // eligible but not composable now (supply): the gate held, so the known round must promote
        const gate = row.round?.countsNow === true;
        if (gate) supply++;
        // the planner held it back: the known-valid round played clean now promotes nothing
        const rec: RoundRecord = { ...known, id: roundRid('y', 'keys', 'technique', now), startedAt: now, takes: known.takes.map((x, i) => ({ ...x, at: now + i * 60_000 })) };
        let after = items;
        for (const [i, x] of known.takes.entries()) {
          const id = ids.find((y) => y.startsWith(x.exerciseId.replace(/-(\d+)$/, '') + ':')) ?? ids[i];
          const iso = new Date(now + i * 60_000).toISOString();
          after = { ...after, [id]: { ...after[id], last: iso, cold: [...(after[id].cold ?? []), { at: iso, bpm: after[id].targetBpm, clean: true, gap: 2 * DAY, v: 'clean', rid: rec.id }] } as ItemState };
        }
        expect((tech(after, [...recs, rec], now + H).level ?? -1) >= 2, `history ${n}`).toBe(gate);
      }
    }
    expect(yes).toBeGreaterThan(30);
    expect(no - supply).toBeGreaterThan(30);
  }, 180_000); // a 300-history sweep over the whole piano catalogue: ~24 s alone on 2026-12-19, ~41 s after the merged content (26 new steps), over the 30 s default
});

/** A synthetic row with a cold-takes round over `nEx` exercises (keys 0, 5, 7 …) at tier t. */
function rowOf(area: string, o: { level: number | null; t: number; readyAt?: number; countsNow?: boolean; counted?: boolean; nEx?: number; course?: string }): AreaRow {
  const base = tech(PIANO_ITEMS, [], T0).round!.pool!.cands[0];
  const cands: RoundPoolCand[] = Array.from({ length: o.nEx ?? 3 }, (_, i) => ({ ...base, exerciseId: `${area}-ex${i}`, levelId: `${area}-ex${i}`, family: area, tier: o.t, key: [0, 5, 7, 2][i % 4], last: null, exLast: null }));
  return {
    course: o.course ?? 'keys', area, level: o.level, counted: o.counted ?? true, top: 8, status: 'ranked', bar: null,
    round: { tier: o.t, kind: 'cold-takes', retryIn: null, countsNow: o.countsNow ?? true, readyAt: o.readyAt ?? T0 - DAY, pool: { cands, keyed: true, band: false } },
  } as unknown as AreaRow;
}

describe('rf-order (§1.2)', () => {
  const rows = [rowOf('time', { level: 3, t: 4 }), rowOf('harmony', { level: 1, t: 2, readyAt: T0 - 2 * DAY }), rowOf('comping', { level: 1, t: 2, readyAt: T0 - 5 * DAY }), rowOf('touch', { level: 4, t: 5 })];
  it('larger lag first; ties by the oldest ready tier; the AXES order last', () => {
    expect(roundQueue(rows, ctxOf()).map((c) => c.area)).toEqual(['comping', 'harmony', 'time', 'touch']);
  });
  it('counted areas before uncounted; Later carried over from the previous session first', () => {
    const r2 = [rowOf('time', { level: 3, t: 4 }), rowOf('harmony', { level: 1, t: 2, counted: false })];
    expect(roundQueue(r2, ctxOf()).map((c) => c.area)).toEqual(['time', 'harmony']);
    expect(nextRound(rows, ctxOf(), sess({ carried: new Set(['touch']) }))!.area).toBe('touch');
  });
  it('never a round that does not count now (B4), nor an unwired kind, nor an area already offered this session', () => {
    expect(roundQueue([rowOf('time', { level: 1, t: 2, countsNow: false })], ctxOf())).toEqual([]);
    const noFlag = rowOf('time', { level: 1, t: 2 });
    delete (noFlag.round as { countsNow?: boolean }).countsNow;
    expect(roundQueue([noFlag], ctxOf())).toEqual([]);
    // voice rounds are not wired yet (ROUND_PENDING, K8)
    expect(roundQueue([rowOf('pitch', { level: 1, t: 2, course: 'voice' })], ctxOf())).toEqual([]);
    expect(nextRound(rows, ctxOf(), sess({ minutes: 60, deferred: new Set(['comping']) }))!.area).toBe('harmony');
  });
  it('one round per session; a second only from 40 min and only after the first ended; never two of one area; never a third offer', () => {
    const done = (area: string, status: RoundRecord['status']): RoundRecord => ({ ...PIANO_ROUNDS[0], area, status });
    expect(nextRound(rows, ctxOf(), sess({ minutes: ROUND2_MIN - 1, records: [done('comping', 'passed')] }))).toBeNull();
    expect(nextRound(rows, ctxOf(), sess({ minutes: ROUND2_MIN, records: [done('comping', 'open')] }))).toBeNull();
    expect(nextRound(rows, ctxOf(), sess({ minutes: ROUND2_MIN, records: [done('comping', 'failed')] }))!.area).toBe('harmony');
    expect(nextRound(rows, ctxOf(), sess({ minutes: ROUND2_MIN, records: [done('comping', 'abandoned')] }))!.area).toBe('harmony');
    expect(nextRound(rows, ctxOf(), sess({ minutes: 90, records: [done('comping', 'passed'), done('harmony', 'failed')] }))).toBeNull();
    // Later counts as the offer: a short session gets no second one; a long one no third
    expect(nextRound(rows, ctxOf(), sess({ deferred: new Set(['comping']) }))).toBeNull();
    expect(nextRound(rows, ctxOf(), sess({ minutes: 90, deferred: new Set(['comping']), records: [done('harmony', 'passed')] }))).toBeNull();
  });
  it('Ear: the SPRT round roundOffer decided, at most 1 per session, whatever the length', () => {
    const ear = { area: 'intervals', t: 3, retry: true };
    const c = nextRound([], ctxOf({ course: 'ear', earOffer: ear }), sess({ minutes: 90 }))!;
    expect(c).toMatchObject({ kind: 'ear-sprt', area: 'intervals', t: 3, minutes: 5, items: [{ kind: 'ear-sprt' }] });
    expect(nextRound([], ctxOf({ course: 'ear', earOffer: ear }), sess({ minutes: 90, records: [{ ...PIANO_ROUNDS[0], course: 'ear', area: 'chords', status: 'passed' }] }))).toBeNull();
    expect(nextRound([], ctxOf({ course: 'ear', earOffer: null }), sess())).toBeNull();
  });
  it('an assignment, a level test, a game, a piece run or a live Encore performance always comes first', () => {
    for (const p of ['assignment', 'level-test', 'game', 'piece-run', 'encore-live'] as const) expect(nextRound(rows, ctxOf(), sess({ precedence: p }))).toBeNull();
  });
});

describe('rf-supply (§1.2): a round is served only when it can be completed now', () => {
  it('2 passed exercises at t → no round; the row still reads "Level t ready"', () => {
    const gaps: string[] = [];
    const ctx = ctxOf({ onSupplyGap: (c, a, t) => gaps.push(`${c}:${a}:${t}`) });
    expect(nextRound([rowOf('harmony', { level: 1, t: 2, nEx: 2 })], ctx, sess())).toBeNull();
    expect(gaps).toEqual(['keys:harmony:2']);
    // the next eligible area is tried
    expect(nextRound([rowOf('harmony', { level: 1, t: 2, nEx: 2 }), rowOf('time', { level: 3, t: 4 })], ctxOf(), sess())!.area).toBe('time');
  });
  it('PIANO_ITEMS: exercises played this session, played < 2 h ago or claimed by da-warm leave too few → no round, Level 2 still ready', () => {
    const row = tech(PIANO_ITEMS, [], T0);
    const exs = [...new Set(row.round!.pool!.cands.map((c) => c.exerciseId))];
    expect(exs.length).toBeGreaterThanOrEqual(3);
    // claimed: all but two exercises
    expect(nextRound([row], ctxOf({ claimed: new Set(exs.slice(2)) }), sess())).toBeNull();
    // played this session: every exercise's last take 30 min ago
    const recent = Object.fromEntries(Object.entries(PIANO_ITEMS).map(([id, st]) => [id, { ...st, last: new Date(T0 - 30 * 60_000).toISOString() }]));
    const row2 = tech(recent, [], T0);
    expect(row2.round).toMatchObject({ tier: 2 });
    expect(nextRound([row2], ctxOf({ items: recent, sessions: sessionsOf([{ at: T0 - 30 * 60_000 }]) }), sess())).toBeNull();
    expect(row2.bar).toMatchObject({ next: 2, missing: ['round'] });
    // the da-warm family is never a round item
    const c = nextRound([row], ctxOf({ claimed: new Set(['scales']) }), sess());
    for (const it of c?.items ?? []) expect((it as Extract<RoundItem, { kind: 'drill' }>).levelId.startsWith('scales')).toBe(false);
  });
  it('a served round keeps ≥ 2 keys, ≥ 1 item at exactly t, at the exercise target tempo', () => {
    const row = tech(PIANO_ITEMS, [], T0);
    const c = nextRound([row], ctxOf(), sess())!;
    const ds = c.items as Extract<RoundItem, { kind: 'drill' }>[];
    expect(new Set(ds.map((d) => d.key)).size).toBeGreaterThanOrEqual(2);
    expect(ds.some((d) => d.tier === 2)).toBe(true);
    for (const d of ds) expect(d.bpm).toBe(PIANO_ITEMS[d.itemId]?.targetBpm ?? d.bpm);
  });
});

describe('rf-kind-route (M10): improv is unseen-blocks only from L2 with a block route and a chart of the level', () => {
  it('L1 → cold-takes; L3 with blockRoute → unseen-blocks; L2 and L6 have no chart (2026-12-21) → cold-takes; without a route (keys without MIDI, guitar, bass, voice) → cold-takes', () => {
    expect(roundKindOf('keys', 'improv', { t: 1, blockRoute: true })).toBe('cold-takes');
    expect(roundKindOf('keys', 'improv', { t: 2, blockRoute: true })).toBe('cold-takes');
    expect(roundKindOf('keys', 'improv', { t: 3, blockRoute: true })).toBe('unseen-blocks');
    expect(roundKindOf('keys', 'improv', { t: 6, blockRoute: true })).toBe('cold-takes');
    for (const c of ['keys', 'guitar', 'bass', 'voice'] as const) expect(roundKindOf(c, 'improv', { t: 3, blockRoute: false })).toBe('cold-takes');
    expect(roundKindOf('keys', 'improv')).toBe('cold-takes');
    // every other area: unchanged by the route
    expect(roundKindOf('keys', 'reading', { t: 3, blockRoute: true })).toBe('fresh-items');
    expect(roundKindOf('keys', 'technique', { t: 3, blockRoute: true })).toBe('cold-takes');
  });
  it('the planner serves the kind of THIS device: an improv row at L3 is blocks with a block route, drills without', () => {
    const blocks = [{ level: 4, key: 2, tier: 3 }, { level: 6, key: 6, tier: 3 }, { level: 4, key: 10, tier: 3 }];
    const row = { ...rowOf('improv', { level: 2, t: 3 }), round: { ...rowOf('improv', { level: 2, t: 3 }).round!, blocks } } as AreaRow;
    const withRoute = nextRound([row], ctxOf({ route: { blockRoute: true } }), sess())!;
    expect(withRoute).toMatchObject({ kind: 'unseen-blocks', t: 3 });
    expect(withRoute.items).toEqual(blocks.map((b) => ({ kind: 'block', ...b })));
    expect(nextRound([row], ctxOf(), sess())).toMatchObject({ kind: 'cold-takes', t: 3 });
  });
  it('the record keeps its kind on another device: the reader uses the stored kind, never the route', () => {
    const rec: RoundRecord = { ...PIANO_ROUNDS[0], area: 'improv', kind: 'unseen-blocks', t: 2 };
    expect(roundKindOf('keys', 'improv', { t: 2 })).toBe('cold-takes');
    expect(recordTries([rec], 2, 0)).toEqual([expect.objectContaining({ pass: true })]);
  });
});

describe('fresh-items rounds (§1.3 step 3; SPEC-SIGHT-READING-LADDER §3.4): one fresh passage per sampled key, a seen lead-in', () => {
  it('Sight-reading and By ear: the row\'s sampled keys, one salted stage-c passage each; no keys → nothing served', () => {
    const keys = keySet('reading', 1).slice(0, 2).map((pc) => ({ pc, minor: false }));
    for (const area of ['reading', 'byear'] as const) {
      const row = { course: 'keys', area, level: 0, counted: true, top: 8, status: 'started', bar: null, round: { tier: 1, kind: 'fresh-items', retryIn: null, countsNow: true, readyAt: T0 - DAY, keys } } as unknown as AreaRow;
      const c = nextRound([row], ctxOf({ items: {} }), sess());
      if (!c) continue;
      expect(c.kind).toBe('fresh-items');
      expect(c.items).toHaveLength(keys.length);
      expect(c.spares).toEqual([]);
      for (const x of c.items) {
        expect(x).toMatchObject({ kind: 'fresh', mode: area === 'reading' ? 'sight' : 'ear', tier: 1 });
        expect(roundTierOfSalt((x as Extract<RoundItem, { kind: 'fresh' }>).drill.spec.salt)).toBe(1);
      }
      expect(c.leadIn).toBeNull(); // nothing seen yet
    }
    const read = { course: 'keys', area: 'reading', level: 0, counted: true, top: 8, status: 'started', bar: null, round: { tier: 1, kind: 'fresh-items', retryIn: null, countsNow: true, keys } } as unknown as AreaRow;
    expect(nextRound([read], ctxOf({ items: {} }), sess())).not.toBeNull();
    expect(nextRound([{ ...read, round: { ...read.round!, keys: [] } }], ctxOf({ items: {} }), sess())).toBeNull();
  });
});

describe("the retry (owner 2026-12-21, C + default'): re-tests the failed round's items, says when the next try would come", () => {
  const kept = (id: string): RoundRecord['takes'][number] => ({ exerciseId: id, key: 0, verdict: 'clean', tier: 2, at: T0 - DAY });
  const retryRow = (retry: Record<string, unknown>, nextWait?: number): AreaRow => {
    const r = rowOf('time', { level: 1, t: 2, nEx: 5 });
    return { ...r, round: { ...r.round!, retryIn: 0, retry: { of: 'r1', kind: 'cold-takes', keys: {}, pending: [], ...retry }, ...(nextWait ? { nextWait } : {}) } } as unknown as AreaRow;
  };
  it('nothing confirmed in practice: a retry with nothing kept re-tests the failed round items (preferred), with the next wait', () => {
    // mid-session (a take 10 minutes ago): the round comes with its brief (not folded)
    const c = roundQueue([retryRow({ retest: true, kept: [], failed: ['time-ex1', 'time-ex2', 'time-ex3'], pending: ['time-ex1'] }, 3)], ctxOf({ sessions: sessionsOf([{ at: T0 - 10 * 60_000 }]) }))[0];
    expect(c.kept).toEqual([]);
    expect(c.nextWait).toBe(3);
    expect(c.items.map((x) => (x as Extract<RoundItem, { kind: 'drill' }>).exerciseId).sort()).toEqual(['time-ex1', 'time-ex2', 'time-ex3']);
    expect(runStep(startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 }))).toMatchObject({ kind: 'brief', line: 'roundBriefRetry' });
  });
  it('a kept take: the retry plays only the rest; a failed retry (retest false) is a whole fresh round with no next-wait line', () => {
    const c = roundQueue([retryRow({ retest: true, kept: [kept('time-ex0')], failed: ['time-ex1', 'time-ex2'] }, 4)], ctxOf())[0];
    expect(c.kept!.map((x) => x.exerciseId)).toEqual(['time-ex0']);
    expect(c.items.length).toBe(2);
    expect(c.nextWait).toBe(4);
    const whole = roundQueue([retryRow({ retest: false, kept: [], failed: ['time-ex1'] }, 4)], ctxOf())[0];
    expect(whole.kept).toBeUndefined();
    expect(whole.nextWait).toBeUndefined();
    expect(whole.items.length).toBe(3);
  });
});
