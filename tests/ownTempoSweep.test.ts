// Owner 2026-12-11 (an A-major drills session: the `− ♩ +` control was locked most of the time — it was disabled while a
// take ran, hidden during the count-in, and a choice on a warm-up / untimed / variation take was silently ignored):
// the learner can change tempo whenever they want. A tap during a take applies to the NEXT take and shows "next ♩N" at
// once; a choice that cannot apply says why in one short line; only the grid's ends stop a button, and then with a reason.
// Sweep over every module state of the practice loop: the key session and the topic coach (every take, both before it
// starts and while it runs), the list runs (licks, Encore: a coach's challenge waiting, the opening's untimed / warm-up /
// measuring take), and the piece coach's held stages (the promotion round, an untimed pass, a review run).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog } from '../src/engine/drills/generate';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { coachAfter, coachOwnTake, coachStart, coachTake, type CoachState } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { ownListTake, listChalStart } from '../src/engine/drills/exerciseGroup';
import { ownResolve, type OwnHold, type OwnPlan } from '../src/engine/challenge';
import { heldBy, ownView } from '../src/ui/OwnTempo';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type PlayedNote } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';

setGradeTier(3);
const T0 = Date.parse('2026-12-11T08:00:00');

/** The rule: each button can be tapped, or the control shows why it can't; a held choice always says why. */
function check(plan: OwnPlan, coach: number, steps: number, where: string, out: string[]) {
  for (const running of [false, true])
    for (const lang of ['en', 'he'] as const) {
      const v = ownView(plan, coach, steps, lang, running);
      if (!v.up && !v.reason && steps >= 0 && !(plan.top === undefined && !Number.isFinite(coach))) {
        // + stops only at the cap, and the cap always says so
        if (plan.top === undefined) out.push(`${where} ${lang} running=${running}: + stopped with no cap`);
      }
      if (!v.up && steps >= 0 && !v.reason) out.push(`${where} ${lang} running=${running}: + disabled, no reason`);
      if (!v.down && steps < 0 && !v.reason) out.push(`${where} ${lang} running=${running}: − disabled, no reason`);
      if (steps !== 0 && plan.hold && plan.kind !== 'fast' && plan.kind !== 'slow' && !v.reason) out.push(`${where} ${lang}: held (${plan.hold}) with no reason`);
      if (running && !v.next) out.push(`${where} ${lang}: a running take does not show "next"`);
      if (v.reason && v.reason.length > 56) out.push(`${where} ${lang}: reason too long (${v.reason.length}): ${v.reason}`);
    }
}

function play(d: Drill, bpm: number, jitter = 0): PlayedNote[] {
  return d.notes.map((n, i) => {
    const on = expTimeMs(d, n.beat, bpm) + (jitter ? [jitter, -jitter, 0][i % 3] : 0);
    return { pitch: n.pitch, on, off: on + (n.dur * 60000) / bpm - 20, vel: 60 };
  });
}

function run(fam: FamilyDef, out: string[], label: string, max = 40) {
  const items: Record<string, ItemState> = {};
  let c: CoachState = coachStart(fam, items, 'fifths-up', T0, { noProbe: true });
  let now = T0;
  const holds = new Set<string>();
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    for (const steps of [-2, 2, 40, -40]) {
      const { plan } = coachOwnTake(c, t, steps, items, now);
      if (plan.hold) holds.add(plan.hold);
      check(plan, t.play?.bpm ?? t.bpm, steps, `${label} take ${n} (${t.stage ?? t.kind}${t.variation ? ' variation' : ''}${t.warm ? ' warm' : ''}${t.probe ? ' probe' : ''}${t.challenge ? ' challenge' : ''})`, out);
    }
    const d = t.play ? subDrill(t.drill, t.play.per) : t.drill;
    const bpm = t.play?.bpm ?? t.bpm;
    const m = analyzeTake(d, bpm, play(d, bpm, n % 4 === 1 ? 45 : 0));
    const s0 = items[t.drill.itemId] ?? newItem(t.drill);
    items[t.drill.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    c = nx.state;
    if (nx.end) break;
  }
  return holds;
}

describe('owner 2026-12-11: the own-tempo control is enabled in every module state, or says why', () => {
  it('the key session (A major tier 2, E♭ major tier 5): every take, before and while it runs', () => {
    const out: string[] = [];
    const holds = new Set<string>();
    for (const [key, tier] of [[9, 2], [3, 5]] as const) {
      const fam = keySessionLadder(families('piano'), key, 'major', tier, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
      for (const h of run(fam, out, `ks ${key}/${tier}`)) holds.add(h);
    }
    expect(out.slice(0, 30)).toEqual([]);
    // the session meets held takes (an untimed stage at least) and says so
    expect(holds.size).toBeGreaterThan(0);
  });
  it('the topic coach (scales, arpeggios)', () => {
    const out: string[] = [];
    for (const id of ['scales', 'arpeggios']) {
      const fam = catalog().find((f) => f.id === id);
      if (fam) run(fam, out, id, 24);
    }
    expect(out).toEqual([]);
  });
  it('list runs: plain, a coach challenge waiting, and the opening (untimed, warm-up, measuring)', () => {
    const out: string[] = [];
    const fam = catalog().find((f) => f.id === 'scales')!;
    const chal = listChalStart(T0);
    const drill = coachTake(fam, coachStart(fam, {}, 'fifths-up', T0, { noProbe: true }), {}, 'fifths-up', () => true).drill;
    for (const steps of [-3, 3, 50]) {
      const p = ownListTake(chal, { drill, ask: 80, steps, target: 100, now: T0 }).plan;
      check(p, 80, steps, `list plain ${steps}`, out);
      const waiting = ownListTake({ ...chal, pending: { itemId: drill.itemId, bpm: 92, back: 80 } } as never, { drill, ask: 80, steps, target: 100, now: T0 }).plan;
      check(waiting, 80, steps, `list challenge ${steps}`, out);
      if (steps !== 0 && waiting.hold !== 'challenge') out.push('a waiting challenge is not named');
      for (const kind of ['meet', 'warm', 'measure']) check(heldBy(p, { kind }), 80, steps, `list ${kind} ${steps}`, out);
    }
    expect(out).toEqual([]);
  });
  it('the piece coach: plain, capped, and every held stage (promotion round, untimed pass, review)', () => {
    const out: string[] = [];
    for (const steps of [-3, 3, 60, -60]) {
      check(ownResolve({ coach: 72, steps, target: 90, plain: true }), 72, steps, `piece plain ${steps}`, out);
      for (const hold of ['promotion', 'untimed', 'review', 'challenge', 'measure'] as OwnHold[]) check(ownResolve({ coach: 72, steps, target: 90, plain: false, hold }), 72, steps, `piece ${hold} ${steps}`, out);
      check(ownResolve({ coach: 72, steps, target: 90, plain: true, measuring: true }), 72, steps, `piece measuring ${steps}`, out);
    }
    expect(out).toEqual([]);
  });
  it('no screen disables the control because a take runs, or hides it for a state', () => {
    const src = (f: string) => readFileSync(join(__dirname, '..', 'src', 'ui', f), 'utf8');
    const own = src('OwnTempo.tsx');
    expect(own).not.toMatch(/disabled=\{running/);
    expect(own).not.toMatch(/disabled=\{[^}]*running/);
    // the call sites render the control unconditionally on the take's state (no `!chalNext &&` / `!stage &&` / `!paused &&`)
    for (const f of ['LickTrainer.tsx', 'encore/EncoreRun.tsx', 'Pieces.tsx']) {
      const s = src(f);
      const at = s.indexOf('<OwnTempo');
      const before = s.slice(Math.max(0, s.lastIndexOf('\n', at - 1)), at);
      expect(before, f).not.toMatch(/!chalNext|!stage|!paused|running\s*&&/);
    }
    const dr = src('Drills.tsx');
    expect(dr).toMatch(/const ownRaw = cNextRaw \?\?/);
  });
});
