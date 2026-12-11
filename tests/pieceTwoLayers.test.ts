// SPEC-PRACTICE-LOOP P5 (§7, two layers): the scheduler (piece/bps.ts, balanced.ts) is the one source of truth of a plan it
// runs. The classic coach's session fields (warm-up queue, trouble queue and memory, loop, burst, focus, spot, step
// counters) are dropped on read; the trouble memory is derived from the log; a learned piece's review run lands in the
// scheduler state; the cross-device merge no longer reads the classic step count. Old stored plans still load: the owner's
// stored shapes of 2026-12-08/09 (tests/fixtures) and their JSON round trip.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, LEGACY_CHUNK_KEYS, LEGACY_PLAN_KEYS, nextTask, planSeed, recordRep, startDay, troubleBars, troubleOf, type Chunk, type LegacyPlanFields, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced, dropClassic, hasClassic, isBalanced } from '../src/engine/piece/balanced';
import type { BpsState } from '../src/engine/piece/bps';
import { mergeStoredPiece } from '../src/engine/piece/pieceMerge';
import type { StoredPiece } from '../src/storage/pieceStore';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const RUN = JSON.parse(readFileSync('tests/fixtures/minuetRun-2026-12-09.json', 'utf8')) as { target: number; order: string[]; chunks: Chunk[]; trouble: LegacyPlanFields['trouble']; totalUps: number; log: PlanState['log'] };
const WRIT = JSON.parse(readFileSync('tests/fixtures/minuetWritten-2026-12-09.json', 'utf8')) as { target: number; order: string[]; chunks: Chunk[]; trouble: LegacyPlanFields['trouble']; bps: BpsState };
const SPOT = JSON.parse(readFileSync('tests/fixtures/minuetSpot-2026-12-08.json', 'utf8')) as { target: number; order: string[]; chunks: Chunk[]; trouble: LegacyPlanFields['trouble']; warm08: string[]; log07: PlanState['log'] };
const json = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const now = new Date('2026-12-10T10:00:00Z');
/** A plan as stored, possibly with the classic coach's fields (read once by the migration). */
type Stored = PlanState & LegacyPlanFields;
const L = (x: PlanState): Stored => x as Stored;

/** A classic plan as the classic coach stored it (no scheduler state), with its session fields. */
const classic = (): Stored => {
  const p0 = planSeed(minuet, { target: SPOT.target }, '2026-12-08');
  return json({ ...p0, chunks: SPOT.chunks, order: SPOT.order, cursor: 'j0-47', trouble: SPOT.trouble, warm: SPOT.warm08, log: SPOT.log07, totalUps: 59, troubleQueue: [12], upsInRow: 2, repsOnCursor: 3, loop: { chunk: SPOT.order[0], bar: 2, tempo: 80, clean: 1 } });
};
/** A scheduler plan of 12-09 stored with classic fields still on it. */
const storedBps = (): Stored => {
  const p0 = initPlan(minuet, { target: WRIT.target }, '2026-12-09');
  return json({ ...p0, chunks: WRIT.chunks, order: WRIT.order, trouble: WRIT.trouble, warm: [WRIT.order[1]], log: RUN.log, troubleQueue: [5], totalUps: RUN.totalUps, bps: WRIT.bps });
};

describe('P5 migration: old stored plans load onto the one scheduler', () => {
  it('a classic plan (12-08, no scheduler): adopted, its trouble memory read once into the estimates, every classic field gone', () => {
    const raw = classic();
    expect(hasClassic(raw)).toBe(true);
    const s = adoptBalanced(raw, minuet, 'piece:x');
    expect(isBalanced(s)).toBe(true);
    expect(hasClassic(s)).toBe(false);
    expect(L(s).trouble).toBeUndefined();
    expect(L(s).spot).toBeUndefined();
    // read once: the same plan adopted without its trouble memory sits higher on a bar that kept failing
    const worst = Number(Object.entries(SPOT.trouble ?? {}).sort((a, b) => b[1].fails - b[1].clean - (a[1].fails - a[1].clean))[0][0]);
    const without = adoptBalanced({ ...raw, trouble: {} } as Stored, minuet, 'piece:x');
    const w = s.bps!.canon?.[worst] ?? worst;
    expect(s.bps!.est[w].mu).toBeLessThan(without.bps!.est[w].mu);
    // it plays: a task, a take, the state stays the scheduler's alone
    const t = nextTask(s)!;
    expect(t.bps).toBeDefined();
    const r = recordRep(s, t, { acc: 0.6, timingOk: true, errorBar: t.from }, now).state;
    expect(hasClassic(r)).toBe(false);
    expect(L(r).trouble).toBeUndefined();
  });

  it('a scheduler plan stored with classic fields (12-09): they are dropped on read, the scheduler state is kept, and the read is idempotent', () => {
    const raw = storedBps();
    const s = adoptBalanced(raw, minuet, 'piece:x');
    expect(hasClassic(s)).toBe(false);
    expect(LEGACY_PLAN_KEYS.filter((k) => k in s)).toEqual([]);
    expect(s.bps!.est.length).toBe(WRIT.bps.est.length);
    expect(s.log).toEqual(raw.log);
    // the JSON round trip of what was read reads back as it is
    const again = json(s);
    expect(adoptBalanced(again, minuet, 'piece:x')).toBe(again);
    expect(nextTask(again)!.bps).toBeDefined();
  });

  it('the trouble memory on the scheduler is derived from the log (bars failed on 2 days, not yet clean 3 times since)', () => {
    const s = adoptBalanced(storedBps(), minuet, 'piece:x');
    const tr = troubleOf(s);
    expect(Object.keys(tr).length).toBeGreaterThan(0);
    for (const b of troubleBars(s)) expect(tr[b].days.length).toBeGreaterThanOrEqual(2);
    // a fresh day of misses on one bar puts it there; three clean takes over it take it out
    let p = s;
    const b = 3;
    const miss = (at: string) => (p = recordRep(p, { ...nextTask(p)!, from: 2, to: 3 }, { acc: 0.5, timingOk: true, errorBar: b }, new Date(at)).state);
    const pass = (at: string) => (p = recordRep(p, { ...nextTask(p)!, from: 2, to: 3 }, { acc: 1, timingOk: true }, new Date(at)).state);
    miss('2026-12-20T10:00:00Z');
    miss('2026-12-21T10:00:00Z');
    expect(troubleBars(p)).toContain(p.bps!.canon?.[b] ?? b);
    pass('2026-12-21T10:01:00Z');
    pass('2026-12-21T10:02:00Z');
    pass('2026-12-21T10:03:00Z');
    expect(troubleBars(p)).not.toContain(p.bps!.canon?.[b] ?? b);
    expect(L(p).trouble).toBeUndefined();
  });

  it('a learned piece stored by the classic coach (no scheduler): adopted, its review run is the loop’s review state', () => {
    const raw: Stored = { ...classic(), done: true, fullRuns: ['2026-12-01', '2026-12-02'], maint: { step: 1, due: '2026-12-05', runs: 1 } };
    const s = adoptBalanced(raw, minuet, 'piece:x');
    expect(s.bps).toBeDefined();
    expect(hasClassic(s)).toBe(false);
    const d = startDay(s, '2026-12-10', { now });
    const t = nextTask(d)!;
    expect(t).toMatchObject({ kind: 'review', from: 0, tempo: SPOT.target, bps: { why: 'review' } });
    const r = recordRep(d, t, { acc: 1, timingOk: true }, now).state;
    expect(r.maint).toMatchObject({ step: 2 });
    expect(r.bps!.est.some((e, i) => e.mu !== d.bps!.est[i].mu)).toBe(true);
  });

  it('grep guards: the scheduler files never read a classic session field; "Practise these bars" never writes the trouble queue on the scheduler; the merge never reads totalUps', () => {
    for (const f of ['src/engine/piece/bps.ts', 'src/engine/piece/balanced.ts']) {
      // (code lines only; hasClassic is the one reader, and adoption reads the stored trouble memory once into the estimates)
      const lines = readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l) && !/^\s*!!\(s\.warm\?\.length/.test(l) && !/Object\.entries\(s\.trouble \?\? \{\}\)\) trouble\.set/.test(l) && !/delete s\.trouble/.test(l));
      const bad = lines.filter((l) => /\.(troubleQueue|warm|burst|focus|loop|upsInRow|repsOnCursor|totalUps)\b/.test(l) || /\bs0?\.trouble\b/.test(l));
      expect(bad, f).toEqual([]);
    }
    const stages = readFileSync('src/engine/piece/stages.ts', 'utf8');
    expect(stages).toMatch(/if \(isBalanced\(plan\)\) return \{ plan: balancedFirst\(/);
    expect(readFileSync('src/engine/piece/pieceMerge.ts', 'utf8')).not.toMatch(/totalUps \?\?/);
  });

  it('dropClassic leaves the scheduler, the log and the shared fields alone', () => {
    const raw = storedBps();
    const d = dropClassic(raw);
    expect(d.bps).toBe(raw.bps);
    expect(d.log).toBe(raw.log);
    expect([d.target, d.order, d.done]).toEqual([raw.target, raw.order, raw.done]);
    // (the chunks keep their segmentation and what the screens read; only the classic per-chunk fields go)
    const keep = (c: Chunk) => ({ id: c.id, kind: c.kind, from: c.from, to: c.to, tempo: c.tempo, status: c.status, best: c.best });
    expect(d.chunks.map(keep)).toEqual(raw.chunks.map(keep));
    expect(d.chunks.some((c) => LEGACY_CHUNK_KEYS.some((k) => k in c))).toBe(false);
  });

  it('the merge picks the plan that went further by its log alone (the classic step count is no tie-break)', () => {
    const base = adoptBalanced(storedBps(), minuet, 'piece:x');
    const a = { id: 'x', piece: minuet, plan: { ...base, totalUps: 99 } as Stored, addedAt: '' } as unknown as StoredPiece;
    const longer = { ...base, log: [...base.log, { ...base.log[base.log.length - 1] }] };
    const b = { id: 'x', piece: minuet, plan: longer, addedAt: '' } as unknown as StoredPiece;
    expect(mergeStoredPiece(a, b).plan.log.length).toBe(longer.log.length);
    expect(mergeStoredPiece(b, a).plan.log.length).toBe(longer.log.length);
  });
});
