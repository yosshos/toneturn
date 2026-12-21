// SKILLS-FIX §1.5 / §1.11 (chunk K7, re-applied 2026-12-14): the round in every module through ONE wiring
// (src/ui/sessionRound.ts) and the one runner (roundRun.ts). rf-every-module, rf-later, rf-check-now-gate, the precedence
// rule (rule 5), the workout's da-round block, and a sweep: every module that starts a session asks the one gate. Also:
// Sight-reading / By ear play their salted fresh takes through the same host with no record (K6), a resumed run is no
// session start (RESUME_POLICY), a round take credits the day plan through recordTake (dayCredit).
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { RoundRecord } from '../src/engine/promotion';
import { courseAreas } from '../src/engine/progressView';
import type { RoundItem } from '../src/engine/roundPlan';
import { runStep, startRun, type LaterMark } from '../src/engine/roundRun';
import { checkNow, COACH_MODULES, endRowOf, endRowRound, MODULE_PRECEDENCE, planRound, type RoundModule, type RoundWorld } from '../src/ui/sessionRound';
import { daPlan } from '../src/ui/dailyPlan';
import { matchTake, type DayPlan } from '../src/engine/dayCredit';
import { roundTakeStep } from '../src/ui/RoundBrief';
import type { Drill } from '../src/engine/drills/types';
import { PIANO_ITEMS, roundStore } from './pmFixtures';

const MIN = 60_000;
const H = 60 * MIN;
const DAY = 24 * H;
const T0 = Date.parse('2026-11-26T10:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();
type DrillItem = Extract<RoundItem, { kind: 'drill' }>;

const metrics = (v: 'clean' | 'almost' | 'not', bpm: number): TakeMetrics =>
  ({ verdict: v, bpm, nps: (bpm * 4) / 60, accuracy: v === 'clean' ? 1 : 0.7, wrong: v === 'clean' ? 0 : 4, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;

function world(o: { items?: Record<string, ItemState>; recs?: RoundRecord[]; later?: LaterMark[]; now?: number; minutes?: number } = {}): RoundWorld {
  const items = o.items ?? PIANO_ITEMS;
  const now = o.now ?? T0;
  const recs = o.recs ?? [];
  return { course: 'keys', rows: courseAreas('keys', { items, axis: roundStore(recs), now }), records: recs, items, later: o.later ?? [], now, deviceId: 'dev', route: {}, minutes: o.minutes ?? 20 };
}

/** A Technique take (not a round take) at `at`: the area was worked this session. */
function workTechnique(items: Record<string, ItemState>, at: number): Record<string, ItemState> {
  const id = Object.keys(items).find((k) => /^scales/.test(String(items[k].family)))!;
  const st = items[id];
  return { ...items, [id]: applyDrillTake(items, st, metrics('clean', st.targetBpm ?? 60), st.targetBpm ?? 60, iso(at), DEFAULT_DRILL_SETTINGS, { targetBpm: st.targetBpm }).state };
}

/** A clean take of every item at `at`: nothing is cold for 2 h. */
function workAll(items: Record<string, ItemState>, at: number): Record<string, ItemState> {
  let out = items;
  for (const id of Object.keys(items)) {
    const st = out[id];
    out = { ...out, [id]: applyDrillTake(out, st, metrics('clean', st.targetBpm ?? 60), st.targetBpm ?? 60, iso(at), DEFAULT_DRILL_SETTINGS, { targetBpm: st.targetBpm }).state };
  }
  return out;
}

const ids = (items: RoundItem[]) => items.map((x) => (x as DrillItem).exerciseId);

describe('rf-every-module (§1.5 rule 1): the same state opens the same round, through roundRun, in every coach-picked module', () => {
  it('the workout, By key, By topic, licks, Encore and the path serve one round with one take sequence', () => {
    const w = world();
    const first = planRound(w, 'workout');
    expect(first, 'the fixture serves a Technique round').not.toBeNull();
    for (const m of COACH_MODULES) {
      const c = planRound(w, m)!;
      expect(c, m).not.toBeNull();
      expect([c.area, c.t, c.kind], m).toEqual([first!.area, first!.t, first!.kind]);
      expect(ids(c.items), m).toEqual(ids(first!.items));
      // owner 2026-12-20: before any take of the session the round is folded in as its first takes — no brief, it runs
      expect(c.folded, m).toBe(true);
      const run = startRun(c, { deviceId: 'dev', items: w.items, now: w.now });
      expect(run.phase, m).toBe('running');
      expect(['warm', 'take'], m).toContain(runStep(run).kind);
    }
  });
  it('mid-session (owner 2026-12-20: the same session counts) the round is offered with its brief, the same in every module', () => {
    const items = workTechnique(PIANO_ITEMS, T0 - 10 * MIN);
    const w = world({ items });
    const first = planRound(w, 'workout')!;
    expect(first.folded).toBeUndefined();
    for (const m of COACH_MODULES) {
      const c = planRound(w, m)!;
      expect(ids(c.items), m).toEqual(ids(first.items));
      expect(runStep(startRun(c, { deviceId: 'dev', items: w.items, now: w.now })), m).toMatchObject({ kind: 'brief', line: 'roundBriefCold' });
    }
  });
  it('never before an assignment, a level test, a game, a piece run or a live Encore performance (rule 5)', () => {
    const w = world();
    for (const m of Object.keys(MODULE_PRECEDENCE) as RoundModule[]) expect(planRound(w, m), m).toBeNull();
  });
});

describe('rf-later (§1.5 rules 2, 3, 8)', () => {
  const area = () => planRound(world(), 'path')!.area;
  it('Later is this session\'s offer: no second offer in the session, and the round opens the next session first', () => {
    const later: LaterMark[] = [{ course: 'keys', area: area(), at: T0 }];
    expect(planRound(world({ later, now: T0 + 5 * MIN }), 'by-topic')).toBeNull();
    const next = planRound(world({ later, now: T0 + DAY }), 'licks');
    expect(next?.area).toBe(area());
  });
  it('a 40-minute session gets a second offer, never a third', () => {
    const later: LaterMark[] = [{ course: 'keys', area: area(), at: T0 }];
    const second = planRound(world({ later, now: T0 + MIN, minutes: 40 }), 'path');
    // only if another area can be served; either way never the area put off
    if (second) expect(second.area).not.toBe(area());
    const later2: LaterMark[] = [...later, ...(second ? [{ course: 'keys' as const, area: second.area, at: T0 + 2 * MIN }] : [])];
    if (second) expect(planRound(world({ later: later2, now: T0 + 3 * MIN, minutes: 40 }), 'path')).toBeNull();
  });
  it('the end row: a deferred area whose cold round can still be drawn (owner 2026-12-20); its Start serves that round', () => {
    const a = area();
    const later: LaterMark[] = [{ course: 'keys', area: a, at: T0 }];
    const row = endRowOf(world({ later, now: T0 + 10 * MIN }));
    expect(row).toMatchObject({ area: a });
    expect(endRowRound(world({ later, now: T0 + 10 * MIN }), a)?.area).toBe(a);
    // the area worked this session: the round still draws from the items not played in the last 2 h
    const worked = workTechnique(PIANO_ITEMS, T0 + 5 * MIN);
    expect(endRowOf(world({ items: worked, later, now: T0 + 10 * MIN }))).toMatchObject({ area: a });
    // every item played in the last 2 h: no cold round, no end row
    expect(endRowOf(world({ items: workAll(PIANO_ITEMS, T0 + 5 * MIN), later, now: T0 + 10 * MIN }))).toBeNull();
    // no Later this session: no end row
    expect(endRowOf(world({ now: T0 + 10 * MIN }))).toBeNull();
  });
});

describe('rf-check-now-gate (§1.5 rule 7)', () => {
  it('owner 2026-12-20: the same session counts — a cold round draws now; with every item played in the last 2 h → the next session', () => {
    const a = planRound(world(), 'path')!.area;
    const worked = workTechnique(PIANO_ITEMS, T0 - 10 * MIN);
    const now = checkNow(world({ items: worked, now: T0 }), a);
    expect(now.kind).toBe('round');
    const workedId = Object.keys(PIANO_ITEMS).find((k) => /^scales/.test(String(PIANO_ITEMS[k].family)))!;
    if (now.kind === 'round') for (const it of now.cand.items) expect((it as DrillItem).itemId).not.toBe(workedId);
    const hot = workAll(PIANO_ITEMS, T0 - 10 * MIN);
    expect(checkNow(world({ items: hot, now: T0 }), a)).toEqual({ kind: 'next-session' });
    const fresh = checkNow(world({ items: hot, now: T0 + DAY }), a);
    expect(fresh.kind).toBe('round');
    if (fresh.kind === 'round') expect(fresh.cand.area).toBe(a);
  });
  it('an area with no waiting round → next session', () => {
    expect(checkNow(world(), 'improv')).toEqual({ kind: 'next-session' });
  });
});

describe('the workout: the da-round block after the warm-up (§1.4)', () => {
  it('daPlan puts the served round after da-warm, its minutes inside T; without the callback nothing changes', () => {
    const settings = { version: 2, uiLang: 'en', courses: ['keys'], activeCourse: 'keys', drills: { ...DEFAULT_DRILL_SETTINGS, instrument: 'piano' } } as never;
    const base = { s: settings, ds: { ...DEFAULT_DRILL_SETTINGS, instrument: 'piano' as const }, items: PIANO_ITEMS, course: 'keys' as const, day: '2026-11-26', T: 30, reviewsDue: 0, view: { units: [] } as never, midi: true, input: true, cover: {} };
    let claimed: ReadonlySet<string> | null = null;
    const p = daPlan({ ...base, round: (c) => ((claimed = c), { area: 'technique', t: 2, minutes: 3 }) });
    const plain = daPlan(base);
    expect(p).not.toBeNull();
    const at = p!.blocks.findIndex((b) => b.id === 'da-round');
    expect(at).toBeGreaterThanOrEqual(0);
    expect(p!.blocks[at].target).toEqual({ kind: 'round', area: 'technique', t: 2 });
    if (p!.blocks[0].id === 'da-warm') expect(at).toBe(1);
    expect(p!.blocks.reduce((n, b) => n + b.minutes, 0)).toBe(30);
    expect(claimed).not.toBeNull();
    expect(plain!.blocks.some((b) => b.id === 'da-round')).toBe(false);
  });
});

describe('sweep: every module that starts a session asks the planner (no second entry)', () => {
  const app = readFileSync('src/ui/App.tsx', 'utf8');
  const drills = readFileSync('src/ui/Drills.tsx', 'utf8');
  const da = readFileSync('src/ui/dailyPlan.ts', 'utf8');
  const WIRING: Record<(typeof COACH_MODULES)[number], () => boolean> = {
    workout: () => /id: 'da-round'/.test(da) && /c\.round\(/.test(da) && /target\.kind === 'round'[\s\S]{0,600}planBlockRound\(/.test(app) && /round: \(claimed\) =>[\s\S]{0,200}planBlockRound\(/.test(app),
    'by-key': () => /gateRound\('by-key'/.test(drills) && /roundGate=\{\(m, start, o\) => roundFirst\(m, start, o\)\}/.test(app),
    'by-topic': () => (drills.match(/gateRound\('by-topic'/g) ?? []).length >= 2,
    // licks are Drills > Improvisation > Vocabulary (owner 2026-12-19, the shared run): entered from outside (path, today, a lick
    // link) the route effect asks the gate; entered from the Drills hub's own card the pane opens through gateRound('licks')
    licks: () => /route === 'drills' && prev !== 'drills' && vocabOpen\.current\) roundFirst\(vocabOpen\.current\.wayIn === 'teacher' \? 'assignment' : 'licks', \(\) => undefined\)/.test(app) && /onVocab=\{\(tab\) => gateRound\('licks', false, /.test(drills),
    encore: () => /encoreSectionOf\(location\.hash\) === 'challenges' \? 'game' : 'encore', \(\) => undefined/.test(app),
    path: () => /roundFirst\(x\.step\.kind === 'game' \? 'game' : x\.step\.kind === 'check' \? 'level-test' : 'path', \(\) => openFromPathNow\(/.test(app),
  };
  for (const m of COACH_MODULES) it(`${m} opens through the round gate`, () => expect(WIRING[m]()).toBe(true));
  it('the Reading round\'s own entry is gone; Check now goes through the gate', () => {
    expect(app).not.toMatch(/readround|openReadingRound|setReadRound/);
    expect(app).toMatch(/onCheckNow=\{checkNowArea\}/);
    expect(readFileSync('src/ui/SkillMap.tsx', 'utf8')).not.toMatch(/onReadingRound|data-read-gate/);
  });
  it('every round take is written through the runner (one host, one record writer)', () => {
    expect((app.match(/runPlayed\(/g) ?? []).length).toBe(1);
    expect((app.match(/roundRecordRow\(/g) ?? []).length).toBe(1);
  });
});

describe('K7 re-applied on redesign-v2: one host for every kind, the resume rule, the day credit', () => {
  const app = readFileSync('src/ui/App.tsx', 'utf8');
  const drills = readFileSync('src/ui/Drills.tsx', 'utf8');
  const map = readFileSync('src/ui/SkillMap.tsx', 'utf8');
  const fakeDrill = (title: string) => ({ itemId: 'x', title: { en: title, he: title }, spec: { family: 'k-read' } }) as unknown as Drill;
  const h = { onTook: () => undefined, onNext: () => undefined };

  it('a fresh item (Sight-reading / By ear) plays its salted take with no rid and keeps its own round title (K6: no record)', () => {
    const d = fakeDrill('Level 3 check · 1 of 2');
    const take = roundTakeStep({ kind: 'take', item: { kind: 'fresh', drill: d, mode: 'sight', tier: 3 }, bpm: null, n: 1, of: 2, opts: { coldOk: true, round: 'rid' } }, 'en', h)!;
    expect(take.step.opts).toEqual({});
    expect(take.drill.title.en).toBe('Level 3 check · 1 of 2');
    expect(take.step.label).toBe('');
    const lead = roundTakeStep({ kind: 'lead-in', item: { kind: 'fresh', drill: fakeDrill('C major'), mode: 'sight', tier: 2 }, opts: {} }, 'en', h)!;
    expect(lead.drill.title.en).toBe('Lead-in · not counted · C major');
  });

  it('a drill item plays its warm-up and counted take with the runner opts (rid on both)', () => {
    const item = { kind: 'drill' as const, levelId: 'l', exerciseId: 'e', tier: 2, key: 0, bpm: 90, itemId: 'x', drill: fakeDrill('C major scale') };
    const warm = roundTakeStep({ kind: 'warm', item, bpm: 60, opts: { kind: 'warm', round: 'rid' } }, 'en', h)!;
    expect(warm.step.opts).toEqual({ kind: 'warm', round: 'rid' });
    expect(warm.drill.title.en).toBe('Light warm-up · C major scale');
    const take = roundTakeStep({ kind: 'take', item, bpm: 90, n: 2, of: 3, opts: { coldOk: true, round: 'rid' } }, 'en', h)!;
    expect(take.step).toMatchObject({ bpm: 90, opts: { coldOk: true, round: 'rid' }, label: 'Check 2 of 3' });
  });

  it('one entry: the Skill map has only Check now (no reading or improvisation gate of its own); one brief component', () => {
    expect(map).not.toMatch(/onReadingRound|onImprovRound|data-read-gate|data-improv-gate|ImprovRoundBrief|<RoundBrief\b/);
    expect(map).toMatch(/onCheckNow\(a\.area\)/);
    for (const f of ['src/ui/FreshRound.tsx', 'src/ui/ImprovCheck.tsx']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/export function (RoundBrief|ImprovRoundBrief)\b/);
    expect(existsSync('src/ui/repRound.ts')).toBe(false); // the Repertoire round intent store went with the round (owner 2026-12-18)
    // the improvisation round's Start hands over to the studio's check mode (its own announced record), never a second brief
    expect(app).toMatch(/c\.kind === 'unseen-blocks'[\s\S]{0,200}openImprovCheck\(c\.course, c\.t\)/);
    // the fresh round's end card carries its diagnostic line (never a bare "not yet")
    expect(app).toMatch(/kind !== 'fresh-items'[\s\S]{0,400}<RoundResultLine /);
  });

  it('the planner is asked in exactly one place per entry kind (module start, workout block, Check now, end row)', () => {
    expect((app.match(/\bplanRound\(/g) ?? []).length).toBe(1);
    expect((app.match(/\bplanBlockRound\(/g) ?? []).length).toBe(2);
    expect((app.match(/\bcheckNow\(/g) ?? []).length).toBe(1);
    expect((app.match(/\bendRowRound\(/g) ?? []).length).toBe(1);
    expect((app.match(/\bnextRound\(|\broundQueue\(/g) ?? []).length).toBe(0);
  });

  it('a run resumed in its session (RESUME_POLICY) is no session start: By key and By topic skip the gate then', () => {
    expect(drills).toMatch(/roundGate && !resumed \? roundGate\(m, start, o\) : start\(\)/);
    expect(drills).toMatch(/gateRound\('by-key', hasCoachRun\(`key:\$\{inst\}:\$\{g\}:\$\{view\.root\}`\)/);
    expect(drills).toMatch(/gateRound\('by-topic', again,/);
    expect(drills).toMatch(/gateRound\('by-topic', hasCoachRun\(`fam:/);
  });

  it('a round take credits the day plan through recordTake: on the workout\'s round block by its id, elsewhere as the module\'s take', () => {
    expect(app).toMatch(/onTake=\{\(st, evs, xp, m\) => \(roundCredit\(st\), take\(st, evs, xp, m, true\)\)\}/);
    expect(app).toMatch(/h\.block && wr[\s\S]{0,120}recordTake\(\{ course: h\.run\.cand\.course, module: 'workout', sitting: wr\.id \?\? `run:\$\{wr\.day\}`, block: h\.block/);
    expect(app).toMatch(/else creditTodayTake\(st, prevMs\)/);
    const plan: DayPlan = { course: 'keys', created: '', device: 'd', rev: 0, total: 30, cells: [], week: null, at: 0, blocks: [
      { id: 'da-warm', target: { kind: 'rubato', cells: [] }, minutes: 3 },
      { id: 'da-round', target: { kind: 'round', area: 'technique', t: 2 }, minutes: 3 },
      { id: 'da-technique', target: { kind: 'family', family: 'scales' }, minutes: 24 },
    ] };
    const f = { course: 'keys' as const, module: 'workout' as const, sitting: 's', item: 'x', family: 'scales', activeMs: 20_000, soundingMs: 20_000 };
    expect(matchTake(plan, { ...f, block: 'da-round' })).toEqual({ kind: 'block', blockKey: 'da-round' });
    // a take from outside never lands on the round block
    expect(matchTake(plan, f)).toEqual({ kind: 'block', blockKey: 'da-technique' });
  });
});
