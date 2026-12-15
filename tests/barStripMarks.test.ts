// Owner 2026-12-15 (reading take at Level 4: "Almost", "Staccato too long", yet every bar green): the bar strip under the
// staff reads the take's WRITTEN-MARK misses as well as its notes — a bar where an articulation, a dynamic, a hairpin or an
// accent was missed is not clean in the strip, and the strip's legend says what the mark means. One shared path: the take's
// touch report names the beats of every failed written-mark line (touch.ts), `touchBars` turns them into bars (slice.ts),
// ErrorMap draws them (reading, drills, Encore). Pieces judge their bars on their own staff and have no strip.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { touchBars } from '../src/engine/drills/slice';
import { ErrorMap, barMarks, worstBar } from '../src/ui/ErrorMap';
import type { Drill, DrillGoal, ExpNote, PlayedNote } from '../src/engine/drills/types';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };
const VEL_MAP = Array.from({ length: 100 }, (_, i) => 20 + i * 0.9);
const BPM = 80;
const beatMs = 60000 / BPM;
function take(d: Drill, o: { vel?: (n: ExpNote, i: number) => number; off?: (n: ExpNote, on: number) => number } = {}): PlayedNote[] {
  return d.notes.map((n, i) => {
    const on = expTimeMs(d, n.beat, BPM);
    return { pitch: n.pitch, on, off: o.off ? o.off(n, on) : on + n.dur * beatMs + 15, vel: Math.round(o.vel ? o.vel(n, i) : 70) };
  });
}
function reading(goal: Partial<DrillGoal>, shape: (i: number) => Partial<ExpNote>, bars = 4): Drill {
  const notes: ExpNote[] = Array.from({ length: bars * 4 }, (_, i) => ({ pitch: 60 + (i % 5), beat: i, dur: 1, hand: 'R', ...shape(i) }) as ExpNote);
  return { spec: { family: 'k-read', kind: 'ladder', key: 0, hands: 'R' }, itemId: 'read:L4a@0', title: { en: 'R', he: 'R' }, notes, beats: bars * 4, meter: 4, keySig: 'C', goal: { evenness: false, hands: false, ...goal }, startBpm: 80 } as Drill;
}
const legato = (n: ExpNote, on: number) => on + n.dur * beatMs + 15;

describe('the bar strip names every bar where a written mark was missed', () => {
  it('staccato held long in bars 1 and 3: those bars are flagged, 2 and 4 are not', () => {
    const d = reading({ marks: 'artic' }, (i) => ({ stac: i < 4 || (i >= 8 && i < 12) }));
    const m = analyzeTake(d, BPM, take(d, { off: (n, on) => legato(n, on) }), CAL);
    expect(m.verdict).not.toBe('clean');
    expect(touchBars(d, m)).toEqual([true, false, true, false]);
  });
  it('staccato played short: nothing flagged', () => {
    const d = reading({ marks: 'artic' }, (i) => ({ stac: i < 8 }));
    const m = analyzeTake(d, BPM, take(d, { off: (n, on) => (n.stac ? on + 200 : legato(n, on)) }), CAL);
    expect(touchBars(d, m)).toEqual([false, false, false, false]);
  });
  it('a dynamic played flat: the bars of the zone that missed are flagged', () => {
    const d = reading({ marks: 'calibrated' }, (i) => ({ dynMark: i < 8 ? 'p' : 'f' }));
    const m = analyzeTake(d, BPM, take(d), CAL, { velMap: VEL_MAP });
    const bars = touchBars(d, m);
    expect(bars.some(Boolean)).toBe(true);
    expect(bars[3]).toBe(true); // the zone the f should have lifted
  });
  it('a hairpin not shaped: its bars are flagged', () => {
    const d = reading({ marks: 'calibrated' }, (i) => ({ ...(i >= 4 && i < 12 ? { hair: 'cresc' as const } : {}) }));
    const m = analyzeTake(d, BPM, take(d), CAL, { velMap: VEL_MAP });
    expect(m.touch?.lines.some((l) => l.id === 'hair' && !l.ok)).toBe(true);
    const bars = touchBars(d, m);
    expect(bars).toEqual([false, true, true, false]);
  });
  it('an accent not played: its bar is flagged', () => {
    const d = reading({ marks: 'calibrated' }, (i) => ({ ...(i % 4 === 0 ? { accent: true } : {}) }), 4);
    const m = analyzeTake(d, BPM, take(d), CAL, { velMap: VEL_MAP });
    expect(m.touch?.lines.some((l) => l.id === 'accents' && !l.ok)).toBe(true);
    expect(touchBars(d, m).some(Boolean)).toBe(true);
  });
  it('principle: a take whose verdict a written-mark line broke never shows an all-clear strip', () => {
    const kinds: [string, Drill, PlayedNote[], boolean][] = [];
    const d1 = reading({ marks: 'artic' }, (i) => ({ stac: i < 8 }));
    kinds.push(['stac', d1, take(d1, { off: (n, on) => legato(n, on) }), false]);
    const d2 = reading({ marks: 'calibrated' }, (i) => ({ dynMark: i < 8 ? 'p' : 'f' }));
    kinds.push(['zones', d2, take(d2), true]);
    const d3 = reading({ marks: 'calibrated' }, (i) => ({ ...(i >= 4 && i < 12 ? { hair: 'dim' as const } : {}) }));
    kinds.push(['hair', d3, take(d3, { vel: (_n, i) => 50 + i * 3 }), true]);
    for (const [name, d, played, map] of kinds) {
      const m = analyzeTake(d, BPM, played, CAL, map ? { velMap: VEL_MAP } : {});
      const failed = (m.touch?.lines ?? []).filter((l) => !l.ok && ['stac', 'slur', 'zones', 'hair', 'accents', 'subito', 'melody'].includes(l.id));
      if (!failed.length) continue;
      expect(touchBars(d, m).some(Boolean), name).toBe(true);
    }
  });
});

describe('the strip draws them, with a legend', () => {
  const marks = ['ok', 'ok', 'ok', 'ok'] as const;
  it('a flagged bar is marked and the legend says what the hatching is (en and he)', () => {
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(ErrorMap, { marks: [...marks], touch: [false, true, false, false], sel: null, onPick: () => {}, lang }));
      expect(html.match(/data-bar-touch="1"/g)).toHaveLength(1);
      expect(html).toContain('data-error-map-legend');
      expect(html).toContain(lang === 'he' ? 'סימן כתוב' : 'written mark');
    }
  });
  it('no flagged bar: no legend line', () => {
    const html = renderToStaticMarkup(createElement(ErrorMap, { marks: [...marks], touch: [false, false, false, false], sel: null, onPick: () => {}, lang: 'en' }));
    expect(html).not.toContain('data-error-map-legend');
  });
  it('the loop offer lands on a flagged bar when no note was wrong', () => {
    expect(worstBar([...marks], [false, false, true, false])).toBe(2);
    expect(worstBar([...marks])).toBeNull();
    expect(worstBar(['ok', 'late', 'ok', 'ok'], [false, false, true, false])).toBe(1);
  });
  it('barMarks is unchanged for a take with no touch report', () => {
    const d = reading({}, () => ({}));
    const m = analyzeTake(d, BPM, take(d), CAL);
    expect(barMarks(d, m)).toEqual(['ok', 'ok', 'ok', 'ok']);
  });
});

describe('the staccato and slur lines read measured against target, never a bare count or a zero', () => {
  it('some passed: "only 1 of 3 short enough", the aim is what the pass needs', () => {
    const d = reading({ marks: 'artic' }, (i) => ({ stac: i < 3 }));
    const m = analyzeTake(d, BPM, take(d, { off: (n, on) => (n.stac && n.beat === 0 ? on + 200 : legato(n, on)) }), CAL);
    const l = m.touch!.lines.find((x) => x.id === 'stac')!;
    expect(l.text.en).toBe('Staccato too long: only 1 of 3 short enough');
    expect(l.text.he).toBe('סטקטו ארוך מדי: רק 1 מתוך 3 קצרים דיו');
    expect(l.aim?.en).toBe('3 of 3, each under 60% of the gap');
    expect(l.aim?.he).toContain('3 מתוך 3');
  });
  it('none passed: "all 3 notes" and the aim, no zero anywhere', () => {
    const d = reading({ marks: 'artic' }, (i) => ({ stac: i < 3 }));
    const m = analyzeTake(d, BPM, take(d, { off: (n, on) => legato(n, on) }), CAL);
    const l = m.touch!.lines.find((x) => x.id === 'stac')!;
    expect(l.text.en).toBe('Staccato too long: all 3 notes');
    expect(l.aim?.en).toBe('short, under 60% of the gap');
    for (const s of [l.text.en, l.text.he, l.aim!.en, l.aim!.he]) expect(s).not.toMatch(/(^|\D)0 (of|מתוך)/);
    expect(missWhy(m).en).toMatch(/Staccato too long: all 3 notes; aim short, under 60%/);
  });
  it('slurs: the same plain form', () => {
    const d = reading({ marks: 'artic' }, (i) => ({ slur: i < 4 ? 1 : undefined }) as Partial<ExpNote>);
    const m = analyzeTake(d, BPM, take(d, { off: (n, on) => on + n.dur * beatMs * 0.5 }), CAL);
    const l = m.touch!.lines.find((x) => x.id === 'slur');
    if (l && !l.ok) {
      expect(l.text.en).toMatch(/^Gaps under the slur: (only \d of \d joined|all \d joins)$/);
      expect(l.aim?.en).toMatch(/held until the next note sounds/);
    }
  });
});
