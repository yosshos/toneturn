// The one selection function (src/engine/drills/select.ts, owner 2026-12-07) over a real week of key sessions: the REAL
// ladder (keySessionLadder) and coach (coachStart / coachTake / coachAfter), one key (A♭ major), a mostly clean player,
// one session a day of 15 or 30 minutes. Owner's complaint (2026-12-06): over a week, only the scale and 3rds; never
// triads or 7th chords. The week must: never end with an open element at 0 takes once its prerequisite partly passed;
// reach the triads within the week; open the 7th chords only after the triads; a 15-minute session plays at most the
// warm-up + 2 elements at a time (SPEC-KEY-SESSION-2 review 3, B3 "session fill": once every element played is finished
// or done in the spiral, spare time goes to the next one, so a third element may join only then); not the same elements
// every day.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';
import { needOf, pickSet, sessionSlots } from '../src/engine/drills/select';

const fams = families('piano');

function metrics(t: CoachTake, clean: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: clean ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: clean ? 1 : 0.7, wrong: clean ? 0 : 4, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.6 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** One session; returns the rungs played (in order of first appearance), take counts per rung, and the rungs that joined
 *  as the session fill (every element played before them finished or done in the spiral). */
function session(items: Record<string, ItemState>, start: number, minutes: number, tier = 4) {
  const fam = keySessionLadder(fams, 8, 'major', tier, items, { instrument: 'piano', now: start }) as FamilyDef;
  let now = start;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, minutes });
  const takes: Record<string, number> = {};
  const order: string[] = [];
  const fills: string[] = [];
  for (let n = 1; n <= 400; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const s = t.stageInfo!;
    const rung = s.closing ? 'closing' : s.rung;
    if (!order.includes(rung)) {
      // (the coach has already added the new element to ks.visited: the ones before it are the rest)
      const ks = c.ks;
      const before = ks ? ks.visited.slice(0, -1).filter((v) => v !== ks.warmV) : [];
      const open = ks ? before.filter((v) => !ks.finished.includes(v) && !ks.spiral?.slots.find((y) => y.id === String(v))?.done) : [];
      if (ks?.cap !== undefined && rung !== 'scale' && rung !== 'closing' && before.length >= ks.cap && open.length === 0) fills.push(rung);
      order.push(rung);
    }
    takes[rung] = (takes[rung] ?? 0) + 1;
    const clean = n % 5 !== 0;
    const m = metrics(t, clean);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    if (t.stage === 'free') items[d.itemId] = withStageTake(st0, 'free', m);
    else items[d.itemId] = applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    const secs = t.stage === 'free' ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6;
    now += secs * 1000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) {
      const cur = items[x.itemId] ?? x;
      items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
    }
    c = nx.state;
    if (nx.end) break;
  }
  return { order, takes, fills };
}

describe('select: the one selection function', () => {
  it('slots by session length; at most one brand-new element; need favours the least practised', () => {
    expect([10, 15, 19, 20, 30, 39, 40, 60].map((m) => sessionSlots(m))).toEqual([2, 2, 2, 3, 3, 3, 4, 4]);
    expect(sessionSlots(45, true)).toBe(2);
    const r = pickSet(
      [
        { id: 'scale', order: 0, gap: 0.3, last: '2026-12-06', week: 3, ready: true },
        { id: '3rds', order: 1, gap: 0.6, last: '2026-12-06', week: 2, ready: true },
        { id: 'triads', order: 3, gap: 1, last: '', week: 0, ready: true },
        { id: '7ths', order: 4, gap: 1, last: '', week: 0, ready: false },
        { id: 'cadence', order: 5, gap: 1, last: '', week: 0, ready: true },
      ],
      2,
      '2026-12-07',
    );
    // the triads (new) and not a second new element; 7ths gated; set in teaching order
    expect(r.set).toContain('triads');
    expect(r.set).not.toContain('7ths');
    expect(r.order).not.toContain('7ths');
    expect(r.set.filter((id) => id === 'triads' || id === 'cadence')).toHaveLength(1);
    expect(needOf({ id: 'a', order: 0, gap: 0.5, last: '2026-12-06', week: 2, ready: true }, '2026-12-07')).toBeLessThan(needOf({ id: 'b', order: 0, gap: 0.5, last: '2026-12-01', week: 0, ready: true }, '2026-12-07'));
  });

  it('a week of daily A♭ key sessions reaches the triads, opens the 7ths only after them, and rotates what leads', () => {
    const items: Record<string, ItemState> = {};
    const days: { order: string[]; takes: Record<string, number>; fills: string[] }[] = [];
    const lens = [15, 30, 15, 30, 15, 30, 15];
    for (let d = 0; d < 7; d++) days.push(session(items, Date.parse(`2026-12-${String(7 + d).padStart(2, '0')}T08:00:00`), lens[d]));
    const log = days.map((x, i) => `day ${i + 1} (${lens[i]} min): ${x.order.map((r) => `${r}×${x.takes[r]}${x.fills.includes(r) ? ' (fill)' : ''}`).join(' ')}`).join('\n');
    console.log(log);
    const all = days.flatMap((x) => x.order);
    expect(all).toContain('k-sharm-7');
    const firstTri = days.findIndex((x) => x.order.includes('k-sharm-7'));
    const first7 = days.findIndex((x) => x.order.includes('k-sharm-11'));
    if (first7 >= 0) expect(first7).toBeGreaterThanOrEqual(firstTri);
    // a 15-minute session: the scale (warm-up or element) + at most 2 more elements (+ the closing); a further element
    // only as the session fill, after the ones before it finished
    for (let i = 0; i < 7; i += 2) expect(days[i].order.filter((r) => r !== 'scale' && r !== 'closing' && !days[i].fills.includes(r)).length).toBeLessThanOrEqual(2);
    // not the same elements every day
    const sets = new Set(days.map((x) => x.order.filter((r) => r !== 'scale' && r !== 'closing').join(',')));
    expect(sets.size).toBeGreaterThanOrEqual(3);
  });
});
