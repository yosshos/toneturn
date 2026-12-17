// SPEC-WARMUP W1 / W4 / W5 / W6 (owner 2026-12-18): ONE warm-up engine (src/engine/tempo/warm.ts). For a learner whose
// last session on an item ended ≥ 2 h ago, every module's first take of that item is a declared warm-up from warmPlan:
// ≤ min(markBelow(T), WARM_EXCUSE_SHARE × T) where T is the take after it; a miss lowers the second warm take by the one
// graded drop; never a third (the round: never a second); the hand-back take is exactly `next`; an in-session return
// (< 2 h) and a never-played item get none. Built over the content registry (every family's first step, every
// instrument), not a hand list.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem, WARM_EXCUSE_SHARE } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { keySessionLadder } from '../src/engine/drills/stages';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';
import { reachedOf } from '../src/engine/drills/reached';
import { isMeasuringTake, measureBpm, measureDue } from '../src/engine/drills/measure';
import { applyListTake, listOpen, type ListChal } from '../src/engine/drills/exerciseGroup';
import { startRun } from '../src/engine/roundRun';
import type { RoundCand } from '../src/engine/roundPlan';
import { isCold } from '../src/engine/measureSession';
import { missBpm, missGrade } from '../src/engine/tempo/step';
import { markBelow, warmNext, warmOn, warmPlan, warmUnder, WARM_GAME_TIER, WARM_MAX, WARM_MAX_ROUND, WARM_POLICY, type WarmOn } from '../src/engine/tempo/warm';

const order = 'fifths-up' as const;
const T0 = Date.parse('2026-12-05T08:00:00Z');
const H = 3_600_000;
const DAY = 24 * H;
const iso = (ms: number) => new Date(ms).toISOString();

type V = 'clean' | 'almost' | 'not';
function metrics(t: { drill: Drill; bpm: number; stage?: string | null; nps?: number }, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: v === 'clean' ? 1 : 0.5, wrong: v === 'not' ? 6 : 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** An item played clean on day 0, climbing to its target (a finishing tempo from an earlier session). */
function known(d: Drill, at = T0): ItemState {
  const T = itemTargetBpm(d);
  let s = newItem(d);
  [0.8, 0.9, 1, 1].forEach((f, k) => {
    const bpm = Math.round(T * f);
    s = applyTake(s, metrics({ drill: d, bpm }, 'clean'), bpm, iso(at + k * 60_000), DEFAULT_DRILL_SETTINGS, { targetBpm: T, coldOk: true }).state;
  });
  return s;
}

/** Every family's first step (its first drill), every instrument: the content registry. */
const firstSteps = (): { fam: FamilyDef; d: Drill }[] => {
  const seen = new Set<string>();
  const out: { fam: FamilyDef; d: Drill }[] = [];
  for (const inst of ['piano', 'guitar', 'bass', 'drums'] as const)
    for (const fam of families(inst)) {
      if (seen.has(fam.id) || !fam.levels.length) continue;
      seen.add(fam.id);
      const d = specDrills(fam.levels[0], 0, order)[0];
      if (d && itemTargetBpm(d) > 0) out.push({ fam, d });
    }
  return out;
};
const STEPS = firstSteps();

/** The cap a warm take may never pass: one mark under the take after it and WARM_EXCUSE_SHARE of it (ladder passCold). */
const cap = (next: number) => Math.min(markBelow(next), WARM_EXCUSE_SHARE * next);

describe('the policy (tempo/warm.ts warmPlan / warmNext)', () => {
  const d = STEPS[0].d;
  const st = known(d);
  const T = itemTargetBpm(d);
  const cold = T0 + DAY;

  it('a known item, cold: one warm take under the take after it, at Phase-1 warmUnder (numbers unchanged)', () => {
    const p = warmPlan({ st, next: T, now: cold });
    expect(warmOn(p)).toBe(true);
    expect((p as WarmOn).bpm).toBe(warmUnder(reachedOf(st, cold), T));
    expect((p as WarmOn).bpm).toBeLessThanOrEqual(cap(T));
    expect((p as WarmOn).max).toBe(WARM_MAX);
  });

  it('none: never played, an in-session return (< 2 h), and every take kind but a plain timed take', () => {
    expect(warmPlan({ st: undefined, next: T, now: cold })).toEqual({ none: 'new' });
    expect(warmPlan({ st: newItem(d), next: T, now: cold })).toEqual({ none: 'new' });
    expect(warmPlan({ st, next: T, now: T0 + 3 * 60_000 + H })).toEqual({ none: 'in-session' });
    for (const [take, why] of Object.entries(WARM_POLICY.skip)) expect(warmPlan({ st, next: T, now: cold, take: take as never })).toEqual({ none: why });
    // a slow item whose warm-up would not sit under the take after it: none (no room)
    expect(warmPlan({ ref: 40, next: 30, now: cold, resume: true, floor: 30 })).toEqual({ none: 'no-room' });
  });

  it('the redo: a miss → once more at the one graded drop; never a third; clean / almost → hand back; the round never redoes', () => {
    const p = warmPlan({ st, next: T, now: cold }) as WarmOn;
    const npb = notesPerBeat(d);
    const miss = metrics({ drill: d, bpm: p.bpm }, 'not');
    const r = warmNext(p, 1, miss, { npb });
    expect(r).not.toBe('handBack');
    const g = missGrade(miss, { nps: (p.bpm * Math.max(0.25, npb)) / 60 });
    expect((r as { bpm: number }).bpm).toBe(missBpm(p.bpm, npb, g));
    expect((r as { bpm: number }).bpm).toBeLessThanOrEqual(p.bpm);
    expect(warmNext(p, 2, miss, { npb }), 'no third warm take').toBe('handBack');
    expect(warmNext(p, 1, metrics({ drill: d, bpm: p.bpm }, 'clean'), { npb })).toBe('handBack');
    expect(warmNext(p, 1, metrics({ drill: d, bpm: p.bpm }, 'almost'), { npb })).toBe('handBack');
    const pr = warmPlan({ st, next: T, now: cold, round: true }) as WarmOn;
    expect(pr.max).toBe(WARM_MAX_ROUND);
    expect(warmNext(pr, 1, miss, { npb }), 'the round: never a second').toBe('handBack');
  });

  it('games warm up only from the fast tiers, one tier lower; a sung run one rung lower (no measuring take, no cap)', () => {
    expect(warmPlan({ kind: 'game', ref: 100, last: T0, next: 100, now: cold, gameTier: WARM_GAME_TIER - 1, lower: 90 })).toEqual({ none: 'slow-tier' });
    expect(warmPlan({ kind: 'game', ref: 100, last: T0, next: 100, now: cold, gameTier: WARM_GAME_TIER, lower: 90 })).toEqual({ bpm: 90, max: 1 });
    expect(warmPlan({ kind: 'sung', ref: 1, last: T0, next: 1, now: cold, lower: 0.8 })).toEqual({ bpm: 0.8, max: 1 });
    expect(warmPlan({ kind: 'game', ref: 100, last: T0 + DAY - H, next: 100, now: cold, gameTier: 5, lower: 90 })).toEqual({ none: 'in-session' });
  });
});

describe('W1 the module sweep: every family\'s first step', () => {
  it(`list runs (Drills lists, Licks, Encore): the first take in a new session is the warm-up, then exactly the measuring take (${STEPS.length} families)`, () => {
    let warmed = 0;
    for (const { fam, d } of STEPS) {
      const st = known(d);
      const T = itemTargetBpm(d);
      const ch = { startedAt: T0 + DAY, takes: 0, fails: {}, ceil: {} } as unknown as ListChal;
      // an in-session return: no warm-up; never played: none
      expect(listOpen(ch, st, d, { now: T0 + H, ask: T }).kind, `${fam.id} in session`).not.toBe('warm');
      expect(listOpen(ch, undefined, d, { now: T0 + DAY, ask: T }).kind, `${fam.id} new`).not.toBe('warm');
      const now = T0 + DAY;
      const o = listOpen(ch, st, d, { now, ask: T, meet: false });
      if (!measureDue(st, now)) continue;
      expect(o.kind, fam.id).toBe('warm');
      if (o.kind !== 'warm') continue;
      warmed++;
      const mb = measureBpm(st, now);
      expect(o.then, fam.id).toBe(Math.max(30, mb));
      expect(o.bpm, fam.id).toBe((warmPlan({ st, next: o.then, now }) as WarmOn).bpm);
      expect(o.bpm, fam.id).toBeLessThanOrEqual(cap(o.then));
      // a miss: once more, lower; a second miss: hand back to the measuring take at last time's tempo
      const npb = notesPerBeat(d);
      const r1 = applyListTake({ [d.itemId]: st }, st, metrics({ drill: d, bpm: o.bpm }, 'not'), o.bpm, iso(now), DEFAULT_DRILL_SETTINGS, { targetBpm: T }, ch, { npb, minutes: 20, now, open: o });
      expect(r1.next.bpm, `${fam.id} redo`).toBeLessThanOrEqual(o.bpm);
      const s1 = r1.lad.state;
      const o2 = listOpen(r1.chal, s1, d, { now, ask: T, meet: false });
      expect(o2.kind, `${fam.id} redo kind`).toBe('warm');
      const r2 = applyListTake({ [d.itemId]: s1 }, s1, metrics({ drill: d, bpm: o2.kind === 'warm' ? o2.bpm : 0 }, 'not'), o2.kind === 'warm' ? o2.bpm : 0, iso(now + 60_000), DEFAULT_DRILL_SETTINGS, { targetBpm: T }, r1.chal, { npb, minutes: 20, now, open: o2 });
      expect(r2.next.bpm, `${fam.id} hand-back`).toBe(o.then);
      expect(listOpen(r2.chal, r2.lad.state, d, { now, ask: T, meet: false }), `${fam.id} no third`).toEqual({ kind: 'measure', bpm: o.then });
      // W6: the warm-up never makes the measuring take after it look warm
      expect(isMeasuringTake(r2.lad.state, o.then, now + 2 * 60_000), `${fam.id} W6`).toBe(isMeasuringTake(st, o.then, now + 2 * 60_000));
    }
    expect(warmed).toBeGreaterThan(STEPS.length / 2);
  });

  it('the promotion round: one light warm take per known item (WARM_MAX_ROUND), none in session or never played', () => {
    for (const { fam, d } of STEPS) {
      const st = known(d);
      const T = itemTargetBpm(d);
      const cand = { items: [{ kind: 'drill', levelId: fam.levels[0].id, exerciseId: '', tier: 0, key: 0, bpm: T, itemId: d.itemId, drill: d }], spares: [], leadIn: null } as unknown as RoundCand;
      const run = startRun(cand, { deviceId: 'x', items: { [d.itemId]: st }, now: T0 + DAY });
      const p = warmPlan({ st, next: T, now: T0 + DAY, round: true, floor: 1 });
      if (warmOn(p)) {
        expect(run.warmBpm[d.itemId], fam.id).toBe(Math.round(p.bpm));
        expect(run.warmBpm[d.itemId], fam.id).toBeLessThanOrEqual(cap(T));
      } else expect(run.warmBpm[d.itemId], fam.id).toBeUndefined();
      expect(startRun(cand, { deviceId: 'x', items: { [d.itemId]: st }, now: T0 + H }).warmBpm[d.itemId], `${fam.id} in session`).toBeUndefined();
      expect(startRun(cand, { deviceId: 'x', items: {}, now: T0 + DAY }).warmBpm[d.itemId], `${fam.id} new`).toBeUndefined();
    }
  });

  /** A family coach session (BG: past the basics, no probe) — every take and its verdict. */
  function session(f: FamilyDef, items: Record<string, ItemState>, t0: number, n: number, player: (t: CoachTake, i: number) => V, bg = { skilled: true, noProbe: true, minutes: 20 }) {
    let now = t0;
    let c = coachStart(f, items, order, now, bg);
    const rows: { t: CoachTake; v: V; before: Record<string, ItemState> }[] = [];
    for (let i = 0; i < n; i++) {
      const t = coachTake(f, c, items, order);
      const v = t.stage === 'free' ? 'clean' : player(t, i);
      const m = metrics(t, v);
      const d = t.drill;
      const s0 = items[d.itemId] ?? newItem(d);
      rows.push({ t, v, before: { [d.itemId]: s0 } });
      items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, iso(now), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
      now += 45_000;
      const nx = coachAfter(f, c, t, m, items, order, now);
      for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
      c = nx.state;
      if (nx.end) break;
    }
    return rows;
  }

  it('the family coach: every item\'s first timed take in a new session is its warm-up (per item, not only the session\'s first take)', () => {
    let warmed = 0;
    for (const { fam } of STEPS.slice(0, 40)) {
      const l = fam.levels[0];
      const items: Record<string, ItemState> = {};
      for (const d of specDrills(l, 0, order)) items[d.itemId] = known(d);
      const f = { ...fam, levels: [l] } as FamilyDef;
      const t1 = T0 + DAY;
      const before = structuredClone(items);
      const rows = session(f, items, t1, 30, () => 'clean');
      const firstOf = new Map<string, number>();
      rows.forEach((r, i) => {
        if (r.t.stage === null && r.t.kind === 'main' && !firstOf.has(r.t.drill.itemId)) firstOf.set(r.t.drill.itemId, i);
      });
      for (const [id, i] of firstOf) {
        const r = rows[i];
        if (!before[id] || r.t.probe || r.t.challenge || r.t.variation || !isCold(before[id].last, t1)) continue;
        expect(r.t.warm && r.t.declared, `${fam.id} ${id}: the first take is no warm-up`).toBe(true);
        warmed++;
        const nx = rows[i + 1]?.t;
        if (nx && nx.drill.itemId === id) {
          // the hand-back: exactly `next` (the measuring take when due), and the warm take a mark under it
          expect(nx.warm, `${fam.id} ${id}: a second warm take after a clean one`).toBeFalsy();
          expect(r.t.bpm, `${fam.id} ${id}`).toBe((warmPlan({ st: before[id], ref: reachedBpm(achieved(before, r.t.drill, t1)), next: nx.bpm, now: t1 }) as WarmOn).bpm);
          expect(r.t.bpm).toBeLessThanOrEqual(cap(nx.bpm));
        }
      }
      // the same session again 30 minutes later: an in-session return — no warm-up on any item
      const played = new Set(rows.map((r) => r.t.drill.itemId));
      const again = session(f, items, rows.length * 45_000 + t1 + 30 * 60_000, 6, () => 'clean');
      expect(again.filter((r) => r.t.warm && played.has(r.t.drill.itemId)).map((r) => r.t.drill.itemId), `${fam.id}: warm-up on an in-session return`).toEqual([]);
    }
    expect(warmed).toBeGreaterThan(20);
  });

  it('the family coach: a missed warm take is played once more, lower; never a third (W1, W4 nothing measured lowers)', () => {
    const { fam } = STEPS.find((x) => x.fam.id === 'scales') ?? STEPS[0];
    const l = fam.levels[0];
    const items: Record<string, ItemState> = {};
    for (const d of specDrills(l, 0, order)) items[d.itemId] = known(d);
    const before = structuredClone(items);
    const f1 = { ...fam, levels: [l] } as FamilyDef;
    const rows = session(f1, structuredClone(items), T0 + DAY, 3, (t) => (t.warm ? 'not' : 'clean'));
    expect(rows[0].t.warm).toBe(true);
    expect(rows[1].t.warm).toBe(true);
    expect(rows[1].t.bpm).toBeLessThan(rows[0].t.bpm);
    expect(rows[2].t.warm, 'no third warm take').toBeFalsy();
    // the hand-back after a missed redo: exactly the take after the warm-up (the measuring take, when due)
    if (measureDue(before[rows[0].t.drill.itemId], T0 + DAY)) expect(rows[2].t.bpm).toBe(Math.max(30, measureBpm(before[rows[0].t.drill.itemId], T0 + DAY)));
    // W4: after the two missed warm takes, nothing measured moved
    session(f1, items, T0 + DAY, 2, () => 'not');
    const id = rows[0].t.drill.itemId;
    // W4: two missed warm takes moved nothing measured
    const after = items[id];
    const b = before[id];
    expect(after.endBpm).toEqual(b.endBpm);
    expect(after.cleanBpm).toBeGreaterThanOrEqual(b.cleanBpm ?? 0);
    expect((after.passLog ?? []).length).toBeGreaterThanOrEqual((b.passLog ?? []).length);
  });

  it('the key session: a known rung\'s first take in a new session is the declared warm-up; the scale is no fixed opener (Q6)', () => {
    const P = families('piano');
    const items: Record<string, ItemState> = {};
    const ks = (t0: number, n: number) => {
      let now = t0;
      const KS = keySessionLadder(P, 0, 'major', 2, items, { instrument: 'piano', now: t0 }) as FamilyDef;
      let c = coachStart(KS, items, order, now, { noProbe: true, minutes: 20 });
      const rows: CoachTake[] = [];
      for (let i = 0; i < n; i++) {
        const t = coachTake(KS, c, items, order);
        const m = metrics(t, 'clean');
        const d = t.drill;
        const s0 = items[d.itemId] ?? newItem(d);
        items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, iso(now), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, false) ? { coldOk: true } : {}) }).state;
        now += 40_000;
        const nx = coachAfter(KS, c, t, m, items, order, now);
        for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
        rows.push(t);
        c = nx.state;
        if (nx.end) break;
      }
      return rows;
    };
    ks(T0, 300);
    const before = structuredClone(items);
    const rows = ks(T0 + DAY, 40);
    const wi = rows.findIndex((t) => t.declared);
    expect(wi).toBeGreaterThanOrEqual(0);
    const w = rows[wi];
    const next = rows[wi + 1];
    expect(next.drill.itemId).toBe(w.drill.itemId);
    expect(w.bpm).toBeLessThanOrEqual(cap(next.bpm) + 1);
    expect(before[w.drill.itemId] && isCold(before[w.drill.itemId].last, T0 + DAY)).toBe(true);
  });
});

describe('W2 no warm-up layer outside tempo/warm.ts (static sweep)', () => {
  it('no warm-up tempo, trigger or redo count is defined outside tempo/warm.ts; every warm function comes from it', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = path.join(__dirname, '..');
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    // not the tempo warm-up: the measurement side (ladder.ts passCold, frozen: SPEC-WARMUP Q7), "warm" = played on the
    // instrument (dayCredit), a recent-evidence window (earLevel)
    const ALLOW = new Set(['WARM_EXCUSE_SHARE', 'WARM_MODULES', 'WARM_MS']);
    const FN = /\b(warmUnder|warmBpm|warmUpBpm|warmRedoBpm|warmRedoOf|warmMissed|warmPlan|warmNext)\b/;
    const bad: string[] = [];
    for (const f of walk(path.join(root, 'src'))) {
      const rel = path.relative(root, f).replace(/\\/g, '/');
      if (!/\.(ts|tsx)$/.test(rel) || rel === 'src/engine/tempo/warm.ts') continue;
      fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, '').trim();
        if (!code || /^(\*|\/\*)/.test(code)) return;
        const at = `${rel}:${i + 1}`;
        // a warm constant or function defined here (a second layer)
        const def = code.match(/(?:const|let|function)\s+(WARM_[A-Z_]+|warm\w*(?:Bpm|Under|Redo|Share|Takes|Plan|Next)\w*)\s*[=(:<]/);
        if (def && !ALLOW.has(def[1])) bad.push(`${at} defines ${def[1]}`);
        // a WARM_ constant that is not the engine's
        for (const m of code.matchAll(/\bWARM_[A-Z_]+\b/g)) if (!ALLOW.has(m[0]) && !/^WARM_(MAX|MAX_ROUND|SHARE|POLICY|GAME_TIER)$/.test(m[0])) bad.push(`${at} ${m[0]}`);
        // a warm function imported from anywhere but the engine
        if (/^import\b/.test(code) && FN.test(code) && !/tempo\/warm'/.test(code)) bad.push(`${at} imports a warm function from elsewhere`);
        // a share times a warm tempo
        if (/\bwarm\w*\s*\*\s*0?\.\d|0?\.\d+\s*\*\s*\w*warm/i.test(code)) bad.push(`${at} warm share arithmetic`);
      });
    }
    expect(bad).toEqual([]);
    expect(fs.existsSync(path.join(root, 'src/engine/drills/warmUp.ts'))).toBe(false);
    expect(fs.readFileSync(path.join(root, 'src/engine/tempo/step.ts'), 'utf8')).not.toMatch(/export const (WARM_SHARE|warmBpm)/);
    expect(fs.readFileSync(path.join(root, 'src/engine/drills/keyCoach.ts'), 'utf8')).not.toMatch(/WARM_TAKES|warmV\b/);
  });
});
