// Play-along's rules panel reads the one gate of the pickable rules (pickableFor, as Drills' rule picker): the textures
// and the hand rules only once the learner's stage is acquired, the blue third only on a blues form from L2.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RulesPanel } from '../src/ui/ImprovRules';
import { IMPROV_LEVELS, parseChart } from '../src/engine/charts';
import { openGoal } from '../src/engine/improv/transcript';
import { HAND_CONS, cardPickable, pickableFor, pickableForChart } from '../src/engine/drills/variationAxes';

const scalesOf = (id: string) => {
  const l = IMPROV_LEVELS.find((x) => x.id === id)!;
  const p = parseChart(l.text, 4);
  return openGoal(p.chords, p.bars, 4, 1, 'swing').scales;
};
const panel = (open: readonly string[]) => renderToStaticMarkup(h(RulesPanel, { lang: 'en', rules: { note: null, interval: null, rhythm: null }, onRules: () => {}, open: open as never }));
const listed = (html: string, card: string) => html.includes(`value="${card}"`);

describe("Play-along's rules panel: the one gate (pickableFor)", () => {
  it('a learner without acquired sees no texture hand rules and no textures; acquired opens them', () => {
    const blues = scalesOf('blues');
    const not = panel(pickableFor({ level: 8, scales: blues }, { harris: false, acquired: false }));
    for (const c of ['hands-8ve', 'hands-6th', 'hands-10th', 'block-7ths', 'dyad-4ths']) expect(listed(not, c), c).toBe(false);
    const yes = panel(pickableFor({ level: 8, scales: blues }, { harris: false, acquired: true }));
    for (const c of ['hands-8ve', 'hands-6th', 'hands-10th', 'block-7ths', 'dyad-4ths']) expect(listed(yes, c), c).toBe(true);
  });
  it('the hand rules follow the same level gate as Drills (lh-line from L3, octaves from L4, sixths and tenths from L5)', () => {
    const blues = scalesOf('blues');
    const at = (level: number) => panel(pickableFor({ level, scales: blues }, { harris: false, acquired: true }));
    expect(HAND_CONS.filter((c) => listed(at(2), c))).toEqual([]);
    expect(HAND_CONS.filter((c) => listed(at(4), c))).toEqual(['lh-line', 'hands-8ve']);
    expect(HAND_CONS.filter((c) => listed(at(5), c))).toEqual([...HAND_CONS]);
  });
  it('the blue third only on a blues form, from L2', () => {
    expect(listed(panel(pickableFor({ level: 4, scales: scalesOf('blues') }, { harris: false })), 'blue-crush')).toBe(true);
    expect(listed(panel(pickableFor({ level: 1, scales: scalesOf('blues') }, { harris: false })), 'blue-crush')).toBe(false);
    expect(listed(panel(pickableFor({ level: 4, scales: scalesOf('two-five-one') }, { harris: false })), 'blue-crush')).toBe(false);
  });
  it("Charts' wiring (pickableForChart): a free chart at L8, a level chart at its tier, the same gate", () => {
    const blues = scalesOf('blues');
    expect(pickableForChart(undefined, blues, false).filter((c) => ['hands-8ve', 'hands-6th', 'hands-10th'].includes(c))).toEqual([]);
    expect(pickableForChart(undefined, blues, true)).toEqual(pickableFor({ level: 8, scales: blues }, { harris: false, acquired: true }));
    expect(pickableForChart('vamp-dorian', scalesOf('vamp-dorian'), true)).toEqual(pickableFor({ level: 1, scales: scalesOf('vamp-dorian') }, { harris: false, acquired: true }));
  });
  it('a card no constraint gates is listed as before', () => {
    expect(cardPickable('scale', [])).toBe(true);
    expect(cardPickable('ghost', [])).toBe(true);
    expect(listed(panel([]), 'chord-tones')).toBe(true);
  });
});
