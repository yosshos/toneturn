// Owner 2026-12-22: Drills › Finger independence kept him between ♩63 and ♩67 on the same five notes for thirteen minutes, every
// take clean and over the item's ♩54 target ("so discouraging … it does not even feel connected to the tempo engine"). Three
// holes, all in the shared engine: the step rule answered the target itself for a take already past it, so each climb was the
// smallest one (2 ♩); every visit of the rotation opened a notch under where the last one left; and an item far too easy
// circled through its visits instead of handing over to something harder. The rules held here:
//   E1 past the target the climb is the step rule's own (upNps with the target behind it), never the smallest step;
//   E2 a clean item past its target returns where the coach's climb puts it, never lower;
//   E3 at most STRETCH_RUN clean takes in a row past the target, over all the visits of a session (one fewer when the last is at
//      TOO_EASY of it or more), then the item is done;
//   E4 no more than FLAT_MAX_S (and two takes) of playing one item again, clean, inside a window of ±3 ♩, any family and axis;
//   E5 a family opens no step more than the review span under the hardest one the learner's own takes reached;
//   E6 beginners and sloppy learners are asked no more than before (they reach E1–E5 only by clean takes past a target).
// TOOEASY_PRINT=1 prints the numbers per family.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import FX from './fixtures/fingersReplay1222.json';
import { runCoach, type CoachMod, type Row } from './noStall/drills';
import type { ItemState } from '../src/engine/drills/types';
import { families, firstSpecDrill } from '../src/engine/drills/plan';
import { STRETCH_RUN } from '../src/engine/drills/stages';
import { TOO_EASY } from '../src/engine/tempo/start';
import { slotReturnBpm } from '../src/engine/drills/spiral';
import { upNps } from '../src/engine/tempo/step';
import { easyLevels, hubFamilyLevel } from '../src/engine/drills/offerLevel';
import { contentTier } from '../src/engine/contentTier';

const PRINT = !!process.env.TOOEASY_PRINT;
const fx = FX as unknown as { t0: string; items: Record<string, ItemState>; takes: { item: string; v: 'clean' | 'almost' | 'not'; bpm: number }[] };
const P = families('piano');
const fingers = P.find((f) => f.id === 'fingers')!;

/** A plain working take of an item: timed, no warm-up, no variation. */
const working = (r: Row) => r.nps > 0 && !r.meet && !r.warm && !r.vary;
/** The most seconds one item was played AGAIN inside a window of ±3 ♩ (its own ♩), clean, in a row on that item: the window's
 *  first take is not counted (Hanon No. 1 as printed is two minutes long by itself). */
function flat(rows: Row[]): { sec: number; item: string; bpm: number; again: number } {
  let best = { sec: 0, item: '', bpm: 0, again: 0 };
  const by = new Map<string, Row[]>();
  for (const r of rows) if (working(r)) by.set(`${r.s}|${r.item}`, [...(by.get(`${r.s}|${r.item}`) ?? []), r]);
  for (const rs of by.values())
    for (let i = 0; i < rs.length; i++) {
      let lo = rs[i].bpm;
      let hi = lo;
      let sec = 0;
      let again = 0;
      for (let k = i; k < rs.length && rs[k].v === 'clean'; k++) {
        lo = Math.min(lo, rs[k].bpm);
        hi = Math.max(hi, rs[k].bpm);
        if (hi - lo > 6) break;
        if (k > i) (sec += rs[k].sec), again++;
      }
      if (sec > best.sec) best = { sec, item: rs[i].item, bpm: rs[i].bpm, again };
    }
  return best;
}
/** The most clean takes in a row past its target one item got in a session. An item with nothing after it (one item, one key:
 *  the coach's own state `over`) climbs on by design and is left out from there. (Read from the state since 2026-12-23: its line
 *  "Past the target. On above it." is not said when a variation or a new key's last step comes with it.) */
function over(rows: Row[]): { n: number; item: string } {
  let best = { n: 0, item: '' };
  const run = new Map<string, number>();
  const alone = new Set<string>();
  for (const r of rows) {
    const k = `${r.s}|${r.item}`;
    if (!working(r) || !r.tgt || alone.has(k)) continue;
    if (r.alone) alone.add(k);
    const n = r.v !== 'clean' && !r.chal ? 0 : (run.get(k) ?? 0) + (r.v === 'clean' && r.bpm > r.tgt + 0.5 ? 1 : 0);
    run.set(k, n);
    if (n > best.n) best = { n, item: r.item };
  }
  return best;
}
const line = (r: Row) => `${Math.round(r.sec)}s ${r.item} ♩${r.bpm}${r.chal ? ' challenge' : ''} ${r.v}`;

describe('replay: the owner’s Finger independence session (2026-12-22)', () => {
  const at = (o: { items: Record<string, ItemState>; own?: number }) => runCoach('topic', 'clean', 1, { sessions: 1, fam: 'fingers', items: o.items, verdicts: fx.takes.map((x) => x.v), t0: Date.parse(fx.t0), ...(o.own ? { own: o.own } : {}) }).rows;
  it('Hanon No. 6 is clean at Level 4: the family opens at Level 2 or higher, and the hub card names the same step', () => {
    const rows = at({ items: fx.items, own: 8 });
    if (PRINT) console.log(rows.map(line).join('\n'));
    const easy = easyLevels(fingers, fx.items, 'fifths-up', Date.parse(fx.t0));
    expect([...easy]).toEqual(['fingers-1', 'fingers-2', 'fingers-3']);
    expect(rows.filter((r) => r.item.startsWith('fingers:five:'))).toEqual([]);
    const cur = hubFamilyLevel(fingers, { ...fx.items }, 'fifths-up', undefined, 'piano');
    expect(contentTier(cur.id)).toBeGreaterThanOrEqual(2);
    expect(rows[0].item).toBe(firstSpecDrill(cur, 0, 'fifths-up')!.itemId);
  });
  // the same takes on the five-finger pattern itself (no evidence of anything harder): his own tempo pushed to its top (♩63,
  // 120 % of the target), as he played it
  it('on the five-finger pattern itself: past the target it climbs by the step rule, and within three clean takes it is hands together', () => {
    // (one other item of the family played: no placement probe)
    const rows = at({ items: { 'fingers:taste-melody:0:R': fx.items['fingers:taste-melody:0:R'] }, own: 8 });
    if (PRINT) console.log(rows.map(line).join('\n'));
    // (♩63 → 65 → 63 → 65 → 67 before, in C and in G)
    let climbs = 0;
    // (owner 2026-12-24, practice/handTurn.ts: the hand that has not just played opens the second key, and each hand has its turn)
    const oneHand = [...new Set(rows.map((r) => r.item))].filter((x) => /^fingers:five:\d+:[RL]$/.test(x));
    expect(new Set(oneHand.map((x) => x.split(':')[3]))).toEqual(new Set(['R', 'L']));
    for (const id of oneHand) {
      const c = rows.filter((r) => r.item === id && working(r) && r.bpm > 54 && r.v === 'clean');
      expect(c.length, id).toBeGreaterThan(0);
      expect(c.length, id).toBeLessThanOrEqual(STRETCH_RUN);
      for (let i = 1; i < c.length; i++) climbs++, expect(c[i].bpm - c[i - 1].bpm, `${id} ${c[i - 1].bpm} → ${c[i].bpm}`).toBeGreaterThanOrEqual(5);
    }
    expect(climbs).toBeGreaterThan(0);
    // hands together within nine takes of the hands alone, both keys counted
    expect(rows.findIndex((r) => r.item.includes(':five:') && r.item.includes(':RL')), 'takes before hands together').toBeLessThanOrEqual(9);
    expect(rows.some((r) => r.item === 'fingers:five:0:RL')).toBe(true);
    expect(flat(rows).sec).toBeLessThan(120);
  });
});

describe('the rules at their own functions', () => {
  it('E1: a target behind the take is no edge and no cap', () => {
    // ♩63 in eighths over a ♩54 target: the same step as with no target at all
    expect(upNps(2.1, 0.9, { target: 1.8 })).toBeCloseTo(upNps(2.1, 0.9), 9);
    expect(upNps(1.8, 0.9, { target: 1.8 })).toBeCloseTo(upNps(1.8, 0.9), 9);
    // under it: never past it
    expect(upNps(1.75, 1, { target: 1.8 })).toBe(1.8);
  });
  it('E2: left clean past its target an item returns at the coach’s own next tempo; after a miss a notch under, as ever', () => {
    const slot = { id: '0', clean: 3, takes: 3, visits: 2, acq: true, at: 65, npb: 2, spec: 0, step: 5, next: 70 };
    expect(slotReturnBpm(slot)).toBe(70);
    expect(slotReturnBpm({ ...slot, next: undefined, missed: true })).toBeLessThan(65);
    expect(slotReturnBpm({ ...slot, missed: true })).toBeLessThan(65);
  });
  it('E5: no evidence, or evidence at low levels only: nothing is passed over; a step in progress keeps its place', () => {
    expect(easyLevels(fingers, {}, 'fifths-up').size).toBe(0);
    const five = { itemId: 'fingers:five:0:R', takes: 3, cleanBpm: 54, goalBpm: 54, last: fx.t0, history: [] } as unknown as ItemState;
    expect(easyLevels(fingers, { 'fingers:five:0:R': five }, 'fifths-up', Date.parse(fx.t0)).size).toBe(0);
    const slow = { ...five, cleanBpm: 44 };
    expect([...easyLevels(fingers, { ...fx.items, 'fingers:five:0:R': slow }, 'fifths-up', Date.parse(fx.t0))]).toEqual(['fingers-2', 'fingers-3']);
  });
});

/** Playing one item again inside ±3 ♩, clean (seconds): two and a half minutes. */
const FLAT_MAX_S = 150;

describe('the sweep: a strong learner entering a low step, every piano family and axis', () => {
  const RUNS: { mod: CoachMod; label: string; o: Parameters<typeof runCoach>[3] }[] = [
    ...P.map((f) => ({ mod: 'topic' as CoachMod, label: `topic ${f.id}`, o: { sessions: 1, fam: String(f.id) } })),
    ...[1, 2, 3].map((tier) => ({ mod: 'key' as CoachMod, label: `key T${tier}`, o: { sessions: 2, tier } })),
    { mod: 'workout' as CoachMod, label: 'workout', o: { sessions: 2 } },
  ];
  let done: { long: string[]; many: string[] } | null = null;
  const sweep = () => {
    if (done) return done;
    const long: string[] = [];
    const many: string[] = [];
    for (const { mod, label, o } of RUNS) {
      let rows: Row[];
      try {
        rows = runCoach(mod, 'clean', 7, o).rows;
      } catch (e) {
        long.push(`${label}: ${(e as Error).message}`);
        continue;
      }
      const f = flat(rows);
      const n = over(rows);
      if (PRINT) console.log(`SWEEP ${label}: ${rows.length} takes, ${new Set(rows.map((r) => r.item)).size} items, flat ${Math.round(f.sec)} s (${f.item} ♩${f.bpm}), over target ${n.n} (${n.item})`);
      if (f.sec > FLAT_MAX_S && f.again > 2) /* (a take of a minute and a half: two more are no circling) */ long.push(`${label}: ${Math.round(f.sec)} s on ${f.item} around ♩${f.bpm}`);
      if (mod !== 'key' && n.n > STRETCH_RUN) many.push(`${label}: ${n.n} clean takes past the target of ${n.item}`);
    }
    return (done = { long, many });
  };
  it('E4: never more than FLAT_MAX_S of clean playing on one item within ±3 ♩', () => expect(sweep().long).toEqual([]), 900_000);
  it('E3: at most STRETCH_RUN clean takes in a row past the target, then something else', () => expect(sweep().many).toEqual([]), 900_000);
});

describe('E6: beginners and sloppy learners are pushed no harder', () => {
  // the ask against the target over the session's working takes: the mean, and the share asked at more than TOO_EASY of it.
  // Measured before the change (6 seeds): mean 0.70 / 0.80 / 0.93 fingers, 0.72 / 0.85 / 0.94 scales, 0.73 / 0.78 / 0.92 arpeggios
  // at p = 0.3 / 0.5 / 0.7; the learner is clean with p whatever the tempo, so a clean streak still carries p = 0.7 past a target
  it('a beginner and a learner clean in 30, 50 or 70 % of the takes', () => {
    const bad: string[] = [];
    for (const fam of ['fingers', 'scales', 'arpeggios'])
      for (const [prof, p, mean] of [['beginner', undefined, 0.8], ['p 0.3', 0.3, 0.75], ['p 0.5', 0.5, 0.88], ['p 0.7', 0.7, 1.05]] as const) {
        const xs = [11, 12, 13, 14, 15, 16].flatMap((seed) => runCoach('topic', p === undefined ? 'beginner' : 'struggling', seed, { sessions: 4, fam, ...(p !== undefined ? { p } : {}) }).rows.filter((r) => working(r) && r.tgt).map((r) => r.bpm / r.tgt!));
        const m = xs.reduce((a, b) => a + b, 0) / xs.length;
        const hard = xs.filter((x) => x > TOO_EASY + 0.02).length / xs.length;
        if (PRINT) console.log(`ASK ${fam} ${prof}: mean ${m.toFixed(3)} of the target, ${(100 * hard).toFixed(1)} % past ${TOO_EASY}, ${xs.length} takes`);
        if (m > mean) bad.push(`${fam} ${prof}: asked ${m.toFixed(3)} of the target on average`);
        if (prof !== 'p 0.7' && hard > 0.05) bad.push(`${fam} ${prof}: ${(100 * hard).toFixed(1)} % of the takes past ${TOO_EASY} of the target`);
      }
    expect(bad).toEqual([]);
  }, 900_000);
});
