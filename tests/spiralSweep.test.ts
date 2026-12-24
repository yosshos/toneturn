// Owner 2026-12-05 (one engine, two axes), the topic axis: a family run from the By topic hub keeps the exercise kind
// and rotates the keys in visits (spiral.ts) — blocked until 2 clean takes, then visits of about 3 takes over a set of
// 3–4 keys; a return after a clean take opens at the coach’s next tempo, after a miss a notch under (2026-12-23); symmetric material rotates only among its distinct
// transpositions. Simulated learners (fresh, mid, advanced) enter from the hub; every main take stays in the family
// (lead-ins and warm-ups are announced takes of their own kind), never faster after a miss, never the same clean take
// twice at one tempo, and the session rises.
import { CHAL_CAP, CHAL_SURE_TAU, chalMemSet, chalTau } from '../src/engine/challenge';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, levelKeys, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachBackground, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, COLD_GAP_MS, itemPass, ladderStep, newItem, RECORD_MIN } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { distinctKeys, VISIT_EXTRA, VISIT_TAKES } from '../src/engine/drills/spiral';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';
import { keySessionLadder } from '../src/engine/drills/stages';
import { mergeItem } from '../src/storage/drillMerge';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';
import { localDayOf } from '../src/engine/localDay';
import { measureDue } from '../src/engine/drills/measure';
import { warmUpBpm } from '../src/engine/tempo/warm';
import { startBpm } from '../src/engine/tempo/firstTempo';
import { RETURN_SHARE } from '../src/engine/tempo/start';

/** The return rule (decided 2026-12-23, SPEC-SPIRAL-PRACTICE §2.5; for a clean return in the same session it replaces "each return a
 *  notch slower" of 2026-12-05): left clean, an item returns where it left or at the coach's own next tempo, at most one step of the
 *  step rule up (its hard ceiling is 22 %, and 2 ♩ at the least); left on a miss, it returns under the missed take. */
const STEP_MOST = 1.22;
const returnOk = (at: number, left: { bpm: number; v: V }): boolean => (left.v === 'clean' ? at >= left.bpm - 1e-6 && at <= Math.max(left.bpm + 2, left.bpm * STEP_MOST) + 1e-6 : left.v === 'almost' ? at <= left.bpm + 1e-6 : at < left.bpm - 1e-6);

const order = 'fifths-up' as const;
const P = families('piano');
const fam = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const AB = 8;
const T0 = Date.parse('2026-12-05T08:00:00');

type V = 'clean' | 'almost' | 'not';
function metrics(t: CoachTake, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: v === 'clean' ? 1 : 0.8, wrong: v === 'not' ? 2 : 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** History before the session: the A♭ items of the first scale levels at a share of their target. */
function profile(p: 'fresh' | 'mid' | 'advanced'): Record<string, ItemState> {
  if (p === 'fresh') return {};
  const share = p === 'mid' ? 0.85 : 1.6;
  const items: Record<string, ItemState> = {};
  for (const l of fam('scales').levels.slice(0, 4))
    l.specs.forEach((_, k) => {
      for (const d of specDrills(l, k, order)) {
        if (d.spec.key !== AB) continue;
        const bpm = Math.round(itemTargetBpm(d) * share);
        // (owner Q44/Q46: the measuring take is due on a later LOCAL day — 00:00 UTC is 12-04 in every zone the tests use)
        items[d.itemId] = { ...newItem(d), takes: 12, cleanBpm: bpm, rubato: { free: 2, quarters: 2 }, last: '2026-12-04T00:00:00Z', history: [{ at: '2026-12-04T00:00:00Z', bpm, cv: 0 }] };
      }
    });
  return items;
}

interface Row {
  t: CoachTake;
  v: V;
  nps: number;
  /** The coach's state the take was planned from. */
  c: CoachState;
}
const HUB: CoachBackground = { skilled: true, noProbe: true, gate: 'piano', spiral: true, minutes: 16 };
function session(f: FamilyDef, items: Record<string, ItemState>, player: (i: number, t: CoachTake) => V, n = 48, bg: CoachBackground = HUB, t0 = T0): Row[] {
  // each scripted session is its own learner: the shared challenge memory (β, the cross-module gap, the log) starts empty
  chalMemSet(null);
  let now = t0;
  let c = coachStart(f, items, order, now, bg);
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    const v = t.stage === 'free' ? 'clean' : player(i, t);
    const m = metrics(t, v);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    // as the screen saves it (Drills.tsx): the take's kind, the measuring take (owner Q44/Q46), and whether it qualifies
    // for the cold measurement
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyDrillTake(items, s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    rows.push({ t, v, c, nps: t.stage === 'free' ? 0 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60) });
    now += 45_000;
    const nx = coachAfter(f, c, t, m, items, order, now);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}

/** The level itself (no prerequisite gate sending the run to an earlier family). */
const NOGATE: CoachBackground = { skilled: true, noProbe: true, spiral: true, minutes: 16 };
const PROFILES = ['fresh', 'mid', 'advanced'] as const;
const missy = (i: number): V => (i % 3 === 2 ? 'not' : i % 5 === 4 ? 'almost' : 'clean');
// (a variation take, variation.ts, is on its own item and outside the straight rotation: tests/variationSweep.test.ts)
const mains = (rows: Row[]) => rows.filter((r) => r.t.kind === 'main' && !r.t.probe && !r.t.variation);

describe('the spiral, topic axis (By topic hub)', () => {
  for (const p of PROFILES)
    describe(`${p} learner`, () => {
      it('the keys rotate: after the first key is acquired, play moves on to other keys', () => {
        const rows = mains(session(fam('scales'), profile(p), () => 'clean'));
        const keys = new Set(rows.map((r) => `${r.t.level.id}:${r.t.drill.spec.key}`));
        expect(keys.size, `${p}: keys played ${[...keys].join(' ')}`).toBeGreaterThan(1);
      });

      it('visits are short once a key is acquired: never more than 3 + 2 timed takes of one key in a row', () => {
        for (const player of [() => 'clean' as V, missy]) {
          const rows = mains(session(fam('scales'), profile(p), player));
          let run = 0;
          let at = '';
          let acquired = false;
          for (const r of rows) {
            // (an item's warm-up is no take of the visit, coach.ts spiralNext; each hand has its own since practice/handTurn.ts)
            if (r.t.stage !== null || r.t.warm) continue;
            const k = `${r.t.level.id}:${r.t.drill.spec.key}`;
            if (k !== at) {
              at = k;
              run = 0;
              acquired = !!r.c.spiral?.slots.find((x) => x.id === String(r.t.drill.spec.key))?.acq;
            }
            run++;
            if (acquired) expect(run, `${p}: ${k} played ${run} timed takes in one visit`).toBeLessThanOrEqual(VISIT_TAKES + VISIT_EXTRA);
          }
        }
      });

      it('every main take stays in the chosen family (lead-ins and warm-ups are their own announced kinds)', () => {
        const rows = session(fam('scales'), profile(p), missy);
        for (const r of rows) if (r.t.kind === 'main') expect(r.t.drill.itemId.startsWith('scales:'), r.t.drill.itemId).toBe(true);
      });

      it('a return to a key left clean opens at the coach’s own next tempo: never under where it left, never more than a step up', () => {
        // (a longer session: the challenge takes of step (f) use some of the 16 minutes)
        const rows = mains(session(fam('scales'), profile(p), () => 'clean', 48, { ...HUB, minutes: 24 }));
        const last = new Map<string, { bpm: number; v: V }>();
        let prev = '';
        let returns = 0;
        for (const r of rows) {
          if (r.t.stage !== null) continue;
          const id = r.t.drill.itemId;
          const k = `${r.t.level.id}:${r.t.drill.spec.key}`;
          const l = last.get(id);
          if (k !== prev && l && r.c.at !== undefined) {
            returns++;
            expect(returnOk(r.t.bpm, l), `${p}: back to ${id} at ${r.t.bpm} after ${l.bpm} ${l.v}`).toBe(true);
          }
          last.set(id, { bpm: r.t.bpm, v: r.v });
          prev = k;
        }
        // (2026-12-23: the advanced learner finishes an easy item inside its first visit and is handed on: steps up, no return)
        if (p === 'advanced') expect(returns + rows[rows.length - 1].c.promoted, `${p}: no key came back and no step up`).toBeGreaterThan(0);
        else expect(returns, `${p}: no key came back`).toBeGreaterThan(0);
      });

      it('a return to a key left on a miss opens under the missed take', () => {
        // (every key's second visit ends on misses)
        const rows = mains(session(fam('scales'), profile(p), (i) => (i % 7 >= 4 ? 'not' : 'clean'), 60, { ...HUB, minutes: 30 }));
        const last = new Map<string, { bpm: number; v: V }>();
        let prev = '';
        let returns = 0;
        for (const r of rows) {
          if (r.t.stage !== null) continue;
          const id = r.t.drill.itemId;
          const k = `${r.t.level.id}:${r.t.drill.spec.key}`;
          const l = last.get(id);
          if (k !== prev && l?.v === 'not' && r.c.at !== undefined) {
            returns++;
            expect(r.t.bpm, `${p}: back to ${id} at ${r.t.bpm} after a miss at ${l.bpm}`).toBeLessThan(l.bpm);
          }
          last.set(id, { bpm: r.t.bpm, v: r.v });
          prev = k;
        }
        expect(returns, `${p}: no key came back after a miss`).toBeGreaterThan(0);
      });

      it('a new session opens a notch under where the item left off, however clean it was', () => {
        const items = profile(p);
        const rows = mains(session(fam('scales'), items, () => 'clean', 48, { ...HUB, minutes: 24 })).filter((r) => r.t.stage === null);
        const t1 = T0 + 86_400_000;
        let n = 0;
        for (const r of rows) {
          const d = r.t.drill;
          const reached = reachedBpm(achieved(items, d, t1));
          // (under its written start an item goes on from a slow clean take instead: firstTempo.ts)
          if (reached < d.startBpm / RETURN_SHARE) continue;
          n++;
          expect(startBpm(items, d, itemTargetBpm(d), t1), `${p}: ${d.itemId} reached ${reached}`).toBe(Math.round(reached * RETURN_SHARE));
        }
        expect(n).toBeGreaterThan(0);
      });

      it('never faster after a miss on the same item; never the same clean take twice at one tempo; the session rises', () => {
        const rows = session(fam('scales'), profile(p), missy);
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i - 1];
          const b = rows[i];
          if (a.nps <= 0 || b.nps <= 0 || b.t.drill.itemId !== a.t.drill.itemId || b.t.challenge) continue;
          // (a missed warm-up lowers nothing: the working tempo follows it whatever it did, SPEC-WARMUP W4)
          if (a.t.warm) continue;
          if (a.v !== 'clean') expect(b.nps, `${p} take ${i}: ${a.v} at ${a.nps.toFixed(2)} → ${b.nps.toFixed(2)}`).toBeLessThanOrEqual(a.nps + 1e-6);
          else if (b.t.stage === null && !b.t.held && !b.t.thin) expect(b.nps, `${p} take ${i}: clean at ${a.nps.toFixed(2)}, then the same tempo`).not.toBeCloseTo(a.nps, 6);
        }
        const clean = mains(session(fam('scales'), profile(p), () => 'clean')).filter((r) => r.nps > 0);
        // the challenge rises: a faster take, or harder material (a learner already past the target moves up a level)
        const lv = (r: Row) => fam('scales').levels.findIndex((l) => l.id === r.t.level.id);
        expect(Math.max(...clean.map((r) => r.nps)) > clean[0].nps || Math.max(...clean.map(lv)) > lv(clean[0]), p).toBe(true);
      });
    });

  it('mid learner: the run starts where the learner left off (A♭), not in C', () => {
    const rows = mains(session(fam('scales'), profile('mid'), () => 'clean'));
    const first = rows.find((r) => r.t.stage === null || r.t.stage === 'free')!;
    expect(first.t.drill.spec.key).toBe(AB);
  });

  it('symmetric material rotates only among its distinct transpositions', () => {
    const pcs = (l: LevelDef, k: number) => specDrills(l, 0, order).find((d) => d.spec.key === k)?.notes.map((n) => n.pitch) ?? [];
    let seen = 0;
    for (const f of P)
      for (const l of f.levels) {
        const all = levelKeys(l, order);
        if (all.length < 3) continue;
        const keys = distinctKeys(all, (k) => pcs(l, k));
        if (keys.length >= all.length || keys.length < 2) continue;
        seen++;
        // a transposition period divides the octave: whole-tone 2, diminished 3, augmented 4, tritone-symmetric 6
        expect(12 % keys.length, `${l.id}: ${keys.length} distinct of ${all.length}`).toBe(0);
        const one: FamilyDef = { ...f, levels: [{ ...l, level: 1 }] } as FamilyDef;
        const c = coachStart(one, {}, order, T0, NOGATE);
        expect(c.keys.length, l.id).toBe(keys.length);
        if (seen > 3) continue; // the full session on a few of them (the key list is checked on all)
        const played = new Set(mains(session(one, {}, () => 'clean', 24, NOGATE)).map((r) => r.t.drill.spec.key));
        for (const k of played) expect(keys, `${l.id} played ${k}`).toContain(k);
      }
    expect(seen, 'no symmetric level found on piano').toBeGreaterThan(0);
  }, 120_000);

  it('a teacher\'s exact assignment and today\'s walk keep their order (no spiral)', () => {
    expect(coachStart(fam('scales'), {}, order, T0, { ...HUB, exact: true }).spiral).toBeUndefined();
    expect(coachStart(fam('scales'), {}, order, T0, { skilled: true, noProbe: true, walk: true, resumeAt: 0 }).spiral).toBeUndefined();
  });
});

// Owner 2026-12-05 (one engine, two axes), step (c): By key and list runs run on the same planner (spiral.ts) as By topic.
/** A list run: a timed assignment's exercise and its forms in A♭ (one key, the exercises rotate). */
const listFam = (): FamilyDef => ({ ...fam('scales'), levels: fam('scales').levels.slice(2, 5).map((l, i) => ({ ...l, keys: [AB], specs: l.specs.slice(0, 1), level: i + 1 })) }) as FamilyDef;
const LIST: CoachBackground = { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true, minutes: 16 };
const KEY: CoachBackground = { skilled: true, noProbe: true, minutes: 60 };
const keyFam = (items: Record<string, ItemState>, tier = 4): FamilyDef => keySessionLadder(P, AB, 'major', tier, items, { instrument: 'piano', now: T0 }) as FamilyDef;
type Entry = 'key' | 'topic' | 'list';
const enter = (e: Entry, items: Record<string, ItemState>): [FamilyDef, CoachBackground] => (e === 'key' ? [keyFam(items), KEY] : e === 'topic' ? [fam('scales'), { ...HUB, minutes: 24 }] : [listFam(), LIST]);
/** The rung / exercise a take belongs to (the slot of the key axis, the key of the topic axis). */
const slotOf = (e: Entry, r: Row): string => (e === 'key' ? String(r.t.stageInfo?.visit) : e === 'list' ? r.t.level.id : `${r.t.level.id}:${r.t.drill.spec.key}`);

describe('the spiral, one planner on both axes: entering from By key, By topic and a list run', () => {
  for (const e of ['key', 'topic', 'list'] as Entry[])
    for (const p of PROFILES)
      it(`${e}, ${p} learner: the one planner runs it, the slots rotate in short visits, a clean return opens at the next tempo`, () => {
        const items = profile(p);
        const [f, bg] = enter(e, items);
        const c0 = coachStart(f, items, order, T0, bg);
        // one planner: the spiral (the key axis inside the key session, the axis named by the entry elsewhere)
        const sp = c0.ks?.spiral ?? c0.spiral;
        expect(sp, `${e}: no spiral`).toBeTruthy();
        expect(sp!.axis).toBe(e === 'topic' ? 'topic' : 'key');
        const rows = session(f, items, () => 'clean', e === 'key' ? 140 : 60, bg);
        if (process.env.SP_TRACE === `${e}-${p}`) console.log(rows.map((r) => `${slotOf(e, r)} ${r.t.stageInfo?.code ?? ''} ${r.t.drill.itemId} ${r.t.kind}${r.t.warm ? ' warm' : ''}${r.t.challenge ? ' chal' : ''} ${r.t.stage ?? r.nps.toFixed(2)}`).join('\n'));
        // (owner 2026-12-09: the stretch climb past the goal — STRETCH_RUN takes a step faster — is the visit's extra, as the
        // thinning click's takes are: not counted in the visit, never a return)
        const work = rows.filter((r) => r.t.kind === 'main' && r.t.stage === null && !r.t.probe && !r.t.warm && !r.t.challenge && !r.t.held && !r.t.stretch && r.t.stageInfo?.kind !== 'coord' && !r.t.stageInfo?.closing);
        const slots = new Set(work.map((r) => slotOf(e, r)));
        expect(slots.size, `${e} ${p}: slots ${[...slots].join(' ')}`).toBeGreaterThan(1);
        // short visits once acquired (a speed visit in the key session: 3 + up to 2 takes)
        let run = 0;
        let at = '';
        for (const r of work) {
          const k = slotOf(e, r);
          run = k === at ? run + 1 : 1;
          at = k;
          const s = r.c.ks?.spiral ?? r.c.spiral;
          const acq = s?.slots.find((x) => x.id === (e === 'key' ? k : e === 'list' ? String(r.c.step) : String(r.t.drill.spec.key)))?.acq;
          // (with nothing else open in the set, the slot goes on)
          const others = s?.set.filter((id) => !s.slots.find((x) => x.id === id)?.done).length ?? 0;
          if (acq && run > 1 && others > 1) expect(run, `${e} ${p}: ${k} ${run} takes in one visit`).toBeLessThanOrEqual(VISIT_TAKES + VISIT_EXTRA + (e === 'key' ? 1 : 0));
        }
        // a return to an item left clean: where it left or a step up (By key keeps its own marks: at most a mark under)
        const last = new Map<string, number>();
        let prev = '';
        let returns = 0;
        const workSet = new Set(work);
        for (const r of rows) {
          const id = r.t.drill.itemId;
          // owner 2026-12-10 (drills no-stall rec 1): a clean challenge sets where the key left off — the return comes a notch
          // under it
          if (r.t.challenge && r.v === 'clean' && r.t.stage === null) {
            last.set(id, Math.max(last.get(id) ?? 0, r.nps));
            continue;
          }
          if (!workSet.has(r)) continue;
          const k = slotOf(e, r);
          const nps = r.nps;
          // rec 2: a rotating rung's item (one take a round) comes back at its own raised tempo, no notch
          const rotating = r.t.level.stage?.code === 'run' && r.t.level.specs.length > 1;
          // rec 4: an item clean at its target on two visits opens its next visit one step above the target
          const tgt = (itemTargetBpm(r.t.drill) * notesPerBeat(r.t.drill)) / 60;
          const over = ((Math.round(itemTargetBpm(r.t.drill)) + ladderStep(itemTargetBpm(r.t.drill))) * notesPerBeat(r.t.drill)) / 60;
          const flatOk = (last.get(id) ?? 0) >= tgt * 0.99 && nps <= over + 1e-6;
          if (k !== prev && last.has(id) && !rotating && !flatOk) {
            returns++;
            const was = last.get(id)!;
            if (e === 'key') expect(nps, `${e} ${p}: back to ${id} at ${nps.toFixed(2)} nps after ${was.toFixed(2)}`).toBeLessThan(was + 1e-6);
            else expect(returnOk((nps * 60) / notesPerBeat(r.t.drill), { bpm: (was * 60) / notesPerBeat(r.t.drill), v: 'clean' }), `${e} ${p}: back to ${id} at ${nps.toFixed(2)} nps after ${was.toFixed(2)}`).toBe(true);
          } else if (k !== prev && last.has(id)) returns++;
          last.set(id, nps);
          prev = k;
        }
        // nothing came back only when every slot left behind had passed (it leaves the rotation)
        const end = rows[rows.length - 1].c;
        const fin = end.ks?.spiral ?? end.spiral!;
        // (a slot left in the session's last turn of the rotation had no time to come back)
        const turn = fin.size * (VISIT_TAKES + VISIT_EXTRA);
        const lastAt = (id: string) => rows.map((r) => (r.c.step === end.step ? (r.c.ks?.spiral ?? r.c.spiral)?.cur : undefined)).lastIndexOf(id);
        if (!returns) for (const x of fin.slots) if (x.visits > 0 && x.id !== fin.cur && rows.length - lastAt(x.id) > turn) expect(x.done, `${e} ${p}: slot ${x.id} left unfinished and never came back`).toBe(true);
      }, 60_000);

  it('the start reflects the module before it: By key → By topic → a list run → By key, the A♭ scale never starts from scratch', () => {
    const items = profile('advanced');
    const reach = new Map<string, number>();
    let carried = 0;
    (['key', 'topic', 'list', 'key'] as Entry[]).forEach((e, day) => {
      const [f, bg] = enter(e, items);
      const rows = session(f, items, () => 'clean', 40, bg);
      const seen = new Set<string>();
      for (const r of rows) {
        const id = r.t.drill.itemId;
        if (r.t.stage !== null || r.t.kind !== 'main' || r.t.probe || seen.has(id)) continue;
        seen.add(id);
        const was = reach.get(id) ?? 0;
        if (!was || r.t.stageInfo?.kind === 'coord') continue;
        carried++;
        // a notch under the tempo reached (RETURN_SHARE), and under that for a warm-up (WARM_SHARE): never the item's start
        expect(r.nps, `${e} (day ${day + 1}): first take of ${id} at ${r.nps.toFixed(2)} nps after ${was.toFixed(2)} reached`).toBeGreaterThanOrEqual(was * 0.7);
      }
      for (const r of rows) if (r.v === 'clean' && r.t.kind === 'main' && !r.t.warm && r.t.stage === null && !r.t.challenge) reach.set(r.t.drill.itemId, Math.max(reach.get(r.t.drill.itemId) ?? 0, r.nps));
    });
    expect(carried, 'no item was met again in another module').toBeGreaterThan(0);
  }, 120_000);
});

// Step (e), SPEC-SPIRAL-PRACTICE §4: cold takes — the first qualifying take of an item ≥ 1 h after the last one, with no
// warm-up on it that day — are recorded, and a technique item needs a clean cold take on a later day than it first reached
// its target to pass (one session can't pass it).
describe('cold takes and the pass rule', () => {
  const X = specDrills(fam('scales').levels[2], 0, order).find((d) => d.spec.key === AB)!;
  const T = itemTargetBpm(X);
  const ok = (v: V = 'clean') => metrics({ drill: X, bpm: T, stage: null, nps: 0 } as unknown as CoachTake, v);
  const at = (day: number, min = 0) => new Date(T0 + day * 86_400_000 + min * 60_000).toISOString();
  const take = (s: ItemState, when: string, o: { warm?: boolean; v?: V } = {}) => applyTake(s, ok(o.v), T, when, DEFAULT_DRILL_SETTINGS, { targetBpm: T, ...(o.warm ? { kind: 'warm' as const } : { coldOk: true }) }).state;

  it('the first qualifying take is cold; another within the hour is not; a warm-up that day makes none cold', () => {
    let s = take(newItem(X), at(0));
    expect(s.cold?.length).toBe(1);
    s = take(s, at(0, 30));
    expect(s.cold?.length, 'within the hour').toBe(1);
    s = take(s, at(0, 30 + COLD_GAP_MS / 60_000));
    expect(s.cold?.length, 'an hour after the last qualifying take').toBe(2);
    s = take(s, at(1), { warm: true });
    s = take(s, at(1, 5));
    expect(s.cold?.length, 'after the day\'s warm-up').toBe(2);
    s = take(s, at(2));
    expect(s.cold?.length, 'the next day, cold').toBe(3);
    expect(s.cold![2]).toMatchObject({ clean: true, bpm: T });
    expect(s.cold![2].gap).toBeGreaterThan(COLD_GAP_MS);
  });

  it('one session never passes an item; a clean cold take on a later day does; a warmed-up one does not', () => {
    let s = newItem(X);
    for (let k = 0; k < 4; k++) s = take(s, at(0, k));
    expect(itemPass(s, X.startBpm, T).target, 'one session').toBe(false);
    // day 2 after a warm-up: 3 takes at the target on 2 days, but none of the day-2 ones cold
    let w = take(s, at(1), { warm: true });
    w = take(w, at(1, 2));
    expect(itemPass(w, X.startBpm, T).target, 'day 2 warmed up').toBe(false);
    // day 2 cold: under the measuring rule since 0.192 (owner Q44/Q46, warmUp.ts) a cold take that is not a measuring take
    // no longer passes it: the item kept a finishing tempo on day 1 (endFrom) — 2 clean measuring takes on 2 days do
    // (tests/warmUpMeasure.test.ts)
    s = take(s, at(1));
    expect(itemPass(s, X.startBpm, T).target, 'day 2 cold, no measuring take').toBe(false);
    // a missed cold take is recorded, and counts toward nothing
    const m = take(newItem(X), at(0), { v: 'not' });
    expect(m.cold).toEqual([expect.objectContaining({ clean: false })]);
    expect(m.passLog?.length ?? 0).toBe(0);
  });

  it('items never measured cold keep the legacy rule (3 clean on 2 days); their old entries stay cold-eligible', () => {
    const legacy = { ...newItem(X), passLog: [{ at: at(-3), bpm: T }, { at: at(-3, 1), bpm: T }, { at: at(-2), bpm: T }] };
    expect(itemPass(legacy, X.startBpm, T).target).toBe(true);
    // one new qualifying take (cold tracking starts) never unpasses it
    expect(itemPass(take(legacy, at(0), { v: 'not' }), X.startBpm, T).target).toBe(true);
  });

  for (const e of ['key', 'topic', 'list'] as Entry[])
    it(`${e}: over two days the coach's takes are measured cold — the first working take of an item each day, never a warm-up, challenge, probe or coordination take`, () => {
      const items = profile('mid');
      const rows: Row[] = [];
      for (const day of [0, 1]) {
        const [f, bg] = enter(e, items);
        rows.push(...session(f, items, missy, e === 'key' ? 60 : 40, bg, T0 + day * 86_400_000));
      }
      let cold = 0;
      for (const [id, s] of Object.entries(items)) {
        for (const x of s.cold ?? []) {
          cold++;
          const r = rows.find((y) => y.t.drill.itemId === id && Math.abs(y.t.bpm - x.bpm) <= 1 && coldOkOf(y.t, !!y.c.probe));
          expect(r, `${e}: ${id} cold at ♩${x.bpm} matches no qualifying take`).toBeTruthy();
        }
        // never two cold takes of one item within the hour
        const ts = (s.cold ?? []).map((x) => Date.parse(x.at));
        for (let k = 1; k < ts.length; k++) expect(ts[k] - ts[k - 1]).toBeGreaterThanOrEqual(COLD_GAP_MS);
      }
      expect(cold, `${e}: no cold take recorded`).toBeGreaterThan(0);
      for (const r of rows) if (r.t.warm || r.t.challenge || r.t.probe || r.t.stageInfo?.kind === 'coord' || r.t.kind === 'lead') expect(coldOkOf(r.t, !!r.c.probe)).toBe(false);
    }, 60_000);
});

// Step (f), owner 2026-12-05 (both axes share the challenge take; SPEC-CLIMB-SYNC §2): a clean visit in a topic run may
// end on one take above the tempo reached; a miss there is never counted against the learner.
describe('challenge takes in topic runs', () => {
  const play = (chal: V) => (_: number, t: CoachTake): V => (t.challenge ? chal : 'clean');
  // (topic runs only: a list run and the key session are the key axis; the key session has its own, keyCoach chalDraw)
  const runs: [string, () => FamilyDef, CoachBackground][] = [
    ['topic', () => fam('scales'), { ...HUB, minutes: 30 }],
    ['topic, no gate', () => fam('scales'), { ...NOGATE, minutes: 30 }],
  ];
  for (const [name, F, bg] of runs)
    it(`${name} run: challenges come, above the tempo reached; a missed one changes nothing that follows`, () => {
      let had = 0;
      for (const p of PROFILES) {
        const items0 = profile(p);
        const hit = session(F(), structuredClone(items0), play('clean'), 90, bg);
        const miss = session(F(), structuredClone(items0), play('not'), 90, bg);
        const ch = miss.filter((r) => r.t.challenge);
        had += ch.length;
        for (let i = 0; i < miss.length; i++) {
          const r = miss[i];
          if (!r.t.challenge) continue;
          const id = r.t.drill.itemId;
          // above the take before it on the same item
          const before = miss.slice(0, i).filter((x) => x.t.drill.itemId === id && x.t.stage === null && !x.t.challenge);
          expect(before.length, `${name}/${p}: a challenge on ${id} with no clean take before it`).toBeGreaterThan(0);
          expect(r.t.bpm, `${name}/${p}: challenge on ${id} not above the take before`).toBeGreaterThan(before[before.length - 1].t.bpm);
          expect(r.c.chal?.pending, `${name}/${p}: challenge without a pending move`).toBeTruthy();
          // not counted: no miss, no "almost", no stall added; the miss is recorded as a challenge miss
          const nx = miss[i + 1];
          if (!nx) continue;
          expect(nx.c.misses, `${name}/${p}: a missed challenge counted as a miss`).toBe(0);
          expect(nx.c.almost).toBe(0);
          expect(nx.c.stall).toBe(0);
          expect(nx.c.chal?.fails[id], `${name}/${p}: the missed challenge was not recorded`).toBeGreaterThan(0);
          // the deferred move is the one the clean visit chose: the next take is the same whether it was hit or missed
          // (a clean one may start a fresh key higher: it raised the tempo reached, which every key shares)
          // (the first challenge only: up to it both runs are the same take for take)
          if (r === ch[0] && hit[i]?.t.challenge && hit[i + 1]) {
            expect(nx.t.drill.itemId, `${name}/${p}: a missed challenge changed where the run went`).toBe(hit[i + 1].t.drill.itemId);
            const P = r.c.chal!.pending!;
            if (P.at !== undefined) expect(nx.t.bpm, `${name}/${p}: a missed challenge lowered the return tempo`).toBe(hit[i + 1].t.bpm);
            else expect(nx.t.bpm, `${name}/${p}: a missed challenge lowered the next start`).toBeGreaterThanOrEqual(miss[i - 1].t.drill.itemId === nx.t.drill.itemId ? miss[i - 1].t.bpm : 0);
          }
        }
        // never more than 2 missed challenges on one item; never two challenges in a row
        const per = new Map<string, number>();
        for (const r of ch) per.set(r.t.drill.itemId, (per.get(r.t.drill.itemId) ?? 0) + 1);
        for (const [id, n] of per) expect(n, `${name}/${p}: ${n} missed challenges on ${id}`).toBeLessThanOrEqual(2);
        for (let i = 1; i < miss.length; i++) expect(!!(miss[i].t.challenge && miss[i - 1].t.challenge)).toBe(false);
      }
      expect(had, `${name}: no challenge in any profile`).toBeGreaterThan(0);
    }, 120_000);

  it('a clean challenge raises the tempo reached; a missed one never lowers it and notes the ceiling', () => {
    for (const v of ['clean', 'not'] as const) {
      const items = profile('mid');
      const f = fam('scales');
      chalMemSet(null);
      let c = coachStart(f, items, order, T0, { ...HUB, minutes: 30 });
      let now = T0;
      let seen = 0;
      for (let i = 0; i < 90 && seen < 3; i++) {
        const t = coachTake(f, c, items, order);
        const verdict: V = t.stage === 'free' ? 'clean' : t.challenge ? v : 'clean';
        const m = metrics(t, verdict);
        const d = t.drill;
        const s0 = items[d.itemId] ?? newItem(d);
        items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
        now += 45_000;
        const nx = coachAfter(f, c, t, m, items, order, now);
        if (t.challenge) {
          seen++;
          if (v === 'clean') expect(items[d.itemId].cleanBpm).toBeGreaterThanOrEqual(Math.max(s0.cleanBpm, t.bpm));
          else {
            expect(items[d.itemId].cleanBpm).toBe(s0.cleanBpm);
            const saved = nx.items?.find((x) => x.itemId === d.itemId);
            if (saved?.ceil) expect(saved.ceil.nps).toBeCloseTo((t.bpm * Math.max(0.25, notesPerBeat(d))) / 60, 1);
          }
        }
        for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) };
        c = nx.state;
        if (nx.end) break;
      }
      expect(seen, `${v}: no challenge came`).toBeGreaterThan(0);
    }
  }, 60_000);

  // SPEC-PRACTICE-LOOP §3.6.2: the hazard's guarantee replaces the old cadence ("the 4th eligible take for sure") — a learner
  // with no challenge yet gets one by 1.5·τ; for an always-clean learner (streak ≥ 4, every take clean) τ is τ0
  it('the hazard’s guarantee: an always-clean learner meets the first challenge by 1.5·τ (one take’s slack)', () => {
    const sure = CHAL_SURE_TAU * chalTau({ r10: 1, streak: 4 });
    for (const p of PROFILES) {
      const rows = session(fam('scales'), profile(p), () => 'clean', 90, { ...HUB, minutes: 30 });
      // (2026-12-23: a learner already over what a challenge may ask, CHAL_CAP x the target (I24), is asked more than one from the
      // start: such a working take answers the guarantee; every other learner needs the challenge itself)
      const k = rows.findIndex((r) => r.t.challenge || (p === 'advanced' && r.t.stage === null && !r.t.warm && !r.t.variation && r.t.bpm > CHAL_CAP * itemTargetBpm(r.t.drill)));
      expect(k, `${p}: no challenge in 30 minutes`).toBeGreaterThanOrEqual(0);
      // (session(): 45 s a take)
      expect((k * 45) / 60, `${p}: the first challenge came after the guarantee`).toBeLessThanOrEqual(sure + 0.75);
    }
  });

  it('a teacher\'s exact assignment never gets a challenge', () => {
    const rows = session(fam('scales'), profile('mid'), () => 'clean', 90, { skilled: true, noProbe: true, walk: true, exact: true, resumeAt: 0, minutes: 30 });
    expect(rows.some((r) => r.t.challenge)).toBe(false);
  });
});

// Review B1 (2026-12-05): the topic run's first take used to be a warm-up on the very item it measures, so that item
// was warm all day and never cold — and once measured, never passed. Its first take after the break is the cold check now.
/** The C items of the third scale level played clean on an earlier day (a warm-up is never a first meeting). */
function withC(items: Record<string, ItemState>): Record<string, ItemState> {
  for (const d of specDrills(fam('scales').levels[2], 0, order).filter((x) => x.spec.key === 0)) {
    const bpm = Math.round(itemTargetBpm(d) * 0.7);
    items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: bpm, last: '2026-12-03T10:00:00Z', history: [{ at: '2026-12-03T10:00:00Z', bpm, cv: 0 }] };
  }
  return items;
}
/** The cold-check run's slack past the earliest pass day (RECORD_MIN): days the rotating start key may skip the item. */
const COLD_SLACK = 3;
describe('cold check: a learner practising daily, the same start key, clean every day', () => {
  const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
  /** The topic-run measuring take over up to RECORD_MIN + COLD_SLACK + 1 days from `t0` (08:00 local, as the learner's morning). */
  function coldRun(t0: number): void {
    // one level (nothing to be promoted to): the learner meets the same A♭ item first every day; C played before (the warm-up)
    const items = withC(profile('mid'));
    const f = { ...fam('scales'), levels: [fam('scales').levels[2]] } as FamilyDef;
    const day = (n: number) => t0 + n * 86_400_000;
    let item = '';
    let passedOn = -1;
    let by: string | undefined;
    const starts: string[] = [];
    for (let n = 0; n <= RECORD_MIN + COLD_SLACK && passedOn < 0; n++) {
      const rows = session(f, items, () => 'clean', 48, { ...NOGATE, minutes: 24 }, day(n));
      // owner Q42 (L-149, 2026-12-08): the session opens with the declared warm-up on the start key's item, then that
      // item's measuring take at last time's tempo (a warmed-up take is not cold: the measuring take is the day's measure)
      const w = rows.find((r) => r.t.kind === 'main' && r.t.stage === null)!;
      const first = rows.find((r) => r.t.kind === 'main' && r.t.stage === null && !r.t.warm)!;
      starts.push(`${first.t.level.id}:${first.t.drill.spec.key}`);
      item ||= first.t.drill.itemId;
      if (n > 0) expect(w.t.warm && w.t.drill.itemId, `day ${n}: the warm-up is not on the start key's item`).toBe(first.t.drill.itemId);
      const met = rows.find((r) => r.t.drill.itemId === item && r.t.kind === 'main' && r.t.stage === null && !r.t.warm);
      if (met && n > 0) {
        expect(met.t.coldCheck, `day ${n}: ${item} first met without the measuring take`).toBe(true);
        const st = items[item];
        expect((st.measAt ?? '').slice(0, 10) === dayOf(day(n)) || !!st.cold?.some((x) => x.at.slice(0, 10) === dayOf(day(n))), `day ${n}: ${item} not measured`).toBe(true);
      }
      const st = items[item];
      const ps = st ? itemPass(st, st.targetBpm ?? 0, st.targetBpm ?? 0) : null;
      if (ps?.target) {
        passedOn = n;
        by = ps.by;
      }
    }
    // owner 2026-12-09 (the pass rule): passed = ≥ RECORD_MIN independent checks (rested ≥ 8 h, ≥ 20 h apart; 3 since the
    // owner's final call that day, was 4) at ≥ 95 % of the target after the session it was first reached in, two clean in
    // a row and ≥ 2/3 of them clean (ladder.ts recordPairOk) — beside the 2 clean measuring takes in 2 sessions (owner
    // Q44/Q46). Day 0 reaches the target, so days 1..RECORD_MIN are the earliest checks: never before day RECORD_MIN.
    // Every day's measuring take is a check, the warmed-up ones too: the declared warm-up stays ≤ 80 % of it (warmUp.ts
    // warmUnder; above WARM_EXCUSE_SHARE it was no check, and the record grew only on the days the rotating start key
    // skipped the warm-up). Was: day 2–7 under the 2-day rule.
    // (owner 2026-12-08, the margin rule: a cold take at ≥ MARGIN_SHARE × the target passes in one session — since the
    // clean challenge sets where the key left off, owner 2026-12-10 rec 1, an always-clean learner climbs there: by margin)
    expect(passedOn, `never passed; start keys ${starts.join(' ')}`).toBeGreaterThanOrEqual(by === 'margin' ? 1 : RECORD_MIN);
    expect(passedOn, `passed only on day ${passedOn}`).toBeLessThanOrEqual(RECORD_MIN + COLD_SLACK);
  }
  it('topic run: the start key opens with the measuring take each day, records a cold take, and the item passes by day RECORD_MIN to RECORD_MIN + COLD_SLACK', () => {
    coldRun(T0);
  }, 120_000);
  // CI runs in UTC (2026-12-07: red only there): the day logic and the climb must not depend on the zone. The zone moves
  // every local day boundary and the session's start (the challenge draw's seed: keyCoach chalDraw); the scenario runs
  // in-process under each zone (Node applies a TZ set at run time; Git Bash drops a TZ with a '/' from the command line).
  const inZone = (tz: string, f: () => void) => {
    // (restored by name: deleting TZ does not reset Node's zone — the next tests ran in the last zone set)
    const was = process.env.TZ ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      process.env.TZ = tz;
      const t0 = Date.parse('2026-12-05T08:00:00');
      expect(new Date(t0).getHours(), `${tz}: the zone did not apply`).toBe(8);
      expect(localDayOf(t0), tz).toBe('2026-12-05');
      f();
    } finally {
      if (was === undefined) delete process.env.TZ;
      else process.env.TZ = was;
    }
  };
  // owner Q42 (2026-12-06, L-149 2026-12-08): the warm-up is the SAME item as the take after it — 80 % of its tempo
  // reached, then its measuring take at last time's tempo when due (it supersedes the coordinator's 2026-12-07 warm-up on
  // another item / the loose take on a due one)
  it('the warm-up is on the item of the take after it; a due item\'s next take is its measuring take', () => {
    for (const p of ['mid', 'advanced'] as const)
      for (const minutes of [12, 24]) {
        const items = withC(profile(p));
        const f = { ...fam('scales'), levels: [fam('scales').levels[2]] } as FamilyDef;
        for (let n = 0; n < 4; n++) {
          const t0 = T0 + n * 86_400_000;
          const before: Record<string, ItemState> = JSON.parse(JSON.stringify(items));
          const rows = session(f, items, () => 'clean', 30, { ...NOGATE, minutes }, t0);
          for (const [i, r] of rows.entries()) {
            if (!(r.t.kind === 'warmup' || r.t.warm)) continue;
            const next = rows.slice(i + 1).find((x) => !(x.t.kind === 'warmup' || x.t.warm));
            if (!next) continue;
            expect(next.t.drill.itemId, `${p}/${minutes} day ${n}: warm-up on ${r.t.drill.itemId}, then ${next.t.drill.itemId}`).toBe(r.t.drill.itemId);
            expect(r.t.bpm, `${p}/${minutes} day ${n}: the warm-up is not under the take after it`).toBeLessThan(next.t.bpm);
            if (measureDue(before[r.t.drill.itemId], t0)) expect(next.t.coldCheck, `${p}/${minutes} day ${n}: no measuring take after the warm-up`).toBe(true);
          }
        }
      }
  }, 240_000);
  // America/Los_Angeles (2026-12-07): the draw lands A♭ on its target on day 0 and day 0 ends on C, so day 1 starts on C
  // with every played key in the set — the warm-up used to land on A♭, due for its cold check. Never on a due item now.
  for (const tz of ['UTC', 'Asia/Jerusalem', 'Pacific/Kiritimati', 'America/Los_Angeles'])
    it(`topic run: the same in ${tz}`, () => inZone(tz, () => coldRun(Date.parse('2026-12-05T08:00:00'))), 120_000);

  it('key session: the first rung warms up; the first take of the day of every other item is cold and recorded', () => {
    const items = profile('advanced');
    const day1 = T0 + 86_400_000;
    session(keyFam(items), items, () => 'clean', 120, KEY, T0);
    const rows = session(keyFam(items), items, () => 'clean', 120, KEY, day1);
    // (or on a coordination stage, played at the comfort tempo: SPEC-KEY-SESSION-2 §3.6)
    expect(rows[0].t.warm || rows[0].t.stage !== null || rows[0].t.stageInfo?.kind === 'coord', 'the session opened at tempo').toBe(true);
    const seen = new Set<string>();
    let checked = 0;
    for (const r of rows) {
      const id = r.t.drill.itemId;
      if (seen.has(id) || !coldOkOf(r.t)) {
        if (r.t.warm || r.t.kind === 'lead') seen.add(id);
        continue;
      }
      seen.add(id);
      checked++;
      expect(items[id].cold?.some((x) => x.at.slice(0, 10) === dayOf(day1)), `${id} (${r.t.stageInfo?.code}): its first take of day 2 is not recorded cold`).toBe(true);
    }
    expect(checked, 'no item measured cold on day 2').toBeGreaterThan(1);
  }, 120_000);
});

// Review S1 / nit: the pass log's trim keeps the newest cold entry, in time order, in the ladder and in the sync merge.
describe('the pass log keeps its newest cold entry', () => {
  it('a clean cold take, then 60 more: the ladder and the merge both keep the cold mark, in time order, 60 entries', () => {
    const X = specDrills(fam('scales').levels[2], 0, order).find((d) => d.spec.key === AB)!;
    const T = itemTargetBpm(X);
    const m = metrics({ drill: X, bpm: T, stage: null, nps: 0 } as unknown as CoachTake, 'clean');
    let s = applyTake(newItem(X), m, T, new Date(T0).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: T, coldOk: true }).state;
    for (let i = 1; i <= 60; i++) s = applyTake(s, m, T, new Date(T0 + i * 60_000).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: T, coldOk: true }).state;
    const sorted = (l: { at: string }[]) => l.every((x, i) => i === 0 || l[i - 1].at <= x.at);
    expect(s.passLog!.length).toBe(60);
    expect(s.passLog!.some((x) => x.cold)).toBe(true);
    expect(sorted(s.passLog!)).toBe(true);
    // another device: 60 non-cold takes later the same day
    let o = { ...s, passLog: [] as NonNullable<ItemState['passLog']> };
    for (let i = 0; i < 60; i++) o = { ...o, passLog: [...o.passLog!, { at: new Date(T0 + (100 + i) * 60_000).toISOString(), bpm: T }] };
    for (const merged of [mergeItem(s, o), mergeItem(o, s)]) {
      expect(merged.passLog!.length).toBe(60);
      expect(merged.passLog!.some((x) => x.cold), 'the merge dropped the cold mark').toBe(true);
      expect(sorted(merged.passLog!)).toBe(true);
    }
  });
});

// Owner 2026-12-05 (a session never starts straight at a high tempo) with the cold check: the warm-up stays first, on
// another item when there is one; the main items' first takes at tempo are their cold checks.
describe('the warm-up first, the cold check after it', () => {
  it('every session opens under the tempo reached (By key, By topic, a list run; three learners; two days)', () => {
    for (const e of ['key', 'topic', 'list'] as Entry[])
      for (const p of PROFILES) {
        const items = profile(p);
        for (const n of [0, 1]) {
          const [f, bg] = enter(e, items);
          const before = structuredClone(items);
          const rows = session(f, items, () => 'clean', e === 'key' ? 40 : 30, bg, T0 + n * 86_400_000);
          const t = rows.find((r) => r.t.stage === null)?.t;
          if (!t) continue;
          const reached = reachedBpm(achieved(before, t.drill));
          // (a never-played item's first take is at its own start: no warm-up there, nothing reached to stay under)
          if (reached > 0) expect(t.coldCheck, `${e}/${p} day ${n}: the session opened with a cold check`).toBeFalsy();
          if (reached > 0) expect(t.bpm, `${e}/${p} day ${n}: opened at ♩${t.bpm}, reached ♩${reached}`).toBeLessThan(reached);
        }
      }
  }, 180_000);

  it('By topic: every played key due: the declared warm-up on the start key (80 %), then its measuring take', () => {
    const items = withC(profile('mid'));
    const f = { ...fam('scales'), levels: [fam('scales').levels[2]] } as FamilyDef;
    const before = structuredClone(items);
    const rows = session(f, items, () => 'clean', 20, { ...NOGATE, minutes: 24 });
    const main = rows.find((r) => r.t.kind === 'main' && r.t.stage === null && !r.t.warm)!;
    expect(rows[0].t.warm && rows[0].t.declared).toBe(true);
    expect(rows[0].t.drill.itemId).toBe(main.t.drill.itemId);
    expect(rows[0].t.bpm).toBe(warmUpBpm(reachedBpm(achieved(before, rows[0].t.drill, T0))));
    expect(main.t.coldCheck).toBe(true);
  });

  it('no other key or exercise is ever the warm-up (By topic, a list run): the main item itself at 80 %', () => {
    // By topic: only A-flat was ever played
    const f = { ...fam('scales'), levels: [fam('scales').levels[2]] } as FamilyDef;
    const [t, t1] = session(f, profile('mid'), () => 'clean', 2, { ...NOGATE, minutes: 24 }).map((r) => r.t);
    expect(t.warm && t.declared).toBe(true);
    expect(takeKindOf(t)).toEqual({ kind: 'warm' });
    expect(t1.drill.itemId).toBe(t.drill.itemId);
    // a list run: its other exercises played before (due or finished today) — never the warm-up
    const L = listFam();
    const mine = specDrills(L.levels[0], 0, order).find((d) => d.spec.key === AB)!;
    for (const today of [false, true]) {
      const its = profile('mid');
      if (today) for (const x of Object.values(its)) if (x.itemId !== mine.itemId) x.endBpm = { day: localDayOf(T0), bpm: x.cleanBpm };
      const [r, r1] = session(L, its, () => 'clean', 2, LIST).map((x) => x.t);
      expect(r.warm && r.declared, `today=${today}`).toBe(true);
      expect(r.drill.itemId, `today=${today}`).toBe(mine.itemId);
      expect(r1.drill.itemId, `today=${today}`).toBe(mine.itemId);
    }
  });

  it('one item in one key: the declared warm-up, then its measuring take (recorded)', () => {
    const one = { ...fam('scales'), levels: [{ ...fam('scales').levels[2], keys: [AB], specs: fam('scales').levels[2].specs.slice(0, 1) }] } as FamilyDef;
    const items = profile('mid');
    const rows = session(one, items, () => 'clean', 12, { skilled: true, noProbe: true, minutes: 16 });
    const id = rows[0].t.drill.itemId;
    expect(rows[0].t.warm && rows[0].t.declared, 'the run of one item opens with the declared warm-up').toBe(true);
    expect(rows[1].t.drill.itemId).toBe(id);
    expect(rows[1].t.coldCheck, 'its first take at tempo is the measuring take').toBe(true);
    expect(items[id].measAt && localDayOf(items[id].measAt!), 'the measuring take recorded').toBe(localDayOf(T0));
  });
});
