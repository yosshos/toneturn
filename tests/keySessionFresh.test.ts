// SPEC-PRACTICE-BY-SUBAREA §3.5 (B3b, owner 2026-12-12): the By key session's fresh slot — reading, play back by ear and
// transposition in the session's key K, measured like scales (item = step × key, fresh content every take, the frozen
// pass rule, the level's key set). The real ladder (keySessionLadder) and coach (coachStart / coachTake / coachAfter).
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, itemPass, newItem } from '../src/engine/drills/ladder';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder, stageDrill } from '../src/engine/drills/stages';
import { generate, itemIdOf } from '../src/engine/drills/generate';
import { DEFAULT_DRILL_SETTINGS, type DrillSpec, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { chalMemSet } from '../src/engine/challenge';
import { isKeyBasedSub, type SubGates } from '../src/engine/practice/subGate';
import { SUB_AREA, SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import { earPrereqMet, FRESH_MIN_MINUTES, freshOpen, freshPick, playbackPick, readingPick, transposePick, transposeSource } from '../src/engine/practice/freshSlot';
import { hearingAllowance, hearingLine, overHearings } from '../src/engine/practice/hearings';
import { keySet, K_R } from '../src/engine/practice/keySets';
import { keyState, requiredKeys } from '../src/engine/practice/keyState';
import { areaBar } from '../src/engine/practice/levelBar';
import { isFreshCall } from '../src/storage/freshCall';
import { defaultChannel } from '../src/engine/drills/channel';
import { familyById } from '../src/engine/drills/plan';
import { readingArea, readingAttemptsOf } from '../src/engine/progressView';

beforeEach(() => chalMemSet(null));

const P = families('piano');
const T0 = Date.parse('2026-12-01T09:00:00');
const DAY = 86_400_000;
const gatesAll = (g: number, over: Partial<Record<PianoSubId, number>> = {}): SubGates => Object.fromEntries(SUB_AREAS.map((s) => [s.id, over[s.id] ?? g])) as SubGates;

function metrics(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** An item played clean (and acquired) `n` times at its target, `at` ms. */
function played(id: string, family: string, key: number, at: number, o: { pass?: boolean; target?: number } = {}): ItemState {
  const target = o.target ?? 100;
  const iso = new Date(at).toISOString();
  return {
    itemId: id,
    family,
    key,
    hands: 'R',
    cleanBpm: target,
    goalBpm: target,
    targetBpm: target,
    streak: 3,
    fails: 0,
    ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 },
    takes: 6,
    last: iso,
    history: [],
    passLog: o.pass ? [{ at: new Date(at - 3 * DAY).toISOString(), bpm: target }, { at: new Date(at - 3 * DAY + 60_000).toISOString(), bpm: target }, { at: iso, bpm: target }] : [{ at: iso, bpm: target }],
    acq: { takes: 2, day: iso.slice(0, 10) },
  } as unknown as ItemState;
}

/** One key session as the screen runs it, with an always-clean player: the visits' rungs in play order. */
function session(items: Record<string, ItemState>, o: { root: number; tier: number; gates: SubGates; minutes: number; now: number; minor?: boolean }) {
  const fam = keySessionLadder(P, o.root, o.minor ? 'minor' : 'major', o.tier, items, { instrument: 'piano', now: o.now, gates: o.gates }) as FamilyDef;
  let now = o.now;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: o.tier >= 2, minutes: o.minutes });
  const order: string[] = [];
  const freshTakes: CoachTake[] = [];
  for (let n = 0; n < 500; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const st = t.level.stage;
    const rung = st?.closing ? 'closing' : (st?.rung ?? t.level.id);
    if (order[order.length - 1] !== rung) order.push(rung);
    if (st?.fresh) freshTakes.push(t);
    const m = metrics(t);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
    now += 40_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return { fam, order, freshTakes };
}

describe('B3b: the fresh slot in By key', () => {
  it('one fresh item in K, after the set and before the closing, at the learner levels; never under 20 minutes', () => {
    for (const tier of [0, 1, 3, 5, 8]) {
      const fam = keySessionLadder(P, 7, 'major', tier, {}, { instrument: 'piano', now: T0, gates: gatesAll(tier) })!;
      const fresh = fam.levels.filter((l) => l.stage?.fresh);
      expect(fresh.length, `tier ${tier}`).toBe(1);
      const d = stageDrill(fresh[0], 0);
      // in K: the item's key is the session's
      expect(((d.spec.key % 12) + 12) % 12).toBe(7);
      // the last visit before the closing but the improvisation closers (build item 6: the closer is the last slot)
      const visits = fam.levels.map((l) => l.stage!);
      const closingV = visits.find((s) => s.closing)!.visit;
      const closers = new Set(visits.filter((s) => s.closer).map((s) => s.visit)).size;
      expect(fresh[0].stage!.visit).toBe(closingV - 1 - closers);
      // the by-ear call is the fresh slot's alone (no block R call rung left in the ladder)
      expect(fam.levels.some((l) => !l.stage?.fresh && /k-phrase-/.test(l.id))).toBe(false);
    }
    // played: once in a 30-minute session, never in a 15-minute one
    const a = session({}, { root: 7, tier: 3, gates: gatesAll(3), minutes: 30, now: T0 });
    const fr = a.order.filter((r) => r.startsWith('fresh-'));
    expect(fr.length).toBe(1);
    // after the slots, right before the improvisation closer (then the closing), once (outside the spiral: the slots'
    // rotation is unchanged)
    const at = a.order.indexOf(fr[0]);
    expect(at).toBeGreaterThan(a.order.indexOf('k-sharm-3'));
    expect(a.order[at + 1]).toMatch(/^k-istage-/);
    expect(a.order.slice(at + 1, a.order.indexOf('closing')).every((r) => r.startsWith('k-istage-'))).toBe(true);
    expect(a.freshTakes.length).toBeGreaterThan(0);
    const b = session({}, { root: 7, tier: 3, gates: gatesAll(3), minutes: FRESH_MIN_MINUTES - 5, now: T0 + DAY });
    expect(b.order.some((r) => r.startsWith('fresh-'))).toBe(false);
  });

  it('fresh items are fresh: a new passage or call on every salt, the same item; unsalted content unchanged', () => {
    const fam = keySessionLadder(P, 2, 'major', 2, {}, { instrument: 'piano', now: T0, gates: gatesAll(2) })!;
    const spec = { ...(stageDrill(fam.levels.find((l) => l.stage?.fresh)!, 0).spec as DrillSpec) };
    expect(isFreshCall(spec)).toBe(true);
    const hash = (s: DrillSpec) => JSON.stringify(generate(s).notes.map((n) => [n.beat, n.pitch]));
    const plain = generate(spec);
    expect(hash(spec)).toBe(hash({ ...spec }));
    const salted = ['s1.1.a', 's1.2.b', 's2.1.c', 's3.1.d'].map((salt) => ({ ...spec, salt }));
    expect(new Set(salted.map(hash)).size).toBeGreaterThanOrEqual(3);
    for (const s of salted) expect(generate(s).itemId).toBe(plain.itemId);
    // the transposition call too
    const tk: DrillSpec = { family: 'k-ear', kind: 'transpose-k', key: 7, hands: 'R', option: 2, src: 0 } as DrillSpec;
    expect(new Set(['a', 'b', 'c', 'd'].map((salt) => hash({ ...tk, salt }))).size).toBeGreaterThanOrEqual(3);
    expect(generate({ ...tk, salt: 'x' }).itemId).toBe(itemIdOf(tk));
  });

  it('reading: at the Sight-reading level in K; K outside K_R(L) → one level lower; L0 outside → an extra key', () => {
    // L2 in G (in K_R(2)): the level-2 (or highest ≤ 2) reading step, in G
    const inSet = readingPick({ root: 7, minor: false, tier: 2, gates: gatesAll(2), items: {} })!;
    expect(keySet('reading', 2, 'major')).toContain(7);
    expect(inSet.lower).toBeUndefined();
    expect(inSet.lvl).toBeLessThanOrEqual(2);
    // L2 in E (not in K_R(2)): one level lower
    expect(keySet('reading', 2, 'major')).not.toContain(4);
    const out = readingPick({ root: 4, minor: false, tier: 2, gates: gatesAll(2), items: {} })!;
    expect(out.lower).toBe(true);
    expect(out.lvl).toBeLessThanOrEqual(1);
    // L0 in A♭: practice in an extra key
    const l0 = readingPick({ root: 8, minor: false, tier: 0, gates: gatesAll(0), items: {} })!;
    expect(l0.extra).toBe(true);
    expect(l0.lvl).toBe(0);
    // the generator, never a written piece; a minor session reads in the minor where the generator has it
    const m = readingPick({ root: 9, minor: true, tier: 5, gates: gatesAll(5), items: {} })!;
    expect(['k-read', 'control', 'k-first']).toContain(m.level.specs[0].family);
    // K_R per the verified ABRSM table (C♯ and F minor at L6)
    expect(K_R[5].min).not.toContain(1);
    expect(K_R[6].min).toEqual(expect.arrayContaining([1, 5]));
  });

  it('play back: only material already practised well (the scale acquired; a voicing passed in Harmony first)', () => {
    // (items are immutable in the app: each take is a new object, and the readers memoize per object)
    let items: Record<string, ItemState> = {};
    // nothing practised: no play back
    expect(playbackPick({ root: 0, minor: false, tier: 0, gates: gatesAll(0), items })).toBeNull();
    expect(earPrereqMet('k-ear-2', 0, false, items)).toBe(false);
    // the C major scale acquired → scale-degree calls in C open (and not in D: that scale is not under the hands)
    items = { ...items, 'scales:scale:0:R': played('scales:scale:0:R', 'scales', 0, T0) };
    const p = playbackPick({ root: 0, minor: false, tier: 0, gates: gatesAll(0), items })!;
    expect(p).not.toBeNull();
    expect(p.stepId).toMatch(/^k-ear-[1-4]$/);
    expect(playbackPick({ root: 2, minor: false, tier: 0, gates: gatesAll(0), items })).toBeNull();
    // chord tones over a 7th chord (k-phrase-1) wait for the 7th chords passed in Harmony
    expect(earPrereqMet('k-phrase-1', 0, false, items)).toBe(false);
    items = { ...items, 'voicings:v-sevenths:5:L': played('voicings:v-sevenths:5:L', 'voicings', 5, T0, { pass: true }) };
    expect(itemPass(items['voicings:v-sevenths:5:L'], 100, 100).target).toBe(true);
    // owner 2026-12-20: and the by-ear melody level just below it (the T3 melody echoes) played back clean
    expect(earPrereqMet('k-phrase-1', 0, false, items)).toBe(false);
    items = { ...items, 'k-ear:echo-tones:0:R': played('k-ear:echo-tones:0:R', 'k-ear', 0, T0) };
    expect(earPrereqMet('k-phrase-1', 0, false, items)).toBe(true);
    // rootless calls wait for rootless voicings, whatever the level
    expect(earPrereqMet('k-ear-11', 0, false, items)).toBe(false);
    // at a high level, every step the prerequisites block is skipped: the pick is a step whose material is practised
    const hi = playbackPick({ root: 0, minor: false, tier: 6, gates: gatesAll(6), items })!;
    expect(earPrereqMet(hi.stepId!, 0, false, items)).toBe(true);
  });

  it('transposition: from L1, only between the level keys of one mode, on material played back cleanly', () => {
    const items: Record<string, ItemState> = { 'scales:scale:0:R': played('scales:scale:0:R', 'scales', 0, T0) };
    // no play back played clean yet: no transposition
    expect(transposePick({ root: 0, minor: false, tier: 1, gates: gatesAll(1), items })).toBeNull();
    items['k-ear:echo-note:0:R'] = played('k-ear:echo-note:0:R', 'k-ear', 0, T0);
    // L1 in C: source and target in K_T(1) majors (C, G, F), source ≠ C
    const t1 = transposePick({ root: 0, minor: false, tier: 1, gates: gatesAll(1), items })!;
    expect(t1.lvl).toBe(1);
    // B10: the L1 take counts on its By topic step (k-ear-17)
    expect(t1.stepId).toBe('k-ear-17');
    expect([7, 5]).toContain(t1.src);
    const d = stageDrill(t1.level, 0);
    expect(d.spec.key % 12).toBe(0);
    expect(d.itemId).toBe('k-ear:transpose-k:0:R:op1');
    // gate 0 still transposes at L1 (the first level), never at L0
    expect(transposePick({ root: 0, minor: false, tier: 0, gates: gatesAll(0), items })!.lvl).toBe(1);
    // D major is not in K_T(1): no transposition into D at L1 (it is at L2)
    expect(transposePick({ root: 2, minor: false, tier: 1, gates: gatesAll(1), items })).toBeNull();
    expect(transposePick({ root: 2, minor: false, tier: 2, gates: gatesAll(2), items })).not.toBeNull();
    // the minor: D and A minor at L1
    expect(transposePick({ root: 9, minor: true, tier: 1, gates: gatesAll(1), items })!.src).toBe(2);
    // the source: the most recently practised other key of the set, else the nearest on the circle (flat side)
    expect(transposeSource(0, false, [0, 7, 5], {})).toBe(5);
    const withF = { ...items, 'scales:scale:7:R': played('scales:scale:7:R', 'scales', 7, T0), 'scales:scale:5:R': played('scales:scale:5:R', 'scales', 5, T0 + DAY) };
    expect(transposeSource(0, false, [0, 7, 5], withF)).toBe(5);
    withF['scales:scale:7:R'] = played('scales:scale:7:R', 'scales', 7, T0 + 2 * DAY);
    expect(transposeSource(0, false, [0, 7, 5], withF)).toBe(7);
    // every transposition the session can serve has K and the source in the level's set
    for (let L = 1; L <= 8; L++)
      for (let k = 0; k < 12; k++) {
        const x = transposePick({ root: k, minor: false, tier: L, gates: gatesAll(L), items });
        if (!x) continue;
        const set = keySet('transpose', x.lvl, 'major');
        expect(set).toContain(k);
        expect(set).toContain(x.src);
        expect(x.src).not.toBe(k);
      }
  });

  it('the kinds rotate: the open kind played longest ago comes next', () => {
    const items: Record<string, ItemState> = { 'scales:scale:0:R': played('scales:scale:0:R', 'scales', 0, T0), 'k-ear:echo-note:0:R': played('k-ear:echo-note:0:R', 'k-ear', 0, T0) };
    const o = { root: 0, minor: false, tier: 1, gates: gatesAll(1), items };
    // (BYKEY-AUDIT G1: Harmonize a melody is the 4th kind, open from L1)
    expect(freshOpen(o).map((x) => x.kind)).toEqual(['reading', 'playback', 'transpose', 'reharm']);
    // reading never played → reading first
    expect(freshPick(o)!.kind).toBe('reading');
    items['k-read:kr-1:0:R'] = played('k-read:kr-1:0:R', 'k-read', 0, T0 + 2 * DAY);
    items['k-ear:echo-note:0:R'] = played('k-ear:echo-note:0:R', 'k-ear', 0, T0 + DAY);
    expect(freshPick(o)!.kind).toBe('transpose');
    // transposition played too: the one never played (reharm) is next, then the rotation goes on
    items['k-ear:transpose-k:0:R'] = played('k-ear:transpose-k:0:R', 'k-ear', 0, T0 + 3 * DAY);
    expect(freshPick(o)!.kind).toBe('reharm');
    items['k-rbr:rb-root:0:RL'] = played('k-rbr:rb-root:0:RL', 'k-rbr', 0, T0 + 4 * DAY);
    expect(freshPick(o)!.kind).toBe('playback');
  });

  it('every fresh kind is served IN the session key (owner 2026-12-18: Ear and Harmonize in the day key, never another)', () => {
    for (const root of [0, 3, 6, 9])
      for (const minor of [false, true]) {
        const o = { root, minor, tier: 4, gates: gatesAll(4), items: { 'scales:scale:0:R': played('scales:scale:0:R', 'scales', 0, T0), 'k-ear:echo-note:0:R': played('k-ear:echo-note:0:R', 'k-ear', 0, T0) } as Record<string, ItemState> };
        for (const p of freshOpen(o)) {
          expect(p.level.keys, `${p.kind} ${root}${minor ? 'm' : ''}`).toEqual([root]);
          for (const d of stageDrill(p.level, 0) ? [stageDrill(p.level, 0)] : []) expect(d.spec.key, `${p.kind}`).toBe(root);
        }
      }
  });

  it('hearings: the stage allowance, shown before and after "Hear again"; a take over it is practice', () => {
    expect(hearingAllowance({ family: 'k-ear', kind: 'transpose-k', option: 1 })).toBe(3);
    expect(hearingAllowance({ family: 'k-ear', kind: 'transpose-k', option: 4 })).toBe(2);
    expect(hearingAllowance({ family: 'k-ear', kind: 'echo-note' })).toBe(3);
    expect(hearingAllowance({ family: 'k-read', kind: 'kr-1' })).toBeNull();
    expect(hearingLine(3, 0).line.en).toBe('2 hearings left for a scored take');
    expect(hearingLine(3, 1).line.he).toBe('נשארה השמעה אחת לטייק נמדד');
    expect(hearingLine(3, 2).line.en).toBe('Another hearing makes this a practice take');
    expect(hearingLine(3, 3)).toEqual({ line: { en: "This take counts as practice. That's fine.", he: 'הטייק הזה נספר כתרגול. זה בסדר.' }, practice: true });
    expect(overHearings(3, 3)).toBe(false);
    expect(overHearings(4, 3)).toBe(true);
    // the take path the screen uses (Drills.tsx): over the allowance → practice only — a clean take at the target never
    // enters the pass log or the clean tempo (the frozen rule sees nothing)
    const d = generate({ family: 'k-ear', kind: 'transpose-k', key: 0, hands: 'R', option: 1, src: 7, salt: 'h' } as DrillSpec);
    const st0 = newItem(d);
    const m = { ...metrics({ drill: d, bpm: 72, stage: null } as unknown as CoachTake), hearings: 4 } as TakeMetrics;
    const over = applyDrillTake({}, st0, m, 72, new Date(T0).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: 72, own: 'slow', channel: 'ear-known' }).state;
    expect(over.cleanBpm).toBe(0);
    expect(over.passLog ?? []).toHaveLength(0);
    const within = applyDrillTake({}, st0, { ...m, hearings: 2 }, 72, new Date(T0).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: 72, channel: 'ear-fresh' }).state;
    expect(within.cleanBpm).toBeGreaterThan(0);
  });

  it('reading and by ear are key-based like scales: the key set, keyState and the level bar count passes per key', () => {
    for (const s of ['reading', 'melodic', 'harmonic'] as const) {
      expect(SUB_AREA[s].keyKind).toBe('key');
      expect(SUB_AREA[s].fresh).toBe(true);
      // their own rotation: never in the key round
      expect(isKeyBasedSub(s)).toBe(false);
    }
    // a reading pass recorded as step × key counts for that key only
    const req = requiredKeys('reading', 1);
    expect(req.length).toBeGreaterThan(1);
    const k = req.find((x) => !x.minor && x.pc !== 0) ?? req[1];
    const rec = { exerciseId: 'read:k-read-1', tier: 1, key: k.pc, at: T0 };
    const learner = { passes: [rec], now: T0 + DAY };
    expect(keyState('reading', k, learner, 1)).toBe('req-passed');
    const other = req.find((x) => x.pc !== k.pc || x.minor !== k.minor)!;
    expect(keyState('reading', other, learner, 1)).toBe('req-not-yet');
    // the level bar: one cell per required reading key, the passed one ready
    const bar = areaBar({ area: 'reading', level: 0, next: 1, learner });
    const seg = bar.segs.find((x) => x.sub === 'reading')!;
    expect(seg.kind).toBe('keys');
    expect(seg.cells.length).toBe(req.length);
    expect(seg.cells.filter((c) => c.mark === 'ready').map((c) => c.key)).toEqual([k]);
    // by ear: melody by ear is per key too (K_E = K_H)
    const byEar = areaBar({ area: 'byear', level: 0, next: 1, learner: { passes: [], now: T0 } });
    expect(byEar.segs.find((x) => x.sub === 'melodic')?.kind).toBe('keys');
  });
  it('every salted fresh-slot take is a fresh attempt: the same item id, new material, the reading record per key', () => {
    const items: Record<string, ItemState> = {};
    const lv = familyById('k-read')!.levels.find((l) => l.id === 'k-read-1')!;
    const spec = { ...lv.specs[0], key: 7 } as DrillSpec;
    for (let i = 0; i < 9; i++) {
      const d = generate({ ...spec, salt: `s${i}` });
      const st = items[d.itemId] ?? newItem(d);
      const ch = defaultChannel(d, items[d.itemId]);
      expect(ch).toBe('page-sight');
      // (owner 2026-12-12: measured like scales — the pass is at the item's target)
      const m = { ...metrics({ drill: d, bpm: itemTargetBpm(d), stage: null } as unknown as CoachTake), salt: `s${i}` } as TakeMetrics;
      const at = new Date(T0 + Math.floor(i / 3) * DAY + (i % 3) * 600_000).toISOString();
      items[d.itemId] = applyTake(st, m, itemTargetBpm(d), at, DEFAULT_DRILL_SETTINGS, { channel: ch, targetBpm: itemTargetBpm(d) }).state;
    }
    expect(Object.keys(items)).toHaveLength(1);
    expect(readingAttemptsOf('keys', items).length).toBe(9);
    const r = readingArea('keys', { items, now: T0 + 4 * DAY })!;
    const recs = r.persist!.passes;
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.every((p) => p.key === 7 && p.exerciseId === 'read:k-read-1')).toBe(true);
    // an unsalted item keeps the old rule: only its first contact is fresh
    const plain = generate({ ...spec, key: 5 });
    const p0 = applyTake(newItem(plain), metrics({ drill: plain, bpm: plain.startBpm, stage: null } as unknown as CoachTake), plain.startBpm, new Date(T0).toISOString(), DEFAULT_DRILL_SETTINGS, { channel: 'page-sight' }).state;
    expect(defaultChannel(plain, p0)).toBe('page-known');
  });
});
