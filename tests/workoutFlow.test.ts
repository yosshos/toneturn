// Owner report 2026-12-20 (live 0.233.1, piano, daily workout): the running workout's block-to-block flow.
//  - a block is never started with less than its floor left (a Repertoire block opened at 0:41);
//  - a step opened in a run (passed or not) is never offered again as the next Continue (the same items again);
//  - two consecutive rounds of a block never open with the identical item set.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { buildPath, type PathInput } from '../src/engine/path';
import { DA_FLOOR } from '../src/engine/blockFloors';
import { absorbShort, addSession, blockFloorMin, blockLeftMs, creditBlock, LIMITS, markTried, nextBlock, nextForBlock, noteRound, repeatsRound, roundSig, servedSteps, startRun, STEP_MIN, total, type Block, type WorkoutRun } from '../src/engine/workout2';
import { areaDef } from '../src/engine/areaMap';

const day = '2026-12-20';
const ear: Block = { id: 'ear', target: { kind: 'topic', topic: 'intervals-all', level: 1, axis: 'pitch' }, minutes: 5 };
const rep: Block = { id: 'rep', target: { kind: 'improv', mode: 'repertoire', piece: 'lib:x' }, minutes: 3 };
const keys: Block = { id: 'keys', target: { kind: 'keys' }, minutes: 4 };
const rung: Block = { id: 'rung', target: { kind: 'rung', rung: 'a', group: 'major' }, minutes: 2 };
const sec = 1000;

describe('a block is never started with less than its floor left', () => {
  it('the floors are the allocation floors (one module) and the technique step', () => {
    expect(blockFloorMin(rep.target)).toBe(DA_FLOOR.content);
    expect(blockFloorMin({ kind: 'game', game: 'rep-review', piece: 'p' })).toBe(DA_FLOOR.content);
    expect(blockFloorMin(keys.target)).toBe(STEP_MIN);
    expect(blockFloorMin(ear.target)).toBe(LIMITS.minBlock);
    // the planner's area floors come from the same constants
    expect([areaDef('keys', 'repertoire')?.da.floor, areaDef('keys', 'byear')?.da.floor, areaDef('keys', 'improv')?.da.floor]).toEqual([DA_FLOOR.piece, DA_FLOOR.light, DA_FLOOR.content]);
  });

  it('the report: the Repertoire block with 0:41 left (credit already in) is merged into the next block', () => {
    let r = startRun(day, [ear, rep, keys]);
    // 2:19 of the 3 minutes were credited before the block was reached (the day credit log): 0:41 left
    r = { ...r, used: { rep: 139 * sec } };
    r = addSession(r, 5 * 60000, 6, 6); // the ear block runs out: the run moves on
    expect(r.between).toBe('ear');
    expect(r.blocks[r.at].id).toBe('keys');
    // the 41 seconds joined the next block (rounded up to a whole minute); the Repertoire block ended where it stopped
    expect(r.blocks.find((b) => b.id === 'keys')!.minutes).toBe(5);
    expect(r.blocks.find((b) => b.id === 'rep')!.minutes).toBeCloseTo(139 / 60, 5);
    expect(blockLeftMs(r)).toBe(5 * 60000);
  });

  it('a block just over its floor is kept; just under is merged (drills: 1.5 min, repertoire / improvisation: 3 min)', () => {
    const at = (b: Block, left: number) => nextBlock({ ...startRun(day, [ear, b, { ...keys, id: 'k2' }]), at: 0, used: { [b.id]: b.minutes * 60000 - left * sec } });
    const rep5 = { ...rep, minutes: 5 };
    expect(at(rep5, 181).blocks[at(rep5, 181).at].id).toBe('rep'); // 3:01 left: kept
    expect(at(rep5, 179).blocks[at(rep5, 179).at].id).toBe('k2'); // 2:59 left: merged
    const dr = { ...keys, minutes: 4 };
    expect(at(dr, 91).blocks[at(dr, 91).at].id).toBe('keys'); // 1:31 left of a drill block: kept (floor 1:30)
    expect(at(dr, 89).blocks[at(dr, 89).at].id).toBe('k2'); // 1:29: merged
    expect(at(dr, 89).blocks.find((b) => b.id === 'k2')!.minutes).toBe(6); // the 1:29 joined, rounded up to 2 whole minutes
  });

  it('a short planned block that was never started leaves the run; its minutes join the next', () => {
    const short: Block = { id: 'rep2', target: { kind: 'improv', mode: 'repertoire' }, minutes: 2 };
    const r = nextBlock(startRun(day, [ear, short, keys]));
    expect(r.blocks.map((b) => b.id)).toEqual(['ear', 'keys']);
    expect(r.blocks[r.at].id).toBe('keys');
    expect(r.blocks[r.at].minutes).toBe(6);
    // a run that opens on one
    expect(startRun(day, [short, keys]).blocks.map((b) => b.id)).toEqual(['keys']);
  });

  it('the last block has no neighbour: a short remainder ends the workout, a block never started is dropped', () => {
    const r1 = nextBlock({ ...startRun(day, [ear, rep]), used: { rep: 150 * sec } });
    expect(r1.finished).toBe(true);
    expect(r1.blocks.find((b) => b.id === 'rep')!.minutes).toBeCloseTo(2.5, 5);
    const r2 = nextBlock(startRun(day, [ear, { ...rep, minutes: 2 }]));
    expect(r2.finished).toBe(true);
    expect(r2.blocks.map((b) => b.id)).toEqual(['ear']);
  });

  it('short blocks in a row join their neighbour until one holds its floor', () => {
    const r = nextBlock(startRun(day, [ear, { ...rep, id: 'r1', minutes: 2 }, { ...rep, id: 'r2', minutes: 2 }, keys]));
    // r1 (2 min) joins r2 (4 min, over the floor): r2 stays, r1 leaves
    expect(r.blocks.map((b) => b.id)).toEqual(['ear', 'r2', 'keys']);
    expect(r.blocks[r.at].minutes).toBe(4);
    const r3 = nextBlock(startRun(day, [ear, { ...rep, id: 'r1', minutes: 2 }, { ...rep, id: 'r2', minutes: 2 }, { ...rep, id: 'r3', minutes: 2 }, keys]));
    expect(r3.blocks.map((b) => b.id)).toEqual(['ear', 'r2', 'r3', 'keys']);
  });

  it('the total time is kept (what was merged is not lost) and credit never moves the run back', () => {
    const bs = [ear, rep, keys];
    let r = startRun(day, bs);
    r = { ...r, used: { rep: 139 * sec } };
    const before = total(bs) * 60000;
    r = creditBlock(r, 'ear', 5 * 60000);
    const planned = r.blocks.reduce((a, b) => a + b.minutes * 60000, 0);
    expect(planned).toBeGreaterThanOrEqual(before - 2 * 60000);
    expect(absorbShort(r)).toBe(absorbShort(absorbShort(r)));
  });
});

const pin: PathInput = { track: 'hobby', hidden: [], noSing: false, noMic: false, priorities: ['time', 'pitch', 'memory', 'reading', 'voice', 'creative', 'instrument'], packs: [], plays: [], minutes: 10, ratings: {}, events: [], facts: {}, keep: [], reviewDue: 0, now: new Date('2026-11-07T12:00:00Z') };
const view = buildPath(pin);

describe('Continue never opens the same items again', () => {
  const pathBlock: Block = { id: 'p', target: { kind: 'path' }, minutes: 6 };
  const pick = (r: WorkoutRun): string | null => {
    const nx = nextForBlock(r.blocks[r.at], view, servedSteps(r, undefined));
    return nx && 'step' in nx ? nx.step.step.id : null;
  };
  it('a step opened and not passed (no stars) is still served: the next Continue goes to another step', () => {
    let r = startRun(day, [pathBlock, keys]);
    const first = pick(r);
    expect(first).toBeTruthy();
    // the session was weak: nothing credited (steps stays empty) but the step was opened
    r = markTried(r, first!);
    expect(r.steps).toEqual([]);
    const second = pick(r);
    expect(second).not.toBe(first);
  });
  it('without the fix the same step would come back (the credited list alone)', () => {
    const r = startRun(day, [pathBlock, keys]);
    const first = nextForBlock(r.blocks[0], view, new Set(r.steps));
    const again = nextForBlock(r.blocks[0], view, new Set(r.steps));
    expect(JSON.stringify(first)).toBe(JSON.stringify(again));
  });
  it('two consecutive rounds of a block never repeat the identical item set', () => {
    const qs = [{ id: 'q1', kind: 'choice', answer: 3 }, { id: 'q2', kind: 'choice', answer: 5 }];
    const same = [{ id: 'z1', kind: 'choice', answer: 3, seed: 9 }, { id: 'z2', kind: 'choice', answer: 5, seed: 1 }];
    const other = [{ id: 'q1', kind: 'choice', answer: 4 }, { id: 'q2', kind: 'choice', answer: 5 }];
    expect(roundSig(qs)).toBe(roundSig(same));
    expect(roundSig(qs)).not.toBe(roundSig(other));
    let r = startRun(day, [ear, keys]);
    expect(repeatsRound(r, 'ear', roundSig(qs))).toBe(false);
    r = noteRound(r, 'ear', roundSig(qs));
    expect(repeatsRound(r, 'ear', roundSig(same))).toBe(true);
    expect(repeatsRound(r, 'ear', roundSig(other))).toBe(false);
    expect(repeatsRound(r, 'keys', roundSig(same))).toBe(false);
  });
  it('a run keeps its served and round records through the saved copy', () => {
    let r = startRun(day, [ear, keys]);
    r = noteRound(markTried(r, 's1'), 'ear', 'abc');
    const back = JSON.parse(JSON.stringify(r)) as WorkoutRun;
    expect(back.tried).toEqual(['s1']);
    expect(repeatsRound(back, 'ear', 'abc')).toBe(true);
    expect(rung.minutes).toBe(2);
  });
});
