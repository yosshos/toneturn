// Voicing routes (owner 2026-12-17 late; docs/SPEC-HARMONY-ORDER.md last section; src/engine/drills/voicingRoutes.ts):
// the theory of every route in all 12 keys (roots and qualities against the key, derived here independently of the
// table), the form rule (one form, or A / B alternating on every diatonic 4th), the axis wiring (offered only on a rootless
// base, by the route's own sub-area level; one selector axis), the cell record's home, and the Hebrew titles.
import { describe, expect, it } from 'vitest';
import { chartDrillData, chartKind } from '../src/engine/drills/chartDrills';
import { parseChart } from '../src/engine/charts';
import { ROUTE_PASS, VOICING_ROUTES, routeRef, type VoicingRoute } from '../src/engine/drills/voicingRoutes';
import { axesFor, axisDrill, axisOfVar, axisUse, axisVarName, routesFor, type AxisVar } from '../src/engine/drills/variationAxes';
import { generate } from '../src/engine/drills/generate';
import { axisVariantHome, parseAxisVariant } from '../src/engine/levelReq';
import { pickVariation } from '../src/engine/drills/variation';
import { type DrillSpec, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { coachAfter, coachStage, coachStart, coachTake, type CoachState } from '../src/engine/drills/coach';
import { varyMark, varyMemory, varyName, type Variation } from '../src/engine/drills/variation';
import { newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';

const mod = (n: number) => ((n % 12) + 12) % 12;
const MAJ7 = [0, 4, 7, 11];
const M7 = [0, 3, 7, 10];
const DOM7 = [0, 4, 7, 10];
const HALF = [0, 3, 6, 10];
const M6 = [0, 3, 7, 9];
/** The chord's root and its four-note core (the 7th chord's 1-3-5-7; m6 as 1-♭3-5-6; tensions ignored here). */
function core(c: { root: number; iv: number[] }): { root: number; q: string } {
  const pc = new Set(c.iv.map(mod));
  const has = (x: number) => pc.has(x);
  const q = has(4) && has(11) ? 'maj7' : has(4) && has(10) ? '7' : has(3) && has(6) && has(10) ? 'm7b5' : has(3) && has(10) ? 'm7' : has(3) && has(9) && !has(10) ? 'm6' : '?';
  return { root: mod(c.root), q };
}
const Q = { maj7: MAJ7, m7: M7, '7': DOM7, m7b5: HALF, m6: M6 };
// the major scale's degrees and its diatonic 7th chords (I ii iii IV V vi vii)
const DEG = [0, 2, 4, 5, 7, 9, 11];
const DIA = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];
/** The expected chords of a route in key k (independent of the table): [root, quality] per chord, in order. */
function expected(r: VoicingRoute, k: number, minor: boolean): [number, string][] {
  const one = minor ? 'm7' : 'maj7';
  const seq = (step: number) => Array.from({ length: 12 }, (_, i) => mod(k + i * step));
  switch (r.kind) {
    case 'chrom-up':
      return seq(1).map((x) => [x, one]);
    case 'chrom-down':
      return seq(-1).map((x) => [x, one]);
    case 'cycle4':
      return seq(5).map((x) => [x, one]);
    case 'cycle5':
      return seq(7).map((x) => [x, one]);
    case 'key-step':
      return [...DEG, 12].map((d, i) => [mod(k + d), DIA[i % 7]]);
    case 'cycle4-alt':
      return seq(5).map((x) => [x, '7']);
    case 'diatonic-cycle': {
      // by diatonic 4ths: I IV vii iii vi ii V I
      const order = [0, 3, 6, 2, 5, 1, 4, 0];
      if (!minor) return order.map((i) => [mod(k + DEG[i]), DIA[i]]);
      // natural minor's 7th chords (i iiø ♭III iv v→V7 ♭VI ♭VII), the V from harmonic minor, the tonic im6 at the end
      const NAT = [0, 2, 3, 5, 7, 8, 10];
      const QM = ['m7', 'm7b5', 'maj7', 'm7', '7', 'maj7', '7'];
      return order.map((i, j) => [mod(k + NAT[i]), j === order.length - 1 ? 'm6' : QM[i]]);
    }
    case 'sec-dom': {
      // I, then V7/x → x for ii iii IV V vi, then V7 → I
      const out: [number, string][] = [[k, 'maj7']];
      for (const i of [1, 2, 3, 4, 5]) out.push([mod(k + DEG[i] + 7), '7'], [mod(k + DEG[i]), DIA[i]]);
      out.push([mod(k + 7), '7'], [k, 'maj7']);
      return out;
    }
    case 'sec-iiv': {
      // the ii of x: m7♭5 into a minor target, m7 into a major one (a dominant target V is major)
      const out: [number, string][] = [[k, 'maj7']];
      for (const i of [1, 2, 3, 4, 5]) {
        const minorTarget = DIA[i] === 'm7';
        out.push([mod(k + DEG[i] + 2), minorTarget ? 'm7b5' : 'm7'], [mod(k + DEG[i] + 7), '7'], [mod(k + DEG[i]), DIA[i]]);
      }
      out.push([mod(k + 2), 'm7'], [mod(k + 7), '7'], [k, 'maj7']);
      return out;
    }
  }
}
const voicingOf = (r: VoicingRoute, start?: 'A' | 'B') => ((r.form === 'alt' ? start : r.form) === 'B' ? 'rootless-b' : 'rootless-a');

describe('voicing routes: the theory in 12 keys', () => {
  for (const r of VOICING_ROUTES)
    for (const minor of [false, true]) {
      if (minor && !r.chart.minor) continue;
      it(`${r.id}${minor ? ' (minor)' : ''}: every chord's root and quality, and the voicing's notes`, () => {
        for (let k = 0; k < 12; k++) {
          const d = chartDrillData(chartKind(routeRef(r.id, minor), voicingOf(r, 'A'), 'whole', 'comp'), k)!;
          expect(d, `${r.id} in ${k}`).toBeTruthy();
          const chords = parseChart(d.text, 4).chords.map(core);
          expect(chords.map((c) => [c.root, c.q]), `${r.id} key ${k}`).toEqual(expected(r, k, minor));
          // every chord changes on a beat: one whole-note event per chord, on its own beat
          expect(d.evs.length).toBe(chords.length);
          for (const e of d.evs) expect(Number.isInteger(e.beat)).toBe(true);
          // four notes, rootless (no root, except the m7♭5's own A form as the engine writes it), its 3rd and 7th present
          d.evs.forEach((e, i) => {
            const c = chords[i];
            const pcs = new Set(e.notes.map((n) => mod(n.pitch - c.root)));
            expect(e.notes.length).toBe(4);
            const q = Q[c.q as keyof typeof Q];
            expect(pcs.has(q[1]) && pcs.has(q[3]), `${r.id} key ${k} chord ${i}`).toBe(true);
          });
        }
      });
    }
  it('the dominants follow the owner rule (2026-12-08): into a minor target ♭9 ♭13, into a major target 9 13', () => {
    for (const id of ['sec-dom', 'sec-iiv'] as const) {
      const r = VOICING_ROUTES.find((x) => x.id === id)!;
      const ch = parseChart(r.chart.major, 4).chords;
      ch.forEach((c, i) => {
        if (core(c).q !== '7') return;
        const next = ch[i + 1];
        if (!next) return;
        const into = core(next).q;
        const ivs = new Set(c.iv.map(mod));
        if (into === 'm7') expect(ivs.has(1) && ivs.has(8), `${id} ${c.sym}`).toBe(true);
        else expect(ivs.has(9) && !ivs.has(1), `${id} ${c.sym}`).toBe(true);
      });
    }
  });
});

describe('voicing routes: the form rule', () => {
  const formOf = (notes: number[], root: number, q: number[]) => (mod(Math.min(...notes) - root) === q[1] ? 'A' : mod(Math.min(...notes) - root) === q[3] ? 'B' : '?');
  for (const r of VOICING_ROUTES)
    it(`${r.id}: ${r.form === 'alt' ? 'A and B alternate on every diatonic 4th, from the start voicing' : `${r.form} throughout`}`, () => {
      for (const start of r.form === 'alt' ? (['A', 'B'] as const) : ([undefined] as const))
        for (let k = 0; k < 12; k++) {
          const d = chartDrillData(chartKind(routeRef(r.id, false), voicingOf(r, start), 'whole', 'comp'), k)!;
          const chords = parseChart(d.text, 4).chords;
          const forms = d.evs.map((e, i) => {
            const c = core(chords[i]);
            const q = Q[c.q as keyof typeof Q];
            // the m7♭5's A form is ♭3-♭5-♭7-1 (its 9th not diatonic): its lowest note the ♭3 all the same
            return formOf(e.notes.map((n) => n.pitch), c.root, q);
          });
          if (r.form !== 'alt') expect(forms.every((f) => f === r.form), `${r.id} key ${k}: ${forms.join('')}`).toBe(true);
          else {
            expect(forms[0]).toBe(start);
            chords.forEach((c, i) => {
              if (i && [5, 6, 7].includes(mod(c.root - chords[i - 1].root))) expect(forms[i], `${r.id} key ${k} chord ${i}`).not.toBe(forms[i - 1]);
            });
          }
        }
    });
});

const spec = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'voicings', kind: 'rootless', key: 0, hands: 'L', ...o }) as DrillSpec;
describe('voicing routes: the axis', () => {
  const base = generate(spec({}));
  it('offered only on a rootless base, by the level in the route\'s own sub-area', () => {
    expect(routesFor(base, () => 2)).toEqual([]);
    const at3 = routesFor(base, (s) => (s === 'build' ? 3 : 0));
    expect(at3.length).toBe(10);
    expect(at3.every((v) => v.kind === 'rte' && !v.start)).toBe(true);
    const all = routesFor(base, () => 8);
    // 10 one-form routes + 4 alternating × 2 start voicings
    expect(all.length).toBe(18);
    const shells = generate(spec({ kind: chartKind('cad:ii-v-i', 'shell', 'whole', 'comp') }));
    expect(routesFor(shells, () => 8)).toEqual([]);
    const minorRootless = generate(spec({ kind: chartKind('cad:m-ii-v-i', 'rootless', 'whole', 'comp') }));
    // in minor: the one-quality routes (m7), the dominant cycle and the minor diatonic cycle; no key-step or secondary route
    const ms = routesFor(minorRootless, () => 8).map((v) => (v as Extract<AxisVar, { kind: 'rte' }>).route);
    expect(new Set(ms)).toEqual(new Set(['chrom-up-a', 'chrom-up-b', 'chrom-down-a', 'chrom-down-b', 'cycle4-a', 'cycle4-b', 'cycle5-a', 'cycle5-b', 'cycle4-alt', 'diatonic-cycle']));
    expect(axesFor(base, 0, { subLevel: () => 8 }).filter((v) => v.kind === 'rte').length).toBe(18);
    expect(axesFor(base, 0, {}).filter((v) => v.kind === 'rte').length).toBe(0);
  });
  it('the route take: its own item id, the route in the base key, one selector axis; never varied again', () => {
    const v: AxisVar = { kind: 'rte', route: 'diatonic-cycle', start: 'B' };
    const d = axisDrill(generate(spec({ key: 2 })), v)!;
    expect(d.itemId.endsWith(':rte-diatonic-cycle:start-b')).toBe(true);
    expect(parseAxisVariant(d.itemId)!.vars).toEqual([{ kind: 'rte', value: 'diatonic-cycle' }, { kind: 'start', value: 'b' }]);
    expect(axisOfVar(v)).toBe('route');
    expect(routesFor(d, () => 8)).toEqual([]);
    expect(axisDrill(base, { kind: 'rte', route: 'diatonic-cycle' })).toBeNull();
    expect(axisDrill(base, { kind: 'rte', route: 'cycle4-a', start: 'A' })).toBeNull();
    const st = { itemId: d.itemId, takes: 3 } as unknown as ItemState;
    expect(axisUse({ [d.itemId]: st })).toMatchObject({ route: 3, start: 3 });
  });
  it('the cell home: each route its own sub-area; the start voicing Connecting chords', () => {
    expect(axisVariantHome('rte', { sub: 'build' }, 'cycle4-a')).toBe('build');
    expect(axisVariantHome('rte', { sub: 'build' }, 'sec-iiv')).toBe('connect');
    expect(axisVariantHome('start', { sub: 'build' }, 'a')).toBe('connect');
    for (const r of VOICING_ROUTES) expect(r.form === 'alt' ? 'connect' : 'build').toBe(r.sub);
  });
  it('the selector offers ONE route candidate a visit, whatever the number of routes open', () => {
    const axes = routesFor(base, () => 8);
    const seen = new Set<string>();
    for (let s = 0; s < 60; s++) {
      const v = pickVariation({ itemId: base.itemId, hist: ['straight'], had: { lick: 1, expr: 1 }, seed: `s${s}`, expr: [], axes, acquired: true, take: { kind: 'main', stage: null } } as never);
      // one candidate for the whole route axis: a take never stacks routes
      if (v?.kind === 'axis') expect(v.plus).toBeUndefined();
      if (v?.kind === 'axis') seen.add((v.v as Extract<AxisVar, { kind: 'rte' }>).route);
    }
    expect(seen.size).toBeGreaterThan(3);
  });
});

describe('voicing routes: every item states its procedure, measure, level and pass; titles', () => {
  it('procedure, measure, level, teacher step', () => {
    for (const r of VOICING_ROUTES) {
      for (const t of [r.name, r.procedure, r.measure]) expect(t.en.length > 0 && t.he.length > 0).toBe(true);
      expect(r.procedure.en).toMatch(/Rubato first/);
      expect(r.level).toBeGreaterThanOrEqual(3);
      expect(r.after).toMatch(/^(voicings|k-cadlib)-\d+$/);
    }
    expect(ROUTE_PASS.en).toMatch(/never passes the plain item/);
  });
  // (דרגה stays: in these texts it is the scale degree, its one meaning; no level is named in them)
  it('Hebrew: every Latin run in its own isolate, no isolate holds a list, no emoji', () => {
    const iso = /⁨([^⁩]*)⁩/g;
    for (const r of VOICING_ROUTES)
      for (const t of [r.name, r.procedure, r.measure]) {
        const bare = t.he.replace(iso, '');
        expect(bare, t.he).not.toMatch(/[A-Za-z]/);
        for (const m of t.he.matchAll(iso)) expect(m[1], t.he).not.toMatch(/,|،/);
        expect(t.he).not.toMatch(/רמה/);
        expect(t.he + t.en).not.toMatch(/\p{Extended_Pictographic}/u);
      }
    const n = axisVarName({ kind: 'rte', route: 'cycle4-alt', start: 'B' });
    expect(n.en).toBe('Cycle of fourths, A and B alternating, starting on B');
  });
});

describe('voicing routes: rubato first (owner rule, memory rubato-then-tempo)', () => {
  it('a new route item is armed in free time; after its clean free takes (the item\'s own record) the takes are timed', () => {
    const fam = families('piano').find((f) => f.id === 'voicings')!;
    const T0 = Date.parse('2026-12-17T10:00:00');
    const items: Record<string, ItemState> = {};
    let c: CoachState = coachStart(fam, items, 'fifths-up', T0, { noProbe: true, skilled: true, spiral: true });
    const t0 = coachTake(fam, c, items, 'fifths-up', () => true);
    const V: Variation = { kind: 'axis', v: { kind: 'rte', route: 'cycle4-alt', start: 'A' } };
    const rd = axisDrill(generate(spec({ key: t0.drill.spec.key })), V.v)!;
    // the arming rule (coach.ts varyArm): the stage technique items use, over the route item's own record
    const st0 = coachStage(t0.level, t0.spec, rd, items, 'fifths-up');
    expect(st0).toBe('free');
    c = { ...c, vary: { ...varyMemory(c.vary), pending: { item: t0.drill.itemId, mark: varyMark(V), kind: 'axis', name: varyName(V), drill: rd, level: t0.level, spec: t0.spec, bpm: 60, nps: 1, demo: false, tries: 0, v: V, plain: t0.drill, visit: 1, stage: st0 } } };
    const stages: (string | null)[] = [];
    for (let n = 0; n < 4; n++) {
      const t = coachTake(fam, c, items, 'fifths-up', () => true);
      if (!t.variation) break;
      stages.push(t.stage);
      const m = { verdict: 'clean', bpm: t.bpm, accuracy: 1, wrong: 0, missing: 0 } as unknown as TakeMetrics;
      // the take's screen writes the free take into the item's own record (Drills.tsx stageDone → withStageTake)
      if (t.stage) items[rd.itemId] = withStageTake(items[rd.itemId] ?? newItem(rd), t.stage, m, new Date(T0 + n * 60_000).toISOString());
      c = coachAfter(fam, c, t, m, items, 'fifths-up', T0 + n * 60_000, () => true).state;
    }
    // two clean free takes (RUBATO_CLEAN), then timed straight notes; the timed clean take returns to the plain item
    expect(stages).toEqual(['free', 'free', null]);
  });
});
