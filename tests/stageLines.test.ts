// The novelty check, live (docs/research/classical-2026-12-25 ANSWER-5 M9; coordinator 2026-12-25): the last ten clean improvised lines of a step are
// kept on the device (storage/stageLines.ts) and handed to analyzeTake as `lines`; the same line again is practice only. These tests walk the take
// path the app walks: analyzeTake with the stored lines, then keepCleanLine on the verdict, then the next take.
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { STAGES } from '../src/engine/improv/stageLadder';
import { passLines } from '../src/engine/improv/stageTask';
import { keepCleanLine, stageLinesOf, STAGE_LINES_KEY } from '../src/storage/stageLines';
import { freshStartIfNeeded, PROGRESS_EPOCH } from '../src/storage/freshStart';
import { DEFAULT_SETTINGS, emptyProgress } from '../src/storage/progress';
import { chordToneLine, played, singingLine, type LineNote } from './helpers/stagePerfect';
import { missGrade, noTempoPenalty, stepVerdict } from '../src/engine/tempo/step';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

class MemLS {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}
let ls: MemLS;
beforeEach(() => {
  ls = new MemLS();
  (globalThis as unknown as { localStorage: MemLS }).localStorage = ls;
});

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const stage = (code: string, key = 0): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  return genImprovStage({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, ...(STAGES[i].feel === 'swing' ? { swing: true } : {}) } as never);
};
/**
 * A singing line that keeps the stage: a chord tone (the target of the change where the stage has one) on every beat, a scale tone a step from it on the
 * off-beat. `k` changes where it wanders (the start and the drift of each beat), so two takes with different k are two different lines.
 */
function line(d: Drill, k: number): LineNote[] {
  const g = d.goal.stage!;
  const out: LineNote[] = [];
  let prev = [72, 67, 76, 64, 70][k % 5];
  const pick = (pcs: number[], near: number) => {
    let best = near;
    let dist = 99;
    for (let p = 62; p <= 84; p++) if (pcs.includes(mod12(p)) && Math.abs(p - near) < dist && p !== near) (best = p), (dist = Math.abs(p - near));
    return best;
  };
  for (const [a, z] of g.windows)
    for (let b = a; b < z - 1e-6; b++) {
      const sc = g.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
      const on = g.targets?.find((t) => Math.abs(t.at - b) < 1e-6)?.pcs ?? sc.cts;
      const drift = ((Math.round(b) * 7 + k * 5) % 7) - 3;
      const p1 = pick(on, Math.max(62, Math.min(84, prev + drift)));
      const p2 = pick(sc.pcs, p1);
      prev = p2;
      out.push({ beat: b, dur: 0.45, pitch: p1 }, { beat: b + 0.5, dur: 0.3, pitch: p2 });
    }
  return out;
}
const lh = (d: Drill): PlayedNote[] => d.notes.filter((n) => n.hand === 'L').map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, d.startBpm), off: expTimeMs(d, n.beat, d.startBpm) + (n.dur * 0.9 * 60000) / d.startBpm, vel: 60 }));
/** One take as the app takes it: graded with the step's stored lines, then kept when clean. */
function take(d: Drill, ls_: LineNote[]) {
  const p = [...lh(d), ...played(d, ls_)].sort((a, b) => a.on - b.on);
  const m = analyzeTake(d, d.startBpm, p, undefined, { lines: stageLinesOf(d) });
  const kept = keepCleanLine(d, m.verdict, d.startBpm, p);
  return { m, kept };
}

describe('the novelty check through the take path', () => {
  const d = stage('3d');
  it('the fixture: an 8-bar step that counts, with a singing line that is clean', () => {
    expect(d.goal.stage!.line).toBe('steps');
    const r = take(d, line(d, 0));
    expect(r.m.verdict).toBe('clean');
    expect(r.kept).toBe(true);
  });
  it('no history: the first clean take is never failed for it, and a step with no lines compares nothing', () => {
    expect(stageLinesOf(d)).toEqual([]);
    const m = analyzeTake(d, d.startBpm, [...lh(d), ...played(d, line(d, 0))].sort((a, b) => a.on - b.on), undefined, { lines: [] });
    expect(m.verdict).toBe('clean');
    expect(m.stage!.novelty).toBeNull();
  });
  it('the same line again is not clean, and says so; the take after it, a new line, is', () => {
    expect(take(d, line(d, 0)).m.verdict).toBe('clean');
    const again = take(d, line(d, 0));
    expect(again.m.verdict).not.toBe('clean');
    expect(again.m.stage!.novelty!).toBeGreaterThanOrEqual(0.99);
    expect(again.m.why.en).toMatch(/the same as a line you played before/);
    expect(again.kept).toBe(false);
    expect(stageLinesOf(d)).toHaveLength(1);
    const fresh = take(d, line(d, 1));
    expect(fresh.m.verdict).toBe('clean');
    expect(fresh.m.stage!.novelty!).toBeLessThan(0.6);
    expect(stageLinesOf(d)).toHaveLength(2);
  });
  it('a memorised line with every 4th note changed is caught', () => {
    take(d, line(d, 0));
    const base = line(d, 0);
    const changed = base.map((n, i) => (i % 4 === 3 ? { ...n, pitch: n.pitch + 12 > 90 ? n.pitch - 12 : n.pitch + 12 } : n));
    const r = take(d, changed);
    expect(r.m.stage!.novelty!).toBeGreaterThanOrEqual(0.6);
    expect(r.m.verdict).not.toBe('clean');
  });
  it('the same line in another key is the same line: a take in G of the line played in C is caught', () => {
    const c = stage('3d', 0);
    const g = stage('3d', 7);
    expect(take(c, singingLine(c, 3)).m.verdict).toBe('clean');
    const again = take(g, singingLine(g, 3));
    expect(again.m.stage!.novelty!).toBeGreaterThanOrEqual(0.99);
    expect(again.m.verdict).not.toBe('clean');
    // another line in G is fresh
    expect(take(g, singingLine(g, 4)).m.verdict).toBe('clean');
  });
  it('keeps the last ten, newest last, and the pass line of the take says the condition', () => {
    for (let k = 0; k < 14; k++) take(d, line(d, k));
    const ls_ = stageLinesOf(d);
    expect(ls_.length).toBeLessThanOrEqual(10);
    expect(passLines(d).some((x) => x.id === 'novelty' && /not a line you played before/.test(x.en) && /לא קו/.test(x.he))).toBe(true);
  });
  it('only a clean take that counts is kept; steps are kept apart; a chart block and a tune take are not kept', () => {
    // not clean
    const p = [...lh(d), ...played(d, line(d, 0).slice(0, 6))];
    expect(keepCleanLine(d, 'not', d.startBpm, p)).toBe(false);
    // a 4-bar take (the quick study) is practice: not kept
    const q = stage('3q');
    expect(keepCleanLine(q, 'clean', q.startBpm, played(q, line(q, 0)))).toBe(false);
    expect(stageLinesOf(q)).toEqual([]);
    // another step has its own lines
    take(d, line(d, 0));
    expect(stageLinesOf(d)).toHaveLength(1);
    expect(stageLinesOf(stage('2u'))).toEqual([]);
    // a tune's role take
    const t = { ...d, spec: { ...d.spec, tune: { std: 'x' } } } as unknown as Drill;
    expect(stageLinesOf(t)).toEqual([]);
    expect(keepCleanLine(t, 'clean', d.startBpm, played(d, line(d, 3)))).toBe(false);
  });
  it('is capped: 150 steps, 400 notes a line; a broken or missing store is an empty history', () => {
    const big = Array.from({ length: 500 }, (_, i) => ({ beat: i * 0.25, dur: 0.2, pitch: 60 + (i % 7) }));
    const long = stage('8b');
    expect(keepCleanLine(long, 'clean', long.startBpm, played(long, big))).toBe(false);
    const store: Record<string, unknown> = {};
    for (let i = 0; i < 160; i++) store[`k-istage:${i + 100}`] = [[[0, 0]]];
    ls.setItem(STAGE_LINES_KEY, JSON.stringify(store));
    expect(keepCleanLine(d, 'clean', d.startBpm, [...lh(d), ...played(d, line(d, 0))])).toBe(true);
    const all = JSON.parse(ls.getItem(STAGE_LINES_KEY)!);
    expect(Object.keys(all).length).toBeLessThanOrEqual(150);
    expect(all['k-istage:' + STAGES.findIndex((s) => s.code === '3d')]).toHaveLength(1);
    ls.setItem(STAGE_LINES_KEY, '{not json');
    expect(stageLinesOf(d)).toEqual([]);
    ls.setItem(STAGE_LINES_KEY, JSON.stringify({ [`k-istage:${STAGES.findIndex((s) => s.code === '3d')}`]: ['x', [[1]], [[0, 1]]] }));
    expect(stageLinesOf(d)).toEqual([[[0, 1]]]);
    delete (globalThis as unknown as { localStorage?: unknown }).localStorage;
    expect(stageLinesOf(d)).toEqual([]);
    expect(keepCleanLine(d, 'clean', d.startBpm, played(d, line(d, 0)))).toBe(false);
  });
});

describe('device only', () => {
  it('a fresh start wipes it', async () => {
    ls.setItem(STAGE_LINES_KEY, JSON.stringify({ 'k-istage:10': [[[0, 0]]] }));
    ls.setItem('toneturn.headphones', '1');
    const st = { settings: { ...DEFAULT_SETTINGS, progressEpoch: undefined, activeCourse: 'x' } as never, progress: { ...emptyProgress(), history: [{ lessonId: 'x', lessonVersion: 1, sessionId: 's', completedAt: '2026-11-10T10:00:00Z', firstTry: 1, total: 1, xp: 5, mistakes: [] }] as never } };
    const store = { loadSettings: async () => st.settings, saveSettings: async () => {}, loadProgress: async () => st.progress, replaceProgress: async () => {} };
    expect(await freshStartIfNeeded(store as never)).toBe(true);
    expect(ls.getItem(STAGE_LINES_KEY)).toBeNull();
    expect(ls.getItem('toneturn.headphones')).toBe('1');
    expect(PROGRESS_EPOCH).toBeTruthy();
  });
  it('no cloud, sync or upload module reads it: only the take screens, the storage module and the fresh start name it', () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : /\.(ts|tsx)$/.test(f) ? [join(dir, f).replace(/\\/g, '/')] : []));
    const users = walk('src').filter((f) => /stageLines|toneturn\.stageLines/.test(readFileSync(f, 'utf8')));
    // (the engine files name it in a comment: the options hand the lines in, the engine never reads the store)
    expect(users.sort()).toEqual(['src/engine/drills/analyze.ts', 'src/engine/improv/stageMeasure.ts', 'src/storage/freshStart.ts', 'src/storage/stageLines.ts', 'src/ui/DrillTake.tsx', 'src/ui/Drills.tsx']);
    expect(users.some((f) => /cloud|sync|upload/i.test(f))).toBe(false);
  });
});

describe('the tempo holds when the shape of the line, or the same line again, is the only fault (slower writes neither)', () => {
  const d = stage('3d');
  const grade = (ls: LineNote[], lines: ReturnType<typeof stageLinesOf> = []) => analyzeTake(d, d.startBpm, [...lh(d), ...played(d, ls)].sort((a, b) => a.on - b.on), undefined, { lines });
  it('chord tones on every beat: not clean, the shape the only fault, the tempo held and the coach does not drop it', () => {
    const m = grade(chordToneLine(d));
    expect(m.verdict).not.toBe('clean');
    expect(m.why.en).toMatch(/singing line/);
    expect(m.lineOnly).toBe(true);
    expect(noTempoPenalty(m)).toBe(true);
    const g = missGrade(m);
    expect(g.grade).toBe('hold');
    expect(g.why).toBe('line');
    expect(stepVerdict(m, g)).toBe('almost');
  });
  it('the same line again: held too (it is "almost", and lineOnly says why)', () => {
    take(d, line(d, 0));
    const m = grade(line(d, 0), stageLinesOf(d));
    expect(m.verdict).not.toBe('clean');
    expect(m.lineOnly).toBe(true);
    expect(missGrade(m).grade).toBe('hold');
  });
  it('a clean take has no lineOnly; a take with a wrong note besides the shape is a miss as before', () => {
    expect(grade(line(d, 1)).lineOnly).toBeUndefined();
    const wrong = chordToneLine(d).map((n, i) => (i % 3 === 0 ? { ...n, pitch: n.pitch + 1 } : n));
    const m = grade(wrong);
    expect(m.verdict).not.toBe('clean');
    expect(m.lineOnly).toBeUndefined();
    expect(noTempoPenalty(m)).toBe(false);
    expect(missGrade(m).grade).not.toBe('hold');
  });
  it('a take short of the line rule (a quarter-note arpeggio on a step with no line rule) is not marked', () => {
    const e = stage('2b');
    const m = analyzeTake(e, e.startBpm, played(e, chordToneLine(e).filter((n) => Math.floor(n.beat / 4) % 4 !== 3)), undefined, {});
    expect(m.lineOnly).toBeUndefined();
  });
});
