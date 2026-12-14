// Owner rule 2026-12-11 ("not yet" with no diagnosis is unacceptable — a "soft and even" A-major scale said "Not yet."
// twice and named nothing): every verdict that is not a pass names what was measured and what it should have been, in
// one short line, through ONE function (engine/diagnose/missWhy.ts). Principle sweep over every drill family of the
// catalog (every instrument the grader reads) × faulty players, the coaches' lines after a take (the key session with its
// variations — the owner's case — and the topic coach), and the owner's own take replayed.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { coachAfter, coachStart, coachTake, missLine, type CoachState } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { materialOf, withExpr, type ExprValue } from '../src/engine/drills/expr';
const withX = (d: Drill, v: ExprValue): Drill => withExpr(d, [v], materialOf(d)) ?? d;
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type PlayedNote, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { VelGraph } from '../src/ui/VelGraph';

beforeEach(() => setGradeTier(3));

type Opt = { off?: (c: number, n: number) => number; shift?: (i: number) => number; drop?: (i: number) => boolean; vel?: (i: number, d: Drill) => number; len?: number };
function play(d: Drill, bpm: number, o: Opt = {}): PlayedNote[] {
  const out: PlayedNote[] = [];
  const cols = [...new Set(d.notes.map((n) => n.beat))].sort((a, b) => a - b);
  d.notes.forEach((n, i) => {
    if (o.drop?.(i)) return;
    const on = expTimeMs(d, n.beat, bpm) + (o.off?.(cols.indexOf(n.beat), cols.length) ?? 0);
    out.push({ pitch: n.pitch + (o.shift?.(i) ?? 0), on, off: on + ((n.dur * 60000) / bpm) * (o.len ?? 1) - 20, vel: o.vel?.(i, d) ?? 50 });
  });
  return out;
}
const pc = (m: number) => ((m % 12) + 12) % 12;
const PLAYERS: Record<string, (d: Drill, b: number) => PlayedNote[]> = {
  scatter: (d, b) => play(d, b, { off: (c) => [45, -45, 25, -25, 0][c % 5] }),
  oneWrong: (d, b) => play(d, b, { shift: (i) => (i === Math.floor(d.notes.length / 2) ? 1 : 0) }),
  missing: (d, b) => play(d, b, { drop: (i) => i % 4 === 2 }),
  octave: (d, b) => play(d, b, { shift: () => 12 }),
  rushing: (d, b) => play(d, b, { off: (c, n) => -Math.round((c / Math.max(1, n - 1)) * 260) }),
  stop: (d, b) => play(d, b, { off: (c, n) => (c > n / 2 ? 2400 : 0) }),
  // the owner's case: one pitch class louder every time
  loudNote: (d, b) => play(d, b, { vel: (i, dd) => (pc(dd.notes[i].pitch) === pc(dd.notes[Math.min(2, dd.notes.length - 1)].pitch) ? 66 : 50) }),
  allLoud: (d, b) => play(d, b, { vel: () => 104 }),
  flatVel: (d, b) => play(d, b, { vel: () => 60 }),
  short: (d, b) => play(d, b, { len: 0.3 }),
  long: (d, b) => play(d, b, { len: 1.6 }),
};

const hasMeasure = (s: string) => /\d|[A-G][♭♯]?|\b(pp|p|mp|mf|f|ff)\b|octave/.test(s);

describe('owner rule 2026-12-11: every non-pass verdict names a measured value and its target (missWhy)', () => {
  const fams = catalog();
  it(`every drill family (${fams.length}) × ${Object.keys(PLAYERS).length} faulty players`, () => {
    const bad: string[] = [];
    let graded = 0;
    for (const f of fams) {
      const spec = f.levels[0]?.specs[0];
      if (!spec) continue;
      let d: Drill;
      try {
        d = generate({ ...spec, key: (spec as { key?: number }).key ?? 0 } as never);
      } catch {
        continue;
      }
      if (!d?.notes?.length || d.sung || d.write || d.listen) continue;
      // every loudness lens a family can take is graded too (the owner's "soft and even" was a lens)
      const ds = [d, withX(d, { axis: 'loud', value: 'p' }), withX(d, { axis: 'loud-shape', value: 'hairpin', from: 'p', lv: 4 }), withX(d, { axis: 'loud', value: 'f' })].filter((x, k, a) => a.indexOf(x) === k);
      for (const dd of ds)
        for (const [who, p] of Object.entries(PLAYERS)) {
          const bpm = dd.startBpm || 60;
          let m: TakeMetrics;
          try {
            m = analyzeTake(dd, bpm, p(dd, bpm));
          } catch {
            continue;
          }
          if (m.verdict === 'clean') continue;
          graded++;
          const w = missWhy(m);
          if (!w.aim || !w.got.en || !hasMeasure(w.got.en) || !w.en || !w.he) bad.push(`${dd.itemId} ${who} ${m.verdict}: "${w.en}" (src ${w.src}, why "${m.why.en}")`);
        }
    }
    expect(graded).toBeGreaterThan(500);
    expect(bad.slice(0, 40)).toEqual([]);
  });

  it("the owner's take: A major, 2 octaves hands together, soft and even — LH F♯ 24% louder every time", () => {
    const fam = catalog().find((f) => f.id === 'scales')!;
    let spec = null as null | (typeof fam.levels)[number]['specs'][number];
    for (const l of fam.levels) for (const s of l.specs) if (!spec && String(s.kind) === 'scale' && s.hands === 'RL' && (s.octaves ?? 1) === 2) spec = s;
    const d0 = generate({ ...spec!, key: 9 } as never);
    const d = withX(d0, { axis: 'loud', value: 'p' });
    expect(d.goal.expr?.[0]).toMatchObject({ axis: 'loud', value: 'p' });
    // every note p (50), the LH F♯ 24 % over the hand's level (62) every time
    const p = play(d, 80, { vel: (i) => (d.notes[i].hand === 'L' && pc(d.notes[i].pitch) === 6 ? 62 : 50) });
    const m = analyzeTake(d, 80, p);
    expect(m.verdict).not.toBe('clean');
    const w = missWhy(m);
    expect(w.en).toMatch(/F♯ 24% louder every time; aim within 12%/);
    expect(w.he).toMatch(/F♯.*24%.*יעד: עד 12%/);
    // the graph: the band p (notation default 34–64), the F♯s ringed, none outside the band
    expect(m.vel?.band).toEqual([34, 64]);
    const fs = m.vel!.notes.filter((n) => n.flag);
    expect(fs.length).toBeGreaterThanOrEqual(3);
    expect(fs.every((n) => n.hand === 'L' && pc(d.notes[n.i].pitch) === 6)).toBe(true);
    // played forte instead: the level line names the velocity and the band
    const loud = analyzeTake(d, 80, play(d, 80, { vel: () => 100 }));
    expect(loud.verdict).not.toBe('clean');
    expect(missWhy(loud).en).toMatch(/velocity 100; aim 34–64/);
    expect(loud.vel!.notes.every((n) => n.off === 1)).toBe(true);
    // the graph (screens): out-of-band bars hatched by an inline fill (a class fill would win over the attribute), the
    // band drawn with its numbers; the F♯s ringed in the even take
    const g = renderToStaticMarkup(createElement(VelGraph, { vel: loud.vel!, lang: 'en' }));
    expect(g).toContain(`data-vel-over="${loud.vel!.notes.length}"`);
    expect((g.match(/fill:url\(#vg-hatch\)/g) ?? []).length).toBe(loud.vel!.notes.length);
    expect(g).toContain('vg-band');
    expect(g).toContain('p band: 34–64');
    const g2 = renderToStaticMarkup(createElement(VelGraph, { vel: m.vel!, lang: 'he' }));
    expect((g2.match(/class="vg-ring"/g) ?? []).length).toBe(fs.length);
    expect(g2).toContain('טווח p: 34–64');
  });
});

// ------------------------------------------------------------------ the coaches' lines after a take
const T0 = Date.parse('2026-12-11T08:00:00');
// bare = a verdict word with no measured diagnosis after it ("Almost. RH uneven (14 %); aim under 11 % — again." is fine)
const bareLine = (line: string, m: TakeMetrics) => /^(Not yet|Almost)\b/.test(line) && !line.includes(missWhy(m).en.replace(/\.$/, ''));
function keySession(who: string, key: number, tier: number, max = 50) {
  const fams = families('piano');
  const items: Record<string, ItemState> = {};
  const fam = keySessionLadder(fams, key, 'major', tier, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true });
  const out: { line: string; he: string; m: TakeMetrics; vary: boolean; end: boolean }[] = [];
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const d = t.play ? subDrill(t.drill, t.play.per) : t.drill;
    const bpm = t.play?.bpm ?? t.bpm;
    const pl = n % 3 === 2 ? (dd: Drill, b: number) => play(dd, b) : PLAYERS[who];
    const m = analyzeTake(d, bpm, t.stage === 'free' ? play(d, bpm) : pl(d, bpm));
    const s0 = items[t.drill.itemId] ?? newItem(t.drill);
    items[t.drill.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    out.push({ line: nx.line.en, he: nx.line.he, m, vary: !!t.variation, end: nx.end });
    c = nx.state;
    if (nx.end) break;
  }
  return out;
}

describe('owner rule 2026-12-11: no coach line after a missed take is a bare "Not yet." / "Almost."', () => {
  for (const who of ['scatter', 'loudNote', 'missing', 'short', 'allLoud'])
    it(`key session (A major tier 3, E♭ major tier 5), ${who} takes — variations included`, () => {
      const bad: string[] = [];
      for (const [key, tier] of [[9, 3], [3, 5]] as const)
        for (const r of keySession(who, key, tier)) {
          if (r.m.verdict === 'clean') continue;
          if (bareLine(r.line, r.m)) bad.push(`${r.vary ? 'variation ' : ''}${r.m.verdict}: "${r.line}" (why "${r.m.why.en}")`);
          const w = missWhy(r.m);
          if (!w.aim) bad.push(`no aim: "${w.en}"`);
        }
      expect(bad).toEqual([]);
    });
  it('the topic coach (scales, cadences): the miss line is the one diagnosis', () => {
    const bad: string[] = [];
    for (const id of ['scales', 'cadences']) {
      const fam = catalog().find((f) => f.id === id)!;
      const items: Record<string, ItemState> = {};
      let c: CoachState = coachStart(fam, items, 'fifths-up', T0, { noProbe: true });
      let now = T0;
      for (let n = 0; n < 24; n++) {
        const t = coachTake(fam, c, items, 'fifths-up', () => true);
        const m = analyzeTake(t.drill, t.bpm, t.stage === 'free' || n % 3 === 2 ? play(t.drill, t.bpm) : PLAYERS.scatter(t.drill, t.bpm));
        const s0 = items[t.drill.itemId] ?? newItem(t.drill);
        items[t.drill.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill) }).state;
        now += 25_000;
        const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
        if (m.verdict !== 'clean' && bareLine(nx.line.en, m)) bad.push(`"${nx.line.en}"`);
        if (m.verdict !== 'clean' && !missWhy(m).aim) bad.push(`no aim: ${missLine(m).en}`);
        c = nx.state;
        if (nx.end) break;
      }
    }
    expect(bad).toEqual([]);
  });
});
