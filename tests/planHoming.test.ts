// 0.151.1 (coordinator): every block of the new daily workout picks only items homed in its own area (SM §3 family
// axis, §3.6 LEVEL_HOME, the 3rds refinement), an area with nothing allowed is dropped, and no exercise or family
// appears in two blocks of one session — for generated piano, guitar and bass learners. SKILLS-FIX K2: daHome.ts is
// deleted; a cell's home is the area map's (`cellAxis` → areaMap.areaOf), so these were daHome.test.ts.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyMatrix, cellKey, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { cellAxis, cellFam, daPlan } from '../src/ui/dailyPlan';
import { matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import { drillStartOf } from '../src/storage/drillStarts';
import { harmonyNeedsOf } from '../src/engine/offer/needsEdges';

const DAY = '2026-11-30';
const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const WARM: Record<string, string[]> = { keys: ['harmony', 'comping'], guitar: ['harmony', 'comping'], bass: ['lines', 'time'] };
const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const closeLevel = (l: LevelDef, items: Record<string, ItemState>) => {
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, 'fifths-up')) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  });
};

const lv = (inst: 'piano' | 'guitar' | 'bass', id: string): LevelDef => families(inst).flatMap((f) => f.levels).find((l) => l.id === id)!;
const home = (course: 'keys' | 'guitar' | 'bass', inst: 'piano' | 'guitar' | 'bass', id: string, block = 'A') => cellAxis(course, { block, rung: id, level: lv(inst, id), root: 0, group: 'major' } as unknown as MatrixCell);

describe('homing (the area map through cellAxis)', () => {
  it('SM §3 families, LEVEL_HOME moves, and scales in 3rds as technique', () => {
    expect(home('keys', 'piano', 'k-sharm-4')).toBe('technique');
    expect(home('keys', 'piano', 'k-sharm-7')).toBe('technique'); // owner 2026-12-23: arpeggiated triads are Technique
    expect(home('keys', 'piano', 'k-sharm-9')).toBe('harmony');
    expect(home('keys', 'piano', 'k-cadlib-27')).toBe('harmony');
    expect(home('keys', 'piano', 'voicings-11')).toBe('comping');
    expect(home('keys', 'piano', 'harris-9')).toBe('harmony');
    expect(home('keys', 'piano', 'k-reharm-7')).toBe('solo'); // SM §3.6 → k-tex: Solo piano (DA §3.3's own area now)
    expect(home('keys', 'piano', 'k-keylick-3')).toBe('improv'); // 2026-12-23: Vocabulary asks for the approach licks, so the plan offers them
    expect(home('keys', 'piano', 'k-sharm-8', 'R')).toBeNull(); // hear-and-continue: derivable (rule 8)
    expect(home('keys', 'piano', 'control-3')).toBe('touch');
    expect(home('guitar', 'guitar', 'g-scales-3')).toBe('technique');
    expect(home('guitar', 'guitar', 'g-meter-2')).toBe('time'); // guitar Rhythm & groove split (rule 4)
    expect(home('guitar', 'guitar', 'g-rhythm-3')).toBe('comping');
    expect(home('guitar', 'guitar', 'g-cmel-2')).toBe('chordmelody');
    expect(home('bass', 'bass', 'b-scale-2')).toBe('technique');
    expect(home('bass', 'bass', 'b-walk-2')).toBe('lines');
    expect(home('bass', 'bass', 'b-pocket-2')).toBe('time');
    // the 0.151.0 screenshot: "C♯ harmonic minor: in 3rds, broken" (k-sharm-3 / -4) was a Harmony pick
    for (const id of ['k-sharm-3', 'k-sharm-4']) expect(home('keys', 'piano', id), id).toBe('technique');
  });
});

describe('every block picks only items homed in its area; nothing twice in a session', () => {
  for (const [course, inst] of [['keys', 'piano'], ['guitar', 'guitar'], ['bass', 'bass']] as const)
    it(`${course}: 12 generated learners`, () => {
      const fams = families(inst);
      for (let i = 0; i < 12; i++) {
        const r = rng(7000 + i + (course === 'guitar' ? 100 : course === 'bass' ? 200 : 0));
        const report = (['new', 'bit', 'well'] as const)[Math.floor(r() * 3)];
        const main = (['jazz', 'pop', 'classical'] as const)[Math.floor(r() * 3)];
        const s = { courseStart: { [course]: { report } }, drillStart: {}, styleFocus: { [course]: { main, also: [] } } } as unknown as Settings;
        const ds = { instrument: inst, keyOrder: 'fifths-up' } as never;
        const items: Record<string, ItemState> = {};
        const tier0 = matrixTierOf(s, ds, {}, {});
        const pool = keyMatrix(fams, tier0, {}, { day: DAY, instrument: inst, jazz: inJazz(s, course), tracks: planRecordOf(s, course) });
        for (const c of pool) if (r() < 0.04) closeLevel(c.level, items);
        const T = [15, 20, 30, 45, 60][Math.floor(r() * 5)];
        const p = daPlan({ s, ds, items, course, day: DAY, T, reviewsDue: Math.floor(r() * 6), view, midi: true, input: true, cover: {} });
        expect(p, `${course} #${i}`).toBeTruthy();
        expect(p!.blocks.reduce((n, b) => n + b.minutes, 0)).toBe(T);
        const tier = matrixTierOf(s, ds, items, {});
        // (B3: the same matrix daPlan reads — on the piano gated per sub-area, keyMatrix opts.gates)
        const gates = pianoGatesOf(s, ds, items, drillStartOf(null, s));
        const cells = new Map<string, MatrixCell>(keyMatrix(fams, tier, items, { day: DAY, instrument: inst, jazz: inJazz(s, course), tracks: planRecordOf(s, course), ...(gates ? { gates } : {}) }).map((c) => [cellKey(c), c]));
        const famBlock = new Map<string, string>();
        const rungBlock = new Map<string, string>();
        for (const b of p!.blocks) {
          const t = b.target;
          const ks = t.kind === 'rung' || t.kind === 'rubato' ? (t.cells ?? []) : [];
          for (const k of ks) {
            const c = cells.get(k);
            expect(c, `${course} #${i} ${b.id} ${k}`).toBeTruthy();
            const home = cellAxis(course, c!);
            if (t.kind === 'rung') expect(home, `${course} #${i} ${b.id}: ${c!.rung}`).toBe(t.axis);
            else expect(WARM[course], `${course} #${i} warm-up: ${c!.rung}`).toContain(home);
            const f = cellFam(c!);
            expect(famBlock.get(f) ?? b.id, `${course} #${i} family ${f} in ${famBlock.get(f)} and ${b.id}`).toBe(b.id);
            expect(rungBlock.get(c!.rung) ?? b.id, `${course} #${i} exercise ${c!.rung} twice`).toBe(b.id);
            famBlock.set(f, b.id);
            rungBlock.set(c!.rung, b.id);
          }
        }
      }
    }, 120000);
});

describe('Comping on a jazz-focus pianist (the chain runs over the matrix\'s own levels)', () => {
  const s = { courseStart: { keys: { report: 'well' } }, drillStart: { scales: 8 }, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings;
  const plan = (items: Record<string, ItemState>) => daPlan({ s, ds: { instrument: 'piano', keyOrder: 'fifths-up' } as never, items, course: 'keys', day: DAY, T: 45, reviewsDue: 2, view, midi: true, input: true, cover: {} })!;
  const compOf = (p: ReturnType<typeof plan>) => p.blocks.find((b) => b.target.kind === 'rung' && b.target.axis === 'comping');
  const checks = (p: ReturnType<typeof plan>) => {
    const harm = p.blocks.find((b) => b.target.kind === 'rung' && b.target.axis === 'harmony');
    for (const k of (harm?.target as { cells?: string[] } | undefined)?.cells ?? []) expect(k).not.toMatch(/:k-sharm-[1-6]$/);
    const tech = p.blocks.find((b) => b.target.kind === 'rung' && b.target.axis === 'technique');
    // below the placed start only as a quick confirmation take of a step no take has played (SPEC-LEVEL-TEST-ADAPTIVE §6.6)
    const conf = (tech?.target as { confirm?: string[] } | undefined)?.confirm ?? [];
    for (const k of (tech?.target as { cells?: string[] } | undefined)?.cells ?? []) if (!conf.includes(k)) expect(k).not.toMatch(/:scales-[1-7]$/);
    expect(conf.length).toBeLessThanOrEqual(2);
  };
  it('a fresh pianist: the Comping steps wait for their Harmony steps (SPEC-LH-FOUNDATIONS v0.2 §7, 2026-12-18), so no Comping block yet; Harmony never a scale drill', () => {
    const p = plan({});
    expect(compOf(p), p.blocks.map((b) => b.id).join(',')).toBeUndefined();
    checks(p);
  });
  it('a measured tier-5 jazz pianist with the Harmony steps met gets a Comping block, and it is jazz comping (k-comp); the Harmony steps their rungs name being met opens no wrong area', () => {
    const items: Record<string, ItemState> = {};
    // a measured technique tier 5 (the core scales and arpeggios closed): k-comp-17 / 18 are Comping L5 (SPEC-LH-FOUNDATIONS §13.3 F-B2),
    // so the daily plan's ceiling (the matrix tier, no stretch) offers them from tier 5, never at the 'well' self-report's tier 4
    for (const f of ['scales', 'arpeggios']) for (const l of families('piano').find((x) => x.id === f)!.levels) closeLevel(l, items);
    for (const id of ['k-comp-17', 'k-comp-18']) for (const h of harmonyNeedsOf(id)) closeLevel(lv('piano', h), items);
    const p = plan(items);
    // the plan has a Comping block, and every cell of it is jazz comping
    expect(compOf(p), p.blocks.map((b) => b.id).join(',')).toBeDefined();
    for (const k of (compOf(p)?.target as { cells?: string[] } | undefined)?.cells ?? []) expect(k).toMatch(/:k-comp-\d+$/);
    checks(p);
  });
});
