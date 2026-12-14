// Build item 6 (docs/AUDIT-IMPROV-FINAL-2026-12-13.md §5, §7; SPEC-PRACTICE-BY-SUBAREA §3.6): improvisation inside By key.
//   • the closer: sessions of 20 minutes or more end (before the closing return to the scale) with the lowest given
//     lines stage of the learner's Lines level not passed in the key; under 20 minutes no closer is played; every third
//     closer is the level's unseen stage; with a vocabulary slot the closer is the lick bridge; the closer never leads;
//   • lead rotation: no exercise leads twice in a row (the session lead, and the improvisation frontier) except the tempo
//     build and the hierarchy gate;
//   • one achievement record: an improvisation stage played in By key carries to By topic (same item id, start tempo).
// The real ladder (keySessionLadder) and the real coach (coachStart / coachTake / coachAfter), an always-clean player.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachBackground, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { ksPlan } from '../src/engine/drills/keyCoach';
import { openKeyRungs, stageKeyLevel } from '../src/engine/drills/keyIndex';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { chalMemSet } from '../src/engine/challenge';
import { withKeyLead, withKeyRound, type KeyLeadMap, type KeyRoundMap } from '../src/engine/practice/keyRound';
import { SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import type { SubGates } from '../src/engine/practice/subGate';
import { STAGES, STAGE_FAMILY, stageStepId } from '../src/engine/improv/stageLadder';
import { CLOSER_MIN_MINUTES, closerIsUnseen, closerStage, stageFrontier, withCloser, type CloserCount } from '../src/engine/improv/closer';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';

beforeEach(() => chalMemSet(null));

const P = families('piano');
const order = 'fifths-up' as const;
const T0 = Date.parse('2026-12-01T09:00:00');
const DAY = 86_400_000;
const gatesAll = (g: number, over: Partial<Record<PianoSubId, number>> = {}): SubGates => Object.fromEntries(SUB_AREAS.map((s) => [s.id, over[s.id] ?? g])) as SubGates;
const idx = (code: string) => STAGES.findIndex((s) => s.code === code);

function metrics(t: CoachTake, nps = t.nps ?? 0): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

type Row = { t: CoachTake; nps: number; min: number };
/** One coach session as the screen runs it: every take into the one store, the take's real length on the clock. */
function run(fam: FamilyDef, items: Record<string, ItemState>, t0: number, bg: CoachBackground, max = 500): { rows: Row[]; c: CoachState; c0: CoachState } {
  let now = t0;
  const c0 = coachStart(fam, items, order, now, bg);
  let c = c0;
  const rows: Row[] = [];
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, order, () => true);
    const free = t.stage === 'free';
    const nps = free ? 0 : (t.nps ?? (t.bpm * notesPerBeat(t.drill)) / 60);
    const m = metrics(t, nps);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
    rows.push({ t, nps, min: (now - t0) / 60_000 });
    const played = t.play ? subDrill(d, t.play.per) : d;
    now += Math.min(60, free ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6) * 1000;
    const nx = coachAfter(fam, c, t, m, items, order, now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return { rows, c, c0 };
}

/** A learner's By key sessions in one key, a day apart, with the screen's stores: the round, the lead, the closer count. */
function walk(o: { root: number; tier: number; minutes: number; sessions: number; minor?: boolean; gates?: SubGates }) {
  const items: Record<string, ItemState> = {};
  let keyRound: KeyRoundMap = {};
  let keyLead: KeyLeadMap = {};
  let closer: CloserCount | undefined;
  const out: { fam: FamilyDef; rows: Row[]; c: CoachState; c0: CoachState; closerN: number }[] = [];
  for (let s = 0; s < o.sessions; s++) {
    const t = T0 + s * DAY;
    const closerN = closer?.n ?? 0;
    const fam = keySessionLadder(P, o.root, o.minor ? 'minor' : 'major', o.tier, items, { instrument: 'piano', now: t, gates: o.gates ?? gatesAll(o.tier), keyRound, keyLead, closerN }) as FamilyDef;
    if (fam.keyRound?.fresh) keyRound = withKeyRound(keyRound, fam.keyRound);
    const r = run(fam, items, t, { noProbe: true, skilled: o.tier >= 2, minutes: o.minutes });
    // (Drills.tsx: the planned lead once played is the key's last lead; the closer once played counts)
    const lead = r.c0.ks?.lead;
    if (lead && fam.keyRound && r.rows.some((x) => x.t.stageInfo?.rung === lead && !x.t.stageInfo.closing)) keyLead = withKeyLead(keyLead, fam.keyRound.key, { r: lead, at: r.c0.startedAt });
    if (r.rows.some((x) => x.t.stageInfo?.closer)) closer = withCloser(closer, r.c0.startedAt);
    out.push({ fam, ...r, closerN });
  }
  return out;
}

/** The visits in play order (a visit's run of takes once; variation takes ride on their visit). */
const visitOrder = (rows: Row[]) => {
  const out: { v: number; closer?: string; closing?: boolean; area?: string; rung: string }[] = [];
  for (const x of rows) {
    const s = x.t.stageInfo;
    if (!s) continue;
    if (out[out.length - 1]?.v === s.visit) continue;
    out.push({ v: s.visit, rung: s.rung, ...(s.closer ? { closer: s.closer } : {}), ...(s.closing ? { closing: true } : {}), ...(s.area ? { area: s.area } : {}) });
  }
  return out;
};

describe('the closer (§3.6): pure rules', () => {
  it('the lowest given lines stage of the Lines level not passed in the key; a minor key its minor twin; climbs past a done level', () => {
    expect(closerStage({ linesLevel: 1, minor: false, passed: () => false, n: 0 })).toEqual({ i: idx('1a'), kind: 'given' });
    // 1a passed in the key: the next given one (1b, 1c are unseen-content stages: given false)
    expect(closerStage({ linesLevel: 1, minor: false, passed: (i) => i === idx('1a'), n: 0 })).toEqual({ i: idx('1d'), kind: 'given' });
    // Level 4 major: 4a; 4b runs in minor only (skipped in major); a minor key below its minor stages: the "either" one
    expect(closerStage({ linesLevel: 4, minor: false, passed: (i) => i === idx('4a'), n: 0 })!.i).toBe(idx('4c'));
    expect(closerStage({ linesLevel: 4, minor: true, passed: () => false, n: 0 })!.i).toBe(idx('4b'));
    // a minor key at Level 2 (no given stage runs in minor there): the level's lowest "either" stage, the motif (2c)
    expect(closerStage({ linesLevel: 2, minor: true, passed: () => false, n: 0 })!.i).toBe(idx('2c'));
    // every given stage of Level 0 passed: Level 1's lowest
    const l0 = STAGES.map((s, i) => (s.level === 0 && s.sub === 'lines' ? i : -1)).filter((i) => i >= 0);
    expect(closerStage({ linesLevel: 0, minor: false, passed: (i) => l0.includes(i), n: 0 })!.i).toBe(idx('1a'));
  });
  it('every third closer is the unseen stage (key-free credit); with a vocabulary slot the lick bridge (the same given stage)', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map(closerIsUnseen)).toEqual([false, false, true, false, false, true, false, false, true]);
    expect(closerStage({ linesLevel: 3, minor: false, passed: () => false, n: 2 })).toEqual({ i: idx('3u'), kind: 'unseen' });
    expect(closerStage({ linesLevel: 3, minor: false, passed: () => false, n: 1, vocab: true })).toEqual({ i: idx('3a'), kind: 'lick' });
    expect(withCloser(undefined, 5)).toEqual({ n: 1, at: 5 });
    expect(withCloser({ n: 1, at: 5 }, 5)).toEqual({ n: 1, at: 5 });
    expect(withCloser({ n: 1, at: 5 }, 9)).toEqual({ n: 2, at: 9 });
  });
});

describe('the closer in the session (sweep): 20+ minutes end with it, under 20 never; every third unseen; it never leads', () => {
  const cases = [
    { label: 'L1 C major, 30 min', root: 0, tier: 1, minutes: 30 },
    { label: 'L3 F major, 20 min', root: 5, tier: 3, minutes: 20 },
    { label: 'L5 A minor, 30 min', root: 9, tier: 5, minutes: 30, minor: true },
    { label: 'L3 G major, 15 min', root: 7, tier: 3, minutes: 15 },
  ];
  for (const k of cases)
    it(k.label, () => {
      const runs = walk({ ...k, sessions: 6 });
      runs.forEach((r, s) => {
        const vs = visitOrder(r.rows);
        const played = vs.filter((x) => x.closer);
        const plan = ksPlan(r.fam, r.c0, {});
        if (k.minutes >= CLOSER_MIN_MINUTES) {
          // one closer, last before the closing return to the scale; the plan lists it there too
          expect(played.length, `${k.label} #${s}: closers played`).toBe(1);
          const at = vs.findIndex((x) => x.closer);
          expect(vs.slice(at + 1).every((x) => x.closing), `${k.label} #${s}: ${vs.map((x) => x.rung).join(' > ')}`).toBe(true);
          const kinds = plan.map((p) => p.kind);
          expect(kinds.indexOf('closer'), `${k.label} #${s}: plan ${kinds.join(',')}`).toBe(kinds.length - (kinds.includes('closing') ? 2 : 1));
          // no double lines: lines is no slot of a session with the closer
          expect(vs.filter((x) => x.area === 'lines' && !x.closer).length, `${k.label} #${s}: lines slot beside the closer`).toBe(0);
          // every third closer is the unseen stage (a fresh chart each take)
          const cl = r.fam.levels.find((l) => l.stage?.visit === played[0].v)!;
          const st = STAGES[Number(cl.id.replace(/^key-\d+-k-istage-/, '')) - 1];
          if (closerIsUnseen(r.closerN) && STAGES.some((x) => x.level >= k.tier && x.sub === 'lines' && !x.given && x.form.kind === 'unseen' && (x.mode === 'either' || (x.mode === 'minor') === !!k.minor))) expect(st.given, `${k.label} #${s}: closer ${r.closerN} is unseen`).toBe(false);
          else expect(st.given, `${k.label} #${s}: closer ${r.closerN} is given`).toBe(true);
        } else {
          expect(played.length, `${k.label} #${s}: a closer under ${CLOSER_MIN_MINUTES} minutes`).toBe(0);
          expect(plan.some((p) => p.kind === 'closer')).toBe(false);
        }
        // the closer never leads: the session's planned lead is never a closer visit
        const lead = r.c0.ks?.lead;
        const closerRungs = new Set(r.fam.levels.filter((l) => l.stage?.closer).map((l) => l.stage!.rung));
        if (lead) expect(closerRungs.has(lead) && r.c0.ks!.spiral?.set.some((id) => r.fam.levels.find((l) => l.stage?.visit === Number(id))?.stage?.closer), `${k.label} #${s}: the closer leads`).toBe(false);
        const firstAfterScale = vs.find((x) => x.rung !== 'scale' && x.area !== 'scales');
        expect(firstAfterScale?.closer, `${k.label} #${s}: the first exercise is the closer`).toBeUndefined();
      });
      // over 6 sessions of 20+ minutes the count reaches 6: closers 3 and 6 were unseen
      if (k.minutes >= CLOSER_MIN_MINUTES) expect(runs.map((r) => r.closerN)).toEqual([0, 1, 2, 3, 4, 5]);
    }, 240000);
});

describe('variety (B11): the closer takes rotate their constraints through the shared selector, no second picker', () => {
  it('a 30-minute session closer plays constraint variations (the same variation take path as By topic)', () => {
    const runs = walk({ root: 0, tier: 3, minutes: 30, sessions: 3 });
    const vary = runs.flatMap((r) => r.rows.filter((x) => x.t.stageInfo?.closer && x.t.variation));
    expect(vary.length).toBeGreaterThan(0);
    for (const x of vary) expect(x.t.variation!.kind).toBe('axis');
  }, 120000);
});

describe('lead rotation: no exercise leads two sessions running, but for the tempo build and the hierarchy gate', () => {
  it('the session lead (keySelect): a repeat lead is always the tempo build, the gate, or the first session', () => {
    for (const k of [{ root: 2, tier: 3, minutes: 30 }, { root: 8, tier: 1, minutes: 20 }]) {
      const runs = walk({ ...k, sessions: 6 });
      for (let s = 1; s < runs.length; s++) {
        const [a, b] = [runs[s - 1].c0.ks, runs[s].c0.ks];
        if (a?.lead && b?.lead && a.lead === b.lead) expect(['tempo', 'gate', 'first'], `#${s} ${b.lead} led again: ${b.leadWhy}`).toContain(b.leadWhy);
      }
    }
  });
  it('the improvisation frontier (keyIndex): the stage that led last session gives way, unless mid-climb or gated', () => {
    const gates = gatesAll(1);
    const now = T0 + 3 * DAY;
    const yesterday = new Date(now - DAY).toISOString();
    const front = (items: Record<string, ItemState>) => openKeyRungs(P, 0, 'major', 1, { instrument: 'piano', gates, items, now }).built.filter((b) => b.rung.fam === STAGE_FAMILY).map((b) => b.rung.id);
    const lvl = stageKeyLevel(P, 0, 0, false)!;
    const ds = specDrills(lvl, 0, order);
    const at = (share: number): Record<string, ItemState> => Object.fromEntries(ds.map((d) => [d.itemId, { ...newItem(d), takes: 6, cleanBpm: Math.round(share * itemTargetBpm(d)), goalBpm: Math.round(share * itemTargetBpm(d)), last: yesterday, history: [{ at: yesterday, bpm: Math.round(share * itemTargetBpm(d)), cv: 0 }] } as ItemState]));
    expect(front({})).toEqual([stageStepId(0)]);
    // 0a led yesterday, far below its target: another open stage leads today
    const far = front(at(0.6));
    expect(far.length).toBe(1);
    expect(far[0]).not.toBe(stageStepId(0));
    // (1) the tempo build: 0a started and within 10 % of its target: it leads again to finish the climb
    expect(front(at(0.95))).toEqual([stageStepId(0)]);
    // pure rule: (2) the hierarchy gate — nothing else useful is open — and played this same session (nothing to rotate)
    const c = (k: number, s: 0 | 1 | 2, last: string, gap = 0.5, started = true) => ({ k, s, gap, started, last });
    expect(stageFrontier([c(0, 1, yesterday), c(1, 2, '2026-11-01T00:00:00Z')], now, 2 * 3_600_000)).toEqual({ k: 0, why: 'gate' });
    expect(stageFrontier([c(0, 1, new Date(now - 60_000).toISOString()), c(1, 0, '', 1, false)], now, 2 * 3_600_000)).toEqual({ k: 0, why: 'first' });
    expect(stageFrontier([c(0, 1, yesterday), c(1, 0, '', 1, false)], now, 2 * 3_600_000)).toEqual({ k: 1, why: 'rotated' });
  });
});

describe('one achievement record: By key ↔ By topic for an improvisation stage (sweep: 4c in A major)', () => {
  // a Level 4 learner whose 4a is passed in A: the closer is 4c (4b runs in minor only)
  const K = 9;
  const i4c = idx('4c');
  const items: Record<string, ItemState> = {};
  const l4a = stageKeyLevel(P, idx('4a'), K, false)!;
  for (const d of specDrills(l4a, 0, order)) {
    const tg = itemTargetBpm(d);
    const iso = new Date(T0 - 5 * DAY).toISOString();
    items[d.itemId] = { ...newItem(d), takes: 9, cleanBpm: tg, goalBpm: tg, targetBpm: tg, streak: 3, last: iso, history: [{ at: iso, bpm: tg, cv: 0 }], passLog: [{ at: new Date(T0 - 9 * DAY).toISOString(), bpm: tg }, { at: new Date(T0 - 7 * DAY).toISOString(), bpm: tg }, { at: iso, bpm: tg }] } as ItemState;
  }
  const fam = keySessionLadder(P, K, 'major', 4, items, { instrument: 'piano', now: T0, gates: gatesAll(4) }) as FamilyDef;
  const key = run(fam, items, T0, { noProbe: true, skilled: true, minutes: 30 });
  const closerTakes = key.rows.filter((x) => x.t.stageInfo?.closer && !x.t.variation && x.t.stage === null);
  const before: Record<string, ItemState> = JSON.parse(JSON.stringify(items));
  // By topic: the stage's own step (the stage row of Improvisation · lines), in the key just practised By key
  const stageFam = P.find((f) => f.id === STAGE_FAMILY)!;
  const topicFam: FamilyDef = { ...stageFam, levels: stageFam.levels.filter((l) => l.id === stageStepId(i4c)).map((l, k) => ({ ...l, level: k + 1 })) };
  const topic = run(topicFam, items, T0 + DAY, { skilled: true, minutes: 16, startKey: K }, 40);

  it('By key played 4c in A as the closer', () => {
    expect(closerTakes.length).toBeGreaterThan(0);
    expect(closerTakes[0].t.drill.spec.option).toBe(i4c);
    expect(closerTakes[0].t.drill.spec.key % 12).toBe(K);
  });
  it('By topic opens the same item (one record: stage item id + key) at the tempo reached By key, never from scratch', () => {
    const id = closerTakes[0].t.drill.itemId;
    // (the declared warm-up at 80 % comes first, owner Q42; then the take at last time's finishing tempo)
    const first = topic.rows.find((x) => x.t.drill.itemId === id && x.t.stage === null && !x.t.variation && !x.t.warm && !x.t.declared);
    expect(first, `By topic never met ${id}: ${[...new Set(topic.rows.map((x) => x.t.drill.itemId))].slice(0, 5).join(', ')}`).toBeTruthy();
    const end = before[id]?.endBpm?.bpm ?? 0;
    const was = (reachedBpm(achieved(before, first!.t.drill)) * notesPerBeat(first!.t.drill)) / 60;
    expect(end).toBeGreaterThan(0);
    expect(was).toBeGreaterThan(0);
    // the By key session's finishing tempo (a notch under it at the lowest), far above the stage's start tempo
    expect(first!.t.bpm, `${id}: By topic opened at ♩${first!.t.bpm} after ♩${end} By key`).toBeGreaterThanOrEqual(0.9 * end - 1e-6);
    expect(first!.t.bpm).toBeGreaterThan(first!.t.drill.startBpm);
    // and the stage: the same improvisation stage (one item per stage and key), not the level's first stage again
    expect(first!.t.drill.spec.option).toBe(i4c);
    expect(first!.t.drill.spec.key % 12).toBe(K);
  });
});
