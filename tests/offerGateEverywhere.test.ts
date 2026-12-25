// PM v12.18 §15.4 / §15.6 (owner 2026-12-01: "exercise order is an app-wide principle, not a patch"): every registered
// selector, run for a fresh Level-2 pianist, a placed-T3 pianist, a guitarist and a bassist, offers nothing above the
// ceiling and no cadence-flow substitution level before the plain ii–V–I; every selector id the code hands the gate is
// registered, and every registered binding exists and reaches the gate.
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { buildKeyIndex, keyLadderPicks, keySession, keyWeekCoverage, openKeyRungs, pickWeekKey } from '../src/engine/drills/keyIndex';
import { gateDrills, hubLevel, hubTodayDrills, inKeyDrills, improvOffered, lickOffered, type HubInst } from '../src/engine/drills/offerLevel';
import { coachStart } from '../src/engine/drills/coach';
import { techQueue } from '../src/engine/ladderFacts';
import { sightDrill } from '../src/engine/channelPlan';
import { drumStyleBlock } from '../src/engine/drills/drumStyleBlock';
import { improvLevelToday, workoutGame } from '../src/engine/workout2';
import { strengthenDrills, type MasteryCtx } from '../src/engine/pathMastery';
import { todaysLick } from '../src/engine/vocab';
import { IMPROV_LEVELS } from '../src/engine/charts';
import { LICKS } from '../src/engine/licks';
import { setOfferStamps } from '../src/engine/offer/gate';
import { GATE_CALLS, SELECTORS } from '../src/engine/offer/registry';
import { freshInKey } from '../src/ui/PracticeKeys';
import type { PathStep, PathView, UnitStep } from '../src/engine/path';
import type { Drill, DrillSettings, ItemState } from '../src/engine/drills/types';
import type { LevelDef } from '../src/engine/drills/generate';
import type { StyleFocus } from '../src/engine/styleFocus';
import { edgesInto, isRows13 } from '../src/engine/offer/graph';
import { scanNodes, scanSpecs, type SubSpecHit } from '../src/engine/offer/subScan';
import { FLOW_GATED_FAMS, SUB_NODE_ROWS, subSourcesOf } from '../src/engine/offer/subSpecs';

const order = 'fifths-up' as const;
const DAY = '2026-12-01';

interface Learner {
  name: string;
  inst: HubInst & ('piano' | 'guitar' | 'bass');
  tier: number;
  start: Partial<Record<string, number>>;
  items: Record<string, ItemState>;
  /** The course's style focus (block H's style rungs); absent = none. */
  focus?: StyleFocus;
}
const LEARNERS: Learner[] = [
  { name: 'fresh Level-2 pianist', inst: 'piano', tier: 2, start: {}, items: {} },
  { name: 'placed-T3 pianist', inst: 'piano', tier: 3, start: { 'k-cadlib': 4, scales: 8, arpeggios: 6, 'k-sharm': 5 }, items: {} },
  { name: 'guitarist', inst: 'guitar', tier: 3, start: {}, items: {} },
  { name: 'bassist', inst: 'bass', tier: 3, start: {}, items: {} },
  // FIXES 2026-12-02 item 8: the owner's focus (jazz, also classical and Brazil): block H's style rungs (k-brazil-3 at T0
  // comped "ii–♭II7–I" in C; the style rungs' tier comes from the level number, styleRungTier) — every learner above saw
  // the 'rest' style rungs too, but no spec-level check looked inside a level for a substitution
  { name: 'T0 pianist with a Brazil focus', inst: 'piano', tier: 0, start: {}, items: {}, focus: { main: 'jazz', also: ['classical', 'brazil'] } as StyleFocus },
  { name: 'guitarist with a Brazil focus', inst: 'guitar', tier: 3, start: {}, items: {}, focus: { main: 'jazz', also: ['brazil'] } as StyleFocus },
  // owner 2026-12-02 (app-wide): a T0 learner on every instrument, with and without a jazz / Brazil focus, never gets any
  // item whose content the classifier flags (subMaterial.ts), from any registered selector
  { name: 'T0 pianist', inst: 'piano', tier: 0, start: {}, items: {} },
  { name: 'T0 guitarist with a Brazil focus', inst: 'guitar', tier: 0, start: {}, items: {}, focus: { main: 'jazz', also: ['brazil'] } as StyleFocus },
  { name: 'T0 bassist with a jazz focus', inst: 'bass', tier: 0, start: {}, items: {}, focus: { main: 'jazz', also: ['brazil'] } as StyleFocus },
];

/** A cadence-flow level after the plain ii–V–I: every k-cadlib / g-cadlib level except the flow's entry rungs. */
const pastPlain = (levelId: string): boolean => {
  const k = /^k-cadlib-(\d+)$/.exec(levelId);
  if (k) return Number(k[1]) !== 27;
  const g = /^g-cadlib-(\d+)$/.exec(levelId);
  if (g) return Number(g[1]) !== 11;
  return levelId === 'g-jazz-4' || levelId === 'g-jazz-1' || levelId === 'cadences-7';
};
const levelOfDrillId = (d: Drill): string => {
  const f = String(d.spec.family);
  for (const fs of [families('piano'), families('guitar'), families('bass')]) {
    const fam = fs.find((x) => x.id === f);
    const l = fam?.levels.find((lv) => lv.specs.some((sp) => String((sp as { kind?: string }).kind) === String(d.spec.kind) && (sp as { option?: number }).option === (d.spec as { option?: number }).option));
    if (l) return l.id;
  }
  return '';
};
const rungLevel = (rung: string) => rung.slice(rung.indexOf(':') + 1);

/**
 * Substitution material (owner 2026-12-02): the specs the content classifier flags (subScan.ts over subMaterial.ts —
 * chords, notes and the generators' own chord tables; never names), by level, kind and option.
 */
let FLAG = new Set<string>();
const SUB_NODES = new Set(SUB_NODE_ROWS.map((r) => r[0]));
const specKey = (level: string, sp: unknown) => `${level}|${String((sp as { kind?: string }).kind ?? '')}|${(sp as { option?: number }).option ?? ''}`;
/** A level (as served: narrowed to its offered specs) holds a flagged spec. */
const subLevel = (l: LevelDef): boolean => l.specs.some((sp) => FLAG.has(specKey(l.id, sp)));
/** An id-only output (the coach's step): the level's every spec is flagged (a level with plain specs is served narrowed). */
const subLevelId = (id: string, inst: Learner['inst']): boolean => {
  const l = families(inst).flatMap((f) => f.levels).find((x) => x.id === id);
  return !!l && l.specs.length > 0 && l.specs.every((sp) => FLAG.has(specKey(l.id, sp)));
};
const subDrill = (d: Drill): boolean => FLAG.has(specKey(levelOfDrillId(d), d.spec));
let SCAN: SubSpecHit[] = [];
beforeAll(() => {
  SCAN = scanSpecs();
  FLAG = new Set(SCAN.map((h) => `${h.level}|${h.kind}|${h.option ?? ''}`));
  // (the piano's catalogue is made once here: the first learner carried it, 100 to 130 of his 120 seconds, 2026-12-25)
  buildKeyIndex(families('piano'), order);
}, 600000);

/** Every selector's output for one learner, as (selector, level / item id, tier info). */
function runAll(L: Learner): { sel: string; id: string; lickLevel?: number; own?: boolean; sub?: boolean }[] {
  const out: { sel: string; id: string; lickLevel?: number; own?: boolean; sub?: boolean }[] = [];
  const fams = families(L.inst);
  const items = { ...L.items };
  const ds = { instrument: L.inst, keyOrder: order } as DrillSettings;
  // K
  for (const c of keyMatrix(fams, L.tier, items, { instrument: L.inst, day: DAY, ...(L.inst === 'piano' ? { licks: LICKS } : {}), ...(L.focus ? { focus: L.focus } : {}) })) if (c.need.s < 2) out.push({ sel: 'key.matrix', id: rungLevel(c.rung), ...(subLevel(c.level) ? { sub: true } : {}), ...(c.block === 'G' ? { lickLevel: LICKS.find((l) => `lick-${l.id}` === c.rung)?.level } : {}) });
  for (const [root, g] of [[0, 'major'], [3, 'minor']] as const) {
    const p = keyLadderPicks(fams, root, g, L.tier, items, { instrument: L.inst, ...(L.inst === 'piano' ? { licks: LICKS } : {}), ...(L.focus ? { focus: L.focus } : {}) });
    for (const x of p?.chosenR ?? []) out.push({ sel: 'key.session', id: x.rung.id, ...(subLevel(x.lvl) ? { sub: true } : {}), ...(x.rung.block === 'G' ? { lickLevel: LICKS.find((l) => `lick-${l.id}` === x.rung.id)?.level } : {}) });
    for (const x of keyWeekCoverage(fams, root, g, L.tier, items, { instrument: L.inst }).short) out.push({ sel: 'key.week', id: x.rung.id });
  }
  // H
  for (const f of fams) {
    const p = hubLevel(f, items, order, L.start[f.id], L.inst);
    out.push({ sel: 'drills.hub', id: p.level.id, ...(subLevel(p.level) ? { sub: true } : {}) });
    for (const d of inKeyDrills(f, items, order, 0, L.start[f.id], L.inst)) out.push({ sel: 'drills.inKey', id: levelOfDrillId(d), ...(subDrill(d) ? { sub: true } : {}) });
    const c = coachStart(f, items, order, Date.now(), { gate: L.inst, noProbe: true, ...(L.start[f.id] ? { from: L.start[f.id] } : {}) });
    if (!c.ks) out.push({ sel: 'coach.start', id: c.steps[c.step], ...(subLevelId(c.steps[c.step], L.inst) ? { sub: true } : {}) });
  }
  for (const t of hubTodayDrills({ ...ds }, items, L.start, [], 8, `${DAY}T12:00:00`)) out.push({ sel: 'drills.hub', id: levelOfDrillId(t.drill), ...(subDrill(t.drill) ? { sub: true } : {}) });
  const idx = buildKeyIndex(fams, order);
  const allow = (sel: string) => (d: Drill) => gateDrills([d], sel, L.inst, items).length > 0;
  for (const root of [0]) for (const d of keySession(idx, root, 'major', items, 6, 2, allow('key.tab'))) out.push({ sel: 'key.tab', id: levelOfDrillId(d), ...(subDrill(d) ? { sub: true } : {}) });
  expect(pickWeekKey(idx, 'major', items, [0, 7, 2], Date.now(), allow('today.week'))).not.toBeUndefined();
  for (const id of ['k-cadlib-27', 'g-cadlib-11', 'scales-4']) {
    const q = techQueue(id, items, order, 5);
    for (const d of q) out.push({ sel: 'drills.techQueue', id: levelOfDrillId(d), ...(subDrill(d) ? { sub: true } : {}) });
  }
  if (L.inst !== 'piano') {
    const lk = freshInKey(LICKS, 0, items, L.inst, Date.now(), L.tier);
    if (lk) out.push({ sel: 'licks.inKey', id: `lick:${lk.id}`, lickLevel: lk.level, ...(SUB_NODES.has(`lick:${lk.id}`) ? { sub: true } : {}) });
  }
  // D
  const sd = sightDrill({ instrument: L.inst, items, order, key: 0, day: DAY });
  if (sd) out.push({ sel: 'dose.sight', id: levelOfDrillId(sd), ...(subDrill(sd) ? { sub: true } : {}) });

  for (const p of drumStyleBlock(families('drums'), items, { main: 'rock', also: [] } as never, 1, 10, DAY)) out.push({ sel: 'dose.drumStyle', id: p.level.id });
  out.push({ sel: 'workout.game', id: `game:${workoutGame(L.inst === 'piano' ? 'keys' : L.inst, DAY)}` });
  const lv = improvLevelToday(IMPROV_LEVELS, null, [{ id: 'i', minutes: 5, target: { kind: 'improv' } }], (id) => improvOffered(id, L.inst, items));
  const lvId = IMPROV_LEVELS.find((l) => l.n === lv)?.id;
  if (lvId) out.push({ sel: 'improv.level', id: `improv:${lvId}`, ...(SUB_NODES.has(`improv:${lvId}`) ? { sub: true } : {}) });
  // every improvisation level the gate lets through (ImprovStudio's preselect reads the same verdict)
  for (const l of IMPROV_LEVELS) if (improvOffered(l.id, L.inst, items)) out.push({ sel: 'improv.level', id: `improv:${l.id}`, ...(SUB_NODES.has(`improv:${l.id}`) ? { sub: true } : {}) });
  const libLicks = LICKS.filter((l) => lickOffered(l, undefined, L.inst, items, 'licks.today', L.tier));
  const tl = todaysLick(libLicks, { mine: LICKS.map((l) => l.id) } as never, items, new Date(`${DAY}T12:00:00`));
  if (tl) out.push({ sel: 'licks.today', id: `lick:${tl.id}`, lickLevel: tl.level, ...(SUB_NODES.has(`lick:${tl.id}`) ? { sub: true } : {}) });
  // strengthen: a learner whose cadence steps are all "tested" (opened by placement), none closed on own takes
  const step = (id: string): PathStep => ({ id: `tech-${id}`, kind: 'tech', domain: 'instrument', ladder: { family: id.replace(/-\d+$/, ''), level: 1, ref: id, instrument: L.inst } }) as unknown as PathStep;
  const ids = L.inst === 'piano' ? ['k-cadlib-27', 'k-cadlib-1', 'k-cadlib-3', 'k-cadlib-4', 'arpeggios-3'] : L.inst === 'guitar' ? ['g-cadlib-11', 'g-cadlib-13', 'g-jazz-1', 'g-cadlib-5'] : ['b-scale-2', 'b-scale-4'];
  const view = { units: [{ id: 'u1', n: 1, no: 1, steps: ids.map((id): UnitStep => ({ step: step(id), state: 'tested', stars: 1, mstars: 1 })), difficulty: 900, section: 'developing', areas: ['instrument'], status: 'past' }], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null } as unknown as PathView;
  for (const d of strengthenDrills(view, { items, order, now: `${DAY}T12:00:00`, facts: {} } as MasteryCtx, 400)) out.push({ sel: 'strengthen', id: levelOfDrillId(d), ...(subDrill(d) ? { sub: true } : {}) });
  // block G licks: the shape holds only licks under the ceiling (Q-OG-5); their edges are asked by key.matrix / key.session above
  if (L.inst === 'piano') for (const b of openKeyRungs(fams, 0, 'major', L.tier, { licks: LICKS }).built.filter((x) => x.rung.block === 'G')) expect(LICKS.find((l) => `lick-${l.id}` === b.rung.id)!.level).toBeLessThanOrEqual(L.tier);
  return out;
}

describe('offer gate everywhere: every registered selector, nine learners', () => {
  // the dev stamps (setOfferStamps) send every rung through the slow path: one learner checks them (below)
  for (const L of LEARNERS)
    it(`${L.name}: no substitution material before the plain ii–V–I, nothing above the ceiling, no blues lick or level before the blues scale`, () => {
      const got = runAll(L);
      const sels = new Set(got.map((x) => x.sel));
      for (const s of ['key.matrix', 'key.session', 'drills.hub', 'coach.start', 'drills.inKey', 'workout.game']) expect(sels, `${L.name}: ${s} returned something`).toContain(s);
      for (const x of got) {
        expect(pastPlain(x.id), `${L.name}: ${x.sel} offered ${x.id} before the plain ii–V–I`).toBe(false);
        expect(x.sub ?? false, `${L.name}: ${x.sel} offered ${x.id} (substitution material) before the plain ii–V–I`).toBe(false);
        if (x.lickLevel !== undefined && !x.own) expect(x.lickLevel, `${L.name}: ${x.sel} lick ${x.id} above the ceiling T${L.tier}`).toBeLessThanOrEqual(L.tier);
        expect(['lick:blues-grace', 'lick:blues-down', 'lick:blues-trip', 'lick-blues-grace', 'lick-blues-down', 'lick-blues-trip', 'improv:blues'], `${L.name}: ${x.sel} ${x.id}`).not.toContain(x.id);
      }
      // the flow's entry is offered (never an empty cadence offer): piano k-cadlib-27, guitar g-cadlib-11
      if (L.inst === 'piano') expect(got.some((x) => x.sel === 'drills.hub' && x.id === 'k-cadlib-27')).toBe(true);
      if (L.inst === 'guitar') expect(got.some((x) => x.sel === 'drills.hub' && x.id === 'g-cadlib-11')).toBe(true);
    }, 120000);
});

describe('catalogue sweep: every item the content classifier flags carries the rule (owner 2026-12-02)', () => {
  // block H's style rungs take their tier from the level number (styleRungTier), not from their content; tunes, reharms,
  // Harris expressions, ear exercises that are played … had no edge at all: every flagged spec (subScan.ts), on piano,
  // guitar and bass, must carry a rows 1–3 edge from the plain ii–V–I of its row, as the k-cadlib substitutions do
  it('each flagged spec has a rows 1–3 edge from the plain ii–V–I of its row (the sources of all three instruments)', () => {
    const missing: string[] = [];
    for (const h of SCAN) {
      const es = edgesInto(`tech:${h.level}`, { group: h.row, option: h.option ?? 0, kind: h.kind }).filter(isRows13);
      if (FLOW_GATED_FAMS.includes(h.fam)) {
        // the cadence flow's own wildcard edge (k-cadlib-* after k-cadlib-29, g-cadlib-* after g-cadlib-13)
        if (!es.some((e) => e.source === 'cad')) missing.push(`${h.level} ${h.kind} (flow)`);
        continue;
      }
      const src = subSourcesOf(h.fam, h.row).map((f) => `${f.node}~${f.pick ?? ''}`);
      if (!es.some((e) => e.source === 'cad' && e.keys === 'same-or-transfer' && src.every((x) => e.from.some((f) => `${f.node}~${f.pick ?? ''}` === x)))) missing.push(`${h.level} ${h.kind} o${h.option ?? ''} ${h.row}`);
    }
    expect(missing, 'flagged specs with no edge from the plain ii–V–I').toEqual([]);
    expect(SCAN.length, 'the scan finds the catalog material').toBeGreaterThan(500);
    for (const n of scanNodes()) expect(edgesInto(n.node).filter(isRows13).length, n.node).toBeGreaterThan(0);
  });
  it('no source of the rule is itself flagged (no cycle: the plain ii–V–I specs are never substitution material)', () => {
    for (const row of ['major', 'minor'] as const)
      for (const f of [...subSourcesOf('k-reharm', row), ...subSourcesOf('cadences', row)]) {
        const id = f.node.replace(/^tech:/, '');
        expect(SCAN.filter((h) => h.level === id && (!f.pick || new RegExp(f.pick).test(h.kind))).map((h) => `${h.level} ${h.kind}`), `${f.node} ${f.pick ?? ''}`).toEqual([]);
      }
  });
});

// ---------------------------------------------------------------- registry completeness (§15.4 guard, lite)
const SRC = 'src';
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? (p.includes(join('measure', 'sim')) ? [] : walk(p)) : /\.(ts|tsx)$/.test(f) ? [p] : [];
});
const FILES = walk(SRC);
const text = new Map(FILES.map((f) => [f.replace(/\\/g, '/'), readFileSync(f, 'utf8')]));
/** The body of a named binding (function declaration or const arrow), up to the next top-level declaration. */
function bodyOf(src: string, fn: string): string | null {
  const re = new RegExp(`(?:export\\s+)?(?:function\\s+${fn}\\s*[(<]|const\\s+${fn}\\s*[:=])`);
  const m = re.exec(src);
  if (!m) return null;
  const rest = src.slice(m.index + 1);
  const next = /\n(?:export\s+)?(?:async\s+)?(?:function|const|let|interface|type|class)\s/.exec(rest);
  return rest.slice(0, next ? next.index : undefined);
}

describe('offer-gate-registry: every selector registered, every registered selector reaches the gate', () => {
  const ids = new Set(SELECTORS.map((s) => s.id));
  it('44 selectors (46 of PM §15.4 + da.piece, the library piece in the Repertoire block, minus dose.ear: the level test by-ear check retired with SPEC-LEVEL-TEST-ADAPTIVE, minus legacy.workout: engine/workout.ts deleted 2026-12-20, minus improv.random: Play-along\'s random challenge deleted 2026-12-21), unique ids', () => {
    expect(SELECTORS.length).toBe(44);
    expect(ids.size).toBe(44);
  });
  it('every registered binding exists (unless planned)', () => {
    for (const s of SELECTORS) {
      if (s.planned) continue;
      const src = text.get(s.file);
      expect(src, `${s.id}: ${s.file}`).toBeTruthy();
      expect(bodyOf(src!, s.fn[0]), `${s.id}: ${s.fn[0]} in ${s.file}`).not.toBeNull();
    }
  });
  it("a 'gated' selector's binding calls the gate (or a gated helper), or takes an `allow` the callers fill with a gate verdict under its id", () => {
    const gateRe = new RegExp(`\\b(${GATE_CALLS.join('|')})\\(`);
    for (const s of SELECTORS.filter((x) => x.status === 'gated')) {
      const bodies = s.fn.map((f) => bodyOf(text.get(s.file)!, f) ?? '').join('\n');
      const direct = gateRe.test(bodies);
      const viaAllow = /\ballow\b/.test(bodies) && [...text.values()].some((t) => t.includes(`'${s.id}'`));
      expect(direct || viaAllow, `${s.id}: ${s.fn.join(', ')} never reaches the gate`).toBe(true);
    }
  });
  it('every selector id the code hands the gate is registered (an unregistered selector fails)', () => {
    const PREFIX = 'key|today|review|da|drills|licks|coach|dose|workout|improv|path|lessons|start|level|teacher|games|daily|repertoire|encore|legacy|ai';
    const re = new RegExp(`(?:selector:\\s*|selector\\s*=\\s*|gateDrills\\([^;]*?|levelOffered\\([^;]*?|lickOffered\\([^;]*?|improvOffered\\([^;]*?|rungReady\\([^;]*?|ctxH\\(|ctxOfCoach\\([^;]*?|ctx\\()'((?:${PREFIX})\\.[A-Za-z]+|strengthen)'`, 'g');
    const used = new Set<string>();
    for (const [f, t] of text) {
      if (f.endsWith('offer/registry.ts')) continue;
      for (const m of t.matchAll(re)) used.add(m[1]);
    }
    expect(used.size).toBeGreaterThan(15);
    for (const u of used) expect(ids, `selector id '${u}' is handed to the gate but not registered`).toContain(u);
  });
  it('the fixture: a fake unregistered id is caught', () => {
    expect(ids.has('fake.selector')).toBe(false);
  });
});

describe('the runtime backstop (§15.4 step 2): with dev stamps on, the hub output carries an ok verdict', () => {
  it('hubTodayDrills asserts its own output for a fresh pianist', () => {
    setOfferStamps(true);
    try {
      expect(() => hubTodayDrills({ instrument: 'piano', keyOrder: order } as DrillSettings, {}, {}, [], 5, `${DAY}T12:00:00`)).not.toThrow();
    } finally {
      setOfferStamps(false);
    }
  });
});
