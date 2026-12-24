// The learning balance between the hands (owner 2026-12-24; docs/SPEC-HAND-LOAD.md): ONE rule, practice/handTurn.ts, for every module.
// The case that started it: a played workout gave 19 right-hand takes in a row on broken 3rds (its level lists the right hand only)
// and 18 of one right-hand lick. Here: the rule itself; each module with the real coach (list runs, licks, one exercise's climb,
// By topic, the key session, a piece's hands-separate passes); what may never happen; and the guard that nobody keeps a rule of his own.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EVEN_MS, exerciseOver, HAND_TURN_MS, handShares, noteHandTake, openingHand, turnOver, WEAK_HAND_SHARE, type HandState } from '../src/engine/practice/handTurn';
import { baseLevel, eachHand, handOf, isTwin, practisedMs, twinOf } from '../src/engine/drills/eachHand';
import { itemTargetBpm, specDrills, targetBpmOf } from '../src/engine/drills/plan';
import { cellItemIds } from '../src/engine/drills/keyMatrix';
import { ALMOST, CLEAN, MIXED, P, SLOPPY, T0, WEAK_L, cellOf, matrix, planBlocks, playCells, playKey, playTopic, sum, topicFam, type HandRun } from './handTurn/sim';
import { initFlow, meet, preStageOf, recordPre } from '../src/engine/piece/stages';
import { initPlan } from '../src/engine/piece/coach';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';

const TURN_MIN = HAND_TURN_MS / 60_000;
/** A turn ends at the end of a take: the longest one of these runs (minutes), and a variation of it that comes in between. */
const OVER = 1.2;
const EQ = { R: 1, L: 1 };
const after = (...xs: [string, 'R' | 'L' | 'RL', number][]): HandState => {
  let s: HandState | undefined;
  let t = 0;
  for (const [ex, hands, min] of xs) s = noteHandTake(s, { ex, hands, elapsed: (t += min * 60_000), musicMs: min * 60_000 });
  return s!;
};

describe('the rule', () => {
  it('is time, never a count: twelve short takes and three long ones end the turn at the same moment', () => {
    const many = after(...Array.from({ length: 11 }, () => ['a', 'R', 0.18] as ['a', 'R', number]));
    const few = after(['a', 'R', 0.7], ['a', 'R', 0.7]);
    for (const s of [many, few]) expect(turnOver(s, { ex: 'a', h: 'R', shares: EQ, left: Infinity })).toBe(false);
    for (const s of [noteHandTake(many, { ex: 'a', hands: 'R', elapsed: many.clock + 12_000, musicMs: 12_000 }), noteHandTake(few, { ex: 'a', hands: 'R', elapsed: few.clock + 42_000, musicMs: 42_000 })])
      expect(turnOver(s, { ex: 'a', h: 'R', shares: EQ, left: Infinity })).toBe(true);
  });
  it('a short block leaves the other hand its turn: half of it, whatever the turn could be', () => {
    // two minutes in all: one is this hand's
    expect(turnOver(after(['a', 'R', 0.9]), { ex: 'a', h: 'R', shares: EQ, left: 1.1 * 60_000 })).toBe(false);
    expect(turnOver(after(['a', 'R', 1.05]), { ex: 'a', h: 'R', shares: EQ, left: 0.95 * 60_000 })).toBe(true);
    // both had theirs: no more switching for the last seconds
    expect(turnOver(after(['a', 'L', 1], ['a', 'R', 1]), { ex: 'a', h: 'R', shares: EQ, left: 0 })).toBe(false);
  });
  it('after a miss the hand plays it again once, then the turn goes: the share is over, clean or not', () => {
    const o = { ex: 'a', h: 'R' as const, shares: EQ, ok: false };
    // three minutes in all: the share is over in the third take, a miss: one more; that one missed too: the left hand's
    const three = after(['a', 'R', 0.6], ['a', 'R', 0.6], ['a', 'R', 0.6]);
    expect(turnOver(three, { ...o, left: 1.2 * 60_000 })).toBe(false);
    expect(turnOver(three, { ...o, left: 1.2 * 60_000, ok: true })).toBe(true);
    expect(turnOver(after(['a', 'R', 0.6], ['a', 'R', 0.6], ['a', 'R', 0.6], ['a', 'R', 0.4]), { ...o, left: 0.8 * 60_000 })).toBe(true);
    // the whole turn used, the same
    expect(turnOver(after(['a', 'R', TURN_MIN - 0.2], ['a', 'R', 0.4]), { ...o, left: Infinity })).toBe(false);
    expect(turnOver(after(['a', 'R', TURN_MIN - 0.2], ['a', 'R', 0.4], ['a', 'R', 0.4]), { ...o, left: Infinity })).toBe(true);
  });
  it('the practice an item has counts its free takes too', () => {
    const at = '2026-12-23T08:00:00.000Z';
    expect(practisedMs({ takes: 1, takeLog: [{ at, ms: 20_000 }], stageLog: [{ at }, { at }] }, 30_000)).toBe(80_000);
    expect(practisedMs({ takes: 0, stageLog: [{ at }, { at }] }, 30_000)).toBe(60_000);
  });
  it('hands together ends a turn, a pause adds nothing to it', () => {
    expect(after(['a', 'R', 1.5], ['a', 'RL', 0.5]).run).toBeNull();
    // ten minutes away after a 20 s take: the take, and at most the idle allowance
    const s = noteHandTake(undefined, { ex: 'a', hands: 'R', elapsed: 600_000, musicMs: 20_000 });
    expect(s.run!.ms).toBeLessThanOrEqual(35_000);
  });
  it('the weaker hand: up to 2 : 1, never past it; a hand never clean is new, not weak', () => {
    expect(handShares({ R: 100, L: 95 })).toEqual(EQ);
    expect(handShares({ R: 100, L: 0 })).toEqual(EQ);
    const w = handShares({ R: 100, L: 80 });
    expect(w.L).toBeGreaterThan(1);
    expect(w.L).toBeLessThan(WEAK_HAND_SHARE);
    expect(handShares({ R: 40, L: 100 })).toEqual({ R: WEAK_HAND_SHARE, L: 1 });
    // the stronger hand's turn is the shorter one
    const sh = { R: 1, L: 2 };
    expect(turnOver(after(['a', 'R', TURN_MIN / 2]), { ex: 'a', h: 'R', shares: sh, left: Infinity })).toBe(true);
    expect(turnOver(after(['a', 'L', TURN_MIN / 2]), { ex: 'a', h: 'L', shares: sh, left: Infinity })).toBe(false);
  });
  it('the opening hand: not the one whose turn is just used, then the less practised, then the rested one', () => {
    expect(openingHand(after(['b', 'L', TURN_MIN]), { ex: 'a', shares: EQ, past: { R: 9e6, L: 0 }, dflt: 'R' })).toBe('R');
    expect(openingHand(undefined, { ex: 'a', shares: EQ, past: { R: 60_000, L: 0 }, dflt: 'R' })).toBe('L');
    expect(openingHand(after(['b', 'R', 1]), { ex: 'a', shares: EQ, dflt: 'R' })).toBe('L');
    expect(openingHand(undefined, { ex: 'a', shares: EQ, dflt: 'R' })).toBe('R');
    // a long one-sided past is not paid back at once: at most 2 : 1 inside a session
    const s = after(['a', 'L', 1.5], ['a', 'RL', 0.1], ['a', 'L', 1.5], ['a', 'RL', 0.1]);
    expect(openingHand(s, { ex: 'a', shares: EQ, past: { R: 9e6, L: 0 }, dflt: 'L' })).toBe('R');
  });
  it('an exercise with one form only: its part of the block, never under a turn, and only when another one waits', () => {
    const s = after(['lick', 'R', TURN_MIN + 0.1]);
    expect(exerciseOver(s, { ex: 'lick', left: 60_000, waiting: 0 })).toBe(false);
    expect(exerciseOver(s, { ex: 'lick', left: 60_000, waiting: 3 })).toBe(true);
    // ten minutes left and one more exercise: half of the block each
    expect(exerciseOver(s, { ex: 'lick', left: 10 * 60_000, waiting: 1 })).toBe(false);
  });
});

describe('the other hand\'s form (eachHand.ts): served for the balance, never asked for', () => {
  const thirds = P.find((f) => f.id === 'k-sharm')!.levels.find((l) => l.specs.some((s) => s.kind === 'hl-3b'))!;
  it('broken 3rds of the harmonised scale: the left hand the key session teaches joins the right-hand level', () => {
    const cell = cellOf((c) => c.level.specs.some((s) => s.kind === 'hl-3b'));
    const l = eachHand(cell.level);
    expect(cell.level.specs.map((_, k) => handOf(cell.level, k))).toEqual(['R']);
    expect(l.specs.map((_, k) => handOf(l, k))).toEqual(['R', 'L']);
    expect([twinOf(l, 0), twinOf(l, 1), isTwin(l, 0), isTwin(l, 1)]).toEqual([1, 0, false, true]);
    // the item ids and targets are the ones the item has everywhere
    const [r, lh] = [0, 1].map((k) => specDrills(l, k, 'fifths-up')[0]);
    expect(lh.itemId).toBe(r.itemId.replace(':R', ':L'));
    expect(targetBpmOf(l, lh)).toBe(targetBpmOf(cell.level, r));
    expect(itemTargetBpm(lh)).toBeGreaterThan(0);
    // the cell's own items (its pass, its need, its minutes) are what they were
    expect(cellItemIds(cell)).toEqual([r.itemId]);
    expect(baseLevel(l)).toBe(cell.level);
    expect(eachHand(cell.level)).toBe(l);
    expect(thirds.specs.every((s) => s.hands === 'R')).toBe(true);
  });
  it('no left-hand form is made up: a twin is an item the catalogue (or the key session) already has; licks, first steps and note reading get none', () => {
    const ids = new Set(P.flatMap((f) => f.levels.flatMap((l) => l.specs.flatMap((_, k) => specDrills(l, k, 'fifths-up').slice(0, 1).map((d) => d.itemId.replace(/:\d+:/, ':K:'))))));
    let twins = 0;
    for (const f of P)
      for (const l0 of f.levels) {
        const l = eachHand(l0);
        l.specs.forEach((s, k) => {
          if (!isTwin(l, k)) return;
          twins++;
          const id = specDrills(l, k, 'fifths-up')[0].itemId.replace(/:\d+:/, ':K:');
          expect(ids.has(id) || /^k-sharm:hl-(3b|ta|7a):K:L/.test(id), `${l.id} ${id}`).toBe(true);
          expect(['k-first', 'k-read', 'k-bebop', 'k-phrase', 'k-vocab'].includes(String(s.family)), `${l.id} ${id}`).toBe(false);
        });
      }
    expect(twins).toBeGreaterThan(5);
  }, 180_000); // (every level's drills are built: about 60 s alone on the laptop)
});

// ───────────────────────────────────────────── every module, with the real coach ─────────────────────────────────────────────
const both = (r: HandRun) => r.takes.filter((t) => t.hands !== 'RL');
const third = cellOf((c) => c.level.specs.some((s) => s.kind === 'hl-3b'));
const oneOct = cellOf((c) => (c.level.specs as { kind?: string; hands?: string; octaves?: number }[]).some((s) => s.kind === 'scale' && s.hands === 'R' && s.octaves === 1));
const uniq = (() => {
  const seen = new Set<string>();
  return matrix({}, 4).filter((c) => c.root === 0 && c.group === 'major' && !seen.has(c.rung) && !!seen.add(c.rung));
})();
const licks = uniq.filter((c) => /bebop|harrisline|tpair/.test(c.level.id) && c.level.specs.every((s) => s.hands === 'R'));
const twoHand = uniq.filter((c) => c.level.specs.some((s) => s.hands === 'R') && c.level.specs.some((s) => s.hands === 'L') && c.level.id !== oneOct.level.id);
const SEEDS = [1, 2, 3, 4];

describe('every module gives each hand its turn (the real coach, a clean climber, a weak left hand, a sloppy player)', () => {
  const blocks: [string, (L: typeof CLEAN, seed: number) => HandRun, number][] = [
    ['the workout\'s technique block on broken 3rds (19 right-hand takes in a row, 2026-12-24)', (L, s) => playCells([third], uniq.filter((c) => /k-sharm-(5|7|9)$/.test(c.level.id)), L, 9, { seed: s }), TURN_MIN + OVER],
    ['one exercise\'s climb', (L, s) => playCells([oneOct], [], L, 7, { seed: s }), TURN_MIN + OVER],
    // (a rotation: an exercise not yet played clean twice keeps the visit, so a run may take the visit's end with it)
    ['three exercises in rotation', (L, s) => playCells(twoHand.slice(0, 3), twoHand.slice(3, 6), L, 12, { seed: s }), 2 * TURN_MIN + OVER],
  ];
  for (const [name, f, cap] of blocks)
    for (const L of [CLEAN, WEAK_L, SLOPPY])
      it(`${name}: ${L.name}`, () => {
        let R = 0;
        let left = 0;
        for (const seed of SEEDS) {
          const r = f(L, seed);
          const x = sum(r);
          expect(x.pairRun, `seed ${seed}: ${x.seq}`).toBeLessThanOrEqual(cap);
          expect(new Set(both(r).map((t) => t.hands)), x.seq).toEqual(new Set(['R', 'L']));
          R += x.R;
          left += x.L;
        }
        // neither hand gets more than twice the other's time, over the four runs
        expect(Math.max(R, left) / Math.min(R, left), `R ${R.toFixed(1)} L ${left.toFixed(1)} min`).toBeLessThanOrEqual(WEAK_HAND_SHARE);
      }, 60_000);

  it('a short block (2, 3, 4, 5 minutes) gives each hand takes, whatever they are: all clean, mixed, all "almost"', () => {
    const bad: string[] = [];
    const cells: [string, (typeof uniq)[number]][] = [['broken 3rds', third], ['one octave', oneOct], ...twoHand.slice(0, 3).map((c): [string, (typeof uniq)[number]] => [c.level.id, c])];
    for (const [name, cell] of cells)
      for (const min of [2, 3, 4, 5])
        for (const L of [CLEAN, MIXED, ALMOST])
          for (const seed of SEEDS)
            for (const known of [false, true]) {
              // (known: the same block was played the day before)
              const items = known ? playCells([cell], [], L, min, { seed: seed + 9, now: T0 - 24 * 3_600_000 }).items : {};
              const r = playCells([cell], [], L, min, { seed, items });
              const hands = both(r).map((t) => t.hands).join('');
              if (both(r).length >= 4 && !(hands.includes('R') && hands.includes('L'))) bad.push(`${name} ${min} min, ${L.name}, seed ${seed}${known ? ', known' : ''}: ${hands}`);
            }
    expect(bad).toEqual([]);
  }, 120_000);

  it('a lick is the right hand\'s: after its part of the block another exercise, never a forced left-hand form, never back to it', () => {
    for (const L of [CLEAN, WEAK_L, SLOPPY])
      for (const seed of SEEDS) {
        const r = playCells(licks.slice(0, 1), licks.slice(1, 5), L, 9, { seed });
        expect(r.takes.every((t) => t.hands === 'R')).toBe(true);
        // (a spot parked after misses is revisited every few takes, coach.ts REVIEW_EVERY: that is its own rule)
        const order = r.takes.filter((t) => t.kind === 'main').map((t) => t.level).filter((x, i, a) => x !== a[i - 1]);
        expect(new Set(order).size, order.join(' ')).toBe(order.length);
        expect(order.length, order.join(' ')).toBeGreaterThanOrEqual(3);
        const min = new Map<string, number>();
        for (const t of r.takes) if (t.kind === 'main') min.set(t.level, (min.get(t.level) ?? 0) + t.min);
        for (const [l, m] of min) expect(m, l).toBeLessThanOrEqual(TURN_MIN + OVER);
      }
  }, 60_000);

  it('the day\'s own plan: no block with an exercise for each hand is one hand\'s alone', () => {
    for (const b of planBlocks({}, 30))
      for (const L of [CLEAN, WEAK_L, SLOPPY]) {
        const r = playCells(b.cells, b.reserve, L, b.minutes);
        const x = sum(r);
        expect(x.pairRun, `${b.axis}: ${x.seq}`).toBeLessThanOrEqual(TURN_MIN + OVER);
      }
  }, 60_000);

  it('By topic: each key of a level with a form for each hand opens on the hand owed; both hands practise', () => {
    // (scales in one octave: the level with a right-hand and a left-hand item)
    const i = topicFam('scales').levels.findIndex((l) => l.specs.some((s) => s.hands === 'R') && l.specs.some((s) => s.hands === 'L'));
    for (const L of [CLEAN, SLOPPY]) {
      const r = playTopic(topicFam('scales', i, 1), L, 12);
      const x = sum(r);
      expect(x.pairRun, x.seq).toBeLessThanOrEqual(2 * TURN_MIN + OVER);
      expect(Math.max(x.R, x.L) / Math.max(0.1, Math.min(x.R, x.L)), x.seq).toBeLessThanOrEqual(WEAK_HAND_SHARE);
    }
  });

  it('the key session: a speed stage with an item for each hand changes hands inside the visit too', () => {
    for (const [tier, min] of [[1, 15], [3, 30], [5, 45]] as const)
      for (const seed of SEEDS) {
        const x = sum(playKey(tier, CLEAN, min, { seed }));
        // (a take of the approach lick or a swing pass stands inside the visit: one more take)
        expect(x.pairRun, `Level ${tier}, seed ${seed}: ${x.seq}`).toBeLessThanOrEqual(TURN_MIN + OVER + 0.6);
        expect(Math.max(x.R, x.L) / Math.min(x.R, x.L), `R ${x.R.toFixed(1)} L ${x.L.toFixed(1)}`).toBeLessThanOrEqual(WEAK_HAND_SHARE);
      }
  }, 60_000);

  it('a piece, hands apart: a right hand whose clean pass does not come gives the turn to the left after its time, and gets it back', async () => {
    const item = libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!;
    const p = await loadLibraryPiece(item);
    const plan = initPlan(p, { target: 100 } as never, '2026-12-24');
    let flow = meet(initFlow(p, plan, 'strict'), true);
    const id = plan.order[0];
    flow = recordPre(plan, flow, id, 'probe', { acc: 0.5 }).flow;
    const seq: string[] = [];
    for (let i = 0; i < 16; i++) {
      const pre = preStageOf(plan, flow, p, id)!;
      seq.push(pre);
      flow = recordPre(plan, flow, id, pre, { acc: 0.6, ms: 30_000 }).flow;
    }
    expect(seq.slice(0, 4)).toEqual(Array(4).fill('hands-R'));
    expect(seq.slice(4, 8)).toEqual(Array(4).fill('hands-L'));
    expect(seq.slice(8, 12)).toEqual(Array(4).fill('hands-R'));
    // clean: the hand is done and the other one goes; both done: hands together, the memory of the turns gone
    flow = recordPre(plan, flow, id, 'hands-R', { acc: 1, ms: 30_000 }).flow;
    expect(preStageOf(plan, flow, p, id)).toBe('hands-L');
    flow = recordPre(plan, flow, id, 'hands-L', { acc: 1, ms: 30_000 }).flow;
    expect(preStageOf(plan, flow, p, id)).toBe('rubato');
    expect(flow.chunks[id].hs).toBeUndefined();
    // a pass without a length (a take made of stops) moves no turn
    expect(recordPre(plan, meet(initFlow(p, plan, 'strict'), true), id, 'hands-R', { acc: 0.5, stopped: true }).flow.chunks[id].hs).toBeUndefined();
  });
});

describe('what the balance may never do', () => {
  const run = (L: typeof CLEAN, seed: number) => playCells([third], uniq.filter((c) => /k-sharm-(5|7|9)$/.test(c.level.id)), L, 12, { seed });
  it('each hand comes back where it left: a clean take climbs, the hand\'s next one is never slower than its last clean one', () => {
    for (const r of [run(CLEAN, 1), playCells([oneOct], [], CLEAN, 7), playCells(twoHand.slice(0, 3), [], CLEAN, 12)]) {
      const last = new Map<string, number>();
      for (const t of r.takes) {
        if (t.free || t.warm || t.cold || t.chal || /:x-|k-keylick/.test(t.item)) continue;
        const b = last.get(t.item);
        // (after a clean challenge the return is a notch under it, as in every rotation: one mark, 4 %)
        if (b !== undefined) expect(t.bpm, `${t.item} at ${t.at.toFixed(1)} min: ${b} then ${t.bpm}`).toBeGreaterThanOrEqual(b * 0.955);
        if (t.clean) last.set(t.item, t.bpm);
      }
    }
  });
  it('a hand\'s first take on an item is its own: free time where it was never played, not the other hand\'s tempo', () => {
    const r = run(CLEAN, 1);
    for (const h of ['R', 'L'] as const) expect(r.takes.find((t) => t.hands === h && t.level === third.level.id)!.free, h).toBe(true);
  });
  it('an item due for its measuring take is not left before it: warm-up, then the measure, in the same hand', () => {
    // a second session a day later: both items due
    const a = run(CLEAN, 1);
    const b = playCells([third], [], CLEAN, 6, { items: a.items, now: Date.UTC(2026, 11, 24, 8) });
    const cold = b.takes.filter((t) => t.cold);
    expect(cold.length).toBeGreaterThan(0);
    b.takes.forEach((t, i) => {
      if (t.warm && b.takes[i + 1] && b.takes.slice(i + 1).some((x) => x.item === t.item && x.cold)) expect(b.takes[i + 1].item).toBe(t.item);
    });
  });
  it('the line says the hand in the words the app has', () => {
    const r = run(CLEAN, 1);
    const i = r.takes.findIndex((t, k) => k > 0 && t.hands === 'L' && r.takes[k - 1].hands === 'R' && t.level === r.takes[k - 1].level);
    expect(r.takes[i - 1].line).toMatch(/Left hand\./);
    expect(r.takes[i - 1].line).not.toMatch(/Faster/);
  });
  it('progress is not paid for it: over a block both hands together get further than the one hand did', () => {
    // (the same nine minutes before this rule: one right-hand item at its target, 1.0; nothing of the left hand)
    const g = SEEDS.map((s) => sum(playCells([third], [], CLEAN, 9, { seed: s })).gain).reduce((a, x) => a + x, 0) / SEEDS.length;
    expect(g).toBeGreaterThan(1.3);
  });
});

describe('one rule: no module keeps a hand order of its own', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
  it('the old layer is gone, and the turn is decided in practice/handTurn.ts only', () => {
    const src = files('src').map((f) => ({ f: f.replace(/\\/g, '/'), s: readFileSync(f, 'utf8') }));
    for (const { f, s } of src) expect(/\bhandFirst\b|\bnextItem\(level\b/.test(s), f).toBe(false);
    const users = src.filter((x) => /from '.*practice\/handTurn'/.test(x.s)).map((x) => x.f).sort();
    expect(users).toEqual(['src/engine/drills/coach.ts', 'src/engine/drills/eachHand.ts', 'src/engine/drills/keyCoach.ts', 'src/engine/piece/stages.ts']);
    expect(src.filter((x) => /HAND_TURN_MS\s*=/.test(x.s)).map((x) => x.f)).toEqual(['src/engine/practice/handTurn.ts']);
    expect(EVEN_MS).toBeLessThan(HAND_TURN_MS);
  });
});
