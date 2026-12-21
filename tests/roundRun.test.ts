// SKILLS-FIX §1.4 / §1.5 / §1.6 (chunk K6, re-applied 2026-12-14): the round runner, driven through the REAL writer (exerciseGroup
// applyDrillTake → ladder applyTake) and read back through the real reader (courseAreas → recordTries → promote()).
// rf-warm-ok, rf-swap-spare, rf-rid-match, rf-compose-same through the runner, leaving (m19), Later, and the lower ready
// tier served when the waiting tier's round does not count now.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { WARM_EXCUSE_SHARE } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics, type Verdict } from '../src/engine/drills/types';
import { mergeRoundRecords, recordTries, closedRecords, retryWait, type RoundRecord } from '../src/engine/promotion';
import { courseAreas } from '../src/engine/progressView';
import { nextRound, type RoundCand, type RoundCtx, type RoundItem, type SessionRounds } from '../src/engine/roundPlan';
import { countableDrill, runLater, runLeave, runPlayed, runStart, runStep, sessionRoundsOf, startRun, type RoundRun } from '../src/engine/roundRun';
import { sessionsOf } from '../src/engine/measure/sessionsAdapter';
import { PIANO_ITEMS, roundStore } from './pmFixtures';

const MIN = 60_000;
const H = 60 * MIN;
const DAY = 24 * H;
const T0 = Date.parse('2026-11-25T10:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();

const metrics = (v: Verdict, bpm: number): TakeMetrics =>
  ({ verdict: v, bpm, nps: (bpm * 4) / 60, accuracy: v === 'clean' ? 1 : v === 'almost' ? 0.95 : 0.7, wrong: v === 'clean' ? 0 : v === 'almost' ? 1 : 4, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;

const ctxOf = (over: Partial<RoundCtx> = {}): RoundCtx => ({ course: 'keys', items: PIANO_ITEMS, sessions: [], now: T0, route: {}, deviceId: 'dev', claimed: new Set(), ...over });
const sess = (over: Partial<SessionRounds> = {}): SessionRounds => ({ records: [], deferred: new Set(), minutes: 20, ...over });
const tech = (items: Record<string, ItemState>, recs: readonly RoundRecord[], now: number) => courseAreas('keys', { items, axis: roundStore(recs), now }).find((a) => a.area === 'technique')!;
type DrillItem = Extract<RoundItem, { kind: 'drill' }>;

interface PlayOpts {
  /** The counted takes' verdicts, in order (spares included). */
  takes: Verdict[];
  /** The warm-ups' verdicts (default clean). */
  warm?: Verdict[];
  /** Play the k-th warm-up at this share of the counted take's tempo instead of the runner's tempo. */
  warmShare?: Record<number, number>;
  /** A counted take touched elsewhere: the module's writer made it no check (the item's take is written without a rid). */
  touched?: Set<number>;
  /** Stop (leave) after this many counted takes. */
  leaveAfter?: number;
}

/** A module playing a served round: every step through the real writer; the runner's record writes merged as a row would. */
function play(c: RoundCand, items0: Record<string, ItemState>, start: number, o: PlayOpts) {
  let items = { ...items0 };
  let run: RoundRun = runStart(startRun(c, { deviceId: 'dev', items, now: start }), start);
  let row: RoundRecord[] = [];
  const steps: string[] = [];
  let at = start;
  let k = 0;
  let w = 0;
  for (let guard = 0; guard < 40; guard++) {
    const s = runStep(run);
    if (s.kind === 'end') break;
    if (s.kind !== 'warm' && s.kind !== 'take') throw new Error(`unexpected step ${s.kind}`);
    if (s.kind === 'take' && o.leaveAfter !== undefined && k >= o.leaveAfter) {
      const out = runLeave(run);
      run = out.run;
      if (out.write) row = mergeRoundRecords(row, [out.write]);
      break;
    }
    const d = s.item as DrillItem;
    at += MIN;
    const v = s.kind === 'warm' ? (o.warm?.[w] ?? 'clean') : o.takes[k];
    const share = s.kind === 'warm' ? o.warmShare?.[w] : undefined;
    const bpm = share ? Math.round(d.bpm * share) : s.bpm!;
    const touched = s.kind === 'take' && o.touched?.has(k);
    const opts = touched ? { coldOk: true as const } : { ...s.opts };
    const res = applyDrillTake(items, items[d.itemId], metrics(v, bpm), bpm, iso(at), DEFAULT_DRILL_SETTINGS, { ...opts, targetBpm: d.bpm });
    items = { ...items, [d.itemId]: res.state };
    steps.push(`${s.kind}:${d.exerciseId}`);
    const countable = s.kind === 'take' ? countableDrill(res.state, run.rid!) : undefined;
    if (s.kind === 'warm') w++;
    else k++;
    const out = runPlayed(run, { at, verdict: v, countable });
    run = out.run;
    if (out.write) row = mergeRoundRecords(row, [out.write]);
  }
  return { items, run, row, steps, at };
}

// a round offered mid-session (a take 10 minutes ago: the same session; owner 2026-12-20) comes with its brief
const served = (items = PIANO_ITEMS, now = T0, recs: RoundRecord[] = []) => {
  const row = tech(items, recs, now);
  return nextRound([row], ctxOf({ items, now, sessions: sessionsOf([{ at: now - 10 * MIN }]) }), sess())!;
};
// the protocol's warm-up steps on items with room for one (the fixture's slow ♩33 finger items play cold: tested below)
const servedWarm = (now = T0) => nextRound([tech(PIANO_ITEMS, [], now)], ctxOf({ now, sessions: sessionsOf([{ at: now - 10 * MIN }]), claimed: new Set(['fingers']) }), sess())!;

describe('the protocol (§1.4): brief, then per item one light own warm-up and the counted take; never a warm-up redo', () => {
  it('brief → Start → warm, take ×3 → end; the record opens at the first take, every counted take carries the rid', () => {
    const c = servedWarm();
    let run = startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 });
    expect(runStep(run)).toMatchObject({ kind: 'brief', line: 'roundBriefCold' });
    run = runStart(run, T0);
    const s = runStep(run);
    expect(s).toMatchObject({ kind: 'warm', opts: { kind: 'warm', round: run.rid } });
    const d = c.items[0] as DrillItem;
    // the light warm-up: ≤ 80 % and at least one mark under the counted take
    expect((s as { bpm: number }).bpm).toBeLessThanOrEqual(Math.round(0.8 * d.bpm));
    const p = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean'] });
    expect(p.steps.map((x) => x.split(':')[0])).toEqual(['warm', 'take', 'warm', 'take', 'warm', 'take']);
    expect(p.row).toHaveLength(1);
    const rec = p.row[0];
    expect(rec).toMatchObject({ status: 'passed', startedAt: T0, kind: 'cold-takes', t: 2, v: 1, id: p.run.rid });
    expect(rec.takes.map((x) => x.exerciseId)).toEqual(c.items.map((x) => (x as DrillItem).exerciseId));
    for (const it of c.items) expect(countableDrill(p.items[(it as DrillItem).itemId], rec.id)).toBe(true);
  });
});

describe('rf-compose-same through the real runner (§1.11): the try follows the round only', () => {
  it('clean → one passing try (Level 2); 2 not → one failing try (Level 0, a retry wait)', () => {
    const c = served();
    const ok = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean'] });
    const up = tech(ok.items, ok.row, ok.at + 5 * MIN);
    expect(up.level).toBe(2);
    const bad = play(c, PIANO_ITEMS, T0, { takes: ['not', 'clean', 'not'] });
    expect(bad.row[0].status).toBe('failed');
    const down = tech(bad.items, bad.row, bad.at + 5 * MIN);
    expect(down.level).toBe(0);
    expect(down.round!.retryIn).toBeGreaterThan(0);
  });

  it('mixed session: 3 other cold takes of passed exercises (clean when the round is dirty, dirty when it is clean) change nothing', () => {
    const c = served();
    const ids = new Set(c.items.map((x) => (x as DrillItem).itemId));
    const others = Object.keys(PIANO_ITEMS).filter((id) => !ids.has(id) && /^(scales|arpeggios)/.test(PIANO_ITEMS[id].family as string)).slice(0, 3);
    const withOthers = (items: Record<string, ItemState>, v: Verdict, from: number) => {
      let out = items;
      others.forEach((id, i) => {
        const st = out[id];
        out = { ...out, [id]: applyDrillTake(out, st, metrics(v, st.targetBpm!), st.targetBpm!, iso(from + (i + 1) * MIN), DEFAULT_DRILL_SETTINGS, { coldOk: true, targetBpm: st.targetBpm }).state };
      });
      return out;
    };
    const dirty = play(c, PIANO_ITEMS, T0, { takes: ['not', 'not', 'clean'] });
    expect(tech(withOthers(dirty.items, 'clean', dirty.at), dirty.row, dirty.at + H).level).toBe(0);
    const clean = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'almost', 'clean'] });
    expect(tech(withOthers(clean.items, 'not', clean.at), clean.row, clean.at + H).level).toBe(2);
    // and the same 3 cold takes with no record never make a try (B1)
    expect(tech(withOthers(PIANO_ITEMS, 'clean', T0), [], T0 + H).level).toBe(0);
  });
});

describe('rf-warm-ok (§1.4, M5)', () => {
  it('a slow item with no room for a light warm-up (its mark under the target is above WARM_EXCUSE_SHARE) plays cold and counts', () => {
    const c = served();
    const run = startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 });
    for (const it of c.items as DrillItem[]) {
      const w = run.warmBpm[it.itemId];
      if (w !== undefined) expect(w).toBeLessThanOrEqual(WARM_EXCUSE_SHARE * it.bpm);
    }
    const p = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean'] });
    expect(p.run.status).toBe('passed');
    expect(p.row[0].takes).toHaveLength(3);
  });
  it('the item after one light own warm-up counts', () => {
    const p = play(served(), PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean'] });
    expect(p.run.status).toBe('passed');
  });
  it('a missed warm-up is not redone, is no round take and no not; the counted take still counts', () => {
    const p = play(servedWarm(), PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean'], warm: ['not', 'not', 'clean'] });
    expect(p.steps.map((x) => x.split(':')[0])).toEqual(['warm', 'take', 'warm', 'take', 'warm', 'take']);
    expect(p.row[0].takes.map((x) => x.verdict)).toEqual(['clean', 'clean', 'clean']);
    expect(p.run.status).toBe('passed');
    expect(tech(p.items, p.row, p.at + H).level).toBe(2);
  });
  it('a warm-up at 90 % voids the item (no check): the spare is served with its own warm-up', () => {
    const c = servedWarm();
    expect(c.spares.length).toBeGreaterThan(0);
    const p = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean', 'clean'], warmShare: { 0: 0.9 } });
    const spare = (c.spares[0] as DrillItem).exerciseId;
    expect(p.steps).toEqual(['warm', 'take', 'warm', 'take', 'warm', 'take', 'warm', 'take'].map((k, i) => `${k}:${i < 2 ? (c.items[0] as DrillItem).exerciseId : i < 4 ? spare : (c.items[Math.floor(i / 2) - 1] as DrillItem).exerciseId}`));
    const rec = p.row[0];
    expect(rec.takes.map((x) => x.exerciseId)).toEqual([spare, (c.items[1] as DrillItem).exerciseId, (c.items[2] as DrillItem).exerciseId]);
    expect(rec.items).toContain(spare);
    expect(rec.status).toBe('passed');
    expect(tech(p.items, p.row, p.at + H).level).toBe(2);
  });
  it('the da-warm exercise is never a round item', () => {
    for (const fam of ['scales', 'arpeggios']) {
      const c = nextRound([tech(PIANO_ITEMS, [], T0)], ctxOf({ claimed: new Set([fam]) }), sess());
      for (const it of c?.items ?? []) expect((it as DrillItem).levelId.startsWith(fam)).toBe(false);
    }
  });
});

describe('rf-swap-spare (§1.4 step 4)', () => {
  it('an item touched on another device → the spare is served; no spare left → abandoned, no try', () => {
    const c = served();
    const one = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean', 'clean'], touched: new Set([1]) });
    expect(one.run.status).toBe('passed');
    expect(one.row[0].takes).toHaveLength(3);
    expect(one.row[0].takes.map((x) => x.exerciseId)).toContain((c.spares[0] as DrillItem).exerciseId);
    const none = play({ ...c, spares: [] }, PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean'], touched: new Set([2]) });
    expect(none.run.status).toBe('abandoned');
    expect(none.row[0].status).toBe('abandoned');
    expect(recordTries(none.row, 2, 0)).toEqual([]);
    expect(tech(none.items, none.row, none.at + H).level).toBe(0);
  });
});

describe('rf-rid-match (B3): the round take is the area\'s first take of a session; its try lands in THAT session', () => {
  it('a new session a day after the last practice: the record\'s try lies in the new session, never the previous one', () => {
    const start = T0 + DAY;
    const c = served(PIANO_ITEMS, start);
    const p = play(c, PIANO_ITEMS, start, { takes: ['clean', 'clean', 'clean'] });
    const ats = Object.values(p.items).flatMap((st) => (st.history ?? []).map((h) => ({ at: Date.parse(h.at) })));
    const sessions = sessionsOf(ats);
    const tries = recordTries(closedRecords(p.row, sessions, p.at + 3 * H), 2, 0);
    expect(tries).toHaveLength(1);
    const last = sessions[sessions.length - 1];
    expect(tries[0].at).toBeGreaterThanOrEqual(last.start);
    expect(last.start).toBeGreaterThanOrEqual(start);
    expect(tech(p.items, p.row, p.at + 3 * H).level).toBe(2);
  });
});

describe('leaving mid-round (§1.6, m19)', () => {
  it('after an almost → failed (a try); after only clean takes → abandoned (no try); before any take → nothing, counts as Later', () => {
    const c = served();
    const a = play(c, PIANO_ITEMS, T0, { takes: ['almost', 'clean', 'clean'], leaveAfter: 1 });
    expect(a.run.status).toBe('failed');
    expect(recordTries(a.row, 2, 0)).toEqual([expect.objectContaining({ pass: false })]);
    expect(tech(a.items, a.row, a.at + H).round!.retryIn).toBeGreaterThan(0);
    const b = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'clean', 'clean'], leaveAfter: 2 });
    expect(b.run.status).toBe('abandoned');
    expect(recordTries(b.row, 2, 0)).toEqual([]);
    const fresh = runStart(startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 }), T0);
    expect(runLeave(fresh)).toMatchObject({ write: null, deferred: true });
  });
});

describe('Later (§1.5 rules 2, 8; owner: Later is that session\'s offer)', () => {
  it('Later writes nothing; no further offer that session; the next session opens with it first', () => {
    const c = served();
    const run = runLater(startRun(c, { deviceId: 'dev', items: PIANO_ITEMS, now: T0 }));
    expect(runStep(run)).toEqual({ kind: 'later' });
    expect(runPlayed(run, { at: T0, verdict: 'clean' }).write).toBeNull();
    const later = [{ course: 'keys' as const, area: 'technique', at: T0 }];
    const sessions = sessionsOf([{ at: T0 - 10 * MIN }, { at: T0 + 5 * MIN }]);
    const row = tech(PIANO_ITEMS, [], T0 + 10 * MIN);
    // same session, even a long one: Later was its offer
    const same = sessionRoundsOf({ course: 'keys', records: [], later, sessions, now: T0 + 10 * MIN, minutes: 90 });
    expect([...same.deferred]).toEqual(['technique']);
    expect(nextRound([row], ctxOf({ now: T0 + 10 * MIN }), same)).toBeNull();
    // the next session: carried, served first
    const next = sessionRoundsOf({ course: 'keys', records: [], later, sessions, now: T0 + 5 * H, minutes: 20 });
    expect([...next.carried!]).toEqual(['technique']);
    expect(next.deferred.size).toBe(0);
    expect(nextRound([tech(PIANO_ITEMS, [], T0 + 5 * H)], ctxOf({ now: T0 + 5 * H }), next)!.area).toBe('technique');
    // two sessions on: no longer carried
    const s2 = sessionsOf([{ at: T0 - 10 * MIN }, { at: T0 + 5 * MIN }, { at: T0 + 5 * H }]);
    expect(sessionRoundsOf({ course: 'keys', records: [], later, sessions: s2, now: T0 + 10 * H, minutes: 20 }).carried!.size).toBe(0);
  });
});

describe('the lower ready tier (K5 open point): the waiting tier\'s round cannot count now, a lower one can → serve the lower', () => {
  it('after a failed Level 2 check, the row offers Level 1 through the same gate (RT9); the row still reads Level 2 ready', () => {
    const bad = play(served(), PIANO_ITEMS, T0, { takes: ['not', 'not', 'clean'] });
    const now = bad.at + 3 * H;
    const row = tech(bad.items, bad.row, now);
    expect(row.level).toBe(0);
    expect(row.round).toMatchObject({ tier: 2, countsNow: false, serveTier: 1 });
    expect(row.bar).toMatchObject({ next: 2 });
    // PIANO_ITEMS has no Level 1 material (every exercise is Level 2 content): ≥ 1 item at exactly t cannot be met → not served
    expect(nextRound([row], ctxOf({ items: bad.items, now }), sess())).toBeNull();
    // with Level 1 material in the pool, the Level 1 round is served
    const base = row.round!.pool!.cands[0];
    const cands = [0, 5, 7].map((key, i) => ({ ...base, exerciseId: `l1-ex${i}`, levelId: `l1-ex${i}`, family: `l1-${i}`, tier: 1, key, last: null, exLast: null }));
    const r1 = { ...row, round: { ...row.round!, pool: { cands, keyed: true, band: false } } };
    const c = nextRound([r1], ctxOf({ items: bad.items, now }), sess())!;
    expect(c).toMatchObject({ area: 'technique', t: 1, kind: 'cold-takes' });
    expect(c.items.every((x) => (x as DrillItem).tier === 1)).toBe(true);
    // the waiting tier counting now wins; neither counting → nothing served
    const gaps: number[] = [];
    nextRound([{ ...r1, round: { ...r1.round, countsNow: true } }], ctxOf({ items: bad.items, now, onSupplyGap: (_c, _a, t) => gaps.push(t) }), sess());
    expect(gaps).toEqual([2]);
    const none = { ...r1, round: { ...r1.round, serveTier: undefined } };
    expect(nextRound([none], ctxOf({ items: bad.items, now }), sess())).toBeNull();
  });
});

describe('fresh-items, blocks and vocal items (§1.4 step 3): no own warm-up; the lead-in once, never counted', () => {
  const drill = (id: string) => ({ itemId: id }) as unknown as Extract<RoundItem, { kind: 'fresh' }>['drill'];
  const fresh = (id: string, tier = 2): RoundItem => ({ kind: 'fresh', drill: drill(id), mode: 'sight', tier });
  const cand: RoundCand = { course: 'keys', area: 'reading', t: 2, kind: 'fresh-items', refresh: false, items: ['a', 'b', 'c', 'd'].map((x) => fresh(x)), spares: [fresh('e')], leadIn: fresh('z', 1), minutes: 3 };
  it('lead-in → the counted excerpts; a non-countable one swaps in the spare; all but one clean passes; no record is written (the salted takes are the round)', () => {
    expect(runStep(startRun(cand, { deviceId: 'dev', items: {}, now: T0 }))).toMatchObject({ kind: 'brief', line: 'roundBriefRead' });
    let run = runStart(startRun(cand, { deviceId: 'dev', items: {}, now: T0 }), T0);
    const kinds: string[] = [];
    let rec: RoundRecord | null = null;
    const vs: Verdict[] = ['clean', 'not', 'clean', 'clean'];
    let k = 0;
    for (let g = 0; g < 10; g++) {
      const s = runStep(run);
      if (s.kind === 'end') break;
      if (s.kind !== 'take' && s.kind !== 'lead-in') throw new Error(s.kind);
      const id = (s.item as Extract<RoundItem, { kind: 'fresh' }>).drill.itemId;
      kinds.push(`${s.kind}:${id}`);
      const countable = s.kind === 'take' ? id !== 'b' : undefined;
      const out = runPlayed(run, { at: T0 + (g + 1) * MIN, verdict: s.kind === 'take' ? vs[k++ % 4] : 'not', countable });
      run = out.run;
      if (out.write) rec = out.write;
    }
    expect(kinds).toEqual(['lead-in:z', 'take:a', 'take:b', 'take:e', 'take:c', 'take:d']);
    expect(rec).toBeNull();
    expect(run.record!.takes.map((x) => x.exerciseId)).toEqual(['a', 'e', 'c', 'd']);
    expect(run.status).toBe('passed');
    // two misses of four: failed; leaving after a miss: no try (practice/freshRound.ts), nothing written
    let r2 = runStart(startRun({ ...cand, leadIn: null, spares: [] }, { deviceId: 'dev', items: {}, now: T0 }), T0);
    for (const v of ['clean', 'not', 'not', 'clean'] as Verdict[]) r2 = runPlayed(r2, { at: T0 + MIN, verdict: v, countable: true }).run;
    expect(r2.status).toBe('failed');
    let r3 = runStart(startRun({ ...cand, leadIn: null }, { deviceId: 'dev', items: {}, now: T0 }), T0);
    r3 = runPlayed(r3, { at: T0 + MIN, verdict: 'not', countable: true }).run;
    expect(runLeave(r3)).toMatchObject({ write: null, deferred: false, run: { status: 'abandoned' } });
  });
  it('unseen-blocks: no own warm-up, the take ids are the block items improvEvidence reads; 2 of 3 clean and no failed card passes', () => {
    const blk = (level: number, key: number): RoundItem => ({ kind: 'block', level, key, tier: 2 });
    const c: RoundCand = { course: 'keys', area: 'improv', t: 2, kind: 'unseen-blocks', refresh: false, items: [blk(3, 2), blk(4, 6), blk(5, 10)], spares: [], leadIn: null, minutes: 3 };
    expect(runStep(startRun(c, { deviceId: 'dev', items: {}, now: T0 }))).toMatchObject({ line: 'roundBriefBlock' });
    let run = runStart(startRun(c, { deviceId: 'dev', items: {}, now: T0 }), T0);
    let rec: RoundRecord | null = null;
    for (const v of ['clean', 'almost', 'clean'] as Verdict[]) {
      expect(runStep(run).kind).toBe('take');
      const out = runPlayed(run, { at: T0 + MIN, verdict: v, countable: true });
      run = out.run;
      rec = out.write ?? rec;
    }
    expect(rec).toMatchObject({ status: 'passed', kind: 'unseen-blocks', items: ['lv:3@2', 'lv:4@6', 'lv:5@10'] });
    expect(rec!.takes.map((x) => [x.exerciseId, x.key])).toEqual([['lv:3', 2], ['lv:4', 6], ['lv:5', 10]]);
  });
  it('a timed vocal item gets its own warm-up, an untimed one does not', () => {
    const v = (ref: number, timed: boolean): RoundItem => ({ kind: 'vocal', ref, tier: 1, timed });
    const c: RoundCand = { course: 'voice', area: 'pitch', t: 1, kind: 'cold-takes', refresh: false, items: [v(1, true), v(2, false), v(3, true)], spares: [], leadIn: null, minutes: 3 };
    expect(runStep(startRun(c, { deviceId: 'dev', items: {}, now: T0 }))).toMatchObject({ line: 'roundBriefVoice' });
    let run = runStart(startRun(c, { deviceId: 'dev', items: {}, now: T0 }), T0);
    const kinds: string[] = [];
    for (let g = 0; g < 10; g++) {
      const s = runStep(run);
      if (s.kind === 'end') break;
      kinds.push(s.kind);
      run = runPlayed(run, { at: T0 + g * MIN, verdict: 'clean', countable: true }).run;
    }
    expect(kinds).toEqual(['warm', 'take', 'take', 'warm', 'take']);
    expect(run.status).toBe('passed');
  });
});

describe("the retry through the real writer and reader (owner 2026-12-21, C + default')", () => {
  it('a clean round take is kept only once played clean in practice since the round; the next try waits retryWait(k + 1)', () => {
    const c = served();
    const bad = play(c, PIANO_ITEMS, T0, { takes: ['clean', 'not', 'clean'] });
    expect(bad.row[0].status).toBe('failed');
    const ids = c.items.map((x) => (x as DrillItem).exerciseId);
    const down = tech(bad.items, bad.row, bad.at + 5 * MIN);
    expect(down.round!.retryIn).toBe(retryWait(1));
    expect(down.round!.nextWait).toBe(retryWait(2));
    // nothing practised since: nothing kept, every item of the round is re-tested, the clean ones pending
    expect(down.round!.retry).toMatchObject({ retest: true, kept: [], pending: [ids[0], ids[2]] });
    expect(down.round!.retry!.failed).toEqual(ids);
    // a clean practice take of the first item a day later confirms it: kept; the other clean one still pending
    const d = c.items[0] as DrillItem;
    const at = bad.at + DAY;
    const res = applyDrillTake(bad.items, bad.items[d.itemId], metrics('clean', d.bpm), d.bpm, iso(at), DEFAULT_DRILL_SETTINGS, { coldOk: true, targetBpm: d.bpm });
    const items = { ...bad.items, [d.itemId]: res.state };
    const later = tech(items, bad.row, at + 5 * MIN);
    expect(later.round!.retry!.kept.map((x) => x.exerciseId)).toEqual([ids[0]]);
    expect(later.round!.retry!.pending).toEqual([ids[2]]);
    expect(later.round!.retry!.failed).toEqual([ids[1], ids[2]]);
    // a practice miss of it afterwards takes it back out
    const miss = applyDrillTake(items, items[d.itemId], metrics('not', d.bpm), d.bpm, iso(at + 3 * H), DEFAULT_DRILL_SETTINGS, { coldOk: true, targetBpm: d.bpm });
    const after = tech({ ...items, [d.itemId]: miss.state }, bad.row, at + 3 * H + 5 * MIN);
    expect(after.round!.retry!.kept).toEqual([]);
  });
});
