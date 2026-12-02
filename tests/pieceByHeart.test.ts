// SPEC-BADGES B7 (R03, D14): the piece coach's From-memory whole-piece run, clean at the target tempo with the score
// hidden, writes the `piece:` / `piecebpm:` badge facts; a cue start, a shown-score take or a slower run never does.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { byHeartRun } from '../src/ui/Pieces';
import { BADGE_DEFS } from '../src/engine/badgeCatalog';
import { clearFactsQueue, pendingFacts } from '../src/storage/factsOutbox';
import { badgeEvidence } from '../src/storage/badgeEvidence';

const run = { from: 0, to: 15, tempo: 92, kind: 'join' as const };

describe('which memory take counts as by heart', () => {
  it('the whole-piece run, clean, at or above the target tempo', () => {
    expect(byHeartRun({ memory: 'run' }, run, true, 92)).toEqual({ bars: 16, bpm: 92 });
    expect(byHeartRun({ memory: 'run' }, run, true, 80)).toEqual({ bars: 16, bpm: 92 });
  });
  it('never a miss, a cue start, a shown-score take, a slower run or a part of the piece', () => {
    expect(byHeartRun({ memory: 'run' }, run, false, 92)).toBeNull();
    expect(byHeartRun({ memory: 'start' }, { ...run, kind: 'chunk' as const }, true, 92)).toBeNull();
    expect(byHeartRun({}, run, true, 92)).toBeNull();
    expect(byHeartRun({ memory: 'run' }, run, true, 100)).toBeNull();
    expect(byHeartRun({ memory: 'run' }, { ...run, from: 4 }, true, 92)).toBeNull();
  });
  it('the coach calls it only in the memory branch; the memo checklist never writes a piece fact', () => {
    const src = readFileSync('src/ui/Pieces.tsx', 'utf8');
    const mem = src.slice(src.indexOf("if (out.kind === 'memory') {"), src.indexOf('return after(out.plan, out.flow', src.indexOf("if (out.kind === 'memory') {")));
    expect(mem).toContain('byHeartRun(ft, task, out.clean, plan.target)');
    expect(src.match(/onByHeart\?\.\(/g)?.length).toBe(1);
    expect(readFileSync('src/engine/practiceMethod.ts', 'utf8')).not.toMatch(/piece:|recordPieceMemory/);
  });
  it('R03 is on the shelf and reads the piece: facts', () => {
    const r03 = BADGE_DEFS.find((d) => d.id === 'R03')!;
    expect(r03.off).toBeUndefined();
  });
});

describe('the store writes the facts locally first, with evidence and a queued put', () => {
  beforeEach(() => clearFactsQueue());
  it('piece:<id> (first, bars) and piecebpm:<id> (max, bpm)', async () => {
    const { ProgressStore } = await import('../src/storage/progress');
    const { memoryKV } = await import('../src/storage/kv');
    const store = new ProgressStore(memoryKV());
    const at = '2026-12-02T10:00:00.000Z';
    const p = await store.recordPieceMemory('bach-prelude-c', 35, 66, at);
    expect(p.badgeFacts?.['piece:bach-prelude-c']).toEqual({ v: 35, at });
    expect(p.badgeFacts?.['piecebpm:bach-prelude-c']).toEqual({ v: 66, at });
    expect(Object.keys(pendingFacts())).toEqual(expect.arrayContaining(['piece:bach-prelude-c', 'piecebpm:bach-prelude-c']));
    expect(badgeEvidence().has(`fact:piece:bach-prelude-c@${at}`)).toBe(true);
    // a faster run later raises the tempo, the first date stays
    const q = await store.recordPieceMemory('bach-prelude-c', 35, 72, '2026-12-05T10:00:00.000Z');
    expect(q.badgeFacts?.['piece:bach-prelude-c']?.at).toBe(at);
    expect(q.badgeFacts?.['piecebpm:bach-prelude-c']?.v).toBe(72);
    // a key the server would refuse (> 64 characters) is not written
    const long = 'x'.repeat(60);
    const r = await store.recordPieceMemory(long, 8, 60, at);
    expect(r.badgeFacts?.[`piece:${long}`]).toBeUndefined();
  });
});
