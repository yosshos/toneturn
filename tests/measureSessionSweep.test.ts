// Owner 2026-12-09: measurement counts SESSIONS (≥ COLD_GAP_H = 2 h apart, measureSession.ts), not local days — over
// every measuring reader: the item pass's 2-session path, its margin and retention sessions (ladder.ts itemPass), the
// cold take (coldTake), the measuring take's due (warmUp.ts measureDue), a road piece's closed status (repLibrary.ts),
// the reading count (readingRank.ts freshCount); and the constant lives in one place.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { COLD_GAP_H, COLD_GAP_MS, isCold, sessionCount, sessionsOf } from '../src/engine/measureSession';
import { applyTake, coldTake, itemPass, newItem, RECORD_MIN } from '../src/engine/drills/ladder';
import { measureDue } from '../src/engine/drills/measure';
import { pieceStatus } from '../src/engine/repLibrary';
import { repLessonId } from '../src/engine/repertoire';
import { freshCount, type ReadingAttempt } from '../src/engine/measure/readingRank';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { mergeItem } from '../src/storage/drillMerge';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { INDEP, SESSION_MIN_MS, SESSION_MIN_TAKES, sessionCounts } from '../src/engine/measureSession';

const T = 100;
const H = (h: number) => new Date(Date.UTC(2026, 10, 20, 0) + h * 3_600_000).toISOString();
const metrics = (clean: boolean, bpm: number): TakeMetrics =>
  ({ verdict: clean ? 'clean' : 'not', bpm, nps: (bpm * 4) / 60, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;
const fresh = (): ItemState => ({ ...newItem({ itemId: 'scales:scale:0:RL:major:o2', spec: { family: 'scales', key: 0, hands: 'RL' }, startBpm: 60 } as never), key: 0 });
/** A coach session at hour `h`: clean takes at the target, a minute apart (the first is cold, and the measuring take when due). */
function session(st: ItemState, h: number, n = 3, retainFrom?: string): ItemState {
  let s = st;
  for (let i = 0; i < n; i++) s = applyTake(s, metrics(true, T), T, H(h + i / 60), undefined, { targetBpm: T, coldOk: true, ...(i === 0 ? { measure: true } : {}), ...(retainFrom ? { retainFrom } : {}) }).state;
  return s;
}
/** `n` rested sessions a day apart (08:00), the first one the target's (a measuring take already at the target: the
 *  measuring path counts its check). */
const daily = (n: number): number[] => Array.from({ length: n }, (_, i) => 8 + 24 * i);
/** A second session `h` hours after each daily one but the last. */
const withSeconds = (hs: number[], h: number): number[] => hs.flatMap((x, i) => (i < hs.length - 1 ? [x, x + h] : [x]));

describe('the helpers: one constant, one split', () => {
  it('COLD_GAP_H is 2 h; a gap of 2 h starts a session, 1 h 59 does not', () => {
    expect(COLD_GAP_H).toBe(2);
    expect(COLD_GAP_MS).toBe(7_200_000);
    expect(isCold(H(0), H(2))).toBe(true);
    expect(isCold(H(0), H(2 - 1 / 60))).toBe(false);
    expect(isCold(undefined, H(0))).toBe(true);
    expect(sessionsOf([{ at: H(0) }, { at: H(1) }, { at: H(3.5) }, { at: H(23.5) }, { at: H(24.5) }]).map((s) => s.length)).toEqual([2, 1, 2]);
  });
  it('no other module defines its own cold gap', () => {
    const offenders: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f) && !p.replace(/\\/g, '/').endsWith('engine/measureSession.ts') && /COLD_GAP_(MS|H)\s*=/.test(readFileSync(p, 'utf8'))) offenders.push(p);
      }
    };
    walk('src');
    expect(offenders).toEqual([]);
  });
});

describe('the item pass counts sessions', () => {
  it('measuring sessions on one day pass when the cold checks are ≥ 8 h apart (independent); 3 h apart share the day', () => {
    // approved rule (owner 2026-12-09): ≥ RECORD_MIN independent checks (a rested start ≥ INDEP.quietH, ≥ INDEP.gapH after
    // the last one), a clean pair then ≥ 2/3 of the last 6 — so RECORD_MIN rested sessions a day apart pass, a second
    // session the same day neither helps nor hurts
    const many = (hs: number[]) => hs.reduce((s, h) => session(s, h), fresh());
    const SAME_DAY = 3; // h: under INDEP.quietH, over COLD_GAP_H — a session, not an independent check
    expect(SAME_DAY).toBeLessThan(INDEP.quietH);
    expect(SAME_DAY).toBeGreaterThanOrEqual(COLD_GAP_H);
    expect(itemPass(many(daily(RECORD_MIN)), 60, T)).toMatchObject({ target: true, by: 'normal' });
    expect(itemPass(many(daily(RECORD_MIN - 1)), 60, T).target).toBe(false);
    expect(itemPass(many(withSeconds(daily(RECORD_MIN), SAME_DAY)), 60, T)).toMatchObject({ target: true, by: 'normal' });
    // SAME_DAY h apart share the day: three sessions a day over RECORD_MIN - 1 days hold only RECORD_MIN - 1 independent checks
    const thrice = daily(RECORD_MIN - 1).flatMap((x, i) => (i === 0 ? [x, x + SAME_DAY, x + 2 * SAME_DAY] : [x, x + SAME_DAY]));
    expect(itemPass(many(thrice), 60, T).target).toBe(false);
  });
  it('the same takes 1 h apart are one session: not passed', () => {
    const s = session(session(session(fresh(), 8), 9), 10);
    expect(itemPass(s, 60, T).target).toBe(false);
  });
  it('across midnight with no 2 h break: one session (23:00 and 00:30 do not make two days)', () => {
    const s = session(session(session(fresh(), 22), 23), 24.5);
    expect(itemPass(s, 60, T).target).toBe(false);
  });
  it('retention: a session that reaches the sibling pass, its cold take clean, passes the same day', () => {
    const s = session(fresh(), 15, 3, H(14));
    expect(itemPass(s, 60, T)).toMatchObject({ target: true, by: 'retain' });
    expect(itemPass(session(fresh(), 13, 3, H(14)), 60, T).target).toBe(false);
  });
});

describe('red team 2026-12-09: no session farming, sessions never stored', () => {
  it('a session counts toward the spread only with ≥ 3 takes or ≥ 5 active minutes in the practice session', () => {
    expect([SESSION_MIN_TAKES, SESSION_MIN_MS]).toEqual([3, 300_000]);
    expect(sessionCounts([{}, {}])).toBe(false);
    expect(sessionCounts([{}, {}, {}])).toBe(true);
    expect(sessionCounts([{ ms: 200_000 }, { ms: 100_000 }])).toBe(true);
    // one take of this item, the 3rd take (or 5th minute) of the practice session: it counts
    expect(sessionCounts([{ r: 3 }])).toBe(true);
    expect(sessionCounts([{ r: 2, rms: 300_000 }])).toBe(true);
    expect(sessionCounts([{ r: 2 }])).toBe(false);
  });
  it('one take every 2 h never passes, however many clean checks it collects', () => {
    let s = session(fresh(), 8);
    for (let h = 10; h < 10 + 2 * 30; h += 2) s = session(s, h, 1);
    expect(itemPass(s, 60, T).target).toBe(false);
  });
  it('the item stores take times, never session ids; two devices merged give the sessions of the union', () => {
    const base = session(fresh(), 8);
    expect(Object.keys(base)).not.toContain('sess');
    expect(base.takeLog!.map((x) => x.at)).toEqual([H(8), H(8 + 1 / 60), H(8 + 2 / 60)]);
    // RECORD_MIN - 1 rested sessions a day apart; then on the next day device A played 2 takes at 08:00, device B 1 take
    // at 08:30 — alone neither session counts (so the RECORD_MIN-th independent check is missing); merged it does, and
    // the item passes
    const [last, ...earlier] = daily(RECORD_MIN).slice(1).reverse();
    const shared = earlier.reverse().reduce((s, h) => session(s, h), base);
    const a = session(shared, last, 2);
    const b = session(shared, last + 0.5, 1);
    const m = mergeItem(a, b);
    expect(m.takeLog!.length).toBe(3 * RECORD_MIN);
    expect(itemPass(m, 60, T)).toMatchObject({ target: true });
    expect(itemPass(a, 60, T).target).toBe(false);
    expect(itemPass(b, 60, T).target).toBe(false);
  });  it('a key met once in a real practice session counts (the stamp over every item); the same take alone does not', () => {
    // a topic run: 3 takes of another key, then this item's one cold check — through the app's one take path
    const other = { ...fresh(), itemId: 'scales:scale:7:RL:major:o2', key: 7 };
    const play = (items: Record<string, ItemState>, id: string, h: number): Record<string, ItemState> => ({
      ...items,
      [id]: applyDrillTake(items, items[id], metrics(true, T), T, H(h), DEFAULT_DRILL_SETTINGS, { targetBpm: T, coldOk: true }).state,
    });
    let run: Record<string, ItemState> = { [other.itemId]: other, x: { ...session(fresh(), 8), itemId: 'x' } };
    let alone: Record<string, ItemState> = { x: run.x };
    for (const h of [24, 48]) {
      for (let i = 0; i < 3; i++) run = play(run, other.itemId, h + i / 60);
      run = play(run, 'x', h + 3 / 60);
      alone = play(alone, 'x', h + 3 / 60);
    }
    expect(run.x.takeLog!.slice(-1)[0].r).toBe(4);
    expect(sessionCounts([run.x.takeLog!.slice(-1)[0]])).toBe(true);
    expect(sessionCounts([alone.x.takeLog!.slice(-1)[0]])).toBe(false);
    // the stamp survives a merge (the larger one wins)
    expect(mergeItem(alone.x, run.x).takeLog!.slice(-1)[0].r).toBe(4);
  });
});

describe('cold and due by session', () => {
  it('coldTake: 2 h after the last qualifying take is cold, 1 h is not', () => {
    const s = session(fresh(), 8, 1);
    expect(coldTake(s, H(10))).toBe(true);
    expect(coldTake(s, H(9))).toBe(false);
  });
  it('measureDue: the measuring take is due in a later session the same day, not in the same session', () => {
    const s = session(fresh(), 8);
    expect(measureDue(s, H(8.5))).toBe(false);
    expect(measureDue(s, H(11))).toBe(true);
  });
});

describe('the other measuring readers', () => {
  it('a road piece closes on 3 clean results in 2 sessions of one day', () => {
    const lid = repLessonId('piano' as never, 'x');
    const h = (at: number) => ({ lessonId: lid, completedAt: H(at), firstTry: 10, total: 10 });
    expect(pieceStatus([h(8), h(8.2), h(11)], undefined, 'piano' as never, 'x')).toBe('closed');
    expect(pieceStatus([h(8), h(8.2), h(9)], undefined, 'piano' as never, 'x')).toBe('almost');
  });
  it('reading counts sessions', () => {
    const a = (at: number) => ({ at: H(at) }) as ReadingAttempt;
    // SPEC-AREA-MEASURE D0: the spread counts QUALIFYING sessions (≥ 3 attempts or ≥ 5 min) — 08:00–09:00 is one session,
    // 12:00 a second the same day, the next morning a third
    const run = (h: number, n = 3) => Array.from({ length: n }, (_, i) => a(h + i / 60));
    expect(freshCount([...run(8, 2), a(9), ...run(12), ...run(30)]).days).toBe(3);
    // a session of 1–2 short attempts does not count toward the spread
    expect(freshCount([...run(8), a(12), ...run(30, 2)]).days).toBe(1);
    expect(sessionCount([a(8), a(9)])).toBe(1);
  });
});
