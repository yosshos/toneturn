// SPEC-CHART-PLAYER T1: a chord chart is a Piece (source 'chart', layout 'chart') built by pieceFromChart from the one
// parser, with the HarmonySpan metadata on its chords, form boundaries at letter changes, and a defined npb and tempo
// floor even when the chart has no expected notes.
import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/engine/charts';
import { STANDARDS, chartText } from '../src/engine/standardsLib';
import { pieceFromChart, formOfEntry, fifthsOf, FREE_NPB } from '../src/engine/piece/fromChart';
import { floorOf, planSeed } from '../src/engine/piece/coach';
import type { Home } from '../src/engine/stdKey';

const V0 = { kind: 'ladder', step: 'V0' } as const;
const homeOf = (e: (typeof STANDARDS)[number]): Home => (e.home.minor ? { key: e.home.key, minor: true } : { key: e.home.key });

describe('pieceFromChart (T1)', () => {
  it('every standard at V0 in its own key: a chart piece whose chords are the parser’s, with span metadata', () => {
    for (const e of STANDARDS) {
      const p = pieceFromChart({ kind: 'std', entry: e }, { key: homeOf(e), variant: V0, part: 'comp', bpm: e.bpm });
      const ref = parseChart(chartText(e), e.meter);
      expect(p.source, e.id).toBe('chart');
      expect(p.layout).toBe('chart');
      expect(p.bars.length, e.id).toBe(ref.bars);
      expect(p.bars.every((b) => b.beats === e.meter)).toBe(true);
      expect(p.chords!.map((c) => [c.bar, c.at, c.dur, c.sym])).toEqual(ref.chords.map((c) => [c.bar, c.at, c.beats, c.sym]));
      expect(p.chords!.every((c) => typeof c.fn === 'string'), e.id).toBe(true);
      expect(p.chart!.src).toBe(`std:${e.id}`);
      expect(p.chart!.variant).toMatchObject({ source: 'ladder', step: 'V0', changed: [] });
      expect(p.fifths).toBe(fifthsOf(homeOf(e)));
    }
  });
  it('the bar count is the record’s form where the record states it', () => {
    for (const e of STANDARDS) {
      const p = pieceFromChart({ kind: 'std', entry: e }, { key: homeOf(e), variant: V0, part: 'comp', bpm: e.bpm });
      if (!('viewOf' in e && e.viewOf)) expect(p.bars.length, e.id).toBe(e.form.bars);
    }
  });
  it('boundaries sit at form-letter changes, never on bar 1', () => {
    let seen = 0;
    for (const e of STANDARDS) {
      const p = pieceFromChart({ kind: 'std', entry: e }, { key: homeOf(e), variant: V0, part: 'comp', bpm: e.bpm });
      const f = formOfEntry(e);
      p.bars.forEach((b, i) => {
        expect(!!b.boundary, `${e.id} bar ${i + 1}`).toBe(i > 0 && f[i] !== f[i - 1]);
        if (b.boundary) seen++;
      });
    }
    expect(seen).toBeGreaterThan(10);
  });
  it('a transposed chart keeps its bars and moves every root by the same interval', () => {
    const e = STANDARDS.find((x) => x.id === 'autumn') ?? STANDARDS[0];
    const home = homeOf(e);
    const to: Home = { key: (home.key + 9) % 12, ...(home.minor ? { minor: true } : {}) };
    const a = pieceFromChart({ kind: 'std', entry: e }, { key: home, variant: V0, part: 'comp', bpm: 120 });
    const b = pieceFromChart({ kind: 'std', entry: e }, { key: to, variant: V0, part: 'comp', bpm: 120 });
    expect(b.bars.length).toBe(a.bars.length);
    const ra = parseChart(a.chords!.map((c) => c.sym).join(' | ')).chords.map((c) => c.root);
    const rb = parseChart(b.chords!.map((c) => c.sym).join(' | ')).chords.map((c) => c.root);
    expect(rb).toEqual(ra.map((r) => (r + 9) % 12));
    expect(b.chart!.orig).toEqual(home);
    expect(b.chart!.key).toEqual(to);
    expect(b.chords!.every((c) => !/bb|##|♭♭|♯♯/.test(c.sym))).toBe(true);
  });
  it('an empty-notes chart (a free part) has a defined npb and a finite tempo floor', () => {
    const p = pieceFromChart({ kind: 'text', src: 'txt:t', title: 't', text: 'Dm7 G7 | Cmaj7 | Em7 A7 | Dm7 G7', orig: { key: 0 } }, { key: { key: 0 }, variant: V0, part: 'free', bpm: 120 });
    expect(p.notes).toEqual([]);
    expect(p.chart!.npb).toBe(FREE_NPB);
    const plan = planSeed(p, { target: 120 }, '2026-12-15');
    expect(plan.npb).toBe(FREE_NPB);
    const f = floorOf(plan, { from: 0, to: 3 });
    expect(Number.isFinite(f)).toBe(true);
    expect(f).toBeGreaterThan(0);
  });
  it('a reharm input is played as given, its bars marked changed', () => {
    const p = pieceFromChart({ kind: 'text', src: 'txt:t', title: 't', text: 'Dm7 | G7 | Cmaj7 | Cmaj7', orig: { key: 0 } }, { key: { key: 0 }, variant: { kind: 'reharm', text: 'Dm7 | Db7 | Cmaj7 | Cmaj7', changed: [1], label: { en: 'my reharm', he: 'ההרמון שלי' }, take: 'r1' }, part: 'comp', bpm: 120 });
    expect(p.chords!.map((c) => c.sym)).toEqual(['Dm7', 'Db7', 'Cmaj7', 'Cmaj7']);
    expect(p.chart!.variant).toMatchObject({ source: 'reharm', changed: [1] });
    expect(p.chords![1].dev).toBe('reharm');
  });
});
