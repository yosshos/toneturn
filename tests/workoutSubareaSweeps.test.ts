// SPEC-WORKOUT-SUBAREA §5 sweeps on the one selector (select.ts): unitNeed / pickUnits (§4.1, §4.2), leadRotate (§4.5),
// one selector for the workout and the key session (§4.10, S8), and the two ratchets of §8: no style-focus reference
// (S9) and no hard-coded id in the planning files (test 4). The units come from the shared fake registry
// (tests/levelTest/fakeCatalogue.ts) — a content change moves no assertion here.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fakeCatalogue, fakeUnit } from './levelTest/fakeCatalogue';
import { leadRotate, pickUnits, SUB_MIN_BLOCK, unitNeed, type UnitCand } from '../src/engine/drills/select';
import '../src/engine/topics';
import { daPlan } from '../src/ui/dailyPlan';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';

/** A learner over the fake registry's units: each unit's level, its area's next level, its clean share. */
type Learner = Record<string, { level: number; next: number; clean: number }>;

function unitsOf(units: { key: string }[], L: Learner, visits: Record<string, number>, recent: Set<string>, since: Record<string, number>): UnitCand[] {
  return units.map((u) => ({ id: u.key, level: L[u.key]?.level ?? 0, next: L[u.key]?.next ?? 1, clean: L[u.key]?.clean ?? null, visits: visits[u.key] ?? 0, recent: recent.has(u.key), ...(since[u.key] !== undefined ? { since: since[u.key] } : {}) }));
}

/** `sessions` sessions of `minutes` each over the units; the window is `window` sessions. Returns visits per unit and
 *  per window. */
function run(units: { key: string }[], L: Learner, minutes: number, sessions: number, window = 5) {
  const total: Record<string, number> = {};
  const perWindow: Record<string, number>[] = [];
  let win: Record<string, number> = {};
  let recent = new Set<string>();
  const lastAt: Record<string, number> = {};
  const log: string[][] = [];
  for (let s = 0; s < sessions; s++) {
    if (s % window === 0) perWindow.push((win = {}));
    // the selector sees the visits of the last `window` sessions (a rolling window of sessions, never days)
    const rolling: Record<string, number> = {};
    for (const ids of log.slice(-window)) for (const id of ids) rolling[id] = (rolling[id] ?? 0) + 1;
    const since = Object.fromEntries(Object.entries(lastAt).map(([id, at]) => [id, s - at]));
    const pick = pickUnits(unitsOf(units, L, rolling, recent, since), minutes);
    log.push(pick.map((p) => p.id));
    for (const p of pick) lastAt[p.id] = s;
    expect(pick.reduce((n, p) => n + p.minutes, 0), `session ${s}`).toBeCloseTo(minutes, 6);
    for (const p of pick) {
      win[p.id] = (win[p.id] ?? 0) + 1;
      total[p.id] = (total[p.id] ?? 0) + 1;
    }
    recent = new Set(pick.map((p) => p.id));
  }
  return { total, perWindow };
}

const evenLearner = (keys: string[], level = 3): Learner => Object.fromEntries(keys.map((k) => [k, { level, next: level + 1, clean: 0.7 }]));

describe('wo-fake-subarea (§5 test 2)', () => {
  it('a registered fake sub-area is visited at least once within a window at 20 min × 5 sessions', () => {
    const { units } = fakeCatalogue();
    const all = [...units, fakeUnit('fake-sub', 'tech', 9, { levels: [2, 3, 4] })];
    const L = evenLearner(all.map((u) => u.key));
    const { perWindow } = run(all, L, 20, 5);
    expect(perWindow[0]['fake-sub'] ?? 0).toBeGreaterThanOrEqual(1);
  });
});

describe('wo-weekly-coverage (§5 test 3)', () => {
  const { units } = fakeCatalogue();
  const keys = units.map((u) => u.key);
  for (const minutes of [5, 10, 20, 30, 45]) {
    it(`${minutes} min × 4 weeks: every unit visited in each window when capacity allows; otherwise every unit within two windows`, () => {
      const L = evenLearner(keys);
      const window = 5;
      const { perWindow } = run(units, L, minutes, 20, window);
      const capacity = window * Math.max(1, Math.floor(minutes / SUB_MIN_BLOCK));
      if (capacity >= keys.length) for (const w of perWindow) for (const k of keys) expect(w[k] ?? 0, `${k} in a window`).toBeGreaterThanOrEqual(1);
      else for (let i = 0; i + 1 < perWindow.length; i += 2) for (const k of keys) expect((perWindow[i][k] ?? 0) + (perWindow[i + 1][k] ?? 0), `${k} over two windows`).toBeGreaterThanOrEqual(1);
    });
  }
  it('the weakest unit is visited more than the strongest (20 min, 4 weeks)', () => {
    const L = evenLearner(keys);
    L.scales = { level: 1, next: 4, clean: 0.3 };
    L.chords = { level: 4, next: 4, clean: 0.95 };
    const { total } = run(units, L, 12, 20);
    expect(total.scales ?? 0).toBeGreaterThan(total.chords ?? 0);
  });
  it('two tracks: a track at Level 0 is not starved (its units are visited in each window)', () => {
    const v = [fakeUnit('v-a', 'tech', 0, { track: 'v' }), fakeUnit('v-b', 'harm', 1, { track: 'v' })];
    const o = [fakeUnit('o-a', 'tech', 2, { track: 'o' }), fakeUnit('o-b', 'harm', 3, { track: 'o' })];
    const L: Learner = { 'v-a': { level: 5, next: 6, clean: 0.9 }, 'v-b': { level: 5, next: 6, clean: 0.9 }, 'o-a': { level: 0, next: 1, clean: 0.4 }, 'o-b': { level: 0, next: 1, clean: 0.4 } };
    // §4.2 item 5: the minutes are split equally between the tracks; each track's share goes through pickUnits
    const vRun = run(v, L, 10, 10);
    const oRun = run(o, L, 10, 10);
    for (const w of oRun.perWindow) for (const u of o) expect(w[u.key] ?? 0).toBeGreaterThanOrEqual(1);
    for (const w of vRun.perWindow) for (const u of v) expect(w[u.key] ?? 0).toBeGreaterThanOrEqual(1);
  });
  it('the need: weak, owed, due and unlock raise it; a visit in the last session lowers it', () => {
    const base: UnitCand = { id: 'u', level: 2, next: 3, clean: 0.7, visits: 1 };
    expect(unitNeed({ ...base, level: 0 })).toBeGreaterThan(unitNeed(base));
    expect(unitNeed({ ...base, visits: 0 })).toBeGreaterThan(unitNeed(base));
    expect(unitNeed({ ...base, due: true })).toBeGreaterThan(unitNeed(base));
    expect(unitNeed({ ...base, unlock: true })).toBeGreaterThan(unitNeed(base));
    expect(unitNeed({ ...base, recent: true })).toBeLessThan(unitNeed(base));
    // a credit-only unit weighs half on its level gap
    expect(unitNeed({ ...base, level: 0, gates: false })).toBeLessThan(unitNeed({ ...base, level: 0 }));
  });
});

describe('wo-rotation (§5 test 5)', () => {
  it('14 sessions with ≥ 2 open units: no unit leads two sessions running (no tempo build, the gate open)', () => {
    const unitOf = (id: string) => id.split(':')[0];
    let last: string | null = null;
    for (let s = 0; s < 14; s++) {
      // the same need order every session (the hardest case): A's item first
      const set = ['A:1', 'A:2', 'B:1', 'C:1'];
      const r = leadRotate(set, set, { first: last === null, sameAsLast: (id) => last !== null && unitOf(id) === last });
      expect(r.lead).not.toBeNull();
      if (last !== null) expect(unitOf(r.lead!), `session ${s}`).not.toBe(last);
      expect([...r.set].sort()).toEqual([...set].sort());
      last = unitOf(r.lead!);
    }
  });
  it('the exceptions: a tempo build mid-way leads again; with nothing else open the gate keeps it', () => {
    const same = (id: string) => id.startsWith('A');
    expect(leadRotate(['A:1', 'B:1'], ['A:1', 'B:1'], { sameAsLast: same, tempoBuild: (id) => id === 'A:1' })).toMatchObject({ lead: 'A:1', why: 'tempo' });
    expect(leadRotate(['A:1', 'A:2'], ['A:1', 'A:2'], { sameAsLast: same })).toMatchObject({ lead: 'A:1', why: 'gate' });
    // an alternative outside the set (by need) takes the lead
    expect(leadRotate(['A:1', 'A:2'], ['A:1', 'A:2', 'C:1'], { sameAsLast: same })).toMatchObject({ lead: 'C:1', why: 'rotated' });
    // the head (a key's scale before it is known) stays first and never leads
    expect(leadRotate(['S', 'A:1', 'B:1'], ['S', 'A:1', 'B:1'], { head: ['S'], sameAsLast: same })).toMatchObject({ set: ['S', 'B:1', 'A:1'], lead: 'B:1' });
  });
});

const read = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.tsx?$/.test(n)) out.push(p);
  }
  return out;
}

describe('wo-one-selector (§5 S8)', () => {
  // (keyMatrix's needOf is a cell's state — its need class, share and last day — not a score; streak.ts's is unrelated)
  const SCORERS = ['pickSet', 'pickBudget', 'nextVisit', 'leadRotate', 'pickUnits', 'unitNeed', 'confirmCarriers'];
  it('the scoring functions are defined in select.ts only', () => {
    for (const f of walk(join(__dirname, '..', 'src'))) {
      if (f.replace(/\\/g, '/').endsWith('engine/drills/select.ts')) continue;
      const s = readFileSync(f, 'utf8');
      for (const n of SCORERS) expect(s, `${f}: ${n}`).not.toMatch(new RegExp(`(export )?function ${n}\\b(?!\\w)`));
    }
  });
  it('the workout and the key session call the one selector', () => {
    expect(read('src/engine/dailyAllocation.ts')).toMatch(/import \{[^}]*\bpickBudget\b[^}]*\} from '\.\/drills\/select'/);
    // §4.10: units first (pickUnits), then items (pickBudget / pickSet), in both modules
    expect(read('src/engine/dailyAllocation.ts')).toMatch(/pickUnits\(/);
    expect(read('src/engine/drills/keyCoach.ts')).toMatch(/pickUnits\(/);
    const kc = read('src/engine/drills/keyCoach.ts');
    expect(kc).toMatch(/import \{[^}]*\bpickSet\b[^}]*\} from '\.\/select'/);
    expect(kc).toMatch(/import \{[^}]*\bleadRotate as rotateLead\b[^}]*\} from '\.\/select'/);
    // keyCoach's own lead rotation is an adapter over select.ts (no unit comparison of its own)
    expect(kc).toMatch(/rotateLead\(/);
  });
});

/** §8 ratchets: the allowlists start at today's counts and only shrink (spec §5 test 4, S9). Lower a count when a
 *  deletion lands; never raise one. */
describe('wo-no-style (§5 S9) and wo-no-literals (§5 test 4): ratchets', () => {
  it('style-focus references outside the style taster only shrink', () => {
    // (the quoted 'emphasis' is the expression slot — accent, balance — not the style focus)
    const pat = /\b(focusOf|styleGroupOf|jazzFirst|StyleGroup)\b|(?<!['"])\bemphasis\b(?!['"])/g;
    // §8 (first bullet landed): 0 outside these files, each with its reason; a file's count only shrinks
    const allow: Record<string, number> = {
      // the §6 migration to tracks (legacyFocus reads the old piano `emphasis` — the owner's third account still maps
      // through it, tests/tracks.test.ts —) and the style taster's exposure service (SPEC-STYLE-FOCUS §9, which writes
      // the focus: its own reads)
      'src/engine/styleFocus.ts': 12,
      // the tracks registry's reader (trackRecord.ts): tracksOf's one §6 migration read of the focus, and the ONE read
      // of it for the tier weights of a course without tracks (guitar, bass, drums, voice, ear: focusTiers; the style
      // taster writes that focus). A course with tracks reads the track record alone. Was 16 across styleFocus.ts (three
      // separate reads in styleWeight, offeredWeights and weightedFocus), now 15
      'src/engine/trackRecord.ts': 3,
    };
    const root = join(__dirname, '..');
    for (const f of walk(join(root, 'src'))) {
      if (f.endsWith('StyleTaster.tsx')) continue;
      const rel = f.slice(root.length + 1).replace(/\\/g, '/');
      expect((readFileSync(f, 'utf8').match(pat) ?? []).length, rel).toBeLessThanOrEqual(allow[rel] ?? 0);
    }
  });
  it('S9: a one-track classical pianist\'s daily plan has no jazz-only (O) unit: no Comping, no Improvisation', () => {
    const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
    for (const report of ['new', 'bit', 'well'] as const)
      for (const T of [15, 30, 60]) {
        const s = { courseStart: { keys: { report } }, drillStart: {}, courseTracks: { keys: { tracks: ['classical'], electives: [] } } } as unknown as Settings;
        const p = daPlan({ s, ds: { instrument: 'piano', keyOrder: 'fifths-up' } as never, items: {}, course: 'keys', day: '2026-12-18', T, reviewsDue: 0, view, midi: true, input: true, cover: {} });
        expect(p, `${report} ${T}`).toBeTruthy();
        const areas = [...p!.axes, ...p!.waiting];
        expect(areas, `${report} ${T}`).not.toContain('comping');
        expect(areas, `${report} ${T}`).not.toContain('improv');
        expect(p!.blocks.some((b) => b.target.kind === 'improv' && b.target.mode === 'improv'), `${report} ${T}`).toBe(false);
      }
  });
  it('family, area and sub-area id literals in the planning files only shrink', () => {
    const lit = /['"](k-[a-z][\w-]*|control|scales|arpeggios|technique|harmony|comping|solo|lines|touch|time|reading|ear|tech|harm|comp)['"]/g;
    // dailyPlan.ts 14 → 15 (2026-12-20): the Ear source's offer item kind ('ear', the gate's item type, not a course or area id)
    const allow: Record<string, number> = { 'src/ui/dailyPlan.ts': 15, 'src/engine/dailyAllocation.ts': 18, 'src/engine/drills/select.ts': 0 };
    for (const [p, max] of Object.entries(allow)) expect((read(p).match(lit) ?? []).length, p).toBeLessThanOrEqual(max);
  });
});

describe('wo-fixture-move (§5 test 1) on the real catalogue: a step\'s level is data', () => {
  it('in every piano sub-area with content at L3 and L5: a step at L3 is offered to a learner at 3; moved to L5 it is not, and is at 4 and 5', async () => {
    const { SUB_AREAS } = await import('../src/engine/subAreas');
    const { contentLevelsOf, subWindow } = await import('../src/engine/practice/subGate');
    const { stepsOfSub } = await import('../src/engine/subAreaLevels');
    const inWin = (sub: Parameters<typeof subWindow>[0], gate: number, level: number) => {
      const w = subWindow(sub, gate);
      return !!w && level >= w.lo && level <= w.hi;
    };
    let checked = 0;
    for (const s of SUB_AREAS) {
      const lv = contentLevelsOf(s.id);
      if (!lv.includes(3) || !lv.includes(4) || !lv.includes(5) || !stepsOfSub(s.id, 3).length) continue;
      checked++;
      // the step X at L3: offered at 3
      expect(inWin(s.id, 3, 3), `${s.id} X at L3, learner 3`).toBe(true);
      // X moved to L5 (data only): no longer offered at 3, offered at 4 and 5
      expect(inWin(s.id, 3, 5), `${s.id} X at L5, learner 3`).toBe(false);
      expect(inWin(s.id, 4, 5), `${s.id} X at L5, learner 4`).toBe(true);
      expect(inWin(s.id, 5, 5), `${s.id} X at L5, learner 5`).toBe(true);
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe('W1 warm-up (SPEC-WARMUP §5): no warm block in any recorded daily plan', () => {
  it('the daily-plan goldens hold no da-warm block and no warm target', () => {
    const g = JSON.parse(read('tests/fixtures/daGolden.json')) as { plans: string[] };
    for (const p of g.plans) {
      const plan = JSON.parse(p) as { blocks: { id: string; target: { warm?: boolean } }[] };
      expect(plan.blocks.some((b) => b.id === 'da-warm' || b.target.warm)).toBe(false);
    }
  });
});

describe('wo-cold (§5 test 6): sessions under 2 h apart are one session', () => {
  it('takes 1 h 59 apart share a session and the second is not a retention visit; 2 h apart make two', async () => {
    const { sameSession, sessionsOf, isCold, COLD_GAP_H } = await import('../src/engine/measureSession');
    const t0 = Date.parse('2026-12-18T08:00:00Z');
    const h = 3_600_000;
    expect(COLD_GAP_H).toBe(2);
    expect(sameSession(t0, t0 + 2 * h - 60_000)).toBe(true);
    expect(isCold(t0, t0 + 2 * h - 60_000)).toBe(false);
    expect(sameSession(t0, t0 + 2 * h)).toBe(false);
    expect(isCold(t0, t0 + 2 * h)).toBe(true);
    // a session crossing midnight stays one session (sessions, not days)
    expect(sessionsOf([{ at: '2026-12-18T23:30:00Z' }, { at: '2026-12-19T00:40:00Z' }])).toHaveLength(1);
    expect(sessionsOf([{ at: t0 }, { at: t0 + h }, { at: t0 + 4 * h }])).toHaveLength(2);
  });
  it('no new owed credit: a second workout under 2 h later joins the same session of the coverage window; 2 h later is a new visit', async () => {
    const { noteCover, sessionCover } = await import('../src/engine/dailyAllocation');
    let log = noteCover({}, 'keys', '2026-12-18T08:00', ['technique', 'harmony']);
    log = noteCover(log, 'keys', '2026-12-18T09:30', ['technique']);
    expect(sessionCover(log, 'keys', '2026-12-19', 7).done.technique).toBe(1);
    // and while it lasts it is this session, not a past one (the plan's own session is never credited)
    expect(sessionCover(log, 'keys', '2026-12-18', 7, '2026-12-18T09:45').done.technique ?? 0).toBe(0);
    log = noteCover(log, 'keys', '2026-12-18T11:30', ['technique']);
    expect(sessionCover(log, 'keys', '2026-12-19', 7).done.technique).toBe(2);
    expect(Object.keys(log.keys!)).toHaveLength(2);
  });
});
