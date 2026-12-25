// The one selection function (src/engine/drills/select.ts, owner 2026-12-07) over a real week of key sessions: the REAL
// ladder (keySessionLadder) and coach (coachStart / coachTake / coachAfter), one key (A♭ major), a mostly clean player,
// one session a day of 15 or 30 minutes. Owner's complaint (2026-12-06): over a week, only the scale and 3rds; never
// triads or 7th chords. The week must: never end with an open element at 0 takes once its prerequisite partly passed;
// reach the triads within the week; open the 7th chords only after the triads; a 15-minute session plays at most the
// warm-up + 2 elements at a time (SPEC-KEY-SESSION-2 review 3, B3 "session fill": once every element played is finished
// or done in the spiral, spare time goes to the next one, so a third element may join only then; and §10.2: a sub-area the key round
// owes comes in as one short visit beside them); not the same elements every day. The week is played at two hours of the day: the
// instant a session starts seeds its random draws, so the rules must hold for more than one draw (in local time it was another week
// than in UTC, and only that one had a lead rotated in from outside the set: it made a third element of a 15-minute session).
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
import { withKeyLead, type KeyLead, type KeyLeadMap } from '../src/engine/practice/keyRound';

const fams = families('piano');

function metrics(t: CoachTake, clean: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: clean ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: clean ? 1 : 0.7, wrong: clean ? 0 : 4, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.6 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** One session; returns the rungs played (in order of first appearance), take counts per rung, and the rungs that joined
 *  as the session fill (every element played before them finished or done in the spiral) or as a short visit of the key round. */
function session(items: Record<string, ItemState>, start: number, minutes: number, tier = 4, keyLead: KeyLeadMap = {}) {
  const fam = keySessionLadder(fams, 8, 'major', tier, items, { instrument: 'piano', now: start, keyLead }) as FamilyDef;
  let now = start;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, minutes });
  const takes: Record<string, number> = {};
  const order: string[] = [];
  const fills: string[] = [];
  const shorts: string[] = [];
  // the screen's rule (Drills.tsx): the planned lead is stored as the key's last lead once it is played
  const plan = { lead: c.ks?.lead, why: c.ks?.leadWhy, alts: 0 };
  let led: KeyLead | null = null;
  for (let n = 1; n <= 400; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const s = t.stageInfo!;
    const rung = s.closing ? 'closing' : s.rung;
    if (!order.includes(rung)) {
      // (the coach has already added the new element to ks.visited: the ones before it are the rest)
      const ks = c.ks;
      const before = ks ? ks.visited.slice(0, -1) : [];
      const open = ks ? before.filter((v) => !ks.finished.includes(v) && !ks.spiral?.slots.find((y) => y.id === String(v))?.done) : [];
      if (ks?.short?.includes(s.visit)) shorts.push(rung);
      if (ks?.cap !== undefined && rung !== 'scale' && rung !== 'closing' && before.length >= ks.cap && open.length === 0) fills.push(rung);
      order.push(rung);
    }
    takes[rung] = (takes[rung] ?? 0) + 1;
    if (!led && plan.lead && s.rung === plan.lead && !s.closing) led = { r: plan.lead, at: start };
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
  return { order, takes, fills, shorts, plan, led, key: fam.keyRound!.key, fam };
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

  it.each(['06', '08'])('a week of daily A♭ key sessions (at %s:00 UTC) reaches the triads, opens the 7ths only after them, and rotates what leads', (hour) => {
    const items: Record<string, ItemState> = {};
    const days: ReturnType<typeof session>[] = [];
    const lens = [15, 30, 15, 30, 15, 30, 15];
    let keyLead: KeyLeadMap = {};
    for (let d = 0; d < 7; d++) {
      const x = session(items, Date.parse(`2026-12-${String(7 + d).padStart(2, '0')}T${hour}:00:00Z`), lens[d], 4, keyLead);
      if (x.led) keyLead = withKeyLead(keyLead, x.key, x.led);
      days.push(x);
    }
    // (SPEC-WARMUP Q6: no fixed scale opener — the scale is played first as the lead when the plan names it, a must)
    const leadOf = (x: (typeof days)[number]) => x.order.find((r) => r !== 'closing' && (r !== 'scale' || x.plan.lead === 'scale'));
    const log = days.map((x, i) => `day ${i + 1} (${lens[i]} min, lead ${leadOf(x)} ${x.plan.why}): ${x.order.map((r) => `${r}×${x.takes[r]}${x.fills.includes(r) ? ' (fill)' : x.shorts.includes(r) ? ' (short)' : ''}`).join(' ')}`).join('\n');
    console.log(log);
    const all = days.flatMap((x) => x.order);
    expect(all).toContain('k-sharm-7');
    const firstTri = days.findIndex((x) => x.order.includes('k-sharm-7'));
    const first7 = days.findIndex((x) => x.order.includes('k-sharm-11'));
    if (first7 >= 0) expect(first7).toBeGreaterThanOrEqual(firstTri);
    // a 15-minute session: the scale (warm-up or element) + at most 2 more elements (+ the closing); a further element
    // only as the session fill, after the ones before it finished, or as the one short visit a round owes
    for (let i = 0; i < 7; i += 2) expect(days[i].order.filter((r) => r !== 'scale' && r !== 'closing' && !days[i].fills.includes(r) && !days[i].shorts.includes(r)).length).toBeLessThanOrEqual(2);
    for (let i = 0; i < 7; i += 2) expect(days[i].shorts.length, `day ${i + 1}`).toBeLessThanOrEqual(1);
    // not the same elements every day
    const sets = new Set(days.map((x) => x.order.filter((r) => r !== 'scale' && r !== 'closing').join(',')));
    expect(sets.size).toBeGreaterThanOrEqual(3);
    // lead rotation (owner 2026-12-12, the A♭ week where the 3rds led 3 days running): no element leads 2 sessions
    // running while another is open, unless it is finishing its tempo build (1) or the hierarchy gate leaves nothing else (2)
    for (let i = 1; i < days.length; i++) {
      const [a, b] = [leadOf(days[i - 1]), leadOf(days[i])];
      expect(b, `day ${i + 1}: the planned lead is played first`).toBe(days[i].plan.lead);
      if (a && a === b) expect(['tempo', 'gate'], `day ${i + 1}: ${b} led again (${days[i].plan.why})`).toContain(days[i].plan.why);
    }
    expect(days.filter((x) => x.plan.why === 'rotated').length).toBeGreaterThanOrEqual(1);
  });

  it('the lead rotates even when the last lead still has stages left, and comes back after another exercise', () => {
    const items: Record<string, ItemState> = {};
    const d1 = session(items, Date.parse('2026-12-07T08:00:00'), 30);
    const keyLead = withKeyLead({}, d1.key, d1.led!);
    const d2 = session(items, Date.parse('2026-12-08T08:00:00'), 30, 4, keyLead);
    const lead1 = d1.order.find((r) => r !== 'scale' && r !== 'closing');
    const lead2 = d2.order.find((r) => r !== 'scale' && r !== 'closing');
    expect(d2.plan.why).toBe('rotated');
    expect(lead2).not.toBe(lead1);
    // the last lead still has stages left and comes back in the same session, after the new lead
    expect(d2.order.indexOf(lead1!)).toBeGreaterThan(d2.order.indexOf(lead2!));
    // the same session started over (within the cold gap) keeps its lead
    const again = session(items, Date.parse('2026-12-08T08:30:00'), 30, 4, withKeyLead(keyLead, d2.key, d2.led!));
    expect(again.plan.why).toBe('first');
  });
});
