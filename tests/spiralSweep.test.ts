// Owner 2026-12-05 (one engine, two axes), the topic axis: a family run from the By topic hub keeps the exercise kind
// and rotates the keys in visits (spiral.ts) — blocked until 2 clean takes, then visits of about 3 takes over a set of
// 3–4 keys; a return starts a notch under where that key left off; symmetric material rotates only among its distinct
// transpositions. Simulated learners (fresh, mid, advanced) enter from the hub; every main take stays in the family
// (lead-ins and warm-ups are announced takes of their own kind), never faster after a miss, never the same clean take
// twice at one tempo, and the session rises.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, levelKeys, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachBackground, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { distinctKeys, VISIT_EXTRA, VISIT_TAKES } from '../src/engine/drills/spiral';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';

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
        items[d.itemId] = { ...newItem(d), takes: 12, cleanBpm: bpm, rubato: { free: 2, quarters: 2 }, last: '2026-12-04T10:00:00Z', history: [{ at: '2026-12-04T10:00:00Z', bpm, cv: 0 }] };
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
function session(f: FamilyDef, items: Record<string, ItemState>, player: (i: number, t: CoachTake) => V, n = 48, bg: CoachBackground = HUB): Row[] {
  let now = T0;
  let c = coachStart(f, items, order, now, bg);
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    const v = t.stage === 'free' ? 'clean' : player(i, t);
    const m = metrics(t, v);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t) }).state;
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
const mains = (rows: Row[]) => rows.filter((r) => r.t.kind === 'main' && !r.t.probe);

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
            if (r.t.stage !== null) continue;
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

      it('a return to a key starts a notch under where it left off', () => {
        const rows = mains(session(fam('scales'), profile(p), () => 'clean'));
        const last = new Map<string, number>();
        let prev = '';
        let returns = 0;
        for (const r of rows) {
          if (r.t.stage !== null) continue;
          const id = r.t.drill.itemId;
          const k = `${r.t.level.id}:${r.t.drill.spec.key}`;
          if (k !== prev && last.has(id) && r.c.at !== undefined) {
            returns++;
            expect(r.t.bpm, `${p}: back to ${id} at ${r.t.bpm} after ${last.get(id)}`).toBeLessThan(last.get(id)!);
          }
          last.set(id, r.t.bpm);
          prev = k;
        }
        expect(returns, `${p}: no key came back`).toBeGreaterThan(0);
      });

      it('never faster after a miss on the same item; never the same clean take twice at one tempo; the session rises', () => {
        const rows = session(fam('scales'), profile(p), missy);
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i - 1];
          const b = rows[i];
          if (a.nps <= 0 || b.nps <= 0 || b.t.drill.itemId !== a.t.drill.itemId || b.t.challenge) continue;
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
    expect(coachStart(fam('scales'), {}, order, T0, { ...HUB, walk: true, resumeAt: 0 }).spiral).toBeUndefined();
  });
});
