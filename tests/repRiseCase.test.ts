// Owner 2026-12-21: Repertoire (classical track) rose 0 -> 1 at End session; the third learned piece was Clementi Op.36 No.1 in
// C, one clean whole run at 101 (credited below its target). The target is the editorial 120 (not the typesetter's 156) and the
// credit is rule B's (accuracy x tempo share, memory piece-credit-rule-b); the card says why.
import { describe, expect, it } from 'vitest';
import { repertoireArea } from '../src/engine/progressView';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { RepPieceLike } from '../src/engine/repertoireArea';
import { riseWhy } from '../src/engine/riseWhy';
import { afterRunLine, repPageLines } from '../src/ui/RepShelf';

const NOW = Date.parse('2026-12-21T16:21:00Z');
const run = (at: string, end: number, tempo: number, target: number, acc = 1): RepLog => ({ at, chunk: 'w', tempo, acc, clean: true, from: 0, to: end, u: tempo / target }) as RepLog;
const plan = (target: number, end: number, log: RepLog[], done: boolean): PlanState =>
  ({ target, chunks: [{ id: 'w', kind: 'chunk', from: 0, to: end, tempo: target, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['w'], cursor: 'w', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-13', fullRuns: [], done, log }) as unknown as PlanState;
const piece = (libId: string, target: number, end: number, tempo: number, at: string, done: boolean, acc = 1): RepPieceLike => ({ id: `lib:${libId}`, libId, instrument: 'piano', plan: plan(target, end, [run(at, end, tempo, target, acc)], done) });

const others = [
  piece('kohler-190-27', 120, 31, 120, '2026-12-13T16:24:36Z', true),
  piece('minuet-g-anh114', 140, 63, 138, '2026-12-13T15:35:36Z', true),
  piece('czerny-599-21', 120, 63, 120, '2026-12-18T16:00:05Z', true),
  piece('behr-in-may', 96, 31, 96, '2026-12-17T06:31:00Z', true),
];
const clementi = piece('clementi-36-1-i', 120, 75, 101, '2026-12-21T16:02:35Z', false, 0.97);
const src = (pieces: RepPieceLike[]) => ({ pieces, now: NOW, track: 'classical' }) as never;

describe('the owner case: Repertoire rises with a piece whose clean whole run is below its target', () => {
  it('level 1 with the Clementi run, none without it', () => {
    expect(repertoireArea('keys', src([...others, clementi]))!.row.level).toBe(1);
    expect(repertoireArea('keys', src(others))!.row.level ?? 0).toBeLessThan(1);
  });
  it('the why names Clementi, its tempo of the target and what it counts at, with the pieces beside it', () => {
    const a = repertoireArea('keys', src([...others, clementi]))!;
    const pcs = a.inp.pieces.map((p) => ({ id: p.key, libId: p.libId, plan: { target: 120, rep: { learned: { u: p.state.u ?? 1, tier: p.state.tier ?? 1, acc: p.state.acc ?? 1, runs: [], at: p.state.at ?? '' } } } }));
    const w = riseWhy({ area: 'repertoire', at: '2026-12-21T16:20:10.157Z', to: 1 }, { pieces: pcs as never });
    expect(w).toMatchObject({ kind: 'pieces', newest: { libId: 'clementi-36-1-i', tempo: 101, target: 120, level: 1, acc: 97, slower: true } });
    expect(w!.kind === 'pieces' && w!.with.length).toBe(2);
  });
  it('a piece credited below its target is labelled by what it counts at, never "learned" (the page line and the take line)', () => {
    const l = repPageLines(clementi, 'en', NOW);
    expect(l.state).toMatch(/^Counts at Level 1 · .*♩101.* of 120 \(84%\), .*97%.* notes$/);
    expect(l.state).not.toMatch(/Learned/);
    expect(repPageLines(clementi, 'he', NOW).state).toMatch(/^נספרת ברמה 1/);
    expect(repPageLines(others[0], 'en', NOW).state).toMatch(/^Learned/);
    const after = { state: 'learned' as const, tierHW: 1, u: 101 / 120 };
    expect(afterRunLine({ state: 'learning', tierHW: null, u: null }, after, 120, 'en')).toMatch(/^Counts at Level 1 · .*101.* of 120$/);
    expect(afterRunLine({ state: 'learning', tierHW: null, u: null }, { ...after, u: 1 }, 120, 'en')).toMatch(/^Learned at/);
  });
});
