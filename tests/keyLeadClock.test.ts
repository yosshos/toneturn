// Lead rotation reads the clock of the sessions (owner 2026-12-12, fix 2026-12-14): the key's last lead is stored with the
// time its lead take was played (not its session's start), so a session that starts ≥ COLD_GAP_H after that take is a new
// one and rotates the lead, and a session within the gap is the same one (started over) and does not. A resumed run reads
// the same real start (sessionStartOf), never the clock moved on by the time away.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, sessionStartOf, takeKindOf, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';
import { withKeyLead } from '../src/engine/practice/keyRound';
import { COLD_GAP_MS } from '../src/engine/measureSession';
import { resumedState, saveCoachRun, loadCoachRun } from '../src/storage/coachRun';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
const fams = families('piano');
const order = 'fifths-up' as const;
const T0 = Date.parse('2026-12-07T08:00:00');

function metrics(t: CoachTake, clean: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: clean ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: clean ? 1 : 0.7, wrong: clean ? 0 : 4, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.6 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** A session of `n` takes (the screen's take options); returns where it ended. */
function play(fam: FamilyDef, items: Record<string, ItemState>, start: number, n: number) {
  let now = start;
  let c = coachStart(fam, items, order, now, { noProbe: true, minutes: 30 });
  const c0 = c;
  for (let k = 0; k < n; k++) {
    const t = coachTake(fam, c, items, order, () => true);
    const m = metrics(t, k % 5 !== 4);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(st0, 'free', m) : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    const nx = coachAfter(fam, c, t, m, items, order, now + 20_000, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    now += 40_000;
  }
  return { c0, c, last: now - 40_000 };
}
const build = (items: Record<string, ItemState>, now: number, keyLead = {}) => keySessionLadder(fams, 8, 'major', 4, items, { instrument: 'piano', now, keyLead }) as FamilyDef;

describe('lead rotation measures from the last take of the previous session', () => {
  it('a new session (the gap after its last lead take) rotates the lead; one inside the gap is the same session', () => {
    const items: Record<string, ItemState> = {};
    const fam1 = build(items, T0);
    const s1 = play(fam1, items, T0, 24);
    const lead1 = s1.c0.ks!.lead!;
    expect(lead1).toBeTruthy();
    // the key's last lead, stored with the take time the screen gives it (Drills.tsx onKeyLead: Date.now())
    const keyLead = withKeyLead({}, fam1.keyRound!.key, { r: lead1, at: s1.last });
    // inside the gap: the same session started over
    const same = coachStart(build(items, s1.last + COLD_GAP_MS - 60_000, keyLead), items, order, s1.last + COLD_GAP_MS - 60_000, { noProbe: true, minutes: 30 });
    expect(same.ks!.leadWhy).toBe('first');
    // a cold gap after the last take: a new session, the lead is not the same one again (rotated, or why it stays)
    const t2 = s1.last + COLD_GAP_MS + 60_000;
    const next = coachStart(build(items, t2, keyLead), items, order, t2, { noProbe: true, minutes: 30 });
    expect(next.ks!.leadWhy).not.toBe('first');
    if (next.ks!.leadWhy === 'rotated') expect(next.ks!.lead).not.toBe(lead1);
  });

  it('the stored time is the last lead take, not the session start: the next one after a long resumed session is told apart', () => {
    const items: Record<string, ItemState> = {};
    const fam1 = build(items, T0);
    const s1 = play(fam1, items, T0, 24);
    const lead1 = s1.c0.ks!.lead!;
    // the session was resumed after a long pause: its last take is 5 h after its start; the next session opens 2 h 30 after it
    const lastTake = T0 + 5 * 3600_000;
    const t2 = lastTake + COLD_GAP_MS + 30 * 60_000;
    const byStart = withKeyLead({}, fam1.keyRound!.key, { r: lead1, at: T0 });
    const byTake = withKeyLead({}, fam1.keyRound!.key, { r: lead1, at: lastTake });
    const whyOf = (kl: typeof byStart) => coachStart(build(items, t2, kl), items, order, t2, { noProbe: true, minutes: 30 }).ks!.leadWhy;
    // (a session start 7.5 h back is far past the gap whichever way: both are a new session here)
    expect(whyOf(byStart)).not.toBe('first');
    expect(whyOf(byTake)).not.toBe('first');
    // and 1 h 30 after the last take is still that session: only the take time says so
    const t3 = lastTake + 90 * 60_000;
    const why3 = (kl: typeof byStart) => coachStart(build(items, t3, kl), items, order, t3, { noProbe: true, minutes: 30 }).ks!.leadWhy;
    expect(why3(byTake)).toBe('first');
    expect(why3(byStart)).not.toBe('first');
  });

  it('a resumed run keeps its real start (the lead check and the item-time reads never see the clock moved by the time away)', () => {
    const items: Record<string, ItemState> = {};
    const fam = build(items, T0);
    const s = play(fam, items, T0, 6);
    saveCoachRun({ key: 'key:piano:major:8', day: '2026-12-07', fam, state: s.c, xp: 0, takes: 6, clean: 5, bests: [] }, s.last);
    const r = resumedState(loadCoachRun('key:piano:major:8', '2026-12-07', s.last + 3 * 3600_000, { as: 'day' })!, s.last + 3 * 3600_000);
    expect(r.startedAt).toBeGreaterThan(sessionStartOf(r));
    expect(sessionStartOf(r)).toBe(T0);
  });
});
