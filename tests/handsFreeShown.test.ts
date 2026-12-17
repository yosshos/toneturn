// Screenshot review 2026-12-11: in a licks list run (and Encore's 12 keys) the previous lick's result stayed on screen while
// the hands-free line already said "Clean. Next: …" — the key session was fixed for the same thing (coach.ts
// shownCoachTake). The rule for every hands-free list run is ONE helper, handsFree.tsx hfShown: once the line announces
// the next item (hfStep's 'next'), the screen shows THAT item; Pause holds the item just played (its Again / Slower act on
// it); again / slower / faster keep the item (its marks are on the very staff to be played).
// Driven on the REAL hfStep (the one retry rule) over a list run with clean, almost and missed takes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { TakeMetrics } from '../src/engine/drills/types';
import { hfFresh, hfShown, hfStep, type HfMemory } from '../src/ui/handsFree';

type Item = { itemId: string; name: { en: string; he: string } };
const queue: Item[] = ['a', 'b', 'c', 'd'].map((x) => ({ itemId: `lick:${x}`, name: { en: `Lick ${x.toUpperCase()}`, he: `ליק ${x}` } }));
const take = (verdict: 'clean' | 'almost' | 'not', bpm: number): TakeMetrics => ({ verdict, bpm, nps: bpm / 30, accuracy: verdict === 'not' ? 0.7 : 1, wrong: verdict === 'not' ? 5 : 0, missing: 0, hesitations: 0, worst: 1, perNote: Array.from({ length: 16 }, (_, i) => ({ ok: verdict !== 'not' || i >= 5 })) }) as unknown as TakeMetrics;

describe('hfShown: the one next-item preview of every hands-free list run', () => {
  it('the pure rule: the next item once announced; the item just played when paused, with no next, or when the same', () => {
    const [a, b] = queue;
    const same = (x: Item, y: Item) => x.itemId === y.itemId;
    expect(hfShown(a, b, { ahead: true, same })).toEqual({ item: b, ahead: true });
    expect(hfShown(a, b, { ahead: false, same })).toEqual({ item: a, ahead: false });
    expect(hfShown(a, b, { ahead: true, hold: true, same })).toEqual({ item: a, ahead: false });
    expect(hfShown(a, undefined, { ahead: true, same })).toEqual({ item: a, ahead: false });
    expect(hfShown(a, { ...a }, { ahead: true, same })).toEqual({ item: a, ahead: false });
    // Encore's keys (numbers): identity
    expect(hfShown(7, 2, { ahead: true })).toEqual({ item: 2, ahead: true });
    expect(hfShown(7, 7, { ahead: true })).toEqual({ item: 7, ahead: false });
  });

  it('a list run take by take: whenever the line names the next item, the screen shows it; otherwise the item just played', () => {
    const mem: { current: HfMemory } = { current: hfFresh() };
    // (a player: clean, a near miss, misses, the run moving on after 3 not-clean takes)
    const plays: ('clean' | 'almost' | 'not')[] = ['clean', 'almost', 'clean', 'not', 'not', 'not', 'clean', 'clean', 'not', 'almost', 'clean'];
    let i = 0;
    let bpm = 80;
    let nexts = 0;
    let stays = 0;
    for (const v of plays) {
      if (i >= queue.length) break;
      const cur = queue[i];
      const nx = queue[i + 1];
      // (as LickRun: a raise only on every 2nd clean take, else the clean take moves on)
      const p = hfStep(take(v, bpm), { raise: null, mem, itemId: cur.itemId, next: nx ? nx.name : null, stay: !nx, bpm, start: 60 });
      const ahead = p.step === 'next'; // what LickRun / EncoreRun pass to schedule (useHandsFree's `ahead` while not paused)
      const sv = hfShown(cur, nx, { ahead, same: (x, y) => x.itemId === y.itemId });
      if (ahead && nx) {
        nexts++;
        expect(p.line.en).toContain(nx.name.en); // the line says "Next: Lick B"…
        expect(sv.item).toBe(nx); // …and the screen shows Lick B
        expect(hfShown(cur, nx, { ahead, hold: true, same: (x, y) => x.itemId === y.itemId }).item).toBe(cur); // paused: Lick A
        mem.current = hfFresh();
        i++;
      } else {
        stays++;
        expect(p.line.en).not.toMatch(/Next:/);
        expect(sv.item).toBe(cur);
        if (p.bpm !== undefined) bpm = p.bpm;
      }
    }
    expect(nexts).toBeGreaterThanOrEqual(2);
    expect(stays).toBeGreaterThanOrEqual(2);
  });

  it('every hands-free list run reads the one rule: it schedules the next item as ahead and shows it through hfShown', () => {
    for (const f of ['src/ui/LickTrainer.tsx', 'src/ui/encore/EncoreRun.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toMatch(/hfShown\(/);
      expect(src, f).toMatch(/\{ ahead: p\.step === 'next' \}/);
    }
    // (no second copy of the rule: the list runs call the helper, never compare `step === 'next'` for the view themselves)
    const hf = readFileSync('src/ui/handsFree.tsx', 'utf8');
    expect(hf).toMatch(/export function hfShown/);
    expect(hf).toMatch(/const ahead = !!hf\?\.ahead && !paused/);
  });
});
