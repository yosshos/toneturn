// SPEC-PRACTICE-BY-SUBAREA §3 (B3): the By key session by sub-area — gated at the learner's level in each sub-area, one
// candidate per key-based sub-area, the key round's coverage term (every open key-based sub-area practised in the key
// within ~3–4 sessions), the round's start kept in the drills settings, the key suggestion required keys first. The
// real ladder (keySessionLadder) and the real coach (coachStart / coachTake / coachAfter) with an always-clean player;
// the harness §3.9 checks that apply now: (a) the round closes, (b) no starving, (e) gating.
import { appendFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder } from '../src/engine/drills/stages';
import { keyLadderPicks, openKeyRungs, rungIdOf } from '../src/engine/drills/keyIndex';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { chalMemSet } from '../src/engine/challenge';
import { isKeyBasedSub, rungLevelOf, rungSubOf, subWindow, type SubGates } from '../src/engine/practice/subGate';
import { withKeyLead, type KeyLeadMap, keyRoundState, keySuggestRank, ROUND_MAX_SESSIONS, ROUND_STALE_MS, roundKeyOf, roundQuota, roundWindow, suggestKeys, withKeyRound, type KeyRoundMap } from '../src/engine/practice/keyRound';
import { weekKeyFromMatrix } from '../src/engine/drills/todayPlan';
import { SUB_AREAS, STEP_SUB, type PianoSubId } from '../src/engine/subAreas';
import type { KeysLeft } from '../src/engine/practice/keyState';
import type { MatrixCell } from '../src/engine/drills/keyMatrix';

beforeEach(() => chalMemSet(null));

const P = families('piano');
const T0 = Date.parse('2026-12-01T09:00:00');
const DAY = 86_400_000;
const gatesAll = (g: number, over: Partial<Record<PianoSubId, number>> = {}): SubGates => Object.fromEntries(SUB_AREAS.map((s) => [s.id, over[s.id] ?? g])) as SubGates;

function metrics(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** One key session as the screen runs it: the ladder with the stored round, the start stored when fresh, the coach to its end. */
function session(items: Record<string, ItemState>, map: KeyRoundMap, o: { root: number; tier: number; gates: SubGates; minutes: number; now: number; jazz?: boolean; keyLead?: KeyLeadMap }) {
  // (the screen hands the ladder a new items object after every take: the learner snapshot is cached by its identity)
  const fam = keySessionLadder(P, o.root, 'major', o.tier, { ...items }, { instrument: 'piano', now: o.now, gates: o.gates, keyRound: map, ...(o.jazz ? { jazz: true } : {}), ...(o.keyLead ? { keyLead: o.keyLead } : {}) }) as FamilyDef;
  const round = fam.keyRound!;
  const stored = round.fresh ? withKeyRound(map, round) : map;
  let now = o.now;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: o.tier >= 2, minutes: o.minutes });
  const areas = new Set<string>();
  // the session's lead: the exercise after the scale (keyCoach leadRotate records its rung and area on the coach state)
  const lead = { r: c.ks?.lead as string | undefined, area: undefined as string | undefined, why: c.ks?.leadWhy as string | undefined };
  const fresh = new Set<string>();
  for (let n = 0; n < 400; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = metrics(t);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m, new Date(now).toISOString()) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
    if (t.level.stage?.area && !t.level.stage.closing) areas.add(t.level.stage.area);
    if (t.level.stage?.fresh) fresh.add(t.level.stage.fresh);
    if (lead.r !== undefined && lead.area === undefined && t.level.stage?.rung === lead.r) lead.area = t.level.stage.area;
    now += 40_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return { fam, round, map: stored, areas, fresh, lead, end: now };
}

/** A learner's sessions in one key (a day apart), the rounds they walk. */
function walk(o: { root?: number; tier: number; gates: SubGates; minutes?: number; sessions: number; jazz?: boolean; items?: Record<string, ItemState>; lead?: boolean }) {
  const items: Record<string, ItemState> = o.items ?? {};
  let map: KeyRoundMap = {};
  let keyLead: KeyLeadMap | undefined;
  const out: ReturnType<typeof session>[] = [];
  for (let s = 0; s < o.sessions; s++) {
    const r = session(items, map, { root: o.root ?? 0, tier: o.tier, gates: o.gates, minutes: o.minutes ?? 30, now: T0 + s * DAY, jazz: o.jazz, keyLead });
    map = r.map;
    // the screen stores the lead once it is played (Drills.tsx onKeyLead)
    if (o.lead && r.lead.r) keyLead = withKeyLead(keyLead, r.round.key, { r: r.lead.r, at: r.end, ...(r.lead.area ? { a: r.lead.area } : {}) });
    out.push(r);
  }
  return out;
}

// (a learner below Level 2 plays the beginner's 2-element set, SPEC-KEY-SESSION-2: the harness's L0 window, 6 sessions)
describe('the key round (§3.4): every open key-based sub-area practised in the key within 4 sessions', () => {
  for (const [label, tier, gates, within] of [
    ['L3 even', 3, gatesAll(3), 4],
    ['L1 even (the beginner set)', 1, gatesAll(1), 6],
    ['L5 uneven (scales 6, build 3)', 5, gatesAll(5, { scales: 6, build: 3 }), 4],
  ] as const)
    it(`${label}: each sub-area of the first round is visited within ${within} sessions; (a) the round closes in ≤ ${within + 1}; (b) none starves`, () => {
      const runs = walk({ tier, gates, sessions: 9 });
      const open = runs[0].round.open;
      expect(open.length).toBeGreaterThan(1);
      expect(open.every(isKeyBasedSub)).toBe(true);
      const seen = new Set<string>();
      runs.slice(0, within).forEach((r) => r.areas.forEach((a) => seen.add(a)));
      expect(open.filter((s) => !seen.has(s)), `${label}: not visited in ${within} sessions`).toEqual([]);
      // (a) a fresh round starts at most every 5 sessions — the round before it closed (or ran out at ROUND_MAX_SESSIONS)
      const starts = runs.map((r, i) => (r.round.fresh ? i : -1)).filter((i) => i >= 0);
      expect(starts[0]).toBe(0);
      expect(starts.length, `${label}: a second round started`).toBeGreaterThan(1);
      for (let k = 1; k < starts.length; k++) expect(starts[k] - starts[k - 1], `${label}: round ${k}`).toBeLessThanOrEqual(within + 1);
      // (b) no open key-based sub-area goes more than 2 rounds without a visit
      for (const s of open) {
        let gap = 0;
        for (let k = 0; k < starts.length; k++) {
          const end = k + 1 < starts.length ? starts[k + 1] : runs.length;
          const hit = runs.slice(starts[k], end).some((r) => r.areas.has(s));
          gap = hit ? 0 : gap + 1;
          expect(gap, `${label}: ${s} starved`).toBeLessThanOrEqual(2);
        }
      }
    }, 240000);
});

// §10.2 the round's capacity (2026-12-13): melody with chords and the arpeggios each hand L0–L2 are owed too; the round
// window (4 sessions from 20 minutes, 6 under) and each session's quota of owed sub-areas (short visits past the set's own)
describe('the round capacity (§10.2): every key-based sub-area within the round window, at L1 / L3 / L5 / L7, 15 / 20 / 30 minutes', () => {
  for (const tier of [1, 3, 5, 7])
    for (const minutes of [15, 20, 30])
      it(`L${tier}, ${minutes} min`, () => {
        const W = roundWindow(minutes);
        // (the horizon fits the bounds asserted below: a first round of up to ROUND_MAX_SESSIONS, then one of W, then a
        // third start — build item 6 put Improvisation · lines in the round, the closer serving it from 20 minutes)
        const runs = walk({ tier, gates: gatesAll(tier), minutes, sessions: Math.max(2 * W + 2, ROUND_MAX_SESSIONS + W + 1) });
        const open = runs[0].round.open;
        // SOLO v0.6: the Solo sub-areas by the LH role are owed by the round (Bass from L0, LH harmony from L1)
        expect(open, 'Solo piano · bass is owed by the round').toContain('bass');
        if (tier >= 1) expect(open, 'Solo piano · LH harmony is owed by the round').toContain('lhharmony');
        if (tier <= 2) expect(open, 'the arpeggios each hand (L0–L2) are owed by the round').toContain('arpeggios');
        const seen = new Set<string>();
        runs.slice(0, W).forEach((r) => r.areas.forEach((a) => seen.add(a)));
        expect(open.filter((s) => !seen.has(s)), `L${tier} ${minutes} min: not visited in ${W} sessions`).toEqual([]);
        // the rounds close: the first (the first key ever, every rung new, no short visits in a round's first session) by
        // ROUND_MAX_SESSIONS; every later one within the window
        const starts = runs.map((r, i) => (r.round.fresh ? i : -1)).filter((i) => i >= 0);
        expect(starts.length, `L${tier} ${minutes} min: a third round started`).toBeGreaterThan(2);
        expect(starts[1], `L${tier} ${minutes} min: the first round's length`).toBeLessThanOrEqual(ROUND_MAX_SESSIONS);
        for (let k = 2; k < starts.length; k++) expect(starts[k] - starts[k - 1], `L${tier} ${minutes} min: round ${k}`).toBeLessThanOrEqual(W);
      }, 240000);
  it('the quota spreads the owed sub-areas over the window but its last session (slack); the window by minutes', () => {
    expect(roundWindow(15)).toBe(6);
    expect(roundWindow(20)).toBe(4);
    expect(roundWindow(30)).toBe(4);
    expect(roundQuota({ due: Array(10).fill('x'), sessions: 0 }, 4)).toBe(4);
    expect(roundQuota({ due: Array(5).fill('x'), sessions: 1 }, 4)).toBe(3);
    expect(roundQuota({ due: Array(3).fill('x'), sessions: 3 }, 4)).toBe(3);
    expect(roundQuota({ due: Array(10).fill('x'), sessions: 0 }, 6)).toBe(2);
    expect(roundQuota({ due: [], sessions: 0 }, 4)).toBe(0);
  });
});

describe('the round state (§3.4) and its store', () => {
  const subs = [
    { sub: 'scales', itemIds: ['a'] },
    { sub: 'lines', itemIds: ['b'] },
  ];
  const take = (at: number, n = 3): ItemState => ({ itemId: 'x', takes: n, takeLog: Array.from({ length: n }, (_, i) => ({ at: new Date(at + i * 40_000).toISOString() })) }) as unknown as ItemState;
  it('none stored: a fresh round, stored by withKeyRound; a resumed session keeps it', () => {
    const r = keyRoundState(undefined, 'piano:0', subs, {}, T0);
    expect(r).toMatchObject({ fresh: true, start: T0, due: ['scales', 'lines'] });
    const map = withKeyRound(undefined, r);
    expect(map).toEqual({ 'piano:0': T0 });
    const r2 = keyRoundState(map, 'piano:0', subs, { a: take(T0 + 60_000) }, T0 + DAY);
    expect(r2).toMatchObject({ fresh: false, start: T0, visited: ['scales'], due: ['lines'], sessions: 1 });
    expect(withKeyRound(map, r2)).toBe(map);
  });
  it('every sub-area visited: the round closes; the next session (≥ 2 h later) starts a new one', () => {
    const items = { a: take(T0 + 60_000), b: take(T0 + DAY) };
    expect(keyRoundState({ 'piano:0': T0 }, 'piano:0', subs, items, T0 + DAY + 10 * 60_000)).toMatchObject({ fresh: false, due: [] });
    expect(keyRoundState({ 'piano:0': T0 }, 'piano:0', subs, items, T0 + 2 * DAY)).toMatchObject({ fresh: true, start: T0 + 2 * DAY });
  });
  it('stale after 14 days; out of sessions after ROUND_MAX_SESSIONS (the missing sub-areas dropped)', () => {
    expect(keyRoundState({ 'piano:0': T0 }, 'piano:0', subs, { a: take(T0 + 60_000) }, T0 + ROUND_STALE_MS + DAY).fresh).toBe(true);
    const many: ItemState = { itemId: 'a', takes: ROUND_MAX_SESSIONS, takeLog: Array.from({ length: ROUND_MAX_SESSIONS }, (_, i) => ({ at: new Date(T0 + 60_000 + i * DAY).toISOString() })) } as unknown as ItemState;
    const last = T0 + 60_000 + (ROUND_MAX_SESSIONS - 1) * DAY;
    expect(keyRoundState({ 'piano:0': T0 }, 'piano:0', subs, { a: many }, last + 5 * 60_000)).toMatchObject({ due: [], dropped: ['lines'] });
    expect(keyRoundState({ 'piano:0': T0 }, 'piano:0', subs, { a: many }, last + DAY).fresh).toBe(true);
  });
  it('due-ness (§10.2): a sub-area cut short is begun; the rubato stage takes count toward a visit; a round after takes in the key is known', () => {
    // one ladder take of lines: begun, not visited
    const r = keyRoundState({ 'piano:0': T0 }, 'piano:0', subs, { a: take(T0 + 60_000), b: take(T0 + 120_000, 1) }, T0 + DAY);
    expect(r).toMatchObject({ visited: ['scales'], begun: ['lines'], due: ['lines'], known: false });
    // plus two free-time takes (withStageTake's stageLog): a visit
    const staged: ItemState = { ...take(T0 + 120_000, 1), stageLog: [{ at: new Date(T0 + 30_000).toISOString() }, { at: new Date(T0 + 60_000).toISOString() }] };
    expect(keyRoundState({ 'piano:0': T0 }, 'piano:0', subs, { a: take(T0 + 60_000), b: staged }, T0 + 10 * 60_000).visited).toEqual(['scales', 'lines']);
    // the next round in the key: known (its first session carries the quota); the first ever is not
    expect(keyRoundState(undefined, 'piano:0', subs, {}, T0).known).toBe(false);
    expect(keyRoundState(undefined, 'piano:0', subs, { a: take(T0 + 60_000) }, T0 + 30 * DAY)).toMatchObject({ fresh: true, known: true });
  });
  it('the key session carries the round; a due sub-area is marked on its visits; the key is per instrument and row', () => {
    const fam = keySessionLadder(P, 2, 'minor', 3, {}, { instrument: 'piano', now: T0, gates: gatesAll(3) })!;
    expect(fam.keyRound!.key).toBe(roundKeyOf('piano', 2, 'minor'));
    expect(fam.keyRound!.key).toBe('piano:2m');
    expect(fam.levels.some((l) => l.stage?.roundDue)).toBe(true);
    // the round's slot comes right after the next harmonised rung: a sub-area the round owes
    const visits = [...new Set(fam.levels.map((l) => `${l.stage!.visit}|${l.stage!.area}`))];
    expect(visits.length).toBeGreaterThan(3);
  });
});

describe('gating (§3.3, harness (e)): nothing opens above the sub-area window, except the challenge episodes', () => {
  const cases: [string, number, SubGates][] = [
    ['L1', 1, gatesAll(1)],
    ['L3', 3, gatesAll(3)],
    ['L3 uneven (scales 1, lines 5)', 3, gatesAll(3, { scales: 1, lines: 5 } as Partial<Record<PianoSubId, number>>)],
    ['L6', 6, gatesAll(6)],
  ];
  for (const [label, tier, gates] of cases)
    it(`${label}: every gated rung's level ≤ its sub-area's gate + 1 (empty levels skipped: the window's top)`, () => {
      for (const root of [0, 3, 8])
        for (const g of ['major', 'minor'] as const) {
          const built = openKeyRungs(P, root, g, tier, { instrument: 'piano', gates }).built;
          for (const b of built) {
            const sub = STEP_SUB[b.rung.id] as PianoSubId | undefined;
            if (!sub || b.rung.block === 'R' || b.rung.block === 'G') continue;
            const w = subWindow(sub, gates[sub] ?? tier);
            expect(w, `${label} ${rungIdOf(b.rung)}: a closed sub-area opened`).not.toBeNull();
            expect(rungLevelOf(b.rung), `${label} ${g} ${root} ${rungIdOf(b.rung)} (${sub} gate ${gates[sub]})`).toBeLessThanOrEqual(w!.hi);
          }
          // the session: one candidate per sub-area, none above the window
          const p = keyLadderPicks(P, root, g, tier, {}, { instrument: 'piano', gates, now: T0 })!;
          const per = new Map<string, number>();
          for (const x of p.chosenR) if (!(x.rung.block === 'S' && !x.rung.mode)) per.set(x.sub, (per.get(x.sub) ?? 0) + 1);
          for (const [s, n] of per) expect(n, `${label} ${g} ${root}: ${s}`).toBe(1);
          for (const x of p.chosenR) expect(x.sub).toBe(rungSubOf(x.rung));
        }
    });
  it('a sub-area held low keeps its higher steps out even when the tier is high (scales 1 at tier 5)', () => {
    const ids = (gates: SubGates) => new Set(openKeyRungs(P, 0, 'major', 5, { instrument: 'piano', gates }).built.filter((b) => STEP_SUB[b.rung.id] === 'scales').map((b) => rungLevelOf(b.rung)));
    expect(Math.max(...ids(gatesAll(5, { scales: 1 } as Partial<Record<PianoSubId, number>>)))).toBeLessThanOrEqual(subWindow('scales', 1)!.hi);
    expect(Math.max(...ids(gatesAll(5)))).toBeGreaterThan(subWindow('scales', 1)!.hi);
  });
});

describe('the key suggestion (§3.4 / §4.4): required keys first, by B7a key state', () => {
  const K = (pc: number, minor = false) => ({ pc, minor });
  const left: KeysLeft = { level: 3, subs: [{ sub: 'scales', left: [K(6)], fading: [K(2)] }, { sub: 'lines', left: [K(6), K(10)], fading: [] }], left: 3, fading: 1 };
  it('required and not yet (most sub-areas first), then fading, then the rest in the given order', () => {
    expect(suggestKeys([K(0), K(2), K(6), K(7), K(10)], [left])).toEqual([K(6), K(10), K(2), K(0), K(7)]);
    const r = keySuggestRank([left]);
    expect(r(K(6))).toBeLessThan(r(K(10)));
    expect(r(K(10))).toBeLessThan(r(K(2)));
    expect(r(K(2))).toBeLessThan(r(K(0)));
    // a minor key is its own key
    expect(r(K(6, true))).toBe(r(K(0)));
  });
  it('the key of the week takes a required key first, need only among equals', () => {
    const cell = (root: number, share: number) => ({ group: 'major', root, need: { s: 0, share, cool: false } }) as unknown as MatrixCell;
    const cells = [cell(0, 0.1), cell(6, 0.9), cell(7, 0.2)];
    expect(weekKeyFromMatrix(cells, 'major', [0, 7, 2, 9, 4, 11, 6])).toBe(0);
    const r = keySuggestRank([left]);
    expect(weekKeyFromMatrix(cells, 'major', [0, 7, 2, 9, 4, 11, 6], (root) => r(K(root)))).toBe(6);
  });
});

// BYKEY-AUDIT 2026-12-18 (owner wish): the key session rotates over EVERYTHING open at the learner's level in the key,
// across all the piano areas, through the one selection engine (select.ts, keyCoach keySelect): every open sub-area —
// Touch, Time, Harmonize a melody (the fresh slot's 4th kind) and the Comping / Chord melody a Harmony step unlocks
// included — shows within two round windows, and the lead's AREA never repeats back to back.
describe('the by-key rotation over every open sub-area (BYKEY-AUDIT)', () => {
  const profiles: { label: string; tier: number; minutes: number; jazz: boolean; open: string[] }[] = [
    { label: 'L2 (20 min)', tier: 2, minutes: 20, jazz: false, open: ['scales', 'arpeggios', 'fingers', 'hands', 'touch', 'time', 'build', 'connect', 'comping', 'bass', 'lhharmony', 'reharm', 'vocabulary', 'lines', 'reading', 'melodic'] },
    { label: 'L4 jazz (30 min)', tier: 4, minutes: 30, jazz: true, open: ['scales', 'arpeggios', 'fingers', 'hands', 'touch', 'time', 'build', 'connect', 'comping', 'chordmelody', 'bass', 'lhharmony', 'reharm', 'vocabulary', 'lines', 'reading', 'melodic', 'transpose'] },
  ];
  for (const { label, tier, minutes, jazz, open } of profiles) {
    const runs = walk({ tier, gates: gatesAll(tier), minutes, jazz, lead: true, sessions: 12 });
    const W = roundWindow(minutes);
    it(`${label}: every open sub-area appears within two round windows (${2 * W} sessions)`, () => {
      const seen = (sess: number) => new Set(runs.slice(0, sess).flatMap((r) => [...r.areas]));
      const within = seen(2 * W);
      expect(open.filter((a) => !within.has(a)), `${label}: missing within ${2 * W} sessions`).toEqual([]);
      // … and none goes a whole two windows without a visit afterwards (12 sessions: the third window's first 4)
      for (const a of open) {
        let gap = 0;
        for (const r of runs) {
          gap = r.areas.has(a) ? 0 : gap + 1;
          expect(gap, `${label}: ${a} unvisited for ${gap} sessions`).toBeLessThanOrEqual(2 * W);
        }
      }
      if (process.env.BYKEY_PROFILE) {
        const count = new Map<string, number>();
        for (const r of runs) for (const a of r.areas) count.set(a, (count.get(a) ?? 0) + 1);
        const leads = runs.map((r) => `${r.lead.area ?? '?'}${r.lead.why && r.lead.why !== 'rotated' && r.lead.why !== 'other' ? '(' + r.lead.why + ')' : ''}`);
        appendFileSync(process.env.BYKEY_PROFILE, `${label}\n` + [...count].sort().map(([a, n]) => `${a} ${n}`).join(', ') + `\nleads: ${leads.join(' ')}\n`);
      }
    }, 240000);
    it(`${label}: the lead's area never repeats back to back (but the tempo build and the hierarchy gate)`, () => {
      for (let i = 1; i < runs.length; i++) {
        const [a, b] = [runs[i - 1].lead, runs[i].lead];
        if (!a.area || !b.area || b.why === 'tempo' || b.why === 'gate') continue;
        expect(b.area, `${label}: session ${i + 1} led ${b.area} after ${a.area}`).not.toBe(a.area);
      }
    }, 240000);
  }
  it('L4 jazz, nothing seeded: Chord melody is closed by a Harmony step — the session steers to it, and it opens within a round', () => {
    const runs = walk({ tier: 4, gates: gatesAll(4), minutes: 30, jazz: true, lead: true, sessions: 5 });
    expect(runs[0].fam.levels.some((l) => l.stage?.unlock), 'session 1 carries the unlocking Harmony step').toBe(true);
    const first = runs.findIndex((r) => r.areas.has('chordmelody'));
    expect(first, 'Chord melody opens').toBeGreaterThan(0);
    expect(first, 'within the first round window').toBeLessThan(roundWindow(30));
    // the step leaves the ladder once it has a clean take
    expect(runs[first].fam.levels.some((l) => l.stage?.unlock)).toBe(false);
  }, 240000);
  it('Touch and Time are two groups of their own, each owed a light visit per round window; the lead never takes the scale', () => {
    const p = keyLadderPicks(P, 0, 'major', 4, {}, { instrument: 'piano', gates: gatesAll(4), now: T0 })!;
    expect(p.chosenR.some((x) => x.sub === 'touch')).toBe(true);
    expect(p.chosenR.some((x) => x.sub === 'time')).toBe(true);
    expect(p.chosenR.some((x) => x.sub === 'touchtime')).toBe(false);
  });
});
