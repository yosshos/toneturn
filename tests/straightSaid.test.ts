// Played review 2026-12-24 (an advanced player): a bebop line written in straight eighths, played swung, was "every note came late" and came
// back slower. Where a jazz player would swing, the brief says "straight eighths" before the take; and a take that was swung is told so.
// The verdict is the straight item's, as it was.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, notesPerBeat } from '../src/engine/drills/analyze';
import { missBpm, missGrade, noTempoPenalty } from '../src/engine/tempo/step';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { taskBriefOf } from '../src/engine/drills/taskBrief';
import { takeWords } from '../src/engine/resultWords';
import { saidStraight, straightEighths } from '../src/engine/drills/straightFeel';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type Drill, type PlayedNote } from '../src/engine/drills/types';

const drills = (): Drill[] =>
  catalog().flatMap((f) => (/^[gbd]-/.test(String(f.id)) ? [] : f.levels.flatMap((l) => {
    try {
      return [generate({ ...l.specs[0], key: Array.isArray(l.keys) ? l.keys[0] : 0 } as never)];
    } catch {
      return [];
    }
  })));
const ALL = drills();
const play = (d: Drill, bpm: number, long: number, extra: (i: number) => number = () => 0): PlayedNote[] =>
  d.notes.map((n, i) => {
    const frac = Math.abs((n.beat % 1) - 0.5) < 0.01 ? (long - 0.5) * (60000 / bpm) : 0;
    const on = expTimeMs(d, n.beat, bpm) + frac + extra(i);
    return { pitch: n.pitch, on, off: on + (n.dur * 54000) / bpm, vel: n.accent ? 90 : 66 };
  });

describe('straight eighths, said', () => {
  it('before: bebop lines, licks and triad pairs judged straight say it in the brief; swung ones and scales do not', () => {
    const lines = ALL.filter(saidStraight);
    expect(new Set(lines.map((d) => String(d.spec.family))).size).toBeGreaterThan(3);
    for (const d of lines) {
      const b = taskBriefOf(d);
      expect([d.itemId, b.how.en.split(' · ').filter((x) => /straight/.test(x))]).toEqual([d.itemId, ['straight eighths']]);
      expect(b.how.he, d.itemId).toMatch(/שמיניות ישרות/);
    }
    for (const d of ALL.filter((x) => x.spec.swing || x.spec.family === 'scales')) expect(taskBriefOf(d).how.en, d.itemId).not.toMatch(/straight eighths/);
    // (no beat is judged in free time: nothing to say)
    expect(taskBriefOf(lines[0], { free: true }).how.en).not.toMatch(/straight/);
  });
  it('after: a take swung all through says it was swung and that this one is straight, never "late"; the verdict is as it was', () => {
    let said = 0;
    const bad: string[] = [];
    for (const d of ALL.filter(straightEighths).filter((x) => !x.listen && !x.write && !x.sung && !x.goal.dynamics && !x.goal.articulation).slice(0, 220))
      for (const long of [0.6, 0.63, 0.67]) {
        const p = play(d, 80, long);
        const m = analyzeTake(d, 80, p);
        const plain = analyzeTake(d, 80, p, undefined, { swungRegrade: true });
        if (m.verdict !== plain.verdict) bad.push(`${d.itemId} ${long}: ${plain.verdict} -> ${m.verdict}`);
        if (!m.swung) continue;
        said++;
        if (!/^You swung the eighths \(\d\d% long\); this one is straight$/.test(missWhy(m).en) || /late|early/.test(takeWords(m).line!.en)) bad.push(`${d.itemId}: ${missWhy(m).en}`);
      }
    expect(bad).toEqual([]);
    expect(said).toBeGreaterThan(200);
    const d = ALL.find((x) => saidStraight(x) && analyzeTake(x, 80, play(x, 80, 0.63)).swung)!;
    expect(missWhy(analyzeTake(d, 80, play(d, 80, 0.63))).he).toBe('ניגנתם בסווינג (הארוכה 63%); התרגיל בשמיניות ישרות');
  }, 120_000);
  it('only then: a loose take, one late throughout, wrong notes among them, or a swung item, is told what it was', () => {
    const d = ALL.find((x) => saidStraight(x) && x.notes.length > 20)!;
    expect(analyzeTake(d, 80, play(d, 80, 0.5, (i) => [60, -50, 20, -70][i % 4])).swung).toBeUndefined();
    expect(analyzeTake(d, 80, play(d, 80, 0.5, () => 80)).swung).toBeUndefined();
    const wrong = play(d, 80, 0.63).map((n, i) => (i % 4 === 1 ? { ...n, pitch: n.pitch + 1 } : n));
    expect(missWhy(analyzeTake(d, 80, wrong)).en).not.toMatch(/swung/);
    for (const s of ALL.filter((x) => x.spec.swing).slice(0, 20)) expect(analyzeTake(s, 80, play(s, 80, 0.72)).swung, s.itemId).toBeUndefined();
  });
  it('a straight take that is only uneven is never called swung: even on average, at every tempo and spread; a slight lilt next to never', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const g = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const ds = ALL.filter(saidStraight);
    const called = (long: number) => {
      let n = 0;
      let c = 0;
      for (const bpm of [60, 90, 120, 160, 200])
        for (const sd of [10, 20, 30])
          for (const d of ds) {
            n++;
            if (analyzeTake(d, bpm, play(d, bpm, long, () => g() * sd)).swung) c++;
          }
      return c / n;
    };
    expect(called(0.5)).toBe(0);
    expect(called(0.55)).toBeLessThan(0.005);
    expect(called(0.57)).toBeLessThan(0.02);
    // (and a real swing, a little loose, still is)
    const real = ds.filter((d) => analyzeTake(d, 100, play(d, 100, 0.63, () => g() * 8)).swung).length;
    expect(real / ds.length).toBeGreaterThan(0.95);
  }, 160_000);
  // Owner 2026-12-25: slower is the wrong help for a player who swung: the tempo holds and the model is on offer, as for a dotted rhythm
  it('swung and nothing else: the tempo holds and "Show me" is offered; with wrong notes or a loose time besides, today\'s step', () => {
    const ds = ALL.filter((d) => saidStraight(d) && d.notes.length > 20);
    const grade = (d: Drill, p: PlayedNote[]) => {
      const m = analyzeTake(d, 80, p);
      const g = missGrade(m);
      return { m, g, next: missBpm(80, notesPerBeat(d), g) };
    };
    let held = 0;
    for (const d of ds)
      for (const long of [0.6, 0.63, 0.67]) {
        const { m, g, next } = grade(d, play(d, 80, long));
        if (!m.swung) continue;
        expect([d.itemId, m.verdict, m.swung.only]).toEqual([d.itemId, 'not', analyzeTake({ ...d, swingRatio: m.swung.ratio }, 80, play(d, 80, long), undefined, { swungRegrade: true }).verdict === 'clean']);
        if (!m.swung.only) continue;
        held++;
        expect([d.itemId, next, g.showMe, noTempoPenalty(m)]).toEqual([d.itemId, 80, true, true]);
      }
    expect(held).toBeGreaterThan(60);
    // (the item ladder: four such takes never lower the goal)
    const d0 = ds.find((d) => analyzeTake(d, 80, play(d, 80, 0.63)).swung?.only)!;
    let st = { ...newItem(d0), goalBpm: 80 };
    for (let k = 0; k < 4; k++) st = applyTake(st, analyzeTake(d0, 80, play(d0, 80, 0.63)), 80, new Date(Date.UTC(2026, 11, 25, 9 + k)).toISOString(), DEFAULT_DRILL_SETTINGS).state as typeof st;
    expect(st.goalBpm).toBe(80);
    for (const d of ds.slice(0, 30)) {
      const wrong = grade(d, play(d, 80, 0.63).map((n, i) => (i % 5 === 2 ? { ...n, pitch: n.pitch + 1 } : n)));
      const loose = grade(d, play(d, 80, 0.63, (i) => [70, -60, 40, -75, 55][i % 5]));
      for (const x of [wrong, loose]) expect([d.itemId, x.m.swung?.only ?? false, noTempoPenalty(x.m), x.next < 80]).toEqual([d.itemId, false, false, true]);
    }
  }, 120_000);
});
