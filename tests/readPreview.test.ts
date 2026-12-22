// SPEC-READ-PREVIEW (owner decisions 2026-12-22): the look's seconds (§2 and its worked examples), the facts read off a
// passage's own notes, the page's engraving (the whole passage on one screen: 8 bars of a grand staff at 390 × 844 and
// 1280 × 860; a long passage pages by whole lines), the burn store (leaving during the look), and the one seam left:
// no Drill.prep, no usePrep.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { densityOf, lookOf, lookSeconds, passageKey, previewFacts, type PreviewFacts } from '../src/engine/reading/preview';
import { lookLayout, LOOK_FLOOR_GAP } from '../src/ui/lookLayout';
import { burnOpenLook, burnsOf, notePassageMet, openLook, passageMet, takeBurn } from '../src/storage/lookStore';
import type { Drill, ExpNote } from '../src/engine/drills/types';

const facts = (f: Partial<PreviewFacts>): PreviewFacts => ({ bars: 8, together: false, maxChord: 1, onsetsPerBar: 3, figures: false, keyAcc: 0, accPerBar: 0, clefOr8va: false, ...f });

describe('§2 the seconds of look', () => {
  it('the worked examples', () => {
    // L0 c: 6 bars, RH alone, C, ~3 onsets → 20 s
    expect(lookSeconds(facts({ bars: 6 }), { level: 0, stage: 'c' })).toBe(20);
    // L0 a: 4 bars → 30 s (stage a doubles, 30 s floor)
    expect(lookSeconds(facts({ bars: 4 }), { level: 0, stage: 'a' })).toBe(30);
    // L2 c: 8 bars together, 2♯, 5 onsets, ties → D 1.53, 30 s
    const l2 = facts({ together: true, keyAcc: 2, onsetsPerBar: 5, figures: true });
    expect(densityOf(l2)).toBeCloseTo(1.53, 2);
    expect(lookSeconds(l2, { level: 2, stage: 'c' })).toBe(30);
    // L4 c: 6/8 together, 2-note chords, B♭, 6 onsets, dotted, 0.5 acc a bar → D 1.78, 35 s
    const l4 = facts({ together: true, maxChord: 2, keyAcc: 2, onsetsPerBar: 6, figures: true, accPerBar: 0.5 });
    expect(densityOf(l4)).toBeCloseTo(1.78, 2);
    expect(lookSeconds(l4, { level: 4, stage: 'c' })).toBe(35);
    // L8 plain: one hand, C → 20 s (the level counts)
    expect(lookSeconds(facts({}), { level: 8, stage: 'c' })).toBe(20);
    // L8 at 24 bars, dense: the 60 s most (Q5)
    expect(lookSeconds(facts({ bars: 24, together: true, maxChord: 3, keyAcc: 5, onsetsPerBar: 9, figures: true, accPerBar: 1, clefOr8va: true }), { level: 8, stage: 'c' })).toBe(60);
  });
  it('stage a gets double time, 30–120 s (Q4); b and c 12–60 s; whole fives above the floor', () => {
    for (let lv = 0; lv <= 8; lv++)
      for (const bars of [1, 4, 8, 16, 24, 40]) {
        const f = facts({ bars, together: true, onsetsPerBar: 8 });
        const a = lookSeconds(f, { level: lv, stage: 'a' })!;
        const c = lookSeconds(f, { level: lv, stage: 'c' })!;
        expect(a % 5).toBe(0);
        expect(c % 5 === 0 || c === 12).toBe(true); // (the 12 s floor is the one value off the fives)
        expect(a).toBeGreaterThanOrEqual(30);
        expect(a).toBeLessThanOrEqual(120);
        expect(c).toBeGreaterThanOrEqual(12);
        expect(c).toBeLessThanOrEqual(60);
        expect(a).toBeGreaterThanOrEqual(c);
      }
  });
});

const n = (pitch: number, beat: number, dur: number, hand: 'R' | 'L' = 'R'): ExpNote => ({ pitch, beat, dur, hand }) as ExpNote;
const drill = (notes: ExpNote[], o: Partial<Drill> = {}): Drill =>
  ({ itemId: 'k-read:x:0:RL', notes, meter: 4, beats: 16, keySig: 'D', title: { en: 't', he: 't' }, spec: { family: 'k-read', kind: 'x', key: 2, hands: 'RL' }, goal: {}, startBpm: 80, ...o }) as unknown as Drill;

describe('previewFacts reads the notes, never labels', () => {
  it('bars, hands, chords, onsets, figures, key, accidentals', () => {
    const d = drill([n(74, 0, 1), n(76, 1, 1.5), n(78, 2.5, 0.5), n(65, 3, 1), n(50, 0, 2, 'L'), n(57, 0, 2, 'L'), n(55, 4, 4, 'L'), n(74, 4, 4)]);
    const f = previewFacts(d);
    expect(f.bars).toBe(4);
    expect(f.together).toBe(true);
    expect(f.maxChord).toBe(2);
    expect(f.figures).toBe(true); // the dotted quarter
    expect(f.keyAcc).toBe(2);
    expect(f.accPerBar).toBeCloseTo(1 / 4); // F♮ in D
  });
  it('a plain line has no figures; a tie over the bar line has', () => {
    expect(previewFacts(drill([n(72, 0, 1), n(74, 1, 1), n(76, 2, 2)])).figures).toBe(false);
    expect(previewFacts(drill([n(72, 0, 1), n(74, 3, 2)])).figures).toBe(true);
  });
  it('only a fresh reading take or a quick study is timed; a met passage is practice (§3.5)', () => {
    const d = drill([n(72, 0, 1)]);
    expect(lookOf(d, { reading: false })).toBeNull();
    expect(lookOf(d, { reading: true })).toBeGreaterThanOrEqual(12);
    expect(lookOf(d, { reading: true, met: true })).toBeNull();
    expect(lookOf({ ...d, quickStudy: true }, { reading: false })).toBeGreaterThanOrEqual(12);
  });
  it('a passage is its notes', () => {
    const a = drill([n(72, 0, 1)]);
    expect(passageKey(a)).toBe(passageKey({ ...a }));
    expect(passageKey(a)).not.toBe(passageKey(drill([n(74, 0, 1)])));
  });
});

describe('the look page engraves the whole passage', () => {
  // a grand staff's system ≈ 210 drawing units high (measured on the look page, e2e readLook #/dev/look), a bar 210 units wide (ScoreView's phone units); the page's room at
  // 390 × 844 and 1280 × 860 less the slim line, the start line and Start (≈ 130 px)
  const grand = { unitsPerBar: 210, sysU: 210 };
  it('8 bars of a grand staff fit whole at 390 × 844 and 1280 × 860, never under the floor', () => {
    for (const [w, h] of [
      [390 - 24, 844 - 140],
      [1280 - 52, 860 - 140],
    ]) {
      const p = lookLayout({ bars: 8, ...grand, boxW: w, boxH: h });
      expect(p.paged).toBe(false);
      expect(p.shown).toBe(p.lines);
      expect(p.scale * 10).toBeGreaterThanOrEqual(LOOK_FLOOR_GAP);
      expect(p.w).toBeLessThanOrEqual(w);
      expect(p.lines * grand.sysU * p.scale).toBeLessThanOrEqual(h + 0.5);
    }
  });
  it('20 bars: whole at 1280; on a phone the most bars at the floor, whole lines, paged', () => {
    const wide = lookLayout({ bars: 20, ...grand, boxW: 1228, boxH: 700 });
    expect(wide.k).toBeLessThanOrEqual(4);
    expect(wide.paged).toBe(false);
    const phone = lookLayout({ bars: 20, ...grand, boxW: 366, boxH: 704 });
    expect(phone.paged).toBe(true);
    expect(phone.scale * 10).toBeGreaterThanOrEqual(LOOK_FLOOR_GAP);
    expect(phone.shown).toBeLessThan(phone.lines);
    expect(phone.shown * grand.sysU * phone.scale).toBeLessThanOrEqual(704);
  });
});

describe('leaving during the look burns the passage (§3.4, Q2)', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 } as Storage;
  });
  it('a look ended normally is met, not burned', () => {
    openLook('p1', 'item', Date.now() + 30000, 'lt:keys:s1');
    notePassageMet('p1');
    expect(passageMet('p1')).toBe(true);
    expect(takeBurn('p2', 'item', 'lt:keys:s1').burned).toBe(false);
  });
  it('a look left open is burned on return; the scope counts each burn (the second is the miss)', () => {
    openLook('p1', 'item', Date.now() + 30000, 'lt:keys:s1');
    const b1 = takeBurn('p2', 'item', 'lt:keys:s1');
    expect(b1).toMatchObject({ burned: true, same: false, burns: 1 });
    openLook('p2', 'item', Date.now() + 30000, 'lt:keys:s1');
    expect(burnOpenLook('p2')).toBe(2);
    expect(burnsOf('lt:keys:s1')).toBe(2);
    // the same passage back (a fixed quick study): no more time
    openLook('q', 'quick', Date.now() + 30000);
    expect(takeBurn('q', 'quick')).toMatchObject({ burned: true, same: true });
  });
});

describe('one seam: the old prep countdown is gone', () => {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx|css)$/.test(f)) files.push(p);
    }
  };
  walk('src');
  it('no usePrep, prepped, .drill-prep or Drill.prep', () => {
    const hits = files.filter((f) => /\busePrep\b|\bprepped\b|drill-prep|\bprep\?: number|\.prep\b|\bprep: \d/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});

describe('a short passage uses a desktop (coordinator 2026-12-22)', () => {
  it('at most 4 bars a line; a 6-bar single staff at 1280 draws large (gap up to 16 px)', () => {
    const p = lookLayout({ bars: 6, unitsPerBar: 210, sysU: 110, boxW: 1228, boxH: 700 });
    expect(p.k).toBeLessThanOrEqual(4);
    expect(p.scale * 10).toBeGreaterThan(12);
    expect(p.scale * 10).toBeLessThanOrEqual(16);
  });
  it('the title loses its hand tag (the line names the hands once)', async () => {
    const { lookTitle } = await import('../src/ui/LookPage');
    expect(lookTitle('Sight-reading: five-finger melody · 1 · C · RH')).toBe('Sight-reading: five-finger melody · 1 · C');
    expect(lookTitle('קריאה מהדף: מנגינה · 1 · C · יד ימין')).toBe('קריאה מהדף: מנגינה · 1 · C');
  });
});

describe('stage a (free time) gets the look too (SPEC-READ-PREVIEW §11, owner Q4)', () => {
  it('double time over stage c, inside the 120 s bound', () => {
    const f = facts({ together: true, onsetsPerBar: 4 });
    const a = lookSeconds(f, { level: 3, stage: 'a' })!;
    const c = lookSeconds(f, { level: 3, stage: 'c' })!;
    expect(a).toBeGreaterThan(c);
    expect(a).toBeLessThanOrEqual(120);
  });
  it('RubatoTake runs the one look (useLook, the pedal, no key start during the look or at first meeting)', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/ui/RubatoTake.tsx', 'utf8');
    expect(src).toMatch(/useLook\(drill/);
    expect(src).toMatch(/usePedalStart\(/);
    expect(src).toMatch(/<LookPage /);
    expect(src).toMatch(/useAnyNote\([^)]*!look\.on && !look\.pending && !look\.firstMeet/);
  });
});
