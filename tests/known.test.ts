// SPEC-CONTENT-PREREQ v0.4 §10 tests 1–3, 5 (stage A): the one "learned" engine (src/engine/known.ts) and its readers —
// the rule picker's `from` test, the texture rules' acquired by sessions, the lick pool (clean, not "played at all"),
// EAR_PREREQ and the 'needs' edges with placement; the instrument seam's smoke test on a second profile (guitar).

import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GUITAR_PROFILE, IMPROV_TEST, known, knownLearner, lickChoices, lickTierOf, MODE_PARENT, parentScaleOf, PIANO_PROFILE, QUICK_CHECK_TAKES, stageAcquired } from '../src/engine/known';
import { registerKnownLevels, type KnownLevels } from '../src/engine/knownLevels';
import { closedRulesFor, constraintsFor, CONSTRAINTS } from '../src/engine/drills/variationAxes';
import { varyAcquired } from '../src/engine/drills/variation';
import { families } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { newItem } from '../src/engine/drills/ladder';
import { LICKS, lineLicks } from '../src/engine/licks';
import { lickPool, vocabPool } from '../src/engine/vocab';
import { earPrereqMet } from '../src/engine/practice/freshSlot';
import { closedSteps } from '../src/engine/needs';
import { keySet } from '../src/engine/practice/keySets';
import { STEP_SUB } from '../src/engine/subAreas';
import { contentTier } from '../src/engine/contentTier';
import { COLD_GAP_MS } from '../src/engine/measureSession';
import type { DrillSpec, ItemState } from '../src/engine/drills/types';

const lv = (placed: KnownLevels['placed'] = {}, practice: KnownLevels['practice'] = {}): KnownLevels => ({ placed, practice });
const st = (itemId: string, family: string, key: number, x: Partial<ItemState> = {}): ItemState => ({ itemId, family, key, hands: 'R', cleanBpm: 0, goalBpm: 0, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: '2026-12-01T10:00:00Z', history: [], ...x }) as ItemState;
const cleanItemOf = (inst: 'piano' | 'guitar', stepId: string): ItemState => {
  const l = families(inst).flatMap((f) => f.levels).find((x) => x.id === stepId)!;
  const d = generate({ ...(l.specs[0] as unknown as DrillSpec), key: 0 });
  return { ...newItem(d), takes: 3, cleanBpm: 80, history: [{ at: '2026-12-01T10:00:00Z', bpm: 80, cv: 0.05 }] };
};

afterEach(() => registerKnownLevels(null));

describe('known: sources in order (test 1)', () => {
  it('placed > practice > take; a placed L7 lines learner knows every rule with from ≤ 7; an L1 learner does not', () => {
    const l7 = knownLearner({}, lv({ lines: 7 }, { lines: 3 }));
    for (const c of CONSTRAINTS) expect(known({ kind: 'rule', id: c.id }, l7).known, c.id).toBe(c.from <= 7);
    expect(known({ kind: 'rule', id: 'thirds' }, l7).by).toBe('placed');
    const p3 = knownLearner({}, lv({}, { lines: 3 }));
    expect(known({ kind: 'rule', id: 'thirds' }, p3).by).toBe('practice');
    const l1 = knownLearner({}, lv({ lines: 1 }));
    const alt = known({ kind: 'rule', id: 'alt-all' }, l1);
    expect(alt.known).toBe(false);
    expect(alt.opensAt).toBe(5);
    expect(alt.test).toEqual(IMPROV_TEST);
    // 3. take: open on the stage by its level, never pre-checked
    expect(known({ kind: 'rule', id: 'alt-all', stage: 5 }, l1).by).toBe('take');
  });
  it('a rule met on a take (its :con- item clean) is known by practice', () => {
    const items = { 'k-istage:x:0:R:con-dyad-4ths': st('k-istage:x:0:R:con-dyad-4ths', 'k-istage', 0, { cleanBpm: 100 }) };
    expect(known({ kind: 'rule', id: 'dyad-4ths' }, knownLearner(items)).by).toBe('practice');
    expect(known({ kind: 'rule', id: 'dyad-mixed' }, knownLearner(items)).known).toBe(false);
  });
  it('a lower retake closes again (the latest result is read, never the max)', () => {
    expect(known({ kind: 'rule', id: 'block-7ths' }, knownLearner({}, lv({ lines: 7 }))).known).toBe(true);
    expect(known({ kind: 'rule', id: 'block-7ths' }, knownLearner({}, lv({ lines: 4 }))).known).toBe(false);
  });
  it('own licks, line licks and approach cells resolve', () => {
    const own = { ...LICKS[0], id: 'own-1', own: true };
    const l = knownLearner({}, null, { own: [own] });
    expect(known({ kind: 'lick', id: 'own-1' }, l).by).toBe('own');
    const line = lineLicks()[0];
    const ids = [...(line.src ? [line.src.item.replace('{k}', '0')] : [])];
    expect(ids.length).toBe(1);
    const items = { [ids[0]]: st(ids[0], line.src!.item.split(':')[0], 0, { cleanBpm: 90 }) };
    expect(known({ kind: 'lick', id: line.id }, knownLearner(items)).by).toBe('practice');
    const cell = { 'k-keylick:kl-1-x:0:R': st('k-keylick:kl-1-x:0:R', 'k-keylick', 0, { cleanBpm: 90 }) };
    expect(known({ kind: 'lick', id: 'ap-1' }, knownLearner(cell)).by).toBe('practice');
    expect(lickTierOf('ap-1')).toBe(contentTier('k-keylick-1'));
  });
  it('steps: placement and practice level count, then a clean take', () => {
    const id = 'k-ear-24';
    const sub = STEP_SUB[id];
    const t = contentTier(id)!;
    expect(known({ kind: 'step', id }, knownLearner({}, lv({ [sub]: t }))).by).toBe('placed');
    expect(known({ kind: 'step', id }, knownLearner({}, lv({}, { [sub]: t }))).by).toBe('practice');
    const closed = known({ kind: 'step', id }, knownLearner({}, lv({ [sub]: t - 1 })));
    expect(closed).toMatchObject({ known: false, opensAt: t });
    expect(closed.test).toBeUndefined();
  });
  it('a placed scales level opens @scale only in keys of its key set (per call key, never any key)', () => {
    const L = 1;
    const inSet = keySet('scales', L, 'major');
    const out = [...Array(12).keys()].find((k) => !inSet.includes(k))!;
    const l = knownLearner({}, lv({ scales: L }));
    expect(known({ kind: 'scale', root: inSet[0], minor: false }, l).by).toBe('placed');
    expect(known({ kind: 'scale', root: out, minor: false }, l).known).toBe(false);
    // EAR_PREREQ reads the same rule: the melody step placed, the scale per key
    const levels = lv({ scales: L, [STEP_SUB['k-ear-24']]: 8 });
    expect(earPrereqMet('k-ear-30', inSet[0], false, {}, levels)).toBe(true);
    expect(earPrereqMet('k-ear-30', out, false, {}, levels)).toBe(false);
    expect(earPrereqMet('k-ear-31', out, false, {}, lv({ [STEP_SUB['k-ear-30']]: 8 }))).toBe(true);
  });
  it('a known parent scale makes its modes known (Q-M1): Phrygian dominant from harmonic minor, Locrian ♮2 from melodic minor', () => {
    expect(parentScaleOf('phrygian-dominant', 7)).toEqual({ root: 0, minor: true });
    expect(parentScaleOf('locrian-nat2', 9)).toEqual({ root: 0, minor: true });
    expect(parentScaleOf('dorian', 2)).toEqual({ root: 0, minor: false });
    expect(parentScaleOf('altered', 11)).toEqual({ root: 0, minor: true });
    expect(Object.keys(MODE_PARENT).length).toBe(20);
    const items = { 'scales:x:0:R:m': st('scales:x:0:R:m', 'scales', 0, { acq: { takes: 2, day: '2026-12-01' } }) };
    const l = knownLearner(items);
    expect(known({ kind: 'scale', root: 7, minor: false, mode: 'phrygian-dominant' }, l).known).toBe(true);
    expect(known({ kind: 'scale', root: 9, minor: false, mode: 'locrian-nat2' }, l).known).toBe(true);
    expect(known({ kind: 'scale', root: 8, minor: false, mode: 'phrygian-dominant' }, l).known).toBe(false);
  });
});

describe('acquired by sessions, not days (test 2)', () => {
  const now = Date.parse('2026-12-21T20:00:00Z');
  const at = (ms: number) => new Date(now - ms).toISOString();
  it('a clean take 2 h earlier (another session) acquires; 1 h earlier (this session) does not', () => {
    const two = st('k-istage:a:0:R', 'k-istage', 0, { history: [{ at: at(COLD_GAP_MS), bpm: 100, cv: 0 }], last: at(COLD_GAP_MS) });
    const one = st('k-istage:a:0:R', 'k-istage', 0, { history: [{ at: at(COLD_GAP_MS / 2), bpm: 100, cv: 0 }], last: at(COLD_GAP_MS / 2) });
    expect(varyAcquired(two, 0, now)).toBe(true);
    expect(varyAcquired(one, 0, now)).toBe(false);
    expect(varyAcquired(one, 2, now)).toBe(true);
    // a long session past midnight stays one session: a clean take 3 h ago with takes every 30 min since does not count
    const chain = st('k-istage:a:0:R', 'k-istage', 0, { history: [{ at: at(3 * 3_600_000), bpm: 100, cv: 0 }], takeLog: [1, 2, 3, 4, 5, 6].map((h) => ({ at: at(h * 1_800_000) })), last: at(1_800_000) });
    expect(varyAcquired(chain, 0, now)).toBe(false);
  });
  it('a stage at or below the known level of its sub-area is acquired (placement), the plain item unplayed', () => {
    expect(stageAcquired({}, 'k-istage:x', { code: '2a', level: 2 }, knownLearner({}, lv({ lines: 7 })), now)).toBe(true);
    expect(stageAcquired({}, 'k-istage:x', { code: '2a', level: 2 }, knownLearner({}, lv({ lines: 1 })), now)).toBe(false);
  });
  it('no local day in the acquired rule', () => {
    for (const f of ['src/engine/known.ts', 'src/engine/drills/variation.ts']) expect(readFileSync(join(__dirname, '..', f), 'utf8')).not.toMatch(/localDayOf/);
  });
});

describe('the rule picker (test 3) and the closed group (A.4)', () => {
  const g2 = { level: 2, colour: [{}] };
  const o = { harris: false, licks: true, acquired: true };
  it('a placed L7 player on an L2 stage may pick alt-all; the engine rotation on that stage never draws it', () => {
    expect(constraintsFor(g2, { ...o, known: 7 }).map((c) => c.id)).toContain('alt-all');
    expect(constraintsFor(g2, o).map((c) => c.id)).not.toContain('alt-all');
    // the `to` end stays on the stage: block-triads ends at L5
    expect(constraintsFor({ level: 6 }, { ...o, known: 7 }).map((c) => c.id)).not.toContain('block-triads');
  });
  it('the closed group lists only rules closed by their level, next level first', () => {
    const closed = closedRulesFor({ level: 5, colour: [{}] }, o);
    expect(closed.length).toBeGreaterThan(0);
    expect(closed.every((c) => c.from > 5)).toBe(true);
    expect(closed[0].from).toBe(6);
    expect(closed.map((c) => c.id)).toEqual(expect.arrayContaining(['block-7ths', 'dyad-4ths', 'dyad-mixed']));
    expect(closedRulesFor({ level: 5, colour: [{}] }, { ...o, known: 8 })).toEqual([]);
    // a texture closed by `acquired` is not "closed by level"
    expect(closedRulesFor({ level: 5 }, { ...o, acquired: false }).some((c) => c.slot === 'texture')).toBe(false);
  });
});

describe('licks: one clean take, not "played at all" (A.3, test 5)', () => {
  const lick = LICKS[0];
  const id = `lick:${lick.id}:piano:0`;
  it('a take that was not clean never enters the pool; a clean free-time take (the quick check) does', () => {
    const tried = { [id]: st(id, 'licks', 0, { takes: 2 }) };
    expect(lickPool(tried, undefined).map((l) => l.id)).not.toContain(lick.id);
    const free = { [id]: st(id, 'licks', 0, { takes: 1, rubato: { free: 1, quarters: 0 } }) };
    expect(lickPool(free, undefined).map((l) => l.id)).toContain(lick.id);
    expect(vocabPool(free, undefined).map((l) => l.id)).toContain(lick.id);
    expect(QUICK_CHECK_TAKES).toBe(2);
  });
  it('no "takes > 0" left in the pool', () => {
    expect(readFileSync(join(__dirname, '..', 'src/engine/vocab.ts'), 'utf8')).not.toMatch(/takes > 0/);
  });
  it('the choices: mine, practised, then the library up to the known vocabulary level to learn', () => {
    const own = { ...LICKS[1], id: 'own-x', own: true };
    const items = { [id]: st(id, 'licks', 0, { cleanBpm: 100 }) };
    const l = knownLearner(items, null, { own: [own] });
    const pool = lickPool(items, { own: [own] });
    const ch = lickChoices(pool, LICKS, l, 2);
    expect(ch[0]).toMatchObject({ state: 'mine' });
    expect(ch.find((c) => c.lick.id === lick.id)?.state).toBe('practised');
    const learn = ch.filter((c) => c.state === 'learn');
    expect(learn.length).toBeGreaterThan(0);
    expect(learn.every((c) => c.lick.level <= 2)).toBe(true);
    expect(lickChoices(pool, LICKS, l, null).some((c) => c.state === 'learn')).toBe(false);
  });
});

describe("'needs' edges read placement (A.2; owner decision A reverses 'no edge is met by an area level')", () => {
  it('a Comping / Solo step closed by its Harmony step opens with the placed level of the Harmony sub-area', () => {
    const before = closedSteps({});
    const one = [...before].find(([, c]) => c.all.length === 1 && STEP_SUB[c.all[0]] && contentTier(c.all[0]) !== null);
    expect(one).toBeTruthy();
    const [step, c] = one!;
    const h = c.all[0];
    registerKnownLevels(() => lv({ [STEP_SUB[h]]: contentTier(h)! }));
    expect(closedSteps({}).has(step)).toBe(false);
    registerKnownLevels(() => lv({ [STEP_SUB[h]]: contentTier(h)! - 1 }));
    expect(closedSteps({}).has(step)).toBe(true);
  });
});

describe('the instrument seam: a second profile (owner standing rule 2026-12-21)', () => {
  it('guitar: a step of its catalogue known by its own clean take, its scale family acquired; no piano sub-area assumed', () => {
    const step = families('guitar').flatMap((f) => f.levels).find((x) => !x.id.startsWith('k-'))!;
    expect(GUITAR_PROFILE.stepLevel(step.id)).toBeNull();
    expect(known({ kind: 'step', id: step.id }, knownLearner({}, lv({ lines: 8 }), undefined, GUITAR_PROFILE)).known).toBe(false);
    const it0 = cleanItemOf('guitar', step.id);
    expect(known({ kind: 'step', id: step.id }, knownLearner({ [it0.itemId]: it0 }, null, undefined, GUITAR_PROFILE))).toEqual({ known: true, by: 'practice' });
    const sc = { 'g-scales:maj:2:R': st('g-scales:maj:2:R', 'g-scales', 2, { acq: { takes: 2, day: '2026-12-01' } }) };
    const lg = knownLearner(sc, lv({ scales: 8 }), undefined, GUITAR_PROFILE);
    expect(known({ kind: 'scale', root: 2, minor: false }, lg)).toEqual({ known: true, by: 'practice' });
    expect(known({ kind: 'scale', root: 4, minor: false }, lg).known).toBe(false);
    // the piano profile does not read the guitar's scale family
    expect(known({ kind: 'scale', root: 2, minor: false }, knownLearner(sc, null, undefined, PIANO_PROFILE)).known).toBe(false);
    // licks are shared: a clean guitar take of a library lick makes it known
    const gl = `lick:${LICKS[0].id}:guitar:0`;
    expect(known({ kind: 'lick', id: LICKS[0].id }, knownLearner({ [gl]: st(gl, 'licks', 0, { cleanBpm: 90 }) }, null, undefined, GUITAR_PROFILE)).known).toBe(true);
  });
});
