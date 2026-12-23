// SPEC-TAKE-VERDICT §6.4 (owner 2026-12-23): no pass, level or learned piece is lost when the rule changes. A stored take keeps
// what it was given on its day (clean, its accuracy, its tempo); nobody counts it again. Two proofs:
//   1. real stored records (the owner's piece logs and a scale's own, tests/fixtures; made-up rows for the old ear rounds) read
//      through the take record, the repertoire and the learned run give the SAME answers as the code before this rule did
//      (tests/fixtures/storedVerdicts.json, written by the build of 2026-12-23 b880f6f42);
//   2. no module that reads a store can count errors or grade a take: the counters are out of its reach.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { drillTakes, earTakes, mySongTakes, pieceReadTakes, pieceTakes } from '../src/engine/takes/read';
import { learnedRun, runOk, type PlanState, type RepLog } from '../src/engine/piece/coach';
import { creditedTier, repStateOf, type RepCtx } from '../src/engine/piece/repState';
import type { StoredPiece } from '../src/storage/pieceStore';
import type { LessonResult } from '../src/storage/progress';
import type { ItemState } from '../src/engine/drills/types';

const json = <T>(f: string): T => JSON.parse(readFileSync(join(__dirname, 'fixtures', f), 'utf8')) as T;
const GOLDEN = join(__dirname, 'fixtures', 'storedVerdicts.json');

type Fix = { target: number; log: RepLog[]; order?: string[]; chunksAfter?: PlanState['chunks'] };
const czerny = json<{ plan: PlanState }>('czerny599-21-2026-12-17.json').plan;
/** A whole-run log at the edge of the bar: what was clean at 95 % with keys added (never counted then), what was almost. */
const edge: PlanState = {
  ...czerny,
  done: false,
  log: [
    { at: '2026-12-10T10:00:00Z', chunk: 'full', from: 0, to: 63, tempo: czerny.target, acc: 0.952, clean: true, bar: null, stops: 0, restarts: 0, u: 1 },
    { at: '2026-12-11T10:00:00Z', chunk: 'full', from: 0, to: 63, tempo: czerny.target, acc: 0.95, clean: true, bar: 3, stops: 0, restarts: 1, u: 1 },
    { at: '2026-12-12T10:00:00Z', chunk: 'full', from: 0, to: 63, tempo: czerny.target, acc: 0.93, clean: false, bar: 3, stops: 0, restarts: 0, u: 1 },
    { at: '2026-12-13T10:00:00Z', chunk: 'full', from: 0, to: 63, tempo: czerny.target, acc: 0.99, clean: false, bar: 3, stops: 1, restarts: 0, u: 1 },
  ] as unknown as RepLog[],
};
const ctx = { level: 3, verified: true, model: null, now: '2026-12-23T10:00:00Z' } as unknown as RepCtx;
const stored = (id: string, plan: PlanState): StoredPiece => ({ id, plan, flow: { v: 1, met: true, timing: 'strict', marked: [], chunks: {}, memory: {} } }) as unknown as StoredPiece;
const planOf = (f: Fix): PlanState => ({ target: f.target, chunks: f.chunksAfter ?? [], order: f.order ?? [], log: f.log }) as unknown as PlanState;
/** Ear rounds as old rows kept them: a first-try share, no items. */
const ear = [10, 9, 8, 7].map((k) => ({ lessonId: `ear-${k}`, at: `2026-11-0${11 - k}T10:00:00Z`, kind: 'ear', firstTry: k, total: 10, xp: 5 })) as unknown as LessonResult[];

function answers(): Record<string, unknown> {
  const pieces: Record<string, PlanState> = {
    czerny,
    edge,
    ...Object.fromEntries(['minuetSession-2026-12-13.json', 'kohlerSession-2026-12-13.json', 'inMaySession-2026-12-13.json'].map((f) => [f.split('-')[0], planOf(json<Fix>(f))])),
  };
  const out: Record<string, unknown> = {};
  for (const [id, plan] of Object.entries(pieces)) {
    const ts = pieceTakes([stored(id, plan)]);
    out[`${id}: takes`] = ts.map((t) => `${t.at} ${t.verdict} ${t.accuracy}`);
    out[`${id}: reads`] = pieceReadTakes([stored(id, plan)]).map((t) => `${t.at} ${t.verdict} ${t.accuracy}`);
    out[`${id}: runs`] = plan.log.map((e) => `${e.at} ${runOk(e)} ${learnedRun(e, e.from ?? 0, e.to ?? 0, e.to ?? 0, plan.target)} ${JSON.stringify(creditedTier(e.u ?? 0.8, ctx, e.acc))}`);
  }
  for (const [id, plan] of Object.entries({ czerny, edge })) {
    const r = repStateOf(plan, ctx);
    out[`${id}: repertoire`] = { state: r.state, u: r.u, acc: r.acc, tier: r.tier, tierHW: r.tierHW, sections: r.sections };
  }
  const items = json<{ items: Record<string, ItemState> }>('drillReplay1209.json').items;
  out['scales: takes'] = drillTakes(items).map((t) => `${t.at} ${t.itemId} ${t.verdict} ${t.bpm}`);
  out['ear: takes'] = earTakes(ear).map((t) => `${t.itemId} ${t.verdict} ${t.accuracy}`);
  out['my song: takes'] = mySongTakes([], [{ id: 's', takes: [], verdicts: [] } as never]).length;
  return out;
}

describe('what is stored stays as it was given (SPEC-TAKE-VERDICT §6.4)', () => {
  const now = answers();
  if (process.env.STORED_WRITE) writeFileSync(GOLDEN, JSON.stringify(now, null, 1) + '\n');
  it('the records are real: hundreds of takes, clean ones among them, learned runs too', () => {
    const all = Object.entries(now).filter(([k]) => /takes$/.test(k)).flatMap(([, v]) => (Array.isArray(v) ? (v as string[]) : []));
    expect(all.length).toBeGreaterThan(400);
    expect(all.filter((x) => / clean /.test(x)).length).toBeGreaterThan(100);
    expect((now['edge: runs'] as string[]).filter((x) => / true true /.test(x))).toHaveLength(2);
  });
  it('every stored take, run, section and tier reads as it did before the rule', () => {
    expect(existsSync(GOLDEN)).toBe(true);
    expect(JSON.parse(JSON.stringify(now))).toEqual(JSON.parse(readFileSync(GOLDEN, 'utf8')));
  });
  it('a learned piece is learned by its stored run, whatever the run would count today', () => {
    expect(repStateOf(edge, ctx).state).toBe(repStateOf({ ...edge, log: edge.log.slice(0, 1) }, ctx).state);
    expect(learnedRun(edge.log[0], 0, 63, 63, edge.target)).toBe(true);
  });
});

describe('no reader of a store can count a take again', () => {
  const SRC = join(__dirname, '..', 'src');
  const walk = (d: string): string[] => readdirSync(d).flatMap((x) => (statSync(join(d, x)).isDirectory() ? walk(join(d, x)) : [join(d, x)])).filter((f) => /\.tsx?$/.test(f));
  const COUNT = /from '[^']*\/verdict\/(?:count|take)'|\b(?:countErrors|takeErrors|recount|judgeTake|flexJudge|analyzeTake|analyzeFree)\s*\(/;
  it('storage, cloud, the take record, levels, progress and measures never reach the count', () => {
    const readers = [...walk(join(SRC, 'storage')), ...walk(join(SRC, 'cloud')), ...walk(join(SRC, 'engine', 'takes')), ...['progressView.ts', 'credit.ts', 'badges.ts', 'path.ts', 'drills/measure.ts', 'drills/ladder.ts', 'drills/itemStatus.ts', 'piece/repState.ts', 'piece/coach.ts', 'piece/pieceMerge.ts'].map((f) => join(SRC, 'engine', f)).filter(existsSync)];
    expect(readers.length).toBeGreaterThan(20);
    const bad = readers.filter((f) => COUNT.test(readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n'))).map((f) => relative(SRC, f));
    expect(bad).toEqual([]);
  });
});
