// SPEC-CONTENT-PREREQ v0.4 §B (owner 2026-12-21): the improvisation level test on the one engine (levelTest/run.ts) —
// the probe = the plain stage at L + one rule of that level (§B.2), the rule's measure logged and never moving the bracket
// (TEST_RULE_GATES false), the borderline confirmation = the same stage and rule one tempo step up, the timing, and the
// spec-check sims (§7): a strong learner is placed high, a beginner never above what they played, one lucky take moves
// the bracket one step at most. Tests reference the constants, never their values.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { testEdges, testUnits } from '../src/engine/testUnits';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { conById, CONSTRAINTS, type ConId } from '../src/engine/drills/variationAxes';
import { PROBE_RULE_MIN_MAX, TEST_RULE_GATES, probeLickIds, probeOutcome, probeRuleMet, probeRuleOf, stageProbeDrill } from '../src/engine/improv/testProbe';
import { checkOf, nextProbe, openLevelTest, recordTake, variantsMet, type TestCtx, type TestState } from '../src/engine/levelTest/run';
import { NEAR_ACC, UNIT_TAKES_MAX } from '../src/engine/levelTest/game';
import { testConfirmBpm, testProbeBpm } from '../src/engine/tempo/start';
import { stretchTryBpm } from '../src/engine/tempo/start';
import { LICKS } from '../src/engine/licks';
import { lickTierOf } from '../src/engine/known';
import { stepKeysAt } from '../src/engine/testUnits';
import type { Outcome, TestUnit } from '../src/engine/levelTest/types';
import type { Drill } from '../src/engine/drills/types';
import { rng } from './levelTest/simHarness';

const IMPROV = { kind: 'area' as const, areas: ['improv'] };
const units = testUnits('keys', { tracks: ['jazz'] });
const improvUnits = units.filter((u) => u.area === 'improv');
const lines = improvUnits.find((u) => u.sub === 'lines')!;
/** The unit's improvisation stages (the lines unit also holds the older line steps it took over). */
const stageSteps = lines.steps.filter((s) => s.id.startsWith('k-istage-'));
const piano = families('piano');
const stageLv = new Map(piano.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
const drills = new Map<string, Drill>();
/** The stage's drill in a key, as the level test builds it (levelTestUnits stepDrillOf: the step's spec in that key). */
function stageDrill(id: string, key: number | null): Drill {
  const k = `${id}|${key}`;
  if (!drills.has(k)) {
    const lv = stageLv.get(id)!;
    const keys = Array.isArray(lv.keys) ? lv.keys : [0];
    drills.set(k, generate({ ...lv.specs[0], key: key !== null && keys.includes(key) ? key : keys[0] }));
  }
  return drills.get(k)!;
}
const ruleOpts = (asked: readonly string[] = []) => ({ inputs: { midi: true }, licks: true, asked, takesOf: () => 0, seed: 's' });

describe('the improvisation units', () => {
  it('lines and vocabulary are the jazz track units of the improv area, each confirming by tempo', () => {
    expect(improvUnits.map((u) => u.sub).sort()).toEqual(['lines', 'vocabulary']);
    for (const u of improvUnits) expect(u.confirmBy).toBe('tempo');
    // no other unit confirms by tempo (rising tempo is used only here)
    expect(units.filter((u) => u.area !== 'improv' && u.confirmBy)).toEqual([]);
    // a classical-only learner has no improvisation unit (the test is never offered)
    expect(testUnits('keys', { tracks: ['classical'] }).filter((u) => u.area === 'improv')).toEqual([]);
  });
});

describe('§B.2 the probe: the plain stage at L + one rule of that level', () => {
  it('every level of lines: a rule whose from = L where one can be scored, else the highest from below; min ≤ PROBE_RULE_MIN_MAX', () => {
    for (const L of lines.levels) {
      const step = stageSteps.find((s) => s.level === L);
      if (!step) continue;
      const d = stageDrill(step.id, 0);
      const r = probeRuleOf(d, ruleOpts());
      if (!r) continue;
      const c = conById(r);
      expect(c.min ?? 0, `${step.id} ${r}`).toBeLessThanOrEqual(PROBE_RULE_MIN_MAX);
      expect(c.from, `${step.id} ${r}`).toBeLessThanOrEqual(L);
      // a rule below L only when no rule of L can be scored on this stage
      if (c.from < L) expect(probeRuleOf(d, { ...ruleOpts(), asked: CONSTRAINTS.filter((x) => x.from < L).map((x) => x.id) }), `${step.id}`).toBe(null);
    }
  });
  it('a rule of the level is preferred; an asked rule goes last; a rule that needs 8 items is never the probe', () => {
    const L5 = stageSteps.find((s) => s.level === 5)!;
    const d = stageDrill(L5.id, 0);
    const r1 = probeRuleOf(d, ruleOpts())!;
    expect(conById(r1).from).toBe(5);
    const r2 = probeRuleOf(d, ruleOpts([r1]));
    if (r2) expect(r2).not.toBe(r1);
    for (const s of stageSteps) {
      const r = probeRuleOf(stageDrill(s.id, 0), ruleOpts());
      expect(['reg-top', 'reg-low', 'pool-ct', 'pool-37', 'lh-line', 'hands-8ve', 'hands-6th', 'hands-10th']).not.toContain(r);
    }
  });
  it('on a microphone take, never a velocity or time-feel rule (conInputOk)', () => {
    for (const s of stageSteps) {
      const r = probeRuleOf(stageDrill(s.id, 0), { ...ruleOpts(), inputs: { midi: false } });
      if (r) expect(['dynamics', 'time-feel']).not.toContain(conById(r).axis);
    }
  });
  it('the probe drill is the plain stage under exactly that rule, at the probe tempo of its target', () => {
    const s = stageSteps.find((x) => x.level === 5)!;
    const d0 = stageDrill(s.id, 0);
    const r = probeRuleOf(d0, ruleOpts())!;
    const d = stageProbeDrill(d0, { rule: r, first: false, up: false, licks: probeLickIds(5) });
    expect(d.goal.stage?.constraints?.map((c) => c.id)).toEqual([r]);
    expect(d.itemId).toContain(`:con-${r}`);
    expect(d.startBpm).toBe(testProbeBpm(itemTargetBpm(d)));
    const plain = stageProbeDrill(d0, { rule: null, first: false, up: false, licks: [] });
    expect(plain.goal.stage?.constraints ?? []).toEqual([]);
  });
  it('vocabulary: the lick duty draws on the library licks at or below the level', () => {
    const ids = probeLickIds(2);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      const l = LICKS.find((x) => x.id === id)!;
      expect(lickTierOf(id) ?? l.level).toBeLessThanOrEqual(2);
    }
    expect(probeLickIds(2, ['own-1'])).toContain('own-1');
  });
});

describe('§B.2 the rule measure: logged, never moving the bracket while TEST_RULE_GATES is false', () => {
  const m = (kept: boolean, unscored = false) => ({ stage: { constraints: [{ id: 'duty-enc', card: 'enclose-any', ok: 1, total: 2, kept, ...(unscored ? { unscored: true as const } : {}) }] } }) as never;
  it('met / missed / unscored', () => {
    expect(probeRuleMet(m(true), 'duty-enc')).toBe(true);
    expect(probeRuleMet(m(false), 'duty-enc')).toBe(false);
    expect(probeRuleMet(m(true, true), 'duty-enc')).toBeUndefined();
    expect(probeRuleMet({ stage: undefined } as never, 'duty-enc')).toBeUndefined();
  });
  it('the outcome is the stage take’s own; with the gate lifted a missed rule makes a clean take almost', () => {
    expect(TEST_RULE_GATES).toBe(false);
    for (const o of ['clean', 'near', 'almost', 'miss'] as Outcome[]) expect(probeOutcome(o, false)).toBe(o);
    expect(probeOutcome('clean', false, true)).toBe('almost');
    expect(probeOutcome('clean', true, true)).toBe('clean');
    expect(probeOutcome('clean', undefined, true)).toBe('clean');
  });
});

describe('§B.2 timing', () => {
  it('the confirmation is one tempo step up, inside the band, never more', () => {
    for (const target of [72, 96, 120, 160, 200]) {
      const p = testProbeBpm(target);
      const c = testConfirmBpm(p, target);
      expect(c).toBeGreaterThanOrEqual(p);
      expect(c).toBeLessThanOrEqual(target);
      expect(c).toBeLessThanOrEqual(Math.max(p + 1, stretchTryBpm(p, p) + 8));
    }
  });
  it('the stage probe is free on the first probe only when the stage has a free stage (improvisation stages do not)', () => {
    for (const s of stageSteps.slice(0, 6)) {
      const d = stageProbeDrill(stageDrill(s.id, 0), { rule: null, first: true, up: false, licks: [] });
      expect(d.rubatoOnly ?? false).toBe(false);
      expect(d.startBpm).toBe(testProbeBpm(itemTargetBpm(d)));
    }
  });
});

// ───────────────────────────── the run: a ctx over the real units and the real rule chooser ─────────────────────────────

function ctxOf(o: Partial<TestCtx> = {}): TestCtx {
  return {
    units,
    edges: [],
    known: () => null,
    knownArea: () => null,
    selfLevel: null,
    cleanSteps: new Set(),
    use: { takes: {} },
    keysOf: (id, at) => (at ? stepKeysAt(id, at.level) : [0]),
    secondsOf: () => 45,
    // an improvisation take is written-only content (takeMode stepModesOf): the staff, never a symbol re-probe
    stepModes: () => ['staff'],
    variantOf: (id, key, _level, asked) => probeRuleOf(stageDrill(id, key), ruleOpts(asked)),
    ...o,
  };
}

interface Sim {
  st: TestState;
  placed: Record<string, number | null>;
  probes: { unit: string; level: number; o: Outcome; confirm?: boolean; tempoUp?: boolean; variant?: string; step: string; key: number | null }[];
}
/** Run the improvisation test; `take(unit, level, k)` decides each outcome (k = the probe's index in the test). */
function run(ctx: TestCtx, take: (unit: string, level: number, k: number, confirm: boolean) => Outcome, met: (k: number) => boolean | undefined = () => true): Sim {
  let st = openLevelTest(IMPROV, ctx, { seed: 's', catalogue: 'c' });
  const probes: Sim['probes'] = [];
  for (let g = 0; g < 200; g++) {
    const nx = nextProbe(st, ctx);
    st = nx.state;
    if (nx.kind === 'done') break;
    if (nx.kind === 'sitting-end') throw new Error('one sitting');
    const p = nx.probe;
    const o = take(p.unit, p.level, probes.length, !!p.confirm);
    probes.push({ unit: p.unit, level: p.level, o, step: p.step, key: p.key, ...(p.confirm ? { confirm: true } : {}), ...(p.tempoUp ? { tempoUp: true } : {}), ...(p.variant ? { variant: p.variant } : {}) });
    st = recordTake(st, ctx, probeOutcome(o, p.variant ? met(probes.length - 1) : undefined), undefined, p.variant ? met(probes.length - 1) : undefined);
  }
  const placed: Record<string, number | null> = {};
  for (const u of improvUnits) placed[u.key] = st.units[u.key]?.result?.level ?? null;
  return { st, placed, probes };
}

describe('§B the improvisation test on the one engine', () => {
  it('the scope holds only the improvisation units; every lines probe carries a rule of its level (or below when none)', () => {
    const s = run(ctxOf({ selfLevel: 5 }), () => 'clean');
    expect(new Set(s.probes.map((p) => p.unit))).toEqual(new Set(improvUnits.map((u) => u.key)));
    for (const p of s.probes.filter((x) => x.unit === lines.key && x.variant)) expect(conById(p.variant as ConId).from).toBeLessThanOrEqual(p.level);
    expect(s.probes.filter((p) => p.unit === lines.key).some((p) => p.variant)).toBe(true);
    // the probe is always a stage (the one stage anchor), never another line family
    for (const p of s.probes) expect(p.step).toMatch(/^k-istage-\d+$/);
  });
  it('a missed rule never moves the bracket (TEST_RULE_GATES false): the same takes, all rules missed, place the same', () => {
    const takes = (_u: string, L: number) => (L <= 5 ? 'clean' : 'miss') as Outcome;
    const a = run(ctxOf({ selfLevel: 4 }), takes, () => true);
    const b = run(ctxOf({ selfLevel: 4 }), takes, () => false);
    expect(b.placed).toEqual(a.placed);
    expect(variantsMet(a.st).met).toBe(variantsMet(a.st).of);
    expect(variantsMet(b.st).met).toBe(0);
  });
  it('the borderline confirmation is the same stage, key and rule, one tempo step up', () => {
    // an "almost" just above the clean level asks the confirmation there
    const s = run(ctxOf({ selfLevel: 4 }), (u, L, _k, confirm) => (u !== lines.key ? 'miss' : confirm ? 'miss' : L <= 3 ? 'clean' : L === 4 ? 'almost' : 'miss'));
    const c = s.probes.find((p) => p.unit === lines.key && p.confirm);
    expect(c).toBeDefined();
    expect(c!.tempoUp).toBe(true);
    const own = s.probes.filter((p) => p.unit === lines.key && !p.confirm && p.level === c!.level).pop()!;
    expect([c!.step, c!.key, c!.variant]).toEqual([own.step, own.key, own.variant]);
    expect(s.probes.filter((p) => p.confirm).length).toBeLessThanOrEqual(improvUnits.length);
    void NEAR_ACC;
  });
  it('B.1: no prerequisite unit before Lines — the stages have no needs rows, and edges into unprobed families ask nothing', () => {
    const ctx = ctxOf({ edges: testEdges(units) });
    const st = openLevelTest(IMPROV, ctx, { seed: 's', catalogue: 'c' });
    expect([...st.queue].sort()).toEqual(improvUnits.map((u) => u.key).sort());
  });
  it('the header line: check n of about m (n counts takes, m never under n)', () => {
    const ctx = ctxOf({ selfLevel: 3 });
    let st = openLevelTest(IMPROV, ctx, { seed: 's', catalogue: 'c' });
    for (let k = 0; k < 8; k++) {
      const nx = nextProbe(st, ctx);
      st = nx.state;
      if (nx.kind !== 'probe') break;
      const c = checkOf(st);
      expect(c.n).toBe(k + 1);
      expect(c.about).toBeGreaterThanOrEqual(c.n);
      st = recordTake(st, ctx, k % 2 ? 'miss' : 'clean');
    }
  });
});

// ───────────────────────────── spec-check sims (§7) ─────────────────────────────

/** §7's outcome model: at or below the true level clean .85 / near .05 / almost .07 / miss .03; one above clean .2 / near
 *  .05 / almost .35; two or more above clean .03. */
function modelOutcome(truth: number, L: number, r: () => number): Outcome {
  const x = r();
  if (L <= truth) return x < 0.85 ? 'clean' : x < 0.9 ? 'near' : x < 0.97 ? 'almost' : 'miss';
  if (L === truth + 1) return x < 0.2 ? 'clean' : x < 0.25 ? 'near' : x < 0.6 ? 'almost' : 'miss';
  return x < 0.03 ? 'clean' : x < 0.06 ? 'almost' : 'miss';
}
const N = 50;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)];

describe('spec-check sims (§7): the placement of lines', () => {
  const sims = (truth: number, self: number | null, seed: number) => {
    const r = rng(seed);
    return Array.from({ length: N }, () => run(ctxOf({ selfLevel: self }), (u, L) => (u === lines.key ? modelOutcome(truth, L, r) : 'miss')));
  };
  it('a strong learner (true L7, self level 5) is placed high: median 7, within one level in most runs, in few takes', () => {
    const ss = sims(7, 5, 11);
    const placed = ss.map((s) => s.placed[lines.key] ?? -1);
    expect(median(placed)).toBeGreaterThanOrEqual(6);
    expect(placed.filter((p) => Math.abs(p - 7) <= 1).length / N).toBeGreaterThanOrEqual(0.8);
    const takes = ss.map((s) => s.probes.filter((p) => p.unit === lines.key).length);
    expect(median(takes)).toBeLessThanOrEqual(UNIT_TAKES_MAX);
    // eslint-disable-next-line no-console
    console.log(`improv sim, true L7 self 5: placed median ${median(placed)}, exact ${placed.filter((p) => p === 7).length / N}, ±1 ${placed.filter((p) => Math.abs(p - 7) <= 1).length / N}, takes median ${median(takes)}`);
  });
  it('a beginner (true L1, no self level) is never placed above what they played clean', () => {
    for (const s of sims(1, null, 12)) {
      const top = Math.max(-1, ...s.probes.filter((p) => p.unit === lines.key && (p.o === 'clean' || p.o === 'near')).map((p) => p.level));
      const placed = s.placed[lines.key];
      if (placed !== null) expect(placed).toBeLessThanOrEqual(top);
    }
  });
  it('one lucky take moves the bracket one step at most: a single clean above the truth places at most one level above it', () => {
    // a learner at true L2 whose takes follow the truth exactly, except ONE lucky clean at probe k (every k), from a start
    // one step below what is known (level-test rule: start one below a stale known level, else at it)
    const truth = 2;
    for (const known of [1, 2, 3]) {
      for (let lucky = 0; lucky < 6; lucky++) {
        const s = run(ctxOf({ known: (k) => (k === lines.key ? known : null) }), (u, L, k) => (u !== lines.key ? 'miss' : L <= truth || k === lucky ? 'clean' : 'miss'));
        const placed = s.placed[lines.key] ?? -1;
        expect(placed, `known ${known} lucky at ${lucky}`).toBeLessThanOrEqual(truth + 1 + Math.max(0, known - 1 - truth));
      }
    }
  });
  it('the sloppy learner (p = 0.3 above the truth, true L2): over-placed by 3+ in at most 3% of runs, by 2+ in at most 15%', () => {
    // §7 gate 40%; coordinator 2026-12-22: ≤ 3% by 3+, ≤ 15% by 2+ (the confirmation also confirms a never-clean level below)
    const M = 1200;
    const r = rng(13 + Number(process.env.SIMSEED ?? 0));
    const ss = Array.from({ length: M }, () => run(ctxOf({ selfLevel: null }), (u, L) => (u !== lines.key ? 'miss' : L <= 2 ? modelOutcome(2, L, r) : r() < 0.3 ? 'clean' : 'miss')));
    const placed = ss.map((s) => s.placed[lines.key] ?? -1);
    const over3 = placed.filter((p) => p >= 5).length / M;
    const over2 = placed.filter((p) => p >= 4).length / M;
    const takes = ss.map((s) => s.probes.filter((p) => p.unit === lines.key).length);
    // eslint-disable-next-line no-console
    console.log(`improv sim, sloppy p=0.3 true L2 (N ${M}): over 3+ ${over3}, over 2+ ${over2}, takes median ${median(takes)}`);
    expect(over3).toBeLessThanOrEqual(0.03);
    expect(over2).toBeLessThanOrEqual(0.15);
  });
  it('the strong learner at N 400 (the table): true L7 self 5 and true L5 no self level', () => {
    const M = 400;
    for (const [truth, self, seed] of [[7, 5, 21], [5, null, 22], [3, 3, 23]] as const) {
      const r = rng(seed + Number(process.env.SIMSEED ?? 0));
      const ss = Array.from({ length: M }, () => run(ctxOf({ selfLevel: self }), (u, L) => (u === lines.key ? modelOutcome(truth, L, r) : 'miss')));
      const placed = ss.map((s) => s.placed[lines.key] ?? -1);
      const exact = placed.filter((p) => p === truth).length / M;
      const near1 = placed.filter((p) => Math.abs(p - truth) <= 1).length / M;
      const over2 = placed.filter((p) => p >= truth + 2).length / M;
      const takes = ss.map((s) => s.probes.filter((p) => p.unit === lines.key).length);
      // eslint-disable-next-line no-console
      console.log(`improv sim, true L${truth} self ${self} (N ${M}): median ${median(placed)}, exact ${exact}, ±1 ${near1}, over 2+ ${over2}, takes median ${median(takes)}`);
      expect(near1).toBeGreaterThanOrEqual(0.75);
    }
  });
});

void ((u: TestUnit) => u);

// ───────────────────────────── the screens' own words and gates (mockup frames 7–8) ─────────────────────────────

describe('§B the offer and the probe card (ui/ImprovTest.tsx)', () => {
  it('the offer shows only while a rule is closed above the known Lines level', async () => {
    const { improvSomethingClosed } = await import('../src/ui/ImprovTest');
    const top = Math.max(...CONSTRAINTS.map((c) => c.from));
    expect(improvSomethingClosed(null)).toBe(true);
    expect(improvSomethingClosed(top - 1)).toBe(true);
    expect(improvSomethingClosed(top)).toBe(false);
  });
  it('the improvisation scope is the area improv alone', async () => {
    const { isImprovScope } = await import('../src/ui/ImprovTest');
    expect(isImprovScope({ kind: 'area', areas: ['improv'] })).toBe(true);
    expect(isImprovScope({ kind: 'area', areas: ['improv', 'technique'] })).toBe(false);
    expect(isImprovScope({ kind: 'course' })).toBe(false);
    expect(isImprovScope(undefined)).toBe(false);
  });
  it('the copy: Hebrew "level" is רמה, never דרגה; no emoji; the result line has no zero form', async () => {
    const { IMPROV_TEST_TX: t } = await import('../src/ui/ImprovTest');
    const all: string[] = [];
    for (const v of Object.values(t)) for (const l of ['en', 'he'] as const) {
      const x = v[l] as string | ((...a: number[]) => string);
      all.push(typeof x === 'function' ? x(2, 3) : x);
    }
    expect(t.level.he(5)).toBe('רמה 5');
    for (const s of all) {
      expect(s).not.toMatch(/דרגה/);
      expect(s).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    expect(t.check.en(3, 6)).toBe('Check 3 of about 6');
    expect(t.check.he(3, 6)).toBe('בדיקה 3 מתוך כ־6');
    expect(t.rulesMet.en(4, 5)).toBe('Rules met: 4 of 5');
  });
  it('the probe card is compact (one screen): one line for unit, stage, level, tempo, choruses; the rule by name, its how behind More', async () => {
    const { createElement: h } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { ImprovProbeCard } = await import('../src/ui/ImprovTest');
    const T2 = (en: string, he: string) => ({ en, he });
    const s = renderToStaticMarkup(h(ImprovProbeCard, { lang: 'he', unit: T2('Vocabulary', 'אוצר מילים'), stage: T2('Lick of the day', 'הליק של היום'), level: 2, bpm: 101, choruses: 1, rule: { name: T2('Thirds only', 'טרצות בלבד'), how: T2('Only the 3rds of each chord.', 'רק הטרצות של כל אקורד.') } }));
    const line = s.match(/<div class="lt2-iline">.*?<\/div>/)?.[0] ?? '';
    for (const x of ['אוצר מילים', 'הליק של היום', 'רמה 2', '101', 'סבב אחד']) expect(line).toContain(x);
    expect(s).toContain('טרצות בלבד');
    expect(s).toContain('data-lt-rule-how="closed"');
    expect(s).not.toContain('רק הטרצות של כל אקורד.');
    expect(s).not.toMatch(/<h3/);
  });
});
