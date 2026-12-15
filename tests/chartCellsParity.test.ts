// SPEC-CHART-PLAYER T3: one cell builder. chartCells(piece, m, drill) gives exactly what the drill-only builder gave
// (frozen below as the fixture that stays after the delete), for chart drills of every kind with a chart; and the
// scale-rotation sheet's cells (rotationCells, extracted from ScaleRotation's LeadSheet) carry the chords that sheet
// shows, the scale under each, and the purple corner on a bar with a substitution.
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { chartKind } from '../src/engine/drills/chartDrills';
import { barTargets, chartCells, drillCells, drillChartPiece, pcName, rotationCells, type ChartCell } from '../src/engine/drills/chartCells';
import { buildRotationSheet, scaleShort } from '../src/engine/rotationSheet';
import { IMPROV_LEVELS } from '../src/engine/charts';
import { STANDARDS, chartText } from '../src/engine/standardsLib';
import { STAGES } from '../src/engine/improv/stageLadder';
import { genImprovStage } from '../src/engine/improv/stageGen';
import type { Drill, TakeMetrics } from '../src/engine/drills/types';

/** The drill-only builder as it stood before SPEC-CHART-PLAYER (frozen fixture). */
function frozenCells(drill: Drill, m?: Pick<TakeMetrics, 'improv' | 'landings'> | null): ChartCell[] {
  const bandBar = (bar: number): boolean => {
    const meter = drill.meter || 4;
    return (drill.listen?.windows ?? []).some(([a, b]) => bar * meter >= a - 1e-6 && bar * meter < b - 1e-6);
  };
  const chart = drill.chart ?? [];
  const targets = barTargets(drill);
  const cards = drill.goal.improv?.cards ?? [];
  return chart.map((chord, i) => {
    const role = drill.listen ? (bandBar(i) ? 'band' : 'you') : undefined;
    const cell: ChartCell = { chord, ...(role ? { role } : {}) };
    if (role !== 'band' && targets[i]) cell.target = targets[i]!;
    if (m && role !== 'band' && cards.length) {
      const rules = (m.improv ?? []).filter((c) => c.bars?.includes(i)).map((c) => cards.indexOf(c.card) + 1).filter((k) => k > 0);
      const land = m.landings?.find((l) => l.bar === i);
      if (land) cell.landed = land.landed === null ? null : { name: pcName(land.landed), hit: land.hit };
      const judged = rules.length > 0 || !!land || (m.improv ?? []).some((c) => c.total > 0);
      if (judged) cell.tab = { kind: rules.length ? 'bad' : 'ok', rules };
    }
    return cell;
  });
}
/** The chord text normalised the way a bar's symbols are joined (one space). */
const norm = (cs: ChartCell[]) => cs.map((c) => ({ ...c, chord: c.chord ? c.chord.split(/\s+/).filter(Boolean).join(' ') : '' }));

const drills = (): Drill[] => {
  const out: Drill[] = [];
  for (const s of STANDARDS) out.push(generate({ family: 'voicings', kind: chartKind(`std:${s.id}`, 'rootless', 'charleston'), key: 0, hands: 'L' }));
  for (const l of IMPROV_LEVELS) out.push(generate({ family: 'voicings', kind: chartKind(`lv:${l.id}`, 'shell', 'whole', 'improv'), key: 3, hands: 'L' }));
  for (let o = 0; o < 6; o++) out.push(generate({ family: 'k-solo', kind: 'sl-imp', key: 0, hands: 'R', swing: true, option: o } as never));
  for (let i = 0; i < STAGES.length; i += 3) out.push(genImprovStage({ family: 'k-istage', kind: 'is-stage', key: 5, hands: 'RL', option: i }));
  return out.filter((d) => d.chart?.length);
};

describe('chartCells parity (T3)', () => {
  it('chart drills: the piece-based builder equals the frozen drill builder, before and after a take', () => {
    const ds = drills();
    expect(ds.length).toBeGreaterThan(40);
    for (const d of ds) {
      expect(norm(drillCells(d)), d.title?.en).toEqual(norm(frozenCells(d)));
      const bars = d.chart!.length;
      const m: Pick<TakeMetrics, 'improv' | 'landings'> = {
        improv: (d.goal.improv?.cards ?? []).map((card, k) => ({ card, ok: 1, total: 2, bars: [k % bars] })) as never,
        landings: [{ bar: 0, landed: 4, hit: true }, { bar: Math.min(1, bars - 1), landed: null, hit: false }] as never,
      };
      expect(norm(drillCells(d, m))).toEqual(norm(frozenCells(d, m)));
    }
  });
  it('a drill with listen windows keeps its band / you roles', () => {
    const d = generate({ family: 'k-solo', kind: 'sl-imp', key: 0, hands: 'R', swing: true, option: 0 } as never);
    const tr = { ...d, listen: { windows: [[0, 4]] as [number, number][] } } as Drill;
    expect(drillCells(tr).map((c) => c.role)).toEqual(frozenCells(tr).map((c) => c.role));
  });
  it('the cells come from Piece.chords: a variant’s changed bars get the purple corner', () => {
    const d = generate({ family: 'voicings', kind: chartKind('lv:blues', 'shell', 'whole'), key: 0, hands: 'L' });
    const p = drillChartPiece(d);
    const withTag = { ...p, chart: { src: 'drill:x', orig: { key: 0 }, key: { key: 0 }, style: 'swing' as const, meter: 4, part: 'comp' as const, npb: 0.5, variant: { source: 'ladder' as const, step: 'V3' as const, label: { en: 'ii–V', he: 'ii–V' }, changed: [1] } } };
    const cells = chartCells(withTag);
    expect(cells[1].changed).toBe(true);
    expect(cells.filter((c) => c.changed)).toHaveLength(1);
  });
  it('rotation sheets: rotationCells carries the sounding chords, the scales and the sub corner of every bar (LeadSheet’s content)', () => {
    let n = 0;
    const charts = [...IMPROV_LEVELS.map((l) => l.text), ...STANDARDS.slice(0, 12).map((s) => chartText(s))];
    for (const text of charts)
      for (const tier of [1, 2, 3, 4, 5]) {
        const sheet = buildRotationSheet(text, { tier, seed: 3, choruses: 1 });
        if (!sheet) continue;
        for (const lang of ['en', 'he'] as const) {
          const cells = rotationCells(sheet, 0, lang);
          expect(cells).toHaveLength(sheet.bars);
          cells.forEach((c, b) => {
            const cs = sheet.cells.filter((x) => x.chorus === 0 && x.bar === b);
            expect(c.chord).toBe(cs.map((x) => (x.sub ? x.sub.sym : x.sym)).join(' '));
            expect(c.note).toBe(cs.map((x) => `${x.rootName} ${scaleShort(x.mode, lang)}`).join(' · '));
            expect(!!c.changed).toBe(cs.some((x) => x.sub));
          });
          n++;
        }
      }
    expect(n).toBeGreaterThan(50);
  });
});
