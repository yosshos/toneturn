// SPEC-PIANO-DEPTH (owner 2026-12-14): the cells it fills. Each cell has its step(s) at its level, every spec of every step
// generates in all 12 keys (sorted onsets, notes in range, no hand sounding one pitch twice at once), and the cell has left
// KNOWN_EMPTY. Pattern-generated material only (no composed music); item ids of existing steps never change.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { contentTier } from '../src/engine/contentTier';
import { STEP_SUB, type PianoSubId } from '../src/engine/subAreas';
import { KNOWN_EMPTY, stepsOfSub } from '../src/engine/subAreaLevels';
import { barBeats } from '../src/engine/drills/timeline';

/** cell → its steps (the new ones, and the old step a re-tier moved there). */
export const DEPTH_FILLED: Record<string, string[]> = {
  'hands@1': ['k-indep-14'],
  'connect@1': ['k-vl-1'],
  'balance@1': ['control-28', 'k-indep-7'],
  'balance@2': ['control-29'],
  'subdivision@3': ['k-rhythm-9'],
  'subdivision@5': ['k-rhythm-11'],
  'subdivision@7': ['k-rhythm-14'],
  'subdivision@8': ['k-rhythm-15'],
  'pulse@0': ['k-rhythm-16', 'k-rhythm-17'],
  'pulse@1': ['k-rhythm-18', 'k-rhythm-19'],
  'pulse@3': ['k-rhythm-21'],
  'pulse@5': ['k-rhythm-22'],
  'pulse@6': ['k-rhythm-23'],
  'pulse@7': ['k-rhythm-24'],
  'pulse@8': ['k-rhythm-25'],
  'pedal@5': ['k-pedal-4', 'k-pedal-5'],
  'pedal@6': ['k-pedal-6', 'k-pedal-7'],
};
const ALL12 = Array.from({ length: 12 }, (_, k) => k);
const levelOf = (id: string) => families('piano').flatMap((f) => f.levels).find((l) => l.id === id)!;

describe('SPEC-PIANO-DEPTH filled cells', () => {
  for (const [cell, ids] of Object.entries(DEPTH_FILLED))
    it(`${cell}: ${ids.join(', ')}`, () => {
      const [sub, lv] = cell.split('@');
      expect(KNOWN_EMPTY[cell], `${cell} left KNOWN_EMPTY`).toBeUndefined();
      for (const id of ids) {
        expect(STEP_SUB[id], id).toBe(sub);
        expect(contentTier(id), id).toBe(Number(lv));
        expect(stepsOfSub(sub as PianoSubId, Number(lv))).toContain(id);
        for (const sp of levelOf(id).specs)
          for (const key of ALL12) {
            const d = generate({ ...sp, key } as DrillSpec);
            const tag = `${id} ${sp.kind} opt ${(sp as { option?: number }).option} key ${key}`;
            expect(d.notes.length, tag).toBeGreaterThan(1);
            for (let i = 1; i < d.notes.length; i++) expect(d.notes[i].beat, tag).toBeGreaterThanOrEqual(d.notes[i - 1].beat);
            for (const n of d.notes) {
              expect(n.pitch, tag).toBeGreaterThanOrEqual(21);
              expect(n.pitch, tag).toBeLessThanOrEqual(96);
            }
            for (const h of ['R', 'L'] as const) {
              const on = new Set<string>();
              for (const n of d.notes.filter((x) => x.hand === h)) {
                const k = `${n.beat}:${n.pitch}`;
                expect(on.has(k), `${tag} duplicate ${k}`).toBe(false);
                on.add(k);
              }
            }
          }
      }
    });
  it('the Level 1 hands step has the three ladder shapes: contrary, one holds, turns by the bar', () => {
    expect(new Set(levelOf('k-indep-14').specs.map((s) => s.kind))).toEqual(new Set(['ind-contrary', 'ind-holdmove', 'ind-alt']));
  });
  it('balance figures: only the leading hand is accented; the soft part is never louder by marks; no tune beyond a five-finger figure', () => {
    for (const id of ['control-28', 'control-29', 'control-30'])
      for (const sp of levelOf(id).specs) {
        const d = generate({ ...sp, key: 0 } as DrillSpec);
        const lead = sp.kind === 'balance-lh' ? 'L' : 'R';
        expect(d.notes.filter((n) => n.accent).every((n) => n.hand === lead), `${id} ${sp.kind}`).toBe(true);
        expect(d.notes.some((n) => n.accent), id).toBe(true);
        expect(d.goal.dynamics, id).toBe('voicing');
        const span = Math.max(...d.notes.filter((n) => n.hand === lead).map((n) => n.pitch)) - Math.min(...d.notes.filter((n) => n.hand === lead).map((n) => n.pitch));
        expect(span, id).toBeLessThanOrEqual(7);
      }
  });
  it('pedal steps: graded changes are the known ones, each on a chord start; level 6 shows a chart with marks hidden, then none', () => {
    for (const id of ['k-pedal-4', 'k-pedal-5', 'k-pedal-6', 'k-pedal-7'])
      for (const sp of levelOf(id).specs)
        for (const key of ALL12) {
          const d = generate({ ...sp, key } as DrillSpec);
          const ch = d.goal.pedal!.changes;
          expect(d.goal.pedal!.style, id).toBe('legato');
          expect(ch.length, id).toBeGreaterThanOrEqual(8);
          expect(ch, id).toEqual([...ch].sort((a, b) => a - b));
          for (const b of ch) expect(d.notes.some((n) => n.hand === 'L' && Math.abs(n.beat - b) < 1e-6), `${id} bass on change ${b}`).toBe(true);
          expect(d.pedalMarks, id).toBeUndefined();
          if (id === 'k-pedal-7') expect(d.chart, id).toBeUndefined();
          else expect(d.chart?.length, id).toBeGreaterThan(0);
        }
  });
  it('time steps: the bar plan holds the notes, and no cell is finer than the step\'s level allows (SPEC-TIME-DEPTH §3.4, TD2)', () => {
    // the finest note value (in beats of the drill grid) a step may use: 8ths at Level 2, 16ths from Level 3, triplets from Level 5
    const finest: Record<string, number> = { 'k-rhythm-8': 0.5, 'k-rhythm-9': 0.25, 'k-rhythm-10': 1, 'k-rhythm-11': 0.25, 'k-rhythm-12': 1 / 3, 'k-rhythm-13': 1, 'k-rhythm-14': 0.25, 'k-rhythm-15': 1 / 3 };
    for (const [id, min] of Object.entries(finest))
      for (const sp of levelOf(id).specs)
        for (const key of [0, 7, 5]) {
          const d = generate({ ...sp, key } as DrillSpec);
          const tag = `${id} ${sp.kind} ${(sp as { option?: number }).option}`;
          for (const n of d.notes.filter((x) => x.hand === 'R')) expect(n.dur, tag).toBeGreaterThanOrEqual(min - 1e-5);
          if (d.meters?.length) {
            let total = 0;
            for (let i = 0, bar = 0; bar < 40; bar++) {
              const m = [...d.meters].reverse().find((c) => c.bar <= bar)!.meter;
              total += barBeats(m, d.pulse);
              i++;
              if (total >= d.beats - 1e-9) break;
            }
            expect(total, tag).toBeGreaterThanOrEqual(d.beats - 1e-9);
          }
        }
  });
  it('k-vl-1 is the first connect step; Level 2 keeps its own steps', () => {
    expect(stepsOfSub('connect', 1)).toEqual(['k-vl-1']);
    expect(stepsOfSub('connect', 2).length).toBeGreaterThan(0);
  });
});
