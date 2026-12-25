// Golden daily plans for Ear and drums (owner 2026-12-20: one planner for every course — the two courses left the
// classic workout2.suggestWorkout for dailyPlan.daPlan). Recorded 2026-12-20 on the first build of earSource /
// drumsSource. What a typical day holds now vs before (30 minutes, a new learner, 2 reviews due):
//   Ear, before: Strengthen 13 · the day's game 3 · Review 8 · New (path) 6 — four blocks, no area named.
//   Ear, now: Review 2 · Harmony (a topic level) + the day's game in the same segment · Ear (pitch) · Reading · Rhythm ·
//     Improvisation — every block one Ear area's topic level at the learner's tier (EAR_TIER through the offer gate).
//   Drums, before: Grooves 7 · New 12 · New 11 — the path twice, no technique for a new drummer.
//   Drums, now: Review 2 · Grooves · Coordination · Form · Technique · By ear · Reading — one drum family per area
//     (its current level, the gated levels up to it).
//   Re-recorded 2026-12-25 (dose and family steps by content level, dailyPlan.ts familyStepNow): the 46 Drums plans moved, no Ear plan. A
//     new drummer (Level 0) no longer opens fills, reading and feet steps of Level 2 (they start above him); Form has no step at Level 0-1.
// Re-record on purpose only: DA_GOLDEN_RECORD=1 npx vitest run tests/daGoldenEarDrums.test.ts (then say why above).
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import '../src/engine/topics';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { daPlan } from '../src/ui/dailyPlan';

const FILE = new URL('./fixtures/daGoldenEarDrums.json', import.meta.url);
const DAY = '2026-11-30';
const DAY2 = '2026-12-09';
const emptyView: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const conceptView = {
  ...emptyView,
  units: [{ id: 'u-golden', status: 'current', steps: [{ step: { id: 'topic:golden-concept:1', kind: 'topic', topic: 'golden-concept', level: 1, skill: 'intervals', sub: 'x', domain: 'intervals', difficulty: 800, choices: 4 }, state: 'current' }] }],
} as unknown as PathView;
const TS = [10, 15, 20, 30, 45, 60, 90, 120];
const DUES = [0, 3];

function cases(): { id: string; run: () => unknown }[] {
  const out: { id: string; run: () => unknown }[] = [];
  for (const course of ['ear', 'drums'] as const) {
    const learners: { id: string; s: Settings }[] = [
      { id: 'new', s: { courseStart: { [course]: { report: 'new' } } } as unknown as Settings },
      { id: 'well', s: { courseStart: { [course]: { report: 'well' } }, ...(course === 'drums' ? { drillStart: { 'd-rock': 3, 'd-first': 4 } } : {}) } as unknown as Settings },
    ];
    for (const L of learners) {
      const ctx = (o: Record<string, unknown> = {}) => ({ s: L.s, ds: { instrument: course === 'drums' ? 'drums' : 'piano', keyOrder: 'fifths-up' }, items: {}, course, day: DAY, T: 30, reviewsDue: 0, view: conceptView, midi: true, input: true, cover: {}, ...o }) as Parameters<typeof daPlan>[0];
      const key = (x: string) => `${course}|${L.id}|${x}`;
      for (const T of TS) for (const due of DUES) out.push({ id: key(`T${T}|due${due}`), run: () => daPlan(ctx({ T, reviewsDue: due })) });
      out.push({ id: key('T30|choose'), run: () => daPlan(ctx({ s: { ...L.s, courseSet: { [course]: { pathMode: 'choose' } } } })) });
      out.push({ id: key('T30|noconcept'), run: () => daPlan(ctx({ view: emptyView })) });
      out.push({ id: key('T30|noinput'), run: () => daPlan(ctx({ midi: false, input: false })) });
      out.push({ id: key('T30|coversub'), run: () => daPlan(ctx({ cover: { [course]: { '2026-11-24': course === 'ear' ? ['pitch', 'harmony'] : ['grooves', 'coord'], '2026-11-26': course === 'ear' ? ['rhythm'] : ['technique'] } } })) });
      out.push({ id: key('T30|day2'), run: () => daPlan(ctx({ day: DAY2 })) });
      out.push({ id: key('T30|examprep'), run: () => daPlan(ctx({ s: { ...L.s, examPrep: true } })) });
      for (const [label, sessions, minutes] of [['3x', 5, 15], ['1x', 3, 10]] as const) out.push({ id: key(`pace${label}`), run: () => daPlan(ctx({ T: minutes, s: { ...L.s, pace: { [course]: { label, sessions, minutes } }, dailyMinutes: minutes, practiceDays: sessions } })) });
    }
  }
  return out;
}
const canon = (v: unknown): string => {
  if (!v || typeof v !== 'object') return JSON.stringify(v ?? null);
  const { dose: _dose, weekStart: _ws, ...plan } = v as Record<string, unknown>;
  return JSON.stringify(plan);
};

describe('golden daily plans (Ear, drums)', () => {
  it('every case reproduces its recorded plan; every plan sums to its length and names an area per segment', () => {
    const got: Record<string, string> = {};
    for (const c of cases()) {
      const p = c.run() as { blocks: { minutes: number; target: { kind: string; axis?: string } }[] } | null;
      got[c.id] = canon(p);
      if (!p) continue;
      for (const b of p.blocks) if (b.target.kind === 'topic' || b.target.kind === 'family') expect(b.target.axis, c.id).toBeTruthy();
    }
    if (process.env.DA_GOLDEN_RECORD || !existsSync(FILE)) {
      writeFileSync(FILE, `${JSON.stringify(got, null, 1)}\n`);
      return;
    }
    const want = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, string>;
    expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort());
    for (const id of Object.keys(want)) expect(got[id], id).toBe(want[id]);
  }, 300_000);
  it('the minutes sum to the length; Ear has at most one game block and only from 30 minutes; drums none', () => {
    for (const c of cases()) {
      const p = c.run() as { blocks: { minutes: number; target: { kind: string } }[] } | null;
      if (!p) continue;
      const T = Number(/\|T(\d+)\|/.exec(c.id)?.[1] ?? NaN);
      if (Number.isFinite(T)) expect(p.blocks.reduce((n, b) => n + b.minutes, 0), c.id).toBe(T);
      const games = p.blocks.filter((b) => b.target.kind === 'game').length;
      if (c.id.startsWith('drums')) expect(games, c.id).toBe(0);
      else expect(games, c.id).toBeLessThanOrEqual(Number.isFinite(T) && T < 30 ? 0 : 1);
    }
  }, 300_000);
});
