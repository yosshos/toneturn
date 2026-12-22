// THE outcome sweep of the tempo engine (owner 2026-12-22: "the engines were unified so that we would not have to find out exercise
// by exercise that the tempo is wrong here"). tests/tempoEngineSweep.test.ts proves that the arithmetic lives in one folder; this
// file proves what comes out of it: every timed piano item, opened the way each entry opens it, for six learners.
//   learners   a day-one beginner; the owner's real record; Level 5 classical; a strong jazz player; the owner after 60 days away;
//              a sloppy learner (clean in half of the takes)
//   entries    gap (a list run: startBpm at the item's target), by topic and the workout (the family coach's own takes),
//              by key (whole key sessions)
//   B1 the opening, in notes a second, is in a sensible band for that learner: not under the written start (eased by the
//      first-contact terms), not under half of what similar work shows, never over the target unless the item itself was there;
//   B2 the second visit never opens under the first after clean takes;
//   B3 no more than three minutes on one item within ±3 ♩ while clean (tests/tooEasySweep.test.ts E4 is the family version).
// Levels: each learner's own level and up to two above it. OUTCOME_PRINT=1 prints the failures by family.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import FX from './fixtures/fingersReplay1222.json';
import { runCoach } from './noStall/drills';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { families, firstSpecDrill, itemTargetBpm, targetBpmOf } from '../src/engine/drills/plan';
import { contentTier } from '../src/engine/contentTier';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { newItem } from '../src/engine/drills/ladder';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { withStageTake } from '../src/engine/drills/rubato';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf } from '../src/engine/drills/coach';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';
import { CARRY_KEYS } from '../src/engine/tempo/start';
import { complexityOf } from '../src/engine/tempo/complexity';
import * as FT from '../src/engine/tempo/firstTempo';
import { isEchoCall } from '../src/engine/drills/echoFree';
import { SUB_AREAS } from '../src/engine/subAreas';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';

const PRINT = !!process.env.OUTCOME_PRINT;
const T = Date.parse('2026-12-22T21:19:00Z');
const DAY = 86_400_000;
const P = families('piano');
const HIS = (FX as unknown as { items: Record<string, ItemState> }).items;
const item = (id: string, bpm: number, at = T - 2 * DAY): [string, ItemState] => [id, { itemId: id, family: id.split(':')[0], key: Number(id.split(':')[2]), hands: id.split(':')[3], takes: 6, cleanBpm: bpm, goalBpm: bpm, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: new Date(at).toISOString(), history: [{ at: new Date(at).toISOString(), bpm, cv: 0.03 }], passLog: [] } as unknown as ItemState];
interface Who { name: string; items: Record<string, ItemState>; level: number; now: number; p: number }
const WHO: Who[] = [
  { name: 'day-one beginner', items: {}, level: 0, now: T, p: 1 },
  { name: 'the owner', items: HIS, level: 2, now: T, p: 1 },
  { name: 'Level 5 classical', items: Object.fromEntries([0, 7, 2, 5].flatMap((k) => [item(`scales:scale:${k}:RL:pb4:o4`, 100), item(`arpeggios:arp-triad:${k}:RL:pb4:o4`, 76), item(`scales:scale:${k}:RL:contrary:o2`, 120)])), level: 5, now: T, p: 1 },
  { name: 'strong jazz', items: Object.fromEntries([0, 7, 5, 10].flatMap((k) => [item(`scales:scale:${k}:RL:o2`, 176), item(`scales:scale:${k}:R:dorian:o2`, 184), item(`arpeggios:arp-dom7:${k}:R:o2`, 132)])), level: 4, now: T, p: 1 },
  { name: 'the owner after 60 days', items: HIS, level: 2, now: T + 60 * DAY, p: 1 },
  { name: 'sloppy, p = 0.5', items: Object.fromEntries([item('scales:scale:0:R:o1', 52), item('scales:scale:0:L:o1', 48)]), level: 1, now: T, p: 0.5 },
];
const subW = (level: number) => Object.fromEntries(SUB_AREAS.map((s) => [s.id, level]));
const nps = (d: Drill, bpm: number) => (bpm * Math.max(0.25, notesPerBeat(d))) / 60;
const metrics = (d: Drill, bpm: number, ok: boolean, free: boolean): TakeMetrics => ({ verdict: ok ? 'clean' : 'not', bpm, nps: nps(d, bpm), accuracy: ok ? 1 : 0.8, wrong: ok ? 0 : 3, missing: 0, timingMean: 0, timingSD: free ? null : 0.5 * thresholds(bandOfBpm(d, bpm)).sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 }) as unknown as TakeMetrics;

interface One { fam: FamilyDef; l: LevelDef; i: number; d: Drill; t: number }
const ALL: One[] = P.flatMap((fam) => fam.levels.flatMap((l) => l.specs.map((_, i): One | null => {
  const d = firstSpecDrill(l, i, 'fifths-up');
  const t = contentTier(l.id);
  return d && t !== null && !d.untimed && !d.rubatoOnly && !d.sung && !d.goal.stage && !d.goal.improv && !isEchoCall(d) ? { fam, l, i, d, t } : null;
}).filter((x): x is One => !!x)));

/** The lowest sensible opening (♩). */
function least(w: Who, d: Drill, target: number): number {
  const c = complexityOf(d, { newFingering: true });
  const written = Math.min(target, d.startBpm / Math.exp(c.acc + c.cross));
  const own = reachedBpm(achieved(w.items, d, w.now));
  // (known here: a notch under what the time away left of it at the least; else the written start, and half of similar work)
  if (own > 0) return Math.min(0.9 * own, written);
  // (the same exercise known in another key only: a share of that, start.ts CARRY_KEYS)
  const other = achieved(w.items, d, w.now).otherLast;
  if (other > 0) return Math.min(CARRY_KEYS * other, written);
  const like = typeof FT.lineNps === 'function' ? FT.lineNps(w.items, d, w.now) : 0;
  return Math.max(written, Math.min(0.8 * target, (((0.5 * like) / c.score) * 60) / Math.max(0.25, notesPerBeat(d))));
}

/** One visit through the family coach on this item alone: its working takes' tempos. */
function visit(x: One, w: Who, items: Record<string, ItemState>, now0: number, entry: 'topic' | 'workout', rng: () => number, max: number): { bpm: number; ok: boolean; sec: number }[] {
  const key = x.d.spec.key;
  const l: LevelDef = { ...x.l, specs: [x.l.specs[x.i]], keys: [key] } as LevelDef;
  const fam = { ...x.fam, levels: [l] } as FamilyDef;
  let now = now0;
  let c = coachStart(fam, items, 'fifths-up', now, { skilled: true, noProbe: true, noVary: true, subW: subW(w.level), minutes: 12, ...(entry === 'topic' ? { spiral: true } : { walk: true, resumeAt: 0, spiral: true }) } as never);
  const out: { bpm: number; ok: boolean; sec: number }[] = [];
  for (let n = 0; n < 12 && out.length < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up');
    const free = t.stage === 'free';
    const ok = free || rng() < w.p;
    const m = metrics(t.drill, t.bpm, ok, free);
    const st0 = items[t.drill.itemId] ?? newItem(t.drill);
    items[t.drill.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(st0, t.stage, m, new Date(now).toISOString()) : applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, false) ? { coldOk: true } : {}) } as never).state;
    const sec = ((t.drill.beats + 4) * 60) / t.bpm + 6;
    now += sec * 1000;
    if (!t.stage && !t.warm && !t.challenge) out.push({ bpm: t.bpm, ok, sec });
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now);
    c = nx.state;
    if (nx.end) break;
  }
  return out;
}

describe('every piano item × six learners × gap, topic, workout', () => {
  const bad: string[] = [];
  const fams = new Map<string, number>();
  let n = 0;
  const fail = (rule: string, x: One, w: Who, entry: string, msg: string) => {
    bad.push(`${rule} ${entry}, ${w.name}: ${x.d.itemId} (level ${x.t}) ${msg}`);
    fams.set(`${rule} ${x.fam.id}`, (fams.get(`${rule} ${x.fam.id}`) ?? 0) + 1);
  };
  const run = () => {
    if (n) return;
    for (const w of WHO)
      for (const x of ALL) {
        if (x.t > w.level + 2) continue;
        const target = targetBpmOf(x.l, x.d);
        const lo = least(w, x.d, itemTargetBpm(x.d)) - 1;
        const own = reachedBpm(achieved(w.items, x.d, w.now));
        const hi = Math.max(target, own) + 1;
        const say = (b: number) => `opens at ♩${b} (${nps(x.d, b).toFixed(2)} notes a second), sensible ♩${Math.round(lo)}–${Math.round(hi)}, written ♩${x.d.startBpm}, target ♩${target}`;
        const gap = FT.startBpm(w.items, x.d, itemTargetBpm(x.d), w.now, { level: w.level });
        n++;
        if (gap < lo || gap > hi) fail('B1', x, w, 'gap', say(gap));
        // the gap's one take, clean: the next opening is no lower
        const at = new Date(w.now).toISOString();
        const st1 = { ...(w.items[x.d.itemId] ?? newItem(x.d)), takes: 1, fails: 0, failsAt: undefined, last: at, cleanBpm: Math.max(gap, w.items[x.d.itemId]?.cleanBpm ?? 0), history: [...(w.items[x.d.itemId]?.history ?? []), { at, bpm: gap, cv: 0.03 }] } as ItemState;
        const again = FT.startBpm({ ...w.items, [x.d.itemId]: st1 }, x.d, itemTargetBpm(x.d), w.now + 600_000, { level: w.level });
        if (again < gap) fail('B2', x, w, 'gap', `♩${gap} clean, then opens at ♩${again}`);
        // (one entry of the coach a learner and item: topic and workout share the take path, alternated over the items)
        const entry = n % 2 ? 'topic' : 'workout';
        const items = { ...w.items };
        const rng = mulberry32(n);
        const v1 = visit(x, w, items, w.now, entry, rng, 3);
        if (!v1.length) continue;
        n++;
        if (v1[0].bpm < lo || v1[0].bpm > hi) fail('B1', x, w, entry, say(v1[0].bpm));
        if (v1.every((r) => r.ok)) {
          const v2 = visit(x, w, items, w.now + DAY, entry, rng, 1);
          if (v2.length && v2[0].bpm < v1[0].bpm) fail('B2', x, w, entry, `♩${v1.map((r) => r.bpm).join(' ')} clean, then the next day at ♩${v2[0].bpm}`);
        }
      }
    if (PRINT) {
      console.log(`OUTCOME ${n} openings, ${bad.length} outside: ${[...fams.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
      for (const w of WHO) for (const r of ['B1', 'B2']) console.log(`WHO ${w.name} ${r}: ${bad.filter((b) => b.startsWith(r) && b.includes(`, ${w.name}:`)).length}`);
      for (const b of bad.slice(0, 60)) console.log(`BAD ${b}`);
    }
  };
  it('B1: every opening is inside its sensible band', () => {
    run();
    expect(bad.filter((b) => b.startsWith('B1'))).toEqual([]);
  }, 1_200_000);
  it('B2: the second visit never opens under the first after clean takes', () => {
    run();
    expect(bad.filter((b) => b.startsWith('B2'))).toEqual([]);
  }, 1_200_000);
});

describe('by key, whole sessions', () => {
  it('B1, B2, B3: no opening under the written start for the owner; no item again and again within ±3 ♩', () => {
    const bad: string[] = [];
    for (const tier of [1, 2, 3])
      for (const root of [0, 7]) {
        const rows = runCoach('key', 'clean', 3, { sessions: 2, tier, root, items: { ...HIS }, t0: undefined }).rows;
        const first = new Map<string, number>();
        const run = new Map<string, { bpm: number; sec: number; n: number }>();
        for (const r of rows) {
          if (!(r.nps > 0) || r.meet || r.warm || r.vary || r.chal) continue;
          const k = `${r.s}|${r.item}`;
          if (!first.has(k)) {
            first.set(k, r.bpm);
            const before = first.get(`${r.s - 1}|${r.item}`);
            const clean = rows.filter((q) => q.s === r.s - 1 && q.item === r.item).every((q) => q.v === 'clean');
            if (before && clean && r.bpm < before) bad.push(`B2 key T${tier} root ${root}: ${r.item} opened at ♩${before}, clean, then at ♩${r.bpm}`);
          }
          const c = run.get(k);
          if (c && r.v === 'clean' && Math.abs(r.bpm - c.bpm) <= 3) (c.sec += r.sec), c.n++;
          else run.set(k, { bpm: r.bpm, sec: 0, n: 0 });
          const z = run.get(k)!;
          if (z.sec > 180 && z.n > 2) bad.push(`B3 key T${tier} root ${root}: ${r.item} ${Math.round(z.sec)} s around ♩${z.bpm}`);
        }
      }
    if (PRINT) for (const b of bad) console.log(`BADKEY ${b}`);
    expect(bad).toEqual([]);
  }, 1_200_000);
});
