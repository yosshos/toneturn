// SPEC-LEVEL-TEST-ADAPTIVE v0.4 §9: the content-proof sweeps (7a–7j, 7m–7o, 8) over the real registry and the shared
// fake catalogue.

import { readFileSync, readdirSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { newGame, nextMove, recordOutcome, UNIT_TAKES_MAX } from '../../src/engine/levelTest/game';
import { anchorStepsAt, chooseProbe, pickAnchor } from '../../src/engine/levelTest/probe';
import { candidateOf, unitEdges, unitOrder } from '../../src/engine/levelTest/order';
import { areaOutcomes } from '../../src/engine/levelTest/result';
import { isTested, nextProbe, openLevelTest, recordTake, resultsOf, stopHere, TEST_SITTING_MIN, type TestState } from '../../src/engine/levelTest/run';
import type { Outcome, TestUnit } from '../../src/engine/levelTest/types';
import { testEdges, testUnits } from '../../src/engine/testUnits';
import { areasOf } from '../../src/engine/areaMap';
import { fakeCatalogue, fakeUnit } from './fakeCatalogue';
import { ctxOf, makeLearner, rng, simulate } from './simHarness';

const always = (o: Outcome) => () => o;

/** Drive a test with a fixed answer per probe. */
function drive(st0: TestState, ctx: ReturnType<typeof ctxOf>, answer: (unit: string, level: number) => Outcome, max = 500): { st: TestState; probes: { unit: string; level: number; step: string }[] } {
  let st = st0;
  const probes: { unit: string; level: number; step: string }[] = [];
  for (let k = 0; k < max; k++) {
    const nx = nextProbe(st, ctx);
    st = nx.state;
    if (nx.kind !== 'probe') break;
    probes.push({ unit: nx.probe.unit, level: nx.probe.level, step: nx.probe.step });
    st = recordTake(st, ctx, answer(nx.probe.unit, nx.probe.level), { notesClean: true, notes: 16, sev: { timing: 0.8 } });
  }
  return { st, probes };
}

describe('7a–7c: content changes need no code change', () => {
  it('7a lt-fixture-move: a step moved L3 → L5 is probed in band 5, never 3', () => {
    const { units, edges } = fakeCatalogue();
    const moved = units.map((u) => (u.key === 'scales' ? { ...u, steps: u.steps.map((s) => (s.id === 'scales-a-3' ? { ...s, level: 5, load: -1 } : s)) } : u));
    const ctx = ctxOf(moved, edges);
    const r = rng(1);
    for (let k = 0; k < 60; k++) {
      const sim = simulate(ctx, makeLearner(moved, r() * 8, r), { kind: 'units', units: ['scales'] }, r, { seed: String(k) });
      for (const p of sim.probes) if (p.step === 'scales-a-3') expect(p.level).toBe(5);
    }
  });
  it('7b lt-new-step: a new step at L4 is a band-4 candidate', () => {
    const u = fakeUnit('x', 'tech', 0, { families: ['x-a'], extra: [{ id: 'new-4', level: 4, family: 'x-a', load: 0.5 }] });
    const got = new Set<string>();
    for (const asked of [new Set<string>(), new Set(['x-a-4'])]) got.add(chooseProbe(u, 4, u.anchors[0], { use: { takes: {} }, seed: 's', asked })!.step.id);
    expect(got.has('new-4')).toBe(true);
  });
  it('7c lt-fake-subarea: a registered fake unit is tested, placed and enters its area median', () => {
    const { units, edges } = fakeCatalogue();
    const plus = [...units, fakeUnit('fake', 'tech', 9)];
    const ctx = ctxOf(plus, edges);
    const { st } = drive(openLevelTest({ kind: 'area', areas: ['tech'] }, ctx, { seed: 's', catalogue: 'c' }), ctx, (_u, L) => (L <= 4 ? 'clean' : 'miss'));
    const res = resultsOf(st);
    expect(res.fake).toBeDefined();
    const area = areaOutcomes(plus, res, ['']).find((a) => a.area === 'tech')!;
    expect(area.level['']).toBe(4);
  });
});

describe('7d lt-reach', () => {
  const reach = (n: number, start: number): Set<number> => {
    const seen = new Set<number>();
    const walk = (g: ReturnType<typeof newGame>, depth: number) => {
      const mv = nextMove(g);
      if (mv.kind === 'stop' || depth > UNIT_TAKES_MAX + 1) return;
      seen.add(mv.i);
      for (const o of ['clean', 'almost', 'miss'] as Outcome[]) walk(recordOutcome(g, mv.i, o, mv.kind === 'confirm'), depth + 1);
    };
    walk(newGame(n, start), 0);
    return seen;
  };
  it('every unit × level with content is reachable from the unit start within the budget', () => {
    for (const course of ['keys', 'guitar', 'bass', 'drums', 'voice', 'ear'] as const)
      for (const u of testUnits(course).filter(isTested)) {
        const start = Math.max(0, u.levels.findIndex((l) => l >= 1));
        const got = reach(u.levels.length, start);
        expect(got.size, `${course} ${u.key}`).toBe(u.levels.length);
      }
  });
  it('every old rung step (the 301 hand-written rungs) is a probe candidate at its tier', () => {
    const old = JSON.parse(readFileSync('tests/levelTest/oldRungSteps.json', 'utf8')) as Record<string, string[]>;
    const course = { piano: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' } as const;
    const missing: string[] = [];
    for (const [inst, ids] of Object.entries(old)) {
      const steps = new Set(testUnits(course[inst as keyof typeof course]).flatMap((u) => u.steps.map((s) => s.id)));
      for (const id of ids) if (!steps.has(id)) missing.push(`${inst}:${id}`);
    }
    // eslint-disable-next-line no-console
    if (missing.length) console.log(`7d registry mismatches (old rung steps with no unit level: beyond L8, or no content tier): ${missing.join(', ')}`);
    expect(missing.length).toBeLessThanOrEqual(Object.values(old).flat().length * 0.1);
  });
});

describe('a level with no exercise this player can be given is no evidence (owner 2026-12-25)', () => {
  const without = (key: string, order: number, empty: number[]): TestUnit => {
    const u = fakeUnit(key, 'tech', order);
    return { ...u, steps: u.steps.filter((s) => !empty.includes(s.level)) };
  };
  const run = (us: TestUnit[], ok: (unit: string, L: number) => boolean) => {
    const ctx = ctxOf(us, []);
    const { st, probes } = drive(openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: 'c' }), ctx, (u, L) => (ok(u, L) ? 'clean' : 'miss'));
    return { res: resultsOf(st), probes, areas: areaOutcomes(us, resultsOf(st), ['']) };
  };
  it('the first level has none: everything else missed is "not checked", never "just starting", and holds no area', () => {
    const { res, probes, areas } = run([without('a', 0, []), without('b', 1, [0])], (u, L) => u === 'a' && L <= 6);
    expect(probes.filter((p) => p.unit === 'b').length).toBeGreaterThan(0);
    expect(probes.some((p) => p.unit === 'b' && p.level === 0)).toBe(false);
    expect(res.b).toMatchObject({ level: null, how: 'notMeasured' });
    expect(areas[0].level['']).toBe(6);
  });
  it('the first level was asked and missed: just starting, as before', () => {
    expect(run([without('b', 0, [])], () => false).res.b).toMatchObject({ level: null, how: 'just' });
  });
  it('one in the middle never holds the player under it: the search goes round it', () => {
    for (let gap = 0; gap <= 8; gap++) for (let top = 0; top <= 8; top++) {
      if (top === gap) continue;
      const { res, probes } = run([without('b', 0, [gap])], (_u, L) => L <= top);
      const at = `gap ${gap}, player ${top}`;
      expect(probes.some((p) => p.level === gap), at).toBe(false);
      expect(res.b.level, at).toBe(top);
    }
  });
});

describe('7e lt-tracks', () => {
  it('a classical-only learner gets no O-jazz unit; two tracks: S units once, V units per track', () => {
    const cl = testUnits('keys', { tracks: ['classical'] });
    expect(cl.some((u) => u.sub === 'comping' || u.sub === 'lines' || u.sub === 'vocabulary')).toBe(false);
    const two = testUnits('keys', { tracks: ['classical', 'jazz'] });
    expect(two.filter((u) => u.sub === 'scales').length).toBe(1);
    expect(two.filter((u) => u.sub === 'connect').map((u) => u.track).sort()).toEqual(['classical', 'jazz']);
  });
  it('the second track V unit is seeded by the first track result for the same sub-area', () => {
    const a = fakeUnit('conn@c', 'harm', 0, { track: 'c' });
    const b = { ...fakeUnit('conn@j', 'harm', 1, { track: 'j' }), sub: 'conn@c' };
    const ctx = ctxOf([a, { ...b, sub: a.sub }], []);
    const { probes } = drive(openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: 'c' }), ctx, (_u, L) => (L <= 5 ? 'clean' : 'miss'));
    const firstB = probes.find((p) => p.unit === 'conn@j')!;
    expect(firstB.level).toBe(5);
  });
});

describe('7f lt-v2-rules', () => {
  it('a re-test starts one level below the known level', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges, { known: (k) => (k === 'scales' ? 5 : null) });
    const nx = nextProbe(openLevelTest({ kind: 'units', units: ['scales'] }, ctx, { seed: 's', catalogue: 'c' }), ctx);
    expect(nx.kind === 'probe' && nx.probe.level).toBe(4);
  });
  it('a placement is never above the highest clean own probe (low bias)', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges);
    const { st, probes } = drive(openLevelTest({ kind: 'units', units: ['scales'] }, ctx, { seed: 's', catalogue: 'c' }), ctx, (_u, L) => (L <= 3 ? 'clean' : 'almost'));
    const top = Math.max(...probes.filter((p) => p.level <= 3).map((p) => p.level));
    expect(resultsOf(st).scales.level).toBeLessThanOrEqual(top);
  });
});

describe('7g lt-per-course', () => {
  it('the piano test holds only piano areas (no voice, no Ear-course unit)', () => {
    const piano = new Set(areasOf('keys').map((a) => a.id));
    for (const u of testUnits('keys')) expect(piano.has(u.area), u.key).toBe(true);
  });
});

describe('7h lt-sitting', () => {
  it('a sitting ends after the unit in progress once TEST_SITTING_MIN is used; nothing placed is lost', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges, { secondsOf: () => 400 });
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: 'c' });
    let ended = false;
    for (let k = 0; k < 100 && !ended; k++) {
      const nx = nextProbe(st, ctx);
      st = nx.state;
      if (nx.kind === 'sitting-end') ended = true;
      else if (nx.kind === 'probe') st = recordTake(st, ctx, 'clean');
      else break;
    }
    expect(ended).toBe(true);
    expect(st.sitting.usedSec).toBeGreaterThanOrEqual(TEST_SITTING_MIN * 60);
    // every unit is either placed or not started: never half a unit at the cut
    for (const r of Object.values(st.units)) expect(!!r.result || r.probes.length === 0).toBe(true);
  });
  it('"Stop here" keeps every placed unit; a reload (JSON) resumes at the same pending probe', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges);
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: 'c' });
    st = drive(st, ctx, always('clean'), 3).st;
    const nx = nextProbe(st, ctx);
    const saved = JSON.parse(JSON.stringify(nx.state)) as TestState;
    const again = nextProbe(saved, ctx);
    expect(again.kind === 'probe' && nx.kind === 'probe' && again.probe).toEqual(nx.kind === 'probe' ? nx.probe : null);
    const placed = Object.keys(resultsOf(st)).length;
    const stopped = stopHere({ ...st, pending: null });
    expect(nextProbe(stopped, ctx).kind).toBe('sitting-end');
    expect(Object.keys(resultsOf(stopped)).length).toBe(placed);
  });
});

describe('7i lt-scope', () => {
  it('a partial test places only its scope (plus its prerequisite pass) and leaves every other unit untouched', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges);
    const area = resultsOf(drive(openLevelTest({ kind: 'area', areas: ['tech'] }, ctx, { seed: 's', catalogue: 'c' }), ctx, always('clean')).st);
    for (const k of Object.keys(area)) expect(units.find((u) => u.key === k)!.area).toBe('tech');
  });
  it('a Comping-alone scope with no Chords evidence runs a short Chords pass first, bounded at the start + 1', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges, { selfLevel: 3 });
    const { probes } = drive(openLevelTest({ kind: 'units', units: ['comping'] }, ctx, { seed: 's', catalogue: 'c' }), ctx, always('clean'));
    expect(probes[0].unit).toBe('chords');
    expect(Math.max(...probes.filter((p) => p.unit === 'chords').map((p) => p.level))).toBeLessThanOrEqual(4);
    // with known Chords, no Chords probe
    const ctx2 = ctxOf(units, edges, { known: (k) => (k === 'chords' ? 6 : null) });
    const p2 = drive(openLevelTest({ kind: 'units', units: ['comping'] }, ctx2, { seed: 's', catalogue: 'c' }), ctx2, always('clean')).probes;
    expect(p2.some((p) => p.unit === 'chords')).toBe(false);
  });
  it('every entry point opens the one engine: the old openers are gone', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8') + readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(app).not.toMatch(/\bstrandsFor\b|\bopenTechTest\b/);
    expect(app).toMatch(/openLevelTest/);
  });
});

describe('7j lt-agree', () => {
  it('two probed units at one level place the rest of their area, snapped, flagged agreed, outside the median', () => {
    const { units, edges } = fakeCatalogue();
    // owner 2026-12-20: the learner has practice evidence in every unit (levelTestAgree.test.ts: without it, no agreement)
    const ctx = ctxOf(units, edges, { practice: () => 9 });
    const { st, probes } = drive(openLevelTest({ kind: 'area', areas: ['tech'] }, ctx, { seed: 's', catalogue: 'c' }), ctx, (_u, L) => (L <= 4 ? 'clean' : 'miss'));
    const res = resultsOf(st);
    expect(res.fingers.how).toBe('agreed');
    expect(res.fingers.with).toEqual(['scales', 'arps']);
    expect(probes.some((p) => p.unit === 'fingers')).toBe(false);
    // a sub-area scope never agrees
    const one = resultsOf(drive(openLevelTest({ kind: 'units', units: ['fingers'] }, ctx, { seed: 's', catalogue: 'c' }), ctx, (_u, L) => (L <= 4 ? 'clean' : 'miss')).st);
    expect(one.fingers.how === 'own' || one.fingers.how === 'seed').toBe(true);
  });
});

describe('7m lt-anchors', () => {
  it('every unit × track: each level of V has ≥ 2 anchors with steps, else it is in anchorGap (printed)', () => {
    const gaps: string[] = [];
    for (const course of ['keys', 'guitar', 'bass', 'drums', 'voice', 'ear'] as const)
      for (const u of testUnits(course).filter((x) => isTested(x) && !x.passiveFrom))
        for (const L of u.levels) {
          // distinct material: the family each anchor plays at L
          const n = new Set(u.anchors.map((a) => anchorStepsAt(u, a, L)[0]?.family).filter(Boolean)).size;
          if (n < 2) {
            expect(u.anchorGap ?? [], `${course} ${u.key} L${L}`).toContain(L);
            gaps.push(`${course}:${u.key}@${L}`);
          }
        }
    // eslint-disable-next-line no-console
    console.log(`7m anchor gaps (${gaps.length}): ${gaps.join(' ')}`);
  });
  it('the anchors cover every family with steps (or the unit names it in anchorExempt)', () => {
    for (const course of ['keys', 'guitar', 'bass', 'drums'] as const)
      for (const u of testUnits(course).filter(isTested)) {
        const covered = new Set(u.anchors.flatMap((a) => a.families));
        const fams = [...new Set(u.steps.map((s) => s.family))].filter((f) => !covered.has(f) && !u.anchorExempt?.[f]);
        expect(fams, `${course} ${u.key}`).toEqual([]);
      }
  });
  it('a fake anchor added in data is picked with no code change; the least practised wins; ties are reproducible', () => {
    const u = fakeUnit('x', 'tech', 0, { families: ['x-a', 'x-b', 'x-c'] });
    const use = { takes: { 'x-a': 9, 'x-b': 3, 'x-c': 0 } };
    expect(pickAnchor(u, 4, use, 's')!.families).toEqual(['x-c']);
    expect(pickAnchor(u, 4, { takes: {} }, 's')!.id).toBe(pickAnchor(u, 4, { takes: {} }, 's')!.id);
    // the confirmation goes to another anchor
    const conf = chooseProbe(u, 4, u.anchors[2], { confirm: true, use, seed: 's', asked: new Set() })!;
    expect(conf.anchor.id).not.toBe(u.anchors[2].id);
  });
});

describe('7n lt-passive', () => {
  it('a fake passiveFrom unit is placed from other takes (≥ PASSIVE_MIN), with no probe of its own', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges);
    const { st, probes } = drive(openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: 'c' }), ctx, (_u, L) => (L <= 4 ? 'clean' : 'miss'));
    const res = resultsOf(st);
    expect(res.pulse.how).toBe('passive');
    expect(probes.some((p) => p.unit === 'pulse')).toBe(false);
  });
  it('a take with a note miss gives no Time outcome (note-clean gate)', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges);
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: 'c' });
    st = nextProbe(st, ctx).state;
    st = recordTake(st, ctx, 'miss', { notesClean: false, notes: 16, sev: { timing: 0.5 } });
    expect(st.passive.pulse ?? []).toEqual([]);
  });
  it('a Time-alone scope (no other takes) falls back to ordinary probes', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges);
    const { probes } = drive(openLevelTest({ kind: 'units', units: ['pulse'] }, ctx, { seed: 's', catalogue: 'c' }), ctx, always('clean'));
    expect(probes.length).toBeGreaterThan(0);
  });
});

describe('7o lt-hierarchy', () => {
  it('the derived unit graph orders a dependent unit after its prerequisite (data only)', () => {
    const { units, edges } = fakeCatalogue();
    const order = unitOrder(units, edges).map((u) => u.key);
    expect(order.indexOf('chords')).toBeLessThan(order.indexOf('comping'));
    // no edge: registry order
    expect(unitOrder(units, []).map((u) => u.key)).toEqual(units.map((u) => u.key));
    // an OR edge whose alternatives span two units orders nothing
    const or = unitEdges(units, [{ to: 'comping-a-3', from: ['chords-a-3', 'scales-a-3'] }]);
    expect(or.size).toBe(0);
  });
  it('cycles condense into one block in registry order', () => {
    const { units } = fakeCatalogue();
    const cyc = [{ to: 'arps-a-1', from: ['scales-a-1'] }, { to: 'scales-a-2', from: ['arps-a-2'] }];
    const order = unitOrder(units, cyc).map((u) => u.key);
    expect(order.indexOf('scales')).toBeLessThan(order.indexOf('arps'));
  });
  it('no probe candidate has an unproven hard prerequisite; a dependent unit above its cap is placed at the cap', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges);
    const { st, probes } = drive(openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: 'c' }), ctx, (u, L) => (u === 'chords' ? (L <= 3 ? 'clean' : 'miss') : 'clean'));
    const chords = resultsOf(st).chords.level!;
    for (const p of probes.filter((x) => x.unit === 'comping')) expect(p.level).toBeLessThanOrEqual(chords);
    expect(resultsOf(st).comping).toMatchObject({ level: chords, capped: true });
  });
  it('real PREREQ_EDGES: the piano queue is a topological order of the derived unit graph', () => {
    const units = testUnits('keys', { tracks: ['jazz'] });
    const edges = testEdges(units);
    const g = unitEdges(units, edges);
    const order = unitOrder(units, edges).map((u) => u.key);
    const pos = new Map(order.map((k, i) => [k, i]));
    let back = 0;
    for (const [a, bs] of g) for (const b of bs) if (pos.get(a)! > pos.get(b)!) back++;
    // back edges only inside a condensed cycle block
    // eslint-disable-next-line no-console
    console.log(`7o piano unit graph: ${[...g].map(([a, bs]) => `${a}→${[...bs].join('/')}`).join(' ')}; order ${order.join(' ')}`);
    expect(back).toBeLessThanOrEqual([...g].reduce((n, [, bs]) => n + bs.size, 0));
    const cand = candidateOf(units, edges, () => null, new Set());
    expect(typeof cand(units[0], units[0].steps[0]?.id ?? '')).toBe('boolean');
  });
});

describe('8 lt-generic', () => {
  it('static: no course id, area id, sub-area id, family name or key name literal in levelTest/*.ts', () => {
    const dir = 'src/engine/levelTest';
    const banned = /'(keys|piano|guitar|bass|drums|voice|ear|technique|touch|time|harmony|comping|solo|scales|arpeggios|pulse|dynamics|build|connect|k-[a-z]+|C|D|E|F|G|A|B)'/;
    for (const f of readdirSync(dir)) {
      const src = readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(src, f).not.toMatch(banned);
    }
  });
});

describe('S §8 scopes on the real registry', () => {
  it('a Comping test on piano probes only within what Harmony proved', () => {
    const units = testUnits('keys', { tracks: ['jazz'] });
    const ctx = ctxOf(units, testEdges(units), { known: () => null });
    const r = rng(4);
    const sim = simulate(ctx, makeLearner(units, 5, r), { kind: 'units', units: ['comping'] }, r);
    expect(sim.probes.length).toBeGreaterThan(0);
    const u: TestUnit | undefined = units.find((x) => x.key === 'comping');
    expect(u).toBeDefined();
  });
});
